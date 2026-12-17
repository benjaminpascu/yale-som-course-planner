/**
 * Updates (patch notes), shown on the /updates page (Updates button in the top bar).
 * Newest first. The first entry's version is the site's version — keep
 * `package.json` "version" the same (a test checks it).
 *
 * Version rules: small fixes pushed straight to main bump the last number
 * (1.0.1 → 1.0.2); new features that went through a spec bump the middle
 * number (1.0.x → 1.1). Changes shipped on the same day share one entry and
 * version: add lines to that day's entry instead of a new version. Each change is one or two explicit sentences for
 * students: what changed, where it is, and how to use it.
 */
export const UPDATES = [
  {
    version: '1.3.4',
    date: '2026-12-17',
    changes: [
      'Going straight to somtimes.mba now brings over your saved plans from the old address too. If you saw an empty planner there, just open it again.',
    ],
  },
  {
    version: '1.3.3',
    date: '2026-12-14',
    changes: [
      'SOMtimes has a new address: somtimes.mba. Old links still work and send you there with your saved plans, so you don\'t need to do anything.',
    ],
  },
  {
    version: '1.3.2',
    date: '2026-11-19',
    changes: [
      'Hover a course on your Weekly Calendar or in Your Plan to see Bidding History by Section: the Round 1 and Round 2 points of every section from the last three years side by side, with your section in green. The popup now also shows the full course description.',
      'Filters → Bidding: type a number in Round 1 at least or Round 2 at least to see only courses whose past bids averaged at least that many points, for example to find popular courses.',
    ],
  },
  {
    version: '1.3.1',
    date: '2026-11-18',
    changes: [
      'Bidding history now also shows for courses that moved to a different semester, like Leading Small and Medium Enterprises: hover the squares to see which semester the points are from (for example Fall 2025).',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-11-16',
    changes: [
      'Courses from other schools can now count toward your units. When your plan has one, click Set Non-SOM Units in the Requirements box and type how many SOM units one course from each school counts (for example 2 for Yale College). Your Semester and Year Totals update right away.',
      'Hover the red Conflict tag on a course in the Course Catalog to see which courses in your plan it clashes with.',
    ],
  },
  {
    version: '1.2.1',
    date: '2026-11-15',
    changes: [
      'Bidding history colors now fade smoothly with the points instead of jumping between a few colors: a course that took 40 points shows as light orange, not white, so it no longer looks free.',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-11-14',
    changes: [
      'Shortlist: open a course and click the blue ☆ next to Add to Plan to star it. Click ★ next to the search to see only your starred courses, so you can always come back to them. Each semester has its own shortlist, shared by all your plans.',
      'Your Plan now shows only the semester you are looking at, in a cleaner list. Hovering a course opens its details to the side, so you can move straight to the next course.',
      'Bidding history: courses in the Course Catalog now show four small squares in the bottom right, one for each of the last two years\' Round 1 and Round 2. White means it was basically free (under 50 points); orange, red and dark red mean it took 50, 100 or 150+ points; gray means no data. Hover over the squares to see the exact points; they also show when you hover a course on your Weekly Calendar or in Your Plan.',
      'Filters → Conflicts: tick Only to list just the courses that clash with your plan (great for comparing them side by side), or Hide to see only the ones that still fit. The list updates as you add or remove courses.',
    ],
  },
  {
    version: '1.1.2',
    date: '2026-11-14',
    changes: [
      'Courses that count toward the MBA leadership distribution requirement now show a Leadership tag. To track your units, tick Leadership under Select Requirements in the Requirements box, or filter for it with Filters → Requirements.',
    ],
  },
  {
    version: '1.1.1',
    date: '2026-11-13',
    changes: [
      'SOMtimes now opens on the semester you are planning (right now Spring 2027) instead of the one already underway. Switch semesters any time with the Fall / Spring buttons in the top right.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-11-12',
    changes: [
      'You can now plan courses from other Yale schools: pick a school (for example Jackson, School of the Environment or Yale College) in the new dropdown above the Course Catalog, then add courses to your plan as usual. They show on your Weekly Calendar and are checked for conflicts with your SOM courses. Use Filters → Department (e.g. Economics) to narrow a big school like Yale College.',
      'Courses from other schools count as 0 units in Requirements. A note appears there whenever your plan has one, so check with the registrar how they count toward your SOM units.',
    ],
  },
  {
    version: '1.0.1',
    date: '2026-11-11',
    changes: [
      'You can now remove a course right from the Weekly Calendar: hover over its block and click the × in the top-right corner. Works in both Single plan and Compare plans.',
      'Every warning and every remove or delete button now uses the same dark red as the Conflict badge, so problems are easy to spot. Softer heads-ups, like "No time defined" or "unsaved", use one amber color.',
    ],
  },
  { version: '1.0.0', label: 'Launch', changes: [] },
]

export const APP_VERSION = UPDATES[0].version

/** Address of the Updates page (somtimes.mba/updates). */
export const UPDATES_PATH = '/updates'

export function isUpdatesPath(pathname) {
  return pathname.replace(/\/+$/, '') === UPDATES_PATH
}

export const UPDATES_SEEN_KEY = 'yale-som-course-planner-updates-seen'

/** "2026-11-11" → "Nov 11, 2026" (read as a calendar date, not shifted by time zone). */
export function formatUpdateDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** True when this browser hasn't opened Updates since the newest one came out. */
export function hasUnseenUpdate(storage = globalThis.localStorage) {
  try {
    return storage.getItem(UPDATES_SEEN_KEY) !== APP_VERSION
  } catch {
    // Storage blocked: no dot, rather than one that never goes away.
    return false
  }
}

export function markUpdatesSeen(storage = globalThis.localStorage) {
  try {
    storage.setItem(UPDATES_SEEN_KEY, APP_VERSION)
  } catch {
    // Storage blocked: nothing to remember.
  }
}
