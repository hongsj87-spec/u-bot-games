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
  var ACS = new Set(), mine = new Set();
  window.requestAnimationFrame = function (cb) { if (!held) return raf0(cb); var id = -(++seq); holdQ.push({ id: id, cb: cb }); return id; };
  window.cancelAnimationFrame = function (id) { if (id < 0) { holdQ = holdQ.filter(function (x) { return x.id !== id; }); return; } caf0(id); };
  var BAC = window.BaseAudioContext || window.AudioContext || window.webkitAudioContext;
  if (BAC && BAC.prototype) ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createMediaStreamSource', 'createAnalyser', 'createDynamicsCompressor'].forEach(function (fn) {
    var o = BAC.prototype[fn]; if (typeof o !== 'function') return;
    BAC.prototype[fn] = function () { ACS.add(this); return o.apply(this, arguments); };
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
  document.addEventListener('visibilitychange', function () { if (document.hidden) hold(); else release(); });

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
