// Preview only: every game page here keeps its records in its own copy, so the real records never change.
(function () {
  var P = 'pvsnd:', OK = /^(ubot|volty|blaze|ss_|ss2_|ytown|yrescue)/;
  var S = Storage.prototype, L = window.localStorage, g = S.getItem, s = S.setItem, r = S.removeItem, key = S.key, len = Object.getOwnPropertyDescriptor(S, 'length').get;
  function mine(k) { return P + k; }
  function keys(f) { var o = []; for (var i = 0, n = len.call(L); i < n; i++) { var k = key.call(L, i); if (k !== null && f(k)) o.push(k); } return o; }
  function copy(force) {
    if (!force && g.call(L, P + '#copied')) return;
    keys(function (k) { return k.indexOf(P) === 0; }).forEach(function (k) { r.call(L, k); });
    keys(function (k) { return OK.test(k); }).forEach(function (k) { s.call(L, mine(k), g.call(L, k)); });
    s.call(L, P + '#copied', String(Date.now()));
  }
  try { copy(false); } catch (e) {}
  S.getItem = function (k) { return this === L ? g.call(L, mine(k)) : g.call(this, k); };
  S.setItem = function (k, v) { return this === L ? s.call(L, mine(k), v) : s.call(this, k, v); };
  S.removeItem = function (k) { return this === L ? r.call(L, mine(k)) : r.call(this, k); };
  function own() { return keys(function (k) { return k.indexOf(P) === 0; }).map(function (k) { return k.slice(P.length); }); }
  S.key = function (i) { if (this !== L) return key.call(this, i); var o = own(); return i < o.length ? o[i] : null; };
  Object.defineProperty(S, 'length', { configurable: true, enumerable: true, get: function () { return this === L ? own().length : len.call(this); } });
  window.PV = { copy: function () { copy(true); }, get: function (k) { return g.call(L, mine(k)); }, set: function (k, v) { s.call(L, mine(k), v); } };
})();

// Preview only: notes how often the device stopped the sound of a game, and next to what, so that the guide page can show it.
(function () {
  var A = window.AudioContext || window.webkitAudioContext, B = window.BaseAudioContext || A;
  var game = (/games\/([^/]+)\//.exec(location.pathname) || [])[1]; if (!A || !game) return;
  var R = { g: game, at: Date.now(), t: 0, say: 0, mic: 0, cut: [], slow: 0, type: '', st: '' }, C = new Set(), last = 0, sayAt = -1e9, micAt = -1e9, first = 0;
  var save0 = window.PV && window.PV.set;
  ['createGain', 'createOscillator'].forEach(function (n) { var f = B.prototype[n]; if (f) B.prototype[n] = function () { if (!C.has(this)) { C.add(this); this.pvAt = -1; this.pvOff = 0; } return f.apply(this, arguments); }; });
  var S = window.speechSynthesis; if (S && S.speak) try { var f0 = S.speak; S.speak = function (u) { if (u.volume !== 0) { R.say++; sayAt = performance.now(); u.addEventListener('end', function () { sayAt = Math.max(sayAt, performance.now() - 1500); }); } return f0.call(S, u); }; } catch (e) {}
  var M = navigator.mediaDevices; if (M && M.getUserMedia) { var g0 = M.getUserMedia; M.getUserMedia = function (w) { R.mic++; micAt = performance.now(); return g0.call(M, w); }; }
  var W = window.SpeechRecognition || window.webkitSpeechRecognition; if (W && W.prototype && W.prototype.start) { var s0 = W.prototype.start; W.prototype.start = function () { R.mic++; micAt = performance.now(); return s0.call(this); }; }
  setInterval(function () {
    var n = performance.now(), d = last ? n - last : 0; last = n; if (document.hidden || document.getElementById('ub-sheet') && document.getElementById('ub-sheet').classList.contains('on')) { C.forEach(function (c) { c.pvOff = -1; }); return; }
    if (d > 400) R.slow = Math.max(R.slow, Math.round(d));
    C.forEach(function (c) {
      if (c.state === 'closed') { C.delete(c); return; } var k = c.currentTime, go = k !== c.pvAt; c.pvAt = k; if (go) { if (!first) first = n; c.pvRan = 1; }
      if (!c.pvRan) return; R.st = c.state;
      if (go) { if (c.pvOff > 250) { R.cut.push([Math.round(c.pvOff), c.pvWhy, c.pvSt]); if (R.cut.length > 40) R.cut.shift(); } c.pvOff = 0; }
      else if (c.pvOff >= 0) { if (!c.pvOff) { c.pvWhy = n - sayAt < 4000 && sayAt > micAt ? '발음' : n - micAt < 9000 ? '마이크' : '그 밖'; c.pvSt = c.state; } c.pvOff += d; }
      else c.pvOff = -1;
    });
  }, 50);
  setInterval(function () { if (!first) return; R.t = Math.round((performance.now() - first) / 1000); try { R.type = navigator.audioSession ? navigator.audioSession.type : '-'; } catch (e) {} var on = []; C.forEach(function (c) { if (c.pvOff > 250) on.push([Math.round(c.pvOff), c.pvWhy, c.pvSt]); }); var o = Object.assign({}, R, { cut: R.cut.concat(on) }); try { save0 && save0('#sound', JSON.stringify(o)); } catch (e) {} }, 1000);
})();
