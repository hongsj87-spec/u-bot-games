// 오늘의 임무 + 로봇 격납고 (first screen). Reads what the games already record; keeps its own save 'ubot-hub-v1'.
(function () {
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

  var KEY = 'ubot-hub-v1', OL = '#1b2347', NEED = 6, GOLD = 9, PER = 10, DAYMAX = 3, uid = 0;
  var PARTS = ['legs', 'body', 'armL', 'armR', 'pack', 'head'];
  var PNAME = { legs: '다리', body: '몸통', armL: '왼팔', armR: '오른팔', pack: '등 장비', head: '머리' };
  // ---------- robots (own designs, drawn from six parts) ----------
  var BOTS = [
    { id: 'spark', name: '번쩍이', job: '번개 로봇', c: ['#fff0a0', '#ffc72c', '#d98200'], t: ['#7fc4ff', '#2f6fe0'], e: '#7ff6ff', h: 'bolt', b: 'core', a: ['fist', 'zap'], l: 'boots', p: 'jet' },
    { id: 'fire', name: '물뿜이', job: '소방 로봇', c: ['#ff9a86', '#f0483c', '#a81e22'], t: ['#fff3c0', '#ffc72c'], e: '#7ff6ff', h: 'siren', b: 'box', a: ['fist', 'hose'], l: 'track', p: 'ladder' },
    { id: 'sea', name: '뽀글이', job: '잠수 로봇', c: ['#a8f2ee', '#2fbfc4', '#0f7a8c'], t: ['#ffd9a0', '#ff9a3c'], e: '#fff27a', h: 'dome', b: 'round', a: ['claw', 'claw'], l: 'fins', p: 'prop' },
    { id: 'train', name: '칙칙이', job: '기차 로봇', c: ['#a6e0a0', '#3fa65a', '#1f6a3c'], t: ['#ffb0a0', '#e04a3a'], e: '#ffe066', h: 'chimney', b: 'boiler', a: ['fist', 'fist'], l: 'wheels', p: 'coal' },
    { id: 'dino', name: '쿵쿵이', job: '공룡 로봇', c: ['#c4ee86', '#6cb83a', '#3a7a22'], t: ['#ffd9a0', '#ff9a3c'], e: '#ff5a5a', h: 'dino', b: 'belly', a: ['claw', 'claw'], l: 'paws', p: 'tail' },
    { id: 'ice', name: '꽁꽁이', job: '얼음 로봇', c: ['#ffffff', '#bfe6ff', '#6fb0e6'], t: ['#c4b8ff', '#7b6be0'], e: '#2f8fff', h: 'muff', b: 'round', a: ['fist', 'snow'], l: 'skates', p: 'crystal' },
    { id: 'drill', name: '드르륵', job: '땅파기 로봇', c: ['#ffd08a', '#f59a2c', '#a85a10'], t: ['#d8dfee', '#7c88a8'], e: '#7dff7a', h: 'helmet', b: 'box', a: ['drill', 'drill'], l: 'track', p: 'gear' },
    { id: 'bird', name: '훨훨이', job: '하늘 로봇', c: ['#d2c0ff', '#8a68e8', '#4e35a8'], t: ['#fff0a0', '#ffc72c'], e: '#7ff6ff', h: 'beak', b: 'core', a: ['wing', 'wing'], l: 'paws', p: 'wings' },
    { id: 'star', name: '별똥이', job: '우주 로봇', c: ['#9fb4ff', '#3f57c8', '#222f7e'], t: ['#ffc4ea', '#ff6ab8'], e: '#fff27a', h: 'star', b: 'core', a: ['zap', 'fist'], l: 'hover', p: 'jet' },
    { id: 'cat', name: '냥냥이', job: '고양이 로봇', c: ['#ffd0e6', '#ff86b8', '#c84488'], t: ['#c0f4ff', '#4cc4ea'], e: '#8dff7a', h: 'cat', b: 'belly', a: ['paw', 'paw'], l: 'boots', p: 'cattail' },
    { id: 'horn', name: '뿔뿔이', job: '장수풍뎅이 로봇', c: ['#d8a878', '#8a5430', '#4e2a16'], t: ['#fff0a0', '#ffc72c'], e: '#ff7a4a', h: 'horn', b: 'boiler', a: ['claw', 'fist'], l: 'paws', p: 'shell' },
    { id: 'king', name: '무지개 대장', job: '대장 로봇', c: ['#ffffff', '#e4e9fa', '#98a6d0'], t: ['#fff0a0', '#ffb703'], e: '#ff5ab0', h: 'crown', b: 'rainbow', a: ['shield', 'zap'], l: 'boots', p: 'cape' }
  ];
  function pal(bot, off, gold) {
    var k = 'h' + (++uid), g = function (n, a) { return '<linearGradient id="' + k + n + '" x1="0" y1="0" x2="0" y2="1">' + a.map(function (c, i) { return '<stop offset="' + i / (a.length - 1) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient>'; };
    if (off) return { defs: '', m: '#2a3670', d: '#2a3670', t: '#2a3670', w: '#2a3670', j: '#2a3670', e: '#2a3670', x: '#2a3670', y: '#2a3670', o: '#6274b8', off: 1 };
    var t = gold ? ['#fff6c0', '#ffb703', '#c07a00'] : bot.t;
    return { defs: g('m', bot.c) + g('d', [bot.c[1], bot.c[2]]) + g('t', t) + g('w', ['#ffffff', '#b8c4de']) + g('j', ['#6a769c', '#39436a']), m: 'url(#' + k + 'm)', d: 'url(#' + k + 'd)', t: 'url(#' + k + 't)', w: 'url(#' + k + 'w)', j: 'url(#' + k + 'j)', e: bot.e, x: '#16204a', y: '#ff5a5a', o: OL };
  }
  function P(d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x || '') + '/>'; }
  function C(x, y, r, f, q) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (q || '') + '/>'; }
  function E(x, y, a, b, f, q) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '"' + (q || '') + '/>'; }
  function R(x, y, w, h, r, f, q) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (q || '') + '/>'; }
  var NS = ' stroke="none"';
  function shine(d, p) { return p.off ? '' : '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4"/>'; }
  function face(p, y, mouth) { // visor with two bright eyes
    return R(70, y, 60, 27, 13, p.x) + (p.off ? '' : E(86, y + 13.5, 6, 7.5, p.e, NS) + E(114, y + 13.5, 6, 7.5, p.e, NS) + C(88, y + 10.5, 2.2, '#fff', NS) + C(116, y + 10.5, 2.2, '#fff', NS)) + (mouth === 0 || p.off ? '' : '<path d="M92 ' + (y + 34) + ' Q100 ' + (y + 40) + ' 108 ' + (y + 34) + '" fill="none" stroke-width="3"/>');
  }
  var HEAD = {
    base: function (p) { return R(60, 38, 80, 58, 22, p.m) + shine('M70 56 Q72 46 84 45', p); },
    ears: function (p) { return R(51, 56, 13, 24, 6, p.t) + R(136, 56, 13, 24, 6, p.t); },
    bolt: function (p) { return P('M104 6 L84 30 L98 30 L92 46 L118 20 L103 20 Z', p.t) + HEAD.ears(p) + HEAD.base(p) + face(p, 53); },
    siren: function (p) { return R(80, 22, 40, 20, 9, p.y) + R(74, 36, 52, 8, 3, p.w) + HEAD.ears(p) + HEAD.base(p) + P('M60 60 Q60 38 82 38 H118 Q140 38 140 60 Z', p.t) + (p.off ? '' : P('M100 42 L104 50 L112 51 L106 56 L108 63 L100 59 L92 63 L94 56 L88 51 L96 50 Z', '#fff', ' stroke-width="1.6"')) + face(p, 62, 0); },
    dome: function (p) { return P('M100 8 V30', 'none') + C(100, 8, 7, p.t) + C(100, 62, 42, p.m) + C(100, 64, 31, p.w) + (p.off ? '' : C(100, 64, 26, p.x) + E(89, 63, 6, 8, p.e, NS) + E(111, 63, 6, 8, p.e, NS) + C(91, 60, 2.2, '#fff', NS) + C(113, 60, 2.2, '#fff', NS) + '<path d="M93 77 Q100 83 107 77" fill="none" stroke="' + p.e + '" stroke-width="3"/>') + C(56, 64, 7, p.t) + C(144, 64, 7, p.t); },
    chimney: function (p) { return P('M82 38 L86 10 H78 V2 H114 V10 H106 L110 38 Z', p.j) + HEAD.ears(p) + HEAD.base(p) + R(58, 38, 84, 12, 6, p.t) + face(p, 56); },
    dino: function (p) { return P('M70 40 L74 16 L88 34 L98 8 L110 34 L124 16 L130 42 Z', p.t) + HEAD.base(p) + face(p, 50, 0) + P('M66 84 Q100 74 134 84 Q132 102 100 102 Q68 102 66 84 Z', p.m) + (p.off ? '' : P('M74 86 L80 94 L86 85 L92 93 L100 84 L108 93 L114 85 L120 94 L126 86', '#fff', ' stroke-width="2"')); },
    muff: function (p) { return P('M58 60 Q58 24 100 24 Q142 24 142 60', 'none', ' stroke-width="9"') + (p.off ? '' : '<path d="M58 60 Q58 24 100 24 Q142 24 142 60" fill="none" stroke="#7b6be0" stroke-width="4"/>') + HEAD.base(p) + C(56, 68, 14, p.t) + C(144, 68, 14, p.t) + face(p, 55); },
    helmet: function (p) { return HEAD.ears(p) + HEAD.base(p) + P('M54 56 Q56 20 100 20 Q144 20 146 56 Z', p.t) + R(48, 50, 104, 10, 5, p.t) + C(100, 34, 9, p.off ? p.w : '#fff6b0') + face(p, 63, 0); },
    beak: function (p) { return P('M100 40 Q84 26 88 6 Q98 14 100 24 Q106 8 120 6 Q118 28 100 40 Z', p.t) + HEAD.base(p) + face(p, 50, 0) + P('M86 78 H114 L100 102 Z', p.t); },
    star: function (p) { return P('M100 34 V20', 'none') + P('M100 0 L105 11 L117 12 L108 20 L111 32 L100 26 L89 32 L92 20 L83 12 L95 11 Z', p.t) + HEAD.ears(p) + HEAD.base(p) + face(p, 53); },
    cat: function (p) { return P('M64 52 L62 16 L92 38 Z', p.m) + P('M136 52 L138 16 L108 38 Z', p.m) + (p.off ? '' : P('M70 42 L69 26 L82 37 Z', '#fff', NS) + P('M130 42 L131 26 L118 37 Z', '#fff', NS)) + HEAD.base(p) + face(p, 52, 0) + (p.off ? '' : P('M95 83 H105 L100 88 Z', '#fff', ' stroke-width="2"') + '<path d="M62 82 L44 78 M62 88 L45 91 M138 82 L156 78 M138 88 L155 91" fill="none" stroke-width="2.6"/>'); },
    horn: function (p) { return P('M92 40 L94 16 L78 2 L92 6 L100 0 L108 6 L122 2 L106 16 L108 40 Z', p.t) + P('M66 44 Q48 38 46 22 Q60 26 76 40 Z', p.d) + P('M134 44 Q152 38 154 22 Q140 26 124 40 Z', p.d) + HEAD.base(p) + face(p, 53); },
    crown: function (p) { return P('M68 40 L62 10 L82 24 L100 2 L118 24 L138 10 L132 40 Z', p.t) + (p.off ? '' : C(100, 26, 5, '#ff5ab0', ' stroke-width="2"') + C(78, 31, 3.6, '#4cc4ea', ' stroke-width="2"') + C(122, 31, 3.6, '#7ed957', ' stroke-width="2"')) + HEAD.ears(p) + HEAD.base(p) + face(p, 53); }
  };
  var BODY = {
    neck: function (p) { return R(88, 90, 24, 14, 4, p.j); },
    core: function (p) { return BODY.neck(p) + P('M62 102 H138 L130 152 Q100 166 70 152 Z', p.m) + P('M78 102 H122 L112 124 H88 Z', p.t) + C(100, 134, 13, p.w) + C(100, 134, 8, p.e) + shine('M70 112 L74 134', p); },
    box: function (p) { return BODY.neck(p) + R(62, 100, 76, 58, 12, p.m) + R(74, 110, 52, 26, 7, p.w) + (p.off ? '' : R(80, 116, 26, 5, 2.5, '#8fa0c8', NS) + R(80, 125, 18, 5, 2.5, '#8fa0c8', NS) + C(116, 123, 5.5, p.y, ' stroke-width="2"')) + R(66, 142, 68, 9, 3, p.t); },
    round: function (p) { return BODY.neck(p) + E(100, 130, 40, 31, p.m) + C(100, 130, 19, p.w) + C(100, 130, 12.5, p.x) + (p.off ? '' : C(96, 126, 4, '#fff', NS) + C(104, 133, 2.4, p.e, NS)) + shine('M68 122 Q72 110 82 106', p); },
    boiler: function (p) { return BODY.neck(p) + R(60, 100, 80, 56, 26, p.d) + C(100, 128, 24, p.m) + C(100, 128, 15, p.t) + C(100, 128, 6, p.w) + (p.off ? '' : [0, 60, 120, 180, 240, 300].map(function (a) { a = a * Math.PI / 180; return C(+(100 + 20 * Math.cos(a)).toFixed(1), +(128 + 20 * Math.sin(a)).toFixed(1), 2, OL, NS); }).join('')); },
    belly: function (p) { return BODY.neck(p) + P('M64 104 Q100 94 136 104 Q146 134 130 156 Q100 168 70 156 Q54 134 64 104 Z', p.m) + E(100, 136, 23, 22, p.w) + (p.off ? '' : '<path d="M82 130 H118 M80 138 H120 M84 146 H116" fill="none" stroke-width="2" stroke-opacity=".45"/>') + shine('M70 120 Q71 111 80 108', p); },
    rainbow: function (p) { var c = ['#ff5a5a', '#ff9a3c', '#ffd23f', '#6fce5a', '#4cb4f0', '#9a6bff']; return BODY.neck(p) + P('M60 102 H140 L131 153 Q100 167 69 153 Z', p.m) + (p.off ? '' : c.map(function (q, i) { var r = 25 - i * 3.6; return '<path d="M' + (100 - r) + ' 146 A' + r + ' ' + r + ' 0 0 1 ' + (100 + r) + ' 146" fill="none" stroke="' + q + '" stroke-width="3.6"/>'; }).join('')) + P('M84 102 H116 L108 114 H92 Z', p.t); }
  };
  // arms are drawn on the left (x 26..64) and mirrored for the right
  var ARM = {
    up: function (p) { return R(43, 122, 13, 22, 5, p.j) + C(52, 111, 14, p.m) + shine('M43 109 Q45 102 52 101', p); },
    fist: function (p) { return ARM.up(p) + R(35, 138, 27, 18, 7, p.t) + R(33, 153, 31, 22, 10, p.d) + (p.off ? '' : '<path d="M42 163 V171 M49 163 V171 M56 163 V171" fill="none" stroke-width="2.4"/>'); },
    claw: function (p) { return ARM.up(p) + R(37, 139, 24, 16, 6, p.t) + P('M40 153 Q24 160 32 182 Q36 172 46 168 Z', p.d) + P('M58 153 Q74 160 66 182 Q62 172 52 168 Z', p.d); },
    hose: function (p) { return ARM.up(p) + R(36, 138, 26, 20, 7, p.t) + R(40, 156, 18, 20, 3, p.j) + R(35, 172, 28, 9, 4, p.t) + (p.off ? '' : C(49, 190, 4, '#8fdcff', ' stroke-width="2"') + C(39, 194, 2.8, '#8fdcff', ' stroke-width="1.6"') + C(59, 195, 2.8, '#8fdcff', ' stroke-width="1.6"')); },
    zap: function (p) { return ARM.up(p) + R(34, 138, 30, 26, 9, p.t) + R(39, 160, 20, 15, 4, p.j) + C(49, 175, 6.5, p.e); },
    drill: function (p) { return ARM.up(p) + R(35, 138, 28, 17, 6, p.m) + P('M33 154 H65 L49 196 Z', p.t) + (p.off ? '' : '<path d="M36 162 L62 158 M40 172 L58 168 M44 182 L54 179" fill="none" stroke-width="2.4"/>'); },
    wing: function (p) { return P('M54 104 Q20 112 14 160 L28 152 L30 172 L42 156 L48 170 L60 128 Z', p.d) + C(52, 111, 13, p.m) + (p.off ? '' : '<path d="M46 124 L28 152 M52 128 L42 156" fill="none" stroke-width="2.2" stroke-opacity=".6"/>'); },
    paw: function (p) { return ARM.up(p) + R(37, 138, 24, 14, 6, p.t) + C(49, 163, 16, p.m) + (p.off ? '' : E(49, 167, 6, 5, '#fff', NS) + C(41, 158, 2.8, '#fff', NS) + C(49, 155, 2.8, '#fff', NS) + C(57, 158, 2.8, '#fff', NS)); },
    snow: function (p) { return ARM.up(p) + R(36, 138, 26, 17, 7, p.t) + C(49, 170, 16, p.w) + (p.off ? '' : '<path d="M49 159 V181 M39.500 164.500 L58.500 175.500 M58.500 164.500 L39.500 175.500" fill="none" stroke="#5aa6ea" stroke-width="3"/>'); },
    shield: function (p) { return ARM.up(p) + P('M22 132 Q44 128 62 120 Q74 156 46 186 Q22 172 22 132 Z', p.t) + P('M31 139 Q46 137 57 131 Q62 156 45 174 Q31 163 31 139 Z', p.w) + (p.off ? '' : P('M45 141 L48 149 L56 150 L50 155 L52 163 L45 158 L38 163 L40 155 L34 150 L42 149 Z', '#ff5ab0', ' stroke-width="1.8"')); }
  };
  var LEGS = {
    hip: function (p) { return R(74, 152, 52, 14, 6, p.j); },
    two: function (f) { return f + '<g transform="matrix(-1 0 0 1 200 0)">' + f + '</g>'; },
    boots: function (p) { return LEGS.two(R(76, 162, 15, 20, 5, p.j) + R(66, 178, 31, 28, 10, p.m) + R(63, 200, 36, 11, 5, p.t)) + LEGS.hip(p); },
    track: function (p) { return LEGS.two(R(74, 160, 16, 16, 5, p.j) + R(54, 174, 44, 36, 17, p.d)) + (p.off ? '' : [66, 78, 90, 110, 122, 134].map(function (x) { return C(x - (x < 100 ? 2 : -2), 192, 6, '#c8d2ea', ' stroke-width="2.4"'); }).join('')) + LEGS.hip(p); },
    wheels: function (p) { return LEGS.two(R(74, 160, 16, 18, 5, p.j) + C(78, 192, 19, p.t) + C(78, 192, 9, p.w) + C(78, 192, 3, p.x)) + R(74, 188, 52, 7, 3, p.j) + LEGS.hip(p); },
    fins: function (p) { return LEGS.two(R(76, 162, 15, 20, 5, p.j) + P('M72 180 H94 L98 210 Q74 216 48 208 Q54 192 72 180 Z', p.t)) + LEGS.hip(p); },
    paws: function (p) { return LEGS.two(R(76, 162, 16, 18, 5, p.j) + P('M64 192 Q66 176 82 176 Q98 178 98 194 V210 H60 Q58 200 64 192 Z', p.m) + (p.off ? '' : P('M62 210 L66 202 L71 210 M75 210 L79 202 L84 210 M87 210 L91 202 L96 210', '#fff', ' stroke-width="2"'))) + LEGS.hip(p); },
    skates: function (p) { return LEGS.two(R(76, 162, 15, 18, 5, p.j) + R(66, 176, 30, 24, 9, p.t) + P('M58 204 H100 Q98 212 88 212 H64 Q56 212 58 204 Z', p.w)) + LEGS.hip(p); },
    hover: function (p) { return LEGS.hip(p) + P('M68 164 H132 L122 188 H78 Z', p.m) + E(100, 189, 26, 8, p.t) + (p.off ? '' : P('M82 194 Q100 226 118 194 Q100 202 82 194 Z', '#8ff0ff', ' stroke-width="2"') + P('M91 197 Q100 214 109 197 Z', '#ffffff', NS)); }
  };
  var PACK = {
    mir: function (f) { return f + '<g transform="matrix(-1 0 0 1 200 0)">' + f + '</g>'; },
    jet: function (p) { return PACK.mir(R(32, 84, 22, 46, 10, p.d) + P('M32 88 Q43 62 54 88 Z', p.t) + (p.off ? '' : P('M36 131 Q43 158 50 131 Z', '#ff9a3c', ' stroke-width="2"') + P('M40 131 Q43 146 46 131 Z', '#fff3a0', NS))); },
    ladder: function (p) { return '<g transform="rotate(24 100 100)">' + R(30, 20, 7, 116, 3, p.w) + R(52, 20, 7, 116, 3, p.w) + [30, 48, 66, 84, 102, 120].map(function (y) { return R(34, y, 22, 6, 2, p.t); }).join('') + '</g>'; },
    prop: function (p) { return PACK.mir(R(34, 92, 24, 40, 12, p.d) + E(46, 88, 27, 7, p.t) + C(46, 88, 5, p.w)); },
    coal: function (p) { return R(48, 74, 104, 56, 10, p.j) + P('M52 76 Q58 54 74 66 Q84 46 100 62 Q116 46 126 66 Q142 54 148 76 Z', p.x) + (p.off ? '' : C(74, 68, 3, '#ff9a3c', NS) + C(120, 66, 3.6, '#ff9a3c', NS) + C(98, 60, 3, '#ffd23f', NS)); },
    tail: function (p) { return P('M122 150 Q176 160 186 118 Q198 160 168 184 Q142 196 118 170 Z', p.m) + P('M160 128 L172 112 L176 134 Z M178 116 L194 104 L190 126 Z', p.t) + P('M52 116 L30 100 L44 128 Z', p.t); },
    crystal: function (p) { return PACK.mir(P('M56 126 L20 74 L44 88 L50 52 L66 104 Z', p.off ? p.w : '#c8f0ff') + (p.off ? '' : '<path d="M44 88 L58 118" fill="none" stroke="#fff" stroke-width="3"/>')); },
    gear: function (p) { var s = ''; for (var i = 0; i < 10; i++) s += '<rect x="92" y="38" width="16" height="22" rx="3" fill="' + p.j + '" transform="rotate(' + i * 36 + ' 100 104)"/>'; return s + C(100, 104, 54, p.j) + C(100, 104, 42, p.t); },
    wings: function (p) { return PACK.mir(P('M64 112 Q30 96 6 40 Q34 52 44 68 Q36 44 40 26 Q62 54 72 100 Z', p.t) + (p.off ? '' : '<path d="M62 106 Q36 82 20 56 M66 98 Q54 70 47 46" fill="none" stroke-width="2.4" stroke-opacity=".55"/>')); },
    cattail: function (p) { return '<path d="M124 156 Q182 160 170 112 Q164 86 182 74" fill="none" stroke="' + p.o + '" stroke-width="19"/><path d="M124 156 Q182 160 170 112 Q164 86 182 74" fill="none" stroke="' + (p.off ? '#2a3670' : '#ff86b8') + '" stroke-width="12.500"/>' + C(182, 73, 10, p.t); },
    shell: function (p) { return PACK.mir(P('M96 90 Q40 80 22 136 Q30 172 64 166 Q90 150 96 90 Z', p.d) + (p.off ? '' : '<path d="M38 116 Q50 98 72 98" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4"/>')) + P('M58 112 Q30 122 14 168 Q42 172 62 150 Z', p.w, ' fill-opacity=".7"') + P('M142 112 Q170 122 186 168 Q158 172 138 150 Z', p.w, ' fill-opacity=".7"'); },
    cape: function (p) { return P('M66 98 Q36 150 22 200 Q42 192 58 204 Q78 190 100 206 Q122 190 142 204 Q158 192 178 200 Q164 150 134 98 Z', p.off ? p.m : '#ff4d8d') + (p.off ? '' : '<path d="M60 124 Q48 160 44 188 M140 124 Q152 160 156 188" fill="none" stroke-width="2.400" stroke-opacity=".45"/>'); }
  };
  function robot(id, n, o) { // n = how many parts are on
    o = o || {}; var b = BOTS.filter(function (x) { return x.id === id; })[0], on = pal(b, 0, n >= GOLD), off = pal(b, 1), w = {}, defs = on.defs;
    PARTS.forEach(function (k, i) { w[k] = i < n; });
    var q = function (k, f) { var p = w[k] ? on : off; return '<g class="hp-' + k + (o.fresh === k ? ' fresh' : '') + '" stroke="' + p.o + '" stroke-width="3.600"' + (p.off ? ' stroke-dasharray="5 5"' : '') + ' stroke-linejoin="round" stroke-linecap="round">' + f(p) + '</g>'; };
    return '<svg viewBox="0 -4 200 224" class="hbot" role="img" aria-label="' + b.name + '"><defs>' + defs + '</defs>' +
      q('pack', PACK[b.p]) + q('legs', LEGS[b.l]) + q('armL', ARM[b.a[0]]) + '<g transform="matrix(-1 0 0 1 200 0)">' + q('armR', ARM[b.a[1]]) + '</g>' + q('body', BODY[b.b]) + q('head', HEAD[b.h]) +
      (n >= GOLD ? '<g fill="#fff6c0" class="tw"><path d="M24 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z"/><path d="M176 30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/></g>' : '') + '</svg>';
  }
  // ---------- today's missions ----------
  var GAMES = {
    blaze: { f: 'blaze', n: '유니언 맨', u: 'games/blaze/', i: 'g-blaze.png', q: 8 }, blazep: { f: 'blaze', n: '유니언 맨 MK.2', u: 'games/blaze-polished/', i: 'g-blaze.png', q: 8 },
    adventure: { f: 'adv', n: '모험 1', u: 'games/adventure/', i: 'g-adventure.svg', s: 2 }, adventure2: { f: 'adv', n: '모험 2 리마스터', u: 'games/adventure2/', i: 'g-adventure.svg', s: 2 }, adventure3: { f: 'adv', n: '모험 3', u: 'games/adventure3/', i: 'g-adventure.svg', s: 2, q: 8 },
    town: { f: 'town', n: '타운', u: 'games/town/', i: 'g-town.svg', q: 6 }, rescue: { f: 'rescue', n: '구조대', u: 'games/rescue/', i: 'g-rescue.svg', q: 5 },
    skystrike2d: { f: 'sky', n: 'SKY STRIKE 2D', u: 'games/skystrike2d/', i: 'g-sky.svg', s: 1, q: 8 }, skystrike: { f: 'sky', n: 'SKY STRIKE 2 3D', u: 'games/skystrike/', i: 'g-sky.svg', q: 6 },
    volty: { f: 'volty', n: '볼티 런 1', u: 'games/volty/', i: 'g-volty.png', s: 2, q: 6 }, volty2: { f: 'volty', n: '볼티 런 2', u: 'games/volty2/', i: 'g-volty.png', s: 2, q: 6 }
  };
  function day(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function rng(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = h + 0x6D2B79F5 | 0; var t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function plan(d) { // three games of three kinds, the same all day
    var r = rng('ubot' + d), fam = {}, ks, out = []; for (var k in GAMES) (fam[GAMES[k].f] = fam[GAMES[k].f] || []).push(k);
    ks = Object.keys(fam); for (var i = ks.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = ks[i]; ks[i] = ks[j]; ks[j] = x; }
    for (i = 0; i < 3; i++) { var l = fam[ks[i]], g = l[Math.floor(r() * l.length)], G = GAMES[g], s = G.s && (!G.q || r() < .5); out.push({ g: g, k: s ? 's' : 'q', n: s ? G.s : G.q, c: 0, ok: 0 }); }
    return out;
  }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  var S;
  function load() {
    var r = read(KEY, null); S = { d: '', ms: [], all: 0, seen: Date.now(), en: 0, enD: 0, parts: {}, cur: 'spark', lead: '', box: 2, hi: 1 };
    if (r && typeof r === 'object' && r.parts) for (var k in S) if (r[k] !== undefined && typeof r[k] === typeof S[k]) S[k] = r[k];
    if (!BOTS.some(function (b) { return b.id === S.cur; })) S.cur = 'spark';
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function cnt(id) { return Math.max(0, S.parts[id] | 0); }
  function allDone() { return BOTS.every(function (b) { return cnt(b.id) >= NEED; }); }
  function next() { var c = cap(), a = BOTS.map(function (b) { return b.id; }), i = a.indexOf(S.cur); a = a.slice(i + 1).concat(a.slice(0, i)).filter(function (k) { return cnt(k) < c; }); return a.filter(function (k) { return cnt(k) % NEED; })[0] || a[0] || ''; }
  function cap() { return allDone() ? GOLD : NEED; }
  var news = [];
  function sync() {
    var now = Date.now(), today = day(now), L = read('ubot-log-v1', []), V = read('ubot-ev-v1', []), got = 0;
    if (!Array.isArray(L)) L = []; if (!Array.isArray(V)) V = [];
    if (S.d !== today || !Array.isArray(S.ms) || !S.ms.length) { S.d = today; S.ms = plan(today); S.all = 0; S.enD = 0; }
    if (S.seen > now) S.seen = now;
    L.forEach(function (x) { if (x.t > S.seen && x.ok) { if (S.enD < DAYMAX) { S.en++; if (S.en >= PER) { S.en = 0; S.enD++; S.box++; got++; } } } });
    if (got) news.push('에너지가 가득! 부품 +' + got);
    S.seen = now;
    S.ms.forEach(function (m) {
      var n = m.k === 's' ? V.filter(function (x) { return x.g === m.g && x.k === 'clear' && day(x.t) === today; }).length : L.filter(function (x) { return x.g === m.g && day(x.t) === today; }).length;
      m.c = Math.max(m.c, Math.min(m.n, n)); if (m.c >= m.n && !m.ok) { m.ok = 1; S.box++; news.push(GAMES[m.g].n + ' 임무 완료! 부품 +1'); }
    });
    if (!S.all && S.ms.length && S.ms.every(function (m) { return m.ok; })) { S.all = 1; S.box++; news.push('오늘의 임무를 다 했어요! 부품 +1'); }
    save();
  }
  // ---------- small sounds, only after a touch ----------
  var AC; function beep(f, t, d, v) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); var o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + (t || 0); o.type = 'triangle'; o.frequency.setValueAtTime(f, n); g.gain.setValueAtTime(v || .12, n); g.gain.exponentialRampToValueAtTime(.001, n + (d || .18)); o.connect(g); g.connect(AC.destination); o.start(n); o.stop(n + (d || .18) + .02); } catch (e) {} }
  // ---------- drawing ----------
  var ICON = 'icons/', $ = function (i) { return document.getElementById(i); }, fresh = '', party = '';
  function bot(id) { return BOTS.filter(function (b) { return b.id === id; })[0]; }
  function dots(n) { var s = '', c = n >= NEED && cap() > NEED ? 3 : NEED, o = c === 3 ? n - NEED : n; for (var i = 0; i < c; i++) s += '<i class="' + (i < o ? 'on' : '') + '"></i>'; return '<span class="hdots">' + s + '</span>'; }
  function drawHome() {
    var h = '<div class="hcard hms"><h2>오늘의 임무</h2>' + S.ms.map(function (m) {
      var G = GAMES[m.g]; return '<a class="hm' + (m.ok ? ' ok' : '') + '" href="' + G.u + '"><img src="' + ICON + G.i + '" alt=""><span class="hmt"><b>' + G.n + '</b><small>' + (m.k === 's' ? (m.g === 'skystrike2d' ? '미션 ' : '스테이지 ') + m.n + '개 깨기' : '문제 ' + m.n + '개 풀기') + '</small><span class="hbar"><i style="width:' + Math.round(m.c / m.n * 100) + '%"></i></span></span><span class="hc">' + (m.ok ? '완료' : m.c + '/' + m.n) + '</span></a>';
    }).join('') + '<p class="hall">' + (S.all ? '오늘 임무를 모두 끝냈어요!' : '하나 끝낼 때마다 부품 1개, 셋 다 끝내면 1개 더!') + '</p></div>';
    var c = bot(S.cur), n = cnt(S.cur);
    h += '<a class="hcard hgar" href="#hangar"><h2>로봇 격납고</h2><span class="hgb"><span class="hgr">' + robot(S.cur, n) + '</span><span class="hgt"><b>' + c.name + '</b><small>' + c.job + '</small>' + dots(n) +
      '<small class="hen">에너지 ' + (S.enD >= DAYMAX ? '오늘은 가득' : S.en + '/' + PER) + '</small><span class="hbar en"><i style="width:' + (S.enD >= DAYMAX ? 100 : S.en * 100 / PER) + '%"></i></span><small>한 번에 맞힌 문제가 에너지가 돼요</small></span></span>' + '<span class="hopen' + (S.box ? ' hot' : '') + '">' + (S.box ? '부품 ' + S.box + '개 달러 가기' : '격납고 열기') + '</span></a>';
    $('hub').innerHTML = h;
    var L = S.lead && cnt(S.lead) >= NEED ? S.lead : '', im = document.querySelector('#hd img'), le = $('hlead');
    if (im && le) { im.style.display = L ? 'none' : ''; le.innerHTML = L ? robot(L, cnt(L)) : ''; var p = document.querySelector('#hd p'); if (p) p.textContent = L ? bot(L).name + ': 오늘은 어떤 게임 할까?' : '오늘은 어떤 게임 할까?'; }
  }
  function drawHangar() {
    var n = cnt(S.cur), c = bot(S.cur), full = n >= cap(), done = n >= NEED, h = '';
    h += '<div class="hstage"><div class="hbig' + (party ? ' party' : '') + '">' + robot(S.cur, n, { fresh: fresh }) + '</div><div class="hinfo"><b>' + c.name + '</b><small>' + c.job + '</small>' + dots(n) + '<p>' +
      (party ? (n >= GOLD ? '번쩍번쩍 황금 로봇이 됐어요!' : '완성! 멋진 ' + c.job + '이 됐어요!') : full ? (allDone() && n >= GOLD ? '황금 로봇이에요!' : '완성한 로봇이에요') : S.box ? '부품이 ' + S.box + '개 있어요. ' + (done ? '황금 부품을 달아요!' : n === NEED - 1 ? PNAME[PARTS[n]] + '만 달면 완성이에요!' : PNAME[PARTS[n]] + '부터 달아요!') : '부품이 없어요. 임무를 하면 부품을 받아요') + '</p>' +
      (!full && S.box ? '<button type="button" class="hbtn" id="hput">부품 달기</button>' : full && next() ? '<button type="button" class="hbtn" id="hnext">다음 로봇 만들기</button>' : '') + (done && S.lead !== S.cur ? '<button type="button" class="hbtn w" id="hlead2">대장 로봇으로 세우기</button>' : '') + (done && S.lead === S.cur ? '<span class="hled">첫 화면을 지키는 대장이에요</span>' : '') + '</div></div>';
    h += '<h3 class="hh">로봇 ' + BOTS.filter(function (b) { return cnt(b.id) >= NEED; }).length + ' / ' + BOTS.length + '</h3><div class="hgrid">' + BOTS.map(function (b) { var k = cnt(b.id); return '<button type="button" class="hcell' + (b.id === S.cur ? ' cur' : '') + (k >= NEED ? ' ok' : '') + '" data-b="' + b.id + '">' + robot(b.id, k) + '<b>' + b.name + '</b><small>' + (k >= GOLD ? '황금' : k >= NEED ? '완성' : k + '/' + NEED) + '</small></button>'; }).join('') + '</div>';
    $('hgbox').innerHTML = h; fresh = '';
    if ($('hput')) $('hput').onclick = put;
    if ($('hnext')) $('hnext').onclick = function () { party = ''; S.cur = next(); save(); beep(520, 0, .1, .07); drawHangar(); };
    if ($('hlead2')) $('hlead2').onclick = function () { S.lead = S.cur; save(); beep(660); beep(880, .1); drawHangar(); };
    Array.prototype.forEach.call(document.querySelectorAll('.hcell'), function (x) { x.onclick = function () { party = ''; S.cur = x.getAttribute('data-b'); save(); beep(520, 0, .1, .07); drawHangar(); try { window.scrollTo(0, 0); } catch (e) {} }; });
  }
  function put() {
    var n = cnt(S.cur); if (!S.box || n >= cap()) return; S.box--; S.parts[S.cur] = n + 1; fresh = n < NEED ? PARTS[n] : ''; beep(330 + n * 70, 0, .16); beep(500 + n * 90, .09, .2);
    if (n + 1 === NEED || n + 1 === GOLD) { party = S.cur; [523, 659, 784, 1046].forEach(function (f, i) { beep(f, .15 + i * .12, .3); }); if (!S.lead) S.lead = S.cur; confetti(); } else party = '';
    save(); drawHangar();
  }
  function confetti() { var d = document.createElement('div'); d.className = 'hconf'; var c = ['#ff5a5a', '#ffd23f', '#4cc4ea', '#7ed957', '#ff86b8', '#9a6bff']; for (var i = 0; i < 46; i++) d.innerHTML += '<i style="left:' + Math.round(Math.random() * 100) + '%;background:' + c[i % 6] + ';animation-delay:' + (Math.random() * .7).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.4).toFixed(2) + 's"></i>'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4200); }
  function toast() { if (!news.length) return; var d = document.createElement('div'); d.className = 'htoast'; d.innerHTML = news.map(function (t) { return '<div>' + t + '</div>'; }).join(''); news = []; document.body.appendChild(d); setTimeout(function () { d.classList.add('bye'); setTimeout(function () { d.remove(); }, 500); }, 3600); }
  function all() { load(); sync(); drawHome(); drawHangar(); toast(); }
  window.UBOT_HUB = { robot: robot, BOTS: BOTS, plan: plan, GAMES: GAMES, all: all, state: function () { return S; }, put: put, KEY: KEY };
  if (!$('hub')) return;
  all();
  window.addEventListener('hashchange', function () { party = ''; if (location.hash === '#hangar') drawHangar(); else if (!location.hash) all(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) all(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && location.hash !== '#hangar') all(); });
})();
