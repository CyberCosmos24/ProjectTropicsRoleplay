/* =========================================================
   PENAL CODE PAGE
   Reads the CAD charges export (assets/data/penal-code.csv)
   directly, then renders it with search and class filters.
   To update: upload a new CSV over the old one on GitHub.
   ========================================================= */
(function () {
  "use strict";
  var CSV_PATH = "assets/data/penal-code.csv";
  // Chapter names by chapter number (the part of the code before the dot).
  var CHAPTERS = {
    1: "Crimes Against Persons",
    2: "Crimes Against Property",
    3: "Sex Offenses",
    4: "Crimes Against Public Justice",
    5: "Crimes Against Public Peace",
    6: "Public Health & Controlled Substances",
    7: "Animals, Children & Dependents",
    8: "Vehicle Code",
    9: "Weapons Offenses",
    10: "Commercial Vehicle Offenses",
    11: "Aviation Offenses",
    12: "Maritime Offenses",
    13: "Fish & Wildlife Offenses",
    14: "Crimes Against the State",
    20: "Arson"
  };
  var SMALL = ["a", "an", "and", "as", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "with", "without", "via"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  var content = document.getElementById("pc-content");
  if (!content) return;
  var byId = function (id) { return document.getElementById(id); };
  var CFG = window.PT_CONFIG || {};

  /* ---- CSV reading ---- */
  function parseCSV(text) {
    var rows = [], row = [], field = "", q = false;
    text = text.replace(/^\uFEFF/, "");
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += ch;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    var head = (rows.shift() || []).map(function (h) { return h.trim(); });
    return rows.filter(function (r) { return r.some(function (v) { return v.trim(); }); }).map(function (r) {
      var o = {};
      head.forEach(function (h, k) { o[h] = r[k] == null ? "" : r[k]; });
      return o;
    });
  }
  // CAD exports drop trailing zeros (1.1 means 1.10). Restore them.
  function normalizeCode(code) {
    code = String(code || "").trim();
    var m = /^(\d+)\.(\d+)([A-Za-z]*)$/.exec(code);
    if (!m) return { code: code, key: [999, 999, code] };
    var num = m[2].length === 1 ? m[2] + "0" : m[2];
    var suffix = m[3].toUpperCase();
    return { code: m[1] + "." + num + suffix, key: [+m[1], +num, suffix] };
  }
  // Capitalize words that start lowercase (except small joining words); keep the rest as written.
  function tidyTitle(text) {
    return String(text || "").trim().split(" ").map(function (w, i) {
      if (!w || !/^[a-z]/.test(w)) return w;
      if (i && SMALL.indexOf(w) > -1) return w;
      return w.split("-").map(function (p) { return p.charAt(0).toUpperCase() + p.slice(1); }).join("-");
    }).join(" ");
  }
  function titleCase(text) {
    return String(text || "").trim().toLowerCase().replace(/(^|[^a-z])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  function toInt(v) { var n = parseFloat(v); return isFinite(n) ? Math.trunc(n) : 0; }
  function cmpKey(a, b) {
    for (var i = 0; i < 3; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; }
    return 0;
  }
  function buildData(rows) {
    var charges = rows.filter(function (r) { return String(r.Code || "").trim(); }).map(function (r) {
      var n = normalizeCode(r.Code);
      return {
        code: n.code, key: n.key,
        name: tidyTitle(r.Description),
        severity: titleCase(r.Severity),
        fine: toInt(r.Fine), jail: toInt(r["Jail (minutes)"]), points: toInt(r.Points)
      };
    });
    charges.sort(function (a, b) { return cmpKey(a.key, b.key); });
    var chapters = [];
    charges.forEach(function (c) {
      var num = c.key[0];
      if (!chapters.length || chapters[chapters.length - 1].num !== num) {
        chapters.push({ num: num, title: CHAPTERS[num] || "Chapter " + num, charges: [] });
      }
      delete c.key;
      chapters[chapters.length - 1].charges.push(c);
    });
    return { chapters: chapters };
  }
  function formatDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear();
  }

  fetch(CSV_PATH, { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (text) {
      var data = buildData(parseCSV(text));
      if (!data.chapters.length) throw new Error("empty");
      render(data);
      if (window.PT_scrollSpy) window.PT_scrollSpy();
      // Scroll to a chapter link like penal-code.html#ch-8 now that it exists.
      if (/^#ch-\d+$/.test(location.hash) && byId(location.hash.slice(1))) byId(location.hash.slice(1)).scrollIntoView();
      var updated = byId("pc-updated");
      if (!updated) return;
      if (CFG.penalCodeUpdated) { updated.textContent = "Updated " + CFG.penalCodeUpdated; return; }
      var gh = CFG.github || {};
      if (window.PT_ghGet) {
        window.PT_ghGet("commits?path=" + encodeURIComponent(CSV_PATH) + "&sha=" + encodeURIComponent(gh.branch || "main") + "&per_page=1", 60)
          .then(function (c) {
            var when = c && c[0] && c[0].commit && c[0].commit.committer && c[0].commit.committer.date;
            if (when && formatDate(when)) updated.textContent = "Updated " + formatDate(when);
          }, function () { /* date is optional */ });
      }
    })
    .catch(function () {
      var empty = byId("pc-empty");
      if (empty) { empty.textContent = "The penal code could not be loaded. Refresh the page to try again."; empty.style.display = "block"; }
    });

  function render(data) {

  var money = function (n) { return n ? "$" + n.toLocaleString("en-US") : "&ndash;"; };
  var mins = function (n) { return n ? n + " min" : "&ndash;"; };
  var pts = function (n) { return n ? String(n) : "&ndash;"; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pad = function (n) { return n < 10 ? "0" + n : String(n); };

  var total = 0, counts = { all: 0, Felony: 0, Misdemeanor: 0, Infraction: 0 };
  data.chapters.forEach(function (ch) {
    ch.charges.forEach(function (c) { total++; counts.all++; if (counts[c.severity] !== undefined) counts[c.severity]++; });
  });
  if (byId("pc-total")) byId("pc-total").textContent = total + " charges";
  document.querySelectorAll(".pc-filter").forEach(function (b) {
    var n = counts[b.getAttribute("data-sev")];
    var span = b.querySelector(".pc-count");
    if (span && n !== undefined) span.textContent = n;
  });

  var chapterNav = byId("pc-chapters");
  if (chapterNav) chapterNav.innerHTML = data.chapters.map(function (ch) {
    return '<a href="#ch-' + esc(ch.num) + '"><span class="pc-ch-num">' + pad(ch.num) + "</span>" + esc(ch.title) + "</a>";
  }).join("");

  content.innerHTML = data.chapters.map(function (ch) {
    return '<div class="rule-group pc-chapter" id="ch-' + esc(ch.num) + '">' +
      '<h2><span class="num">' + pad(ch.num) + "</span>" + esc(ch.title) + "</h2>" +
      '<table class="pc-table"><thead><tr><th scope="col">Code</th><th scope="col">Charge</th><th scope="col">Class</th><th scope="col" class="r">Fine</th><th scope="col" class="r">Jail</th><th scope="col" class="r">Points</th></tr></thead><tbody>' +
      ch.charges.map(function (c) {
        var sev = String(c.severity || "").toLowerCase().replace(/[^a-z]/g, "");
        return '<tr data-sev="' + esc(c.severity) + '" data-search="' + esc((c.code + " " + c.name).toLowerCase()) + '">' +
          '<td class="pc-code" data-label="Code">' + esc(c.code) + "</td>" +
          '<td class="pc-name" data-label="Charge">' + esc(c.name) + "</td>" +
          '<td data-label="Class"><span class="sev sev-' + sev + '">' + esc(c.severity) + "</span></td>" +
          '<td class="r pc-num" data-label="Fine">' + money(c.fine) + "</td>" +
          '<td class="r pc-num" data-label="Jail">' + mins(c.jail) + "</td>" +
          '<td class="r pc-num" data-label="Points">' + pts(c.points) + "</td>" +
          "</tr>";
      }).join("") +
      "</tbody></table></div>";
  }).join("");

  var search = byId("pc-search");
  var empty = byId("pc-empty");
  var sevFilter = "all";
  // Look up rows, their search text and the chapter links once, not on every keystroke.
  var chapters = Array.prototype.map.call(content.querySelectorAll(".pc-chapter"), function (g) {
    return {
      el: g,
      link: chapterNav ? chapterNav.querySelector('a[href="#' + g.id + '"]') : null,
      rows: Array.prototype.map.call(g.querySelectorAll("tbody tr"), function (tr) {
        return { el: tr, sev: tr.getAttribute("data-sev"), text: tr.getAttribute("data-search") };
      })
    };
  });
  function apply() {
    var q = search ? search.value.trim().toLowerCase() : "";
    var any = false;
    chapters.forEach(function (ch) {
      var shown = 0;
      ch.rows.forEach(function (row) {
        var ok = (sevFilter === "all" || row.sev === sevFilter) && (!q || row.text.indexOf(q) > -1);
        if (row.el.hidden === ok) row.el.hidden = !ok;
        if (ok) shown++;
      });
      ch.el.hidden = shown === 0;
      if (ch.link) ch.link.hidden = shown === 0;
      if (shown) any = true;
    });
    if (empty) empty.style.display = any ? "none" : "block";
  }
  if (search) search.addEventListener("input", apply);
  document.querySelectorAll(".pc-filter").forEach(function (b) {
    b.addEventListener("click", function () {
      sevFilter = b.getAttribute("data-sev");
      document.querySelectorAll(".pc-filter").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      apply();
    });
  });
  var printBtn = document.querySelector(".pc-print");
  if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
  }
})();
