(function () {
  var me = document.currentScript && document.currentScript.src;
  var root = me ? new URL('.', me).href : new URL('../../', location.href).href;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(root + 'sw.js', { scope: root, updateViaCache: 'none' }).then(function (reg) { reg.update().catch(function () {}); }).catch(function () {});
    });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});


  // Pause the game while the "go back" box is open or the app is in the background:
  // hold animation frames and suspend this page's sound.
  var held = false, holdQ = [], seq = 0, sheetOpen = false;
  var raf0 = window.requestAnimationFrame.bind(window), caf0 = window.cancelAnimationFrame.bind(window);
  var ACS = new Set(), mine = new Set();
  window.requestAnimationFrame = function (cb) { if (!held) return raf0(cb); var id = -(++seq); holdQ.push({ id: id, cb: cb }); return id; };
  window.cancelAnimationFrame = function (id) { if (id < 0) { holdQ = holdQ.filter(function (x) { return x.id !== id; }); return; } caf0(id); };
  var BAC = window.BaseAudioContext || window.AudioContext || window.webkitAudioContext;
  if (BAC && BAC.prototype) ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createMediaStreamSource', 'createAnalyser', 'createDynamicsCompressor'].forEach(function (fn) {
    var o = BAC.prototype[fn]; if (typeof o !== 'function') return;
    BAC.prototype[fn] = function () { track(this); return o.apply(this, arguments); };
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
  document.addEventListener('visibilitychange', function () { if (document.hidden) hold(); else { release(); soon(); } });

  // Keep the sound going. A phone or tablet can stop this page's sound when a voice, the microphone or a call starts,
  // and does not always give it back. Ask for it again once the voice is over (never over it), every second after that, and on any touch.
  var INFO = new Map(), sy = window.speechSynthesis, voiceTill = 0, soonT = [], madeAt = -3e4, touchAt = -1e9;

  // iPad and iPhone: once the microphone has been used, Safari keeps the page in "call" mode for as long as its music plays, and in that mode
  // every voice stops the music. "ambient" asks for sound that plays together with a voice. The microphone cannot start in it,
  // so the page is back on "auto" while it listens, and a voice asked for right after that waits (0.4 s) until the change is through.
  var SES = navigator.audioSession, PAD = /iP(ad|hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var mixes = false, mics = new Set(), micT = 0, micAt = -1e9, waitV = [], waitT = 0, sayNow = null;
  function kind(t) { try { if (SES.type !== t) SES.type = t; return SES.type === t; } catch (e) { return false; } }
  var MIX = !!(PAD && SES) && kind('ambient'); mixes = MIX;
  function micOn(k) { mics.add(k); clearTimeout(micT); mixes = false; kind('auto'); }
  function micOff(k) { if (!mics.delete(k) || mics.size) return; micAt = performance.now(); clearTimeout(micT); micT = setTimeout(function () { mixes = MIX && kind('ambient'); soon(); setTimeout(sayWaiting, 100); }, 300); }
  function micFirst() { MIX = mixes = false; kind('auto'); } // speaking comes before the music: if the microphone will not start next to this, do without it
  function sayWaiting() { clearTimeout(waitT); var q = waitV; waitV = []; q.forEach(function (u) { try { sayNow(u); } catch (e) {} }); }
  if (MIX) {
    var MD = navigator.mediaDevices, gum0 = MD && MD.getUserMedia, SR = window.SpeechRecognition || window.webkitSpeechRecognition, RP = SR && SR.prototype;
    if (gum0) MD.getUserMedia = function (w) {
      var k = {}; if (!MIX) return gum0.call(MD, w); micOn(k);
      return gum0.call(MD, w).catch(function (e) { if (!e || e.name !== 'InvalidStateError') throw e; micFirst(); return new Promise(function (ok) { setTimeout(ok, 300); }).then(function () { return gum0.call(MD, w); }); }).then(function (s) {
        var left = s.getTracks().length; if (!left) micOff(k);
        s.getTracks().forEach(function (t) { var stop0 = t.stop, gone = false, off = function () { if (gone) return; gone = true; if (!--left) micOff(k); }; t.stop = function () { stop0.call(t); off(); }; if (t.addEventListener) t.addEventListener('ended', off); });
        return s;
      }, function (e) { micOff(k); throw e; });
    };
    if (RP && RP.start) {
      var start0 = RP.start;
      RP.start = function () { var r = this; if (!MIX) return start0.call(r); micOn(r); if (!r.ubEnd) { r.ubEnd = 1; r.addEventListener('end', function () { micOff(r); }); r.addEventListener('error', function (e) { if (e.error === 'audio-capture') micFirst(); }); } try { return start0.call(r); } catch (e) { micOff(r); throw e; } };
      ['abort', 'stop'].forEach(function (n) { var f = RP[n]; RP[n] = function () { var r = this; setTimeout(function () { micOff(r); }, 1200); return f.call(r); }; });
    }
  }
  function track(c) {
    ACS.add(c); if (INFO.has(c)) return;
    var i = { ran: c.state === 'running', at: -1, still: 0, down: 0, touch: 0, cut: false }; INFO.set(c, i);
    try { c.addEventListener('statechange', function () { if (c.state === 'running') i.ran = true; else if (i.ran) { if (MIX && c.state === 'interrupted' && !mics.size && performance.now() - micAt > 1500) i.cut = true; soon(); } }); } catch (e) {}
  }
  function voiceOn() { if (mixes) return false; try { return !!sy && sy.speaking && performance.now() < voiceTill; } catch (e) { return false; } }
  function awake(f) { if (held || document.hidden) return; INFO.forEach(function (i, c) { if (c.state !== 'closed') f(c, i); }); }
  function ask(c) { try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function wake() { if (!voiceOn()) awake(function (c, i) { if (i.ran && c.state !== 'running') ask(c); }); }
  function soon() { soonT.forEach(clearTimeout); soonT = (MIX ? [0, 60, 200, 400, 700, 1100, 1600] : [30, 200, 600]).map(function (ms) { return setTimeout(wake, ms); }); }
  setInterval(function () {
    awake(function (c, i) {
      if (!i.ran) return;
      if (c.state !== 'running') { i.still = 0; if (!voiceOn()) { i.down++; ask(c); } return; }
      i.still = c.currentTime === i.at ? i.still + 1 : 0; i.at = c.currentTime;
      if (!i.still) { i.down = i.touch = 0; return; }
      if (i.still > 1) { i.down++; try { c.suspend().then(function () { if (!held && !document.hidden) ask(c); }, function () {}); } catch (e) {} } // says it runs, but its clock stands still
    });
  }, 1000);
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (t) {
    window.addEventListener(t, function () { var v = voiceOn(); touchAt = performance.now(); awake(function (c, i) { if (i.down && t !== 'click') i.touch++; if (c.state !== 'running' && !(v && i.ran)) ask(c); }); }, { capture: true, passive: true });
  });
  window.addEventListener('pageshow', soon); window.addEventListener('focus', soon);
  if (sy && sy.speak) try {
    var speak0 = sy.speak, cancel0 = sy.cancel;
    sayNow = function (u) { return speak0.call(sy, u); };
    sy.speak = function (u) {
      try { voiceTill = Math.max(voiceTill, performance.now()) + 1500 + String(u.text || '').length * 260; u.addEventListener('end', soon); u.addEventListener('error', soon); } catch (e) {}
      if (MIX && !mixes) { waitV.push(u); clearTimeout(waitT); waitT = setTimeout(sayWaiting, 1700); return; }
      return sayNow(u);
    };
    sy.cancel = function () { waitV = []; voiceTill = 0; soon(); return cancel0.call(sy); };
  } catch (e) {}
  // For the games: true once, when a sound context cannot be woken any more, so that the game makes a new one inside the touch.
  // On iPad also after the system stopped it and gave it back, because it can then run without being heard (at most every 30 s).
  window.UBSND = { dead: function (c) {
    var i = c && INFO.get(c), n = performance.now(); if (!i) return false;
    if (!(i.down >= 4 && i.touch >= 2) && !(i.cut && c.state === 'running' && !mics.size && !(sy && sy.speaking) && n - touchAt < 400 && n - madeAt > 30000)) return false;
    INFO.delete(c); ACS.delete(c); mine.delete(c); madeAt = n; if (mixes) kind('auto'); try { c.close().catch(function () {}); } catch (e) {} if (mixes) kind('ambient'); return true;
  } };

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
