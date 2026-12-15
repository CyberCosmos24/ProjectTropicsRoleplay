/*
 * City numbers from CDE CAD, for the home page and the Departments page.
 *
 * Runs on Cloudflare Pages at /api/cad. The CDE key stays on Cloudflare and never reaches the browser.
 * Read only. It sends the website counts only: never the names of people charged, plates, SSNs or accounts.
 *
 * Cloudflare variables (Settings > Variables and Secrets, Production and Preview):
 *   CDE               (Secret) the Read Only API key from CDE (Community admin > Integrations > API keys)
 *   CDE_COMMUNITY_ID  (Text)   the community ID (CDE_CAD_COMMUNITY_ID in server.cfg). Needed for unit and call counts.
 *
 * CDE API (cde-inc.gitbook.io/cde-cad-documentation/rest-api), header x-api-key:
 *   GET https://cdecad.com/api/communities/{communityId}/metrics?window=24h  -> units, calls, unitsByDepartment
 *   GET https://cdecad.com/api/fivem/records?limit=200&offset=N              -> records[]: type, officerName, createdAt
 * Limit: 120 requests a minute per key, so every visitor shares one cached copy.
 */

const API = "https://cdecad.com/api";
const CACHE_SECONDS = 300;
const REPORT_DAYS = 30;
const MAX_PAGES = 5; // up to 1,000 recent reports per refresh

export async function onRequestGet({ request, env, waitUntil }) {
  const key = env.CDE;
  if (!key) return json({ error: "CAD is not connected yet" }, 503, 60);

  const cache = caches.default;
  const cacheKey = new Request(new URL("/api/cad", request.url).toString());
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const get = async (path) => {
    const r = await fetch(API + path, { headers: { "x-api-key": key, Accept: "application/json" } });
    if (!r.ok) throw new Error(`CDE ${r.status} on ${path.split("?")[0].replace(/[a-f0-9]{12,}/gi, "{id}")}`);
    return r.json();
  };
  const problems = [];

  // City-wide units and calls.
  let city = null;
  // Accept any variable whose name mentions "community" (e.g. CDE_COMMUNITY_ID, CDE_Community_ID).
  const communityKey = Object.keys(env).find(k => /community/i.test(k) && typeof env[k] === "string" && env[k].trim());
  const communityId = communityKey ? env[communityKey].trim() : "";
  if (communityId) {
    try {
      const m = await get(`/communities/${encodeURIComponent(communityId)}/metrics?window=24h`);
      const units = (d) => ({ online: n(d && d.onlineUnits), available: n(d && d.availableUnits), busy: n(d && d.busyUnits) });
      const by = m.unitsByDepartment || {};
      const add = (...ds) => ds.reduce((a, d) => ({ online: a.online + d.online, available: a.available + d.available, busy: a.busy + d.busy }), { online: 0, available: 0, busy: 0 });
      city = {
        units: units(m),
        calls: { active: n(m.activeCalls), waiting: n(m.pendingCalls), last24h: n(m.totalCalls) },
        departments: {
          police: units(by.leo), dispatch: units(by.dispatch), tow: units(by.tow), civilian: units(by.civilian),
          fireEms: add(units(by.fire), units(by.ems), units(by.fire_ems)),
        },
      };
    } catch (e) { problems.push(msg(e)); }
  } else {
    problems.push("No community ID variable found (name it like CDE_COMMUNITY_ID)");
  }

  // Reports filed in the last 30 days, counted by officer and type. Subjects are never read out.
  let reports = null;
  try {
    const since = Date.now() - REPORT_DAYS * 864e5;
    const byOfficer = {}, byType = {};
    let total = 0, done = false;
    for (let page = 0; page < MAX_PAGES && !done; page++) {
      const d = await get(`/fivem/records?limit=200&offset=${page * 200}`);
      const list = Array.isArray(d.records) ? d.records : [];
      for (const r of list) {
        const t = Date.parse(r.createdAt);
        if (!isNaN(t) && t < since) continue;
        const type = String(r.type || "report").toLowerCase().slice(0, 40);
        const officer = String(r.officerName || "").trim().slice(0, 60);
        total++;
        byType[type] = (byType[type] || 0) + 1;
        if (officer) {
          const o = byOfficer[officer] || (byOfficer[officer] = { officer, n: 0 });
          o.n++;
        }
      }
      done = !d.hasMore || list.length < 200;
    }
    reports = { days: REPORT_DAYS, total, byType, byOfficer: Object.values(byOfficer).sort((a, b) => b.n - a.n).slice(0, 300) };
  } catch (e) { problems.push(msg(e)); }

  if (!city && !reports) return json({ error: "CAD is unavailable right now", detail: problems.join("; ") }, 503, 30);
  const res = json({ updated: new Date().toISOString(), city, reports, problems }, 200, CACHE_SECONDS);
  waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}

function n(v) { return typeof v === "number" && isFinite(v) ? v : 0; }
function msg(e) { return String((e && e.message) || e).slice(0, 100); }
function json(obj, status, maxAge) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=60, s-maxage=${maxAge}` },
  });
}
