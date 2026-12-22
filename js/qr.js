// QR コードを、この端末の中だけで作る部品（2026-12-22 招待リンク用）。
//   招待リンクには遊んでいる人の番号が入るので、外の QR 作成サービスへは送らない。
//   使えるのは、英数字のアドレス（UTF-8 のバイト）で 213 バイトまで（版 1〜10・誤り訂正 M）。長すぎる時は null を返す。
//   QR.matrix(文字) → { size, version, mask, get(x, y) }　／　QR.svg(文字) → SVG の文字列（まわりに4マスの白い余白つき）
(function (root) {
  'use strict';
  var ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];      // 版ごとの、1かたまりの訂正の数（M）
  var BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];                // 版ごとの、かたまりの数（M）
  function rawBits(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
  function dataLen(v) { return Math.floor(rawBits(v) / 8) - ECC[v] * BLK[v]; }
  function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function divisor(n) {
    var r = [], i, j, k = 1; for (i = 0; i < n - 1; i++) r.push(0); r.push(1);
    for (i = 0; i < n; i++) { for (j = 0; j < n; j++) { r[j] = mul(r[j], k); if (j + 1 < n) r[j] ^= r[j + 1]; } k = mul(k, 2); }
    return r;
  }
  function remainder(data, dv) {
    var r = dv.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); dv.forEach(function (c, i) { r[i] ^= mul(c, f); }); });
    return r;
  }
  function bytes(s) { var e = unescape(encodeURIComponent(s)), a = []; for (var i = 0; i < e.length; i++) a.push(e.charCodeAt(i)); return a; }
  function codewords(b, v) {
    var bits = [], cap = dataLen(v) * 8, i;
    function put(val, n) { for (var j = n - 1; j >= 0; j--) bits.push((val >>> j) & 1); }
    put(4, 4); put(b.length, v < 10 ? 8 : 16); b.forEach(function (x) { put(x, 8); });
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var d = []; for (i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // かたまりに分けて訂正を付け、1つずつ交互に並べる
    var nb = BLK[v], el = ECC[v], raw = Math.floor(rawBits(v) / 8), ns = nb - raw % nb, sl = Math.floor(raw / nb), dv = divisor(el), bl = [], k = 0, out = [], j;
    for (i = 0; i < nb; i++) { var dat = d.slice(k, k + sl - el + (i < ns ? 0 : 1)); k += dat.length; bl.push({ d: dat, e: remainder(dat, dv) }); }
    for (i = 0; i <= sl - el; i++) for (j = 0; j < nb; j++) if (i < bl[j].d.length) out.push(bl[j].d[i]);
    for (i = 0; i < el; i++) for (j = 0; j < nb; j++) out.push(bl[j].e[i]);
    return out;
  }
  var MASK = [
    function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2; }, function (x, y) { return x * y % 2 + x * y % 3; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
  function build(cw, v, mask) {
    var n = v * 4 + 17, m = [], f = [], x, y, i, j;
    for (y = 0; y < n; y++) { m.push([]); f.push([]); for (x = 0; x < n; x++) { m[y].push(0); f[y].push(0); } }
    function set(x, y, b) { m[y][x] = b ? 1 : 0; f[y][x] = 1; }
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) {      // 3つの角の目印
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var q = Math.max(Math.abs(dx), Math.abs(dy)), xx = c[0] + dx, yy = c[1] + dy; if (xx >= 0 && xx < n && yy >= 0 && yy < n) set(xx, yy, q !== 2 && q !== 4); }
    });
    if (v > 1) {      // 小さい目印
      var na = Math.floor(v / 7) + 2, st = Math.ceil((n - 13) / (na * 2 - 2)) * 2, ps = [6]; for (i = na - 2; i >= 0; i--) ps.push(n - 7 - i * st);
      ps.forEach(function (ax, a) { ps.forEach(function (ay, b) {
        if ((a === 0 && b === 0) || (a === 0 && b === na - 1) || (a === na - 1 && b === 0)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }); });
    }
    // 形式の情報（誤り訂正 M = 0）と、版 7 からの版の情報
    var r = mask, fb; for (i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); fb = (mask << 10 | r) ^ 0x5412;
    function bit(z, k) { return (z >>> k) & 1; }
    for (i = 0; i <= 5; i++) set(8, i, bit(fb, i));
    set(8, 7, bit(fb, 6)); set(8, 8, bit(fb, 7)); set(7, 8, bit(fb, 8));
    for (i = 9; i < 15; i++) set(14 - i, 8, bit(fb, i));
    for (i = 0; i < 8; i++) set(n - 1 - i, 8, bit(fb, i));
    for (i = 8; i < 15; i++) set(8, n - 15 + i, bit(fb, i));
    set(8, n - 8, 1);
    if (v >= 7) { r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); var vb = v << 12 | r; for (i = 0; i < 18; i++) { var a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, bit(vb, i)); set(b, a, bit(vb, i)); } }
    // 中身を右下からジグザグに入れる
    var k = 0, tot = cw.length * 8;
    for (var right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var ve = 0; ve < n; ve++) for (j = 0; j < 2; j++) {
        x = right - j; y = ((right + 1) & 2) === 0 ? n - 1 - ve : ve;
        if (f[y][x]) continue;
        var dk = k < tot ? bit(cw[k >>> 3], 7 - (k & 7)) : 0; k++;
        m[y][x] = dk ^ (MASK[mask](x, y) === 0 ? 1 : 0);
      }
    }
    return m;
  }
  // 読み取りにくさの点数（低いほど良い）
  function score(m) {
    var n = m.length, p = 0, dark = 0, x, y;
    function line(g) {
      for (var i = 0; i < n; i++) {
        var run = 1, s = '' + g(i, 0);
        for (var j = 1; j < n; j++) { var c = g(i, j); s += c; if (c === g(i, j - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; }
        for (j = 0; j + 11 <= n; j++) { var t = s.substr(j, 11); if (t === '10111010000' || t === '00001011101') p += 40; }
      }
    }
    line(function (i, j) { return m[i][j]; }); line(function (i, j) { return m[j][i]; });
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { dark += m[y][x]; if (x + 1 < n && y + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3; }
    return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  }
  function matrix(text, force) {
    var b = bytes(text), v = 1; while (v <= 10 && b.length > dataLen(v) - (v < 10 ? 2 : 3)) v++;
    if (v > 10) return null;
    var cw = codewords(b, v), best = null;
    for (var k = 0; k < 8; k++) { if (force != null && force !== k) continue; var m = build(cw, v, k), s = score(m); if (!best || s < best.s) best = { s: s, m: m, k: k }; }
    return { size: best.m.length, version: v, mask: best.k, get: function (x, y) { return !!best.m[y][x]; } };
  }
  function svg(text) {
    var q = matrix(text); if (!q) return '';
    var d = '', w = q.size + 8;
    for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) if (q.get(x, y)) { var s = x; while (x + 1 < q.size && q.get(x + 1, y)) x++; d += 'M' + (s + 4) + ' ' + (y + 4) + 'h' + (x - s + 1) + 'v1h-' + (x - s + 1) + 'z'; }
    return '<svg viewBox="0 0 ' + w + ' ' + w + '" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h' + w + 'v' + w + 'H0z"/><path fill="#000" d="' + d + '"/></svg>';
  }
  root.QR = { matrix: matrix, svg: svg };
})(window);
