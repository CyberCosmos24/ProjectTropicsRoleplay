/*
 * Live department rosters from FiveRoster, for the Rosters page.
 *
 * Runs on Cloudflare Pages (Pages Functions) at /api/roster?dept=lapd.
 * The FiveRoster API key stays here on Cloudflare and never reaches the browser.
 * It only READS rosters: it never enrolls, promotes, demotes or removes anyone.
 *
 * Set these in Cloudflare: Workers & Pages > projecttropicsroleplay > Settings > Variables and Secrets
 *   Five_Roster          (Secret)  the API key from the FiveRoster dashboard (already added)
 *   FIVEROSTER_API_BASE  (Text)    optional, the API address shown on FiveRoster's "API Access" page
 *   ROSTER_LAPD, ROSTER_LASD, ROSTER_CHP, ROSTER_COMMS (Text) optional, each department's roster ID
 *
 * TO CONFIRM against the "API Access" page in the FiveRoster dashboard before going live:
 *   - the API address (API_BASE), the "get roster players" and "get active shifts" paths,
 *   - the header that carries the key, and the field names read in toMember() below.
 */

const API_BASE = "https://api.fiveroster.com/v1";          // TO CONFIRM
const PLAYERS_PATH = (id) => `/rosters/${encodeURIComponent(id)}/players`;   // TO CONFIRM
const ACTIVE_SHIFTS_PATH = (id) => `/rosters/${encodeURIComponent(id)}/shifts/active`; // TO CONFIRM
const CACHE_SECONDS = 300; // FiveRoster rate-limits each key, so every visitor shares one copy for 5 minutes

// Only these departments can be asked for. Default IDs are the public roster links' names.
const DEPTS = {
  lapd: { env: "ROSTER_LAPD", id: "ptrplspd" },
  lasd: { env: "ROSTER_LASD", id: "ptrpbcso" },
  chp: { env: "ROSTER_CHP", id: "ptrpsast" },
  comms: { env: "ROSTER_COMMS", id: "ptrpsac" },
};

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const dept = (url.searchParams.get("dept") || "").toLowerCase();
  if (!DEPTS[dept]) return json({ error: "Unknown department" }, 400, 60);
  if (!env.Five_Roster) return json({ error: "Rosters are not connected yet" }, 503, 60);

  // One shared, cached answer per department.
  const cacheKey = new Request(`${url.origin}/api/roster?dept=${dept}`);
  const cache = caches.default;
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const rosterId = env[DEPTS[dept].env] || DEPTS[dept].id;
  const base = (env.FIVEROSTER_API_BASE || API_BASE).replace(/\/+$/, "");
  const headers = { Authorization: `Bearer ${env.Five_Roster}`, Accept: "application/json" }; // TO CONFIRM header

  let players;
  try {
    const r = await fetch(base + PLAYERS_PATH(rosterId), { headers });
    if (!r.ok) return json({ error: "Roster is unavailable right now" }, 502, 30);
    players = await r.json();
  } catch (e) {
    return json({ error: "Roster is unavailable right now" }, 502, 30);
  }

  // On-duty list is a nice extra: if it fails, the roster still shows.
  let onDuty = new Set();
  try {
    const r = await fetch(base + ACTIVE_SHIFTS_PATH(rosterId), { headers });
    if (r.ok) list(await r.json()).forEach((s) => onDuty.add(String(s.playerId ?? s.memberId ?? s.player?.id ?? s.member?.id ?? s.id)));
  } catch (e) { /* ignore */ }

  const members = list(players).map((p) => toMember(p, onDuty)).filter((m) => m.name);
  const body = { dept, updated: new Date().toISOString(), members };
  const res = json(body, 200, CACHE_SECONDS);
  waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}

// Keep only what the page shows. Discord IDs and other private fields are dropped here.
function toMember(p, onDuty) {
  const rank = p.rank && typeof p.rank === "object" ? p.rank : { name: p.rankName ?? p.rank };
  const id = String(p.id ?? p.playerId ?? p.memberId ?? "");
  return {
    name: text(p.name ?? p.displayName ?? p.nickname ?? p.username),
    callsign: text(p.callsign ?? p.callSign),
    rank: text(rank.name ?? rank.title) || "Members",
    rankOrder: Number(rank.position ?? rank.order ?? rank.priority ?? p.rankPosition ?? 999),
    status: text(p.status) || "Active",
    flags: (Array.isArray(p.flags) ? p.flags : []).map((f) => text(typeof f === "object" ? f.name ?? f.label : f)).filter(Boolean).slice(0, 4),
    onDuty: id ? onDuty.has(id) : false,
  };
}

function list(d) {
  if (Array.isArray(d)) return d;
  for (const k of ["players", "members", "shifts", "data", "results", "items"]) if (d && Array.isArray(d[k])) return d[k];
  return [];
}
function text(v) { return v == null ? "" : String(v).slice(0, 80); }
function json(obj, status, maxAge) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=60, s-maxage=${maxAge}` },
  });
}
