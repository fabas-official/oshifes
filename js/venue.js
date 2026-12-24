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
    '西宮スタジアム': 'nishinomiya', '西武球場': 'seibu', '横浜スタジアム': 'yokostad', '阪神甲子園球場': 'koshien', '東京ドーム': 'dome', '国立競技場（旧）': 'kokuritsu', '日産スタジアム': 'nissan',
    // 12/23 海外の会場（31〜50）
    'ハリウッド・ボウル': 'hbowl', 'マディソン・スクエア・ガーデン': 'msg', 'ロイヤル・アルバート・ホール': 'albert', 'シェイ・スタジアム': 'shea', 'ドジャー・スタジアム': 'dodger', 'ハイド・パーク': 'hydepark', 'ソウル五輪主競技場': 'seoul',
    'ベルリン・オリンピアシュタディオン': 'berlin', 'サン・シーロ': 'sansiro', 'スタッド・ド・フランス': 'sdf', '北京・鳥の巣': 'birdnest', 'メットライフ・スタジアム': 'metlife', '旧ウェンブリー・スタジアム': 'wembleyold', 'ウェンブリー・スタジアム': 'wembley',
    'ローズボウル': 'rosebowl', 'カンプ・ノウ': 'campnou', 'メルボルン・クリケット・グラウンド': 'mcg', 'ネブワース': 'knebworth', 'ナレンドラ・モディ・スタジアム': 'modi', 'マラカナン': 'maracana' };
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

  // ===== 海外の会場（会場ランク31〜50）の建物。venue.js の B.nissan のすぐ後ろへ、このまま貼る =====
  // 足した小さな描き道具（名前は w_ で始まる）
  // 線だけの楕円（屋根の輪・客席の輪）
  function w_oval(x, y, rx, ry, c, w, o) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  // 窓の並び（wins と同じ見た目・同じ引数。四角を1つずつ書かず、太い線2本にまとめるので文字列が短い）
  function w_wins(x, y, cols, rows, dx, dy, w, h, col, n) { var d = ['', ''], a, b; for (b = 0; b < rows; b++) for (a = 0; a < cols; a++) d[((a * 5 + b * 3 + n) % 4) ? 0 : 1] += 'M' + f(x + a * dx) + ' ' + f(y + b * dy + h / 2) + 'h' + w; return (d[0] ? pa(d[0], 0, col, h, .85) : '') + (d[1] ? pa(d[1], 0, col, h, .3) : ''); }
  // ヤシの木の列（少し曲がった幹と6枚の葉）。list = [[根元のx, 根元のy, 高さ], …]
  function w_palms(list, c) { var tr = '', fr = '', k; list.forEach(function (q) { var x = q[0], t = q[1] - q[2], dx; tr += 'M' + x + ' ' + q[1] + 'Q' + (x - 1) + ' ' + f(q[1] - q[2] * .5) + ' ' + (x + 1.5) + ' ' + t; for (k = 0; k < 6; k++) { dx = [-8, -5.5, -2.5, 2.5, 5.5, 8][k]; fr += 'M' + (x + 1.5) + ' ' + t + 'q' + f(dx * .5) + ' ' + f(Math.abs(dx) * .3 - 5) + ' ' + dx + ' ' + f(Math.abs(dx) * .55 - 1.5); } }); return pa(tr, 0, '#7a5f42', 1.1) + pa(fr, 0, c, 1.4); }
  // 丸くしげった大きな木（幹と3つの丸）。y は根元
  function w_oak(x, y, r, c) { return rc(f(x - r * .12), f(y - r * 1.1), f(r * .24), f(r * 1.1), '#4a3520') + ci(f(x - r * .7), f(y - r * 1.25), f(r * .7), c) + ci(f(x + r * .7), f(y - r * 1.25), f(r * .7), c) + ci(x, f(y - r * 1.75), r, c); }

  // 31 ハリウッド・ボウル: 同心円の半円アーチが重なる白い音楽堂・うしろに丘と家の灯り・手前に弧をえがく客席
  B.hbowl = function () {
    var s = hills('#33426e', 30, 6, 16, 9) + hills('#1f2b4c', 46, 9, 12, 21) + arcdots(80, 58, 76, 16, 12, Math.PI * 1.04, Math.PI * 1.96, .7, L, .8) + trees('#12303a', 2, 158, 68, 12, 13), k, r, a, col = ['#ffffff', '#dfe8f6', '#c3d3ee', '#a6bce3', '#8ba7d8'];
    for (k = 0; k < 5; k++) { r = 54 - k * 8; a = 'M' + (80 - r) + ' 72A' + r + ' ' + f(r * .9) + ' 0 0 1 ' + (80 + r) + ' 72'; s += pa(a + 'Z', col[k]) + pa(a, 0, '#6f7fa6', .7); }
    s += pa('M65 72A15 13 0 0 1 95 72Z', '#1c1830') + rc(58, 68, 44, 4, '#c9b48a') + el(80, 63, 11, 4, NEON[1], .35) + ci(80, 62, 2, '#fff8d0');
    return [s, pa('M8 77Q80 85 152 77M2 82Q80 91 158 82', 0, '#6b7388', 1.6)];
  };
  // 32 マディソン・スクエア・ガーデン: 縦すじの入った大きな円筒のアリーナ・うしろは摩天楼（とがった塔のビルも）・手前に黄色い車
  B.msg = function () {
    var s = rc(0, 16, 20, 58, D) + w_wins(3, 20, 3, 5, 5.5, 8, 3, 4, L, 1) + rc(24, 4, 18, 70, D2) + w_wins(27, 8, 3, 6, 5, 7, 2.5, 4, L, 2) + rc(46, 20, 16, 54, D) + w_wins(48, 24, 3, 4, 4.5, 6, 2.5, 3, L, 5) +
      pg('98,74 98,24 102,24 102,13 105,13 105,6 106.5,-3 108,6 108,13 111,13 111,24 115,24 115,74', '#3d4466') + w_wins(100, 27, 3, 3, 4.5, 6, 2.5, 3, L, 3) + ci(106.5, 9, 6, NEON[4], .25) + rc(120, 10, 20, 64, D2) + w_wins(123, 14, 3, 5, 5.5, 7, 3, 4, L, 4) + rc(142, 22, 18, 52, D) + w_wins(145, 26, 2, 4, 7, 7, 3, 4, L, 6), k, x, rb = '';
    for (k = 1; k < 20; k++) { x = f(80 - 64 * Math.cos(k * Math.PI / 20)); rb += 'M' + x + ' ' + f(42 + 8 * Math.sin(k * Math.PI / 20)) + 'V74'; }
    s += rc(16, 42, 128, 32, '#b7a78a') + el(80, 42, 64, 8, '#d6c9ad') + el(80, 41.5, 55, 5.5, '#7b705c') + pa(rb, 0, '#8d7f66', .8);
    s += pa('M16 51A64 8 0 0 0 144 51', 0, NEON[1], 1.8) + pa('M16 55A64 8 0 0 0 144 55', 0, '#fff8d0', .8, .7) + rc(58, 63, 44, 11, '#0c0e15') + w_wins(60, 65, 5, 1, 8.4, 0, 6, 7, L, 1) + rc(54, 60, 52, 3.5, NEON[0]);
    return [s, rc(24, 75, 10, 3, '#ffd23a') + rc(26.5, 73.6, 5, 1.6, '#ffd23a') + rc(120, 76, 10, 3, '#ffd23a') + rc(122.5, 74.6, 5, 1.6, '#ffd23a')];
  };
  // 33 ロイヤル・アルバート・ホール: 赤れんがの円い建物・白い飾りの帯とアーチ窓・上にガラスの丸屋根
  B.albert = function () {
    var br = '#a3472f', cr = '#eadbb6', dk = '#2a1810', s = trees('#173d2c', 0, 160, 70, 9, 16) + pa('M22 38Q80 -8 138 38Z', '#8db9c6') + pa('M36 33Q80 0 124 33M52 26Q80 9 108 26', 0, '#d6eef2', .7, .8), k, x, rb = '', wd = ['', ''], dr = '';
    for (k = 1; k < 8; k++) { x = 22 + k * 14.5; rb += 'M' + x + ' 38Q' + f(80 + (x - 80) * .75) + ' ' + f(15 + Math.abs(x - 80) * .12) + ' 80 15'; }
    s += pa(rb, 0, '#e9f6f8', .7) + pa('M22 38Q80 -8 138 38', 0, W, 1.2) + rc(75, 11, 10, 4.5, cr) + el(80, 11, 5, 1.6, '#fff') + rc(16, 38, 128, 36, br) + rc(16, 38, 9, 36, '#7c3220') + rc(135, 38, 9, 36, '#7c3220') + rc(14, 36, 132, 3, cr) + rc(16, 42, 128, 5, cr) + w_wins(19, 43.5, 21, 1, 6, 0, 3, 2, '#b0673a', 1) + rc(16, 58, 128, 1.6, cr);
    for (k = 0; k < 13; k++) { wd[k % 3 ? 0 : 1] += 'M' + f(20.7 + k * 9.5) + ' 56v-5a2.3 2.3 0 0 1 4.6 0v5Z'; dr += 'M' + (20.5 + k * 9.5) + ' 74v-9a2.5 2.5 0 0 1 5 0v9Z'; }
    return [s + pa(wd[0], L, 0, 0, .9) + pa(wd[1], L, 0, 0, .5) + pa(dr, dk) + rc(62, 59, 36, 15, '#8f3b26') + pg('59,59 80,50 101,59', cr) + pa('M74 74v-8a6 6 0 0 1 12 0v8Z', dk) + pa('M74 74v-8a6 6 0 0 1 12 0v8Z', L, 0, 0, .4), ''];
  };
  // 34 シェイ・スタジアム: 上のあいた円い野球場を外から。外壁に青とオレンジの板がちらばる・ふちに照明の列・奥に得点板
  B.shea = function () {
    var r = rng(34), k, x, y, p = ['', ''], cl = '', s = rc(64, 9, 32, 17, D) + w_wins(67, 12, 6, 2, 4.6, 5, 3, 3, L, 2) + el(80, 38, 76, 14, D2) + el(80, 44, 50, 6.5, '#3f8a3a') + arcdots(80, 37, 68, 10, 24, Math.PI * 1.03, Math.PI * 1.97, 1.2, W, .8) + arcdots(80, 40, 60, 7, 18, Math.PI * 1.05, Math.PI * 1.95, 1.1, '#ff8a3c', .8);
    function rim(x) { return 38 + 14 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 80) / 76, 2))); }
    [12, 118].forEach(function (x0) { s += pa('M' + (x0 + 5) + ' 25v7M' + (x0 + 25) + ' 25v7', 0, M, 1) + rc(x0, 19, 30, 6, D) + w_wins(x0 + 1.5, 20.8, 7, 1, 4, 0, 2.4, 2.4, '#fff8d0', 1); });
    for (k = 1; k < 12; k++) cl += 'M' + (8 + k * 12) + ' ' + f(rim(8 + k * 12)) + 'V74';
    for (k = 0; k < 40; k++) { x = 9 + r() * 138; y = rim(x + 2) + 4; y += r() * (69 - y); p[k % 2] += 'M' + f(x) + ' ' + f(y) + 'h4.4'; }
    return [s + pa('M4 38A76 14 0 0 0 156 38L152 74L8 74Z', '#cfc8b4') + pa(cl, 0, '#948c76', .7) + pa(p[0], 0, '#2456b0', 4.6) + pa(p[1], 0, '#ff7a1a', 4.6) + pa('M4 38A76 14 0 0 0 156 38', 0, W, 1.4), ''];
  };
  // 35 ドジャー・スタジアム: 外野席のジグザグの屋根・六角形の得点板・うしろにヤシの木と丘・手前は芝
  B.dodger = function () {
    var s = hills('#5b4a82', 30, 6, 14, 35) + hills('#3b3464', 42, 9, 8, 12), k, z = '', pl = [];
    for (k = 0; k < 8; k++) { pl.push([8 + k * 20.5 + (k % 2) * 3, 52, 17 + (k * 7) % 9]); z += 'l3.9 -6l3.9 6'; }
    s += w_palms(pl, '#3fae6a');
    [4, 93.6].forEach(function (x) { var c = x + 31; s += rc(c - 1, 36, 2, 8, M) + pg((c - 11) + ',29 ' + (c - 6) + ',21 ' + (c + 6) + ',21 ' + (c + 11) + ',29 ' + (c + 6) + ',37 ' + (c - 6) + ',37', D) + pg((c - 8.5) + ',29 ' + (c - 4.8) + ',23 ' + (c + 4.8) + ',23 ' + (c + 8.5) + ',29 ' + (c + 4.8) + ',35 ' + (c - 4.8) + ',35', x < 50 ? NEON[1] : NEON[2], .85) +
      rc(x, 50, 62.4, 8, '#2f6fb0') + rc(x, 58, 62.4, 7, '#e8b84a') + w_wins(x + 2, 52, 15, 2, 4.1, 6.5, 1.6, 1.6, W, 1) + pa('M' + x + ' 47' + z + 'L' + (x + 62.4) + ' 51L' + x + ' 51Z', '#1f2a44') + pa('M' + x + ' 47' + z, 0, W, 2); });
    return [s + rc(66.4, 53, 27.2, 12, '#123a2a') + rc(0, 64, 160, 3, '#1c4a8a') + rc(0, 67, 160, 7, '#2f8a45'), pa('M80 93L2 72M80 93L158 72', 0, W, .6, .7) + pa('M52 90Q80 72 108 90Z', '#b07a48'), '#2f8a45'];
  };
  // 36 ハイド・パーク: ロンドンの公園。大きな丸い木々にはさまれた野外の大ステージ（屋根にも木の飾り）・電球のひも・遠くに細い塔・芝生と街灯
  B.hydepark = function () {
    var g1 = '#1d5a38', g2 = '#2a7046', s = rc(131, 12, 3, 44, D2) + rc(129.5, 17, 6, 10, D3) + ci(132.5, 11, 1.2, '#ff4040') + arcdots(80, 4, 78, 13, 23, Math.PI * .05, Math.PI * .95, .8, L, .9) + w_oak(18, 74, 17, g1) + w_oak(142, 74, 17, g1);
    s += rc(44, 30, 72, 44, D) + rc(40, 24, 80, 6, D3) + w_wins(46, 31.5, 12, 1, 6, 0, 2.4, 2, '#fff8d0', 1) + rc(58, 37, 44, 24, '#4f63e8') + ci(80, 49, 7, L, .9) + ring(80, 49, 10.5, '#fff', .8, .7) + rc(47, 39, 8, 18, NEON[0], .85) + rc(105, 39, 8, 18, NEON[0], .85) + rc(44, 65, 72, 3, M);
    s += ci(43, 25, 7, g2) + ci(117, 25, 7, g2) + ci(52, 21, 5, g1) + ci(108, 21, 5, g1) + w_oak(38, 74, 10, g2) + w_oak(122, 74, 10, g2);
    return [s, pa('M28 88V73M132 88V73', 0, D, 1.2) + dotpath('M28 72h0M132 72h0', '#fff8d0', 4) + dotpath('M28 72h0M132 72h0', '#fff8d0', 10, .2) + pa('M0 77L160 77M0 81L160 81', 0, '#2f7a46', .8, .6), '#1f5a32'];
  };
  // 37 ソウル五輪主競技場: 白磁のつぼのように外へ反った白い壁・なめらかに波打つ屋根の線
  B.seoul = function () {
    var k, x, b, d = '', e = '', rb = '', ar = '', s;
    function top(x) { return 32 - 14 * Math.sin((x - 2) / 156 * Math.PI * 1.5 + .2); }
    for (k = 0; k <= 26; k++) { x = 2 + k * 6; d += (k ? 'L' : 'M') + x + ' ' + f(top(x)); e += (k ? 'L' : 'M') + f(4 + k * 5.85) + ' ' + f(top(x) + 4.5); }
    for (k = 1; k < 18; k++) { x = 2 + k * 156 / 18; b = 24 + k * 112 / 18; rb += 'M' + f(b) + ' 74Q' + f(b + (x - b) * .15) + ' ' + f(top(x) + (74 - top(x)) * .35) + ' ' + f(x) + ' ' + f(top(x)); }
    for (k = 0; k < 13; k++) ar += 'M' + (28 + k * 8.4) + ' 74v-5a2 2 0 0 1 4 0v5Z';
    s = pa(d + 'Q156 64 136 74L24 74Q4 64 2 ' + f(top(2)) + 'Z', '#eef0ea') + el(80, 68, 54, 8, '#9fe0cc', .28) + pa(rb, 0, '#9aa6b8', .8) + pa(e, 0, '#b4bece', 1) + pa(d, 0, '#ffffff', 2.4);
    return [s + pa(ar, '#2a3350'), ''];
  };
  // 38 ベルリン・オリンピアシュタディオン: 石の角柱がならぶ2段の外壁・正面に細い2本の石の塔・まん中の切れ目（門）と火の皿・上に白くうすい屋根
  B.berlin = function () {
    var st = '#b5b1a2', sh = '#8a8676', hi = '#dcd8c9', dk = '#23202c', k, x, up = '', lt = '', rf = '', s = pa('M0 35Q32 23 66 29L66 32.5Q32 27.5 0 40ZM160 35Q128 23 94 29L94 32.5Q128 27.5 160 40Z', W, 0, 0, .92) + rc(66, 60, 28, 14, sh) + pa('M66 64h28M66 68h28', 0, '#6f6b5c', .6) + pa('M75 51Q80 57 85 51Z', D3) + ln(80, 54, 80, 60, D3, 1.2) + pa('M80 42Q84.5 48 82 51L78 51Q75.5 47 80 42Z', '#ff8a3c') + ci(80, 47, 7, '#ffb347', .22);
    [4, 96].forEach(function (x0) { s += rc(x0, 40, 60, 34, st) + rc(x0, 38, 60, 2.5, hi) + rc(x0, 55, 60, 2, hi); for (k = 0; k < 10; k++) { x = f(x0 + 3.1 + k * 5.8); up += 'M' + x + ' 42v12M' + x + ' 58.5v15.5'; lt += 'M' + x + ' 42v5'; rf += 'M' + x + ' 38v-7'; } });
    s += pa(up, 0, dk, 3.6) + pa(lt, 0, L, 3.6, .45) + pa(rf, 0, '#c3cad8', .4);
    [59, 95].forEach(function (x) { s += rc(x, 10, 6, 64, '#cbc7b8') + rc(x + 4.5, 10, 1.5, 64, sh) + rc(x - .5, 9, 7, 1.5, hi) + rc(x + 2, 14, 1.2, 5, dk); });
    return [s, pa('M66 74L50 90M94 74L110 90', 0, '#3a3f55', .8)];
  };
  // 39 サン・シーロ: らせんの斜めじまが巻いた太い円筒の塔・ななめのスロープがめぐる外壁・屋根の上をわたる赤い鉄骨
  B.sansiro = function () {
    var s = rc(10, 34, 140, 40, '#7b8192'), k, j, z = 'M0 14.2', sl = '', sp = '', rd = '#e8303a';
    for (j = 0; j < 7; j++) sl += 'M10 ' + (40 + j * 6) + 'L150 ' + (35 + j * 6);
    s += pa(sl, 0, '#3a3f52', 2) + rc(26, 70, 16, 4, L, .55) + rc(70, 70, 20, 4, L, .55) + rc(118, 70, 16, 4, L, .55);
    [4, 48, 96, 140].forEach(function (x) { s += rc(x, 19, 16, 55, '#cdd2dc') + rc(x + 11, 19, 5, 55, '#9aa1b3') + rc(x, 19, 2.5, 55, '#e6eaf1') + rc(x + 5, 8, 6, 11, rd); for (j = 0; j < 9; j++) sp += 'M' + x + ' ' + (27 + j * 6.5) + 'q8 2.5 16 -4.5'; });
    for (k = 0; k < 20; k++) z += 'l4 -6.4l4 6.4';
    return [s + pa(sp, 0, '#4c5268', 2) + pa('M0 16L160 16L156 19.6L4 19.6Z', '#e6ebf2', 0, 0, .8) + pa('M0 7.6H160M0 14.4H160', 0, rd, 1.8) + pa(z, 0, rd, 1), ''];
  };
  // 40 スタッド・ド・フランス: 宙に浮いた白い楕円の円盤の屋根・それをつらぬいて立つ細い柱・ガラスの外壁
  B.sdf = function () {
    var s = el(80, 54, 72, 11, D2) + arcdots(80, 53, 62, 7, 26, Math.PI * 1.04, Math.PI * 1.96, 1.1, NEON[1], .8) + el(80, 57, 44, 5, '#3f8a3a'), k, a, x, m = ['', ''];
    for (k = 0; k < 18; k++) { a = (k + .5) * Math.PI / 9; x = f(80 + 73 * Math.cos(a)); m[Math.sin(a) < 0 ? 0 : 1] += 'M' + x + ' ' + f(54 + 11 * Math.sin(a)) + 'V' + f(13 + 9 * Math.sin(a)); }
    s += pa(m[0], 0, '#c3cad8', .8) + w_oval(80, 23, 68, 9, '#f4f6fa', 8) + w_oval(80, 23, 64, 5, '#aab4c6', .6) + pa('M8 23A72 13 0 0 0 152 23', 0, NEON[1], 1, .8);
    s += pa('M8 54A72 11 0 0 0 152 54L147 74L13 74Z', '#4f5a78') + pa('M8 54A72 11 0 0 0 152 54', 0, W, 1.2) + pa('M9 60A72 11 0 0 0 151 60', 0, '#9fd8ee', 1.2, .8) + pa('M11 66A72 11 0 0 0 149 66', 0, L, 1, .6);
    return [s + pa(m[1], 0, W, .9), ''];
  };
  // 41 北京「鳥の巣」: 鉄骨が編み目のように交差する楕円・上のふちは鞍のようにまん中がくぼむ・中から赤い光・手前は水に映る光
  B.birdnest = function () {
    var r = rng(41), k, a, b, d = ['', ''], o = 'M10 74Q-6 42 22 30Q80 46 138 30Q166 42 150 74Z', s = pa(o, '#5c1220') + el(80, 58, 56, 14, '#ff4b3a', .45) + el(80, 63, 36, 8, '#ffb347', .4);
    function top(x) { var u = (x - 22) / 116; return 30 + 32 * u * (1 - u); }
    for (k = 0; k < 34; k++) { a = 22 + r() * 116; b = Math.max(12, Math.min(148, a + (r() - .5) * 110)); d[k % 2] += 'M' + f(a) + ' ' + f(top(a)) + 'L' + f(b) + ' 74'; }
    [[5, 51, 70], [155, 51, 90], [7, 62, 44], [153, 62, 116], [4.6, 46, 34], [155.4, 46, 126]].forEach(function (q, i) { d[0] += 'M' + q[0] + ' ' + q[1] + 'L' + q[2] + ' ' + (i < 4 ? f(top(q[2])) : 74); });
    return [s + pa(d[1], 0, '#9aa3b5', .8) + pa(d[0], 0, '#d9dee8', 1.4) + pa(o, 0, '#e9edf4', 2), el(80, 79, 62, 3.5, '#ff5a3a', .22) + el(80, 78, 30, 1.6, '#ffb347', .3)];
  };
  // 42 メットライフ・スタジアム: 横に長い角ばった箱形・横じまの外壁が青と緑の光で照らされる・正面に大きな画面の柱・広い駐車場
  B.metlife = function () {
    var s = pg('4,74 4,35 13,26 147,26 156,35 156,74', '#39415a') + rc(13, 24.4, 134, 1.6, W, .85), k, y, i, c = ['', ''];
    for (k = 0; k < 10; k++) { y = 28.5 + k * 4.5; i = Math.max(0, 35 - y); s += rc(f(6 + i), y, f(74 - i), 2.6, '#3f9bff', f(.45 + k * .055)) + rc(80, y, f(74 - i), 2.6, '#3fe08a', f(.45 + k * .055)); }
    [26, 122].forEach(function (x) { s += rc(x, 20, 12, 54, D) + rc(x + 1.5, 23, 9, 17, NEON[0], .9) + rc(x + 1.5, 42, 9, 3, W, .7); });
    s += rc(62, 52, 36, 22, D) + rc(64, 55, 32, 19, '#fff8d0', .55) + pa('M72 55v19M80 55v19M88 55v19', 0, D, .8);
    for (k = 0; k < 16; k++) c[k % 2] += 'M' + (5 + k * 10) + ' ' + (77 + (k % 3) * 2) + 'h0';
    return [s, dotpath(c[0], '#ff5a5a', 1.4, .85) + dotpath(c[1], '#fff', 1.4, .8) + pa('M40 84V75M120 84V75', 0, M, .6) + dotpath('M40 75h0M120 75h0', '#fff8d0', 2.4)];
  };
  // 43 旧ウェンブリー: 白い2本の塔（丸い帽子・小さな冠・旗ざお）と白い長い正面・アーチ窓・うしろに客席の屋根
  B.wembleyold = function () {
    var wt = '#f3efe4', sh = '#cfc9b8', dk = '#2a2030', s = pg('0,52 8,34 152,34 160,52', '#596079') + rc(8, 32, 144, 2.4, '#cfd6e2') + rc(4, 50, 152, 24, wt) + rc(4, 48, 152, 3, sh), k, x;
    for (k = 0; k < 15; k++) { x = 12 + k * 10; if (Math.abs(x - 44) > 12 && Math.abs(x - 116) > 12 && Math.abs(x - 80) > 18) s += pa('M' + (x - 3) + ' 69v-9a3 3 0 0 1 6 0v9Z', dk) + rc(x - 2, 60, 4, 3.5, L, .6); }
    [44, 116].forEach(function (x) { s += rc(x - 9, 40, 18, 34, wt) + rc(x - 7, 24, 14, 18, wt) + rc(x + 4, 24, 3, 50, sh, .6) + rc(x - 9.5, 38.5, 19, 2, sh) + rc(x - 8, 22.5, 16, 2, sh) + pa('M' + (x - 6) + ' 22.5a6 6.5 0 0 1 12 0Z', wt) + rc(x - 8, 18.5, 2, 4, wt) + rc(x + 6, 18.5, 2, 4, wt) + rc(x - 1.5, 11.5, 3, 5, wt) + ln(x, 12, x, 5, W, .7) + ci(x, 5, .9, L) +
      pa('M' + (x - 2.5) + ' 36v-6a2.5 2.5 0 0 1 5 0v6Z', dk) + rc(x - 2, 46, 4, 9, dk) + rc(x - 2, 46, 4, 3, L, .6) + rc(x - 2, 60, 4, 9, dk); });
    return [s + pg('62,50 80,39 98,50', wt) + pg('67,49 80,41.5 93,49', sh) + rc(64, 50, 32, 24, wt) + pa('M71 74v-12a9 9 0 0 1 18 0v12Z', dk) + pa('M71 74v-12a9 9 0 0 1 18 0v12Z', L, 0, 0, .35), ''];
  };
  // 44 ウェンブリー: 屋根の上を大きくまたぐ白いアーチと、そこから屋根をつる細い線・ガラスの外壁・正面へのびる広い道
  B.wembley = function () {
    var ar = 'M10 52Q80 -38 150 52', s = pa(ar, 0, NEON[1], 7, .14), k, t, x, c = '';
    for (k = 1; k < 12; k++) { t = k / 12; x = 10 + 140 * t; c += 'M' + f(x) + ' ' + f(52 - 180 * t * (1 - t)) + 'L' + f(80 + (x - 80) * .72) + ' ' + f(44 + Math.abs(x - 80) * .05); }
    s += pa(c, 0, '#c3cad8', .5) + pa('M4 74L8 46Q80 36 152 46L156 74Z', '#4a546e') + pa('M8 46Q80 36 152 46L148 51Q80 42 12 51Z', '#dfe5ef') + pa('M6.6 57Q80 48 153.4 57', 0, '#8fd6f0', 1.6, .85) + pa('M5.6 64Q80 56 154.4 64', 0, '#8fd6f0', 1.2, .6);
    s += pa(ar, 0, '#ffffff', 2.8) + pa(ar, 0, '#9aa3b5', .5) + ci(80, 7, 1.2, '#ff4040') + rc(64, 62, 32, 12, '#0c0e15') + rc(64, 61, 32, 2, L, .8);
    return [s, pg('68,74 92,74 112,90 48,90', '#2c3046') + pa('M64 77V72M58 82V76M96 77V72M102 82V76', 0, M, .7) + dotpath('M64 72h0M58 76h0M96 72h0M102 76h0', '#fff8d0', 2.2)];
  };
  // 45 ローズボウル: 低く広いすり鉢を少し上から（中は長四角の芝）・うしろに雪をのせたとがった山なみ・正面のまん中に赤いバラの飾り（文字なし）
  B.rosebowl = function () {
    var s = pg('0,58 0,40 16,24 30,36 48,10 66,34 84,18 104,38 124,8 142,32 160,20 160,58', '#4b4f86') + pg('48,10 41,20 46,18 50,22 55,19', '#e7dff5', .8) + pg('124,8 117,18 122,16 126,20 131,18', '#e7dff5', .8) + hills('#2d3560', 50, 10, 8, 45) + trees('#16382c', 0, 160, 56, 14, 9);
    s += el(80, 52, 76, 16, '#e6dfcc') + el(80, 52, 71, 13.5, '#6f7890') + el(80, 52.5, 58, 9.5, '#8d93a6') + arcdots(80, 52, 64.5, 11.5, 34, 0, 2 * Math.PI, 1.1, W, .8) + pg('48,47 112,47 120,56 40,56', '#3f9a4a') + pg('48,47 56,47 49.5,56 40,56', '#b0273a') + pg('104,47 112,47 120,56 110.5,56', '#b0273a') + pa('M68 47L65 56M80 47V56M92 47L95 56', 0, W, .5, .7);
    s += pa('M4 52A76 16 0 0 0 156 52L152 74L8 74Z', '#e6dfcc') + pa('M4 52A76 16 0 0 0 156 52', 0, '#fff', 1.2) + arcdots(80, 52, 76, 16, 15, Math.PI * .08, Math.PI * .92, .8, L, .9) + rc(68, 55, 24, 19, '#f7f2e3') + rc(68, 55, 24, 1.4, '#c9bfa6');
    s += ci(80, 62, 5.6, '#d81e3a') + pa('M75.6 62a4.4 4.4 0 0 1 8.8 0M77.4 63.4a2.6 2.6 0 0 0 5.2 0M79 61.2a1.3 1.3 0 0 1 2.4 .6', 0, '#7d0f20', .9) + pg('74.5,66 69.5,65 72,69.5', '#3f9a5a') + pg('85.5,66 90.5,65 88,69.5', '#3f9a5a') + ln(80, 67.6, 80, 73, '#3f9a5a', 1.2);
    return [s, ''];
  };
  // 46 カンプ・ノウ: 3段に積み上がる巨大なすり鉢の客席（青・えんじ・青）・黄色の手すり・上に細い屋根・下は芝
  B.campnou = function () {
    var s = pa('M22 9Q80 19 138 9L138 5Q80 15 22 5Z', W) + pa('M0 11Q80 26 160 11L160 74L0 74Z', '#16305e'), k, j, x, y, t, col = ['#1d4f9c', '#a31545', '#1d4f9c'], g = ['', ''], ai = '';
    for (k = 0; k < 3; k++) { y = 9 + k * 19.5; s += pa('M-2 ' + y + 'Q80 ' + (y + 16) + ' 162 ' + y + 'L162 ' + (y + 17) + 'Q80 ' + (y + 33) + ' -2 ' + (y + 17) + 'Z', col[k]) + pa('M-2 ' + (y + 17) + 'Q80 ' + (y + 33) + ' 162 ' + (y + 17), 0, '#f2c230', .9);
      for (j = 0; j < 54; j++) { x = 3 + (j % 27) * 6 - (j > 26 ? 3 : 0); t = (x + 2) / 164; g[(j + k) % 2] += 'M' + x + ' ' + f(y + 32 * t * (1 - t) + (j > 26 ? 11.5 : 5)) + 'h0'; } }
    for (k = 1; k < 10; k++) { x = k * 16; t = (x + 2) / 164; ai += 'M' + x + ' ' + f(9 + 32 * t * (1 - t)) + 'L' + f(80 + (x - 80) * 1.06) + ' 73'; }
    s += pa(ai, 0, '#0c1630', .6, .6) + dotpath(g[0], '#ffffff', 1.5, .75) + dotpath(g[1], '#ffe45f', 1.5, .8) + pa('M40 9.6V13.8M80 12.4V17M120 9.6V13.8', 0, M, .6);
    return [s, pa('M0 77H160M80 72V90', 0, W, .5, .6) + w_oval(80, 81, 18, 3.5, W, .5, .6), '#2f8a45'];
  };
  // 47 メルボルン・クリケット・グラウンド: 円い客席と白い屋根の輪（内がわはガラス）・まるい芝・空へ高くのびる照明塔が6本・まわりは公園の木
  B.mcg = function () {
    var s = w_oak(5, 74, 8, '#1c5236') + w_oak(155, 74, 8, '#1c5236'), k, a, x, y, h, tw = ['', ''];
    for (k = 0; k < 6; k++) { a = (15 + k * 60) * Math.PI / 180; x = f(80 + 70 * Math.cos(a)); y = f(52 + 15 * Math.sin(a)); h = f(y - 35 - 9 * Math.sin(a));
      tw[Math.sin(a) < 0 ? 0 : 1] += pg(x + ',' + h + ' 60,56 100,56', '#fff8d0', .05) + ln(x, y, x, h, M, 1.3) + rc(f(x - 4.5), f(h - 6), 9, 6.5, D) + rc(f(x - 3.5), f(h - 5), 7, 4.5, '#fff8d0') + ci(x, f(h - 3), 7, '#fff8d0', .22); }
    s += tw[0] + el(80, 52, 70, 15, D2) + el(80, 53, 50, 8.5, '#3f9a4a') + rc(77, 52.2, 6, 1.6, '#e0cfa0') + w_oval(80, 51, 62, 11.5, '#eef1f6', 7) + w_oval(80, 51, 59.4, 8.9, '#7cc4e4', 1.6) + arcdots(80, 51, 65, 14.5, 30, 0, 2 * Math.PI, .7, L, .9);
    s += pa('M10 52A70 15 0 0 0 150 52L146 74L14 74Z', '#56607c') + pa('M10 52A70 15 0 0 0 150 52', 0, W, 1) + pa('M11 58A70 15 0 0 0 149 58', 0, '#9fd8ee', 1.2, .75) + w_oak(20, 76, 6, '#25683f') + w_oak(140, 76, 6, '#25683f');
    return [s + tw[1], ''];
  };
  // 48 ネブワース: 緑の丸い帽子の小さな塔がたくさん立つ古い館（左）と、広い野原に組んだ大きな野外ステージ（右）・木とテント
  B.knebworth = function () {
    var st = '#7a6c5c', s2 = '#5f5346', s = hills('#1b3a34', 56, 8, 8, 48) + w_oak(78, 72, 8, '#174a30'), k, cr = '';
    for (k = 0; k < 11; k++) cr += 'M' + (5 + k * 6) + ' 45h3.4';
    s += rc(4, 46, 66, 28, st) + pa(cr, 0, st, 2.4) + w_wins(9, 50, 8, 2, 7.4, 9, 3, 5, L, 2) + rc(34, 62, 6, 12, '#1c1410');
    [7, 22, 37, 52, 67].forEach(function (x, i) { var t = [28, 34, 22, 34, 28][i]; s += rc(x - 3, t, 6, 74 - t, s2) + pa('M' + (x - 3.6) + ' ' + t + 'q0 -5 3.6 -9q3.6 4 3.6 9Z', '#4f8a80') + ln(x, t - 9, x, t - 13, M, .6) + rc(x - 1, t + 4, 2, 4, L, .7); });
    s += rc(88, 30, 62, 44, D) + pa('M82 32Q119 12 156 32L156 36L82 36Z', M) + w_wins(92, 37, 10, 1, 6, 0, 2.2, 2, '#fff8d0', 1) + rc(96, 42, 46, 22, '#7b5cff') + pg('96,64 110,46 122,58 130,50 142,64', '#ff7ad1', .8) + ci(132, 47, 3, L) + rc(82, 36, 6, 38, D3) + rc(150, 36, 6, 38, D3) + rc(88, 67, 62, 3, M);
    return [s, pg('56,80 62,73 68,80', W, .9) + pg('70,81 75,75.5 80,81', L, .9) + pa('M0 78L160 76M0 82L160 81', 0, '#2f7a46', .8, .6), '#1f5a32'];
  };
  // 49 ナレンドラ・モディ・スタジアム: 世界最大級のまん丸の客席（だいだいと青）・輪の屋根に光の点がぐるりと並ぶ・外壁はV字の柱
  B.modi = function () {
    var s = el(80, 40, 78, 21, '#262c48') + w_oval(80, 41.5, 57, 12.5, '#ff9a3c', 5) + w_oval(80, 42.5, 49, 9.5, '#2f6fd0', 4) + el(80, 43.5, 44, 7, '#3f9a4a') + rc(76.5, 42.8, 7, 1.6, '#e6d6a8') + w_oval(80, 39.5, 69, 16.5, '#f4f6fa', 8), k, x, v = 'M8 74';
    function rim(x) { return 40 + 21 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 80) / 78, 2))); }
    for (k = 0; k < 19; k++) { x = 8 + k * 7.58; v += 'L' + f(x + 3.79) + ' ' + f(rim(x + 3.79) + 1.5) + 'L' + f(x + 7.58) + ' 74'; }
    s += pa('M2 40A78 21 0 0 0 158 40L153 74L7 74Z', '#3b3556') + pa('M2 40A78 21 0 0 0 158 40L153 74L7 74Z', '#ff9a3c', 0, 0, .18) + pa(v, 0, W, 1) + pa('M2 40A78 21 0 0 0 158 40', 0, '#fff', 1.4);
    return [s + arcdots(80, 39.5, 73, 20.5, 60, 0, 2 * Math.PI, 2, L, .28) + arcdots(80, 39.5, 73, 20.5, 60, 0, 2 * Math.PI, .8, '#fffbe0') + arcdots(80, 39.5, 65, 12.5, 44, 0, 2 * Math.PI, .7, '#fff'), ''];
  };
  // 50 マラカナン: 楕円の白い輪の屋根（放射状のひだ）・黄と青の客席・ななめの柱の外壁に緑と黄の光・うしろにリオの山の影（とがった峰と、丸いこぶの岩山へ渡るロープウェイ）・屋根のふちから立つ緑と黄と青の光のかんむり
  B.maracana = function () {
    var k, a, x, sp = '', co = '', ry = ['', '', ''], s = pa('M0 64L0 40Q12 38 20 28Q27 14 31 14Q36 15 41 28Q50 38 66 38Q84 38 92 30Q98 22 105 24Q110 25 113 20Q118 8 127 8Q137 9 141 24Q146 36 160 36L160 64Z', '#2c3270') + ln(104, 24, 122, 10.5, '#c3cad8', .4) + ci(112, 18, .9, L) + dotpath('M3 45h0M9 42h0M6 49h0M152 41h0M157 45h0M149 46h0', L, 1.1, .85);
    for (k = 0; k < 17; k++) { a = Math.PI * (1.06 + k * .055); ry[k % 3] += 'M' + f(80 + 74 * Math.cos(a)) + ' ' + f(50 + 17 * Math.sin(a)) + 'v-' + (11 + (k * 5) % 9); }
    s += pa(ry[0], 0, '#7dff9a', 1.4, .6) + pa(ry[1], 0, '#ffe45f', 1.4, .6) + pa(ry[2], 0, '#5fe3ff', 1.4, .6) + el(80, 50, 77, 17, '#232a4a') + w_oval(80, 51.5, 58, 9, '#ffd23a', 3.4) + w_oval(80, 52, 51.5, 6.6, '#2f6fd0', 3.2) + el(80, 52.5, 46, 5, '#3f9a4a') + w_oval(80, 49.5, 68, 12.5, '#ffffff', 9.5);
    for (k = 0; k < 36; k++) { a = k * Math.PI / 18; sp += 'M' + f(80 + 72.7 * Math.cos(a)) + ' ' + f(49.5 + 17.2 * Math.sin(a)) + 'L' + f(80 + 63.3 * Math.cos(a)) + ' ' + f(49.5 + 7.8 * Math.sin(a)); }
    for (k = 0; k < 24; k++) { x = 10 + k * 5.9; co += 'M' + f(x) + ' 74L' + f(x + 3) + ' ' + f(51 + 17 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 77) / 77, 2)))); }
    s += pa(sp, 0, '#aab4c8', .6) + pa('M3 50A77 17 0 0 0 157 50L152 74L8 74Z', '#39415f') + pa(co, 0, W, .9) + pa('M4 52.5A77 17 0 0 0 156 52.5', 0, '#7dff9a', 1.2, .85) + pa('M5.5 55.5A77 17 0 0 0 154.5 55.5', 0, '#ffe45f', 1.2, .85);
    return [s + arcdots(80, 49.5, 72.7, 17.2, 44, 0, 2 * Math.PI, 2, L, .3) + arcdots(80, 49.5, 72.7, 17.2, 44, 0, 2 * Math.PI, .8, '#fffbe0') + arcdots(80, 49.5, 63.3, 7.8, 32, 0, 2 * Math.PI, .7, '#fff'), el(80, 77, 62, 3, L, .2)];
  };

  // 花火（8本の筋と中心）。i が上がるほど数が増える
  function firework(x, y, r, c) { var d = '', k, a; for (k = 0; k < 8; k++) { a = k * Math.PI / 4 + .2; d += 'M' + f(x + r * .35 * Math.cos(a)) + ' ' + f(y + r * .35 * Math.sin(a)) + 'L' + f(x + r * Math.cos(a)) + ' ' + f(y + r * Math.sin(a)); } return pa(d, 0, c, 1.3) + ci(x, y, 1.4, c); }
  var FWP = [[18, 18, 10], [142, 14, 11], [34, 42, 8], [128, 44, 8], [80, 8, 9]];
  var LZT = [[6, 0], [154, 0], [28, -2], [132, -2], [54, -4], [106, -4]];
  var WFP = [[60, 20, 7], [104, 24, 7], [10, 34, 6], [150, 30, 6]];      // 海外の段で足す金色の花火の場所
  // 空の色。tm を渡すと対戦の枠用（0=昼 1=夕方 2=夜）。渡さないと今までの夜の絵（会場の道のり・ホーム）のまま
  function picSky(n, key, tm) {
    if (tm === 0) return ['hsl(' + (205 + (n * 7) % 14) + ',78%,52%)', 'hsl(' + (198 + (n * 5) % 12) + ',85%,84%)'];
    if (tm === 1) return ['hsl(' + (262 + (n * 9) % 24) + ',46%,30%)', 'hsl(' + (14 + (n * 7) % 22) + ',88%,64%)'];
    var dusk = tm !== 2 && (key === 'yaon' || key === 'tsumagoi');
    return ['hsl(' + (226 + (n * 11) % 50) + ',48%,' + (dusk ? 34 : 16) + '%)', dusk ? 'hsl(' + (18 + (n * 7) % 26) + ',78%,62%)' : 'hsl(' + (268 + (n * 17) % 70) + ',46%,34%)'];
  }
  V.pic = function (name, i, tm) {
    var n = Math.max(0, Math.min(49, i || 0)), gg = Math.min(29, n), wd = Math.max(0, n - 29), key = String(name || 'shelter').split(':')[0], id = 'vp' + n + key + (tm === undefined ? '' : 't' + tm), h = '', k, x, r = rng(31 + n * 7);      // 12/23: 50段まで（gg = 今までの飾りの坂・30段目で頭打ち／wd = 海外の段の深さ 1〜20）      // 同じ画面に昼・夕・夜の3枚が並ぶので、色の名前（id）に時間を入れて混ざらないようにする
    var sk = picSky(n, key, tm), top = sk[0], bot = sk[1], day = tm === 0;
    var fn = B[key] || B.shelter, res = fn(n), back = res[0], front = res[1] || '', gcol = res[2] || '#12141d';
    h += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + top + '"/><stop offset="1" stop-color="' + bot + '"/></linearGradient>' +
      '<radialGradient id="g' + id + '"><stop offset="0" stop-color="#ffd890" stop-opacity="1"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient></defs><rect width="160" height="90" fill="url(#' + id + ')"/>';
    if (!day) for (k = 0; k < 9; k++) h += ci((k * 37 + n * 13) % 156 + 2, (k * 23 + n * 7) % 30 + 3, .8, '#fff', .7);      // 星は夕方と夜だけ
    // うしろの光: 上の段ほど大きく明るい
    if (n > 3) h += el(80, 58, 36 + gg * 2.6, 20 + gg * 1.2, 'url(#g' + id + ')', f(.1 + gg * .011));
    // スポットライトの筋（段が上がるほど増える）
    for (k = 0; k < Math.min(8, 1 + Math.floor(n / 4)); k++) { x = 80 + (k - (Math.min(8, 1 + Math.floor(n / 4)) - 1) / 2) * 18; h += pg(f(x * .55 + 36) + ',66 ' + f(x - 9 + (x - 80) * .6) + ',-2 ' + f(x + 9 + (x - 80) * .6) + ',-2', NEON[k % 5], f(.08 + gg * .002)); }
    // 海外の段: 両はしから空へ交わる白いサーチライト（段が深いほど本数が増える）と、金色の花火
    if (wd) { for (k = 0; k < Math.min(3, 1 + Math.floor(wd / 7)); k++) { h += pg('0,74 ' + f(96 + k * 22) + ',-2 ' + f(108 + k * 22) + ',-2', '#ffffff', .07) + pg('160,74 ' + f(64 - k * 22) + ',-2 ' + f(52 - k * 22) + ',-2', '#ffffff', .07); }
      for (k = 0; k < Math.min(4, 1 + Math.floor(wd / 5)); k++) h += firework(WFP[k][0], WFP[k][1], WFP[k][2], L); }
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
    // 海外の段は金のふちを二重に。50段目（頂点）だけ虹色のふち
    if (wd) h += '<rect x="2.6" y="2.6" width="154.8" height="84.8" fill="none" stroke="' + (n >= 49 ? 'url(#rb' + id + ')' : '#fff3c4') + '" stroke-width="' + (n >= 49 ? 1.6 : .7) + '" opacity="' + (n >= 49 ? 1 : .7) + '"/>' + (n >= 49 ? '<defs><linearGradient id="rb' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5fa8"/><stop offset=".25" stop-color="#ffe45f"/><stop offset=".5" stop-color="#7dff9a"/><stop offset=".75" stop-color="#5fe3ff"/><stop offset="1" stop-color="#c79bff"/></linearGradient></defs>' : '');
    if (day) h += rc(0, 0, 160, 90, '#cfe8ff', .16);      // 昼は建物を少し明るく（夜の絵のままだと昼に見えない）
    return '<svg class="vpic" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">' + h + '</svg>';
  };

  // ===== 対戦の枠の絵（12/06 夜 内田さん「会場が上がるごとに絵も変わると楽しい。赤い枠の相手は、すごい所で戦っている感じに」）=====
  // 会場ごとに描いた小さな絵（V.pic）を、昼・夕方・夜の色で枠のまん中に置き、上の空と下のお客さんをつなげる。
  // 上の会場ほど、空の光・花火・お客さんのペンライトが増える（同じ絵が2つの会場に出ない）。
  // name = 会場の絵の名前（V.picOf の値）、i = 会場ランク（0〜49）、t = 0昼 1夕方 2夜
  V.stage = function (name, i, t) {
    var n = Math.max(0, Math.min(49, i || 0)), g = Math.min(29, n), wd = Math.max(0, n - 29), key = String(name || 'shelter'), sk = picSky(n, key, t), r = rng(300 + n * 13 + t), h = '', k, y0 = 205, ph = 135;      // パソコンの横長の枠では上の方が「お題」の箱にかくれるので、建物を少し下に置く
    h += '<svg class="vsvg" viewBox="0 0 240 560" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' + defs(t, 'st' + n + t);
    h += rc(0, 0, 240, y0 + 2, sk[0]);      // 上の空は、絵の空のいちばん上の色でつなぐ
    if (t) for (k = 0; k < 18 + n; k++) h += ci(f(r() * 240), f(r() * (y0 - 6)), f(.5 + r() * .9), '#fff', f(.35 + r() * .5));
    else h += '<g fill="#fff" opacity=".85"><ellipse cx="54" cy="70" rx="30" ry="8"/><ellipse cx="72" cy="63" rx="19" ry="8"/><ellipse cx="176" cy="112" rx="24" ry="6"/></g>';
    // 上の会場ほど、空へ伸びる光の筋と花火が増える（小さい会場は光1本・花火なし）
    var nb = Math.min(10, 1 + Math.floor(n / 3));
    for (k = 0; k < nb; k++) { var bx = 120 + (k - (nb - 1) / 2) * 22; h += pg(f(bx * .5 + 60) + ',' + (y0 + 40) + ' ' + f(bx - 10 + (bx - 120) * .9) + ',0 ' + f(bx + 10 + (bx - 120) * .9) + ',0', t ? NEON[k % 5] : '#ffffff', f([.10, .14, .17][t] + g * .003)); }
    if (n >= 9 && t) for (k = 0; k < Math.min(7, 1 + Math.floor((n - 9) / 3)); k++) h += '<g transform="translate(' + f(18 + r() * 204) + ' ' + f(30 + r() * (y0 - 60)) + ') scale(' + f(1.4 + r() * 1.4) + ')">' + firework(0, 0, 10, NEON[k % 5]) + '</g>';
    h += V.pic(key, n, t).replace('<svg class="vpic" viewBox', '<svg x="0" y="' + y0 + '" width="240" height="' + ph + '" viewBox');
    // 下のお客さん。上の会場ほどペンライトが多い（crowd の手を上げる割合を会場ランクで足す）
    h += crowd(t, y0 + ph - 10, 40 + n, Math.min(.35, n * .012), n <= 0 ? .22 : (n <= 2 ? .45 : (n <= 5 ? .75 : 0)));
    h += '<rect width="240" height="560" fill="url(#vd' + t + ')"/><defs><linearGradient id="vd' + t + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>';
    if (n >= 26) h += '<rect x="1" y="1" width="238" height="558" fill="none" stroke="' + L + '" stroke-width="2" opacity=".55"/>';
    if (wd) h += '<rect x="5" y="5" width="230" height="550" fill="none" stroke="#fff3c4" stroke-width="1" opacity="' + (n >= 49 ? .9 : .5) + '"/>';      // 海外の段は金のふちを二重に      // いちばん上の段は金のふち
    return h + '</svg>';
  };
  root.Venue = V;
})(typeof window !== 'undefined' ? window : globalThis);
