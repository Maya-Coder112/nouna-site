/* ============================================================
   NOUNA — A LITTLE WORLD MADE FOR YOU
   script.js (1/3) — الأساس، الصور، المشاهد، الهدية، الباسورد، البستان
   كود عادي بدون modules — بيشتغل على أي متصفح موبايل.
   ============================================================ */

(function () {
  "use strict";

  var S = window.NOUNA;

  /* ---------------- أدوات صغيرة ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    var list = (root || document).querySelectorAll(sel);
    return Array.prototype.slice.call(list);
  }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn, false); }
  function buzz(ms) {
    try { if (navigator.vibrate) { navigator.vibrate(ms); } } catch (e) {}
  }
  function now() {
    return (window.performance && window.performance.now) ? window.performance.now() : new Date().getTime();
  }
  function raf(fn) {
    if (window.requestAnimationFrame) { window.requestAnimationFrame(fn); }
    else { setTimeout(fn, 16); }
  }
  function easeOutCubic(t) { var u = 1 - t; return 1 - u * u * u; }
  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }
  function tween(duration, onUpdate, onDone) {
    var t0 = now();
    function frame() {
      var t = (now() - t0) / duration;
      if (t > 1) { t = 1; }
      onUpdate(t);
      if (t < 1) { raf(frame); }
      else if (onDone) { onDone(); }
    }
    raf(frame);
  }
  function later(fn, ms) { return setTimeout(fn, ms); }

  /* ---------------- الصور ---------------- */
  var PHOTO_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#A9825C" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><circle cx="8.6" cy="10.4" r="1.5"/><path d="M4.5 17l4.6-3.6 3.4 2.6 2.8-2.2 3.9 3.2"/></svg>';

  function mountPhoto(frame, src) {
    if (!frame || !src) { return; }
    if (frame.getAttribute("data-mounted") === "1") { return; }
    frame.setAttribute("data-mounted", "1");

    var ph = document.createElement("span");
    ph.className = "photo-ph";
    ph.innerHTML = PHOTO_ICON;
    var name = document.createElement("b");
    name.textContent = String(src).split("/").pop();
    var note = document.createElement("span");
    note.textContent = (S.text && S.text.memoryMissing) ? S.text.memoryMissing : "";
    ph.appendChild(name);
    ph.appendChild(note);
    frame.appendChild(ph);

    var img = new Image();
    img.alt = "";
    img.setAttribute("loading", "lazy");
    img.onload = function () {
      img.className = "loaded";
      frame.className = frame.className + " has-img";
    };
    img.onerror = function () {
      frame.className = frame.className + " no-img";
    };
    img.src = src;
    frame.appendChild(img);
  }

  /* ---------------- إدارة المشاهد ---------------- */
  var SCENES = ["hero", "lock", "garden", "stairs", "seed", "clock", "letter"];
  var sceneEls = {};
  var currentName = "";
  var veil = null;

  function show(name) {
    var next = sceneEls[name];
    if (!next) { return; }
    if (name === currentName) { return; }
    var prev = sceneEls[currentName] || null;
    currentName = name;

    if (prev) {
      prev.classList.remove("active");
      prev.classList.add("leaving");
      later(function () {
        if (prev !== sceneEls[currentName]) { prev.classList.remove("leaving"); }
      }, 900);
    }
    next.classList.add("active");
    next.classList.remove("leaving");
    var inner = next.querySelector(".scene-inner");
    if (inner) { inner.scrollTop = 0; }
    enter(name);
  }

  function veilTo(name, delay) {
    later(function () { veil.classList.add("on"); }, delay || 0);
    later(function () { show(name); }, (delay || 0) + 420);
    later(function () { veil.classList.remove("on"); }, (delay || 0) + 560);
  }

  /* ---------------- زر: تأثير اللمس ---------------- */
  function wireButtonFx() {
    var buttons = $$(".btn");
    for (var i = 0; i < buttons.length; i++) {
      (function (b) {
        on(b, "click", function () {
          b.classList.remove("tapped");
          void b.offsetWidth;
          b.classList.add("tapped");
          buzz(10);
          later(function () { b.classList.remove("tapped"); }, 700);
        });
      })(buttons[i]);
    }
  }

  /* ============================================================
     1 — الهدية وفتح الرسالة
     ============================================================ */
  var heroPhoto, heroHint, heroSparkles, heroBusy = false, heroOpened = false;

  function sparkleBurst(host) {
    if (!host) { return; }
    host.innerHTML = "";
    var count = 10;
    var parts = [];
    for (var i = 0; i < count; i++) {
      var s = document.createElement("i");
      var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      var dist = 96 + Math.random() * 62;
      s.style.left = "50%";
      s.style.top = "50%";
      s.style.width = (5 + Math.random() * 5) + "px";
      s.style.height = s.style.width;
      host.appendChild(s);
      parts.push({ el: s, dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist });
    }
    tween(900, function (t) {
      var e = easeOutCubic(t);
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k];
        p.el.style.opacity = String(t < 0.25 ? t / 0.25 : (1 - (t - 0.25) / 0.75) * 0.95);
        p.el.style.transform = "translate(-50%,-50%) translate(" + (p.dx * e).toFixed(1) + "px," + (p.dy * e).toFixed(1) + "px) scale(" + (0.5 + e * 1.1).toFixed(2) + ")";
      }
    }, function () { host.innerHTML = ""; });
  }

  function openLetter() {
    if (heroBusy || heroOpened) { return; }
    heroBusy = true;
    heroPhoto.classList.add("opening");
    if (heroHint) { heroHint.classList.add("is-faded"); }
    sparkleBurst(heroSparkles);
    buzz(16);

    later(function () { letterOverlay.classList.add("on"); }, 240);
    later(function () { letterOverlay.classList.add("zoom"); }, 1780);
    later(function () { veil.classList.add("on"); }, 2180);
    later(function () { show("lock"); }, 2420);
    later(function () { veil.classList.remove("on"); }, 2580);
    later(function () {
      letterOverlay.classList.remove("on");
      letterOverlay.classList.remove("zoom");
      heroPhoto.classList.remove("opening");
      heroOpened = true;
      heroBusy = false;
    }, 3200);
  }

  /* ============================================================
     2 — الباسورد
     ============================================================ */
  var fYear, fMonth, fDay, lockError, lockCard;

  var AR_DIGITS = {
    "\u0660": "0", "\u0661": "1", "\u0662": "2", "\u0663": "3", "\u0664": "4",
    "\u0665": "5", "\u0666": "6", "\u0667": "7", "\u0668": "8", "\u0669": "9",
    "\u06F0": "0", "\u06F1": "1", "\u06F2": "2", "\u06F3": "3", "\u06F4": "4",
    "\u06F5": "5", "\u06F6": "6", "\u06F7": "7", "\u06F8": "8", "\u06F9": "9"
  };
  function digitsOnly(value) {
    var out = "";
    var str = String(value);
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (AR_DIGITS[ch]) { out += AR_DIGITS[ch]; }
      else if (ch >= "0" && ch <= "9") { out += ch; }
    }
    return out;
  }
  function sameNumber(a, b) {
    var x = parseInt(digitsOnly(a), 10);
    var y = parseInt(digitsOnly(b), 10);
    if (isNaN(x) || isNaN(y)) { return false; }
    return x === y;
  }

  function lockFail() {
    lockCard.classList.remove("shake");
    void lockCard.offsetWidth;
    lockCard.classList.add("shake");
    lockError.classList.add("show");
    buzz(24);
    later(function () { lockCard.classList.remove("shake"); }, 600);
  }

  function lockSuccess() {
    lockError.classList.remove("show");
    lockCard.classList.add("granted");
    buzz(20);
    later(function () { veilTo("garden", 0); }, 620);
    later(function () { lockCard.classList.remove("granted"); }, 2400);
  }

  function checkLock() {
    var okYear = sameNumber(fYear.value, S.password.year);
    var okMonth = sameNumber(fMonth.value, S.password.month);
    var okDay = sameNumber(fDay.value, S.password.day);
    if (fYear.value === "" || fMonth.value === "" || fDay.value === "") {
      lockFail();
      return;
    }
    if (okYear && okMonth && okDay) { lockSuccess(); }
    else { lockFail(); }
  }

  /* ============================================================
     3 — البستان والمطر الوردي
     ============================================================ */
  var petalHost = null, petalsOn = false;
  var PETAL_COLORS = ["#F4C6A8", "#EBA66B", "#D8AD72", "#E8B48C", "#C97B57", "#F7DCC6"];

  function roseSvg(color) {
    return '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">' +
      '<ellipse cx="12" cy="6.4" rx="4.3" ry="5.4" fill="' + color + '"/>' +
      '<ellipse cx="12" cy="17.6" rx="4.3" ry="5.4" fill="' + color + '"/>' +
      '<ellipse cx="6.4" cy="12" rx="5.4" ry="4.3" fill="' + color + '"/>' +
      '<ellipse cx="17.6" cy="12" rx="5.4" ry="4.3" fill="' + color + '"/>' +
      '<circle cx="12" cy="12" r="3.2" fill="#FFF3E0" opacity="0.75"/>' +
      '</svg>';
  }

  function startPetals() {
    if (petalsOn || !petalHost) { return; }
    petalsOn = true;
    var count = window.innerWidth < 380 ? 24 : 30;
    for (var i = 0; i < count; i++) {
      var p = document.createElement("div");
      p.className = "petal";
      var size = 12 + Math.random() * 18;
      var dur = 7 + Math.random() * 8;
      p.style.width = size + "px";
      p.style.height = size + "px";
      p.style.left = (Math.random() * 100) + "%";
      p.style.animationDuration = dur.toFixed(2) + "s";
      p.style.animationDelay = (-Math.random() * dur).toFixed(2) + "s";
      p.style.opacity = String(0.55 + Math.random() * 0.45);
      p.innerHTML = roseSvg(PETAL_COLORS[i % PETAL_COLORS.length]);
      petalHost.appendChild(p);
    }
  }

  /* ---------------- دخول كل مشهد ---------------- */
  function enter(name) {
    if (name === "hero") { enterHero(); }
    else if (name === "lock") { enterLock(); }
    else if (name === "garden") { enterGarden(); }
    else if (name === "stairs") { if (window.NounaStairs) { window.NounaStairs.enter(); } }
    else if (name === "seed") { if (window.NounaTree) { window.NounaTree.enter(); } }
    else if (name === "clock") { if (window.NounaClock) { window.NounaClock.enter(); } }
    else if (name === "letter") { if (window.NounaLetter) { window.NounaLetter.enter(); } }
  }

  function enterHero() {
    if (heroHint) { heroHint.classList.remove("is-faded"); }
  }

  function enterLock() {
    later(function () {
      if (fYear) { try { fYear.focus(); } catch (e) {} }
    }, 700);
  }

  function enterGarden() {
    startPetals();
    var btn = $("#gardenNext");
    if (btn) {
      btn.classList.add("is-faded");
      later(function () { btn.classList.remove("is-faded"); }, 2600);
    }
  }

  /* ---------------- التشغيل ---------------- */
  function boot() {
    veil = $("#veil");
    letterOverlay = $("#letterOverlay");

    for (var i = 0; i < SCENES.length; i++) {
      sceneEls[SCENES[i]] = $("#scene-" + SCENES[i]);
    }

    heroPhoto = $("#heroPhoto");
    heroHint = $("#heroHint");
    heroSparkles = $("#heroSparkles");

    fYear = $("#fYear");
    fMonth = $("#fMonth");
    fDay = $("#fDay");
    lockError = $("#lockError");
    lockCard = $(".paper-card");

    petalHost = $("#petals");

    /* الصور */
    mountPhoto(heroPhoto, S.photos.hero);
    mountPhoto($("#gardenPhoto"), S.photos.garden);

    /* الهدية */
    on(heroPhoto, "click", openLetter);

    /* الباسورد */
    on($("#lockBtn"), "click", checkLock);
    on($("#lockForm"), "submit", function (e) {
      if (e.preventDefault) { e.preventDefault(); }
      checkLock();
      return false;
    });
    var fields = [fYear, fMonth, fDay];
    for (var f = 0; f < fields.length; f++) {
      (function (input, idx) {
        if (!input) { return; }
        on(input, "input", function () {
          var clean = digitsOnly(input.value);
          if (clean !== input.value) { input.value = clean; }
          lockError.classList.remove("show");
        });
        on(input, "keyup", function (e) {
          var key = e.keyCode || e.which;
          if (key === 13) { checkLock(); return; }
          if (input.value.length >= (idx === 0 ? 4 : 2) && fields[idx + 1]) {
            fields[idx + 1].focus();
          }
        });
      })(fields[f], f);
    }

    /* البستان */
    on($("#gardenNext"), "click", function () { veilTo("stairs", 0); });

    /* الأزرار */
    wireButtonFx();

    /* التحميل */
    var loader = $("#loader");
    var startAt = new Date().getTime();
    function hideLoader() {
      var spent = new Date().getTime() - startAt;
      var wait = spent < 700 ? (700 - spent) : 60;
      later(function () { if (loader) { loader.classList.add("done"); } }, wait);
    }
    if (document.readyState === "complete") { hideLoader(); }
    else { on(window, "load", hideLoader); later(hideLoader, 2600); }

    /* بارامتر المعاينة ?scene=... */
    var q = String(window.location.search || "");
    var m = q.match(/[?&]scene=([a-zA-Z]+)/);
    var startScene = m ? m[1] : "hero";
    if (SCENES.indexOf && SCENES.indexOf(startScene) < 0) { startScene = "hero"; }
    later(function () { show(startScene); }, 0);
    if (m) { window.NounaDebug = { scene: startScene, query: q }; }
  }

  var letterOverlay = null;

  if (document.readyState === "loading") {
    on(document, "DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* واجهة داخلية للملفات التانية */
  window.NounaCore = {
    $: $, $$: $$, on: on, buzz: buzz, tween: tween, later: later,
    easeOutCubic: easeOutCubic, easeInOut: easeInOut, now: now, raf: raf,
    mountPhoto: mountPhoto, show: show, veilTo: veilTo, scenes: sceneEls
  };
})();
/* ============================================================
   script.js (2/3) — المشهد 4: السلم والقمر
   ============================================================ */

