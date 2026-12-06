// 会場の絵（対戦のステージの背景）
// 同じ会場の「昼・夕方・夜」を3つのステージに出す（12/04 内田さん「昼は昼のライブ会場、夕方は夕暮れ、夜は夜の雰囲気に」）
// 実在の会場の名前は使わない（設計メモ: ライブハウス → ホール → 野外フェス → スタジアム）
(function (root) {
  'use strict';
  var V = {};
  V.names = { house: 'ライブハウス', hall: 'ホール', fes: '野外フェス', stadium: 'スタジアム' };
  V.icons = { house: '🎸', hall: '🎭', fes: '⛰', stadium: '🏟' };
  V.notes = {
    house: 'お客さんがすぐ目の前の、小さな会場。',
    hall: '二階席まである、屋根のある会場。',
    fes: '山の見える、外の大きなステージ。',
    stadium: '何万人も入る、外のいちばん大きな会場。'
  };
  var SKY = [['#2f95ea', '#86cdfb', '#dff3ff'], ['#472a7c', '#e04f70', '#ffb45c'], ['#040823', '#121a52', '#2c2473']];
  var PEN = ['#ff5fa8', '#5fe3ff', '#ffe45f', '#7dff9a', '#ffffff', '#c79bff'];
  // いつも同じ並びになるように、決まった順の乱数を使う
  function rng(seed) { var s = seed; return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
  function f(n) { return Math.round(n * 10) / 10; }

  // お客さんの列（手前ほど大きい）。夜はペンライトが光る
  function crowd(t, top, seed, more, keep) {      // more: 手を上げる人の割合を足す（上の会場ほど盛り上がる）／keep: 立っている人の割合（小さい会場は、まばら）
    var r = rng(seed), h = '<rect y="' + (top + 4) + '" width="240" height="' + (560 - top) + '" fill="' + ['#34608f', '#451e44', '#0d1030'][t] + '"/><rect y="' + (top + 70) + '" width="240" height="' + (490 - top) + '" fill="' + ['#1f3e66', '#2a1433', '#05071a'][t] + '"/>', base = ['#1f3e66', '#2a1433', '#05071a'][t], far = ['#4f7fb0', '#6a3350', '#161a45'][t];
    for (var row = 0; row < 8; row++) {
      var rad = 5.5 + row * 1.7, y = top + row * (15 + row * 2.3), step = rad * 2.25, mix = row / 7;
      var col = row < 2 ? far : (row < 4 ? ['#34608f', '#451e44', '#0d1030'][t] : base);
      for (var x = -rad + (row % 2) * rad; x < 240 + rad; x += step) {
        var cx = x + (r() - .5) * 2, cy = y + (r() - .5) * 3;
        if (keep && r() > keep) continue;
        h += '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(rad) + '" fill="' + col + '"/><rect x="' + f(cx - rad * 1.25) + '" y="' + f(cy + rad * .7) + '" width="' + f(rad * 2.5) + '" height="' + f(rad * 3) + '" rx="' + f(rad) + '" fill="' + col + '"/>';
        if (r() < [0.3, 0.42, 0.6][t] + (more || 0)) {              // 手を上げている人
          var dx = (r() - .5) * rad * 1.6, len = rad * (1.7 + r()), pc = PEN[Math.floor(r() * PEN.length)];
          if (t === 0) h += '<line x1="' + f(cx + dx) + '" y1="' + f(cy) + '" x2="' + f(cx + dx * 1.5) + '" y2="' + f(cy - len) + '" stroke="' + col + '" stroke-width="' + f(rad * .55) + '" stroke-linecap="round"/>';
          else h += (t === 2 ? '<circle cx="' + f(cx + dx * 1.5) + '" cy="' + f(cy - len) + '" r="' + f(rad * .75) + '" fill="' + pc + '" opacity=".3"/>' : '') +
            '<line x1="' + f(cx + dx) + '" y1="' + f(cy - rad * .4) + '" x2="' + f(cx + dx * 1.5) + '" y2="' + f(cy - len) + '" stroke="' + pc + '" stroke-width="' + f(1.4 + mix * 1.8) + '" stroke-linecap="round" opacity="' + (t === 2 ? 1 : .8) + '"/>';
        }
      }
    }
    return h;
  }
  // 光の筋（上の点から下へ広がる）
  function beams(xs, y, t, len, up) {
    var op = [0.07, 0.2, 0.36][t], h = '';
    xs.forEach(function (x, i) {
      var c = PEN[i % PEN.length], lean = (x - 120) * 0.9 + (i % 2 ? 26 : -26), y2 = up ? y - len : y + len;
      h += '<polygon points="' + x + ',' + y + ' ' + f(x + lean - 22) + ',' + y2 + ' ' + f(x + lean + 22) + ',' + y2 + '" fill="' + (t === 0 ? '#ffffff' : c) + '" opacity="' + op + '"/>';
    });
    return h;
  }
  // ステージ（屋根つき＝外／屋根なし＝中）
  function stage(t, y, roof, wide) {
    var x0 = 120 - wide, x1 = 120 + wide, dk = ['#22262f', '#1a1524', '#0b0b16'][t], h = '';
    if (roof) h += '<polygon points="' + (x0 - 6) + ',' + (y + 24) + ' 120,' + y + ' ' + (x1 + 6) + ',' + (y + 24) + ' ' + (x1 + 6) + ',' + (y + 33) + ' ' + (x0 - 6) + ',' + (y + 33) + '" fill="' + dk + '"/>' +
      '<path d="M' + (x0 - 2) + ' ' + (y + 28) + ' L120 ' + (y + 5) + ' L' + (x1 + 2) + ' ' + (y + 28) + '" fill="none" stroke="#7d8496" stroke-width="1.6"/>';
    h += '<rect x="' + (x0 - 6) + '" y="' + (y + 33) + '" width="7" height="72" fill="' + dk + '"/><rect x="' + (x1 - 1) + '" y="' + (y + 33) + '" width="7" height="72" fill="' + dk + '"/>';
    // うしろの大きな画面
    h += '<rect x="' + (x0 + 4) + '" y="' + (y + 36) + '" width="' + (wide * 2 - 8) + '" height="60" rx="3" fill="url(#scr' + t + ')"/>' +
      '<text x="120" y="' + (y + 77) + '" text-anchor="middle" font-size="30" font-weight="900" fill="#fff" opacity=".92">♪</text>' +
      '<rect x="' + (x0 + 4) + '" y="' + (y + 36) + '" width="' + (wide * 2 - 8) + '" height="60" rx="3" fill="none" stroke="rgba(255,255,255,.45)"/>';
    // 照明の列
    for (var i = 0; i < 6; i++) { var lx = x0 + 10 + i * ((wide * 2 - 20) / 5); h += '<circle cx="' + f(lx) + '" cy="' + (y + 35) + '" r="3.4" fill="' + (t === 0 ? '#e9edf5' : PEN[i % PEN.length]) + '"/>' + (t ? '<circle cx="' + f(lx) + '" cy="' + (y + 35) + '" r="8" fill="' + PEN[i % PEN.length] + '" opacity="' + (t === 2 ? .45 : .28) + '"/>' : ''); }
    // スピーカーと床
    h += '<rect x="' + (x0 - 24) + '" y="' + (y + 58) + '" width="16" height="48" rx="2" fill="' + dk + '"/><rect x="' + (x1 + 8) + '" y="' + (y + 58) + '" width="16" height="48" rx="2" fill="' + dk + '"/>';
    [0, 1, 2].forEach(function (k) { h += '<circle cx="' + (x0 - 16) + '" cy="' + (y + 68 + k * 14) + '" r="4.4" fill="#3b4150"/><circle cx="' + (x1 + 16) + '" cy="' + (y + 68 + k * 14) + '" r="4.4" fill="#3b4150"/>'; });
    h += '<rect x="' + (x0 - 30) + '" y="' + (y + 100) + '" width="' + (wide * 2 + 60) + '" height="12" rx="2" fill="' + ['#3a3f4d', '#2b2135', '#15142a'][t] + '"/>';
    return h;
  }
  function defs(t, id) {
    return '<defs><linearGradient id="sky' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + SKY[t][0] + '"/><stop offset=".55" stop-color="' + SKY[t][1] + '"/><stop offset="1" stop-color="' + SKY[t][2] + '"/></linearGradient>' +
      '<linearGradient id="scr' + t + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + ['#ff7fb3', '#ff5f8f', '#ff3f9a'][t] + '"/><stop offset="1" stop-color="' + ['#ffd76a', '#ffb347', '#7b5cff'][t] + '"/></linearGradient>' +
      '<radialGradient id="glw' + t + '"><stop offset="0" stop-color="#fff8d0" stop-opacity=".95"/><stop offset="1" stop-color="#fff8d0" stop-opacity="0"/></radialGradient></defs>';
  }
  // 空（太陽・夕日・月と星）
  function sky(t, id, seed) {
    var h = '<rect width="240" height="560" fill="url(#sky' + id + ')"/>', r = rng(seed);
    if (t === 0) h += '<circle cx="188" cy="70" r="46" fill="url(#glw0)"/><circle cx="188" cy="70" r="19" fill="#fffbe0"/>' +
      '<g fill="#fff" opacity=".9"><ellipse cx="52" cy="92" rx="30" ry="9"/><ellipse cx="70" cy="85" rx="20" ry="9"/><ellipse cx="168" cy="140" rx="26" ry="7"/></g>';
    else if (t === 1) h += '<circle cx="120" cy="196" r="78" fill="url(#glw1)"/><circle cx="120" cy="200" r="30" fill="#ffeeb0"/>' +
      '<g fill="#7a2f66" opacity=".55"><ellipse cx="50" cy="120" rx="44" ry="6"/><ellipse cx="190" cy="150" rx="40" ry="5"/><ellipse cx="150" cy="96" rx="30" ry="4"/></g>';
    else {
      for (var i = 0; i < 46; i++) h += '<circle cx="' + f(r() * 240) + '" cy="' + f(r() * 230) + '" r="' + f(.5 + r() * 1.1) + '" fill="#fff" opacity="' + f(.4 + r() * .6) + '"/>';
      h += '<circle cx="190" cy="66" r="34" fill="url(#glw2)" opacity=".5"/><circle cx="190" cy="66" r="15" fill="#fffbe0"/><circle cx="197" cy="61" r="14" fill="' + SKY[2][0] + '"/>';
    }
    return h;
  }

  // type: house / hall / fes / stadium　t: 0=昼 1=夕方 2=夜
  V.svg = function (type, t) {
    var id = type + t, h = '<svg class="vsvg" viewBox="0 0 240 560" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' + defs(t, id), i, r = rng(77 + t);
    if (type === 'stadium' || type === 'fes') {
      h += sky(t, id, 5);
      if (type === 'stadium') {
        // スタンド（お客さんで埋まった客席）と照明の塔
        var sc = ['#6f93bd', '#6b3558', '#171c48'][t];
        h += '<path d="M-10 236 Q120 176 250 236 L250 330 L-10 330Z" fill="' + sc + '"/><path d="M-10 262 Q120 206 250 262" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/><path d="M-10 288 Q120 236 250 288" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.2"/>';
        for (i = 0; i < 230; i++) { var px = r() * 240, py = 214 + Math.pow((px - 120) / 120, 2) * 30 + r() * 92; h += '<circle cx="' + f(px) + '" cy="' + f(py) + '" r="1.5" fill="' + (t === 2 ? PEN[Math.floor(r() * 6)] : (r() < .5 ? '#ffffff' : ['#ffd76a', '#ffb347', '#fff'][t])) + '" opacity="' + [0.55, 0.6, 0.95][t] + '"/>'; }
        [26, 214].forEach(function (x) {
          h += '<rect x="' + (x - 2) + '" y="132" width="4" height="108" fill="' + ['#4b5563', '#2b2135', '#0c0d1f'][t] + '"/><rect x="' + (x - 17) + '" y="112" width="34" height="22" rx="3" fill="' + ['#4b5563', '#2b2135', '#15162c'][t] + '"/>';
          for (var a = 0; a < 6; a++) h += '<circle cx="' + (x - 11 + (a % 3) * 11) + '" cy="' + (119 + Math.floor(a / 3) * 9) + '" r="3.5" fill="' + (t ? '#fff8d0' : '#dfe6ee') + '"/>';
          if (t) h += '<circle cx="' + x + '" cy="123" r="' + (t === 2 ? 52 : 34) + '" fill="url(#glw' + t + ')" opacity="' + (t === 2 ? .85 : .6) + '"/><polygon points="' + x + ',124 ' + (x < 120 ? 70 : 100) + ',420 ' + (x < 120 ? 140 : 170) + ',420" fill="#fff8d0" opacity="' + (t === 2 ? .13 : .07) + '"/>';
        });
      } else {
        // 山・木・旗
        h += '<path d="M-10 250 L44 176 L84 226 L140 160 L196 222 L250 186 L250 330 L-10 330Z" fill="' + ['#4f8f7a', '#5a2f5e', '#0f1640'][t] + '"/><path d="M-10 276 L30 232 L70 262 L120 224 L170 262 L214 236 L250 262 L250 330 L-10 330Z" fill="' + ['#2f7a55', '#3c1f4a', '#0a0f2e'][t] + '"/>';
        for (i = 0; i < 12; i++) { var tx = i * 22 - 4 + r() * 8, ty = 286 + r() * 14; h += '<path d="M' + f(tx) + ' ' + f(ty + 30) + ' L' + f(tx + 9) + ' ' + f(ty) + ' L' + f(tx + 18) + ' ' + f(ty + 30) + 'Z" fill="' + ['#1f5e40', '#2a1436', '#060a22'][t] + '"/>'; }
        h += '<path d="M0 150 Q60 176 120 156 Q180 136 240 160" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1"/>';
        for (i = 0; i < 12; i++) { var bx = 8 + i * 20, by = 152 + Math.sin(i / 11 * Math.PI * 2) * 9 + (i < 6 ? 8 : -4); h += '<path d="M' + bx + ' ' + f(by) + ' l12 1 l-6 13Z" fill="' + PEN[i % 6] + '" opacity="' + (t === 2 ? .8 : 1) + '"/>'; }
      }
      h += beams([84, 108, 132, 156], 252, t, 150, true) + stage(t, 244, true, type === 'stadium' ? 64 : 56);
      h += '<rect y="350" width="240" height="210" fill="' + ['#3f8f5a', '#3a2440', '#0a0d24'][t] + '"/>' + beams([70, 100, 140, 170], 280, t, 250, false) + crowd(t, 366, 11 + t);
    } else {
      // 中の会場: 壁・高い窓（外の明るさで時間が分かる）・天井の照明
      var wall = [['#55627c', '#333d55'], ['#5e2c4c', '#2a1830'], ['#0d1030', '#17123a']][t];
      h += '<rect width="240" height="560" fill="' + wall[1] + '"/><rect width="240" height="250" fill="' + wall[0] + '"/>';
      if (type === 'house') {
        for (i = 0; i < 14; i++) for (var j = 0; j < 9; j++) h += '<rect x="' + (j * 30 - (i % 2) * 15) + '" y="' + (i * 16 + 60) + '" width="28" height="14" fill="' + ['#8a5a48', '#6e3340', '#221a3c'][t] + '" opacity=".55"/>';
        [[36, 78], [160, 78]].forEach(function (w) { h += '<rect x="' + w[0] + '" y="' + w[1] + '" width="44" height="30" rx="3" fill="url(#sky' + id + ')" stroke="#20222b" stroke-width="3"/>' + (t === 2 ? '<circle cx="' + (w[0] + 30) + '" cy="' + (w[1] + 11) + '" r="5" fill="#fffbe0"/>' : (t === 1 ? '<circle cx="' + (w[0] + 22) + '" cy="' + (w[1] + 24) + '" r="8" fill="#ffeeb0"/>' : '<circle cx="' + (w[0] + 31) + '" cy="' + (w[1] + 10) + '" r="6" fill="#fffbe0"/>')); });
        // ネオンの看板
        h += '<rect x="86" y="80" width="68" height="24" rx="12" fill="none" stroke="' + ['#ffd0e4', '#ff7fb3', '#ff5fa8'][t] + '" stroke-width="2.4"/><text x="120" y="97" text-anchor="middle" font-size="12" font-weight="900" fill="' + ['#ffe4ef', '#ffb6d3', '#ff8fc0'][t] + '">LIVE</text>' + (t ? '<rect x="80" y="74" width="80" height="36" rx="18" fill="#ff5fa8" opacity="' + (t === 2 ? .28 : .14) + '"/>' : '');
      } else {
        // ホール: 幕・二階席・アーチの窓
        [[30, 70], [98, 62], [166, 70]].forEach(function (w) { h += '<path d="M' + w[0] + ' ' + (w[1] + 52) + ' v-32 a22 22 0 0 1 44 0 v32Z" fill="url(#sky' + id + ')" stroke="#d9c58a" stroke-width="2.5"/>' + (t === 2 ? '<circle cx="' + (w[0] + 30) + '" cy="' + (w[1] + 16) + '" r="4.5" fill="#fffbe0"/>' : (t === 1 ? '<circle cx="' + (w[0] + 22) + '" cy="' + (w[1] + 44) + '" r="9" fill="#ffeeb0"/>' : '<circle cx="' + (w[0] + 31) + '" cy="' + (w[1] + 14) + '" r="6" fill="#fffbe0"/>')); });
        h += '<path d="M-6 150 Q22 176 16 330 L-6 330Z" fill="' + ['#a8324a', '#7d2145', '#3a1140'][t] + '"/><path d="M246 150 Q218 176 224 330 L246 330Z" fill="' + ['#a8324a', '#7d2145', '#3a1140'][t] + '"/>' +
          '<path d="M-6 196 Q120 172 246 196 L246 214 Q120 190 -6 214Z" fill="' + ['#d9c58a', '#b08a4a', '#4a3d6e'][t] + '"/>';
        for (i = 0; i < 26; i++) { var qx = 6 + i * 9, qy = 192 - Math.sin(i / 25 * Math.PI) * 12; h += '<circle cx="' + qx + '" cy="' + f(qy) + '" r="3" fill="' + ['#34405a', '#2a1830', '#0a0c22'][t] + '"/>'; }
      }
      // 天井の照明の骨組み
      h += '<rect x="14" y="222" width="212" height="9" fill="' + ['#20242d', '#15101c', '#07070f'][t] + '"/>';
      for (i = 0; i < 14; i++) h += '<path d="M' + (14 + i * 15.2) + ' 222 l7.6 9 l7.6 -9" fill="none" stroke="#7d8496" stroke-width="1"/>';
      if (type === 'house') { h += '<line x1="120" y1="231" x2="120" y2="246" stroke="#9aa3b5" stroke-width="1.2"/><circle cx="120" cy="258" r="12" fill="#cfd6e2"/><path d="M108 258h24M120 246v24M111 250l18 16M129 250l-18 16" stroke="#7d8496" stroke-width=".8"/>'; if (t) for (i = 0; i < 16; i++) h += '<circle cx="' + f(r() * 240) + '" cy="' + f(120 + r() * 300) + '" r="' + (t === 2 ? 2.2 : 1.6) + '" fill="#fff" opacity="' + (t === 2 ? .75 : .4) + '"/>'; }
      h += beams([34, 72, 110, 130, 168, 206], 232, t, 320, false) + stage(t, 236, false, type === 'hall' ? 66 : 54);
      h += '<rect y="350" width="240" height="210" fill="' + ['#2c3348', '#231528', '#090a1c'][t] + '"/>' + beams([70, 110, 130, 170], 280, t, 250, false) + crowd(t, 366, 23 + t);
    }
    // 札と字が読めるように、上と真ん中を少しだけ暗くする
    h += '<rect width="240" height="560" fill="url(#vd)" opacity="1"/><defs><linearGradient id="vd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>';
    return h + '</svg>';
  };
  // ===== 会場の絵（会場の道のり・会場ランクの帯・ランクアップの知らせに出す小さな絵）=====
  // 12/05 内田さん「絵が無いとイメージが湧かない」→ 30の会場を1つずつ描き分け、上の段ほど豪華にした。
  // 写真・ロゴ・名前の文字は使わず、rect/circle/path/polygon/line/gradient だけで描く。夜の場面。
  // 豪華さの坂（i=0..29）: スポットライトの筋・ペンライトの数・レーザー・花火・うしろの光が i で増える。建物も段が上がるほど大きい。
  // 絵の種類の名前は会場ごとに1つずつ（同じ絵が2つできないように）。
  V.picOf = { '路上ライブ': 'street', '下北沢シェルター': 'shelter', '新宿ロフト': 'loft', '渋谷ジァン・ジァン': 'janjan', '新宿ルイード': 'ruido', '渋谷エッグマン': 'eggman', '渋谷クラブクアトロ': 'quattro',
    '日比谷野外音楽堂': 'yaon', '赤坂BLITZ': 'blitz', 'Zepp Tokyo': 'zepp', '渋谷公会堂': 'kokaido', '中野サンプラザ': 'sunplaza', '東京厚生年金会館': 'kosei', '新宿コマ劇場': 'koma', 'NHKホール': 'nhk',
    '田園コロシアム': 'coliseum', '国立代々木競技場 第一体育館': 'yoyogi', '日本武道館': 'budokan', '大阪城ホール': 'osakajo', '横浜アリーナ': 'yokoarena', 'つま恋': 'tsumagoi', '後楽園球場': 'korakuen', '大阪球場': 'osakaball',
    '西宮スタジアム': 'nishinomiya', '西武球場': 'seibu', '横浜スタジアム': 'yokostad', '阪神甲子園球場': 'koshien', '東京ドーム': 'dome', '国立競技場（旧）': 'kokuritsu', '日産スタジアム': 'nissan' };
  var D = '#1b1e2b', D2 = '#2a2d40', D3 = '#454a5e', L = '#ffd95a', W = '#e9edf4', M = '#8f97a8', NEON = ['#ff5fa8', '#5fe3ff', '#ffe45f', '#7dff9a', '#c79bff'];
  // 小さな描き道具（文字列を短く保つため）
  function rc(x, y, w, h, c, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function ci(x, y, r, c, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function ring(x, y, r, c, w, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function el(x, y, rx, ry, c, o) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + c + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function pg(p, c, o) { return '<polygon points="' + p + '" fill="' + c + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function pa(d, c, st, sw, o) { return '<path d="' + d + '" fill="' + (c || 'none') + '"' + (st ? ' stroke="' + st + '" stroke-width="' + (sw || 1) + '"' : '') + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function ln(x1, y1, x2, y2, c, w, o) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + (w || 1) + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  // 窓の並び（点いたり消えたりをずらして、街の灯りらしく）
  function wins(x, y, cols, rows, dx, dy, w, h, col, n) { var s = '', a, b; for (b = 0; b < rows; b++) for (a = 0; a < cols; a++) s += rc(x + a * dx, y + b * dy, w, h, col, ((a * 5 + b * 3 + n) % 4) ? .85 : .3); return s; }
  // 観覧車（輪とスポークとゴンドラ）
  function wheel(x, y, r, c) { var s = ring(x, y, r, c, 1.2), k, a, d = '', g = ['', '']; for (k = 0; k < 6; k++) { a = k * Math.PI / 6; d += 'M' + f(x + r * Math.cos(a)) + ' ' + f(y + r * Math.sin(a)) + 'L' + f(x - r * Math.cos(a)) + ' ' + f(y - r * Math.sin(a)); } for (k = 0; k < 12; k++) { a = k * Math.PI / 6; g[k % 2] += 'M' + f(x + r * Math.cos(a)) + ' ' + f(y + r * Math.sin(a)) + 'h0'; } return s + pa(d, 0, c, .6) + dotpath(g[0], NEON[0], 2.8) + dotpath(g[1], NEON[1], 2.8) + ci(x, y, 1.6, c); }
  // 円や楕円にそって点を並べる（客席・ペンライト）
  function dotpath(d, col, w, o) { return '<path d="' + d + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }   // 長さ0の線＋丸い端＝小さな点。circle より短く書ける
  function arcdots(x, y, rx, ry, cnt, a0, a1, r, col, o) { var d = '', k, a; for (k = 0; k < cnt; k++) { a = a0 + (a1 - a0) * k / Math.max(1, cnt - 1); d += 'M' + f(x + rx * Math.cos(a)) + ' ' + f(y + ry * Math.sin(a)) + 'h0'; } return dotpath(d, col, r * 2, o); }
  function lamp(x, y, w, n) { var s = ln(x, y, x, 62, M, 1.6) + rc(x - w, y - 5, w * 2, 5, D), k; for (k = 0; k < n; k++) s += ci(f(x - w + 1.5 + k * (2 * w - 3) / Math.max(1, n - 1)), y - 2.5, 1.5, '#fff8d0'); return s + pg((x - 2) + ',' + (y - 2) + ' ' + (x - 14) + ',72 ' + (x + 10) + ',72', '#fff8d0', .06); }
  function hills(c, y, n, a, seed) { var r = rng(seed), d = 'M0 90 L0 ' + y, k; for (k = 1; k <= n; k++) d += ' L' + f(160 * k / n) + ' ' + f(y - a * r()); return pa(d + ' L160 90Z', c); }
  function trees(c, x0, x1, y, n, h) { var s = '', k, x; for (k = 0; k < n; k++) { x = x0 + (x1 - x0) * k / Math.max(1, n - 1); s += pg(f(x - h * .35) + ',' + y + ' ' + f(x) + ',' + (y - h) + ' ' + f(x + h * .35) + ',' + y, c); } return s; }

  // 会場ごとの建物。[うしろ（地面の前）, 手前（地面の上）, 地面の色] を返す。地面は y=72 から
  var B = {};
  // 1 路上ライブ: 街灯とギター1本だけ
  B.street = function () {
    var s = rc(0, 30, 30, 45, D) + rc(28, 40, 26, 35, D2) + rc(112, 26, 48, 49, D), k;
    for (k = 0; k < 6; k++) s += rc(116 + (k % 3) * 14, 32 + Math.floor(k / 3) * 14, 7, 8, L, k % 2 ? .85 : .35);
    return [s, pg('80,26 60,74 100,74', L, .2) + rc(79, 24, 2, 50, '#555b6b') + ci(80, 23, 4.5, L) + ci(80, 55, 3.2, '#f3d6b8') + rc(77.5, 58, 5, 12, '#c2416e') +
      el(85, 64, 5, 3.2, '#b0763a') + rc(68, 72, 14, 3.5, '#3a2a16') + ci(50, 69, 2.2, '#0c0e15') + ci(110, 69, 2.2, '#0c0e15')];
  };
  // 2 下北沢シェルター: 地下へ降りる階段と、屋根の形の看板
  B.shelter = function () {
    var s = rc(24, 34, 112, 40, D2) + rc(22, 32, 116, 3, D3) + rc(34, 42, 16, 10, L, .5) + rc(110, 42, 16, 10, L, .4) + rc(116, 16, 4, 30, NEON[0]) + ci(118, 30, 10, NEON[0], .14) +
      pa('M70 41 L80 31 L90 41', 0, NEON[1], 2.2);
    return [s, pg('60,74 100,74 108,90 52,90', '#07080d') + ln(62, 78, 98, 78, M, 1) + ln(58, 83, 102, 83, M, 1) + ln(55, 88, 105, 88, M, 1) + rc(66, 66, 28, 8, '#0c0e15') + rc(66, 66, 28, 2, L, .5)];
  };
  // 3 新宿ロフト: 縦に長いオレンジの看板とビル
  B.loft = function () {
    var s = rc(40, 12, 80, 62, D2) + wins(46, 18, 5, 3, 14, 12, 8, 7, L, 3) + rc(33, 8, 8, 52, '#ff8a3c') + rc(50, 6, 60, 8, W), k;
    for (k = 0; k < 7; k++) s += ln(54 + k * 8, 6, 54 + k * 8, 14, '#c2416e', 1.6);
    for (k = 0; k < 6; k++) s += ln(33, 14 + k * 8, 41, 14 + k * 8, '#7a3a10', 1);
    return [rc(4, 44, 32, 30, D) + rc(126, 40, 30, 34, D) + s + rc(70, 56, 22, 18, '#0c0e15') + rc(70, 56, 22, 2, L, .8), ''];
  };
  // 4 渋谷ジァン・ジァン: 教会の三角屋根と丸い窓、地下への階段
  B.janjan = function () {
    var s = pg('36,74 36,40 80,16 124,40 124,74', D2) + pg('36,40 80,16 124,40 124,44 80,22 36,44', D3) + ci(80,38,6.5,L,.85) + ln(80,31.5,80,44.5,D,1) + ln(73.5,38,86.5,38,D,1) + rc(118, 24, 16, 50, D) + pg('116,24 126,8 136,24', D3) + ci(126,30,3,L,.8) + pa('M72 74 v-16 a8 8 0 0 1 16 0 v16Z', '#0c0e15');
    return [s, pa('M72 74 v-16 a8 8 0 0 1 16 0 v16Z', L, 0, 0, .25) + pg('64,74 96,74 102,90 58,90', '#07080d') + ln(62, 79, 98, 79, M, 1) + ln(59, 85, 101, 85, M, 1)];
  };
  // 5 新宿ルイード: 丸いレコード盤の看板
  B.ruido = function () {
    var s = rc(28, 24, 104, 50, D2) + ci(80, 36, 19, '#14081f') + ring(80, 36, 19, NEON[4], 3), k, h;
    for (k = -2; k <= 2; k++) { h = Math.sqrt(361 - k * k * 36); s += ln(f(80 - h + 1), 36 + k * 6, f(80 + h - 1), 36 + k * 6, NEON[4], 1, .55); }
    return [s + ci(80, 36, 3.5, NEON[0]) + ci(80, 36, 28, NEON[4], .12) + rc(46, 60, 68, 6, '#c2416e') + rc(70, 62, 20, 12, '#0c0e15') + wins(34, 30, 1, 2, 0, 14, 12, 8, L, 1) + wins(114, 30, 1, 2, 0, 14, 12, 8, L, 2), ''];
  };
  // 6 渋谷エッグマン: たまごの看板
  B.eggman = function () {
    var s = rc(22, 34, 116, 40, D2) + wins(28, 40, 2, 2, 12, 11, 8, 7, L, 2) + wins(112, 40, 2, 2, 12, 11, 8, 7, L, 4) + el(80, 36, 16, 21, '#fff3c4') + el(80, 36, 22, 27, '#fff3c4', .13) + pa('M65 38 L72 33 L77 40 L84 31 L89 40 L95 34', 0, '#7a4a00', 1.4);
    return [s + rc(68, 58, 24, 16, '#0c0e15') + rc(68, 58, 24, 2, '#ffe45f', .8), pg('104,74 126,74 132,90 98,90', '#07080d') + ln(102, 80, 128, 80, M, 1) + ln(100, 86, 130, 86, M, 1)];
  };
  // 7 渋谷クラブクアトロ: 4つの色の窓
  B.quattro = function () {
    var s = rc(8, 40, 28, 34, D) + rc(124, 36, 30, 38, D) + rc(34, 8, 92, 66, D2) + rc(44, 14, 34, 24, NEON[0]) + rc(82, 14, 34, 24, NEON[1]) + rc(44, 42, 34, 20, NEON[2]) + rc(82, 42, 34, 20, NEON[3]) + ci(80, 38, 28, '#fff', .07) + rc(78, 14, 4, 48, D2) + rc(44, 38, 72, 4, D2) + rc(62, 64, 36, 10, '#0c0e15') + wins(12, 46, 2, 2, 12, 12, 8, 7, L, 1) + wins(128, 42, 2, 3, 12, 11, 8, 7, L, 3);
    return [s, ''];
  };
  // 8 日比谷野外音楽堂: 扇形の屋根・木々・オフィス街の灯り（空は夕焼け色）
  B.yaon = function (n) {
    var s = rc(4, 18, 20, 56, D) + rc(132, 10, 24, 64, D) + wins(7, 22, 2, 5, 8, 9, 4, 5, L, 1) + wins(136, 14, 2, 6, 10, 9, 5, 5, L, 5) + ci(20, 48, 18, '#2f7a46') + ci(142, 46, 20, '#2f7a46') + ci(36, 56, 13, '#276a3c') + ci(128, 56, 13, '#276a3c') + rc(18, 54, 4, 20, '#5a3d22') + rc(140, 54, 4, 20, '#5a3d22') +
      pa('M30 72 Q80 -2 130 72Z', '#efe7d2'), k;
    for (k = 1; k < 8; k++) s += ln(80, 72, f(80 + 49 * Math.cos(Math.PI + k * Math.PI / 8)), f(72 + 70 * Math.sin(Math.PI + k * Math.PI / 8)), '#a99a78', .8);
    s += pa('M44 72 Q80 24 116 72Z', '#3b2f22') + rc(50, 66, 60, 6, '#c9b48a') + ci(80, 56, 6, L, .6);
    for (k = 0; k < 3; k++) s += pa('M' + (14 - k * 4) + ' ' + (77 + k * 4) + ' Q80 ' + (70 + k * 4) + ' ' + (146 + k * 4) + ' ' + (77 + k * 4), 0, '#6b7388', 2);
    return [s, ''];
  };
  // 9 赤坂BLITZ: 稲妻の大きな看板
  B.blitz = function () {
    var s = rc(130, 8, 22, 66, D) + wins(134, 12, 2, 6, 9, 9, 5, 5, L, 2) + rc(14, 24, 112, 50, D2) + ci(70, 40, 26, NEON[2], .14) + pg('78,4 54,40 68,40 58,70 92,28 76,28 88,4', NEON[2]) + rc(14, 22, 112, 3, D3) + wins(20, 30, 1, 3, 0, 12, 10, 7, L, 3) + wins(110, 30, 1, 3, 0, 12, 10, 7, L, 1) + rc(58, 60, 24, 14, '#0c0e15');
    return [s, ''];
  };
  // 10 Zepp Tokyo: 大きな格納庫の屋根とお台場の観覧車・橋
  B.zepp = function () {
    var s = rc(8, 28, 4, 44, M) + rc(34, 28, 4, 44, M) + pa('M8 30 Q21 56 36 30', 0, M, 1.2) + pa('M-4 56 Q21 38 36 56', 0, M, .8) + wheel(126, 32, 22, '#ff9bd0') + pa('M10 74 L10 52 Q80 18 150 52 L150 74Z', '#4a5068'), k;
    for (k = 0; k < 10; k++) s += pa('M' + (16 + k * 14) + ' 74 L' + (16 + k * 14) + ' ' + f(53 - 13 * Math.sin((k + .5) / 10 * Math.PI) + 5), 0, '#2f3448', 1);
    return [s + pa('M10 52 Q80 18 150 52', 0, NEON[1], 2) + rc(60, 58, 40, 16, '#0c0e15') + rc(60, 58, 40, 2, NEON[0], .8), ''];
  };
  // 11 渋谷公会堂: 三角の破風と6本の柱
  B.kokaido = function () {
    var s = rc(10, 40, 140, 34, '#cdc6b4') + pg('20,40 80,12 140,40', '#e1dac7') + pg('34,38 80,19 126,38', D2) + ci(80, 30, 4, L), k;
    for (k = 0; k < 7; k++) s += rc(24 + k * 18, 40, 5, 30, '#f0ead8') + rc(29 + k * 18, 44, 13, 26, '#2a2030') + rc(31 + k * 18, 46, 9, 24, L, .45);
    return [s + rc(10, 68, 140, 6, '#a39c88') + rc(18, 71, 124, 3, '#8a8470'), ln(22, 72, 22, 56, M, 1) + ci(22, 54, 2, '#fff8d0') + ln(138, 72, 138, 56, M, 1) + ci(138, 54, 2, '#fff8d0')];
  };
  // 12 中野サンプラザ: 三角の高い建物とブロードウェイの屋根
  B.sunplaza = function () {
    var s = rc(4, 56, 44, 18, D3) + rc(4, 54, 44, 3, NEON[0]) + wins(8, 60, 5, 1, 8, 0, 5, 6, L, 1) + rc(120, 48, 36, 26, D) + wins(124, 52, 3, 2, 10, 10, 6, 6, L, 2) + pg('46,74 80,2 114,74', '#e4e8f0') + pg('80,2 114,74 98,74', '#b9c0cf'), k;
    for (k = 0; k < 10; k++) s += ln(f(80 - 2.6 - k * 3.2), 12 + k * 6.2, f(80 + 2.6 + k * 3.2), 12 + k * 6.2, '#7d8496', 1.2);
    return [s + rc(40, 68, 80, 6, '#8f97a8') + wins(46, 69, 9, 1, 8, 0, 5, 3, L, 0), ''];
  };
  // 13 東京厚生年金会館: 横長の窓の帯と、丸い大きな車寄せ
  B.kosei = function () {
    var s = rc(6, 28, 148, 46, '#8d93a6') + rc(6, 24, 148, 5, D3), k;
    for (k = 0; k < 3; k++) s += rc(6, 33 + k * 10, 148, 5, '#2f3448') + wins(10, 34 + k * 10, 14, 1, 10.5, 0, 6, 3, L, k);
    return [s + pa('M42 74 L42 56 Q80 36 118 56 L118 74Z', '#c93a56') + el(80, 56, 38, 8, '#e9edf4') + rc(62, 58, 36, 16, '#0c0e15') + rc(62, 58, 36, 2, L, .8), ln(48, 72, 48, 52, M, 1.2) + ln(112, 72, 112, 52, M, 1.2)];
  };
  // 14 新宿コマ劇場: 丸い建物と回り舞台のリング、赤い提灯
  B.koma = function () {
    var s = rc(4, 16, 22, 58, D) + rc(134, 20, 22, 54, D) + rc(7, 20, 3, 40, NEON[0]) + rc(137, 24, 3, 36, NEON[1]) + rc(14, 24, 3, 40, NEON[2], .8) + rc(146, 28, 3, 32, NEON[3], .8) + rc(32, 34, 96, 40, D2) + el(80, 34, 48, 9, D3) + el(80, 33, 40, 6, '#c9b48a') + pa('M32 34 L32 74 M128 34 L128 74', 0, D3, 1), k;
    for (k = 0; k < 9; k++) s += ci(40 + k * 10, 44, 2.6, '#e0334f') + rc(39 + k * 10, 40, 2, 2, D);
    return [s + rc(62, 54, 36, 20, '#0c0e15'), el(80, 80, 44, 8, '#e9c98f') + el(80, 80, 28, 4.6, 0, 0).replace('fill="0"', 'fill="none" stroke="#b8894a" stroke-width="1.3"') + el(80, 80, 12, 2, 0, 0).replace('fill="0"', 'fill="none" stroke="#b8894a" stroke-width="1.1"')];
  };
  // 15 NHKホール: 丸みのある大きな正面・放送塔・公園の木
  B.nhk = function () {
    var s = trees('#1f4f35', 0, 160, 66, 12, 20) + rc(138, 4, 3, 42, M) + ci(139.5, 4, 2, '#ff4040') + rc(116, 30, 36, 44, D3) + wins(120, 34, 4, 3, 8, 12, 5, 7, L, 1) + pa('M6 74 L6 46 Q80 6 154 46 L154 74Z', '#c6d3dc') + pa('M16 74 L16 50 Q80 18 144 50 L144 74Z', '#7fa7bd'), k;
    for (k = 1; k < 10; k++) s += ln(16 + k * 12.8, 74, 16 + k * 12.8, f(50 - 32 * Math.sin(k / 10 * Math.PI) + 4), '#e9f2f7', .8);
    return [s + pa('M6 46 Q80 6 154 46', 0, W, 2) + rc(62, 62, 36, 12, '#0c0e15') + ci(80, 40, 5, '#5fe3ff', .8), ''];
  };
  // 16 田園コロシアム: ローマ風のアーチが2段ならぶ外壁
  B.coliseum = function () {
    var s = pg('52,42 60,22 100,22 108,42', D3) + rc(56, 18, 48, 3, L, .8) + rc(8, 38, 144, 36, '#b3a283') + rc(8, 36, 144, 3, '#d8c9a4'), k;
    for (k = 0; k < 12; k++) s += pa('M' + (12 + k * 12) + ' 52 v-6 a4 4 0 0 1 8 0 v6Z', '#2a2030') + pa('M' + (12 + k * 12) + ' 72 v-9 a4 4 0 0 1 8 0 v9Z', '#2a2030') + rc(13 + k * 12, 46, 6, 4, L, .45);
    return [s + rc(8, 53, 144, 2, '#d8c9a4') + rc(8, 71, 144, 3, '#d8c9a4'), ''];
  };
  // 17 国立代々木競技場 第一体育館: 2本の柱から吊った曲線の屋根
  B.yoyogi = function () {
    var s = rc(12, 62, 136, 12, M) + pa('M4 64 Q30 40 44 22 Q80 54 116 22 Q130 40 156 64Z', '#dfe5ef') + pa('M44 22 Q80 54 116 22', 0, '#7d8496', 1.8) + rc(41, 6, 5, 58, '#565c72') + rc(114, 6, 5, 58, '#565c72') + ci(43.5, 5, 2, '#ff4040') + ci(116.5, 5, 2, '#ff4040'), k;
    for (k = 0; k < 8; k++) s += ln(43.5, 8, f(6 + k * 9), 62, '#c3cad8', .7) + ln(116.5, 8, f(154 - k * 9), 62, '#c3cad8', .7);
    return [s + pa('M52 64 Q80 50 108 64', 0, '#9aa3b5', 1) + wins(30, 65, 11, 1, 10, 0, 6, 5, L, 2), ''];
  };
  // 18 日本武道館: 八角の屋根と玉ねぎ（擬宝珠）・橋と木
  B.budokan = function () {
    var s = trees('#1f4f35', 0, 160, 56, 8, 22) + rc(0, 70, 160, 4, '#1f3a5c') + rc(22, 50, 116, 22, '#efe7d2') + pg('8,52 28,30 132,30 152,52', '#2f6b55') + pg('8,52 28,30 80,30 80,52', '#3f8a6c') + pg('42,30 80,12 118,30', '#2f6b55') + pg('42,30 80,12 80,30', '#3f8a6c') + rc(8, 51, 144, 3, L) + rc(42, 29, 76, 2, L), k;
    s += ci(80, 9, 4.6, L) + pg('80,1 77.8,7 82.2,7', L) + rc(78.6, 12, 2.8, 4, '#b8894a');
    for (k = 0; k < 9; k++) s += rc(28 + k * 12.5, 55, 6, 17, '#7a644a');
    return [s + rc(64, 58, 32, 14, '#3b2f22') + rc(67, 60, 26, 12, L, .55) + rc(30, 54, 3, 2, '#e0334f') + rc(127, 54, 3, 2, '#e0334f'), pa('M20 78 L140 78', 0, '#3a4a6a', 1) + rc(56, 72, 48, 5, '#8f97a8')];
  };
  // 19 大阪城ホール: 後ろにお城（金のしゃちほこ）、手前に丸い屋根のホール
  B.osakajo = function () {
    var s = pg('36,64 44,40 116,40 124,64', '#6b7388') + rc(52, 30, 56, 11, W) + pg('48,30 80,20 112,30', '#3f8a6c') + rc(60, 20, 40, 8, W) + pg('56,20 80,12 104,20', '#3f8a6c') + rc(68, 12, 24, 6, W) + pg('64,12 80,4 96,12', '#3f8a6c') + rc(72, 2, 16, 3, L) + pg('78,0 80,-3 82,0', L) + ci(80, 36, 40, L, .12) + wins(58, 33, 5, 1, 9, 0, 4, 4, L, 1) + wins(68, 22, 3, 1, 10, 0, 5, 3, L, 2) + pa('M16 74 Q80 36 144 74Z', '#c3cad8') + pa('M16 74 Q80 36 144 74Z', 0, W, 1.6), k;
    for (k = 1; k < 8; k++) s += ln(f(80 + (k - 4) * 15), 74, f(80 + (k - 4) * 6), f(46 + Math.abs(k - 4) * 3.5), '#8f97a8', .8);
    return [s + rc(56, 62, 48, 12, '#0c0e15') + rc(56, 62, 48, 2, NEON[1], .8), ''];
  };
  // 20 横浜アリーナ: 銀色の大きな丸い屋内・観覧車・高い塔のビル
  B.yokoarena = function () {
    var s = pg('122,2 117,52 127,52', '#7d8cb4') + rc(113, 18, 18, 38, '#525e86') + wins(115, 22, 3, 5, 6, 6, 3, 3, L, 2) + wheel(34, 30, 20, '#5fe3ff') + el(80, 58, 74, 22, '#cfd6e2') + pa('M6 58 Q80 80 154 58 L154 74 L6 74Z', '#7d8496') + pa('M6 58 Q80 36 154 58', 0, W, 2), k;
    for (k = 0; k < 4; k++) s += pa('M' + (12 + k * 3) + ' ' + (58 + k * 3) + ' Q80 ' + (50 + k * 8) + ' ' + (148 - k * 3) + ' ' + (58 + k * 3), 0, NEON[k % 3 + 1], .8, .9);
    return [s + rc(64, 60, 32, 14, '#0c0e15') + rc(64, 60, 32, 2, NEON[0], .9), ''];
  };
  // 21 つま恋: 芝生の広場・富士のような山・大きな野外ステージ
  B.tsumagoi = function () {
    var s = pg('0,60 40,20 80,60', '#4a5e92') + pg('50,60 106,10 160,60', '#5d6fa8') + pg('92,24 106,10 120,24 112,22 106,27 99,22', '#fff', .85) + pg('106,60 134,32 160,60', '#3f4f86') + hills('#2f7a46', 62, 8, 6, 3) + trees('#1f5a32', 4, 156, 62, 11, 12), k;
    for (k = 0; k < 6; k++) s += ln(0, 64 + k * 4, 160, 61 + k * 4, '#3b8f55', .8, .6);
    s += rc(46, 30, 68, 34, D) + pg('42,32 80,18 118,32', '#8f97a8') + rc(52, 36, 56, 20, '#ff7ad1', .8) + wins(52, 58, 7, 1, 9, 0, 5, 4, L, 0) + ci(80, 14, 3, '#ff4040') + ln(30, 30, 46, 33, NEON[1], .8) + ln(130, 30, 114, 33, NEON[1], .8) + ci(140, 46, 6, '#ff5fa8') + pa('M134 48 Q140 60 146 48', '#ff5fa8') + rc(139, 56, 2, 4, '#7a4a00');
    return [s, '', '#1f5a32'];
  };
  // 22 後楽園球場: 昔の球場と、うしろの観覧車・ジェットコースター
  B.korakuen = function () {
    var s = wheel(36, 34, 26, '#ff9bd0') + rc(34, 58, 4, 14, M) + pa('M80 62 Q92 20 102 52 Q112 70 120 34 Q128 8 138 40 Q146 58 156 44', 0, '#d9a85a', 2), k;
    for (k = 0; k < 8; k++) s += ln(86 + k * 9, 66, 86 + k * 9, 72, '#d9a85a', 1);
    s += pa('M6 74 Q80 28 154 74Z', D2) + pa('M20 74 Q80 40 140 74Z', D3) + pa('M34 74 Q80 52 126 74Z', '#3f8a3a') + rc(66, 30, 28, 8, D) + rc(68, 32, 24, 4, L, .7) + arcdots(80, 74, 66, 32, 22, Math.PI, 2 * Math.PI, 1.4, W, .85);
    [14, 146].forEach(function (x) { s += rc(x - 1, 34, 2, 40, M) + rc(x - 6, 28, 12, 6, L) + pg((x - 3) + ',34 ' + (x - 16) + ',72 ' + (x + 10) + ',72', '#fff8d0', .07); });
    return [s, ''];
  };
  // 23 大阪球場: すり鉢のように急な客席と、街のビル・ネオン
  B.osakaball = function () {
    var s = rc(2, 8, 28, 50, D) + wins(5, 12, 3, 4, 8, 11, 4, 5, L, 1) + rc(8, 4, 16, 5, '#e0334f') + rc(130, 4, 28, 54, D) + wins(133, 10, 3, 4, 8, 11, 4, 5, L, 3) + rc(134, 0, 20, 5, NEON[1]) + rc(60, 2, 40, 8, NEON[0], .9) + pg('80,-4 72,2 88,2', M) + pg('4,74 24,26 136,26 156,74', D2) + pg('22,74 38,36 122,36 138,74', D3) + pg('40,74 50,54 110,54 120,74', '#3f8a3a'), k, j;
    var sd = ['', '', '', '', '']; for (k = 0; k < 4; k++) for (j = 0; j < 10 + k * 2; j++) sd[(j + k) % 5] += 'M' + f(30 + k * 6 + j * ((100 - k * 12) / (9 + k * 2))) + ' ' + (31 + k * 6) + 'h0'; for (k = 0; k < 5; k++) s += dotpath(sd[k], NEON[k], 2.6, .9);
    return [s + rc(70, 55, 20, 3, W, .8) + ci(80, 66, 1.6, W), ''];
  };
  // 24 西宮スタジアム: 六甲の山並みを背に、屋根のあるスタンドと照明塔
  B.nishinomiya = function () {
    var s = hills('#3a4a78', 46, 6, 14, 5) + hills('#26325a', 56, 9, 10, 11), k;
    for (k = 0; k < 12; k++) s += ci(6 + k * 13, 52 + (k % 3) * 3, .8, L, .8);
    s += pa('M6 74 Q80 20 154 74Z', D2) + pa('M16 74 Q80 36 144 74Z', D3) + pa('M30 74 Q80 52 130 74Z', '#3f8a3a') + pa('M6 74 Q80 20 154 74', 0, W, 2) + arcdots(80, 74, 68, 40, 24, Math.PI, 2 * Math.PI, 1.4, L, .9);
    [14, 146].forEach(function (x) { s += rc(x - 1, 30, 2, 44, M) + rc(x - 7, 24, 14, 6, L) + pg((x - 3) + ',30 ' + (x - 14) + ',72 ' + (x + 12) + ',72', '#fff8d0', .08); });
    return [s + rc(76, 42, 8, 5, W), ''];
  };
  // 25 西武球場: 丘と森に囲まれ、屋根のかかったスタンド
  B.seibu = function () {
    var s = hills('#1a4a38', 40, 6, 12, 7) + trees('#103a2a', 2, 158, 56, 14, 22) + hills('#0f3a2a', 54, 9, 7, 4) + pa('M10 74 Q10 34 80 24 Q150 34 150 74Z', '#6f8fb5') + pa('M24 74 Q24 46 80 38 Q136 46 136 74Z', '#2a2d40') + pa('M10 74 Q10 34 80 24 Q150 34 150 74', 0, W, 2), k;
    for (k = 1; k < 9; k++) s += ln(f(10 + k * 15.5), 74, f(80 + (k - 4.5) * 8), f(26 + Math.abs(k - 4.5) * 3), '#c3cad8', .8);
    return [s + pa('M32 74 Q80 56 128 74Z', '#3f8a3a') + arcdots(80, 74, 56, 24, 20, Math.PI, 2 * Math.PI, 1.3, NEON[0], .9) + rc(70, 28, 20, 5, '#5fe3ff', .8), ''];
  };
  // 26 横浜スタジアム: Y字の照明塔・港の斜張橋・高い塔
  B.yokostad = function () {
    var s = pg('36,0 33,50 39,50', '#7d8cb4') + rc(26, 14, 20, 40, '#525e86') + wins(28, 18, 3, 4, 6, 8, 3, 4, L, 2) + rc(100, 40, 60, 2, '#3a4a6a') + rc(112, 18, 3, 24, M) + rc(138, 18, 3, 24, M), k;
    var cb = ''; for (k = 1; k < 6; k++) cb += 'M113.5 22L' + f(113.5 - k * 9) + ' 40M113.5 22L' + f(113.5 + k * 3.6) + ' 40M139.5 22L' + f(139.5 + k * 3.6) + ' 40M139.5 22L' + f(139.5 - k * 3.6) + ' 40'; s += pa(cb, 0, '#8f97a8', .7);
    s += rc(0, 50, 160, 22, '#14253f', .9) + pa('M8 74 Q80 26 152 74Z', D2) + pa('M22 74 Q80 44 138 74Z', D3) + pa('M36 74 Q80 56 124 74Z', '#3f8a3a') + arcdots(80, 74, 64, 34, 22, Math.PI, 2 * Math.PI, 1.4, W, .9);
    [34, 126].forEach(function (x) { s += rc(x - 1.5, 38, 3, 36, M) + ln(x, 38, x - 9, 26, M, 2) + ln(x, 38, x + 9, 26, M, 2) + rc(x - 15, 22, 12, 5, L) + rc(x + 3, 22, 12, 5, L) + pg((x - 4) + ',27 ' + (x - 16) + ',72 ' + (x + 6) + ',72', '#fff8d0', .07); });
    return [s, ''];
  };
  // 27 阪神甲子園球場: ツタの外壁と、銀色の大きな屋根
  B.koshien = function () {
    var s = pa('M2 74 L2 40 Q80 -2 158 40 L158 74Z', '#2f6b4a') + pa('M2 44 Q80 2 158 44 L158 50 Q80 12 2 50Z', '#cfd6e2') + pa('M2 44 Q80 2 158 44', 0, W, 1.6) + pa('M18 74 L18 50 Q80 22 142 50 L142 74Z', D2), k, r = rng(41);
    var iv = ['', '']; for (k = 0; k < 60; k++) iv[k % 2] += 'M' + Math.round(4 + r() * 152) + ' ' + Math.round(54 + r() * 20) + 'h0'; s += dotpath(iv[0], '#3f9a5a', 3.2) + dotpath(iv[1], '#2a6a3a', 2.6);
    for (k = 0; k < 11; k++) s += pa('M' + (22 + k * 11) + ' 74 v-8 a3 3 0 0 1 6 0 v8Z', '#12141d') + rc(23 + k * 11, 63, 4, 3, L, .6);
    [8, 152].forEach(function (x) { s += rc(x - 1, 20, 2, 54, M) + rc(x - 7, 14, 14, 6, L) + pg((x - 3) + ',20 ' + (x - 14) + ',72 ' + (x + 12) + ',72', '#fff8d0', .08); });
    return [s + arcdots(80, 60, 52, 14, 18, Math.PI * 1.05, Math.PI * 1.95, 1.3, NEON[2], .9) + ln(30, 40, 30, 62, '#c3cad8', 1) + ln(130, 40, 130, 62, '#c3cad8', 1), ''];
  };
  // 28 東京ドーム: 白い丸屋根・街の光・観覧車
  B.dome = function () {
    var s = rc(2, 28, 20, 46, D) + wins(5, 31, 2, 4, 8, 9, 4, 5, L, 1) + wheel(138, 36, 20, NEON[1]) + rc(137, 54, 3, 20, M) + rc(10, 62, 140, 12, M) + pa('M8 64 Q80 -22 152 64Z', '#f4f6fa'), k;
    var rd = ''; for (k = 1; k < 9; k++) rd += 'M' + f(8 + k * 16) + ' 64Q' + f(30 + k * 12.5) + ' ' + f(6 + Math.abs(4.5 - k) * 7) + ' 80 12'; s += pa(rd, 0, '#c3cad8', 1);
    s += pa('M8 64 Q80 24 152 64', 0, '#c3cad8', 1) + pa('M8 64 Q80 -22 152 64', 0, '#9aa3b5', 1.8) + rc(8, 60, 144, 4, NEON[0], .9);
    for (k = 0; k < 11; k++) s += rc(14 + k * 12.6, 66, 8, 8, L, k % 2 ? .95 : .55);
    return [s + rc(62, 56, 36, 6, NEON[2], .8) + ci(80, 6, 2, '#ff4040'), ''];
  };
  // 29 国立競技場（旧）: だ円の客席と聖火台
  B.kokuritsu = function () {
    var s = pa('M4 74 Q4 36 80 30 Q156 36 156 74Z', '#c9bfa6') + pa('M16 74 Q16 46 80 40 Q144 46 144 74Z', '#8d93a6') + pa('M30 74 Q30 54 80 50 Q130 54 130 74Z', '#3f8a3a') + pa('M4 62 Q80 22 156 62', 0, '#e9e1c8', 1.4) + rc(74, 30, 12, 8, D) + rc(76, 32, 8, 4, L, .8) + arcdots(80, 74, 66, 40, 26, Math.PI, 2 * Math.PI, 1.4, L, .9), k;
    for (k = 0; k < 7; k++) s += pa('M' + (22 + k * 19) + ' 74 v-8 a4 4 0 0 1 8 0 v8Z', '#12141d');
    s += rc(106, 14, 5, 24, M) + pg('100,14 117,14 113,22 104,22', '#8f97a8') + pa('M108.5 2 Q116 10 111 14 L106 14 Q101 8 108.5 2Z', '#ff8a3c') + pa('M108.5 6 Q112 10 110 14 L107 14 Q105 10 108.5 6Z', L) + ci(108.5, 10, 14, '#ffb347', .22);
    [14, 146].forEach(function (x) { s += rc(x - 1, 22, 2, 52, M) + rc(x - 7, 16, 14, 6, L) + pg((x - 3) + ',22 ' + (x - 14) + ',72 ' + (x + 12) + ',72', '#fff8d0', .08); });
    return [s, ''];
  };
  // 30 日産スタジアム: 2段の大きなだ円の客席と、白い屋根の輪・たくさんの照明
  B.nissan = function () {
    var s = el(80, 52, 78, 32, D2) + el(80, 52, 70, 27, D3) + el(80, 54, 56, 21, '#565c72') + el(80, 56, 44, 15, '#3a3f55') + el(80, 56, 36, 11, '#3f8a3a') + '<ellipse cx="80" cy="46" rx="76" ry="29" fill="none" stroke="#fff" stroke-width="3"/><ellipse cx="80" cy="46" rx="62" ry="22" fill="none" stroke="#c3cad8" stroke-width="1"/>', k;
    var sp = ''; for (k = 0; k < 22; k++) sp += 'M' + f(80 + 76 * Math.cos(k * Math.PI / 11)) + ' ' + f(46 + 29 * Math.sin(k * Math.PI / 11)) + 'L' + f(80 + 62 * Math.cos(k * Math.PI / 11)) + ' ' + f(46 + 22 * Math.sin(k * Math.PI / 11)); s += pa(sp, 0, '#e9edf4', .7);
    s += arcdots(80, 52, 66, 25, 34, 0, 2 * Math.PI, 1.3, L, .9) + arcdots(80, 54, 52, 19, 28, 0, 2 * Math.PI, 1.2, W, .85);
    for (k = 0; k < 8; k++) s += rc(f(80 + 76 * Math.cos(k * Math.PI / 4 + .4)) - 1, f(46 + 29 * Math.sin(k * Math.PI / 4 + .4)) - 10, 2, 10, M) + ci(f(80 + 76 * Math.cos(k * Math.PI / 4 + .4)), f(46 + 29 * Math.sin(k * Math.PI / 4 + .4)) - 11, 2.2, '#fff8d0');
    return [s, ''];
  };

  // 花火（8本の筋と中心）。i が上がるほど数が増える
  function firework(x, y, r, c) { var d = '', k, a; for (k = 0; k < 8; k++) { a = k * Math.PI / 4 + .2; d += 'M' + f(x + r * .35 * Math.cos(a)) + ' ' + f(y + r * .35 * Math.sin(a)) + 'L' + f(x + r * Math.cos(a)) + ' ' + f(y + r * Math.sin(a)); } return pa(d, 0, c, 1.3) + ci(x, y, 1.4, c); }
  var FWP = [[18, 18, 10], [142, 14, 11], [34, 42, 8], [128, 44, 8], [80, 8, 9]];
  var LZT = [[6, 0], [154, 0], [28, -2], [132, -2], [54, -4], [106, -4]];
  // 空の色。tm を渡すと対戦の枠用（0=昼 1=夕方 2=夜）。渡さないと今までの夜の絵（会場の道のり・ホーム）のまま
  function picSky(n, key, tm) {
    if (tm === 0) return ['hsl(' + (205 + (n * 7) % 14) + ',78%,52%)', 'hsl(' + (198 + (n * 5) % 12) + ',85%,84%)'];
    if (tm === 1) return ['hsl(' + (262 + (n * 9) % 24) + ',46%,30%)', 'hsl(' + (14 + (n * 7) % 22) + ',88%,64%)'];
    var dusk = tm !== 2 && (key === 'yaon' || key === 'tsumagoi');
    return ['hsl(' + (226 + (n * 11) % 50) + ',48%,' + (dusk ? 34 : 16) + '%)', dusk ? 'hsl(' + (18 + (n * 7) % 26) + ',78%,62%)' : 'hsl(' + (268 + (n * 17) % 70) + ',46%,34%)'];
  }
  V.pic = function (name, i, tm) {
    var n = Math.max(0, Math.min(29, i || 0)), key = String(name || 'shelter').split(':')[0], id = 'vp' + n + key + (tm === undefined ? '' : 't' + tm), h = '', k, x, r = rng(31 + n * 7);      // 同じ画面に昼・夕・夜の3枚が並ぶので、色の名前（id）に時間を入れて混ざらないようにする
    var sk = picSky(n, key, tm), top = sk[0], bot = sk[1], day = tm === 0;
    var fn = B[key] || B.shelter, res = fn(n), back = res[0], front = res[1] || '', gcol = res[2] || '#12141d';
    h += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + top + '"/><stop offset="1" stop-color="' + bot + '"/></linearGradient>' +
      '<radialGradient id="g' + id + '"><stop offset="0" stop-color="#ffd890" stop-opacity="1"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient></defs><rect width="160" height="90" fill="url(#' + id + ')"/>';
    if (!day) for (k = 0; k < 9; k++) h += ci((k * 37 + n * 13) % 156 + 2, (k * 23 + n * 7) % 30 + 3, .8, '#fff', .7);      // 星は夕方と夜だけ
    // うしろの光: 上の段ほど大きく明るい
    if (n > 3) h += el(80, 58, 36 + n * 2.6, 20 + n * 1.2, 'url(#g' + id + ')', f(.1 + n * .011));
    // スポットライトの筋（段が上がるほど増える）
    for (k = 0; k < Math.min(8, 1 + Math.floor(n / 4)); k++) { x = 80 + (k - (Math.min(8, 1 + Math.floor(n / 4)) - 1) / 2) * 18; h += pg(f(x * .55 + 36) + ',66 ' + f(x - 9 + (x - 80) * .6) + ',-2 ' + f(x + 9 + (x - 80) * .6) + ',-2', NEON[k % 5], f(.08 + n * .002)); }
    // 花火とレーザー
    if (n >= 11) for (k = 0; k < Math.min(5, 1 + Math.floor((n - 11) / 4)); k++) h += firework(FWP[k][0], FWP[k][1], FWP[k][2], NEON[(k + 1) % 5]);
    if (n >= 7) for (k = 0; k < Math.min(6, Math.floor((n - 4) / 3)); k++) h += ln(80, 62, LZT[k][0], LZT[k][1], k % 2 ? '#7dff9a' : '#ff5fa8', .8, .75);
    h += back + '<rect y="72" width="160" height="18" fill="' + gcol + '"/>' + front;
    // 客席のシルエット（波形）と、ペンライトの点（i が上がるほど増える）
    var d = 'M0 90 L0 84', cnt = Math.min(64, 6 + n * 2), g = ['', '', '', ''], cols = ['#ff5fa8', '#5fe3ff', '#ffe45f', '#7dff9a'];
    for (x = 0; x < 160; x += 8) d += ' q4 -5 8 0';
    h += pa(d + ' L160 90Z', '#07080f') + (n >= 8 ? pa(d.replace(/ q4 -5 8 0/g, ' q3 -4 6 0').replace('M0 90 L0 84', 'M0 90 L0 87') + ' L160 90Z', '#000', 0, 0, .9) : '');
    for (k = 0; k < cnt; k++) g[k % 4] += 'M' + Math.round(r() * 158 + 1) + ' ' + Math.round(76 + r() * 12) + 'h0';
    for (k = 0; k < 4; k++) if (g[k]) h += dotpath(g[k], cols[k], n > 14 ? 3 : 2.4);
    // 最上段の飾り: 金のふち
    if (n >= 26) h += '<rect x=".6" y=".6" width="158.8" height="88.8" fill="none" stroke="' + L + '" stroke-width="1.2" opacity=".8"/>';
    if (day) h += rc(0, 0, 160, 90, '#cfe8ff', .16);      // 昼は建物を少し明るく（夜の絵のままだと昼に見えない）
    return '<svg class="vpic" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">' + h + '</svg>';
  };

  // ===== 対戦の枠の絵（12/06 夜 内田さん「会場が上がるごとに絵も変わると楽しい。赤い枠の相手は、すごい所で戦っている感じに」）=====
  // 会場ごとに描いた小さな絵（V.pic）を、昼・夕方・夜の色で枠のまん中に置き、上の空と下のお客さんをつなげる。
  // 上の会場ほど、空の光・花火・お客さんのペンライトが増える（同じ絵が2つの会場に出ない）。
  // name = 会場の絵の名前（V.picOf の値）、i = 会場ランク（0〜29）、t = 0昼 1夕方 2夜
  V.stage = function (name, i, t) {
    var n = Math.max(0, Math.min(29, i || 0)), key = String(name || 'shelter'), sk = picSky(n, key, t), r = rng(300 + n * 13 + t), h = '', k, y0 = 205, ph = 135;      // パソコンの横長の枠では上の方が「お題」の箱にかくれるので、建物を少し下に置く
    h += '<svg class="vsvg" viewBox="0 0 240 560" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' + defs(t, 'st' + n + t);
    h += rc(0, 0, 240, y0 + 2, sk[0]);      // 上の空は、絵の空のいちばん上の色でつなぐ
    if (t) for (k = 0; k < 18 + n; k++) h += ci(f(r() * 240), f(r() * (y0 - 6)), f(.5 + r() * .9), '#fff', f(.35 + r() * .5));
    else h += '<g fill="#fff" opacity=".85"><ellipse cx="54" cy="70" rx="30" ry="8"/><ellipse cx="72" cy="63" rx="19" ry="8"/><ellipse cx="176" cy="112" rx="24" ry="6"/></g>';
    // 上の会場ほど、空へ伸びる光の筋と花火が増える（小さい会場は光1本・花火なし）
    var nb = Math.min(10, 1 + Math.floor(n / 3));
    for (k = 0; k < nb; k++) { var bx = 120 + (k - (nb - 1) / 2) * 22; h += pg(f(bx * .5 + 60) + ',' + (y0 + 40) + ' ' + f(bx - 10 + (bx - 120) * .9) + ',0 ' + f(bx + 10 + (bx - 120) * .9) + ',0', t ? NEON[k % 5] : '#ffffff', f([.10, .14, .17][t] + n * .003)); }
    if (n >= 9 && t) for (k = 0; k < Math.min(7, 1 + Math.floor((n - 9) / 3)); k++) h += '<g transform="translate(' + f(18 + r() * 204) + ' ' + f(30 + r() * (y0 - 60)) + ') scale(' + f(1.4 + r() * 1.4) + ')">' + firework(0, 0, 10, NEON[k % 5]) + '</g>';
    h += V.pic(key, n, t).replace('<svg class="vpic" viewBox', '<svg x="0" y="' + y0 + '" width="240" height="' + ph + '" viewBox');
    // 下のお客さん。上の会場ほどペンライトが多い（crowd の手を上げる割合を会場ランクで足す）
    h += crowd(t, y0 + ph - 10, 40 + n, Math.min(.35, n * .012), n <= 0 ? .22 : (n <= 2 ? .45 : (n <= 5 ? .75 : 0)));
    h += '<rect width="240" height="560" fill="url(#vd' + t + ')"/><defs><linearGradient id="vd' + t + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>';
    if (n >= 26) h += '<rect x="1" y="1" width="238" height="558" fill="none" stroke="' + L + '" stroke-width="2" opacity=".55"/>';      // いちばん上の段は金のふち
    return h + '</svg>';
  };
  root.Venue = V;
})(typeof window !== 'undefined' ? window : globalThis);
