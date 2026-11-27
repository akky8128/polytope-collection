// Collection progress, kept in localStorage between visits: discovered cards, cards not yet
// looked at, hint stages, the different diagrams each card was built from, badges and flags.
const KEY = 'polytope-zukan:collection:v1';
const MAX_HINT = 3;

function safeStorage() {
  try {
    const s = window.localStorage;
    s.getItem(KEY);
    return s;
  } catch {
    return null; // storage blocked (private mode, file://): progress lasts for this visit only
  }
}

const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const record = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

function load(storage) {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) ?? '{}');
    const hints = Object.fromEntries(Object.entries(record(raw.hints))
      .filter(([, n]) => Number.isInteger(n) && n > 0).map(([k, n]) => [k, Math.min(n, MAX_HINT)]));
    const routes = Object.fromEntries(Object.entries(record(raw.routes)).map(([k, v]) => [k, strings(v)]));
    return {
      found: strings(raw.found), unseen: strings(raw.unseen), hints, routes,
      badges: strings(raw.badges), flags: strings(raw.flags),
    };
  } catch {
    return { found: [], unseen: [], hints: {}, routes: {}, badges: [], flags: [] };
  }
}

/**
 * @param {Set<string>} valid names of all cards (anything else in storage is ignored)
 */
export function createStore(valid) {
  const storage = safeStorage();
  const saved = load(storage);
  let found = new Set(saved.found.filter((n) => valid.has(n)));
  let unseen = new Set(saved.unseen.filter((n) => found.has(n)));
  let hints = saved.hints;
  let routes = saved.routes;
  let badges = new Set(saved.badges);
  let flags = new Set(saved.flags);
  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify({
        found: [...found], unseen: [...unseen], hints, routes, badges: [...badges], flags: [...flags],
      }));
    } catch {
      // quota exceeded or storage revoked: keep playing with in-memory progress
    }
  };
  return {
    has: (n) => found.has(n),
    isNew: (n) => unseen.has(n),
    /** @returns {boolean} true when the card was not found before */
    add(n) {
      if (!valid.has(n) || found.has(n)) return false;
      found = new Set([...found, n]);
      unseen = new Set([...unseen, n]);
      save();
      return true;
    },
    /** Add cards from a save code (never removes any). @returns {number} how many were new */
    merge(names) {
      const fresh = names.filter((n) => valid.has(n) && !found.has(n));
      if (fresh.length === 0) return 0;
      found = new Set([...found, ...fresh]);
      save();
      return fresh.length;
    },
    names: () => [...found],
    markSeen(n) {
      if (!unseen.has(n)) return;
      unseen = new Set([...unseen].filter((x) => x !== n));
      save();
    },
    count: () => found.size,
    newCount: () => unseen.size,

    /** How many hints of a card are open (0–3). */
    hintStage: (n) => hints[n] ?? 0,
    /** Open the next hint. @returns {number} the new stage */
    nextHint(n) {
      const stage = Math.min(MAX_HINT, (hints[n] ?? 0) + 1);
      hints = { ...hints, [n]: stage };
      save();
      return stage;
    },
    hintsUsed: () => Object.values(hints).reduce((s, v) => s + v, 0),

    /** Remember a diagram that built the card. @returns {boolean} true for a new way */
    addRoute(n, route) {
      const list = routes[n] ?? [];
      if (!valid.has(n) || list.includes(route)) return false;
      routes = { ...routes, [n]: [...list, route] };
      save();
      return true;
    },
    routeCount: (n) => (routes[n] ?? []).length,

    hasBadge: (id) => badges.has(id),
    /** @returns {boolean} true when the badge was not unlocked before */
    unlock(id) {
      if (badges.has(id)) return false;
      badges = new Set([...badges, id]);
      save();
      return true;
    },
    hasFlag: (f) => flags.has(f),
    setFlag(f) {
      if (flags.has(f)) return;
      flags = new Set([...flags, f]);
      save();
    },
  };
}
