(function () {
  var me = document.currentScript && document.currentScript.src;
  var root = me ? new URL('.', me).href : new URL('../../', location.href).href;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(root + 'sw.js', { scope: root, updateViaCache: 'none' }).then(function (reg) { reg.update().catch(function () {}); }).catch(function () {});
    });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});


  // Touching, holding, double tapping or dragging selects nothing, opens no menu and drags no picture. Text fields still work.
  (function () {
    var F = 'input,textarea,select,[contenteditable]', s = document.createElement('style');
    s.textContent = 'html,body,body *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-tap-highlight-color:transparent!important}' +
      'body input,body textarea,body [contenteditable]{-webkit-user-select:text!important;user-select:text!important}a,img,svg,canvas{-webkit-user-drag:none}';
    document.head.appendChild(s);
    function field(n) { n = n && n.nodeType === 3 ? n.parentElement : n; return !!(n && n.closest && n.closest(F)); }
    ['selectstart', 'contextmenu', 'dragstart'].forEach(function (t) { document.addEventListener(t, function (e) { if (!field(e.target)) e.preventDefault(); }, true); });
    document.addEventListener('selectionchange', function () { var g = window.getSelection && getSelection(); if (g && g.rangeCount && !g.isCollapsed && !field(g.anchorNode) && !field(document.activeElement)) g.removeAllRanges(); });
  })();

  // Pause the game while the "go back" box is open or the app is in the background:
  // hold animation frames and suspend this page's sound.
  var held = false, holdQ = [], seq = 0, sheetOpen = false;
  var raf0 = window.requestAnimationFrame.bind(window), caf0 = window.cancelAnimationFrame.bind(window);
  var ACS = new Set(), mine = new Set(), OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  window.requestAnimationFrame = function (cb) { if (!held) return raf0(cb); var id = -(++seq); holdQ.push({ id: id, cb: cb }); return id; };
  window.cancelAnimationFrame = function (id) { if (id < 0) { holdQ = holdQ.filter(function (x) { return x.id !== id; }); return; } caf0(id); };
  var BAC = window.BaseAudioContext || window.AudioContext || window.webkitAudioContext;
  if (BAC && BAC.prototype) ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createMediaStreamSource', 'createAnalyser', 'createDynamicsCompressor'].forEach(function (fn) {
    var o = BAC.prototype[fn]; if (typeof o !== 'function') return;
    BAC.prototype[fn] = function () { if (!ACS.has(this) && !(OAC && this instanceof OAC)) know(this); return o.apply(this, arguments); };
  });
  function hold() {
    if (held) return; held = true;
    ACS.forEach(function (c) { if (c.state === 'running') { mine.add(c); try { c.suspend().catch(function () {}); } catch (e) {} } });
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  }
  function release() {
    if (!held || sheetOpen || document.hidden) return; held = false;
    mine.forEach(function (c) { try { c.resume().catch(function () {}); } catch (e) {} }); mine.clear();
    var q = holdQ; holdQ = []; q.forEach(function (x) { raf0(x.cb); });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) hold(); else { release(); later(300); } });

  // A voice, the microphone or a call can stop this page's sound, and Safari does not always start it again by itself.
  // When the voice is over, when the sound was stopped, and on a touch: ask for it, but only if it is not playing. While it plays, nothing here does anything.
  var sy = window.speechSynthesis, ran = new WeakSet(), laterT = 0, voiceTill = 0;
  function know(c) {
    ACS.add(c); if (c.state === 'running') ran.add(c);
    try { c.addEventListener('statechange', function () { if (c.state === 'running') ran.add(c); else if (!held && ran.has(c)) later(400); }); } catch (e) {}
  }
  function voiceOn() { try { return !!sy && sy.speaking && performance.now() < voiceTill; } catch (e) { return false; } }
  function wake(any) { if (held || document.hidden) return true; var all = true; ACS.forEach(function (c) { if (c.state === 'running' || c.state === 'closed' || c.ubRest || !(any || ran.has(c))) return; all = false; try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }); return all; }
  function later(ms) { clearTimeout(laterT); laterT = setTimeout(function () { if (voiceOn()) return later(400); if (!wake()) laterT = setTimeout(wake, 900); }, ms); }
  ['touchend', 'click'].forEach(function (t) { window.addEventListener(t, function () { if (!voiceOn()) wake(true); }, { capture: true, passive: true }); });
  if (sy && sy.speak) try {
    var speak0 = sy.speak, over = function () { later(250); };
    sy.speak = function (u) { try { voiceTill = Math.max(voiceTill, performance.now()) + 1500 + String(u.text || '').length * 260; u.addEventListener('end', over); u.addEventListener('error', over); } catch (e) {} return speak0.call(sy, u); };
  } catch (e) {}

  // Background music. Each tune is worked out once into a short piece of sound and then simply repeats, instead of the game building every note while it draws:
  // less work in every frame, and a slow moment in the game cannot leave a hole in the music.
  // play(context, output, name, seconds, parts, write, from): write(offline, bus, part) puts the notes of one of the equal parts in, starting at 0; it repeats from "from" seconds.
  // In parts, because that is many times quicker. The tune before goes on until the new one is there.
  var TUNES = new Map(), now = null, want = null;
  function tune(ac, key, secs, parts, write, from) {
    if (TUNES.has(key)) { var t = TUNES.get(key); TUNES.delete(key); TUNES.set(key, t); return t; }
    var sr = ac.sampleRate, n = Math.round(secs * sr), f = Math.round((from || 0) * sr), tail = Math.round(1.2 * sr), r = ac.createBuffer(1, n, sr), x = r.getChannelData(0), all = [];
    r.ubFrom = f / sr;
    function part(i) { return new Promise(function (ok, no) {
      var o = new OAC(1, Math.ceil(n / parts) + tail, sr), g = o.createGain(), y = 0; g.connect(o.destination); write(o, g, i);
      function done(b) { if (y) return; y = 1; if (!b) return no(); var a = b.getChannelData(0), at = Math.round(n * i / parts); for (var k = 0; k < a.length; k++) { var q = at + k; if (q >= n) q = f + q - n; x[q] += a[k]; } ok(); } // what rings on after the end belongs over the next start
      o.oncomplete = function (e) { done(e.renderedBuffer); }; var p = o.startRendering(); if (p && p.then) p.then(done, no);
    }); }
    for (var i = 0; i < parts; i++) all.push(new Promise(function (ok, no) { var i = all.length; setTimeout(function () { try { part(i).then(ok, no); } catch (e) { no(e); } }, i * 18); })); // one part per frame, so that the game does not stop for it
    var p = Promise.race([Promise.all(all).then(function () { return r; }, function () { TUNES.delete(key); return null; }), new Promise(function (ok) { setTimeout(function () { ok(null); }, 5000); })]); // not there in 5 s: the game plays note by note as before
    TUNES.set(key, p); if (TUNES.size > 6) TUNES.delete(TUNES.keys().next().value); return p;
  }
  function fade(m) { if (!m) return; try { var t = m.ac.currentTime; m.g.gain.setValueAtTime(1, t); m.g.gain.linearRampToValueAtTime(0, t + .1); m.src.stop(t + .15); } catch (e) {} }
  window.UBMUS = {
    play: function (ac, out, key, secs, parts, write, from) {
      var me = want = {};
      return tune(ac, key, secs, parts, write, from).then(function (b) {
        if (want !== me) return true; fade(now); now = null; if (!b) return false;
        var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; if (b.ubFrom) { s.loopStart = b.ubFrom; s.loopEnd = b.duration; } s.connect(g); g.connect(out); s.start(); now = { ac: ac, src: s, g: g }; return true;
      });
    },
    get: function (ac, key, secs, parts, write, from) { tune(ac, key, secs, parts, write, from); },
    stop: function () { want = null; fade(now); now = null; },
    // iPad: after the microphone, Safari stays in "call" mode for as long as the page keeps playing, and in that mode every voice stops the music.
    // So once the microphone is off, be still for a moment (0.4 s) and go on.
    rest: function (c) {
      if (!c || c.state !== 'running' || c.ubRest) return; c.ubRest = true;
      setTimeout(function () { try { c.suspend().catch(function () {}); } catch (e) {} }, 60);
      setTimeout(function () { c.ubRest = false; if (held) mine.add(c); else wake(true); }, 480);
    }
  };
  if (!OAC) window.UBMUS = null;

  var css = '' +
    '#ub-home{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:2147483000;width:26px;height:64px;' +
    'border:0;border-radius:0 14px 14px 0;background:rgba(29,43,83,.55);color:#fff;font:700 16px/1 system-ui,sans-serif;' +
    'padding:0 0 0 calc(env(safe-area-inset-left,0px));box-sizing:content-box;touch-action:manipulation;cursor:pointer;' +
    '-webkit-tap-highlight-color:transparent;opacity:.75}' +
    '#ub-sheet{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;' +
    'background:rgba(10,16,35,.55);font-family:Jua,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif}' +
    '#ub-sheet.on{display:flex}' +
    '#ub-box{background:#fff;color:#22304a;border-radius:24px;padding:22px 22px 18px;width:min(320px,86vw);text-align:center;' +
    'box-shadow:0 12px 40px rgba(0,0,0,.3)}' +
    '#ub-box p{margin:0 0 4px;font-size:21px}#ub-box small{display:block;color:#66718c;font-size:14px;margin-bottom:16px}' +
    '#ub-box button{display:block;width:100%;border:0;border-radius:16px;font:inherit;font-size:19px;padding:13px;margin-top:8px;cursor:pointer;touch-action:manipulation}' +
    '#ub-go{background:#ffb703;color:#1d2b53}#ub-stay{background:#eef1f7;color:#22304a}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function mount() {
    var tab = document.createElement('button');
    tab.id = 'ub-home'; tab.type = 'button'; tab.setAttribute('aria-label', '게임 고르기로'); tab.textContent = '◀';
    var sheet = document.createElement('div'); sheet.id = 'ub-sheet';
    sheet.innerHTML = '<div id="ub-box" role="dialog" aria-label="게임 고르기"><p>게임 고르기로 갈까요?</p>' +
      '<small>지금까지 모은 건 그대로 남아요</small>' +
      '<button type="button" id="ub-go">네, 갈래요</button><button type="button" id="ub-stay">계속 할래요</button></div>';
    document.body.appendChild(tab); document.body.appendChild(sheet);

    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'keydown'].forEach(function (t) {
      tab.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
      sheet.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
    var last = 0;
    function on(el, fn) {
      function run(e) { var n = Date.now(); if (n - last < 350) return; last = n; fn(e); }
      el.addEventListener('pointerup', run); el.addEventListener('click', run);
    }
    on(tab, function () { sheet.classList.add('on'); sheetOpen = true; hold(); });
    on(document.getElementById('ub-stay'), function () { sheet.classList.remove('on'); sheetOpen = false; release(); });
    on(sheet, function (e) { if (e.target === sheet) { sheet.classList.remove('on'); sheetOpen = false; release(); } });
    on(document.getElementById('ub-go'), function () {
      try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (err) {}
      location.href = root;
    });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
