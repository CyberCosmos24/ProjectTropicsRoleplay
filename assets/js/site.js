/* =========================================================
   PROJECT TROPICS ROLEPLAY — site behaviour (v2)
   No libraries, no build step. Links and settings come from
   assets/js/config.js.
   ========================================================= */
(function () {
  "use strict";
  var CFG = window.PT_CONFIG || {};
  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Light / dark ----------
     Follows the device setting until the visitor picks one with the toggle. */
  var darkQuery = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function currentTheme() {
    var t = doc.getAttribute("data-theme");
    if (t) return t;
    return darkQuery && darkQuery.matches ? "dark" : "light";
  }
  $$(".theme-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      doc.setAttribute("data-theme", next);
      try { localStorage.setItem("pt-theme", next); } catch (e) { /* private mode */ }
    });
  });

  /* ---------- Mobile menu ---------- */
  var menuBtn = $(".menu-btn");
  if (menuBtn) {
    var setNav = function (open) {
      document.body.classList.toggle("nav-open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    menuBtn.addEventListener("click", function () {
      var open = !document.body.classList.contains("nav-open");
      setNav(open);
      if (open) { var first = $(".nav a"); if (first) first.focus(); }
    });
    // Keep keyboard focus inside the open menu: Tab past the last link returns to the menu button.
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || !document.body.classList.contains("nav-open")) return;
      var links = $$(".nav a");
      if (!links.length) return;
      if (!e.shiftKey && document.activeElement === links[links.length - 1]) { e.preventDefault(); menuBtn.focus(); }
      else if (e.shiftKey && document.activeElement === menuBtn) { e.preventDefault(); links[links.length - 1].focus(); }
    });
    $$(".nav a").forEach(function (a) { a.addEventListener("click", function () { setNav(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) { setNav(false); menuBtn.focus(); }
    });
  }

  /* ---------- Live rosters (FiveRoster, through the site's /api/roster helper) ----------
     If the helper isn't reachable (local preview, key not set), the page keeps its roster links. */
  var live = $("[data-live-roster]");
  if (live && CFG.liveRosters !== false && window.fetch) {
    var lrTabs = $$("[data-lr-dept]", live);
    var lrBody = $("[data-lr-body]", live), lrStats = $("[data-lr-stats]", live), lrUpd = $("[data-lr-updated]", live);
    var lrSearch = $("[data-lr-search]", live), lrOpen = $("[data-lr-open]", live), lrPanel = $("#lr-panel", live);
    var lrData = {}, lrNow = null;
    var api = CFG.rosterApi || "/api/roster";
    var getRoster = function (dept) {
      if (lrData[dept]) return Promise.resolve(lrData[dept]);
      return fetch(api + "?dept=" + encodeURIComponent(dept), { headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { if (!d || !Array.isArray(d.members)) throw new Error("bad"); lrData[dept] = d; return d; });
    };
    var renderRoster = function () {
      var d = lrData[lrNow]; if (!d) return;
      var q = lrSearch.value.trim().toLowerCase();
      var members = d.members.filter(function (m) { return m && (!q || ((m.name || "") + " " + (m.callsign || "")).toLowerCase().indexOf(q) > -1); });
      var groups = {}, order = [];
      members.forEach(function (m) {
        var k = m.rank || "Members";
        if (!groups[k]) { groups[k] = { rank: k, n: typeof m.rankOrder === "number" ? m.rankOrder : 999, list: [] }; order.push(groups[k]); }
        groups[k].list.push(m);
      });
      order.sort(function (a, b) { return a.n - b.n; });
      var onDuty = d.members.filter(function (m) { return m && m.onDuty; }).length;
      lrStats.innerHTML = '<span class="lr-stat"><b>' + esc(d.members.length) + '</b> members</span>' +
        (onDuty ? '<span class="lr-stat lr-stat--on"><b>' + esc(onDuty) + '</b> on duty now</span>' : "");
      lrBody.innerHTML = order.length ? order.map(function (g) {
        return '<div class="lr-group"><h3 class="lr-rank">' + esc(g.rank) + ' <span>' + esc(g.list.length) + '</span></h3><ul class="lr-list">' +
          g.list.map(function (m) {
            var st = String(m.status || "");
            var cls = m.onDuty ? "on" : (/leave|loa|inactive/i.test(st) ? "away" : "");
            return '<li><span class="lr-call">' + esc(m.callsign || "") + '</span><span class="lr-name">' + esc(m.name) + '</span>' +
              '<span class="lr-flags">' + (Array.isArray(m.flags) ? m.flags : []).map(function (f) { return '<span class="lr-flag">' + esc(f) + '</span>'; }).join("") + '</span>' +
              '<span class="lr-status ' + cls + '">' + esc(m.onDuty ? "On duty" : (st || "Active")) + '</span></li>';
          }).join("") + '</ul></div>';
      }).join("") : '<p class="lr-empty">No one matches that search.</p>';
      var t = new Date(d.updated);
      lrUpd.textContent = isNaN(t) ? "" : "Updated " + t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    };
    var showDept = function (tab, focus) {
      lrNow = tab.getAttribute("data-lr-dept");
      lrTabs.forEach(function (t) { var on = t === tab; t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1; });
      lrPanel.setAttribute("aria-labelledby", tab.id);
      if (focus) tab.focus();
      lrOpen.href = (CFG.rosters || {})[lrNow] || "#";
      if (!lrData[lrNow]) lrBody.innerHTML = '<p class="lr-empty">Loading the roster</p>';
      getRoster(lrNow).then(renderRoster, function () {
        lrStats.innerHTML = "";
        lrBody.innerHTML = '<p class="lr-empty">This roster can\'t be loaded right now. <a href="' + esc(lrOpen.href) + '" target="_blank" rel="noopener">Open it on FiveRoster</a>.</p>';
      });
    };
    lrTabs.forEach(function (t, i) {
      t.addEventListener("click", function () { showDept(t); });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight") n = lrTabs[(i + 1) % lrTabs.length];
        if (e.key === "ArrowLeft") n = lrTabs[(i - 1 + lrTabs.length) % lrTabs.length];
        if (e.key === "Home") n = lrTabs[0];
        if (e.key === "End") n = lrTabs[lrTabs.length - 1];
        if (n) { e.preventDefault(); showDept(n, true); }
      });
    });
    lrSearch.addEventListener("input", renderRoster);
    // Show the live section only once the first roster has loaded; the links stay as the fallback.
    getRoster(lrTabs[0].getAttribute("data-lr-dept")).then(function () {
      live.hidden = false;
      var fb = $("[data-roster-fallback] .roster-list"); if (fb) fb.hidden = true;
      showDept(lrTabs[0]);
    }, function () { /* keep the roster links */ });
  }

  /* ---------- CDE CAD numbers (home status pill and department sections) ----------
     Comes from the site's /api/cad helper. Anything that can't load stays hidden. */
  var cadLine = $("[data-cad-line]"), cadBlocks = $$("[data-cad]");
  if ((cadLine || cadBlocks.length) && CFG.cad !== false && window.fetch) {
    var fmt = function (v) { return Number(v || 0).toLocaleString("en-US"); };
    var getJSON = function (u) { return fetch(u, { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
    var cadReq = getJSON((CFG.cadApi || "/api/cad"));
    cadReq.then(function (cad) {
      var city = cad && cad.city;
      if (cadLine && city) {
        cadLine.textContent = fmt(city.units.online) + " units on duty, " + fmt(city.calls.active) + " active " + (city.calls.active === 1 ? "call" : "calls");
        cadLine.hidden = false;
      }
    }, function () { /* CAD not reachable: keep the pill hidden */ });

    // Match a report's officer to a roster member by callsign or name.
    var norm = function (t) { return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
    var reportsFor = function (cad, roster) {
      if (!cad || !cad.reports || !roster || !Array.isArray(roster.members)) return null;
      var keys = [];
      roster.members.forEach(function (m) {
        var c = norm(m.callsign), nm = norm(m.name);
        if (c.length >= 2) keys.push(c);
        if (nm.length >= 4) keys.push(nm);
      });
      if (!keys.length) return null;
      var count = 0;
      (cad.reports.byOfficer || []).forEach(function (o) {
        var off = " " + norm(o.officer) + " ";
        if (keys.some(function (k) { return off.indexOf(" " + k + " ") > -1; })) count += o.n;
      });
      return count;
    };
    var stat = function (label, value) { return '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>'; };

    cadBlocks.forEach(function (block) {
      var dept = block.getAttribute("data-cad");
      var police = dept === "lapd" || dept === "lasd" || dept === "chp";
      var wantsRoster = police || dept === "dot" || dept === "comms";
      var rosterReq = wantsRoster ? getJSON((CFG.rosterApi || "/api/roster") + "?dept=" + encodeURIComponent(dept)).catch(function () { return null; }) : Promise.resolve(null);
      Promise.all([cadReq.catch(function () { return null; }), rosterReq]).then(function (res) {
        var cad = res[0], roster = res[1], city = cad && cad.city, rows = [], src = [];
        var onDuty = roster && Array.isArray(roster.members) ? roster.members.filter(function (m) { return m.onDuty; }).length : null;
        // CAD reports carry no department, so they are matched to roster names; show only real matches.
        var reports = reportsFor(cad, roster);
        if (!reports) reports = null;
        if (police) {
          if (roster) rows.push(stat(dept === "chp" ? "Officers" : dept === "lasd" ? "Deputies" : "Officers", fmt(roster.members.length)));
          if (onDuty != null) rows.push(stat("On duty now", fmt(onDuty)));
          if (reports != null) rows.push(stat("Reports, last " + cad.reports.days + " days", fmt(reports)));
          if (city) rows.push(stat("911 calls in the city, last 24 hours", fmt(city.calls.last24h)));
        } else if (dept === "comms") {
          if (city) rows.push(stat("Dispatchers on duty", fmt(city.departments.dispatch.online)));
          else if (onDuty != null) rows.push(stat("Dispatchers on duty", fmt(onDuty)));
          if (city) {
            rows.push(stat("Calls handled, last 24 hours", fmt(city.calls.last24h)));
            rows.push(stat("Calls waiting now", fmt(city.calls.waiting)));
          }
        } else if (dept === "dot") {
          if (city) rows.push(stat("Tow units on duty", fmt(city.departments.tow.online)));
          if (reports != null) rows.push(stat("Reports, last " + cad.reports.days + " days", fmt(reports)));
        } else if (dept === "civ") {
          if (city) rows.push(stat("Civilians on duty in the CAD", fmt(city.departments.civilian.online)));
          if (cad && cad.reports) rows.push(stat("Reports filed city-wide, last " + cad.reports.days + " days", fmt(cad.reports.total)));
        }
        if (!rows.length) return;
        if (roster) src.push("FiveRoster");
        if (cad) src.push("CDE CAD");
        $("[data-cad-stats]", block).innerHTML = rows.join("");
        var t = new Date((cad && cad.updated) || (roster && roster.updated));
        $("[data-cad-src]", block).textContent = "From " + src.join(" and ") + (isNaN(t) ? "" : ", updated " + t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })) + ".";
        block.hidden = false;
      });
    });
  }

  /* ---------- Links from config ---------- */
  var LINKS = { discord: CFG.discordInvite, status: CFG.statusPage, cad: CFG.cad, cadCommunity: CFG.cadCommunity, businesses: CFG.businesses, fivem: CFG.fivemJoinUrl };
  $$("[data-link]").forEach(function (a) {
    var url = LINKS[a.getAttribute("data-link")];
    if (url) a.href = url;
  });
  $$("[data-connect]").forEach(function (el) { if (CFG.connectCommand) el.textContent = CFG.connectCommand; });
  $$("[data-roster]").forEach(function (a) {
    var url = (CFG.rosters || {})[a.getAttribute("data-roster")];
    if (url) a.href = url;
  });
  var OPEN = CFG.applicationsOpen || {};
  var APPS = CFG.applications || {};
  $$("[data-apply]").forEach(function (a) {
    var key = a.getAttribute("data-apply");
    var url = APPS[key];
    if (url) a.href = url;
    if (OPEN[key] === false || !url || url === "#") {
      a.setAttribute("aria-disabled", "true");
      a.removeAttribute("target");
      a.textContent = OPEN[key] === false ? "Applications closed" : "Opening soon";
      a.addEventListener("click", function (e) { e.preventDefault(); });
    }
  });
  $$("[data-status]").forEach(function (el) {
    var open = OPEN[el.getAttribute("data-status")] !== false;
    el.textContent = open ? "Open" : "Closed";
    el.className = "tag " + (open ? "tag--open" : "tag--closed");
  });
  var hiring = $("[data-hiring]");
  if (hiring) {
    var depts = ["lapd", "lasd", "chp", "comms", "civ", "dot"];
    hiring.textContent = depts.filter(function (k) { return OPEN[k] !== false; }).length + " of " + depts.length;
  }
  if (CFG.previewVersionSwitch === false) $$("[data-preview-switch]").forEach(function (el) { el.hidden = true; });

  /* ---------- Copy connect command ---------- */
  var toast = $(".toast");
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast.t);
    showToast.t = setTimeout(function () { toast.classList.remove("show"); }, 2000);
  }
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var code = btn.parentNode.querySelector("code");
      var text = code ? code.textContent.trim() : "";
      var done = function () { btn.textContent = "Copied"; showToast("Copied. Paste it into your F8 console."); setTimeout(function () { btn.textContent = "Copy"; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { showToast(text); });
      else showToast(text);
    });
  });

  /* ---------- Page banner style (A or B) ---------- */
  var bannerEl = $("[data-banner]");
  if (bannerEl) {
    var pick = CFG.pageBanner === "b" ? "b" : "a";
    if (CFG.previewBannerSwitch !== false) {
      try { var saved = localStorage.getItem("pt-banner"); if (saved === "a" || saved === "b") pick = saved; } catch (e) { /* private mode */ }
    }
    var setBanner = function (v) {
      bannerEl.classList.toggle("banner-b", v === "b");
      $$("[data-banner-pick]").forEach(function (a) { if (a.getAttribute("data-banner-pick") === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    };
    setBanner(pick);
    $$("[data-banner-pick]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var v = a.getAttribute("data-banner-pick");
        try { localStorage.setItem("pt-banner", v); } catch (err) { /* private mode */ }
        setBanner(v);
      });
    });
  }
  if (CFG.previewBannerSwitch === false) $$("[data-banner-switch]").forEach(function (el) { el.hidden = true; });

  /* ---------- Department badges ---------- */
  var BADGES = CFG.badges || {};
  $$("[data-badge]").forEach(function (el) {
    var src = BADGES[el.getAttribute("data-badge")];
    if (!src) return;
    var img = new Image();
    img.alt = "";
    img.decoding = "async";
    img.onload = function () { el.textContent = ""; el.appendChild(img); el.classList.add("has-logo"); };
    img.src = src;
  });

  /* ---------- Live server status ----------
     First choice: the FiveStatus status page feed (no key needed, browser friendly).
     Fallback: the FiveM server list. Nothing is guessed if both fail. */
  var FS_SLUG = String(CFG.fivestatusSlug || "").trim();
  function getJSON(url) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 7000);
    return fetch(url, ctrl ? { signal: ctrl.signal, credentials: "omit" } : {})
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error(r.status); return r.json(); },
        function (e) { clearTimeout(t); throw e; });
  }
  function loadStatus() {
    if (!window.fetch) return Promise.reject(new Error("no fetch"));
    var fs = FS_SLUG ? getJSON("https://fivestatus.com/api/v1/status/" + encodeURIComponent(FS_SLUG)).then(function (j) {
      var srv = (j && j.servers && j.servers[0]) || {};
      return {
        online: srv.status ? srv.status === "operational" : j.status === "operational",
        label: srv.label || j.description || "",
        players: typeof srv.players === "number" ? srv.players : null,
        max: typeof srv.max_players === "number" ? srv.max_players : null,
        uptime: srv.uptime && typeof srv.uptime["30d"] === "number" ? srv.uptime["30d"] : (j.uptime && j.uptime["30d"]),
        changelog: Array.isArray(j.changelog) ? j.changelog.filter(function (c) { return c && typeof c === "object" && c.title; }) : [],
        incidents: Array.isArray(j.incidents) ? j.incidents : []
      };
    }) : Promise.reject(new Error("no slug"));
    return fs.catch(function () {
      var code = String(CFG.cfxCode || "").trim();
      if (!code) throw new Error("no code");
      return getJSON("https://servers-frontend.fivem.net/api/servers/single/" + encodeURIComponent(code)).then(function (json) {
        var d = json && json.Data;
        if (!d) throw new Error("no data");
        return { online: true, label: "Online", players: d.clients || 0, max: d.sv_maxclients || (d.vars && d.vars.sv_maxClients) || null, changelog: [], incidents: [] };
      });
    });
  }
  var needsStatus = $("[data-server-dot]") || $("[data-fs-card]") || $("[data-updates]");
  if (needsStatus) {
    var dots = $$("[data-server-dot], [data-fs-dot]");
    var lineEl = $("[data-server-line]"), stateEl = $("[data-server-state]"), playersEl = $("[data-server-players]"), labelEl = $("[data-server-label]");
    var card = $("[data-fs-card]");
    var unknown = function () {
      dots.forEach(function (d) { d.className = "dot"; });
      if (lineEl) lineEl.textContent = "Los Angeles, CA";
      if (stateEl) stateEl.textContent = "Server status";
      if (playersEl) playersEl.hidden = true;
      if (labelEl) labelEl.textContent = "The live player count isn't available right now. Use the full server status link below.";
    };
    loadStatus().then(function (st) {
      var count = st.players != null ? st.players + (st.max ? " of " + st.max : "") + " players" : "";
      dots.forEach(function (d) { d.className = "dot " + (st.online ? "on" : "off"); });
      if (lineEl) lineEl.textContent = (st.online ? "Online now" : (st.label || "Offline")) + (count ? ": " + count : "");
      if (stateEl) stateEl.textContent = st.online ? "City is online" : (st.label || "City is offline");
      if (playersEl && st.players != null) playersEl.innerHTML = esc(st.players) + (st.max ? "<small>/ " + esc(st.max) + "</small>" : "");
      if (card) {
        card.hidden = false;
        $("[data-fs-label]", card).textContent = st.label || (st.online ? "Operational" : "Offline");
        $("[data-fs-players]", card).textContent = count ? count + " in the city" : "";
        $("[data-fs-uptime]", card).textContent = typeof st.uptime === "number" ? st.uptime + "% uptime, last 30 days" : "";
      }
      var upd = $("[data-updates]");
      if (upd && st.changelog.length) {
        $("[data-updates-list]", upd).innerHTML = st.changelog.slice(0, 3).map(function (c) {
          var d = new Date(c.published_at);
          var when = isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
          var url = /^https:\/\//.test(c.url || "") ? c.url : "";
          return "<article><time>" + esc(when) + "</time><h3>" + esc(c.title) + "</h3><p>" + esc(c.excerpt || "") + "</p>" +
            (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">Read the update</a>' : "") + "</article>";
        }).join("");
        upd.hidden = false;
      }
    }, unknown).catch(function () { /* a bad feed item never breaks the page */ });
  }

  /* ---------- Player resources: search and filters ---------- */
  var resSearch = document.getElementById("res-search");
  if (resSearch) {
    var finds = $$("[data-find]").map(function (el) { return { el: el, text: el.textContent.toLowerCase(), cat: el.getAttribute("data-cat") }; });
    var groupsR = $$("[data-group]");
    var catNow = "All";
    var resEmpty = document.getElementById("res-empty");
    var applyRes = function () {
      var q = resSearch.value.trim().toLowerCase();
      finds.forEach(function (f) {
        var ok = (!q || f.text.indexOf(q) > -1) && (!f.cat || catNow === "All" || f.cat === catNow);
        // Category filter only narrows the directory; guide sections show when "All" is picked.
        if (!f.cat && catNow !== "All") ok = false;
        f.el.classList.toggle("hide", !ok);
        if (f.el.tagName === "DETAILS") f.el.open = !!(q && ok);
      });
      var any = false;
      groupsR.forEach(function (g) {
        var shown = $$("[data-find]", g).some(function (x) { return !x.classList.contains("hide"); }) || (g.hasAttribute("data-find") && !g.classList.contains("hide"));
        g.classList.toggle("hide", !shown);
        if (shown) any = true;
      });
      if (resEmpty) resEmpty.style.display = any ? "none" : "block";
    };
    resSearch.addEventListener("input", applyRes);
    $$("[data-cat-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        catNow = b.getAttribute("data-cat-filter");
        $$("[data-cat-filter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        applyRes();
      });
    });
    // A link to a guide section (#connect, #faq...) clears the filters first, so the section is visible.
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href^='#']");
      var t = a && document.getElementById(a.getAttribute("href").slice(1));
      if (!t || !(t.classList.contains("hide") || t.closest(".hide"))) return;
      catNow = "All";
      resSearch.value = "";
      $$("[data-cat-filter]").forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-cat-filter") === "All" ? "true" : "false"); });
      applyRes();
    });
    var pr = $(".pc-print");
    if (pr) pr.addEventListener("click", function () { window.print(); });
  }

  /* ---------- Hero motion: run only while on screen ---------- */
  var animEls = $$("[data-anim]");
  animEls.forEach(function (el) { el.classList.add("anim"); });
  if ("IntersectionObserver" in window && animEls.length) {
    var animIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle("paused", !en.isIntersecting); });
    });
    animEls.forEach(function (el) { animIO.observe(el); });
  }

  /* ---------- Hero reel (version B) ----------
     Screenshots that slowly pan, ready for clips: add CFG.heroClips =
     [{ src: "assets/video/x.mp4", poster: "assets/img/x.webp", caption: "..." }] */
  var reelWrap = $("[data-reel]");
  if (reelWrap) {
    var reel = $(".reel", reelWrap);
    var bars = $(".reel-bars", reelWrap);
    var cap = $("[data-reel-caption]", reelWrap);
    if (Array.isArray(CFG.heroClips) && CFG.heroClips.length) {
      reel.innerHTML = CFG.heroClips.map(function (c, i) {
        return '<div class="slide' + (i ? "" : " on") + '" data-caption="' + esc(c.caption || "") + '">' +
          '<video muted playsinline preload="' + (i ? "none" : "auto") + '" poster="' + esc(c.poster || "") + '" src="' + esc(c.src) + '"></video></div>';
      }).join("");
      bars.innerHTML = CFG.heroClips.map(function (c, i) { return '<button type="button" aria-label="Show clip ' + (i + 1) + '"' + (i ? "" : ' class="on"') + "><span></span></button>"; }).join("");
    }
    var slides = $$(".slide", reel);
    var barBtns = $$("button", bars);
    var DUR = 7000, idx = 0, timer = null, started = 0, left = DUR;
    var userPaused = reduceMotion, onScreen = true;
    reelWrap.style.setProperty("--dur", DUR + "ms");
    var load = function (i) {
      var img = slides[i] && $("img[data-src]", slides[i]);
      if (img) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); }
    };
    var video = function (i) { return slides[i] && $("video", slides[i]); };
    function go(i) {
      var v = video(idx);
      if (v) v.pause();
      slides[idx].classList.remove("on");
      idx = (i + slides.length) % slides.length;
      barBtns.forEach(function (b, k) { b.classList.remove("on"); b.classList.toggle("done", k < idx); });
      load(idx); load((idx + 1) % slides.length);
      // Restart the CSS animations on the newly shown slide and bar.
      var s = slides[idx], b = barBtns[idx];
      s.classList.remove("on"); void s.offsetWidth; s.classList.add("on");
      if (b) { void b.offsetWidth; b.classList.add("on"); }
      if (cap) cap.textContent = s.getAttribute("data-caption") || "";
      var nv = video(idx);
      if (nv) { nv.currentTime = 0; if (!isPaused()) nv.play().catch(function () {}); }
      left = DUR;
      schedule();
    }
    function isPaused() { return userPaused || !onScreen || document.hidden; }
    function schedule() {
      clearTimeout(timer); timer = null;
      reelWrap.classList.toggle("paused", isPaused());
      if (isPaused()) return;
      started = Date.now();
      var v = video(idx);
      if (v) {
        var cur = idx;
        var next = function () { if (cur === idx) go(idx + 1); };
        v.onended = next;
        v.onerror = next;
        if (isFinite(v.duration) && v.duration > 0) reelWrap.style.setProperty("--dur", Math.round(v.duration * 1000) + "ms");
        v.play().catch(function () { timer = setTimeout(next, left); });
        timer = setTimeout(next, Math.max(left, isFinite(v.duration) && v.duration > 0 ? v.duration * 1000 + 1500 : 30000));
        return;
      }
      timer = setTimeout(function () { go(idx + 1); }, left);
    }
    function pause() {
      if (timer) { clearTimeout(timer); timer = null; left = Math.max(400, left - (Date.now() - started)); }
      var v = video(idx); if (v) v.pause();
      reelWrap.classList.add("paused");
    }
    var pauseBtn = $(".reel-pause", reelWrap);
    var syncBtn = function () { pauseBtn.setAttribute("aria-label", userPaused ? "Play slideshow" : "Pause slideshow"); };
    pauseBtn.addEventListener("click", function () { userPaused = !userPaused; syncBtn(); if (userPaused) pause(); else schedule(); });
    barBtns.forEach(function (b, i) { b.addEventListener("click", function () { go(i); }); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); else schedule(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; if (onScreen) schedule(); else pause(); }).observe(reelWrap);
    }
    syncBtn();
    if (cap && slides[0]) cap.textContent = slides[0].getAttribute("data-caption") || "";
    load(1);
    if (video(0)) { load(0); }
    schedule();
  }

  /* ---------- Tabs (applications) ---------- */
  $$("[data-tabs]").forEach(function (wrap) {
    var tabs = $$('[role="tab"]', wrap);
    function activate(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute("aria-controls"));
        if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
      if (history.replaceState) history.replaceState(null, "", "#" + tab.id.replace(/^tab-/, ""));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { activate(t); });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") n = tabs[0];
        if (e.key === "End") n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); activate(n, true); }
      });
    });
    var fromHash = function () {
      var start = location.hash && document.getElementById("tab-" + location.hash.slice(1));
      if (start && tabs.indexOf(start) > -1) activate(start);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
  });

  /* ---------- Scroll spy for page tables of contents ---------- */
  function scrollSpy() {
    $$(".toc, .jump").forEach(function (nav) {
      if (nav._spy) nav._spy.disconnect();
      var links = $$("a[href^='#']", nav);
      if (!links.length || !("IntersectionObserver" in window)) return;
      var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }).filter(Boolean);
      nav._spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) {
            var on = a.getAttribute("href") === "#" + en.target.id;
            a.classList.toggle("on", on);
            var box = a.parentNode;
            if (on && box.scrollWidth > box.clientWidth + 4) {
              box.scrollLeft = a.offsetLeft - box.clientWidth / 2 + a.clientWidth / 2;
            }
          });
        });
      }, { rootMargin: "-30% 0px -60% 0px" });
      targets.forEach(function (t) { nav._spy.observe(t); });
    });
  }
  window.PT_scrollSpy = scrollSpy;
  scrollSpy();

  /* ---------- Rule search ---------- */
  var ruleSearch = document.getElementById("rule-search");
  if (ruleSearch) {
    var groups = $$(".rule-group").map(function (g) {
      return { el: g, link: $('.toc a[href="#' + g.id + '"]'), rules: $$(".rule", g).map(function (r) { return { el: r, text: r.textContent.toLowerCase() }; }) };
    });
    var emptyRules = document.getElementById("rule-empty");
    ruleSearch.addEventListener("input", function () {
      var q = ruleSearch.value.trim().toLowerCase();
      var any = false;
      groups.forEach(function (g) {
        var shown = 0;
        g.rules.forEach(function (r) {
          var ok = !q || r.text.indexOf(q) > -1;
          r.el.classList.toggle("hide", !ok);
          if (q && ok) r.el.open = true;
          if (!q) r.el.open = false;
          if (ok) shown++;
        });
        g.el.classList.toggle("hide", !shown);
        if (g.link) g.link.hidden = !shown;
        if (shown) any = true;
      });
      if (emptyRules) emptyRules.style.display = any ? "none" : "block";
    });
  }
  // Open a rule linked by hash.
  var openHashRule = function () {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && target.tagName === "DETAILS") target.open = true;
  };
  openHashRule();
  window.addEventListener("hashchange", openHashRule);

  /* ---------- GitHub reader (cached, for gallery and penal code dates) ---------- */
  var GH = CFG.github || {};
  function ghGet(path, maxAgeMin, slim) {
    var key = "pt-gh:" + GH.owner + "/" + GH.repo + ":" + path;
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { cached = null; }
    if (cached && Date.now() - cached.t < maxAgeMin * 60000) return Promise.resolve(cached.d);
    if (!GH.owner || !GH.repo || !window.fetch) return cached ? Promise.resolve(cached.d) : Promise.reject(new Error("no repo"));
    return fetch("https://api.github.com/repos/" + encodeURIComponent(GH.owner) + "/" + encodeURIComponent(GH.repo) + "/" + path, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (slim) d = slim(d);
        try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d: d })); } catch (e) { /* storage full */ }
        return d;
      })
      .catch(function (err) { if (cached) return cached.d; throw err; });
  }
  window.PT_ghGet = ghGet;
  // Drop cached GitHub answers older than 30 days so storage never fills up.
  try {
    for (var k = localStorage.length - 1; k >= 0; k--) {
      var name = localStorage.key(k);
      if (name && name.indexOf("pt-gh:") === 0) {
        var item = JSON.parse(localStorage.getItem(name) || "null");
        if (!item || Date.now() - item.t > 30 * 864e5) localStorage.removeItem(name);
      }
    }
  } catch (e) { /* storage blocked */ }

  /* ---------- Gallery ----------
     Photos come from assets/img/gallery/<category>/ in the GitHub repo, newest first.
     If GitHub can't be reached, the photos bundled with the site are shown. */
  var GALLERY_DIR = "assets/img/gallery/";
  var CATS = ["patrol", "pursuits", "civilian", "events", "scenery"];
  var IMG = /\.(png|jpe?g|webp|gif|avif)$/i;
  var BUNDLED = ["patrol/ptrp-chp-charger-lights.webp", "patrol/ptrp-lapd-sergeant-gear.webp", "patrol/ptrp-chp-arrest.webp", "civilian/ptrp-night-lineup.webp", "patrol/ptrp-lasd-tahoe-snow.webp", "patrol/ptrp-chp-park1.webp", "patrol/ptrp-lasd-tahoe-parked.webp", "patrol/ptrp-lspd-bikes.webp", "civilian/mustangltd.webp",
    "patrol/sstbacoe.webp", "patrol/ptrp-palmdale-patrol-meet.webp", "civilian/civtruck.webp", "patrol/gamewarden.webp", "patrol/intergationlspd.webp",
    "civilian/ravetruck.webp", "patrol/ptrp-chp-park2.webp", "civilian/graytruckinsanady.webp", "patrol/lspdcarone.webp"];
  function bundled() {
    return BUNDLED.map(function (p) {
      var src = GALLERY_DIR + p;
      return { src: src, thumb: src.replace(IMG, ".thumb.webp"), category: p.split("/")[0], desc: (CFG.galleryCaptions || {})[p.split("/")[1]] || "" };
    });
  }
  function loadGallery() {
    var branch = GH.branch || "main";
    return ghGet("git/trees/" + encodeURIComponent(branch) + "?recursive=1", 10, function (t) {
      // Keep only gallery image paths, so the cache stays small.
      return { tree: (t.tree || []).filter(function (f) { return f.type === "blob" && f.path.indexOf(GALLERY_DIR) === 0 && IMG.test(f.path); }).map(function (f) { return { type: "blob", path: f.path }; }) };
    }).then(function (tree) {
      var paths = {};
      (tree.tree || []).forEach(function (f) { if (f.type === "blob" && f.path.indexOf(GALLERY_DIR) === 0 && IMG.test(f.path)) paths[f.path] = true; });
      var captions = CFG.galleryCaptions || {};
      var photos = Object.keys(paths).filter(function (p) {
        var parts = p.slice(GALLERY_DIR.length).split("/");
        return parts.length === 2 && CATS.indexOf(parts[0]) > -1 && !/\.thumb\.[a-z]+$/i.test(parts[1]);
      }).map(function (p) {
        var parts = p.slice(GALLERY_DIR.length).split("/");
        var thumb = p.replace(IMG, ".thumb.webp");
        return { src: p, thumb: paths[thumb] ? thumb : "", category: parts[0], desc: captions[parts[1]] || "", date: "" };
      });
      if (!photos.length) return bundled();
      return ghGet("commits?path=" + encodeURIComponent(GALLERY_DIR.slice(0, -1)) + "&sha=" + encodeURIComponent(branch) + "&per_page=10", 10, function (list) { return (Array.isArray(list) ? list : []).map(function (c) { return { sha: c.sha }; }); })
        .then(function (commits) {
          return Promise.all((commits || []).map(function (c) { return ghGet("commits/" + c.sha, 60 * 24 * 30, function (d) {
            return { commit: { committer: { date: (d.commit && d.commit.committer && d.commit.committer.date) || "" } }, files: (d.files || []).map(function (f) { return { filename: f.filename }; }) };
          }).catch(function () { return null; }); }));
        })
        .then(function (details) {
          var dates = {};
          details.forEach(function (d) {
            if (!d || !d.files) return;
            var when = (d.commit && d.commit.committer && d.commit.committer.date) || "";
            d.files.forEach(function (f) { if (!dates[f.filename] || dates[f.filename] < when) dates[f.filename] = when; });
          });
          photos.forEach(function (it) { it.date = dates[it.src] || ""; });
        }, function () { /* no dates: keep name order */ })
        .then(function () {
          photos.sort(function (a, b) { return a.date !== b.date ? (a.date < b.date ? 1 : -1) : (a.src < b.src ? -1 : 1); });
          return photos;
        });
    }).catch(function () { return bundled(); });
  }
  var grid = document.getElementById("gallery-grid");
  if (grid) {
    var start = function () { loadGallery().then(function (list) { buildGallery(grid, list); }); };
    if (grid.hasAttribute("data-limit") && "IntersectionObserver" in window) {
      // Home page strip: wait until it is near the screen.
      var gio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { gio.disconnect(); start(); } }, { rootMargin: "400px" });
      gio.observe(grid);
    } else start();
  }
  function catLabel(c) { return c ? c.charAt(0).toUpperCase() + c.slice(1) : ""; }
  function label(it) { return catLabel(it.category) + " photo" + (it.desc ? ": " + it.desc : ""); }
  function buildGallery(grid, list) {
    var limit = parseInt(grid.getAttribute("data-limit"), 10);
    var items = limit ? list.slice(0, limit) : list;
    if (!items.length) {
      grid.outerHTML = '<p class="empty" style="display:block">Photos are coming soon. Share your best shots in our Discord.</p>';
      return;
    }
    grid.innerHTML = items.map(function (it, i) {
      return '<button type="button" class="shot" data-cat="' + esc(it.category) + '" data-i="' + i + '" aria-label="Open ' + esc(label(it)) + '">' +
        '<img src="' + esc(it.thumb || it.src) + '" alt="' + esc(label(it)) + '" width="640" height="400" loading="lazy" decoding="async">' +
        "<span>" + esc(catLabel(it.category)) + "</span></button>";
    }).join("");
    var none = document.createElement("p");
    none.className = "empty";
    none.textContent = "No photos in this category yet. Share yours in our Discord.";
    grid.parentNode.insertBefore(none, grid.nextSibling);

    $$("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-filter");
        $$("[data-filter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        var shown = 0;
        $$(".shot", grid).forEach(function (g) {
          var hide = f !== "all" && g.getAttribute("data-cat") !== f;
          g.classList.toggle("hide", hide);
          if (!hide) shown++;
        });
        none.style.display = shown ? "none" : "block";
      });
    });

    var lb = document.getElementById("lightbox");
    if (!lb) {
      // Home strip: open the gallery page instead of a viewer.
      grid.addEventListener("click", function () { location.href = "gallery.html"; });
      return;
    }
    var media = $(".lb-media", lb), capEl = $(".lb-cap", lb), current = 0, lastFocus = null;
    function visible() { return $$(".shot", grid).filter(function (g) { return !g.classList.contains("hide"); }).map(function (g) { return +g.getAttribute("data-i"); }); }
    function show(i) {
      current = i;
      var it = items[i];
      media.innerHTML = '<img src="' + esc(it.src) + '" alt="' + esc(label(it)) + '">';
      capEl.textContent = catLabel(it.category) + (it.desc ? ": " + it.desc : "");
    }
    function step(d) { var v = visible(); if (!v.length) return; show(v[(v.indexOf(current) + d + v.length) % v.length]); }
    function close() { lb.classList.remove("open"); document.body.style.overflow = ""; $$("body > :not(#lightbox)").forEach(function (el) { el.inert = false; }); if (lastFocus) lastFocus.focus(); }
    grid.addEventListener("click", function (e) {
      var item = e.target.closest(".shot");
      if (!item) return;
      lastFocus = item;
      show(+item.getAttribute("data-i"));
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
      $$("body > :not(#lightbox)").forEach(function (el) { el.inert = true; });
      $(".lb-close", lb).focus();
    });
    $(".lb-close", lb).addEventListener("click", close);
    $(".lb-prev", lb).addEventListener("click", function () { step(-1); });
    $(".lb-next", lb).addEventListener("click", function () { step(1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "Tab") {
        var f = $$("button", lb), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
})();
