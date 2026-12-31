(function () {
  var LK = 'ubot-log-v1', RK = 'ubot-review-v1', MAXLOG = 800;
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function txt(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 120); }
  function ansOf(q) {
    if (q.ans != null) return String(q.ans);
    if (q.options) { for (var i = 0; i < q.options.length; i++) if (q.options[i].correct) return String(q.options[i].label); }
    if (q.choices && q.ansIdx != null) return String(q.choices[q.ansIdx]);
    return '';
  }
  function desc(q) {
    var t = txt(q.text || q.q || q.p || q.prompt || '');
    var g = txt(q.glyph || q.big || (q.pic && q.pic.e) || '');
    if (!g && q.vis) g = txt(String(q.vis).replace(/<[^>]*>/g, ' ')).slice(0, 40);
    return { q: t, g: g, a: txt(ansOf(q)), c: txt(q.tag || q.chip || q.cat || q.subj || '') };
  }
  function keyOf(q) { var d = desc(q); return d.q + '|' + d.g + '|' + d.a; }
  function clean(q) {
    var o = {};
    for (var k in q) { if (!Object.prototype.hasOwnProperty.call(q, k)) continue; if (k.charAt(0) === '_' || k === 'state' || k === 't' || k === 'pick' || k === 'done' || k === 'wrongs' || k === 'doneT') continue;
      var v = q[k]; if (typeof v === 'function') return null;
      if (v && typeof v === 'object') { try { v = JSON.parse(JSON.stringify(v)); } catch (e) { return null; } }
      o[k] = v; }
    return o;
  }
  function count(game) { var c = get('ubot-cnt-v1', {}); return c[game] || 0; }
  function log(game, q, ok, kind) {
    var d = desc(q), L = get(LK, []);
    L.push({ g: game, t: Date.now(), q: d.q, i: d.g, a: d.a, c: d.c, ok: ok ? 1 : 0, r: q.__rv ? 1 : 0, k: kind || '' });
    if (L.length > MAXLOG) L = L.slice(-MAXLOG);
    set(LK, L);
    var c = get('ubot-cnt-v1', {}); c[game] = (c[game] || 0) + 1; set('ubot-cnt-v1', c);
  }
  // first try wrong: remember it and ask again a few questions later
  function miss(game, q, data) {
    var R = get(RK, {}), list = R[game] || [], key = keyOf(q);
    var body = data !== undefined ? data : clean(q);
    if (body == null) return;
    for (var i = 0; i < list.length; i++) if (list[i].key === key) { list[i].due = count(game) + 3; list[i].n = (list[i].n || 0) + 1; R[game] = list; set(RK, R); return; }
    list.push({ key: key, due: count(game) + 3, n: 1, d: desc(q), q: body });
    if (list.length > 40) list = list.slice(-40);
    R[game] = list; set(RK, R);
  }
  function solved(game, q) {
    var R = get(RK, {}), list = R[game] || [], key = q.__rvkey || keyOf(q);
    R[game] = list.filter(function (x) { return x.key !== key; }); set(RK, R);
  }
  // a question the child missed earlier, if one is due now
  function review(game, filter) {
    var R = get(RK, {}), list = R[game] || [], now = count(game);
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (it.due <= now && (!filter || filter(it.q))) {
        it.due = now + 6; R[game] = list; set(RK, R);
        var q = JSON.parse(JSON.stringify(it.q)); try { Object.defineProperty(q, '__rv', { value: true, enumerable: false }); Object.defineProperty(q, '__rvkey', { value: it.key, enumerable: false }); } catch (e) {}
        return q;
      }
    }
    return null;
  }
  // one call per question: first = answered right on the first try
  function answered(game, q, first, data) {
    log(game, q, first);
    if (first) { if (q.__rv) solved(game, q); }
    else miss(game, q, data);
  }
  // a stage or mission cleared, for today's missions on the first screen
  function event(game, kind) {
    var V = get('ubot-ev-v1', []); if (!Array.isArray(V)) V = [];
    V.push({ g: game, k: kind, t: Date.now() }); if (V.length > 60) V = V.slice(-60); set('ubot-ev-v1', V);
  }
  window.UBOT = { event: event, log: log, miss: miss, solved: solved, review: review, answered: answered, desc: desc, keyOf: keyOf, _get: get, LK: LK, RK: RK };
})();