(function () {
  "use strict";

  var C = window.NounaCore;
  var S = window.NOUNA;
  if (!C || !S) { return; }

  var $ = C.$, $$ = C.$$, on = C.on, tween = C.tween, later = C.later;
  var easeInOut = C.easeInOut, easeOutCubic = C.easeOutCubic;

  var POS = [
    { x: 30, y: 420 },   /* 0 — الأرض */
    { x: 60, y: 398 },   /* 1 */
    { x: 140, y: 362 },  /* 2 */
    { x: 220, y: 326 },  /* 3 */
    { x: 296, y: 290 }   /* 4 */
  ];

  var man, manBody, legF, legB, armF, armB, armLineF, armLineB, sweatG;
  var steps = [], treads = [];
  var haloPath, moonHalo, moonG, moonPhoto, moonPhotoWrap, moonPhotoPh;
  var lineEl, btnEl;

  var state = { step: 0, busy: false, done: false, armAngle: 0, lift: 0, mx: 30, my: 420 };
  var moonCaption = null;
  var timers = [];
  var gen = 0;

  function clearTimers() {
    for (var i = 0; i < timers.length; i++) { clearTimeout(timers[i]); }
    timers = [];
  }
  function after(ms, fn) { timers.push(later(fn, ms)); }

  function setMan(x, y) {
    state.mx = x;
    state.my = y;
    man.setAttribute("transform", "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")");
  }

  function pose(phase, amp, bob, slouch, armUp) {
    var s = Math.sin(phase);
    var f = (s * amp) + (armUp || 0);
    var b = (-s * amp) - (armUp || 0);
    legF.setAttribute("transform", "rotate(" + (s * amp).toFixed(1) + " 0 -34)");
    legB.setAttribute("transform", "rotate(" + (-s * amp).toFixed(1) + " 0 -34)");
    armF.setAttribute("transform", "rotate(" + f.toFixed(1) + " 0 -54)");
    armB.setAttribute("transform", "rotate(" + b.toFixed(1) + " 0 -54)");
    manBody.setAttribute("transform", "translate(0 " + (bob || 0).toFixed(2) + ") rotate(" + (slouch || 0).toFixed(1) + " 0 -34)");
  }

  /* ---------- طلوع بيتعب فيه (لوب) ---------- */
  var loopTok = 0, looping = false, loopStep = 0, loopFade = 1;

  function effortPose(t, lean) {
    /* رفع رجل ووضعها بالتبادل + ميل الجسم */
    var ph = t * Math.PI * 2;
    var liftF = Math.max(0, Math.sin(ph));
    var liftB = Math.max(0, -Math.sin(ph));
    legF.setAttribute("transform", "rotate(" + (36 * liftF).toFixed(1) + " 0 -34)");
    legB.setAttribute("transform", "rotate(" + (-30 * liftB).toFixed(1) + " 0 -34)");
    armLineF.setAttribute("x2", "-11");
    armLineF.setAttribute("y2", "-38");
    armLineB.setAttribute("x2", "11");
    armLineB.setAttribute("y2", "-38");
    armF.setAttribute("transform", "rotate(" + (-16 * liftF + 10 * liftB).toFixed(1) + " 0 -54)");
    armB.setAttribute("transform", "rotate(" + (16 * liftB - 10 * liftF).toFixed(1) + " 0 -54)");
    var heave = -Math.abs(Math.sin(ph)) * 3.2 + 1.6;
    manBody.setAttribute("transform", "translate(0 " + heave.toFixed(2) + ") rotate(" + (lean || 0).toFixed(1) + " 0 -34)");
  }

  function loopStepTo(i, tok, done) {
    if (tok !== loopTok || state.busy || state.done) { return; }
    var from = POS[i - 1], to = POS[i];
    var dur = 1320;
    tween(dur, function (t) {
      if (tok !== loopTok || state.busy || state.done) { return; }
      var e = easeInOut(t);
      setMan(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e);
      effortPose(t, 7 + i * 1.2);
    }, function () {
      if (tok !== loopTok || state.busy || state.done) { return; }
      loopStep = i;
      for (var j = 0; j < treads.length; j++) {
        var ti = parseInt(treads[j].getAttribute("data-tread"), 10);
        if (ti <= i && ti > state.step) { treads[j].setAttribute("opacity", "0.42"); }
      }
      if (i >= 2) { addSweat(); }
      later(function () { done(); }, 260);
    });
  }

  function loopClimb(tok) {
    if (tok !== loopTok || state.busy || state.done) { return; }
    if (loopStep >= 4) {
      later(function () {
        if (tok !== loopTok || state.busy || state.done) { return; }
        /* يوصل، ياخد نفسه، ويرجع يبدأ من تحت */
        tween(420, function (t) { loopFade = 1 - t; man.setAttribute("opacity", String(loopFade)); },
          function () {
            if (tok !== loopTok) { return; }
            loopStep = state.step;
            for (var k = 0; k < treads.length; k++) {
              var tk = parseInt(treads[k].getAttribute("data-tread"), 10);
              if (tk > state.step) { treads[k].setAttribute("opacity", "0.12"); }
            }
            setMan(POS[state.step].x, POS[state.step].y);
            tween(420, function (t) { man.setAttribute("opacity", String(t)); }, function () {
              if (tok !== loopTok || state.busy || state.done) { return; }
              loopClimb(tok);
            });
          });
      }, 900);
      return;
    }
    loopStepTo(loopStep + 1, tok, function () { loopClimb(tok); });
  }

  function startIdle() {
    if (looping || state.busy || state.done) { return; }
    looping = true;
    loopTok++;
    loopStep = state.step;
    man.setAttribute("opacity", "1");
    loopClimb(loopTok);
  }

  function stopIdle(settle, cb) {
    if (!looping) { if (cb) { cb(); } return; }
    looping = false;
    loopTok++;
    man.setAttribute("opacity", "1");
    if (!settle) { if (cb) { cb(); } return; }
    var from = { x: state.mx, y: state.my };
    var to = POS[state.step];
    tween(300, function (t) {
      var e = easeOutCubic(t);
      setMan(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e);
    }, function () {
      pose(0, 0, 0, state.step * 1.6, state.armAngle);
      if (cb) { cb(); }
    });
  }

  function walkTo(target, done) {
    if (state.busy) { return; }
    state.busy = true;
    var my = gen;
    var from = { x: POS[state.step].x, y: POS[state.step].y };
    var to = POS[target];
    var dist = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
    var dur = 1000 + dist * 6;
    if (dur > 1900) { dur = 1900; }
    var cycles = Math.max(2, Math.round(dist / 34));
    var slouch = state.step * 1.6;

    tween(dur, function (t) {
      if (my !== gen) { return; }
      var e = easeInOut(t);
      var x = from.x + (to.x - from.x) * e;
      var y = from.y + (to.y - from.y) * e;
      var amp = 24 * Math.sin(Math.PI * t);
      var bob = -Math.abs(Math.sin(Math.PI * t * cycles * 2)) * 2.2;
      setMan(x, y);
      pose(t * cycles * Math.PI * 2, amp, bob, slouch, state.armAngle);
    }, function () {
      if (my !== gen) { return; }
      state.step = target;
      state.busy = false;
      setMan(to.x, to.y);
      pose(0, 0, 0, slouch, state.armAngle);
      if (done) { done(); }
    });
  }

  function lightStep(n) {
    for (var i = 0; i < steps.length; i++) {
      var idx = parseInt(steps[i].getAttribute("data-step"), 10);
      if (idx <= n) { steps[i].classList.add("lit"); }
    }
    for (var j = 0; j < treads.length; j++) {
      var ti = parseInt(treads[j].getAttribute("data-tread"), 10);
      if (ti <= n) { treads[j].classList.add("lit"); }
      else if (ti === n + 1) { treads[j].setAttribute("opacity", "0.4"); }
    }
    moonHalo.setAttribute("opacity", String(Math.min(1, 0.32 + n * 0.17)));
    haloPath.setAttribute("opacity", String(Math.min(0.85, n * 0.2)));
  }

  function addSweat() {
    if (!sweatG) { return; }
    for (var i = 0; i < 3; i++) {
      (function (k) {
        later(function () {
          var d = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          d.setAttribute("class", "sweat-drop");
          d.setAttribute("r", "1.9");
          d.setAttribute("cx", String(9 + Math.random() * 3));
          d.setAttribute("cy", String(-74 - Math.random() * 3));
          sweatG.appendChild(d);
          later(function () { if (d.parentNode) { d.parentNode.removeChild(d); } }, 1600);
        }, k * 220);
      })(i);
    }
    sweatG.setAttribute("opacity", "1");
  }

  function showLine(text) {
    lineEl.textContent = text;
    lineEl.classList.remove("show");
    void lineEl.offsetWidth;
    lineEl.classList.add("show");
  }

  function showButton(label) {
    btnEl.textContent = label;
    btnEl.classList.remove("is-hidden");
    btnEl.style.opacity = "0";
    later(function () { btnEl.style.opacity = "1"; }, 40);
  }

  function hideButton() {
    btnEl.classList.add("is-hidden");
  }

  function arriveAt(n) {
    state.step = n;
    state.busy = false;
    lightStep(n);
    var copy = S.text.stairs[n - 1];
    showLine(copy.line);
    if (n >= 2) { addSweat(); }
    after(760, function () { showButton(copy.btn); });
    after(900, function () { startIdle(); });
  }

  function climb(n) {
    if (state.busy || state.done) { return; }
    stopIdle(false);
    state.busy = true;
    hideButton();
    lineEl.classList.remove("show");
    /* الدرجة الجاية تبدأ تضيء قبل ما يوصلها */
    for (var j = 0; j < treads.length; j++) {
      if (parseInt(treads[j].getAttribute("data-tread"), 10) === n) {
        treads[j].setAttribute("opacity", "0.35");
      }
    }
    after(240, function () {
      state.busy = false;
      walkTo(n, function () { arriveAt(n); });
    });
  }

  function moonSequence() {
    if (state.done) { return; }
    stopIdle(false);
    state.done = true;
    hideButton();
    lineEl.classList.remove("show");

    /* يرفع إيديا ويطلع ناحية القمر */
    state.armAngle = 0;
    var myMoon = gen;
    tween(950, function (t) {
      if (myMoon !== gen) { return; }
      var e = easeOutCubic(t);
      state.lift = e * -15;
      setMan(POS[4].x, POS[4].y + state.lift);
      armF.setAttribute("transform", "rotate(0 0 -54)");
      armB.setAttribute("transform", "rotate(0 0 -54)");
      legF.setAttribute("transform", "rotate(" + (e * 7).toFixed(1) + " 0 -34)");
      legB.setAttribute("transform", "rotate(" + (e * -7).toFixed(1) + " 0 -34)");
      var hx = 11 + (18 - 11) * e;
      var hy = -38 + (-90 + 38) * e;
      armLineF.setAttribute("x2", (-hx).toFixed(1));
      armLineF.setAttribute("y2", hy.toFixed(1));
      armLineB.setAttribute("x2", hx.toFixed(1));
      armLineB.setAttribute("y2", hy.toFixed(1));
      manBody.setAttribute("transform", "translate(0 0) rotate(4 0 -34)");
    }, function () {
      if (myMoon !== gen) { return; }
      /* القمر يعلّى ويلمع */
      moonG.setAttribute("transform", "translate(0 -12)");
      moonHalo.setAttribute("opacity", "1");
      haloPath.setAttribute("opacity", "0.9");
    });

    /* صورة نونا جوه القمر */
    after(1100, function () {
      var src = S.photos.moon;
      var probe = new Image();
      probe.onload = function () {
        moonPhoto.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", src);
        moonPhoto.setAttribute("href", src);
        moonPhotoWrap.setAttribute("opacity", "1");
        showMoonCaption();
      };
      probe.onerror = function () {
        moonPhotoPh.setAttribute("opacity", "1");
        showMoonCaption();
      };
      probe.src = src;
    });

    after(2200, function () {
      showButton(S.text.moonBtn);
    });
  }

  function showMoonCaption() {
    if (!moonCaption) { return; }
    after(600, function () {
      moonCaption.style.transition = "opacity 1.4s ease";
      moonCaption.setAttribute("opacity", "1");
    });
  }

  function onBtn() {
    C.buzz(12);
    if (state.done) { C.veilTo("seed", 0); return; }
    if (state.step < 4) { climb(state.step + 1); }
    else { moonSequence(); }
  }

  function reset() {
    gen++;
    looping = false;
    loopTok++;
    clearTimers();
    state.step = 0;
    state.busy = false;
    state.done = false;
    state.armAngle = 0;
    state.lift = 0;
    if (moonCaption) { moonCaption.setAttribute("opacity", "0"); }
    setMan(POS[0].x, POS[0].y);
    pose(0, 0, 0, 0, 0);
    if (armLineF) {
      armLineF.setAttribute("x2", "-11");
      armLineF.setAttribute("y2", "-38");
      armLineB.setAttribute("x2", "11");
      armLineB.setAttribute("y2", "-38");
    }
    for (var i = 0; i < steps.length; i++) { steps[i].classList.remove("lit"); }
    for (var j = 0; j < treads.length; j++) {
      treads[j].classList.remove("lit");
      treads[j].setAttribute("opacity", "0.12");
    }
    if (moonG) { moonG.setAttribute("transform", "translate(0 0)"); }
    moonHalo.setAttribute("opacity", "0.32");
    haloPath.setAttribute("opacity", "0");
    moonPhotoWrap.setAttribute("opacity", "0");
    moonPhotoPh.setAttribute("opacity", "0");
    if (sweatG) { sweatG.innerHTML = ""; sweatG.setAttribute("opacity", "0"); }
    lineEl.classList.remove("show");
    lineEl.textContent = "";
    hideButton();
  }

  function enter() {
    reset();
    after(900, function () { startIdle(); });
    after(700, function () { climb(1); });
  }

  function init() {
    man = $("#man");
    manBody = $("#manBody");
    legF = $("#manLegF");
    legB = $("#manLegB");
    armF = $("#manArmF");
    armB = $("#manArmB");
    armLineF = $("#armLineF");
    armLineB = $("#armLineB");
    sweatG = $("#sweat");
    haloPath = $("#stairHaloPath");
    moonHalo = $("#stairsSvg").querySelector(".moon-halo");
    moonG = $("#moonG");
    moonCaption = $("#moonCaption");
    moonPhoto = $("#moonPhoto");
    moonPhotoWrap = $("#moonPhotoWrap");
    moonPhotoPh = $("#moonPhotoPh");
    lineEl = $("#stairsLine");
    btnEl = $("#stairsBtn");

    steps = $$(".step");
    treads = $$(".tread");

    on(btnEl, "click", onBtn);

    /* واجهة المعاينة ?scene=stairs&step=3 */
    window.NounaStairs = {
      enter: enter,
      reset: reset,
      jump: function (n) {
        clearTimers();
        reset();
        state.step = 0;
        for (var i = 1; i <= n; i++) {
          state.step = i;
          setMan(POS[i].x, POS[i].y);
          pose(0, 0, 0, i * 1.6, 0);
          lightStep(i);
        }
        if (n > 0) { arriveAt(n); } else { startIdle(); }
      },
      moon: function () {
        state.step = 4;
        setMan(POS[4].x, POS[4].y);
        lightStep(4);
        state.done = false;
        moonSequence();
      }
    };
  }

  if (document.readyState === "loading") {
    on(document, "DOMContentLoaded", init);
  } else {
    init();
  }
})();
/* ============================================================
   script.js (3/3) — الشجرة، العداد، الخطاب، والإعادة من الأول
   ============================================================ */

