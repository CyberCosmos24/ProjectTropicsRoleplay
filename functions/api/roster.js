/*
 * Live department rosters from FiveRoster, for the Rosters page.
 *
 * Runs on Cloudflare Pages (Pages Functions) at /api/roster?dept=lapd.
 * The FiveRoster API key stays here on Cloudflare and never reaches the browser.
 * It only READS rosters: it never enrolls, promotes, demotes or removes anyone.
 *
 * Set in Cloudflare: Workers & Pages > projecttropicsroleplay > Settings > Variables and Secrets
 *   Five_Roster  (Secret)  the API key from the FiveRoster dashboard (Production and Preview)
 *   Optional: ROSTER_LAPD, ROSTER_LASD, ROSTER_CHP, ROSTER_COMMS (Text) = a roster's roster_uuid,
 *   if the automatic match by roster name below picks the wrong roster.
 *
 * FiveRoster API (https://fiveroster.com/api-access): key in the X-API-KEY header.
 *   GET /api/v1/rosters                          -> data[]: roster_uuid, name
 *   GET /api/v1/rosters/{roster_uuid}            -> roster, with its flags
 *   GET /api/v1/rosters/{roster_uuid}/players    -> data[]: player_id, player_name, rank, callsign, status, flags (sorted by rank)
 *   GET /api/v1/shifts/active?roster_uuid=...    -> shifts[]: player_id
 */

const API = "https://fiveroster.com/api/v1";
const CACHE_SECONDS = 300; // FiveRoster rate-limits each key, so every visitor shares one copy for 5 minutes

// Only these departments can be asked for. "match" finds the roster by its name in FiveRoster.
const DEPTS = {
  lapd: { env: "ROSTER_LAPD", match: /\b(lapd|lspd)\b|police dep/i },
  lasd: { env: "ROSTER_LASD", match: /\b(lasd|bcso|lacsd)\b|sheriff/i },
  chp: { env: "ROSTER_CHP", match: /\b(chp|sast|sahp)\b|highway|trooper/i },
  comms: { env: "ROSTER_COMMS", match: /\b(lac|sacd|comms?)\b|communication|dispatch/i },
  dot: { env: "ROSTER_DOT", match: /\b(dot|sadot)\b|transportation/i },
};

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const dept = (url.searchParams.get("dept") || "").toLowerCase();
  if (!DEPTS[dept]) return json({ error: "Unknown department" }, 400, 60);
  if (!env.Five_Roster) return json({ error: "Rosters are not connected yet" }, 503, 60);

  // One shared, cached answer per department.
  const cache = caches.default;
  const cacheKey = new Request(`${url.origin}/api/roster?dept=${dept}`);
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const get = async (path) => {
    const r = await fetch(API + path, { headers: { "X-API-KEY": env.Five_Roster, Accept: "application/json" } });
    if (!r.ok) throw new Error(`FiveRoster ${r.status} on ${path.split("?")[0]}`);
    return r.json();
  };

  try {
    // Which roster is this department?
    let rosterId = env[DEPTS[dept].env];
    if (!rosterId) {
      const all = list(await get("/rosters"));
      const found = all.find((r) => DEPTS[dept].match.test(String(r.name || "")));
      if (!found) return json({ error: "No FiveRoster roster matches this department" }, 404, 300);
      rosterId = found.roster_uuid ?? found.uuid ?? found.rosterUuid ?? found.id;
      if (!rosterId) throw new Error("roster has no id field: " + Object.keys(found).join(" "));
    }
    const id = encodeURIComponent(rosterId);

    const [players, roster, shifts] = await Promise.all([
      get(`/rosters/${id}/players`),
      get(`/rosters/${id}`).catch(() => null),            // only for flag names
      get(`/shifts/active?roster_uuid=${id}`).catch(() => null), // only for "on duty"
    ]);

    // Flag IDs -> names (divisions such as K9 or FTO).
    const flagNames = {};
    const r0 = roster && (roster.data || roster.roster || roster);
    (Array.isArray(r0 && r0.flags) ? r0.flags : []).forEach((f) => {
      const fid = f && (f.flag_id ?? f.id);
      const name = f && (f.name ?? f.flag_name ?? f.label);
      if (fid != null && name) flagNames[String(fid)] = String(name);
    });
    const onDuty = new Set(list(shifts, "shifts").map((s) => String(s.player_id)));

    // Players come sorted by rank, so the first time a rank appears is its order.
    const rankOrder = {};
    const members = list(players).map((p) => {
      const rank = text(p.rank && typeof p.rank === "object" ? p.rank.name : p.rank) || "Members";
      if (!(rank in rankOrder)) rankOrder[rank] = Object.keys(rankOrder).length;
      return {
        name: text(p.player_name ?? p.name),
        callsign: text(p.callsign),
        rank,
        rankOrder: rankOrder[rank],
        status: text(p.status) || "Active",
        flags: (Array.isArray(p.flags) ? p.flags : [])
          .map((f) => (f && typeof f === "object" ? text(f.name ?? f.flag_name) : flagNames[String(f)] || ""))
          .filter(Boolean).slice(0, 4),
        onDuty: onDuty.has(String(p.player_id)),
      }; // Discord IDs, strikes and notes are never sent to the browser.
    }).filter((m) => m.name);

    const res = json({ dept, updated: new Date().toISOString(), members }, 200, CACHE_SECONDS);
    waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  } catch (e) {
    const why = String((e && e.message) || e).slice(0, 120);
    console.log("roster error", dept, why);
    return json({ error: "Roster is unavailable right now", detail: why.replace(/[^\w .:/{}-]/g, "") }, 503, 30);
  }
}

function list(d, key) {
  if (Array.isArray(d)) return d;
  for (const k of [key, "data", "players", "rosters", "shifts"]) if (k && d && Array.isArray(d[k])) return d[k];
  return [];
}
function text(v) { return v == null ? "" : String(v).slice(0, 80); }
function json(obj, status, maxAge) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=60, s-maxage=${maxAge}` },
  });
}
