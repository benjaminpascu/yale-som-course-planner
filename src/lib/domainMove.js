/**
 * Moving to a new address (Nov 2026: yale-som-course-planner.vercel.app →
 * somtimes.vercel.app; Dec 2026: → somtimes.mba).
 *
 * Browsers keep saved data per address, so a plain redirect would strand
 * everyone's plans on the old address. Instead, each old address reads the
 * saved data and forwards to the next address with it in the #fragment (never
 * sent to any server); the next address merges it in before the app starts.
 * Each browser moves in once per address, so plans deleted afterwards don't come back.
 *
 * Old addresses forward in a chain (oldest → newer → newest) rather than all
 * straight to the newest: the oldest address may still hold a browser's stale
 * plans from before the first move, and going through the middle address
 * means those were either merged there already or get merged with the newer
 * ones before moving on, so the newest address always receives the latest data.
 *
 * Students who go straight to the newest address would see none of their old
 * plans, so on a browser's first visit there it hops once to the oldest
 * address, which sends it down the chain and back with whatever it had saved.
 */
import { COMPARE_STORAGE_KEY } from './compareStorage.js'
import { HINTS_STORAGE_KEY } from './onboardingHints.js'
import { PLAN_STORAGE_KEY, nextCopyName } from './planStorage.js'
import { REQUIREMENT_SETTINGS_KEY } from './requirementSettings.js'
import { REQUIREMENT_TARGETS_KEY } from './requirementTargets.js'

export const NEW_ORIGIN = 'https://somtimes.mba'

/** Old address → where it forwards to. Keep while old links are around. */
export const FORWARDS = {
  'yale-som-course-planner.vercel.app': 'https://somtimes.vercel.app',
  'somtimes.vercel.app': NEW_ORIGIN,
}

const HASH_PREFIX = '#move='
const PAYLOAD_VERSION = 1
/** Start of the chain: a first visit to the newest address fetches old data from here. */
export const OLDEST_ORIGIN = 'https://yale-som-course-planner.vercel.app'

const MOVED_IN_KEY = 'yale-som-course-planner-moved-in'
const FETCHED_OLD_KEY = 'yale-som-course-planner-fetched-old'
const MOVABLE_KEYS = [
  PLAN_STORAGE_KEY,
  REQUIREMENT_SETTINGS_KEY,
  REQUIREMENT_TARGETS_KEY,
  COMPARE_STORAGE_KEY,
  HINTS_STORAGE_KEY,
]

function toBase64Url(text) {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '==='.slice((base64.length + 3) % 4))
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)))
}

function parseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** The saved data worth moving: { storageKey: savedText }. */
export function collectMovableData(storage) {
  const data = {}
  for (const key of MOVABLE_KEYS) {
    const value = storage.getItem(key)
    if (value) data[key] = value
  }
  return data
}

/** Next-address URL with the same path and query (e.g. ?rank), carrying the data. */
export function buildMoveUrl(location, data, origin = NEW_ORIGIN) {
  const base = `${origin}${location.pathname}${location.search}`
  if (Object.keys(data).length === 0) return base
  return base + HASH_PREFIX + toBase64Url(JSON.stringify({ v: PAYLOAD_VERSION, data }))
}

/** The moved data from a #move= fragment, or null if there is none or it can't be read. */
export function readMovePayload(hash) {
  if (!hash.startsWith(HASH_PREFIX)) return null
  try {
    const payload = JSON.parse(fromBase64Url(hash.slice(HASH_PREFIX.length)))
    if (payload?.v !== PAYLOAD_VERSION || !payload.data || typeof payload.data !== 'object') {
      return null
    }
    return payload.data
  } catch {
    return null
  }
}

/** Plans already on the new address stay; moved plans are added (a clashing name becomes "Name (2)"). */
function mergePlans(currentText, incoming) {
  if (!Array.isArray(incoming?.plans)) return null
  const current = parseJson(currentText ?? '')
  if (!Array.isArray(current?.plans)) return incoming

  const plans = [...current.plans]
  const ids = new Set(plans.map((p) => p?.id))
  for (const p of incoming.plans) {
    if (!p || typeof p.id !== 'string' || typeof p.name !== 'string' || ids.has(p.id)) continue
    const name = plans.some((q) => q?.name === p.name.trim()) ? nextCopyName(plans, p.name) : p.name
    plans.push({ ...p, name })
    ids.add(p.id)
  }
  return { ...current, activePlanId: current.activePlanId ?? incoming.activePlanId ?? null, plans }
}

/**
 * Merge moved data into this browser's saved data. Settings already here are
 * kept; seen tips are combined. Returns false if this browser already moved in.
 */
export function mergeMovedData(storage, data) {
  if (storage.getItem(MOVED_IN_KEY)) return false

  for (const key of MOVABLE_KEYS) {
    const text = data[key]
    if (typeof text !== 'string') continue
    const incoming = parseJson(text)
    if (incoming === undefined) continue

    if (key === PLAN_STORAGE_KEY) {
      const merged = mergePlans(storage.getItem(key), incoming)
      if (merged) storage.setItem(key, JSON.stringify(merged))
    } else if (key === HINTS_STORAGE_KEY) {
      const current = parseJson(storage.getItem(key) ?? '[]')
      const seen = [...(Array.isArray(current) ? current : []), ...(Array.isArray(incoming) ? incoming : [])]
      storage.setItem(key, JSON.stringify([...new Set(seen)]))
    } else if (storage.getItem(key) === null) {
      storage.setItem(key, text)
    }
  }

  storage.setItem(MOVED_IN_KEY, '1')
  return true
}

/** Takes in data moved from the previous address, if this visit carries any. */
function takeInMovedData(win) {
  const { location } = win
  if (!location.hash.startsWith(HASH_PREFIX)) return
  const data = readMovePayload(location.hash)
  win.history.replaceState(null, '', `${location.pathname}${location.search}`)
  try {
    if (data) mergeMovedData(win.localStorage, data)
  } catch {
    // Saved data blocked or full: the app still starts.
  }
}

/**
 * On the newest address, a browser that never moved in hops once to the
 * oldest address to fetch its old saved data. Returns true if it left.
 */
function fetchOldData(win) {
  const { location } = win
  if (`https://${location.hostname}` !== NEW_ORIGIN) return false
  try {
    const storage = win.localStorage
    if (storage.getItem(MOVED_IN_KEY) || storage.getItem(FETCHED_OLD_KEY)) return false
    storage.setItem(FETCHED_OLD_KEY, '1')
    // Only leave if the mark stuck, so the round trip can never loop.
    if (!storage.getItem(FETCHED_OLD_KEY)) return false
  } catch {
    return false
  }
  location.replace(`${OLDEST_ORIGIN}${location.pathname}${location.search}`)
  return true
}

/**
 * Run before the app starts. Takes in data moved from the previous address.
 * On an old address, then forwards to the next one and returns true (don't
 * start the app). On the newest address, the first visit fetches old data
 * (also returns true).
 */
export function handleDomainMove(win = window) {
  const { location } = win
  takeInMovedData(win)

  const nextOrigin = FORWARDS[location.hostname]
  if (!nextOrigin) return fetchOldData(win)

  let data = {}
  try {
    data = collectMovableData(win.localStorage)
  } catch {
    // Saved data blocked: still send them to the new address.
  }
  location.replace(buildMoveUrl(location, data, nextOrigin))
  return true
}
