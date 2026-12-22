/* LCDGA Lost Discs — public found list, claims, lost reports, volunteer intake & log.
   Vanilla JS, no build step. Mounts into <div id="lost-discs-app" data-api="https://..."></div>.
   data-api="demo" runs an in-browser demo (sample data in localStorage key lcdga_lost_discs_demo_v1, shared with board-portal.html).
   If data-api is empty/missing or the API can't be reached, shows a friendly fallback
   pointing to the course Facebook groups and drop-box locations. */
(function () {
  "use strict";

  var API_BASE_DEFAULT = ""; // optional constant fallback if data-api isn't set on the container

  var COURSES = {
    "indian-park": { name: "Indian Park", town: "Montoursville", box: "Drop slot on the red old pool house building, between holes 2 and 3.", fb: "https://www.facebook.com/groups/745819996052408" },
    "willowan": { name: "Willowan", town: "Trout Run", box: "Drop box on the building near the Eagle Mural.", fb: "https://www.facebook.com/groups/397177242349536" },
    "lime-bluff": { name: "Lime Bluff", town: "Hughesville", box: "Drop box near hole 1's tee box, at the Wind Wizards logo sign.", fb: "https://www.facebook.com/groups/272670527225" }
  };
  var COURSE_KEYS = Object.keys(COURSES);
  var COLORS = [
    ["Red", "#d62828"], ["Orange", "#f28c28"], ["Yellow", "#f2d21b"], ["Green", "#2e9d4f"], ["Blue", "#1f6fd1"],
    ["Purple", "#7b3fb5"], ["Pink", "#ee6fa6"], ["White", "#ffffff"], ["Black", "#1b1b1b"], ["Gray", "#9aa3ad"],
    ["Multi/Dye", "conic-gradient(#d62828,#f2d21b,#2e9d4f,#1f6fd1,#7b3fb5,#d62828)"]
  ];
  var PLASTICS = ["DX / Base", "Pro / Mid-grade", "Premium", "Glow", "Other / unknown"];
  var STATUS = {
    logged: "Logged", contacted: "Owner contacted", claimed: "Claimed / ready for pickup",
    returned: "Returned", unclaimed: "Unclaimed", disposed: "Sold / donated"
  };
  var PUBLIC_STATUS = {
    logged: "Found", contacted: "Found", claimed: "Claim in progress", returned: "Returned to owner",
    unclaimed: "Unclaimed", disposed: "Sold / donated"
  };
  var NEXT = { logged: ["contacted", "claimed"], contacted: ["claimed"], claimed: ["returned"], unclaimed: ["returned", "disposed"], returned: [], disposed: [] };
  var NEXT_LABEL = { contacted: "Mark owner contacted", claimed: "Claimed / ready for pickup", returned: "Mark returned", disposed: "Sold / donated" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var ICONS = {
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    list: '<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>'
  };
  function ic(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || "") + "</svg>"; }
  function $(sel, r) { return (r || document).querySelector(sel); }
  function $$(sel, r) { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); }

  function fmtDate(s) {
    if (!s) return "";
    var p = String(s).slice(0, 10).split("-");
    if (p.length !== 3) return esc(s);
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function todayLocal() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function colorHex(c) {
    for (var i = 0; i < COLORS.length; i++) if (COLORS[i][0].toLowerCase() === String(c || "").toLowerCase()) return COLORS[i][1];
    return "#cfd9e4";
  }
  function swatch(c) { return '<span class="ld-swatch" style="background:' + colorHex(c) + '"></span>'; }
  function courseName(k) { return COURSES[k] ? COURSES[k].name : (k === "any" ? "Any course" : k || ""); }
  function discTitle(d) {
    var t = [d.brand, d.mold].filter(Boolean).join(" ");
    return t || (d.color ? d.color + " disc" : "Disc");
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function sstore(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }

  var root, API = "", state = {
    view: "found", course: "", color: "", q: "", discs: [],
    vol: { actor: "", mode: "", tab: "intake", status: "", course: "", discs: [], session: 0 }
  };
  var params = new URLSearchParams(location.search);

  // ---------- demo mode (data-api="demo") ----------
  // In-browser stand-in for the Cloudflare Worker API. Everything is stored in this browser's
  // localStorage under DEMO_KEY, which board-portal.html also reads. The real API path is untouched.
  var DEMO_KEY = "lcdga_lost_discs_demo_v1";
  var DEMO = false; // set in init() once data-api has been read
  var demoMem = null; // used only if localStorage is unavailable
  function demoDay(off) {
    var d = new Date(); d.setDate(d.getDate() + off);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  // Stored as "YYYY-MM-DD HH:MM:SS" in UTC, like the Worker's datetime('now').
  function demoNow(off) { var d = new Date(); d.setDate(d.getDate() + (off || 0)); return d.toISOString().replace("T", " ").slice(0, 19); }
  // The lists show only the date part, so stamp entries at 12:00 UTC: the UTC date then matches the local (ET) date.
  function demoStamp() { return demoDay(0) + " 12:00:00"; }
  function demoSeed() {
    function D(id, course, off, color, brand, mold, plastic, name, phone, markings, status, notes) {
      return { id: id, course: course, found_date: demoDay(off), color: color, brand: brand, mold: mold, plastic: plastic,
        name_on_disc: name, phone_on_disc: phone, markings: markings, notes: notes || "Sample data", photo_key: null, photo_data: null,
        status: status, status_changed_at: demoNow(off), returned_to: "", return_method: "", created_at: demoNow(off),
        created_by: "Sample volunteer", updated_at: demoNow(off), updated_by: "Sample volunteer", sample: true };
    }
    return {
      v: 1, next: { disc: 107, claim: 2, report: 2 },
      discs: [
        D(101, "indian-park", -3, "Blue", "Innova", "Destroyer", "Premium", "Sample Player A", "555-0101", "Silver star stamp", "logged"),
        D(102, "indian-park", -6, "Pink", "Discraft", "Buzzz", "Premium", "", "", "Black initials on the bottom", "logged"),
        D(103, "willowan", -4, "Yellow", "MVP", "Trail", "Premium", "Sample Player B", "555-0102", "", "contacted"),
        D(104, "willowan", -9, "Green", "Innova", "Leopard", "Pro / Mid-grade", "", "", "White dye swirl", "logged"),
        D(105, "lime-bluff", -2, "Orange", "Dynamic Discs", "Judge", "DX / Base", "Sample Player C", "555-0103", "", "logged"),
        D(106, "lime-bluff", -12, "Red", "Latitude 64", "River", "Premium", "", "", "Tour stamp", "claimed")
      ],
      claims: [
        { id: 1, disc_id: 102, claimant_name: "Sample Player D", contact: "555-0104", description: "Sample claim: black initials on the bottom, lost near hole 9.",
          status: "pending", created_at: demoNow(-1), reviewed_at: null, reviewed_by: null, sample: true }
      ],
      reports: [
        { id: 1, course: "willowan", lost_date: demoDay(-5), color: "Yellow", brand: "MVP", mold: "Trail", markings: "Sample report: name and number on the back.",
          reporter_name: "Sample Player B", contact: "555-0102", phone: "555-0102", email: "", plastic: "Neutron", status: "open", matched_disc_id: null, created_at: demoNow(-4), updated_at: demoNow(-4), updated_by: null, sample: true }
      ]
    };
  }
  function demoValid(s) { return s && Array.isArray(s.discs) && Array.isArray(s.claims) && Array.isArray(s.reports) && s.next; }
  function demoLoad() {
    var raw = null;
    try { raw = localStorage.getItem(DEMO_KEY); } catch (e) {}
    var s = null;
    if (raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    if (!demoValid(s)) s = demoMem && demoValid(demoMem) ? demoMem : null;
    if (!s) { s = demoSeed(); demoSave(s); }
    // Older demo data saved before Batch 10 has no phone/email/plastic on reports.
    var dirty = false;
    s.reports.forEach(function (r) {
      if (r.phone == null && r.email == null) {
        var c = String(r.contact || "");
        r.phone = c.indexOf("@") >= 0 ? "" : c; r.email = c.indexOf("@") >= 0 ? c : ""; dirty = true;
      }
      if (r.plastic == null) { r.plastic = ""; dirty = true; }
    });
    if (dirty) demoSave(s);
    return s;
  }
  function demoSave(s) {
    demoMem = s;
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(s)); return true; }
    catch (e) { return false; } // e.g. quota: keep it in memory for this page
  }
  function demoReset() { try { localStorage.removeItem(DEMO_KEY); } catch (e) {} demoMem = null; return demoLoad(); }

  // Colored disc placeholder (SVG data URL) for discs without a photo.
  function demoDiscSvg(color) {
    var hex = colorHex(color), multi = /^conic/.test(hex);
    var fill = multi ? "url(#m)" : hex;
    var light = /^(White|Yellow)$/i.test(color || "");
    var ring = light ? "rgba(11,26,46,.22)" : "rgba(255,255,255,.38)";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
      '<defs>' + (multi ? '<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d62828"/><stop offset=".25" stop-color="#f2d21b"/><stop offset=".5" stop-color="#2e9d4f"/><stop offset=".75" stop-color="#1f6fd1"/><stop offset="1" stop-color="#7b3fb5"/></linearGradient>' : "") +
      '<radialGradient id="bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#f4f8fc"/><stop offset="1" stop-color="#dbe5ef"/></radialGradient></defs>' +
      '<rect width="400" height="300" fill="url(#bg)"/>' +
      '<ellipse cx="200" cy="236" rx="112" ry="16" fill="rgba(11,26,46,.13)"/>' +
      '<circle cx="200" cy="142" r="96" fill="' + fill + '" stroke="rgba(11,26,46,.28)" stroke-width="3"/>' +
      '<circle cx="200" cy="142" r="70" fill="none" stroke="' + ring + '" stroke-width="3"/>' +
      '<circle cx="200" cy="142" r="40" fill="none" stroke="' + ring + '" stroke-width="2"/>' +
      '<ellipse cx="168" cy="104" rx="26" ry="12" transform="rotate(-35 168 104)" fill="#fff" fill-opacity="' + (light ? ".55" : ".28") + '"/>' +
      '<text x="200" y="282" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#5b6b7d">Sample photo placeholder</text>' +
      "</svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function demoPhoto(d) { return d.photo_data || demoDiscSvg(d.color); }

  function demoErr(message, status) { var e = new Error(message); e.status = status || 400; return e; }
  function demoStr(v, max) { return (v == null ? "" : String(v)).replace(/\s+/g, " ").trim().slice(0, max || 200); }
  function demoIsDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z")); }
  function demoDays(a, b) { return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000); }
  function demoNormColor(c) {
    c = demoStr(c, 40); if (!c) return "";
    for (var i = 0; i < COLORS.length; i++) if (COLORS[i][0].toLowerCase() === c.toLowerCase()) return COLORS[i][0];
    if (/multi|dye|swirl|tie/i.test(c)) return "Multi/Dye";
    return c.charAt(0).toUpperCase() + c.slice(1).toLowerCase();
  }
  function demoMask(name) {
    var s = demoStr(name, 80).replace(/[\d()\-+.]{7,}/g, "").trim();
    if (!s) return "";
    var parts = s.split(/\s+/);
    if (parts.length === 1) return parts[0];
    var last = parts[parts.length - 1].replace(/[^A-Za-z]/g, "");
    return parts[0] + (last ? " " + last[0].toUpperCase() + "." : "");
  }
  function demoInitials(name) { return demoStr(name, 80).split(/\s+/).map(function (p) { return p.replace(/[^A-Za-z]/g, "")[0] || ""; }).join("").toLowerCase(); }
  function demoAge(d) {
    var age = Math.max(0, demoDays(d.found_date, todayLocal()));
    return { age_days: age, overdue: ["logged", "contacted", "claimed"].indexOf(d.status) >= 0 && age >= 90 };
  }
  function demoClone(o) { return JSON.parse(JSON.stringify(o)); }
  function demoPublic(d) {
    var o = { id: d.id, course: d.course, course_name: courseName(d.course), found_date: d.found_date, color: d.color, brand: d.brand, mold: d.mold,
      plastic: d.plastic, markings: d.markings, name_masked: demoMask(d.name_on_disc), has_name: !!demoStr(d.name_on_disc),
      photo_url: demoPhoto(d), status: d.status, age_days: demoAge(d).age_days };
    return o;
  }
  function demoBoard(d) { var o = demoClone(d); o.course_name = courseName(d.course); o.photo_url = demoPhoto(d); var a = demoAge(d); o.age_days = a.age_days; o.overdue = a.overdue; return o; }
  function demoWords(s) { return demoStr(s, 400).toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 2; }); }
  function demoHas(a, b) { return a.some(function (w) { return b.indexOf(w) >= 0; }); }
  function demoScore(q, d) {
    var score = 0, why = [];
    var qp = demoWords(q.plastic), dp = demoWords(d.plastic);
    if (qp.length && dp.length && demoHas(qp, dp)) { score += 1; why.push("same plastic"); }
    if (q.course && q.course !== "any") { if (q.course === d.course) { score += 2; why.push("same course"); } else score -= 2; }
    if (q.color && d.color) {
      if (q.color.toLowerCase() === d.color.toLowerCase()) { score += 3; why.push("same color"); }
      else if (d.color === "Multi/Dye" || q.color === "Multi/Dye") score += 1;
      else score -= 1;
    }
    var qm = demoWords(q.mold), dm = demoWords(d.mold);
    if (qm.length && dm.length) { if (demoHas(qm, dm)) { score += 4; why.push("same mold"); } else score -= 1; }
    var qb = demoWords(q.brand), db = demoWords(d.brand);
    if (qb.length && db.length && demoHas(qb, db)) { score += 1; why.push("same brand"); }
    var qt = demoWords(q.markings).concat(demoWords(q.name));
    var dt = demoWords(d.markings).concat(demoWords(d.name_on_disc), demoWords(d.notes));
    var seen = {}, overlap = 0;
    qt.forEach(function (w) { if (!seen[w] && dt.indexOf(w) >= 0) overlap++; seen[w] = 1; });
    if (overlap) { score += Math.min(overlap, 3) * 2; why.push("markings/name match"); }
    if (q.name && d.name_on_disc && demoStr(q.name).toLowerCase() === demoStr(d.name_on_disc).toLowerCase()) score += 3;
    return { score: score, why: why };
  }
  function demoByDateDesc(a, b) { return a.found_date === b.found_date ? b.id - a.id : (a.found_date < b.found_date ? 1 : -1); }
  function demoSuggest(s, q, limit) {
    return s.discs.filter(function (d) { return ["logged", "contacted", "claimed", "unclaimed"].indexOf(d.status) >= 0; })
      .sort(demoByDateDesc).slice(0, 500)
      .map(function (d) { var m = demoScore(q, d); return { d: d, score: m.score, why: m.why }; })
      .filter(function (x) { return x.score >= 4; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, limit || 5);
  }
  function demoReportMatches(s, d) {
    return s.reports.filter(function (r) { return r.status === "open"; }).sort(function (a, b) { return b.id - a.id; }).slice(0, 300)
      .map(function (rp) { var m = demoScore(Object.assign({}, rp, { name: rp.reporter_name }), d); return { rp: rp, score: m.score, why: m.why }; })
      .filter(function (x) { return x.score >= 4; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 5);
  }
  function demoRead(opts) {
    opts = opts || {};
    if (opts.json) return Promise.resolve({ fields: opts.json, file: null });
    if (opts.body && typeof FormData !== "undefined" && opts.body instanceof FormData) {
      var f = {}, file = null;
      opts.body.forEach(function (v, k) {
        if (typeof v === "object" && v && typeof v.arrayBuffer === "function") { if (v.size > 0) file = v; } else f[k] = v;
      });
      if (!file) return Promise.resolve({ fields: f, file: null });
      return new Promise(function (res) {
        var r = new FileReader();
        r.onload = function () { res({ fields: f, file: String(r.result) }); };
        r.onerror = function () { res({ fields: f, file: null }); };
        r.readAsDataURL(file);
      });
    }
    return Promise.resolve({ fields: {}, file: null });
  }
  function demoFind(s, id) { for (var i = 0; i < s.discs.length; i++) if (s.discs[i].id === id) return s.discs[i]; return null; }
  var DEMO_STATUSES = ["logged", "contacted", "claimed", "returned", "unclaimed", "disposed"];

  function demoApi(path, opts) {
    opts = opts || {};
    var method = (opts.method || "GET").toUpperCase();
    var qi = path.indexOf("?"), qs = new URLSearchParams(qi >= 0 ? path.slice(qi + 1) : ""), p = (qi >= 0 ? path.slice(0, qi) : path).replace(/\/+$/, "") || "/";
    return demoRead(opts).then(function (body) {
      var s = demoLoad(), F = body.fields || {}, m, out, d, save = false;
      try {
        if (p === "/" || p === "/api" || p === "/api/health") out = { ok: true, service: "lcdga-lost-discs-demo", auth_mode: "demo" };
        else if (method === "GET" && p === "/api/discs") {
          var rows = s.discs.filter(function (x) { return ["logged", "contacted", "claimed", "unclaimed"].indexOf(x.status) >= 0; });
          var course = qs.get("course") || "", color = qs.get("color") || "", q = demoStr(qs.get("q"), 60).toLowerCase();
          if (COURSES[course]) rows = rows.filter(function (x) { return x.course === course; });
          if (color) rows = rows.filter(function (x) { return x.color.toLowerCase() === color.toLowerCase(); });
          rows.sort(demoByDateDesc);
          var colors = rows.map(function (x) { return x.color; }).filter(Boolean).filter(function (c, i, a) { return a.indexOf(c) === i; }).sort();
          if (q) {
            var qi2 = q.replace(/[^a-z]/g, "");
            rows = rows.filter(function (x) {
              var hay = [x.brand, x.mold, x.plastic, x.color, x.markings, demoMask(x.name_on_disc)].join(" ").toLowerCase();
              if (hay.indexOf(q) >= 0) return true;
              var ini = demoInitials(x.name_on_disc);
              return qi2.length >= 2 && qi2.length <= 4 && ini.indexOf(qi2) === 0;
            });
          }
          out = { ok: true, discs: rows.map(demoPublic), colors: colors, unclaimed_days: 90 };
        }
        else if (method === "POST" && p === "/api/claims") {
          if (demoStr(F.website, 10)) out = { ok: true, id: 0 };
          else {
            var did = parseInt(F.disc_id, 10), cn = demoStr(F.claimant_name, 80), cc = demoStr(F.contact, 120), cd = demoStr(F.description, 600);
            if (!did) throw demoErr("Missing disc");
            if (!cn) throw demoErr("Please enter your name");
            if (!cc) throw demoErr("Please enter a phone number or email");
            if (cd.length < 3) throw demoErr("Please describe the disc (markings, ink, dye) so we can verify it's yours");
            d = demoFind(s, did);
            if (!d) throw demoErr("Disc not found", 404);
            if (["returned", "disposed"].indexOf(d.status) >= 0) throw demoErr("This disc is no longer available", 409);
            var cid = s.next.claim++;
            s.claims.push({ id: cid, disc_id: did, claimant_name: cn, contact: cc, description: cd, status: "pending", created_at: demoStamp(), reviewed_at: null, reviewed_by: null });
            save = true;
            out = { ok: true, id: cid, message: "Thanks! A board volunteer will check your claim and contact you. (Demo: saved in this browser.)" };
          }
        }
        else if (method === "POST" && p === "/api/lost-reports") {
          if (demoStr(F.website, 10)) out = { ok: true, id: 0, matches: [] };
          else {
            var rc = demoStr(F.course, 20) || "any";
            if (!(COURSES[rc] || rc === "any")) throw demoErr("Please choose a course");
            var ld = demoStr(F.lost_date, 10);
            if (ld && !demoIsDate(ld)) throw demoErr("Invalid date");
            var rname = demoStr(F.reporter_name, 80);
            if (!rname) throw demoErr("Please enter your name");
            var rphone = demoStr(F.phone, 40), remail = demoStr(F.email, 120), legacy = demoStr(F.contact, 120);
            if (!rphone && legacy) { if (legacy.indexOf("@") >= 0) { if (!remail) remail = legacy; } else rphone = legacy; }
            if (!rphone) throw demoErr("Please enter your phone number");
            if (rphone.replace(/\D/g, "").length < 7) throw demoErr("Please enter a valid phone number");
            if (remail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(remail)) throw demoErr("Please enter a valid email address, or leave it blank");
            var rep = { course: rc, lost_date: ld || null, color: demoNormColor(F.color), brand: demoStr(F.brand, 60), mold: demoStr(F.mold, 60), plastic: demoStr(F.plastic, 60),
              markings: demoStr(F.markings, 600), reporter_name: rname, phone: rphone, email: remail, contact: rphone || remail };
            if (!rep.color && !rep.mold && !rep.markings) throw demoErr("Please describe the disc (color, mold or markings)");
            var rid = s.next.report++;
            s.reports.push(Object.assign({ id: rid }, rep, { status: "open", matched_disc_id: null, created_at: demoStamp(), updated_at: demoNow(), updated_by: null }));
            save = true;
            out = { ok: true, id: rid, message: "Thanks! Your lost disc report was saved. If it turns up, a volunteer can match it to you and will contact you via text message.",
              matches: demoSuggest(s, Object.assign({}, rep, { name: rep.reporter_name })).map(function (x) { return Object.assign(demoPublic(x.d), { match_reasons: x.why }); }) };
          }
        }
        else if (p === "/api/board" || p.indexOf("/api/board/") === 0) {
          // Demo: volunteers are always signed in, so there is never a passcode wall.
          var sub = p.slice("/api/board".length) || "/", actor = "Demo volunteer";
          if (method === "GET" && (sub === "/me" || sub === "/")) out = { ok: true, actor: actor, mode: "demo" };
          else if (sub === "/discs" && method === "GET") {
            var st = qs.get("status") || "", bc = qs.get("course") || "";
            var list = s.discs.slice();
            if (DEMO_STATUSES.indexOf(st) >= 0) list = list.filter(function (x) { return x.status === st; });
            if (COURSES[bc]) list = list.filter(function (x) { return x.course === bc; });
            list.sort(demoByDateDesc);
            var inCourse = s.discs.filter(function (x) { return !COURSES[bc] || x.course === bc; });
            var counts = {}; DEMO_STATUSES.forEach(function (k) { counts[k] = 0; });
            inCourse.forEach(function (x) { counts[x.status] = (counts[x.status] || 0) + 1; });
            out = { ok: true, discs: list.map(function (x) {
                var o = demoBoard(x); o.pending_claims = s.claims.filter(function (c) { return c.disc_id === x.id && c.status === "pending"; }).length; return o; }),
              counts: counts, overdue_count: inCourse.filter(function (x) { return demoAge(x).overdue; }).length,
              pending_claims: s.claims.filter(function (c) { return c.status === "pending"; }).length,
              open_reports: s.reports.filter(function (r) { return r.status === "open"; }).length, unclaimed_days: 90 };
          }
          else if (sub === "/discs" && method === "POST") {
            var nc = demoStr(F.course, 20);
            if (!COURSES[nc]) throw demoErr("Please choose a course");
            var fd = demoStr(F.found_date, 10) || todayLocal();
            if (!demoIsDate(fd)) throw demoErr("Invalid date");
            var ncol = demoNormColor(F.color);
            if (!ncol) throw demoErr("Please choose a color");
            var nid = s.next.disc++;
            d = { id: nid, course: nc, found_date: fd, color: ncol, brand: demoStr(F.brand, 60), mold: demoStr(F.mold, 60), plastic: demoStr(F.plastic, 60),
              name_on_disc: demoStr(F.name_on_disc, 80), phone_on_disc: demoStr(F.phone_on_disc, 40), markings: demoStr(F.markings, 600), notes: demoStr(F.notes, 600),
              photo_key: null, photo_data: body.file || null, status: "logged", status_changed_at: demoNow(), returned_to: "", return_method: "",
              created_at: demoStamp(), created_by: actor, updated_at: demoNow(), updated_by: actor };
            s.discs.push(d); save = true;
            if (!demoSave(s) && d.photo_data) { d.photo_data = null; demoSave(s); } // photo too big for storage: keep the disc
            save = false;
            out = { ok: true, disc: demoBoard(d), report_matches: demoReportMatches(s, d).map(function (x) {
              var rp = x.rp; return { id: rp.id, reporter_name: rp.reporter_name, contact: rp.contact, phone: rp.phone, email: rp.email, course: rp.course, lost_date: rp.lost_date, color: rp.color, brand: rp.brand, mold: rp.mold, plastic: rp.plastic, markings: rp.markings, score: x.score, why: x.why }; }) };
          }
          else if ((m = sub.match(/^\/discs\/(\d+)$/))) {
            var gid = parseInt(m[1], 10);
            d = demoFind(s, gid);
            if (!d) throw demoErr("Disc not found", 404);
            if (method === "GET") {
              out = { ok: true, disc: demoBoard(d), claims: s.claims.filter(function (c) { return c.disc_id === gid; }).sort(function (a, b) { return b.id - a.id; }),
                report_matches: demoReportMatches(s, d).map(function (x) { return Object.assign(demoClone(x.rp), { score: x.score, why: x.why }); }), audit: [] };
            } else {
              var tf = { brand: 60, mold: 60, plastic: 60, name_on_disc: 80, phone_on_disc: 40, markings: 600, notes: 600, returned_to: 80, return_method: 60 };
              Object.keys(tf).forEach(function (k) { if (k in F) d[k] = demoStr(F[k], tf[k]); });
              if ("color" in F) { var pc = demoNormColor(F.color); if (pc) d.color = pc; }
              if ("course" in F) { var pco = demoStr(F.course, 20); if (!COURSES[pco]) throw demoErr("Invalid course"); d.course = pco; }
              if ("found_date" in F) { var pfd = demoStr(F.found_date, 10); if (!demoIsDate(pfd)) throw demoErr("Invalid date"); d.found_date = pfd; }
              if (body.file) d.photo_data = body.file;
              if ("status" in F) { var ns = demoStr(F.status, 20); if (DEMO_STATUSES.indexOf(ns) < 0) throw demoErr("Invalid status"); if (ns !== d.status) { d.status = ns; d.status_changed_at = demoNow(); } }
              d.updated_at = demoNow(); d.updated_by = actor;
              demoSave(s);
              if (!demoSave(s) && body.file) { d.photo_data = null; }
              out = { ok: true, disc: demoBoard(d) };
            }
          }
          else if (sub === "/claims" && method === "GET") {
            var cs = qs.get("status") || "";
            var cl = s.claims.filter(function (c) { return ["pending", "approved", "rejected"].indexOf(cs) < 0 || c.status === cs; });
            cl.sort(function (a, b) { return ((b.status === "pending") - (a.status === "pending")) || b.id - a.id; });
            out = { ok: true, claims: cl.map(function (c) {
              var dd = demoFind(s, c.disc_id) || {};
              return Object.assign(demoClone(c), { course: dd.course, color: dd.color, brand: dd.brand, mold: dd.mold, markings: dd.markings, name_on_disc: dd.name_on_disc,
                phone_on_disc: dd.phone_on_disc, disc_status: dd.status, found_date: dd.found_date, course_name: courseName(dd.course), photo_url: dd.id ? demoPhoto(dd) : null }); }) };
          }
          else if ((m = sub.match(/^\/claims\/(\d+)$/)) && (method === "PATCH" || method === "POST")) {
            var clid = parseInt(m[1], 10), c = null;
            s.claims.forEach(function (x) { if (x.id === clid) c = x; });
            if (!c) throw demoErr("Claim not found", 404);
            var act = demoStr(F.action, 20);
            if (act === "approve") {
              c.status = "approved"; c.reviewed_at = demoNow(); c.reviewed_by = actor;
              s.claims.forEach(function (x) { if (x.disc_id === c.disc_id && x.id !== c.id && x.status === "pending") { x.status = "rejected"; x.reviewed_at = demoNow(); x.reviewed_by = actor; } });
              d = demoFind(s, c.disc_id);
              if (d && ["logged", "contacted", "unclaimed"].indexOf(d.status) >= 0) { d.status = "claimed"; d.status_changed_at = demoNow(); d.updated_at = demoNow(); d.updated_by = actor; }
            } else if (act === "reject") { c.status = "rejected"; c.reviewed_at = demoNow(); c.reviewed_by = actor; }
            else if (act === "reopen") {
              c.status = "pending"; c.reviewed_at = null; c.reviewed_by = null;
              d = demoFind(s, c.disc_id);
              if (d && d.status === "claimed") { d.status = "logged"; d.status_changed_at = demoNow(); }
            } else throw demoErr("action must be approve, reject or reopen");
            save = true;
            d = demoFind(s, c.disc_id);
            out = { ok: true, claim: demoClone(c), disc: d ? demoBoard(d) : null };
          }
          else if (sub === "/reports" && method === "GET") {
            var rs = qs.get("status") || "";
            var rl = s.reports.filter(function (r) { return ["open", "matched", "closed"].indexOf(rs) < 0 || r.status === rs; });
            rl.sort(function (a, b) { return ((b.status === "open") - (a.status === "open")) || b.id - a.id; });
            out = { ok: true, reports: rl.map(function (rp) {
              var o = demoClone(rp); o.course_name = COURSES[rp.course] ? COURSES[rp.course].name : "Any course";
              o.matches = rp.status === "open" ? demoSuggest(s, Object.assign({}, rp, { name: rp.reporter_name }), 3).map(function (x) { return Object.assign(demoBoard(x.d), { score: x.score, why: x.why }); }) : [];
              return o; }) };
          }
          else if ((m = sub.match(/^\/reports\/(\d+)$/)) && (method === "PATCH" || method === "POST")) {
            var rpid = parseInt(m[1], 10), rp0 = null;
            s.reports.forEach(function (x) { if (x.id === rpid) rp0 = x; });
            if (!rp0) throw demoErr("Report not found", 404);
            var rst = demoStr(F.status, 20);
            if (["open", "matched", "closed"].indexOf(rst) < 0) throw demoErr("Invalid status");
            rp0.status = rst; rp0.matched_disc_id = F.matched_disc_id ? parseInt(F.matched_disc_id, 10) : null; rp0.updated_at = demoNow(); rp0.updated_by = actor;
            save = true;
            out = { ok: true, report: demoClone(rp0) };
          }
          else if (sub === "/audit" && method === "GET") out = { ok: true, audit: [] };
          else throw demoErr("Not found", 404);
        }
        else throw demoErr("Not found", 404);
      } catch (e) { return Promise.reject(e); }
      if (save) demoSave(s);
      return JSON.parse(JSON.stringify(out));
    });
  }

  function demoBar() {
    var c = state.course, v = state.view;
    function b(href, label, on, extra) { return '<a class="ld-demo-btn' + (on ? " on" : "") + (extra || "") + '" href="' + href + '">' + label + "</a>"; }
    return '<div class="ld-demo-bar" role="region" aria-label="Demo mode controls">' +
      '<div class="ld-demo-label">' + ic("info") + '<span><b>Demo Mode · Sample Data</b> <small>(saved in this browser)</small></span></div>' +
      '<div class="ld-demo-btns">' +
      b("lost-discs.html", "Public Lookup", v === "found" && !c) +
      COURSE_KEYS.map(function (k) { return b("lost-discs.html?course=" + k, "QR Scan: " + esc(COURSES[k].name), v === "found" && c === k); }).join("") +
      b("lost-discs.html#report", "Report Lost Disc", v === "report") +
      b("lost-discs.html?volunteer", "Volunteer Intake", v === "vol", " ld-demo-vol") +
      b("board-portal.html#lost-discs", "View in Board Portal →", false, ' ld-demo-portal') +
      '<button type="button" class="ld-demo-btn ld-demo-reset" data-demo-reset>Reset Demo Data</button>' +
      "</div></div>";
  }
  function demoGo(view, course) {
    state.view = view; state.course = course || "";
    if (view === "vol") state.vol.tab = "intake";
    try {
      var u = new URL(location.href);
      u.searchParams.delete("volunteer"); u.searchParams.delete("course");
      if (view === "vol") u.searchParams.set("volunteer", "");
      if (view === "found" && course) u.searchParams.set("course", course);
      var s = u.searchParams.toString().replace(/volunteer=(?=&|$)/g, "volunteer");
      history.replaceState(null, "", u.pathname + (s ? "?" + s : "") + (view === "report" ? "#report" : ""));
    } catch (e) {}
    render();
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function demoFromUrl() {
    var u = new URL(location.href), c = u.searchParams.get("course") || "";
    if (u.searchParams.has("volunteer") || location.hash === "#volunteer") return ["vol", ""];
    if (location.hash === "#report") return ["report", COURSES[c] ? c : ""];
    return ["found", COURSES[c] ? c : ""];
  }
  function bindDemo() {
    root.addEventListener("click", function (e) {
      var r = e.target.closest("[data-demo-reset]");
      if (r) {
        if (!confirm("Reset the demo data back to the sample discs, claim and lost report? Anything added in this browser will be cleared.")) return;
        demoReset(); state.vol.session = 0; render(); return;
      }
      var a = e.target.closest(".ld-demo-btn[href]");
      if (!a || a.classList.contains("ld-demo-portal") || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      var href = a.getAttribute("href"), q = new URL(href, location.href);
      if (q.searchParams.has("volunteer")) demoGo("vol");
      else if (q.hash === "#report") demoGo("report", state.course);
      else demoGo("found", q.searchParams.get("course") || "");
    });
    window.addEventListener("hashchange", function () { var x = demoFromUrl(); state.view = x[0]; state.course = x[1]; render(); });
    window.addEventListener("popstate", function () { var x = demoFromUrl(); state.view = x[0]; state.course = x[1]; render(); });
    window.addEventListener("storage", function (e) { if (e.key === DEMO_KEY) render(); });
  }

  function apiUrl(path) { return API.replace(/\/+$/, "") + path; }
  function photoUrl(u) { return !u ? "" : (/^(https?:|data:|blob:)/.test(u) ? u : apiUrl(u)); }
  function api(path, opts) {
    if (API === "demo") return demoApi(path, opts || {});
    opts = opts || {};
    var headers = Object.assign({}, opts.headers || {});
    if (opts.auth) {
      var pc = sstore("ld_pass");
      if (pc) headers["Authorization"] = "Bearer " + pc;
    }
    if (opts.json) { headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(opts.json); }
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, opts.timeout || 15000) : null;
    return fetch(apiUrl(path), {
      method: opts.method || "GET", headers: headers, body: opts.body, signal: ctrl ? ctrl.signal : undefined,
      credentials: "same-origin"
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) { var err = new Error(data.error || ("Request failed (" + res.status + ")")); err.status = res.status; throw err; }
        return data;
      });
    }, function () { if (timer) clearTimeout(timer); var err = new Error("Network error"); err.network = true; throw err; });
  }

  // Resize photos on the device before upload (max 1280px, JPEG ~0.82).
  function resizeImage(file, maxDim, quality) {
    maxDim = maxDim || 1280; quality = quality || 0.82;
    function draw(src, w, h) {
      var scale = Math.min(1, maxDim / Math.max(w, h));
      var cw = Math.round(w * scale), ch = Math.round(h * scale);
      var c = document.createElement("canvas"); c.width = cw; c.height = ch;
      var ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cw, ch); ctx.drawImage(src, 0, 0, cw, ch);
      return new Promise(function (resolve) { c.toBlob(function (b) { resolve(b || file); }, "image/jpeg", quality); });
    }
    function fallback() {
      return new Promise(function (resolve) {
        var img = new Image(), url = URL.createObjectURL(file);
        img.onload = function () { draw(img, img.naturalWidth, img.naturalHeight).then(function (b) { URL.revokeObjectURL(url); resolve(b); }); };
        img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
        img.src = url;
      });
    }
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () { return createImageBitmap(file); })
        .then(function (bmp) { return draw(bmp, bmp.width, bmp.height); }).catch(fallback);
    }
    return fallback();
  }

  // ---------- modal: X button, backdrop click, Esc; never full-screen on mobile ----------
  var modalEl = null, lastFocus = null;
  function openModal(html, opts) {
    opts = opts || {};
    closeModal();
    lastFocus = document.activeElement;
    modalEl = document.createElement("div");
    modalEl.className = "ld-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    if (opts.label) modalEl.setAttribute("aria-label", opts.label);
    modalEl.innerHTML = '<div class="ld-modal-card">' +
      '<button type="button" class="ld-modal-x" aria-label="Close">' + ic("x") + "</button>" +
      '<div class="ld-modal-scroll">' + html + "</div></div>";
    document.body.appendChild(modalEl);
    document.documentElement.style.overflow = "hidden";
    modalEl.addEventListener("mousedown", function (e) { if (e.target === modalEl) closeModal(); });
    $(".ld-modal-x", modalEl).addEventListener("click", closeModal);
    var f = $(".ld-modal-body input:not([type=hidden]), .ld-modal-body textarea", modalEl);
    setTimeout(function () { (f || $(".ld-modal-x", modalEl)).focus({ preventScroll: true }); }, 30);
    return modalEl;
  }
  function closeModal() {
    if (!modalEl) return;
    modalEl.remove(); modalEl = null;
    document.documentElement.style.overflow = "";
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modalEl) closeModal(); });

  function photoBlock(d, pub) {
    var st = pub ? '<span class="pill ld-status ld-st-' + esc(d.status) + '">' + esc(PUBLIC_STATUS[d.status] || d.status) + "</span>" : "";
    if (d.photo_url) return '<img src="' + esc(photoUrl(d.photo_url)) + '" alt="' + esc(discTitle(d)) + " found at " + esc(courseName(d.course)) + '" loading="lazy">' + st;
    return '<div class="ld-nophoto"><div class="ld-disc-ico"><span></span></div>' + (pub ? "No photo" : "") + "</div>" + st;
  }
  function courseOptions(sel, anyLabel) {
    return (anyLabel ? '<option value="">' + esc(anyLabel) + "</option>" : "") + COURSE_KEYS.map(function (k) {
      return '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + esc(COURSES[k].name) + " (" + esc(COURSES[k].town) + ")</option>";
    }).join("");
  }
  function colorChips(name, sel, allowClear) {
    return '<div class="ld-chips" data-chips="' + name + '">' + COLORS.map(function (c) {
      return '<button type="button" class="ld-chip" data-color="' + esc(c[0]) + '" aria-pressed="' + (c[0] === sel) + '">' + swatch(c[0]) + esc(c[0]) + "</button>";
    }).join("") + '</div><input type="hidden" name="' + name + '" value="' + esc(sel || "") + '" data-clearable="' + (allowClear ? "1" : "") + '">';
  }
  function bindChips(scope) {
    $$("[data-chips]", scope).forEach(function (box) {
      var input = box.nextElementSibling;
      box.addEventListener("click", function (e) {
        var b = e.target.closest(".ld-chip"); if (!b) return;
        var on = b.getAttribute("aria-pressed") === "true";
        $$(".ld-chip", box).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        if (on && input.getAttribute("data-clearable") === "1") input.value = "";
        else { b.setAttribute("aria-pressed", "true"); input.value = b.getAttribute("data-color"); }
      });
    });
  }
  function honeypot() {
    return '<div class="ld-hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>';
  }
  function msg(kind, text) { return '<div class="ld-msg ld-msg-' + kind + '" role="' + (kind === "err" ? "alert" : "status") + '">' + ic(kind === "err" ? "alert" : kind === "ok" ? "check" : "info") + "<div>" + text + "</div></div>"; }
  function formData(form) {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name && el.type !== "file" && el.type !== "submit") o[el.name] = el.value; });
    return o;
  }
  function isEmail(s) { return String(s || "").indexOf("@") >= 0; }

  // ---------- fallback ----------
  function renderFallback() {
    root.innerHTML = '<div class="ld-wrap"><div class="card ld-fallback">' +
      '<div><span class="eyebrow">Lost &amp; found discs</span><h2>Online disc lookup is coming soon</h2>' +
      '<p style="color:var(--muted);margin-top:8px">Until the searchable list is live, found discs are still collected in the drop boxes and posted in each course\'s Facebook group. Check the group for the course where you lost your disc.</p></div>' +
      '<div class="ld-boxes">' + COURSE_KEYS.map(function (k) {
        var c = COURSES[k];
        return '<div class="card ld-box"><h3>' + esc(c.name) + '</h3><span class="pill" style="justify-self:start">' + esc(c.town) + "</span>" +
          '<p>' + esc(c.box) + "</p>" +
          '<a href="' + c.fb + '" target="_blank" rel="noopener">' + ic("facebook") + " " + esc(c.name) + " Facebook group " + ic("external") + "</a></div>";
      }).join("") + "</div>" +
      '<div class="note-strip">' + ic("info") + "<div><b>Found a disc?</b> Please put it in that course's drop box. <b>Lost one?</b> Check the drop box and the Facebook group for that course.</div></div>" +
      "</div></div>";
  }

  // ---------- shell ----------
  function shell() {
    var isVol = state.view === "vol";
    return '<div class="ld-wrap">' +
      (isVol ? "" : '<div class="ld-toolbar"><div class="ld-tabs" role="tablist">' +
        '<button type="button" class="ld-tab" role="tab" data-view="found" aria-selected="' + (state.view === "found") + '">' + ic("search") + "Found discs</button>" +
        '<button type="button" class="ld-tab" role="tab" data-view="report" aria-selected="' + (state.view === "report") + '">' + ic("plus") + "Report a lost disc</button>" +
        '</div><button type="button" class="ld-vol-link" data-view="vol">' + ic("lock") + "Volunteer / board</button></div>") +
      '<div id="ld-view"></div>' +
      (isVol ? "" : '<div class="ld-foot"><span>Phone numbers and full names written on discs are never shown publicly.</span></div>') +
      "</div>";
  }
  function render() {
    root.innerHTML = (DEMO ? demoBar() : "") + shell();
    var v = $("#ld-view", root);
    if (state.view === "found") renderFound(v);
    else if (state.view === "report") renderReport(v);
    else if (state.view === "vol") renderVolunteer(v);
  }

  // ---------- public: found list ----------
  function renderFound(v) {
    v.innerHTML = '<div class="card ld-filters">' +
      '<div class="ld-search">' + ic("search") + '<input type="search" id="ld-q" placeholder="Search mold, brand, markings or initials" value="' + esc(state.q) + '" aria-label="Search found discs"></div>' +
      '<select id="ld-course" aria-label="Filter by course">' + courseOptions(state.course, "All courses") + "</select>" +
      '<select id="ld-color" aria-label="Filter by color"><option value="">All colors</option>' + COLORS.map(function (c) { return "<option" + (state.color === c[0] ? " selected" : "") + ">" + c[0] + "</option>"; }).join("") + "</select>" +
      '<button type="button" class="btn btn-ghost btn-sm" id="ld-clear">Clear</button></div>' +
      '<p class="ld-result-count" id="ld-count" style="margin:14px 2px 10px"></p>' +
      '<div class="ld-grid" id="ld-grid"><div class="ld-loading">Loading found discs…</div></div>';
    var qT;
    $("#ld-q", v).addEventListener("input", function (e) { clearTimeout(qT); var val = e.target.value; qT = setTimeout(function () { state.q = val; loadDiscs(); }, 250); });
    $("#ld-course", v).addEventListener("change", function (e) { state.course = e.target.value; updateUrl(); loadDiscs(); });
    $("#ld-color", v).addEventListener("change", function (e) { state.color = e.target.value; loadDiscs(); });
    $("#ld-clear", v).addEventListener("click", function () { state.q = state.course = state.color = ""; updateUrl(); render(); });
    loadDiscs();
  }
  function updateUrl() {
    try {
      var u = new URL(location.href);
      if (state.course) u.searchParams.set("course", state.course); else u.searchParams.delete("course");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  var loadSeq = 0;
  function loadDiscs() {
    var seq = ++loadSeq;
    var qs = new URLSearchParams();
    if (state.course) qs.set("course", state.course);
    if (state.color) qs.set("color", state.color);
    if (state.q) qs.set("q", state.q);
    api("/api/discs?" + qs.toString()).then(function (data) {
      if (seq !== loadSeq) return;
      state.discs = data.discs || [];
      drawGrid();
    }).catch(function (e) {
      if (seq !== loadSeq) return;
      if (e.network) return renderFallback();
      var g = $("#ld-grid", root); if (g) g.innerHTML = '<div class="ld-empty">' + esc(e.message) + "</div>";
    });
  }
  function drawGrid() {
    var g = $("#ld-grid", root); if (!g) return;
    var n = state.discs.length;
    $("#ld-count", root).textContent = n + (n === 1 ? " disc" : " discs") + (state.course ? " at " + courseName(state.course) : "") + (state.color ? " · " + state.color : "") + (state.q ? ' · matching "' + state.q + '"' : "");
    if (!n) {
      g.innerHTML = '<div class="ld-empty card"><b style="color:var(--navy)">No matching discs right now.</b><br>Discs are logged when a volunteer empties the drop boxes. You can <a href="#" data-view="report">report a lost disc</a> so we can match it if it turns up.</div>';
      return;
    }
    g.innerHTML = state.discs.map(function (d) {
      var canClaim = ["logged", "contacted", "unclaimed"].indexOf(d.status) >= 0;
      return '<article class="card ld-card" data-id="' + d.id + '">' +
        '<button type="button" class="ld-photo" data-photo="' + d.id + '" aria-label="View photo">' + photoBlock(d, true) + "</button>" +
        '<div class="ld-body"><div class="ld-id">#' + d.id + "</div>" +
        '<div class="ld-title">' + esc(discTitle(d)) + "</div>" +
        '<div class="ld-meta"><span>' + ic("pin") + esc(courseName(d.course)) + "</span><span>" + ic("calendar") + fmtDate(d.found_date) + "</span></div>" +
        '<div class="ld-meta"><span>' + swatch(d.color) + esc(d.color || "Color not noted") + "</span>" + (d.plastic ? "<span>" + esc(d.plastic) + "</span>" : "") + "</div>" +
        (d.name_masked ? '<div class="ld-meta"><span>' + ic("user") + "Name on disc: " + esc(d.name_masked) + "</span></div>" : "") +
        (d.markings ? '<div class="ld-marks">' + esc(d.markings) + "</div>" : "") +
        (canClaim ? '<button type="button" class="btn btn-primary btn-sm" data-claim="' + d.id + '">That\'s mine</button>'
          : '<span class="pill ld-st-' + esc(d.status) + '" style="margin-top:auto;align-self:flex-start">' + esc(PUBLIC_STATUS[d.status]) + "</span>") +
        "</div></article>";
    }).join("");
  }
  function discSummary(d) {
    return '<dl class="ld-dl"><dt>Course</dt><dd>' + esc(courseName(d.course)) + "</dd><dt>Logged</dt><dd>" + fmtDate(d.found_date) + "</dd>" +
      "<dt>Color</dt><dd>" + swatch(d.color) + " " + esc(d.color) + "</dd>" +
      (d.brand || d.mold ? "<dt>Disc</dt><dd>" + esc([d.brand, d.mold].filter(Boolean).join(" ")) + "</dd>" : "") +
      (d.plastic ? "<dt>Plastic</dt><dd>" + esc(d.plastic) + "</dd>" : "") +
      (d.name_masked ? "<dt>Name on disc</dt><dd>" + esc(d.name_masked) + "</dd>" : "") +
      (d.markings ? "<dt>Markings</dt><dd>" + esc(d.markings) + "</dd>" : "") + "</dl>";
  }
  function findDisc(id) {
    var d = state.discs.filter(function (x) { return x.id === id; })[0];
    if (d) return Promise.resolve(d);
    return api("/api/discs").then(function (r) { return (r.discs || []).filter(function (x) { return x.id === id; })[0]; });
  }
  function openClaim(id) {
    findDisc(id).then(function (d) {
      if (!d) return;
      var html = '<div class="ld-modal-grid"><div class="ld-modal-photo">' + (d.photo_url ? '<img src="' + esc(photoUrl(d.photo_url)) + '" alt="Disc photo">' : photoBlock(d)) + "</div>" +
        '<div class="ld-modal-body"><div><span class="eyebrow">Claim disc #' + d.id + "</span><h3>Is this your " + esc(discTitle(d)) + "?</h3></div>" +
        discSummary(d) +
        '<form class="ld-form" id="ld-claim-form" novalidate>' +
        '<div class="ld-field"><label for="ld-cn">Your name</label><input id="ld-cn" name="claimant_name" autocomplete="name" required></div>' +
        '<div class="ld-field"><label for="ld-cc">Phone or email</label><input id="ld-cc" name="contact" required></div>' +
        '<div class="ld-field"><label for="ld-cd">How can we tell it\'s yours?</label><textarea id="ld-cd" name="description" placeholder="e.g. name/number written on it, initials, dye pattern" required></textarea><span class="ld-hint">Only the board sees this. It helps us confirm the disc is yours.</span></div>' +
        honeypot() + '<div id="ld-claim-msg"></div>' +
        '<div class="ld-actions"><button type="submit" class="btn btn-primary">Send claim</button><button type="button" class="btn btn-ghost" data-close>Cancel</button></div>' +
        "</form></div></div>";
      var m = openModal(html, { label: "Claim a disc" });
      $("[data-close]", m).addEventListener("click", closeModal);
      $("#ld-claim-form", m).addEventListener("submit", function (e) {
        e.preventDefault();
        var f = e.target, data = formData(f), out = $("#ld-claim-msg", m);
        data.disc_id = id;
        var btn = $("button[type=submit]", f); btn.disabled = true;
        api("/api/claims", { method: "POST", json: data }).then(function (r) {
          $(".ld-modal-body", m).innerHTML = '<div><span class="eyebrow">Claim sent</span><h3>Thanks, ' + esc((data.claimant_name || "").split(" ")[0] || "!") + "!</h3></div>" +
            msg("ok", esc(r.message || "A board volunteer will check your claim and contact you.")) +
            '<p style="font-size:14px;color:var(--muted)">Please don\'t take a disc from a drop box or pickup spot until a volunteer confirms your claim.</p>' +
            '<div class="ld-actions"><button type="button" class="btn btn-primary" data-close>Done</button></div>';
          $("[data-close]", m).addEventListener("click", closeModal);
        }).catch(function (err) { btn.disabled = false; out.innerHTML = msg("err", esc(err.network ? "Couldn't reach the server. Please try again." : err.message)); });
      });
    });
  }
  function openPhoto(d) {
    if (!d || !d.photo_url) return;
    openModal('<div class="ld-lightbox"><img src="' + esc(photoUrl(d.photo_url)) + '" alt="' + esc(discTitle(d)) + '"></div>', { label: "Disc photo" });
  }

  // ---------- public: report lost disc ----------
  function renderReport(v) {
    v.innerHTML = '<div class="card ld-panel"><h2>Report a lost disc</h2><p class="ld-sub">Tell us what you lost. We\'ll check it against discs that have been turned in and flag possible matches for the board.</p>' +
      '<form class="ld-form" id="ld-report-form" novalidate>' +
      '<div class="ld-row"><div class="ld-field"><label for="ld-rc">Course where you lost it</label><select id="ld-rc" name="course">' + courseOptions(state.course) + '<option value="any"' + (state.course ? "" : " selected") + ">Not sure / any course</option></select></div>" +
      '<div class="ld-field"><label for="ld-rd">Date lost <span class="ld-opt">(approx. is fine)</span></label><input type="date" id="ld-rd" name="lost_date" max="' + todayLocal() + '"></div></div>' +
      '<div class="ld-field"><span class="ld-label">Color</span>' + colorChips("color", "", true) + "</div>" +
      '<div class="ld-row ld-row-3"><div class="ld-field"><label for="ld-rb">Brand <span class="ld-opt">(optional)</span></label><input id="ld-rb" name="brand" placeholder="e.g. Innova"></div>' +
      '<div class="ld-field"><label for="ld-rm">Mold <span class="ld-opt">(optional)</span></label><input id="ld-rm" name="mold" placeholder="e.g. Destroyer"></div>' +
      '<div class="ld-field"><label for="ld-rp">Plastic (if known, optional)</label><input type="text" id="ld-rp" name="plastic" autocomplete="off" placeholder="e.g. Star, ESP, Proton"></div></div>' +
      '<div class="ld-field"><label for="ld-rk">Other Notes</label><textarea id="ld-rk" name="markings" placeholder="Markings besides name/number, where you lost it, unique stamps, etc."></textarea></div>' +
      '<div class="ld-field"><label for="ld-rn">Your name <span class="ld-req" aria-hidden="true">*</span></label><input id="ld-rn" name="reporter_name" autocomplete="name" required></div>' +
      '<div class="ld-row"><div class="ld-field"><label for="ld-rt">Phone number <span class="ld-req" aria-hidden="true">*</span></label><input id="ld-rt" name="phone" type="tel" inputmode="tel" autocomplete="tel" required></div>' +
      '<div class="ld-field"><label for="ld-re">Email address <span class="ld-opt">(optional)</span></label><input id="ld-re" name="email" type="email" autocomplete="email"></div></div>' +
      honeypot() + '<div id="ld-report-msg"></div><div id="ld-report-matches"></div>' +
      '<div class="ld-actions"><button type="submit" class="btn btn-primary">Submit report</button></div>' +
      '<p class="ld-hint">Your contact info is only visible to LCDGA volunteers.</p></form></div>';
    bindChips(v);
    $("#ld-report-form", v).addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, data = formData(f), out = $("#ld-report-msg", v), btn = $("button[type=submit]", f);
      var problem = !String(data.reporter_name || "").trim() ? ["Please enter your name", "#ld-rn"]
        : !String(data.phone || "").trim() ? ["Please enter your phone number", "#ld-rt"]
        : String(data.phone || "").replace(/\D/g, "").length < 7 ? ["Please enter a valid phone number", "#ld-rt"]
        : String(data.email || "").trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email).trim()) ? ["Please enter a valid email address, or leave it blank", "#ld-re"] : null;
      if (problem) { out.innerHTML = msg("err", problem[0]); $(problem[1], f).focus(); return; }
      btn.disabled = true; out.innerHTML = "";
      api("/api/lost-reports", { method: "POST", json: data }).then(function (r) {
        out.innerHTML = msg("ok", esc(r.message));
        var mm = r.matches || [];
        $("#ld-report-matches", v).innerHTML = mm.length ? '<div class="ld-match"><h4>Possible matches already turned in</h4>' +
          mm.map(function (d) {
            return '<div class="ld-match-row">' + (d.photo_url ? '<img src="' + esc(photoUrl(d.photo_url)) + '" alt="">' : '<span class="ld-mini-np"></span>') +
              "<div><b>#" + d.id + " " + esc(discTitle(d)) + "</b> · " + esc(d.color) + "<br>" + esc(courseName(d.course)) + " · logged " + fmtDate(d.found_date) + (d.match_reasons && d.match_reasons.length ? " · " + esc(d.match_reasons.join(", ")) : "") + "</div>" +
              '<button type="button" class="btn btn-primary btn-sm" data-claim-direct="' + d.id + '">That\'s mine</button></div>';
          }).join("") + "</div>" : '<p class="ld-hint">No likely matches in the found list yet. Check back, or browse the <a href="#" data-view="found">found discs</a>.</p>';
        btn.disabled = false;
      }).catch(function (err) { btn.disabled = false; out.innerHTML = msg("err", esc(err.network ? "Couldn't reach the server. Please try again." : err.message)); });
    });
  }

  // ---------- volunteer / board ----------
  function renderVolunteer(v) {
    v.innerHTML = '<div class="ld-loading">Checking volunteer access…</div>';
    api("/api/board/me", { auth: true }).then(function (me) {
      state.vol.actor = me.actor; state.vol.mode = me.mode;
      renderVolShell(v);
    }).catch(function (e) {
      if (e.network) return renderFallback();
      renderLogin(v, e.status === 503 ? e.message : "");
    });
  }
  function renderLogin(v, note) {
    v.innerHTML = '<div class="card ld-panel" style="max-width:460px;margin:0 auto"><h2>Volunteer / board access</h2>' +
      '<p class="ld-sub">Enter the volunteer passcode to log discs and manage the lost disc log.</p>' +
      (note ? msg("info", esc(note)) : "") +
      '<form class="ld-form" id="ld-login"><div class="ld-field"><label for="ld-pass">Passcode</label><input type="password" id="ld-pass" autocomplete="current-password"></div>' +
      '<div id="ld-login-msg"></div><div class="ld-actions"><button class="btn btn-primary" type="submit">Unlock</button><button class="btn btn-ghost" type="button" data-view="found">Back to found discs</button></div></form></div>';
    $("#ld-login", v).addEventListener("submit", function (e) {
      e.preventDefault();
      sstore("ld_pass", $("#ld-pass", v).value.trim());
      api("/api/board/me", { auth: true }).then(function () { renderVolunteer(v); }).catch(function (err) {
        sstore("ld_pass", null);
        $("#ld-login-msg", v).innerHTML = msg("err", esc(err.message));
      });
    });
  }
  function renderVolShell(v) {
    var t = state.vol.tab;
    v.innerHTML = '<div style="display:grid;gap:16px"><div class="ld-vol-head"><div><b>Lost disc log</b><small>Signed in as ' + esc(state.vol.actor === "volunteer" ? "volunteer (shared passcode)" : state.vol.actor) + "</small></div>" +
      '<div class="ld-tabs" role="tablist">' +
      '<button type="button" class="ld-tab" data-vtab="intake" aria-selected="' + (t === "intake") + '">' + ic("camera") + "Log a disc</button>" +
      '<button type="button" class="ld-tab" data-vtab="log" aria-selected="' + (t === "log") + '">' + ic("list") + "All discs</button>" +
      '<button type="button" class="ld-tab" data-vtab="claims" aria-selected="' + (t === "claims") + '">Claims<span class="ld-count" id="ld-pc" hidden></span></button>' +
      '<button type="button" class="ld-tab" data-vtab="reports" aria-selected="' + (t === "reports") + '">Lost reports<span class="ld-count" id="ld-or" hidden></span></button>' +
      "</div>" +
      '<div class="ld-actions"><button type="button" class="btn btn-ghost btn-sm" data-view="found">Public view</button>' +
      (state.vol.mode === "passcode" ? '<button type="button" class="btn btn-ghost btn-sm" id="ld-logout">' + ic("logout") + "Lock</button>" : "") + "</div></div>" +
      '<div id="ld-vol-body"></div></div>';
    var lo = $("#ld-logout", v);
    if (lo) lo.addEventListener("click", function () { sstore("ld_pass", null); renderVolunteer(v); });
    renderVolTab();
  }
  function volError(e) {
    if (e.status === 401) { sstore("ld_pass", null); renderVolunteer($("#ld-view", root)); return true; }
    return false;
  }
  function renderVolTab() {
    var b = $("#ld-vol-body", root); if (!b) return;
    if (state.vol.tab === "intake") renderIntake(b);
    else if (state.vol.tab === "log") renderLog(b);
    else if (state.vol.tab === "claims") renderClaims(b);
    else if (state.vol.tab === "reports") renderReports(b);
  }
  function refreshBadges() {
    api("/api/board/discs", { auth: true }).then(function (d) {
      var pc = $("#ld-pc", root), or = $("#ld-or", root);
      if (pc) { pc.hidden = !d.pending_claims; pc.textContent = d.pending_claims; }
      if (or) { or.hidden = !d.open_reports; or.textContent = d.open_reports; }
    }).catch(function () {});
  }

  var intakePhoto = null;
  function renderIntake(b) {
    var lastCourse = store("ld_intake_course") || (COURSES[state.course] ? state.course : "indian-park");
    var lastDate = store("ld_intake_date") || todayLocal();
    b.innerHTML = '<div class="card ld-panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline"><h2>Log a found disc</h2><span class="pill pill-sky" id="ld-session">' + state.vol.session + " logged this session</span></div>" +
      '<p class="ld-sub">Snap a photo, tap the color, fill in what you can. Course and date stay set for the next disc.</p>' +
      '<form class="ld-form" id="ld-intake" novalidate>' +
      '<div class="ld-picker"><div class="ld-picker-prev" id="ld-prev">' + ic("camera") + '</div><div class="ld-picker-btns">' +
      '<label class="btn btn-primary" for="ld-cam">' + ic("camera") + ' Take photo</label><input type="file" id="ld-cam" accept="image/*" capture="environment">' +
      '<label class="btn btn-ghost btn-sm" for="ld-lib">Choose from photos</label><input type="file" id="ld-lib" accept="image/*">' +
      '<span class="ld-hint" id="ld-photo-hint">Photos are shrunk on your phone before upload.</span></div></div>' +
      '<div class="ld-row"><div class="ld-field"><label for="ld-ic">Course</label><select id="ld-ic" name="course">' + courseOptions(lastCourse) + "</select></div>" +
      '<div class="ld-field"><label for="ld-idt">Date Logged:</label><input type="date" id="ld-idt" name="found_date" value="' + esc(lastDate) + '"></div></div>' +
      '<div class="ld-field"><span class="ld-label">Color</span>' + colorChips("color", "", false) + "</div>" +
      '<div class="ld-row ld-row-3"><div class="ld-field"><label for="ld-ib">Brand</label><input id="ld-ib" name="brand" list="ld-brands" autocomplete="off"><datalist id="ld-brands"><option>Innova</option><option>Discraft</option><option>Dynamic Discs</option><option>Latitude 64</option><option>MVP</option><option>Axiom</option><option>Streamline</option><option>Westside</option><option>Prodigy</option><option>Kastaplast</option><option>Gateway</option><option>Clash</option><option>Thought Space</option></datalist></div>' +
      '<div class="ld-field"><label for="ld-im">Mold</label><input id="ld-im" name="mold" autocomplete="off"></div>' +
      '<div class="ld-field"><label for="ld-ip">Plastic (if known) <span class="ld-opt">(optional)</span></label><input type="text" id="ld-ip" name="plastic" autocomplete="off" placeholder="e.g. Star, ESP, Proton"></div></div>' +
      '<div class="ld-row"><div class="ld-field"><label for="ld-in">Name written on disc <span class="ld-opt">(private)</span></label><input id="ld-in" name="name_on_disc" autocomplete="off"></div>' +
      '<div class="ld-field"><label for="ld-iph">Phone written on disc <span class="ld-opt">(private)</span></label><input id="ld-iph" name="phone_on_disc" type="tel" autocomplete="off" inputmode="tel"></div></div>' +
      '<div class="ld-field"><label for="ld-ino">Volunteer notes <span class="ld-opt">(private)</span></label><input id="ld-ino" name="notes"></div>' +
      '<div id="ld-intake-msg"></div><div id="ld-intake-matches"></div>' +
      '<div class="ld-actions"><button type="submit" class="btn btn-primary" id="ld-save">' + ic("check") + ' Save &amp; next disc</button><button type="button" class="btn btn-ghost" id="ld-reset">Clear form</button></div>' +
      "</form></div>";
    intakePhoto = null;
    bindChips(b);
    function onFile(e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      $("#ld-photo-hint", b).textContent = "Preparing photo…";
      resizeImage(f).then(function (blob) {
        intakePhoto = blob;
        $("#ld-prev", b).innerHTML = '<img src="' + URL.createObjectURL(blob) + '" alt="Disc photo preview">';
        $("#ld-photo-hint", b).textContent = "Photo ready (" + Math.round(blob.size / 1024) + " KB).";
      });
    }
    $("#ld-cam", b).addEventListener("change", onFile);
    $("#ld-lib", b).addEventListener("change", onFile);
    $("#ld-ic", b).addEventListener("change", function (e) { store("ld_intake_course", e.target.value); });
    $("#ld-idt", b).addEventListener("change", function (e) { store("ld_intake_date", e.target.value); });
    $("#ld-reset", b).addEventListener("click", function () { renderIntake(b); });
    refreshBadges();

    $("#ld-intake", b).addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, out = $("#ld-intake-msg", b), btn = $("#ld-save", b);
      var fd = new FormData(f);
      if (!fd.get("color")) { out.innerHTML = msg("err", "Tap the disc color first."); return; }
      if (intakePhoto) fd.append("photo", intakePhoto, "disc.jpg");
      store("ld_intake_course", fd.get("course")); store("ld_intake_date", fd.get("found_date"));
      btn.disabled = true; out.innerHTML = "";
      api("/api/board/discs", { method: "POST", body: fd, auth: true }).then(function (r) {
        state.vol.session++;
        var d = r.disc;
        renderIntake(b);
        $("#ld-intake-msg", b).innerHTML = msg("ok", "Saved <b>#" + d.id + "</b> · " + esc(discTitle(d)) + " · " + esc(d.color) + " · " + esc(courseName(d.course)) + ". Ready for the next disc.");
        var mm = r.report_matches || [];
        if (mm.length) {
          $("#ld-intake-matches", b).innerHTML = '<div class="ld-match"><h4>Someone reported losing a similar disc</h4>' + mm.map(function (rp) {
            return '<div class="ld-match-row"><div><b>' + esc(rp.reporter_name || "Player") + "</b> · " + esc([rp.color, rp.brand, rp.mold].filter(Boolean).join(" ")) +
              (rp.plastic ? " · " + esc(rp.plastic) : "") + (rp.markings ? "<br>" + esc(rp.markings) : "") + "<br>" + esc(reportContactText(rp)) + (rp.lost_date ? " · lost " + fmtDate(rp.lost_date) : "") + "</div>" +
              '<div class="ld-item-actions">' + contactButtons({ contact: rp.contact, phone: rp.phone, email: rp.email, name: rp.reporter_name, color: d.color, brand: d.brand, mold: d.mold, course: d.course, id: d.id }) + "</div></div>";
          }).join("") + "</div>";
        }
      }).catch(function (err) {
        btn.disabled = false;
        if (volError(err)) return;
        out.innerHTML = msg("err", esc(err.message));
      });
    });
  }

  // One-tap contact links with a prefilled message.
  function ownerMessage(d) {
    var what = [d.color, d.brand, d.mold].filter(Boolean).join(" ") || "disc";
    var first = (d.name || "").trim().split(/\s+/)[0];
    if (!/[a-z]/i.test(first)) first = "";
    return "Hi" + (first ? " " + first : "") + "! This is LCDGA (Lycoming County Disc Golf). We found your " + what + " at " + courseName(d.course) + " (disc #" + d.id + "). " +
      "Reply here to arrange pickup. Thanks!";
  }
  function contactButtons(d) {
    // d: { contact, name, color, brand, mold, course, id }
    var body = ownerMessage(d);
    if (d.phone != null || d.email != null) {
      var out = "", p2 = String(d.phone || "").trim(), e2 = String(d.email || "").trim();
      var ph2 = p2.replace(/[^\d+]/g, "");
      var ios2 = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      if (ph2.replace(/\D/g, "").length >= 7) out += '<a class="btn btn-primary btn-sm" href="sms:' + esc(ph2) + (ios2 ? "&" : "?") + "body=" + encodeURIComponent(body) + '">' + ic("message") + "Text owner</a>" +
        '<a class="btn btn-ghost btn-sm" href="tel:' + esc(ph2) + '" aria-label="Call owner" title="Call owner">' + ic("phone") + "</a>";
      if (e2 && isEmail(e2)) out += '<a class="btn ' + (out ? "btn-ghost" : "btn-primary") + ' btn-sm" href="mailto:' + esc(e2) + "?subject=" + encodeURIComponent("Your lost disc at " + courseName(d.course) + " (LCDGA)") + "&body=" + encodeURIComponent(body) + '">' + ic("mail") + "Email owner</a>";
      if (out) return out;
    }
    var c = String(d.contact || "").trim();
    if (!c) return "";
    if (isEmail(c)) {
      return '<a class="btn btn-primary btn-sm" href="mailto:' + esc(c) + "?subject=" + encodeURIComponent("Your lost disc at " + courseName(d.course) + " (LCDGA)") + "&body=" + encodeURIComponent(body) + '">' + ic("mail") + "Email owner</a>";
    }
    var ph = c.replace(/[^\d+]/g, "");
    if (ph.replace(/\D/g, "").length < 7) return "";
    var isiOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return '<a class="btn btn-primary btn-sm" href="sms:' + esc(ph) + (isiOS ? "&" : "?") + "body=" + encodeURIComponent(body) + '">' + ic("message") + "Text owner</a>" +
      '<a class="btn btn-ghost btn-sm" href="tel:' + esc(ph) + '" aria-label="Call owner" title="Call owner">' + ic("phone") + "</a>";
  }
  function reportContactText(rp) {
    var parts = [];
    if (rp.phone) parts.push(rp.phone);
    if (rp.email) parts.push(rp.email);
    return parts.length ? parts.join(" · ") : (rp.contact || "");
  }
  function discContact(d) { return contactButtons({ contact: d.phone_on_disc, name: d.name_on_disc, color: d.color, brand: d.brand, mold: d.mold, course: d.course, id: d.id }); }

  function renderLog(b) {
    b.innerHTML = '<div style="display:grid;gap:14px"><div class="ld-stats" id="ld-stats"></div>' +
      '<div class="card ld-filters" style="grid-template-columns:1fr 1fr auto"><select id="ld-lf-status" aria-label="Status"><option value="">All statuses</option>' +
      Object.keys(STATUS).map(function (s) { return '<option value="' + s + '"' + (state.vol.status === s ? " selected" : "") + ">" + STATUS[s] + "</option>"; }).join("") +
      '<option value="overdue"' + (state.vol.status === "overdue" ? " selected" : "") + ">90+ days, still open</option></select>" +
      '<select id="ld-lf-course" aria-label="Course">' + courseOptions(state.vol.course, "All courses") + "</select>" +
      '<button type="button" class="btn btn-ghost btn-sm" id="ld-refresh">' + ic("refresh") + "Refresh</button></div>" +
      '<div class="ld-log" id="ld-log"><div class="ld-loading">Loading log…</div></div></div>';
    $("#ld-lf-status", b).addEventListener("change", function (e) { state.vol.status = e.target.value; loadLog(); });
    $("#ld-lf-course", b).addEventListener("change", function (e) { state.vol.course = e.target.value; loadLog(); });
    $("#ld-refresh", b).addEventListener("click", loadLog);
    loadLog();
    refreshBadges();
  }
  function loadLog() {
    var qs = new URLSearchParams();
    if (state.vol.course) qs.set("course", state.vol.course);
    if (state.vol.status && state.vol.status !== "overdue") qs.set("status", state.vol.status);
    api("/api/board/discs?" + qs.toString(), { auth: true }).then(function (d) {
      state.vol.discs = d.discs || [];
      var list = state.vol.discs;
      if (state.vol.status === "overdue") list = list.filter(function (x) { return x.overdue; });
      var st = $("#ld-stats", root);
      if (st) {
        var c = d.counts || {};
        st.innerHTML = Object.keys(STATUS).map(function (s) {
          return '<button type="button" class="ld-stat" data-stat="' + s + '" aria-pressed="' + (state.vol.status === s) + '"><b>' + (c[s] || 0) + "</b><span>" + STATUS[s] + "</span></button>";
        }).join("") + '<button type="button" class="ld-stat ld-alert" data-stat="overdue" aria-pressed="' + (state.vol.status === "overdue") + '"><b>' + (d.overdue_count || 0) + "</b><span>" + (d.unclaimed_days || 90) + "+ days open</span></button>";
      }
      drawLog(list);
    }).catch(function (e) { if (!volError(e)) { var l = $("#ld-log", root); if (l) l.innerHTML = msg("err", esc(e.message)); } });
  }
  function statusSelect(d) {
    return '<select data-status-for="' + d.id + '" aria-label="Change status for disc #' + d.id + '">' + Object.keys(STATUS).map(function (s) {
      return '<option value="' + s + '"' + (s === d.status ? " selected" : "") + ">" + STATUS[s] + "</option>";
    }).join("") + "</select>";
  }
  function drawLog(list) {
    var l = $("#ld-log", root); if (!l) return;
    if (!list.length) { l.innerHTML = '<div class="card ld-empty">No discs match this filter.</div>'; return; }
    l.innerHTML = list.map(function (d) {
      var next = (NEXT[d.status] || []).map(function (s) { return '<button type="button" class="btn btn-sm ' + (s === "returned" ? "btn-yellow" : "btn-primary") + '" data-set-status="' + s + '" data-id="' + d.id + '">' + NEXT_LABEL[s] + "</button>"; }).join("");
      if (d.overdue) next = '<button type="button" class="btn btn-sm btn-ghost" data-set-status="unclaimed" data-id="' + d.id + '">Mark unclaimed</button>' + next;
      return '<article class="card ld-item" data-id="' + d.id + '">' +
        '<button type="button" class="ld-thumb" data-photo-board="' + d.id + '">' + photoBlock(d) + "</button>" +
        '<div class="ld-item-main"><div class="ld-badges"><span class="pill ld-st-' + d.status + '">' + STATUS[d.status] + "</span>" +
        (d.overdue ? '<span class="pill ld-overdue">' + ic("clock") + d.age_days + " days, review</span>" : "") +
        (d.pending_claims ? '<span class="pill pill-yellow">' + d.pending_claims + " pending claim" + (d.pending_claims > 1 ? "s" : "") + "</span>" : "") + "</div>" +
        '<div class="ld-title">#' + d.id + " · " + esc(discTitle(d)) + "</div>" +
        '<div class="ld-meta"><span>' + ic("pin") + esc(courseName(d.course)) + "</span><span>" + ic("calendar") + fmtDate(d.found_date) + "</span><span>" + swatch(d.color) + esc(d.color) + "</span>" + (d.plastic ? "<span>" + esc(d.plastic) + "</span>" : "") + "</div>" +
        (d.markings ? '<div class="ld-marks">' + esc(d.markings) + "</div>" : "") + "</div>" +
        '<div class="ld-item-side"><div class="ld-private">' +
        (d.name_on_disc ? "<span>" + ic("user") + esc(d.name_on_disc) + "</span>" : '<span style="color:var(--faint,#8695a7)">No name on disc</span>') +
        (d.phone_on_disc ? "<span>" + ic("phone") + esc(d.phone_on_disc) + "</span>" : '<span style="color:var(--faint,#8695a7)">No phone</span>') + "</div>" +
        (d.notes ? '<div class="ld-hint">Note: ' + esc(d.notes) + "</div>" : "") +
        '<div class="ld-hint">Last updated by ' + esc(d.updated_by || "volunteer") + "</div></div>" +
        '<div class="ld-item-actions">' + discContact(d) + next +
        '<button type="button" class="btn btn-ghost btn-sm" data-edit="' + d.id + '">' + ic("pencil") + "Details</button>" + statusSelect(d) + "</div></article>";
    }).join("");
  }
  function setStatus(id, status) {
    return api("/api/board/discs/" + id, { method: "PATCH", json: { status: status }, auth: true }).then(function () { loadLog(); }).catch(function (e) { if (!volError(e)) alert(e.message); });
  }

  function openEdit(id) {
    api("/api/board/discs/" + id, { auth: true }).then(function (r) {
      var d = r.disc;
      var html = '<div class="ld-modal-body ld-modal-simple"><div><span class="eyebrow">Disc #' + d.id + '</span><h3>' + esc(discTitle(d)) + "</h3></div>" +
        '<div class="ld-badges"><span class="pill ld-st-' + d.status + '">' + STATUS[d.status] + "</span>" + (d.overdue ? '<span class="pill ld-overdue">' + d.age_days + " days</span>" : "") + "</div>" +
        (d.photo_url ? '<img src="' + esc(photoUrl(d.photo_url)) + '" alt="" style="max-height:220px;border-radius:12px;object-fit:contain;background:var(--navy-2,#122540);width:100%">' : "") +
        '<form class="ld-form" id="ld-edit"><div class="ld-row"><div class="ld-field"><label>Course</label><select name="course">' + courseOptions(d.course) + "</select></div>" +
        '<div class="ld-field"><label>Date Logged:</label><input type="date" name="found_date" value="' + esc(d.found_date) + '"></div></div>' +
        '<div class="ld-row ld-row-3"><div class="ld-field"><label>Color</label><select name="color">' + COLORS.map(function (c) { return "<option" + (c[0] === d.color ? " selected" : "") + ">" + c[0] + "</option>"; }).join("") + (COLORS.some(function (c) { return c[0] === d.color; }) ? "" : "<option selected>" + esc(d.color) + "</option>") + "</select></div>" +
        '<div class="ld-field"><label>Brand</label><input name="brand" value="' + esc(d.brand) + '"></div><div class="ld-field"><label>Mold</label><input name="mold" value="' + esc(d.mold) + '"></div></div>' +
        '<div class="ld-row"><div class="ld-field"><label>Plastic (if known) <span class="ld-opt">(optional)</span></label><input type="text" name="plastic" autocomplete="off" placeholder="e.g. Star, ESP, Proton" value="' + esc(d.plastic) + '"></div><div class="ld-field"><label>Status</label><select name="status">' + Object.keys(STATUS).map(function (s) { return '<option value="' + s + '"' + (s === d.status ? " selected" : "") + ">" + STATUS[s] + "</option>"; }).join("") + "</select></div></div>" +
        '<div class="ld-row"><div class="ld-field"><label>Name on disc (private)</label><input name="name_on_disc" value="' + esc(d.name_on_disc) + '"></div><div class="ld-field"><label>Phone on disc (private)</label><input name="phone_on_disc" value="' + esc(d.phone_on_disc) + '"></div></div>' +
        '<input type="hidden" name="markings" value="' + esc(d.markings) + '">' +
        '<div class="ld-field"><label>Volunteer notes (private)</label><textarea name="notes">' + esc(d.notes) + "</textarea></div>" +
        '<div class="ld-row"><div class="ld-field"><label>Returned to</label><input name="returned_to" value="' + esc(d.returned_to) + '"></div><div class="ld-field"><label>Return method</label><input name="return_method" value="' + esc(d.return_method) + '" placeholder="e.g. picked up, league, mailed"></div></div>' +
        '<div class="ld-field"><label>Replace photo</label><input type="file" name="photo" accept="image/*"></div>' +
        '<div id="ld-edit-msg"></div><div class="ld-actions"><button class="btn btn-primary" type="submit">Save changes</button><button class="btn btn-ghost" type="button" data-close>Close</button></div></form>' +
        ((r.claims || []).length ? "<div><h4 style='font-size:14px;margin-bottom:6px'>Claims</h4>" + r.claims.map(function (c) { return '<div class="ld-hint">' + esc(c.claimant_name) + " · " + esc(c.contact) + " · " + esc(c.status) + " — “" + esc(c.description) + "”</div>"; }).join("") + "</div>" : "") +
        ((r.report_matches || []).length ? '<div class="ld-match"><h4>Possible lost-disc reports</h4>' + r.report_matches.map(function (rp) { return '<div class="ld-match-row"><div><b>' + esc(rp.reporter_name || "Player") + "</b> · " + esc(reportContactText(rp)) + "<br>" + esc([rp.color, rp.brand, rp.mold].filter(Boolean).join(" ")) + (rp.markings ? " · " + esc(rp.markings) : "") + "</div></div>"; }).join("") + "</div>" : "") +
        ((r.audit || []).length ? "<div><h4 style='font-size:14px;margin-bottom:6px'>History</h4>" + r.audit.map(function (a) { return '<div class="ld-hint">' + esc(fmtUtc(a.at)) + " · " + esc(a.actor) + " · " + esc(a.action) + " " + esc(a.detail) + "</div>"; }).join("") + "</div>" : "") +
        "</div>";
      var m = openModal(html, { label: "Disc details" });
      $("[data-close]", m).addEventListener("click", closeModal);
      $("#ld-edit", m).addEventListener("submit", function (e) {
        e.preventDefault();
        var f = e.target, fd = new FormData(f), file = fd.get("photo");
        var btn = $("button[type=submit]", f); btn.disabled = true;
        var send;
        if (file && file.size) {
          send = resizeImage(file).then(function (bl) { fd.set("photo", bl, "disc.jpg"); return api("/api/board/discs/" + id, { method: "PATCH", body: fd, auth: true }); });
        } else {
          fd.delete("photo");
          var o = {}; fd.forEach(function (v, k) { o[k] = v; });
          send = api("/api/board/discs/" + id, { method: "PATCH", json: o, auth: true });
        }
        send.then(function () { closeModal(); loadLog(); }).catch(function (err) { btn.disabled = false; $("#ld-edit-msg", m).innerHTML = msg("err", esc(err.message)); });
      });
    }).catch(function (e) { volError(e); });
  }
  function fmtUtc(s) {
    if (!s) return "";
    var d = new Date(String(s).replace(" ", "T") + "Z");
    return isNaN(d) ? s : d.toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
  }

  function renderClaims(b) {
    b.innerHTML = '<div class="ld-claims" id="ld-claims"><div class="ld-loading">Loading claims…</div></div>';
    refreshBadges();
    api("/api/board/claims", { auth: true }).then(function (r) {
      var list = r.claims || [];
      var el = $("#ld-claims", root); if (!el) return;
      if (!list.length) { el.innerHTML = '<div class="card ld-empty">No claims yet. When someone taps "That\'s mine" on a found disc, it shows up here for review.</div>'; return; }
      el.innerHTML = list.map(function (c) {
        var pend = c.status === "pending";
        return '<article class="card ld-claim"><button type="button" class="ld-thumb" data-photo-url="' + esc(c.photo_url || "") + '">' + photoBlock(c) + "</button>" +
          '<div><div class="ld-badges"><span class="pill ' + (pend ? "pill-yellow" : c.status === "approved" ? "pill-green" : "") + '">' + esc(c.status) + "</span><span class=\"pill ld-st-" + esc(c.disc_status) + "\">Disc: " + esc(STATUS[c.disc_status] || c.disc_status) + "</span></div>" +
          "<h4 style='margin-top:6px'>" + esc(c.claimant_name) + ' <span style="font-weight:500;color:var(--muted)">claims #' + c.disc_id + " " + esc([c.color, c.brand, c.mold].filter(Boolean).join(" ")) + "</span></h4>" +
          "<p>" + esc(c.contact) + " · sent " + fmtDate(c.created_at) + " · " + esc(courseName(c.course)) + "</p>" +
          '<div class="ld-compare"><div><b>Claimant says</b>' + esc(c.description) + "</div><div><b>On the disc (private)</b>" + esc([c.name_on_disc, c.phone_on_disc].filter(Boolean).join(" · ") || "No name/phone recorded") + (c.markings ? "<br>" + esc(c.markings) : "") + "</div></div>" +
          (c.reviewed_by ? '<p class="ld-hint">Reviewed by ' + esc(c.reviewed_by) + "</p>" : "") + "</div>" +
          '<div class="ld-item-actions">' + (pend ? '<button type="button" class="btn btn-primary btn-sm" data-claim-action="approve" data-id="' + c.id + '">' + ic("check") + 'Approve</button><button type="button" class="btn btn-ghost btn-sm" data-claim-action="reject" data-id="' + c.id + '">Reject</button>'
            : '<button type="button" class="btn btn-ghost btn-sm" data-claim-action="reopen" data-id="' + c.id + '">Reopen</button>') +
          contactButtons({ contact: c.contact, name: c.claimant_name, color: c.color, brand: c.brand, mold: c.mold, course: c.course, id: c.disc_id }) +
          "</div></article>";
      }).join("");
    }).catch(function (e) { if (!volError(e)) $("#ld-claims", root).innerHTML = msg("err", esc(e.message)); });
  }

  function renderReports(b) {
    b.innerHTML = '<div class="ld-claims" id="ld-reports"><div class="ld-loading">Loading lost reports…</div></div>';
    refreshBadges();
    api("/api/board/reports", { auth: true }).then(function (r) {
      var list = r.reports || [];
      var el = $("#ld-reports", root); if (!el) return;
      if (!list.length) { el.innerHTML = '<div class="card ld-empty">No lost disc reports yet.</div>'; return; }
      el.innerHTML = list.map(function (rp) {
        return '<article class="card ld-claim" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="ld-badges"><span class="pill ' + (rp.status === "open" ? "pill-sky" : rp.status === "matched" ? "pill-green" : "") + '">' + esc(rp.status) + "</span><span class=\"pill\">" + esc(rp.course_name) + "</span></div>" +
          "<h4 style='margin-top:6px'>" + esc(rp.reporter_name || "Player") + ' <span style="font-weight:500;color:var(--muted)">lost ' + esc([rp.color, rp.brand, rp.mold, rp.plastic].filter(Boolean).join(" ") || "a disc") + "</span></h4>" +
          "<p>" + esc(reportContactText(rp)) + (rp.lost_date ? " · lost " + fmtDate(rp.lost_date) : "") + " · reported " + fmtDate(rp.created_at) + "</p>" +
          (rp.markings ? '<div class="ld-desc">' + esc(rp.markings) + "</div>" : "") +
          ((rp.matches || []).length ? '<div class="ld-match" style="margin-top:8px"><h4>Possible matches in the found log</h4>' + rp.matches.map(function (d) {
            return '<div class="ld-match-row">' + (d.photo_url ? '<img src="' + esc(photoUrl(d.photo_url)) + '" alt="">' : '<span class="ld-mini-np"></span>') +
              "<div><b>#" + d.id + " " + esc(discTitle(d)) + "</b> · " + esc(d.color) + " · " + esc(courseName(d.course)) + " · " + esc(STATUS[d.status]) + (d.name_on_disc ? "<br>Name on disc: " + esc(d.name_on_disc) : "") + (d.why && d.why.length ? "<br><span class='ld-hint'>" + esc(d.why.join(", ")) + "</span>" : "") + "</div>" +
              (rp.status === "open" ? '<button type="button" class="btn btn-primary btn-sm" data-report-match="' + rp.id + '" data-disc="' + d.id + '">Link match</button>' : "") + "</div>";
          }).join("") + "</div>" : "") +
          (rp.matched_disc_id ? '<p class="ld-hint">Linked to disc #' + rp.matched_disc_id + "</p>" : "") + "</div>" +
          '<div class="ld-item-actions">' + contactButtons({ contact: rp.contact, phone: rp.phone, email: rp.email, name: rp.reporter_name, color: rp.color, brand: rp.brand, mold: rp.mold, course: rp.course, id: rp.matched_disc_id || "" }) +
          (rp.status === "open" ? '<button type="button" class="btn btn-ghost btn-sm" data-report-status="closed" data-id="' + rp.id + '">Close</button>' : '<button type="button" class="btn btn-ghost btn-sm" data-report-status="open" data-id="' + rp.id + '">Reopen</button>') + "</div></article>";
      }).join("");
    }).catch(function (e) { if (!volError(e)) $("#ld-reports", root).innerHTML = msg("err", esc(e.message)); });
  }

  // ---------- events ----------
  function setView(v) {
    state.view = v;
    try {
      var u = new URL(location.href);
      if (v === "vol") u.searchParams.set("volunteer", ""); else u.searchParams.delete("volunteer");
      var s = u.searchParams.toString().replace(/volunteer=(?=&|$)/g, "volunteer");
      history.replaceState(null, "", u.pathname + (s ? "?" + s : "") + (v === "report" ? "#report" : ""));
    } catch (e) {}
    render();
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function bindRoot() {
    root.addEventListener("click", function (e) {
      var t = e.target.closest("button, a"); if (!t) return;
      if (t.hasAttribute("data-view")) { e.preventDefault(); setView(t.getAttribute("data-view")); return; }
      if (t.hasAttribute("data-claim")) { openClaim(+t.getAttribute("data-claim")); return; }
      if (t.hasAttribute("data-claim-direct")) { openClaim(+t.getAttribute("data-claim-direct")); return; }
      if (t.hasAttribute("data-photo")) { var pid = +t.getAttribute("data-photo"); openPhoto(state.discs.filter(function (d) { return d.id === pid; })[0]); return; }
      if (t.hasAttribute("data-photo-board")) { var bid = +t.getAttribute("data-photo-board"); openPhoto(state.vol.discs.filter(function (d) { return d.id === bid; })[0]); return; }
      if (t.hasAttribute("data-photo-url")) { var u = t.getAttribute("data-photo-url"); if (u) openModal('<div class="ld-lightbox"><img src="' + esc(photoUrl(u)) + '" alt="Disc photo"></div>'); return; }
      if (t.hasAttribute("data-vtab")) {
        state.vol.tab = t.getAttribute("data-vtab");
        $$("[data-vtab]", root).forEach(function (x) { x.setAttribute("aria-selected", String(x === t)); });
        renderVolTab(); return;
      }
      if (t.hasAttribute("data-stat")) { var s = t.getAttribute("data-stat"); state.vol.status = state.vol.status === s ? "" : s; renderLog($("#ld-vol-body", root)); return; }
      if (t.hasAttribute("data-set-status")) { setStatus(+t.getAttribute("data-id"), t.getAttribute("data-set-status")); return; }
      if (t.hasAttribute("data-edit")) { openEdit(+t.getAttribute("data-edit")); return; }
      if (t.hasAttribute("data-claim-action")) {
        api("/api/board/claims/" + t.getAttribute("data-id"), { method: "PATCH", json: { action: t.getAttribute("data-claim-action") }, auth: true })
          .then(function () { renderClaims($("#ld-vol-body", root)); }).catch(function (err) { if (!volError(err)) alert(err.message); });
        return;
      }
      if (t.hasAttribute("data-report-match")) {
        api("/api/board/reports/" + t.getAttribute("data-report-match"), { method: "PATCH", json: { status: "matched", matched_disc_id: +t.getAttribute("data-disc") }, auth: true })
          .then(function () { renderReports($("#ld-vol-body", root)); }).catch(function (err) { if (!volError(err)) alert(err.message); });
        return;
      }
      if (t.hasAttribute("data-report-status")) {
        api("/api/board/reports/" + t.getAttribute("data-id"), { method: "PATCH", json: { status: t.getAttribute("data-report-status") }, auth: true })
          .then(function () { renderReports($("#ld-vol-body", root)); }).catch(function (err) { if (!volError(err)) alert(err.message); });
        return;
      }
    });
    root.addEventListener("change", function (e) {
      var s = e.target.closest("[data-status-for]");
      if (s) setStatus(+s.getAttribute("data-status-for"), s.value);
    });
  }

  function init() {
    root = document.getElementById("lost-discs-app");
    if (!root) return;
    API = (root.getAttribute("data-api") || API_BASE_DEFAULT || "").trim();
    DEMO = API.toLowerCase() === "demo";
    var c = params.get("course") || "";
    if (COURSES[c]) state.course = c;
    if (params.has("volunteer") || location.hash === "#volunteer") state.view = "vol";
    else if (location.hash === "#report") state.view = "report";
    bindRoot();
    if (DEMO) { bindDemo(); return render(); }
    if (!API) return renderFallback();
    root.innerHTML = '<div class="ld-loading">Loading lost &amp; found…</div>';
    api("/api/health", { timeout: 8000 }).then(function () { render(); }).catch(function () { renderFallback(); });
  }

  // Shared with board-portal.html (same localStorage key).
  window.LCDGALostDiscsDemo = { KEY: DEMO_KEY, get: demoLoad, reset: demoReset, seed: demoSeed };

  // Batch 16: hero "Found Discs" / "Report a Lost Disc" buttons jump down to the found-discs app.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-ld-jump]");
    if (!a || !root || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    setView(a.getAttribute("data-ld-jump") === "report" ? "report" : "found");
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
