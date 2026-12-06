/* 袋（パック）の絵の案。4つの型 × 4つの年代。
   12/04 内田さん「いまの袋は味気ない。他のカードゲームの袋を調べて考え直して。ロゴは少し下・年代の数字は大きくポップに・キエルちゃんがテープを持つ」。
   下調べ = outputs/hit_song_cards/pack_design_study_v1.md（主役の絵を大きく・はみ出させる・後ろに光と柄・年代で地の色を変える・枚数は丸いシール）。
   使い方: PackPlans.svg('A'〜'D', pack, 絵の置き場)   pack = window.PACKS の1つ
   どの案でも同じ所: 上と下のギザギザ・切り取り線・ロゴ・枚数のシール。ちがう所: 主役の置き方と地の柄。 */
(function (root) {
  'use strict';
  var W = 210, H = 360;

  // 年代ごとの色と言葉。c = [暗い地, 地の色2, 差し色1, 差し色2, 差し色3]
  var ERA = {
    '80a': { big: '80', small: '年代', en: "80's HITS", c: ['#140a35', '#5a1a8a', '#ff2bd6', '#00e5ff', '#ffe600'] },
    '90a': { big: '90', small: '年代', en: "90's HITS", c: ['#0f3d6e', '#00a896', '#ff4f79', '#ffd166', '#2f80ed'] },
    '00a': { big: '2000', small: '年代', en: "2000's HITS", c: ['#1f2937', '#5b6f8f', '#ff3b8b', '#bde0fe', '#e8ecf4'] },
    // 12/05 2000年から今を、年代ごとに3つの袋に分けた。2010年代・2020年代は、2000年代の柄と絵で色を変える
    '10a': { big: '2010', small: '年代', en: "2010's HITS", c: ['#0c2a30', '#2f8f8f', '#7dffcf', '#ffb3de', '#e8ecf4'] },
    '20a': { big: '2020', small: '年代', en: "2020's HITS", c: ['#1a1040', '#6a3fd0', '#ff7ad9', '#9fe3ff', '#fff3a8'] },
    'ww':  { big: '洋楽', small: '〜90年代', en: 'WORLD HITS', c: ['#0b0f2e', '#1b2a6b', '#ffd60a', '#ff7a3c', '#9fe3ff'] },
    'ww2': { big: '洋楽', small: '2000年〜', en: 'WORLD HITS 2000-', c: ['#2e0b0b', '#7a1b2a', '#ffd60a', '#ff7a3c', '#ffe9a0'] },   // 12/05 洋楽を年で2つに分けた
    'mix': { big: 'MIX', small: 'ぜんぶ', en: 'ALL TIME MIX', c: ['#2b1a05', '#8a5a00', '#ffd95a', '#ff7ad9', '#7dffcf'] },      // ミックス（金色の袋）
    'sho': { big: '昭和', small: 'の名曲', en: 'SHOWA HITS', c: ['#4a0f0c', '#b3261e', '#ffd95a', '#ff8c42', '#fff3d6'] },
    // 第2弾: 同じ年代の柄で、色を変える。袋に「第2弾」の札を付ける
    '80b': { big: '80', small: '年代', en: "80's HITS 2", vol: 2, c: ['#061433', '#0e5a8a', '#00e5ff', '#ff2bd6', '#ffe600'] },
    '90b': { big: '90', small: '年代', en: "90's HITS 2", vol: 2, c: ['#6e1f4f', '#ff8c42', '#00c2a8', '#ffd166', '#ff4f79'] },
    '00b': { big: '2000', small: '年代〜', en: "2000's HITS 2", vol: 2, c: ['#102a2a', '#3f8f8f', '#7dffcf', '#ffb3de', '#e8ecf4'] },
    'wwb': { big: '洋楽', small: 'ヒット', en: 'WORLD HITS 2', vol: 2, c: ['#2e0b0b', '#7a1b2a', '#ffd60a', '#ff7a3c', '#ffe9a0'] }
  };

  function zig(y, dir) { var d = 'M0 ' + y; for (var x = 0; x < W; x += 14) d += ' l7 ' + (dir * 6) + ' l7 ' + (-dir * 6); return d; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function star(x, y, r, c) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + r + ')" d="M0-10 L2.6-2.6 10 0 2.6 2.6 0 10 -2.6 2.6 -10 0 -2.6-2.6Z" fill="' + c + '"/>'; }
  // ふち取りした太い字（下に影つき）。size=字の大きさ
  function pop(txt, x, y, size, fill, o) {
    o = o || {};
    var a = ' class="fpop" x="' + x + '" y="' + y + '" text-anchor="' + (o.anchor || 'middle') + '" font-size="' + size + '"' + (o.ls ? ' letter-spacing="' + o.ls + '"' : '');
    return '<text' + a + ' stroke="' + (o.sh || '#1b1436') + '" stroke-width="' + (size * 0.26) + '" stroke-linejoin="round" fill="' + (o.sh || '#1b1436') + '" transform="translate(' + (size * 0.05) + ' ' + (size * 0.07) + ')">' + esc(txt) + '</text>' +
      '<text' + a + ' stroke="#1b1436" stroke-width="' + (size * 0.22) + '" stroke-linejoin="round" fill="#1b1436">' + esc(txt) + '</text>' +
      '<text' + a + ' stroke="#ffffff" stroke-width="' + (size * 0.1) + '" stroke-linejoin="round" fill="#ffffff">' + esc(txt) + '</text>' +
      '<text' + a + ' fill="' + fill + '">' + esc(txt) + '</text>';
  }
  // 年代の柄（地の上に敷く）
  var BASE = { 'mix': '80a', '80b': '80a', '90b': '90a', '00b': '00a', 'wwb': 'ww', 'sho': 'ww', '10a': '00a', '20a': '00a', 'ww2': 'ww' };       // 第2弾の袋は、同じ年代の第1弾の柄とキエルちゃんの絵を使う
  function pattern(id, e, uid) {
    var c = e.c, h = '';
    if (id === '80a') {          // 奥へ伸びる格子と、しまの夕日
      h += '<circle cx="105" cy="205" r="78" fill="url(#sun' + uid + ')"/>';
      for (var i = 0; i < 5; i++) h += '<rect x="20" y="' + (212 + i * 13) + '" width="170" height="' + (3 + i * 1.3) + '" fill="' + c[0] + '"/>';
      h += '<g stroke="' + c[2] + '" stroke-width="1.2" opacity=".85">';
      for (var x = -6; x <= 6; x++) h += '<path d="M105 262 L' + (105 + x * 46) + ' 360"/>';
      [268, 277, 290, 308, 334].forEach(function (y) { h += '<path d="M0 ' + y + ' H210"/>'; });
      h += '</g><rect x="0" y="262" width="210" height="1.6" fill="' + c[3] + '"/>';
    } else if (id === '90a') {   // 三角・丸・ジグザグを散らす
      var sh = [[24, 70, 0], [182, 92, 1], [30, 200, 2], [186, 220, 0], [22, 318, 1], [176, 316, 2], [104, 60, 2], [150, 150, 1], [60, 262, 0]];
      sh.forEach(function (q, i) {
        var col = [c[2], c[3], c[4], '#ffffff'][i % 4];
        if (q[2] === 0) h += '<path d="M' + q[0] + ' ' + (q[1] - 11) + ' l11 20 h-22z" fill="' + col + '" transform="rotate(' + (i * 37) + ' ' + q[0] + ' ' + q[1] + ')"/>';
        else if (q[2] === 1) h += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="9" fill="none" stroke="' + col + '" stroke-width="4"/>';
        else h += '<path d="M' + (q[0] - 16) + ' ' + q[1] + ' l6-7 l6 7 l6-7 l6 7 l6-7" fill="none" stroke="' + col + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>';
      });
      h += '<g fill="#ffffff" opacity=".28">'; for (var a = 0; a < 40; a++) h += '<circle cx="' + (12 + (a % 8) * 26) + '" cy="' + (52 + Math.floor(a / 8) * 62 + (a % 2) * 13) + '" r="1.6"/>'; h += '</g>';
    } else if (id === '00a') {   // つやのある玉と、斜めの光
      [[40, 96, 30], [176, 130, 22], [34, 250, 20], [180, 286, 34], [112, 196, 46]].forEach(function (q) {
        h += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="url(#orb' + uid + ')" opacity=".6"/><ellipse cx="' + (q[0] - q[2] * 0.3) + '" cy="' + (q[1] - q[2] * 0.42) + '" rx="' + (q[2] * 0.38) + '" ry="' + (q[2] * 0.2) + '" fill="#fff" opacity=".7"/>';
      });
      h += '<path d="M-20 150 L230 60 L230 96 L-20 186Z" fill="#fff" opacity=".16"/><path d="M-20 300 L230 210 L230 222 L-20 312Z" fill="#fff" opacity=".12"/>';
    } else {                     // ステージの光と星
      h += '<path d="M40 40 L-30 360 H90Z" fill="' + c[4] + '" opacity=".14"/><path d="M170 40 L120 360 H240Z" fill="' + c[2] + '" opacity=".14"/><path d="M105 40 L50 360 H160Z" fill="#fff" opacity=".08"/>';
      [[24, 78, 0.8], [188, 66, 1], [34, 300, 0.7], [182, 250, 0.9], [150, 110, 0.5], [60, 150, 0.5], [104, 330, 0.6], [14, 200, 0.5], [198, 170, 0.6]].forEach(function (q, i) { h += star(q[0], q[1], q[2], i % 2 ? c[2] : '#fff6cf'); });
    }
    return h;
  }
  // 後ろの光の筋
  function rays(cx, cy, r, col, op) {
    var h = '<g opacity="' + op + '">';
    for (var i = 0; i < 16; i++) { var a = i * 22.5 * Math.PI / 180, b = (i * 22.5 + 10) * Math.PI / 180; h += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1) + ' L' + (cx + Math.cos(b) * r).toFixed(1) + ' ' + (cy + Math.sin(b) * r).toFixed(1) + 'Z" fill="' + col + '"/>'; }
    return h + '</g>';
  }
  function sticker(x, y, c) {      // 枚数の丸いシール
    return '<g transform="translate(' + x + ' ' + y + ') rotate(10)"><circle r="21" fill="#1b1436"/><circle r="19" fill="' + c + '"/><circle r="19" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="2 2.5"/>' +
      '<text class="fpop" x="0" y="3" text-anchor="middle" font-size="19" fill="#1b1436">5</text><text class="frnd" x="0" y="13" text-anchor="middle" font-size="7" font-weight="900" fill="#1b1436">枚入り</text></g>';
  }
  // 年代の名前（大きい数字＋小さい字）。sz=大きい字の大きさ
  function eraName(e, x, y, sz, col, rot) {
    var big = e.big, wide = big.length >= 4, s = wide ? sz * 0.62 : sz, bw = s * (/[0-9]/.test(big) ? 0.62 : 1.0) * big.length;
    // 4けたの年（2000・2010・2020）: 「80」「90」と同じ大きさで見せるために、前の2けた（20）を小さく左上に、後ろの2けたを大きく描く（12/05 内田さん「2000年代の字が小さい」）
    if (/^[0-9]{4}$/.test(big)) {
      var pre = big.slice(0, 2), mn = big.slice(2), ps = sz * 0.42, pw = ps * 0.8 * 2, mw = sz * 0.8 * 2, xm = x + sz * 0.16;      // 字の幅は大きさの約0.8倍（太い字とふち取りの分）
      return '<g transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')">' + pop(pre, xm - mw / 2 - pw / 2 + 3, y - sz * 0.36, ps, col) + pop(mn, xm, y, sz, col) + pop(e.small, xm + mw / 2 - sz * 0.02, y - sz * 0.02, Math.max(13, sz * 0.34), '#ffffff', { anchor: 'start' }) + '</g>';
    }
    return '<g transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')">' + pop(big, x - s * 0.34, y, s, col) + pop(e.small, x + bw / 2 - s * 0.02, y - s * 0.02, Math.max(13, s * 0.34), '#ffffff', { anchor: 'start' }) + '</g>';
  }
  function kieru(pack, base, x, y, w, rot) {
    return '<image href="' + base + 'kieru_' + (BASE[pack.id] || pack.id) + '.png" x="' + x + '" y="' + y + '" width="' + w + '" height="' + (w * 720 / 677) + '"' + (rot ? ' transform="rotate(' + rot + ' ' + (x + w / 2) + ' ' + (y + w / 2) + ')"' : '') + '/>';
  }
  function logo(x, y, w) { return '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + (w * 168 / 332) + '" viewBox="-16 0 332 168" style="overflow:visible">' + root.App.logo().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg>'; }

  var P = {};
  P.names = { A: 'キエルちゃんが主役', B: '数字が主役', C: '年代の柄とまるい窓', D: 'ロゴが主役・ななめ分け' };
  P.svg = function (plan, pack, base) {
    base = base || 'img/';
    var bid = BASE[pack.id] || pack.id, e = ERA[pack.id] || ERA[bid], c = e.c, uid = plan + pack.id, body = '';
    var defs = '<defs><linearGradient id="bg' + uid + '" x1="0" y1="0" x2="' + (plan === 'D' ? 1 : 0.5) + '" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>' +
      '<linearGradient id="sun' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[4] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient>' +
      '<radialGradient id="orb' + uid + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="' + c[3] + '"/><stop offset="1" stop-color="' + c[1] + '"/></radialGradient>' +
      '<linearGradient id="foil' + uid + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98a22"/><stop offset=".3" stop-color="#fff3c0"/><stop offset=".55" stop-color="#d4a437"/><stop offset=".8" stop-color="#fff6cf"/><stop offset="1" stop-color="#a87a17"/></linearGradient>' +
      '<linearGradient id="sh' + uid + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".12" stop-color="#fff" stop-opacity=".12"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>' +
      '<clipPath id="cp' + uid + '"><path d="' + zig(8, -1) + ' L210 ' + (H - 8) + ' ' + zig(H - 8, 1).replace('M0 ' + (H - 8), '').replace(/l7 6 l7 -6/g, 'l-7 6 l-7 -6') + ' Z"/></clipPath>' +
      '<clipPath id="win' + uid + '"><circle cx="105" cy="222" r="74"/></clipPath></defs>';
    var bg = '<rect width="210" height="360" fill="url(#bg' + uid + ')"/>';

    if (plan === 'A') {          // キエルちゃんが主役: 袋の半分より大きく・帯にはみ出す・後ろに光の筋
      body = bg + pattern(bid, e, uid) + rays(112, 226, 190, bid === '00a' ? '#ffffff' : c[4], 0.16) +
        '<g transform="rotate(-6 105 310)"><rect x="-20" y="286" width="250" height="52" fill="#1b1436"/><rect x="-20" y="289" width="250" height="46" fill="url(#foil' + uid + ')"/></g>' +
        kieru(pack, base, 30, 128, 186, 0) +
        '<g class="glint" transform="translate(62 172)"><path d="M0-26 L4.5-4.5 26 0 4.5 4.5 0 26 -4.5 4.5 -26 0 -4.5-4.5Z" fill="#fff"/></g><g class="glint g2" transform="translate(96 214)"><path d="M0-13 L2.4-2.4 13 0 2.4 2.4 0 13 -2.4 2.4 -13 0 -2.4-2.4Z" fill="#fff6cf"/></g>' +
        eraName(e, 74, 334, 50, c[2], -6) + logo(4, 44, 202) + sticker(180, 286, c[4] === '#e8ecf4' ? c[3] : c[4]);
    } else if (plan === 'B') {   // 数字が主役: とても大きい数字。キエルちゃんは右下からのぞく
      var big = e.big, wide = big.length >= 4, sz = bid === 'ww' ? 80 : (wide ? 62 : 108);
      body = bg + pattern(bid, e, uid) + rays(105, 215, 200, c[3], 0.13) +
        '<g transform="rotate(-7 105 215)">' + pop(big, 105, 215 + sz * 0.34, sz, c[4] === '#e8ecf4' ? c[2] : c[4]) +
        '<g transform="translate(62 ' + (215 + sz * 0.34 + 32) + ')"><rect x="-58" y="-19" width="116" height="30" rx="15" fill="#1b1436"/><rect x="-55" y="-16" width="110" height="24" rx="12" fill="' + c[2] + '"/><text class="fpop" x="0" y="3" text-anchor="middle" font-size="17" fill="#fff">' + esc(e.small) + '</text></g></g>' +
        kieru(pack, base, 100, 236, 116, 6) + logo(8, 42, 194) + sticker(30, 326, c[3]);
    } else if (plan === 'C') {   // 年代の柄とまるい窓: まるい窓の中にキエルちゃん。下に金の帯
      body = bg + pattern(bid, e, uid) +
        '<circle cx="105" cy="222" r="80" fill="#1b1436"/><circle cx="105" cy="222" r="77" fill="url(#foil' + uid + ')"/><circle cx="105" cy="222" r="72" fill="' + c[1] + '"/>' +
        '<g clip-path="url(#win' + uid + ')"><circle cx="105" cy="222" r="74" fill="url(#sun' + uid + ')" opacity=".9"/>' + rays(105, 240, 120, '#ffffff', 0.25) + kieru(pack, base, 22, 142, 176, 0) + '</g>' +
        '<g transform="rotate(-4 105 314)"><rect x="-10" y="290" width="230" height="46" fill="#1b1436"/><rect x="-10" y="293" width="230" height="40" fill="url(#foil' + uid + ')"/>' +
        '<text class="fpop" x="105" y="322" text-anchor="middle" font-size="27" stroke="#fff" stroke-width="5" stroke-linejoin="round" fill="#fff">' + esc(e.big + e.small) + '</text><text class="fpop" x="105" y="322" text-anchor="middle" font-size="27" fill="' + c[0] + '">' + esc(e.big + e.small) + '</text></g>' +
        logo(6, 42, 198) + sticker(184, 150, c[2] === '#ffd60a' ? c[4] : c[4] === '#e8ecf4' ? c[3] : c[4]);
    } else {                     // ロゴが主役・ななめ分け: 地を2色に斜めに分け、ロゴを大きく。年代は右上の札、キエルちゃんは左下
      body = '<rect width="210" height="360" fill="' + c[1] + '"/><path d="M0 0 H210 V150 L0 250Z" fill="' + c[0] + '"/><path d="M0 250 L210 150 V164 L0 264Z" fill="' + c[2] + '"/><path d="M0 268 L210 168 V174 L0 274Z" fill="' + c[3] + '"/>' +
        '<g opacity=".55">' + pattern(bid, e, uid) + '</g>' +
        kieru(pack, base, -6, 196, 150, -4) +
        '<g transform="translate(148 292) rotate(-9)"><rect x="-58" y="-34" width="116" height="62" rx="10" fill="#1b1436"/><rect x="-55" y="-31" width="110" height="56" rx="8" fill="url(#foil' + uid + ')"/>' +
        '<text class="fpop" x="0" y="' + (e.big.length >= 4 ? 4 : 8) + '" text-anchor="middle" font-size="' + (e.big.length >= 4 ? 30 : 42) + '" fill="' + c[0] + '">' + esc(e.big) + '</text><text class="frnd" x="0" y="21" text-anchor="middle" font-size="11" font-weight="900" fill="#1b1436" letter-spacing="2">' + esc(e.small) + '</text></g>' +
        '<g transform="rotate(-8 105 120)">' + logo(-2, 62, 214) + '</g>' +
        '<text class="frnd" x="105" y="196" text-anchor="middle" font-size="10" font-weight="900" fill="#fff" letter-spacing="3" opacity=".9" transform="rotate(-8 105 196)">' + esc(e.en) + '</text>' + sticker(182, 226, c[4] === '#e8ecf4' ? c[3] : c[4]);
    }
    return '<svg viewBox="0 0 210 360" xmlns="http://www.w3.org/2000/svg">' + defs + '<g clip-path="url(#cp' + uid + ')">' + body +
      '<rect x="0" y="0" width="210" height="34" fill="' + c[0] + '" opacity=".88"/><path d="M0 34 H210" stroke="#fff6cf" stroke-width="1.4" stroke-dasharray="5 4"/>' +
      '<text class="frnd" x="105" y="26" text-anchor="middle" font-size="10.5" font-weight="900" fill="#fff6cf" letter-spacing="4">♪ OSHI FES ♪</text>' +
      (e.vol ? '<g transform="translate(42 37) rotate(-8) scale(1.15)"><rect x="-30" y="-13" width="60" height="24" rx="12" fill="#1b1436"/><rect x="-27.5" y="-10.5" width="55" height="19" rx="9.5" fill="#ff3b6b"/><text class="fpop" x="0" y="4" text-anchor="middle" font-size="12.5" fill="#fff">第' + e.vol + '弾</text></g>' : '') +
      '<rect width="210" height="360" fill="url(#sh' + uid + ')"/></g></svg>';
  };
  root.PackPlans = P;
})(window);