(function () {
  "use strict";

  var C = window.NounaCore;
  var S = window.NOUNA;
  if (!C || !S) { return; }

  var $ = C.$, $$ = C.$$, on = C.on, tween = C.tween, later = C.later;
  var easeOutCubic = C.easeOutCubic;

  /* ============================================================
     المشهد 5 — البذرة والشجرة والذكريات
     ============================================================ */
  var seedEl, sproutG, trunkEl, branchesEl, leavesEl, treeHeartEl, seedHint, treeStage;
  var hearts = [], memoryView, memoryPhoto, memoryCaption, memoryCount;
  var planted = false, opened = {}, openedCount = 0, treeDone = false;
  var treeTimers = [];

  function treeAfter(ms, fn) { treeTimers.push(later(fn, ms)); }
  function clearTreeTimers() {
    for (var i = 0; i < treeTimers.length; i++) { clearTimeout(treeTimers[i]); }
    treeTimers = [];
  }

  function plant() {
    if (planted) { return; }
    planted = true;
    C.buzz(14);
    seedHint.classList.add("is-faded");
    seedEl.classList.add("sink");

    treeAfter(620, function () {
      /* النبتة الصغيرة تطلع */
      sproutG.setAttribute("opacity", "1");
      tween(750, function (t) {
        var e = easeOutCubic(t);
        sproutG.setAttribute("transform", "translate(180 398) scale(" + (0.3 + e * 0.7).toFixed(3) + "," + (0.15 + e * 0.85).toFixed(3) + ")");
      });
    });

    treeAfter(1150, function () {
      tween(1000, function (t) {
        var e = easeOutCubic(t);
        trunkEl.setAttribute("stroke-width", (e * 12).toFixed(2));
        sproutG.setAttribute("opacity", String(1 - e * 0.85));
      });
    });

    treeAfter(1750, function () { branchesEl.classList.add("grow"); });
    treeAfter(2050, function () { leavesEl.classList.add("grow"); });

    treeAfter(3000, function () {
      for (var i = 0; i < hearts.length; i++) {
        (function (h, idx) {
          treeAfter(idx * 220, function () { h.classList.add("on"); });
        })(hearts[i], i);
      }
    });
  }

  /* ---------------- رسمات الذكريات (نجمة وشمس) ---------------- */
  var SPARK = 'M0 0 l2.2 6.4 6.4 2.2 -6.4 2.2 -2.2 6.4 -2.2 -6.4 -6.4 -2.2 6.4 -2.2 Z';

  var ART_SVG = {
    star:
      '<svg class="art-svg" viewBox="0 0 320 320" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="artStarGlow" cx="50%" cy="50%" r="50%">' +
            '<stop offset="0%" stop-color="#FBE2B4" stop-opacity="0.95"/>' +
            '<stop offset="52%" stop-color="#F4C6A8" stop-opacity="0.38"/>' +
            '<stop offset="100%" stop-color="#F4C6A8" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<linearGradient id="artStarFill" x1="0" y1="0" x2="0.2" y2="1">' +
            '<stop offset="0%" stop-color="#FCE6BE"/>' +
            '<stop offset="58%" stop-color="#EDB877"/>' +
            '<stop offset="100%" stop-color="#D99A57"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<circle cx="160" cy="160" r="156" fill="url(#artStarGlow)"/>' +
        '<circle cx="160" cy="160" r="139" fill="none" stroke="#D8AD72" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="2 8"/>' +
        '<circle cx="160" cy="160" r="116" fill="none" stroke="#D8AD72" stroke-opacity="0.3" stroke-width="1"/>' +
        '<path d="M86 74 l2.2 6.4 6.4 2.2 -6.4 2.2 -2.2 6.4 -2.2 -6.4 -6.4 -2.2 6.4 -2.2 Z" fill="#FFF4DE" opacity="0.9" class="art-tw"/>' +
        '<path d="M248 108 l1.7 5 5 1.7 -5 1.7 -1.7 5 -1.7 -5 -5 -1.7 5 -1.7 Z" fill="#FFF4DE" opacity="0.8" class="art-tw" style="animation-delay:-1.3s"/>' +
        '<path d="M92 232 l1.5 4.4 4.4 1.5 -4.4 1.5 -1.5 4.4 -1.5 -4.4 -4.4 -1.5 4.4 -1.5 Z" fill="#FFF4DE" opacity="0.75" class="art-tw" style="animation-delay:-2.1s"/>' +
        '<path d="M236 226 l1.3 3.8 3.8 1.3 -3.8 1.3 -1.3 3.8 -1.3 -3.8 -3.8 -1.3 3.8 -1.3 Z" fill="#FFF4DE" opacity="0.7" class="art-tw" style="animation-delay:-2.8s"/>' +
        '<path class="art-star" d="M160.0 86.0 L180.0 138.5 L236.1 141.3 L192.3 176.5 L207.0 230.7 L160.0 200.0 L113.0 230.7 L127.7 176.5 L83.9 141.3 L140.0 138.5 Z" fill="url(#artStarFill)" stroke="#C98B4E" stroke-opacity="0.3" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path transform="translate(160 166) scale(0.44) translate(-160 -166)" d="M160.0 86.0 L180.0 138.5 L236.1 141.3 L192.3 176.5 L207.0 230.7 L160.0 200.0 L113.0 230.7 L127.7 176.5 L83.9 141.3 L140.0 138.5 Z" fill="#FFF6E6" opacity="0.22"/>' +
      '</svg>',

    sun:
      '<svg class="art-svg" viewBox="0 0 320 320" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="artSunGlow" cx="50%" cy="50%" r="50%">' +
            '<stop offset="0%" stop-color="#FCE7BE" stop-opacity="0.9"/>' +
            '<stop offset="48%" stop-color="#F4C6A8" stop-opacity="0.42"/>' +
            '<stop offset="100%" stop-color="#F4C6A8" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<radialGradient id="artSunDisc" cx="42%" cy="36%" r="66%">' +
            '<stop offset="0%" stop-color="#FFF6E2"/>' +
            '<stop offset="46%" stop-color="#F8D49B"/>' +
            '<stop offset="100%" stop-color="#E3A260"/>' +
          '</radialGradient>' +
        '</defs>' +
        '<circle cx="160" cy="160" r="158" fill="url(#artSunGlow)"/>' +
        '<g class="art-rays" stroke="#DCA36A" stroke-width="6" stroke-linecap="round" opacity="0.72"><line x1="234.0" y1="160.0" x2="266.0" y2="160.0"/><line x1="228.4" y1="188.3" x2="245.0" y2="195.2"/><line x1="212.3" y1="212.3" x2="235.0" y2="235.0"/><line x1="188.3" y1="228.4" x2="195.2" y2="245.0"/><line x1="160.0" y1="234.0" x2="160.0" y2="266.0"/><line x1="131.7" y1="228.4" x2="124.8" y2="245.0"/><line x1="107.7" y1="212.3" x2="85.0" y2="235.0"/><line x1="91.6" y1="188.3" x2="75.0" y2="195.2"/><line x1="86.0" y1="160.0" x2="54.0" y2="160.0"/><line x1="91.6" y1="131.7" x2="75.0" y2="124.8"/><line x1="107.7" y1="107.7" x2="85.0" y2="85.0"/><line x1="131.7" y1="91.6" x2="124.8" y2="75.0"/><line x1="160.0" y1="86.0" x2="160.0" y2="54.0"/><line x1="188.3" y1="91.6" x2="195.2" y2="75.0"/><line x1="212.3" y1="107.7" x2="235.0" y2="85.0"/><line x1="228.4" y1="131.7" x2="245.0" y2="124.8"/></g>' +
        '<circle cx="160" cy="160" r="74" fill="none" stroke="#D8AD72" stroke-opacity="0.3" stroke-width="1" stroke-dasharray="2 7"/>' +
        '<circle cx="160" cy="160" r="58" fill="url(#artSunDisc)"/>' +
        '<circle cx="160" cy="160" r="58" fill="none" stroke="#E9B87F" stroke-opacity="0.85" stroke-width="1.5"/>' +
        '<path d="M150 142 l1.6 4.6 4.6 1.6 -4.6 1.6 -1.6 4.6 -1.6 -4.6 -4.6 -1.6 4.6 -1.6 Z" fill="#FFF8EA" opacity="0.85" class="art-tw"/>' +
      '</svg>'
  };

  function memorySrcFor(i) {
    var item = S.memories[i] || null;
    if (item && item.photo && S.photos[item.photo]) { return S.photos[item.photo]; }
    return "";
  }

  function setMemoryPhoto(src, artName) {
    memoryPhoto.innerHTML = "";
    memoryPhoto.className = "memory-frame photo-frame";
    memoryPhoto.removeAttribute("data-mounted");
    if (artName && ART_SVG[artName]) {
      memoryPhoto.className = "memory-frame art-frame";
      memoryPhoto.innerHTML = ART_SVG[artName];
      return;
    }
    if (src) { C.mountPhoto(memoryPhoto, src); }
  }

  function openMemory(i) {
    var heart = hearts[i - 1];
    if (!heart) { return; }
    var hr = heart.getBoundingClientRect();
    var sr = treeStage.getBoundingClientRect();
    var px = ((hr.left + hr.width / 2) - sr.left) / sr.width * 100;
    var py = ((hr.top + hr.height / 2) - sr.top) / sr.height * 100;
    treeStage.style.transformOrigin = px.toFixed(1) + "% " + py.toFixed(1) + "%";
    treeStage.classList.add("zoom");
    heart.classList.add("done");

    var item = S.memories[i - 1] || {};
    setMemoryPhoto(memorySrcFor(i - 1), item.art);
    memoryCaption.textContent = item.caption || "";
    memoryCount.textContent = ("0" + i) + " / 05";

    later(function () { memoryView.classList.add("on"); }, 240);
    C.buzz(12);

    if (!opened[i]) {
      opened[i] = true;
      openedCount++;
    }
    if (openedCount >= hearts.length) {
      later(completeTree, 900);
    }
  }

  function closeMemory() {
    memoryView.classList.remove("on");
    treeStage.classList.remove("zoom");
  }

  function completeTree() {
    if (treeDone) { return; }
    treeDone = true;
    treeHeartEl.setAttribute("opacity", "1");
    C.buzz(18);
    later(function () { C.veilTo("clock", 0); }, 2400);
  }

  function resetTree() {
    clearTreeTimers();
    planted = false;
    treeDone = false;
    opened = {};
    openedCount = 0;
    seedEl.classList.remove("sink");
    sproutG.setAttribute("opacity", "0");
    sproutG.setAttribute("transform", "translate(180 398)");
    trunkEl.setAttribute("stroke-width", "0");
    branchesEl.classList.remove("grow");
    leavesEl.classList.remove("grow");
    treeHeartEl.setAttribute("opacity", "0");
    seedHint.classList.remove("is-faded");
    for (var i = 0; i < hearts.length; i++) { hearts[i].classList.remove("on", "done"); }
    closeMemory();
  }

  function enterTree() {
    resetTree();
    later(function () {
      var l1 = $(".seed-line");
      var l2 = $(".seed-line-2");
      if (l1) { l1.classList.add("show"); }
      if (l2) { later(function () { l2.classList.add("show"); }, 700); }
    }, 200);
  }

  function initTree() {
    seedEl = $("#seed");
    sproutG = $("#sproutG");
    trunkEl = $("#trunk");
    branchesEl = $("#branches");
    leavesEl = $("#leaves");
    treeHeartEl = $("#treeHeart");
    seedHint = $("#seedHint");
    treeStage = $("#treeStage");
    memoryView = $("#memoryView");
    memoryPhoto = $("#memoryPhoto");
    memoryCaption = $("#memoryCaption");
    memoryCount = $("#memoryCount");

    hearts = $$(".tree-heart");
    for (var i = 0; i < hearts.length; i++) {
      (function (h, idx) {
        on(h, "click", function () { openMemory(idx + 1); });
      })(hearts[i], i);
    }
    on(seedEl, "click", plant);
    on($("#seedHint"), "click", plant);
    on($("#memoryBack"), "click", closeMemory);

    window.NounaTree = {
      enter: enterTree,
      reset: resetTree,
      grow: function () {
        resetTree();
        seedHint.classList.add("is-faded");
        seedEl.classList.add("sink");
        sproutG.setAttribute("opacity", "0");
        trunkEl.setAttribute("stroke-width", "12");
        branchesEl.classList.add("grow");
        leavesEl.classList.add("grow");
        for (var i = 0; i < hearts.length; i++) { hearts[i].classList.add("on"); }
        planted = true;
      },
      open: function (n) { openMemory(n); }
    };
  }

  /* ============================================================
     المشهد 6 — عداد الوقت
     ============================================================ */
  var clockGroups = {}, clockBuilt = false, clockTimer = null, clockRamp = null;
  var clockNext, clockTree;

  function pad(num, len) {
    var s = String(num);
    while (s.length < len) { s = "0" + s; }
    return s;
  }

  function buildGroup(key, digits) {
    var host = document.querySelector('.flip-cards[data-group="' + key + '"]');
    if (!host) { return; }
    host.innerHTML = "";
    var cards = [];
    for (var i = 0; i < digits; i++) {
      var card = document.createElement("div");
      card.className = "fc";
      card.innerHTML =
        '<div class="fc-half fc-top"><span>0</span></div>' +
        '<div class="fc-half fc-bottom"><span>0</span></div>' +
        '<div class="fc-half fc-top fc-flip-top"><span>0</span></div>' +
        '<div class="fc-half fc-bottom fc-flip-bottom"><span>0</span></div>';
      var spans = card.querySelectorAll("span");
      card._top = spans[0];
      card._bottom = spans[1];
      card._ftop = spans[2];
      card._fbottom = spans[3];
      card._d = "0";
      host.appendChild(card);
      cards.push(card);
    }
    clockGroups[key] = { cards: cards, host: host };
  }

  function setDigit(card, d, animate) {
    if (card._d === d) { return; }
    var old = card._d;
    card._d = d;
    card._bottom.textContent = d;
    if (!animate) {
      card._top.textContent = d;
      return;
    }
    card._ftop.textContent = old;
    card._fbottom.textContent = d;
    card.classList.remove("flipping");
    void card.offsetWidth;
    card.classList.add("flipping");
    if (card._t1) { clearTimeout(card._t1); }
    if (card._t2) { clearTimeout(card._t2); }
    card._t1 = later(function () { card._top.textContent = d; }, 270);
    card._t2 = later(function () { card.classList.remove("flipping"); }, 560);
  }

  function setGroup(key, value, animate) {
    var g = clockGroups[key];
    if (!g) { return; }
    var str = pad(value, g.cards.length);
    if (str.length > g.cards.length) { str = str.substr(str.length - g.cards.length); }
    for (var i = 0; i < g.cards.length; i++) {
      setDigit(g.cards[i], str.charAt(i), animate);
    }
  }

  function startTime() {
    var d = new Date(S.startDate);
    if (isNaN(d.getTime())) { d = new Date(2026, 11, 2, 0, 0, 0); }
    return d.getTime();
  }

  function elapsedMs() {
    var ms = new Date().getTime() - startTime();
    return ms > 0 ? ms : 0;
  }

  function partsOf(ms) {
    var total = Math.floor(ms / 1000);
    if (total < 0) { total = 0; }
    return {
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60
    };
  }

  function applyAll(p, animate) {
    setGroup("days", p.days, animate);
    setGroup("hours", p.hours, animate);
    setGroup("minutes", p.minutes, animate);
    setGroup("seconds", p.seconds, animate);
  }

  function startTicking() {
    if (clockTimer) { clearInterval(clockTimer); }
    clockTimer = setInterval(function () {
      applyAll(partsOf(elapsedMs()), true);
    }, 1000);
  }

  function buildClock() {
    var p = partsOf(elapsedMs());
    buildGroup("days", Math.max(2, String(p.days).length));
    buildGroup("hours", 2);
    buildGroup("minutes", 2);
    buildGroup("seconds", 2);
    applyAll({ days: 0, hours: 0, minutes: 0, seconds: 0 }, false);
    clockBuilt = true;
  }

  function rampClock() {
    var target = elapsedMs();
    var targetSec = Math.floor(target / 1000);
    var t0 = C.now();
    tween(1700, function (t) {
      var e = easeOutCubic(t);
      var s = Math.floor(targetSec * e);
      applyAll(partsOf(s * 1000), false);
    }, function () {
      applyAll(partsOf(elapsedMs()), true);
      startTicking();
    });
  }

  function enterClock() {
    if (!clockBuilt) { buildClock(); }
    applyAll({ days: 0, hours: 0, minutes: 0, seconds: 0 }, false);
    clockTree.classList.remove("in");
    clockNext.classList.add("is-hidden");
    later(function () { clockTree.classList.add("in"); }, 120);
    later(rampClock, 500);
    later(function () {
      clockNext.classList.remove("is-hidden");
      clockNext.style.opacity = "0";
      later(function () { clockNext.style.opacity = "1"; }, 60);
    }, 2700);
  }

  function initClock() {
    clockNext = $("#clockNext");
    clockTree = $(".clock-tree");
    on(clockNext, "click", function () { C.veilTo("letter", 0); });
    window.NounaClock = {
      enter: enterClock,
      reset: function () {
        if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
        if (clockBuilt) { applyAll({ days: 0, hours: 0, minutes: 0, seconds: 0 }, false); }
      }
    };
  }

  /* ============================================================
     المشهد 7 — الخطاب الأخير
     ============================================================ */
  var heart3d, envelopeBtn, letterPaper, letterText, letterEnd, replayBtn;
  var letterBusy = false, letterOpened = false;

  function typeLetter() {
    var raw = String(S.letter || "");
    var words = raw.split(/\s+/);
    letterText.innerHTML = "";
    var spans = [];
    for (var i = 0; i < words.length; i++) {
      if (!words[i]) { continue; }
      var sp = document.createElement("span");
      sp.className = "w";
      sp.textContent = words[i];
      letterText.appendChild(sp);
      letterText.appendChild(document.createTextNode(" "));
      spans.push(sp);
    }
    var step = spans.length > 60 ? 26 : 52;
    for (var k = 0; k < spans.length; k++) {
      (function (el, idx) {
        later(function () { el.classList.add("on"); }, 120 + idx * step);
      })(spans[k], k);
    }
    var total = 120 + spans.length * step;
    later(function () {
      letterEnd.textContent = S.letterEnd || "";
      letterEnd.classList.add("on");
      later(function () {
        replayBtn.classList.remove("is-hidden");
        replayBtn.style.opacity = "0";
        later(function () { replayBtn.style.opacity = "1"; }, 60);
      }, 700);
    }, total + 300);
  }

  function openEnvelope() {
    if (letterBusy || letterOpened) { return; }
    letterBusy = true;
    letterOpened = true;
    C.buzz(14);
    envelopeBtn.classList.add("open");
    later(function () { heart3d.classList.add("opened"); }, 620);
    later(function () {
      letterPaper.classList.add("on");
      letterPaper.setAttribute("aria-hidden", "false");
    }, 900);
    later(typeLetter, 1500);
    later(function () { letterBusy = false; }, 1600);
  }

  function enterLetter() {
    heart3d.classList.remove("opened");
    envelopeBtn.classList.remove("open");
    letterPaper.classList.remove("on");
    letterPaper.setAttribute("aria-hidden", "true");
    letterText.innerHTML = "";
    letterEnd.textContent = "";
    letterEnd.classList.remove("on");
    replayBtn.classList.add("is-hidden");
    letterOpened = false;
    letterBusy = false;
  }

  function resetLetter() {
    enterLetter();
  }

  function initLetter() {
    heart3d = $("#heart3d");
    envelopeBtn = $("#envelopeBtn");
    letterPaper = $("#letterPaper");
    letterText = $("#letterText");
    letterEnd = $("#letterEnd");
    replayBtn = $("#replayBtn");

    on(envelopeBtn, "click", openEnvelope);
    on(replayBtn, "click", function () {
      C.buzz(12);
      window.NounaRestart();
    });

    window.NounaLetter = {
      enter: enterLetter,
      reset: resetLetter,
      open: function () {
        enterLetter();
        heart3d.classList.add("opened");
        letterPaper.classList.add("on");
        typeLetter();
      }
    };
  }

  /* ============================================================
     الإعادة من الأول
     ============================================================ */
  function restart() {
    if (window.NounaStairs) { window.NounaStairs.reset(); }
    if (window.NounaTree) { window.NounaTree.reset(); }
    if (window.NounaClock) { window.NounaClock.reset(); }
    resetLetter();
    var fields = [$("#fYear"), $("#fMonth"), $("#fDay")];
    for (var i = 0; i < fields.length; i++) {
      if (fields[i]) { fields[i].value = ""; }
    }
    var err = $("#lockError");
    if (err) { err.classList.remove("show"); }
    C.veilTo("hero", 0);
  }
  window.NounaRestart = restart;

  /* ---------------- تشغيل ---------------- */
  function init() {
    initTree();
    initClock();
    initLetter();
  }

  if (document.readyState === "loading") {
    on(document, "DOMContentLoaded", init);
  } else {
    init();
  }
})();

