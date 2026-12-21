/* =========================================================
   PROJECT TROPICS — HOLIDAY THEME (optional, temporary)
   Turn it on, off or set dates in assets/js/config.js -> holiday.
   Outside the dates this file does nothing and holiday.css is
   never downloaded, so the normal site stays exactly as it is.
   To remove it completely: delete this file, holiday.css and the
   <script src="assets/js/holiday.js"> line on each page.
   Test any time: add ?holiday=on (or ?holiday=off) to a page URL.
   ========================================================= */
(function () {
  "use strict";
  var H = (window.PT_CONFIG || {}).holiday;
  if (!H || !H.theme) return;
  var doc = document.documentElement;
  var KEY = "pt-holiday-hidden";  // one choice for the whole season, including New Year's Day

  function inWindow() {
    var now = new Date();
    var md = String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    var s = H.start || "12-01", e = H.end || "12-31";
    // Handles ranges that cross New Year, like 12-01 to 01-01
    return s <= e ? (md >= s && md <= e) : (md >= s || md <= e);
  }

  var force = (location.search.match(/[?&]holiday=(on|off)/) || [])[1];
  var active = force ? force === "on" : H.mode === "on" || (H.mode === "auto" && inWindow());
  if (!active) return;

  // Load the holiday styles only when needed
  var css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "assets/css/holiday.css";
  document.head.appendChild(css);

  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var deco = [];

  function build() {
    var header = document.querySelector(".site-header");
    // String of lights under the header
    if (H.lights !== false && header) {
      var lights = document.createElement("div");
      lights.className = "xmas-lights";
      lights.setAttribute("aria-hidden", "true");
      for (var i = 0; i < 40; i++) lights.appendChild(document.createElement("i"));
      header.appendChild(lights);
      deco.push(lights);
    }
    // Snowfall (skipped for visitors who turned off motion)
    if (H.snow !== false && !reduceMotion) {
      var snow = document.createElement("div");
      snow.className = "xmas-snow";
      snow.setAttribute("aria-hidden", "true");
      for (var j = 0; j < 36; j++) {
        var f = document.createElement("i");
        f.style.left = Math.random() * 100 + "%";
        f.style.animationDuration = 8 + Math.random() * 10 + "s";
        f.style.animationDelay = -Math.random() * 18 + "s";
        f.style.setProperty("--size", 3 + Math.random() * 5 + "px");
        f.style.setProperty("--drift", (Math.random() * 60 - 30) + "px");
        snow.appendChild(f);
      }
      document.body.appendChild(snow);
      deco.push(snow);
    }
    // Message strip at the top of the page
    if (H.banner && header) {
      var bar = document.createElement("div");
      bar.className = "xmas-banner";
      bar.textContent = H.banner;
      header.parentNode.insertBefore(bar, header);
      deco.push(bar);
    }
  }


  /* ---------- Version 2 extras: sleigh, rooftop lights, tree, countdown ---------- */
  var SVGNS = "http://www.w3.org/2000/svg";
  var BULBS = ["#FF3B3B", "#2FBF71", "#FCBD3D", "#4FA3FF", "#F49BD8"];

  function deer(x, y, lead, delay) {
    // One galloping reindeer, facing right. The lead one gets a glowing red nose.
    return '<g transform="translate(' + x + ' ' + y + ')"><g class="deer" style="animation-delay:' + delay + 's">' +
      '<ellipse cx="24" cy="26" rx="15" ry="6.5"/>' +
      '<path d="M33,22 L41,11 L46,13 L39,28 Z"/>' +
      '<ellipse cx="46" cy="12" rx="6" ry="3.3" transform="rotate(14 46 12)"/>' +
      '<path class="lines" d="M36,29 L44,34 L49,33 M33,30 L38,37 L43,40 M14,29 L6,33 L1,31 M17,30 L11,37 L6,40 M43,9 L41,1 M41.5,4 L37,2 M44,9 L48,1 M46.5,4 L51,3 M10,24 L5,20"/>' +
      (lead ? '<circle class="nose" cx="52.5" cy="13.5" r="2.6"/>' : "") + "</g></g>";
  }

  function sleighSVG() {
    return '<svg class="xmas-sleigh" viewBox="0 0 310 72" aria-hidden="true" focusable="false">' +
      '<path class="lines" d="M70,34 Q170,44 292,28"/>' +                                   // reins
      '<g class="sled">' +
        '<path class="lines" d="M4,62 Q2,68 10,68 H70 Q78,68 82,60 M20,52 V67 M58,52 V67"/>' +   // runner + struts
        // Sack of toys behind Santa
        '<path class="sack" d="M12,44 C6,40 8,26 17,21 C22,18 29,19 31,24 C35,31 35,40 31,44 Z M17,21 L18,15 L23,18 L22,21 Z"/>' +
        '<rect class="gift" x="7" y="15" width="9" height="8" rx="1"/><path class="ribbon" d="M11.5,15 V23 M7,19 H16"/>' +
        // Santa: red coat, white fur trim, black belt, white beard, floppy hat with pom-pom
        '<g class="santa">' +
          '<path class="suit" d="M34,46 C32,31 38,23 48,23 C58,23 62,31 60,46 Z"/>' +
          '<path class="fur" d="M56,26 C59,32 61,38 60,46 L56,46 C57,39 56,32 53,27 Z"/>' +
          '<rect class="belt" x="34" y="37" width="26" height="4.5"/><rect class="buckle" x="54" y="36.5" width="5" height="5.5" rx="1"/>' +
          '<path class="arm" d="M52,29 L67,33"/><circle class="fur" cx="66" cy="33" r="3.3"/><circle class="mitt" cx="70" cy="33.4" r="3"/>' +
          '<circle class="face" cx="51" cy="15.5" r="5.6"/>' +
          '<path class="fur" d="M45,15 C44,25 48,31 53,31.5 C58,31 61,25 57.5,15.5 C56,19 53.5,20 51,20 C48,20 46,18 45,15 Z"/>' +
          '<circle class="nosey" cx="55.6" cy="15.6" r="1.5"/><circle class="eye" cx="53.6" cy="13.4" r=".85"/>' +
          '<path class="suit" d="M44.5,11.5 C45,4 50,1 55,3.5 C58.5,5.5 59,9 58,11.5 Z M48,4 C42,2 37,4 35,10 L38.5,11 C40,7 44,6.5 48.5,7 Z"/>' +
          '<rect class="fur" x="43.5" y="9.6" width="16" height="4.2" rx="2.1"/><circle class="fur" cx="35.6" cy="11" r="3"/>' +
        '</g>' +
        // Sleigh body in front, with a gold trim line
        '<path d="M6,24 Q2,19 8,18 Q14,18 16,28 Q20,42 30,42 H64 Q70,42 74,34 L81,36 Q77,53 62,53 H26 Q10,53 6,24 Z"/>' +
        '<path class="trim" d="M10,21 Q15,22 17,30 Q21,44 30,45 H64 Q71,45 76,37"/>' +
      "</g>" +
      deer(92, 10, false, 0) + deer(142, 6, false, .2) + deer(192, 10, false, .4) + deer(242, 6, true, .6) +
      "</svg>";
  }

  function el(name, attrs) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function decorateSkyline(svg) {
    var city = svg.querySelector(".city");
    if (!city) return;
    var g = el("g", { "class": "xmas-roofs" });
    // Every flat-roofed building in the skyline art is "Mx,y h w ...": add snow and lights on top
    var re = /M(-?[\d.]+),(-?[\d.]+)h([\d.]+)v/g, m, n = 0;
    while ((m = re.exec(city.getAttribute("d")))) {
      var x = +m[1], y = +m[2], w = +m[3];
      g.appendChild(el("rect", { "class": "snowcap", x: x + 1, y: y - 3, width: w - 2, height: 4.5, rx: 2.2 }));
      for (var bx = x + 5; bx < x + w - 3; bx += 9) {
        g.appendChild(el("circle", { "class": "bulb b" + (n % 3), cx: bx, cy: y + 4.5, r: 1.7, fill: BULBS[n++ % BULBS.length] }));
      }
    }
    // A big lit tree in the middle of the city
    var tx = 1105, tree = el("g", { "class": "xmas-tree", transform: "translate(" + (tx * -0.35) + " " + (294 * -0.35) + ") scale(1.35)" });
    tree.appendChild(el("path", { "class": "city", d: "M" + tx + ",172 L" + (tx - 28) + ",214 H" + (tx + 28) + " Z M" + tx + ",194 L" + (tx - 40) + ",250 H" + (tx + 40) + " Z M" + tx + ",222 L" + (tx - 54) + ",294 H" + (tx + 54) + " Z" }));
    [[0,186],[-10,206],[12,204],[-22,236],[4,230],[24,240],[-34,276],[-12,266],[10,280],[30,270],[44,288],[-46,290]].forEach(function (p, i) {
      tree.appendChild(el("circle", { "class": "bulb b" + (i % 3), cx: tx + p[0], cy: p[1], r: 2.6, fill: BULBS[i % BULBS.length] }));
    });
    tree.appendChild(el("path", { "class": "star", d: "M" + tx + ",156 l3.5,8 8.5,.6 -6.5,5.5 2,8.4 -7.5,-4.5 -7.5,4.5 2,-8.4 -6.5,-5.5 8.5,-.6 Z" }));
    g.appendChild(tree);
    svg.appendChild(g);
    deco.push(g);
  }

  function countdown() {
    var now = new Date(), y = now.getFullYear();
    var xmas = new Date(y, 11, 25), today = new Date(y, now.getMonth(), now.getDate());
    var days = Math.round((xmas - today) / 864e5);
    if (days === 0) return "Merry Christmas!";
    if (days === 1) return "1 day until Christmas";
    if (days > 1 && days <= 31) return days + " days until Christmas";
    return "";
  }

  function buildFestive() {
    document.querySelectorAll(".sky .skyline, .page-head .skyline").forEach(decorateSkyline);
    // Santa flies over the big city scene at the bottom of the home page,
    // and over the banner on the other pages
    document.querySelectorAll(".cta.sky, .page-head.banner-b").forEach(function (sec) {
      var wrap = document.createElement("div");
      wrap.className = "xmas-flight" + (reduceMotion ? " still" : "");
      wrap.setAttribute("aria-hidden", "true");
      wrap.innerHTML = sleighSVG();
      sec.appendChild(wrap);
      deco.push(wrap);
    });
    var bar = document.querySelector(".xmas-banner"), c = countdown();
    if (bar && c) {
      var chip = document.createElement("span");
      chip.className = "xmas-count";
      chip.textContent = c;
      bar.appendChild(chip);
    }
  }

  var buttons = [];
  function set(on, fromUrl) {
    if (on) doc.setAttribute("data-holiday", H.theme); else doc.removeAttribute("data-holiday");
    deco.forEach(function (el) { el.hidden = !on; });
    var label = on ? "Hide holiday theme" : "Show holiday theme";
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.title = label;
      if (b.classList.contains("in-menu")) b.lastChild.textContent = label; else b.setAttribute("aria-label", label);
    });
    if (fromUrl) return;  // ?holiday=on is for testing and never changes a visitor's saved choice
    try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, "1"); } catch (e) { /* private mode */ }
  }

  // Snowflake button next to the light/dark switch, and a copy in the phone menu
  var FLAKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.5l3.4-.4-1-3.2M20 13.5l-3.4.4 1 3.2M4 13.5l3.4.4-1 3.2M20 10.5l-3.4-.4 1-3.2"/></svg>';
  function makeButton(cls) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.innerHTML = FLAKE + (cls.indexOf("in-menu") > -1 ? "<span></span>" : "");
    b.addEventListener("click", function () { set(!doc.hasAttribute("data-holiday")); });
    buttons.push(b);
    return b;
  }
  var btn = makeButton("icon-btn holiday-toggle");
  var nav = document.querySelector(".nav");
  if (nav) {
    // Before the last menu link, so the menu's keyboard focus loop still reaches it
    var navLinks = nav.querySelectorAll("a");
    nav.insertBefore(makeButton("holiday-toggle in-menu"), navLinks.length ? navLinks[navLinks.length - 1] : null);
  }

  // Add the decorations once holiday.css has loaded, so nothing shows unstyled on a slow connection
  var started = false;
  function start() {
    if (started) return;
    started = true;
    build();
    if (H.festive !== false) buildFestive();
    var tools = document.querySelector(".header-tools");
    var themeBtn = tools && tools.querySelector(".theme-toggle");
    if (tools) tools.insertBefore(btn, themeBtn ? themeBtn.nextSibling : tools.firstChild);

    var hidden = false;
    try { hidden = localStorage.getItem(KEY) === "1"; } catch (e) { /* private mode */ }
    if (force === "on") set(true, true); else set(!hidden);
  }
  css.onload = start;
  css.onerror = function () { started = true; };  // no styles, no decorations
})();
