// Preview only: every game page here keeps its records in its own copy, so the real records never change.
(function () {
  var P = 'pv1231:', OK = /^(ubot|volty|blaze|ss_|ss2_|ytown|yrescue)/;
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
