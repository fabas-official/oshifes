/* カードを描く（表・裏・小さい札・まだ持っていない札）。
   絵はすべてプログラムの決まりで描く＝曲ごとに描き分けない。入れ物（カセット・スマホ・レコード・CD）の関数は見本ページと同じもの。
   own = { stack: 重ねた回数(0〜3), oshi: 推し札か, plus: 推しの上乗せ, first: 初めて引いた日 } */
(function (root) {
  'use strict';
  var R = root.RULES, TR = root.TRAITS, E = root.Engine;
  var C = {};
  // 録画用の画面（12/10 内田さん「足して」）: アドレスに ?rec=1 を付けた時だけ、裏の Apple Music の再生枠（CDジャケットの写真・本物の曲）を出さず、
  // 自作の入れ物の絵と曲名・歌手名・年だけにする。動画に本物の曲とジャケットが映らないようにするため。?rec=0 で元に戻る（同じタブの間は覚える）
  var REC = false;
  try {
    var qs = root.location ? root.location.search : '';
    if (/[?&]rec=1(&|$)/.test(qs)) root.sessionStorage.setItem('oshifes_rec', '1');
    else if (/[?&]rec=0(&|$)/.test(qs)) root.sessionStorage.removeItem('oshifes_rec');
    REC = root.sessionStorage.getItem('oshifes_rec') === '1';
  } catch (e) { REC = /[?&]rec=1(&|$)/.test((root.location && root.location.search) || ''); }   // 保存が使えない時はアドレスだけで決める
  C.REC = REC;

  function ic(p) { return '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" stroke="none">' + p + '</svg>'; }
  // 種類の色（m=主の色 l=明るい色 d=濃い色）と印
  C.KIND = {
    heart: { m: '#c2416e', l: '#fde8f0', d: '#6d1d3c', ic: ic('<path d="M12 21s-7.5-4.9-9.7-9.3C.7 8.3 2.6 4.5 6.3 4.5c2.2 0 3.9 1.2 5.7 3.3 1.8-2.1 3.5-3.3 5.7-3.3 3.7 0 5.6 3.8 4 7.2C19.5 16.1 12 21 12 21z"/>') },
    drop:  { m: '#2f6fb5', l: '#e4f0fb', d: '#153a66', ic: ic('<path d="M12 2.5c3.2 4.3 6.5 7.9 6.5 11.7a6.5 6.5 0 0 1-13 0C5.5 10.4 8.8 6.8 12 2.5z"/>') },
    mega:  { m: '#3f8a3a', l: '#e6f4e1', d: '#1f4a1c', ic: ic('<path d="M3 9.5h3.5L14 5v14l-7.5-4.5H3z"/><path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>') },
    flame: { m: '#d9771f', l: '#fdeedd', d: '#6e3a09', ic: ic('<path d="M12 2c1 3.5 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.8 2.2-5 .3 1.6 1 2.6 2 3 .2-3-.2-6 1.3-9z"/>') }
  };
  // 文の中に置く小さい印（「[heart] の札は…」の [heart] がこれに置きかわる）
  C.kindIcon = function (k) { var t = C.KIND[k]; return '<span class="ki" style="background:' + t.m + '">' + t.ic + '</span>'; };
  C.marks = function (text) { return text.replace(/\[(heart|drop|mega|flame)\]/g, function (_, k) { return C.kindIcon(k); }); };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  C.esc = esc;

  // ---- 曲名を入れ物のラベルに収める（長い時は2行・それでも入らない時だけ字を小さく） ----
  // 字の幅の見つもり（1 = 全角1字）。12/05 夕方: 太い M・W は広く、I は細く数える（大きい字にした時に丸い盤からはみ出さないように）
  function chW(ch) {
    var c = ch.charCodeAt(0);
    if (c >= 0x80) return c >= 0xFF61 && c <= 0xFF9F ? 0.5 : 1;
    if (ch === ' ') return 0.32;
    if (/[MW]/.test(ch)) return 0.92;
    if (ch === 'I') return 0.4;
    if (/[A-Z]/.test(ch)) return 0.72;
    if (/[mw]/.test(ch)) return 0.88;
    if (/[0-9]/.test(ch)) return 0.6;
    return 0.56;
  }
  function strW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += chW(s[i]); return w; }
  // 字の種類（区切る場所を選ぶのに使う）: k=カタカナ h=ひらがな j=漢字 a=英字 n=数字 s=空白 p=記号
  function chK(ch) {
    if (/[\u30A1-\u30FA\u30FC\u30FB]/.test(ch)) return 'k';
    if (/[\u3041-\u309F]/.test(ch)) return 'h';
    if (/[\u4E00-\u9FFF\u3005]/.test(ch)) return 'j';
    if (/[A-Za-z']/.test(ch)) return 'a';
    if (/[0-9]/.test(ch)) return 'n';
    if (/\s/.test(ch)) return 's';
    return 'p';
  }
  // 2行に分ける場所の「わるさ」（小さいほどよい）。12/05 夕方 内田さん「ギザギザハー／トの子守唄 ではなく ギザギザハートの／子守唄」
  //   言葉の途中（カタカナ・英字・数字の続き）では切らない／「の・を・に…」の後ろ（次の言葉の頭）で切るのがいちばんよい／助詞の前では切らない
  function cutCost(t, i) {
    var p = t[i - 1], q = t[i], a = chK(p), b = chK(q);
    if (/[ー。、．，）」』】!！?？ゃゅょっァィゥェォャュョッ〜～・]/.test(q) || /[（「『【]/.test(p)) return 0.9;
    if (a === 's' || b === 's' || /[〜～\-－・、。!！?？)）」』】]/.test(p) || /[(（「『【]/.test(q)) return -0.25;
    if (a === b && (a === 'k' || a === 'a' || a === 'n')) return 0.7;
    if (a === 'h' && b !== 'h') return -0.2;
    if (a !== 'h' && b === 'h') return 0.3;
    if (a === 'h' && b === 'h') return /[のをにはがでとへもや]/.test(p) ? 0.02 : 0.2;
    if (a === 'j' && b === 'j') return 0.15;
    return -0.1;
  }
  function fit(title, maxW, size, minSize) {
    if (strW(title) * size <= maxW) return { lines: [title], size: size };
    var best = null, total = strW(title);
    for (var i = 1; i < title.length; i++) {
      var a = title.slice(0, i).trim(), b = title.slice(i).trim(); if (!a || !b) continue;
      var w = Math.max(strW(a), strW(b)), score = w / total + cutCost(title, i);
      if (!best || score < best.score) best = { score: score, a: a, b: b, w: w };
    }
    // よい切れ目が無い（ひとつの言葉が長い）時は、切らずに字を小さくして1行に入れる（読める大きさまで）
    var one = Math.floor(maxW / total * 10) / 10;
    if (!best || (best.score > 1.05 && one >= minSize)) return { lines: [title], size: Math.max(minSize, one) };
    var sz = Math.max(minSize, Math.min(size, Math.floor(maxW / best.w * 10) / 10));
    return { lines: [best.a, best.b], size: sz };
  }
  function tsp(x, y, size, fill, text, weight) {
    return '<text x="' + x + '" y="' + (Math.round(y * 10) / 10) + '" text-anchor="middle" font-size="' + size + '"' + (weight ? ' font-weight="' + weight + '"' : '') + ' fill="' + fill + '">' + esc(text) + '</text>';
  }
  function artistFit(a, maxW, size) { return Math.min(size, Math.floor(maxW / Math.max(1, strW(a)) * 10) / 10); }
  // 短い言葉は大きくする（12/05 夕方 内田さん「ぜんぶ同じ大きさでなく、読みやすい大きさに」）: 幅 w に入る一番大きい字。上は cap まで
  function big(text, w, cap) { return Math.min(cap, Math.floor(w / Math.max(1, strW(text)) * 10) / 10); }

  // ---- 入れ物の絵 ----
  // カセット。gold: 0=種類の色 / 1=金（ラベルは白）
  function cas(t, T, A, gold) {
    var body = gold ? 'url(#gg)' : t.m, lab = gold ? '#fffaf0' : t.l, dk = gold ? '#6b4a08' : t.d;
    var f = fit(T, 134, 13, 8.5), tx;
    if (f.lines.length === 1) {
      // 1行の時: 曲名を大きく（19 まで）・歌手名も大きく（13.5 まで）。ラベルの空き（縦 21〜60）のまん中にそろえる
      var ts = Math.max(f.size, big(T, 132, 19)), as = Math.min(big(A, 132, 13.5), Math.max(10.5, ts * 0.78)), top = 21 + (39 - (ts + 4 + as)) / 2;
      tx = tsp(82, top + ts * 0.86, ts, dk, T, 700) + tsp(82, top + ts + 4 + as * 0.86, as, dk, A);
    } else tx = tsp(82, 33, f.size, dk, f.lines[0], 700) + tsp(82, 33 + f.size + 1.5, f.size, dk, f.lines[1], 700) + tsp(82, 59, artistFit(A, 134, 9.5), dk, A);
    return '<svg viewBox="0 0 164 108" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="1" y="1" width="162" height="106" rx="8" fill="' + body + '"/><rect x="1" y="1" width="162" height="106" rx="8" fill="none" stroke="rgba(0,0,0,.3)"/>' +
      '<rect x="11" y="10" width="142" height="52" rx="3" fill="' + lab + '"/><rect x="11" y="10" width="142" height="9" rx="3" fill="' + dk + '" opacity=".85"/>' + tx +
      '<path d="M34 107 L44 76 H120 L130 107 Z" fill="' + dk + '"/><circle cx="62" cy="92" r="6" fill="' + lab + '"/><circle cx="102" cy="92" r="6" fill="' + lab + '"/>' +
      '<circle cx="62" cy="92" r="2" fill="' + (gold ? '#3a2a05' : dk) + '"/><circle cx="102" cy="92" r="2" fill="' + (gold ? '#3a2a05' : dk) + '"/></svg>';
  }
  // 最大まで重ねた時の「限定盤」: 透明なカセット（中のテープが見える）
  function casClear(t, T, A) {
    var f = fit(T, 134, 12.5, 8.5), tx;
    if (f.lines.length === 1) {
      var ts = Math.max(f.size, big(T, 132, 15)), as = Math.min(big(A, 132, 10.5), Math.max(9, ts * 0.72)), top = 17.5 + (28.5 - (ts + 2.5 + as)) / 2;
      tx = tsp(82, top + ts * 0.86, ts, t.d, T, 700) + tsp(82, top + ts + 2.5 + as * 0.86, as, t.d, A);
    } else tx = tsp(82, 26, Math.min(f.size, 10.5), t.d, f.lines[0], 700) + tsp(82, 37, Math.min(f.size, 10.5), t.d, f.lines[1], 700) + tsp(82, 45.5, artistFit(A, 134, 7.5), t.d, A);
    return '<svg viewBox="0 0 164 108" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="162" height="106" rx="8" fill="#fff6fa"/><rect x="1" y="1" width="162" height="106" rx="8" fill="' + t.m + '" opacity=".28"/>' +
      '<rect x="2" y="2" width="160" height="104" rx="7" fill="none" stroke="' + t.m + '" stroke-width="2.5"/>' +
      '<circle cx="50" cy="72" r="22" fill="#4a2a36"/><circle cx="114" cy="72" r="15" fill="#4a2a36"/><path d="M50 50 H114 V57 H50 Z" fill="#4a2a36" opacity=".8"/>' +
      '<circle cx="50" cy="72" r="8" fill="#fff"/><circle cx="114" cy="72" r="8" fill="#fff"/><circle cx="50" cy="72" r="3" fill="' + t.d + '"/><circle cx="114" cy="72" r="3" fill="' + t.d + '"/>' +
      '<rect x="11" y="9" width="142" height="38" rx="3" fill="#fff" stroke="' + t.m + '" stroke-opacity=".4"/><rect x="11" y="9" width="142" height="7" rx="3" fill="#c9972b"/>' + tx +
      '<circle cx="12" cy="98" r="2.5" fill="' + t.m + '"/><circle cx="152" cy="98" r="2.5" fill="' + t.m + '"/></svg>';
  }
  // スマホ（横向き）。gold=1 は金の端末（SSSR と、最大まで重ねた時）
  function phone(t, T, A, gold) {
    var body = gold ? 'url(#gg)' : '#1d1b1a', m = gold ? '#b98a1c' : t.m, d = gold ? '#3a2a05' : t.d, l = gold ? '#fffaf0' : t.l;
    var f = fit(T, 138, 14, 9), tx, as = big(A, 100, 13.5);
    if (f.lines.length === 1) { var ts = Math.max(f.size, big(T, 134, 21)); tx = tsp(82, 56 + ts * 0.33, ts, d, T, 700); }
    else tx = tsp(82, 53, Math.min(f.size, 12.5), d, f.lines[0], 700) + tsp(82, 53 + Math.min(f.size, 12.5) + 1.5, Math.min(f.size, 12.5), d, f.lines[1], 700);
    return '<svg viewBox="0 0 164 108" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="162" height="106" rx="14" fill="' + body + '"/>' + (gold ? '<rect x="1" y="1" width="162" height="106" rx="14" fill="none" stroke="rgba(0,0,0,.3)"/>' : '') +
      '<rect x="8" y="8" width="148" height="92" rx="8" fill="' + l + '"/>' +
      '<rect x="17" y="14" width="24" height="24" rx="6" fill="' + (gold ? 'url(#gg)' : m) + '"/><text x="29" y="32" text-anchor="middle" font-size="17" fill="' + (gold ? '#3a2a05' : '#fff') + '">♪</text>' +
      '<text x="48" y="' + (Math.round((26 + as * 0.36) * 10) / 10) + '" font-size="' + as + '" fill="' + d + '">' + esc(A) + '</text>' + tx +
      '<rect x="20" y="74" width="124" height="3" rx="1.5" fill="rgba(0,0,0,.15)"/><rect x="20" y="74" width="54" height="3" rx="1.5" fill="' + m + '"/><circle cx="74" cy="75.5" r="3.5" fill="' + m + '"/>' +
      '<circle cx="82" cy="89" r="7" fill="' + (gold ? 'url(#gg)' : m) + '"/><path d="M79.8 85.4 L79.8 92.6 L86 89 Z" fill="' + (gold ? '#3a2a05' : '#fff') + '"/>' +
      '<path d="M60 85.4 L60 92.6 L54.5 89 Z M104 85.4 L104 92.6 L109.5 89 Z" fill="' + d + '" opacity=".55"/></svg>';
  }
  // レコード（ラベルは白地）。gold=1 は金のレコード。12/05 夕方: ラベルを広げた（半径 51 → 58）＝字をカセット並みに大きくするため（内田さん「カセットがいちばん見やすい。レコードも CD も同じに」）
  function record(t, T, A, gold) {
    var rings = '', f = fit(T, 98, 12.5, 8), dk = gold ? '#6b4a08' : t.d, as = Math.max(artistFit(A, 90, 10), big(A, 86, 15)), tx;
    [75, 69, 63].forEach(function (r) { rings += '<circle cx="82" cy="82" r="' + r + '" fill="none" stroke="' + (gold ? 'rgba(120,84,10,.5)' : '#3f3b39') + '"/>'; });
    if (f.lines.length === 1) { var ts = Math.max(f.size, big(T, 88, 19)); tx = tsp(82, 62 + ts * 0.36, ts, dk, T, 700); }
    else { var t2 = Math.min(f.size, 12.5, big(f.lines[0], 78, 12.5)); tx = tsp(82, 54.5, t2, dk, f.lines[0], 700) + tsp(82, 68.5, t2, dk, f.lines[1], 700); }      // 上の行は丸いラベルの細い所に来るので、そこに入る大きさまで
    return '<svg viewBox="0 0 164 164" xmlns="http://www.w3.org/2000/svg"><circle cx="82" cy="82" r="80" fill="' + (gold ? 'url(#gg)' : '#1d1b1a') + '"/>' + rings +
      '<path d="M18 58 A68 68 0 0 1 58 16" stroke="rgba(255,255,255,' + (gold ? '.7' : '.22') + ')" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="82" cy="82" r="58" fill="' + (gold ? '#fffaf0' : t.l) + '"/><circle cx="82" cy="82" r="58" fill="none" stroke="' + (gold ? '#8a6410' : t.m) + '" stroke-width="2"/>' + tx +
      tsp(82, 104 + as * 0.25, as, dk, A) + '<circle cx="82" cy="82" r="4" fill="' + (gold ? '#8a6410' : '#1d1b1a') + '"/></svg>';
  }
  // CD（上半分が白地）。gold=1 は金の CD
  function cd(t, T, A, gold) {
    var f = fit(T, 122, 12.5, 8.5), dk = gold ? '#6b4a08' : t.d, as = Math.max(artistFit(A, 104, 11), big(A, 100, 17)), tx;
    if (f.lines.length === 1) { var ts = Math.max(f.size, big(T, 100, 20)); tx = tsp(82, 40 + ts * 0.42, ts, dk, T, 700); }
    else { var t2 = Math.min(f.size, 12.5, big(f.lines[0], 94, 12.5)); tx = tsp(82, 35.5, t2, dk, f.lines[0], 700) + tsp(82, 50.5, t2, dk, f.lines[1], 700); }
    return '<svg viewBox="0 0 164 164" xmlns="http://www.w3.org/2000/svg"><circle cx="82" cy="82" r="80" fill="' + (gold ? 'url(#gg)' : '#d9dee3') + '" stroke="' + (gold ? '#fff6cf' : '#aab2bb') + '"/>' +
      '<circle cx="82" cy="82" r="76" fill="' + (gold ? '#fffaf0' : t.l) + '"/><path d="M6 82 A76 76 0 0 0 158 82 Z" fill="' + (gold ? 'url(#gg)' : t.m) + '"/>' + tx +
      tsp(82, 124 + as * 0.36, as, gold ? '#3a2a05' : '#fff', A, 700) +
      '<circle cx="82" cy="82" r="24" fill="' + (gold ? '#f3e2a2' : '#e9edf0') + '" stroke="' + (gold ? '#8a6410' : '#aab2bb') + '"/><circle cx="82" cy="82" r="9" fill="' + (gold ? '#1a1410' : '#fbf7ec') + '" stroke="' + (gold ? '#8a6410' : '#aab2bb') + '"/></svg>';
  }
  // 札の絵。stack が3（最大）の時は「限定盤」に変わる
  C.art = function (def, stack) {
    var t = C.KIND[def.kind], gold = def.rar === 'SSSR' ? 1 : 0, max = stack >= 3;
    if (def.box === 'cassette') return (max && !gold) ? casClear(t, def.title, def.artist) : cas(t, def.title, def.artist, gold);
    if (def.box === 'phone') return phone(t, def.title, def.artist, gold || (max ? 1 : 0));
    if (def.box === 'record') return record(t, def.title, def.artist, gold || (max ? 1 : 0));
    return cd(t, def.title, def.artist, gold || (max ? 1 : 0));
  };

  // 特性の説明文（重ね2回からは数字が上がる）
  C.traitText = function (def, stack) {
    var tr = TR[def.trait]; if (!tr) return { name: '', text: '', up: false };
    var up = (stack || 0) >= R.stackTraitAt, v = (R.trait[def.trait] || 0) + (up ? R.traitUp : 0), text;
    if (def.trait === 'jiwajiwa') text = up ? '出した時<em>+' + R.traitUp + '</em>、そのあと毎ターン人気+' + R.trait.jiwajiwa : '出したあと毎ターン人気+' + R.trait.jiwajiwa;
    else text = tr.text.replace('{v}', up ? '<em>' + v + '</em>' : v).replace('+<em>', '<em>+').replace('−<em>', '<em>−');
    return { name: tr.oh ? (def.ohName || tr.name) : tr.name, text: C.marks(text), up: up, oh: !!tr.oh };
  };

  var SPK = [[50, 2.5], [3.5, 22], [96.5, 30], [3.5, 44], [96.5, 52], [3.5, 66], [96.5, 74], [50, 97], [24, 2.5], [76, 97]];   // ふちの近くだけ（字の後ろに置かない）
  function sparks() { return SPK.map(function (p, i) { return '<b class="spk" style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:-' + (i * 0.37 % 2.4).toFixed(2) + 's"></b>'; }).join(''); }
  function rcls(def) { return 'r-' + def.rar.toLowerCase(); }
  function vars(def) { var t = C.KIND[def.kind]; return '--m:' + t.m + ';--l:' + t.l + ';--d:' + t.d; }
  // 札の番号。1000 をこえたら4けたのまま出す（前は下3けただけで、2062 が No.062 に見えた）。季節の限定カードは XM26-01 の形（sno）
  function no(def) { return def.sno ? def.sno : 'No.' + (def.no >= 1000 ? String(def.no) : ('000' + def.no).slice(-3)); }
  C.no = no;
  // 季節の限定カード（def.sea）の印と枠。SEA = data.js の SEASONS を id で引けるようにした物
  var SEA = {}; (root.SEASONS || []).forEach(function (s) { SEA[s.id] = s; });
  C.sea = function (def) { return def && def.sea ? SEA[def.sea] : null; };
  function seaCls(def) { var s = C.sea(def); return s ? ' sea sea-' + s.kind : ''; }
  // 枠の飾り（雪の粒・ヒイラギ／門松の角飾り）と「🎄 2026 クリスマス限定」の帯。字の上にはかけない（ふちと帯だけ）
  function seaDeco(def) {
    var s = C.sea(def); if (!s) return '';
    var fl = ''; [[6, 12], [91, 8], [4, 40], [95, 46], [8, 74], [90, 82], [30, 3], [70, 96]].forEach(function (p, i) { fl += '<b class="sfl" style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:-' + (i * 0.6).toFixed(1) + 's"></b>'; });
    return '<i class="seaf"></i>' + fl + '<span class="seak a"></span><span class="seak b"></span>';
  }
  function seaMark(def) { var s = C.sea(def); return s ? '<span class="seam">' + s.icon + ' ' + s.year + ' ' + esc(s.label) + '</span>' : ''; }
  function corners() { return '<span class="cn a"></span><span class="cn b"></span><span class="cn c"></span><span class="cn d"></span>'; }

  // ---- 表（ゲームで使う面） ----
  // o = { zoom, pile: 下に重ねのふちを見せるか（既定 true）, cls }
  // 必殺技の赤字の行「必殺★★ ペンライトの海 +2（20%）」。★ = 持っている枚数（重ね）で育つ段。sk = Engine.skillOf の返す値
  C.STARS = ['★', '★★', '★★★', '★★★★'];
  C.skillLine = function (sk) {
    if (!sk) return '';
    return '<span class="skl l' + sk.lv + ' r-' + sk.rar.toLowerCase() + '"><i>必殺<u>' + C.STARS[sk.lv] + '</u></i><span class="skn">' + esc(sk.name) + '</span><b>' + E.skillText(sk) + '</b><small>' + sk.p + '%</small></span>';
  };
  C.front = function (def, own, o) {
    own = own || {}; o = o || {};
    var st = own.stack || 0, base = R.pop[def.rar], pop = E.popOf(def, st) + (own.plus || 0), plus = pop - base;
    var sea = C.sea(def);
    var tt = C.traitText(def, st), sq = def.box === 'record' || def.box === 'cd';
    var sk = R.skill && R.skill.on && !o.nosk ? E.skillOf(def, st) : null;      // 12/23 必殺技（試し版の時だけ。特性の行の下に赤字で出す）
    var pips = ''; for (var j = 1; j <= 3; j++) pips += '<i' + (j <= st ? ' class="on"' : '') + '></i>';
    var words = def.words.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('');
    var html = '<div class="card ' + rcls(def) + seaCls(def) + (st >= 3 ? ' max' : '') + (o.cls ? ' ' + o.cls : '') + '" style="' + vars(def) + '" data-id="' + def.id + '"><div class="frame"><div class="in">' + corners() + seaDeco(def) +
      '<i class="gx"></i><i class="gx2"></i>' + (def.rar === 'SSSR' || def.rar === 'SSR' ? sparks() : '') + '<div class="pad">' +
      '<div class="top' + (plus ? ' hasplus' : '') + '"><div class="wt">' + R.weight[def.rar] + '</div><span class="no">' + no(def) + '</span><span class="sp"></span>' +
      (plus ? '<span class="plus"><small>' + (R.stackPop[def.rar][st] ? '重ね' : (own.plus ? '推し' : (sea ? '限定' : '昭和'))) + '</small>+' + plus + '</span>' : '') + '<span class="pp' + (plus ? ' up' : '') + '">' + pop + '</span><span class="ty">' + C.KIND[def.kind].ic + '</span></div>' +
      '<div class="art' + (sq ? ' sq' : '') + '">' + C.art(def, st) + seaMark(def) + '</div><div class="words">' + words + '</div>' +
      '<div class="ab' + (tt.up ? ' up' : '') + (sk ? ' hassk' : '') + '"><b>' + (tt.oh ? '<span class="oh">十八番</span>' : '') + esc(tt.name) + '</b>' + tt.text + C.skillLine(sk) + '</div>' +
      '<div class="band"><span class="rr">' + def.rar + '</span>' + (def.fabas ? '<span class="fb">Fabas</span>' : '') + (own.oshi ? '<span class="oshi">推し</span>' : '') +
      '<span class="stk' + (st ? '' : ' off') + '">重ね<span class="pips">' + pips + '</span>' + (st >= 3 ? '<span class="mx">最大</span>' : '<b>' + st + '／3</b>') + '</span></div>' +
      '</div></div></div><i class="fx"></i></div>';
    if (o.pile !== false && st > 0) {
      var under = ''; for (var i = st; i >= 1; i--) under += '<div class="under u' + i + '"></div>';
      html = '<div class="pile">' + under + html + '</div>';
    }
    return html;
  };

  // ---- 裏（その曲を紹介する面）: ジャケット → 曲名 → 聴くボタン → 曲の話 → 記録 ----
  C.back = function (def, own, o) {
    own = own || {}; o = o || {};
    // 上の絵の決まり（12/04 内田さん）: 本物のジャケットは写さない・加工しない。
    //   大きく開いた時（o.player）= Apple Music の公式プレーヤーを置く（ジャケットと試聴は Apple が出す）
    //   小さく並べる時 = 自作の入れ物の絵。Fabas の曲は自分の動画なので YouTube の絵を使う
    //   12/24 内田さん: サムネイルにアニメの絵が入る Fabas の7枚（nothumb）は、その絵を使わない（封印）＝ほかの札と同じ、文字だけの自作の絵
    var jk, btn = '', amp = o.player && def.apple && !REC, none = o.player && !def.apple && !def.fabas;      // none = 大きく開いたが、Apple Music に無い曲（試し聞きができない）
    if (def.fabas && def.yt && !def.nothumb) jk = '<div class="jk wide"><img alt="" loading="lazy" src="https://i.ytimg.com/vi/' + def.yt + '/mqdefault.jpg"></div>';
    else if (amp) jk = '<div class="amp"><span class="ampw">♪ ' + esc(def.title) + '<br><small>' + esc(def.artist) + '</small></span><iframe title="Apple Music" height="175" allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write" sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation" ' + (o.lazy ? 'data-src' : 'src') + '="' + esc(C.embedUrl(def.apple)) + '"></iframe></div>';
    else jk = '<div class="jk own">' + C.art(def, 0) + '</div>';
    if (def.yt && (!REC || def.fabas)) btn += '<button class="on" data-act="mv" data-yt="' + def.yt + '">▶ ' + (def.fabas ? 'YouTubeで見る' : 'MVを見る') + '</button>';
    if (def.apple && !amp && !REC) btn += '<span class="' + (def.yt ? '' : 'on') + '">♪ 押すと聴けます</span>';
    if (def.link) btn += '<a href="' + esc(def.link) + '" target="_blank" rel="noopener" data-act="link">公式サイト</a>';
    // 歌詞ボタン（12/23 → 12/24 に置き場所を変えた）: 札の中には置かない。大きく開いた札の下の列（「裏返す」の前）に「歌詞カードを表示する」を出す = C.lyricBtn
    //   内田さん 12/24「下の年間1位とレコード大賞と合体しちゃってる」「裏返すの前のところに、歌詞カードを表示するっていうボタン…このカードの中に入れなくていい」
    var lyH = '';
    var tags = (def.tags || []).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('');
    var st = own.stack || 0;
    return '<div class="card bkf ' + rcls(def) + seaCls(def) + (none ? ' noamp' : '') + (amp ? ' hasamp' : '') + (o.cls ? ' ' + o.cls : '') + '" style="' + vars(def) + '" data-id="' + def.id + '"><div class="frame"><div class="in">' + corners() + seaDeco(def) +
      '<i class="gx"></i><i class="gx2"></i><div class="pad">' + (C.sea(def) ? '<p class="seabk">' + seaMark(def) + '</p>' : '') + jk +
      (amp ? '<p class="cyr">' + (def.sub ? esc(def.sub) + ' ・ ' : '') + def.year + '年</p><p class="ctt' + (strW(def.title) > 14 ? ' s' : '') + '">' + esc(def.title) + '</p><p class="cta">' + esc(def.artist) + '</p>'
           : '<p class="ctt' + (strW(def.title) > 14 ? ' s' : '') + '">' + esc(def.title) + '</p><p class="cta">' + esc(def.artist) + (def.year ? ' ・ ' + def.year + '年' : '') + '</p>') +
      (none ? '<p class="cnone">この曲は Apple Music に無いので、試し聞きはできません</p>' : '') +
      (btn ? '<div class="cbtn' + ((btn.match(/<(a|button|span)[ >]/g) || []).length >= 3 ? ' n3' : '') + '">' + btn + '</div>' : '') + (lyH ? '<div class="ctrow">' + lyH : '') + '<div class="ctags">' + tags + '</div>' + (lyH ? '</div>' : '') + '<p class="ctr' + ((def.trivia || '').length >= 88 ? ' xl' : ((def.trivia || '').length >= 62 ? ' lg' : '')) + '">' + esc(def.trivia || '') + '</p>' +
      '<div class="cfoot"><span>' + (own.first ? '初めて引いた日 ' + own.first : '') + '</span><span>重ね ' + st + '／3　' + no(def) + '</span></div>' +
      '</div></div></div><i class="fx"></i></div>';
  };

  C.lyricOk = function () { return true; };      // 歌詞ボタンを出してよい時か（app.js が、対戦中は false を返す物に差し替える）
  // 大きく開いた札の下の列に置く、歌詞のボタン（歌詞の行き先が無い札・対戦中は ''）。行き先は js/lyrics.js。使う所 = app.js の showCard・showInfo
  C.lyricBtn = function (def) {
    var ly = def && C.lyricOk() && root.LYRICS ? root.LYRICS.of(def) : null;
    if (!ly) return '';
    if (ly.kind === 'own') return '<button class="btn lyr" data-a="lyric" data-v="' + def.id + '">歌詞カードを表示する</button>';
    return '<a class="btn lyr" href="' + esc(ly.url) + '" target="_blank" rel="noopener" data-act="link" data-ly="' + ly.kind + '" title="' + esc(ly.site) + (ly.kind === 'search' ? 'の検索の一覧を、新しいタブで開きます' : 'の歌詞のページを、新しいタブで開きます') + '">歌詞カードを表示する</a>';
  };
  C.lyricNote = function (def) {      // ボタンの下に添える1行（外の歌詞サイトを開く札だけ）
    var ly = def && C.lyricOk() && root.LYRICS ? root.LYRICS.of(def) : null;
    return ly && ly.kind !== 'own' ? '<p class="cap lycap">歌詞は、歌詞サイト「' + esc(ly.site) + '」を新しいタブで開きます。</p>' : '';
  };

  // Apple Music の公式の埋め込みプレーヤーの住所（曲のページの住所の先頭を embed. に替えるだけ）
  C.embedUrl = function (url) { return url.replace('https://music.apple.com/', 'https://embed.music.apple.com/').replace(/[&?]uo=\d+/, ''); };

  // ---- 押すと裏返る1枚（side: 'front' か 'back' を最初に見せる） ----
  C.flip = function (def, own, side, o) {
    return '<div class="flipw"' + (o && o.zoom ? ' style="zoom:' + o.zoom + '"' : '') + ' data-id="' + def.id + '"><div class="flip' + (side === 'back' ? ' on' : '') + '">' + C.front(def, own) + C.back(def, own, o) + '</div></div>';
  };

  // ---- まだ持っていない札 ----
  C.unknown = function (def) {
    var s = C.sea(def);      // 限定カードは、持っていなくても季節の印だけ見せる（集めたくなるように）
    return '<div class="card unk' + seaCls(def) + '" data-id="' + def.id + '"><div class="frame"><div class="in">' + (s ? seaDeco(def) : '') + '<div class="q">' + (s ? s.icon : '？') + '<small>' + no(def) + '</small>' + (s ? '<small class="sq2">' + esc(s.label) + '</small>' : '') + '</div></div></div></div>';
  };

  // ---- 盤の上の小さい札 ----
  // inst = 対戦中の札（Engine の手札の形）でも、{def, stack, oshi} でもよい。o = { pop: 表示する人気（効き目込み）, up: 数字を金色に }
  C.mini = function (x, o) {
    o = o || {};
    var def = x.def, st = x.stack || 0, pop = o.pop !== undefined ? o.pop : (x.pop !== undefined ? x.pop : E.popOf(def, st));
    var tr = TR[def.trait], up = o.up || pop > R.pop[def.rar];
    return '<div class="mini ' + rcls(def) + seaCls(def) + (o.artist ? ' tall' : '') + (o.cls ? ' ' + o.cls : '') + '" style="' + vars(def) + '" data-id="' + def.id + '">' +
      (C.sea(def) ? '<span class="msea">' + C.sea(def).icon + '</span>' : '') + (x.oshi ? '<span class="ob">推し</span>' : '') + (st ? '<span class="sb">重ね' + st + '</span>' : '') +
      '<div class="mi"><div class="mt"><span class="wt">' + R.weight[def.rar] + '</span><span class="pp' + (up ? ' up' : '') + '">' + pop + '</span><span class="ty">' + C.KIND[def.kind].ic + '</span></div>' +
      '<div class="ma">' + miniArt(def, st) + '</div><div class="mn">' + esc(def.title) + '</div>' + (o.artist ? '<div class="mar">' + esc(def.artist) + '</div>' : '') +
      (o.noTrait ? '' : '<div class="mx2">' + (tr ? (tr.oh ? '★' : '') + esc(tr.oh ? (def.ohName || tr.name) : tr.name) : '') + '</div>') + '</div></div>';
  };
  // 小さい札の絵は字を入れない（下に曲名の行があるため）
  function miniArt(def, st) {
    var t = C.KIND[def.kind], gold = def.rar === 'SSSR', body = gold ? 'url(#gg)' : t.m, lab = gold ? '#fffaf0' : t.l, dk = gold ? '#6b4a08' : t.d;
    if (def.box === 'phone') return '<svg viewBox="0 0 164 78"><rect x="1" y="1" width="162" height="76" rx="12" fill="' + (gold || st >= 3 ? 'url(#gg)' : '#1d1b1a') + '"/><rect x="8" y="7" width="148" height="64" rx="7" fill="' + lab + '"/><rect x="18" y="16" width="26" height="26" rx="6" fill="' + t.m + '"/><text x="31" y="36" text-anchor="middle" font-size="19" fill="#fff">♪</text><rect x="54" y="22" width="80" height="6" rx="3" fill="' + dk + '" opacity=".5"/><rect x="54" y="33" width="52" height="5" rx="2.5" fill="' + dk + '" opacity=".3"/><rect x="20" y="54" width="124" height="4" rx="2" fill="rgba(0,0,0,.15)"/><rect x="20" y="54" width="54" height="4" rx="2" fill="' + t.m + '"/></svg>';
    if (def.box === 'record' || def.box === 'cd') return '<svg viewBox="0 0 164 78"><circle cx="82" cy="39" r="37" fill="' + (gold ? 'url(#gg)' : (def.box === 'cd' ? '#d9dee3' : '#1d1b1a')) + '"/><circle cx="82" cy="39" r="18" fill="' + lab + '" stroke="' + t.m + '"/><circle cx="82" cy="39" r="3" fill="' + dk + '"/></svg>';
    return '<svg viewBox="0 0 164 78"><rect x="1" y="1" width="162" height="76" rx="7" fill="' + body + '"/><rect x="1" y="1" width="162" height="76" rx="7" fill="none" stroke="rgba(0,0,0,.3)"/>' +
      '<rect x="11" y="8" width="142" height="36" rx="3" fill="' + lab + '"/><rect x="11" y="8" width="142" height="8" rx="3" fill="' + dk + '" opacity=".85"/>' +
      '<circle cx="56" cy="30" r="8" fill="' + dk + '" opacity=".8"/><circle cx="108" cy="30" r="8" fill="' + dk + '" opacity=".8"/><rect x="56" y="26" width="52" height="8" fill="' + dk + '" opacity=".25"/>' +
      '<path d="M36 77 L45 54 H119 L128 77 Z" fill="' + dk + '"/><circle cx="64" cy="66" r="5" fill="' + lab + '"/><circle cx="100" cy="66" r="5" fill="' + lab + '"/></svg>';
  }
  C.miniArt = function (def, st) { return miniArt(def, st); };
  C.miniDown = function () { return '<div class="mini down"><div class="mi">♪</div></div>'; };

  // 金のグラデーション（ページに1つだけ置く。入れ物の絵が url(#gg) で使う）
  C.defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c0"/><stop offset=".35" stop-color="#d4a437"/><stop offset=".55" stop-color="#fff6cf"/><stop offset="1" stop-color="#a87a17"/></linearGradient></defs></svg>';

  root.Card = C;
})(typeof window !== 'undefined' ? window : globalThis);