/* ============================================================
   الموسيقى + صورة البستان كخلفية كاملة
   ============================================================ */
(function () {
  var S = window.NOUNA || {};

  /* ---------- صورة البستان full-bleed ---------- */
  var gardenScene = document.getElementById("scene-garden");
  var gardenSrc = (S.photos && S.photos.garden) ? S.photos.garden : "";
  if (gardenScene && gardenSrc) {
    var probe = new Image();
    probe.onload = function () {
      gardenScene.style.backgroundImage = 'url("' + gardenSrc + '")';
      gardenScene.className = gardenScene.className + " full";
    };
    probe.src = gardenSrc;
  }

  /* ---------- الموسيقى ---------- */
  var audio = document.getElementById("bgMusic");
  var btn = document.getElementById("musicBtn");
  if (!audio || !btn) { return; }
  var src = S.music || "";
  if (!src) { return; }

  var TARGET = 0.32;
  var started = false;
  var muted = false;
  try { muted = window.localStorage.getItem("nouna.muted") === "1"; } catch (e) { muted = false; }

  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0;
  audio.src = src;

  function paint() {
    if (muted) { btn.className = "music-btn on muted"; }
    else { btn.className = "music-btn on"; }
    btn.setAttribute("aria-label", muted ? "تشغيل الموسيقى" : "إسكات الموسيقى");
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
  }
  paint();

  var fadeTimer = null;
  function fade(to, ms, done) {
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    var from = audio.volume;
    var steps = Math.max(1, Math.round(ms / 60));
    var i = 0;
    fadeTimer = setInterval(function () {
      i++;
      var v = from + (to - from) * (i / steps);
      if (v < 0) { v = 0; }
      if (v > 1) { v = 1; }
      try { audio.volume = v; } catch (e) {}
      if (i >= steps) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        if (done) { done(); }
      }
    }, 60);
  }

  function play() {
    var p = audio.play();
    if (p && p.then) {
      p.then(function () { fade(TARGET, 1200); }).catch(function () {});
    } else {
      fade(TARGET, 1200);
    }
  }

  function firstGesture() {
    if (started) { return; }
    started = true;
    if (!muted) { play(); }
  }

  document.addEventListener("pointerdown", firstGesture, true);
  document.addEventListener("keydown", firstGesture, true);

  btn.addEventListener("click", function (ev) {
    if (ev && ev.stopPropagation) { ev.stopPropagation(); }
    muted = !muted;
    try { window.localStorage.setItem("nouna.muted", muted ? "1" : "0"); } catch (e) {}
    paint();
    if (muted) {
      fade(0, 320, function () { audio.pause(); });
    } else {
      started = true;
      play();
    }
  });
})();
