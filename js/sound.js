// 音（ブラウザの中で作る音。音のファイルは使わない＝無料・ほかの人の音を借りない）
// 場面ごとの音の決め方は outputs/hit_song_cards/sound_study_v1.md（開封・レア度・置く・ぶつかり・勝ち負け）
// 12/04 内田さん「音のイメージは気持ちよさ」「レア度が上がるほど派手に」
// 12/04 夜: 場面ごとに A・B・C の3つの音を用意した（A=きらきら〔鈴と紙〕／B=やわらか〔木琴〕／C=ピコピコ〔ゲーム機〕）。
//   どれを使うかは sim/sound_picker.html で聞き比べて選ぶ（選んだ答えは端末の中に残り、ゲームがそれを読む）。BGM は3つの候補（最初は「なし」）。
(function (root) {
  'use strict';
  var S = { on: true, pick: {}, bgmPick: 'K1' }, ctx = null, out = null, KEY = 'oshifes_snd', PKEY = 'oshifes_sndpick', BKEY = 'oshifes_bgm';
  try { S.on = root.localStorage.getItem(KEY) !== '0'; } catch (e) { S.on = true; }
  // 音の大きさ（1〜10。10 = いちばん大きい。一度決めたら覚える）。12/05 夜 内田さん「ゲームのたびにパソコン本体の音を変えるのはめんどう」
  var OUT0 = 1.34;      // 合成の音の出口の大きさ（0.8 から +4.5dB。snd/lab/ のファイルも同じだけ上げてある＝元は outputs/hit_song_cards/snd_lab_orig/）
  S.vol = 6;      // はじめは6（12/05 夕方 内田さん「Apple Music の音は、このゲームの9ぐらい。だから今の音を6に」→ 今までの9の大きさを、新しい6にした）
  try {
    var v0 = parseInt(root.localStorage.getItem('oshifes_vol'), 10); if (v0 >= 1 && v0 <= 10) S.vol = v0;
    if (root.localStorage.getItem('oshifes_volv') !== '2') { S.vol = 6; root.localStorage.setItem('oshifes_vol', '6'); root.localStorage.setItem('oshifes_volv', '2'); }      // 目もりの意味が変わったので、前の記録は1回だけ6に置き直す
  } catch (e) { /* 読めない時は6 */ }
  // 6 = 基準（曲の試し聞き＝Apple Music と同じくらいに聞こえる大きさ）。1〜5 は今までと同じ（1つにつき 4dB）。6 は 5 より +4dB（＝今までの9）、7 からは1つにつき +1dB
  //   ファイルの音は、割れない所で頭打ち（6 でもう頭打ち。今までの9で聞こえていた音と同じ）
  function vf() { return Math.pow(10, (S.vol >= 6 ? 4 + (S.vol - 6) * 1 : (S.vol - 5) * 4) / 20); }
  S.setVol = function (v) {
    S.vol = Math.max(1, Math.min(10, Math.round(v)));
    try { root.localStorage.setItem('oshifes_vol', String(S.vol)); } catch (e) { /* 記録できなくても、その場では効く */ }
    if (out && ctx) out.gain.value = OUT0 * vf();
    if (bgAudio) bgAudio.volume = Math.min(1, (bgAudio._base || 0.54) * vf());
    return S.vol;
  };
  try { S.pick = JSON.parse(root.localStorage.getItem(PKEY) || '{}') || {}; } catch (e) { S.pick = {}; }
  try { S.bgmPick = root.localStorage.getItem(BKEY) || 'K1'; } catch (e) { S.bgmPick = 'K1'; }   // 12/05 内田さんが選んだ BGM = たたかい1（選び直した記録があれば、そちらが先。'0' はなし）
  try { if (root.localStorage.getItem('oshifes_sndpv') !== '2') { if (S.pick.sweep) { S.pick.sweep = 'G'; root.localStorage.setItem(PKEY, JSON.stringify(S.pick)); } root.localStorage.setItem('oshifes_sndpv', '2'); } } catch (e) { /* 記録できない時は、標準の選び方（16番=G）で鳴る */ }   // 12/05 16番は内田さん指定の形（ファンファーレ＋歓声＋拍手）へ1回だけ入れかえ

  // 最初に画面を触った時に、音の出口を用意する（ブラウザは、触るまで音を出せない決まり）
  function ready() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();      // 音が重なっても割れないように、最後にまとめて押さえる
      out = ctx.createGain(); out.gain.value = OUT0 * vf();      // 12/05 夜 0.55 → 0.8（ゲームの音をぜんぶ1.45倍。Apple Music の試し聞きとの差をちぢめるため。割れは次の行の仕組みがおさえる）
      out.connect(comp); comp.connect(ctx.destination);
    } catch (e) { ctx = null; return false; }
    return true;
  }
  function vary(f) { return f * (0.97 + Math.random() * 0.06); }       // 同じ音が続いても機械っぽくならないよう、高さを少しずらす

  // 音の高さのある音（type: sine / triangle / square / sawtooth）。o.dst = つなぐ先（BGM 用。無ければ効果音の出口）
  function tone(o) {
    var t = (o.abs !== undefined ? o.abs : ctx.currentTime + (o.at || 0)), osc = ctx.createOscillator(), g = ctx.createGain(), d = o.dur || 0.2, v = o.vol || 0.3;
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g); g.connect(o.dst || out);
    osc.start(t); osc.stop(t + d + 0.03);
  }
  // 紙・空気のような音（雑音にフィルターをかける）
  var nbuf = null, nbufCtx = null;
  function noise(o) {
    if (!nbuf || nbufCtx !== ctx) { nbufCtx = ctx; nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var ch = nbuf.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    var t = (o.abs !== undefined ? o.abs : ctx.currentTime + (o.at || 0)), src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), d = o.dur || 0.15;
    src.buffer = nbuf; src.loop = true;
    f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); f.Q.value = o.q || 0.8;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.25, t + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f); f.connect(g); g.connect(o.dst || out);
    src.start(t, Math.random() * 0.5); src.stop(t + d + 0.03);
  }
  // 鈴のような粒（きらめき）
  function bell(f, at, vol, dur) {
    tone({ f: f, at: at, dur: dur || 0.5, vol: vol || 0.2, type: 'sine' });
    tone({ f: f * 2.01, at: at, dur: (dur || 0.5) * 0.6, vol: (vol || 0.2) * 0.35, type: 'sine' });
  }
  // 木琴のような粒（丸くて短い。B の音の元）
  function mar(f, at, vol, dur) {
    tone({ f: f, at: at, dur: dur || 0.28, vol: vol || 0.24, type: 'sine', att: 0.004 });
    tone({ f: f * 4, at: at, dur: 0.05, vol: (vol || 0.24) * 0.3, type: 'sine', att: 0.002 });
  }
  // ゲーム機のような粒（四角い波。C の音の元。四角い波は大きく聞こえるので、音量は小さめ）
  function chip(f, at, dur, vol, type) { tone({ f: f, at: at, dur: dur || 0.08, vol: vol || 0.1, type: type || 'square', att: 0.003 }); }
  // 和音をふわっと鳴らす（余韻）
  function pad(fs, at, dur, vol, type) { fs.forEach(function (f) { tone({ f: f, at: at, dur: dur, vol: vol || 0.1, type: type || 'triangle', att: 0.04 }); }); }
  function sparkle(at, n, vol) { for (var k = 0; k < n; k++) bell(1600 + Math.random() * 2600, at + k * 0.1, vol || 0.07, 0.3); }

  var N = { C3: 130.8, D3: 146.8, E3: 164.8, F3: 174.6, G3: 196, A3: 220, B3: 246.9, C4: 261.6, D4: 293.7, Eb4: 311.1, E4: 329.6, F4: 349.2, G4: 392, A4: 440, Bb4: 466.2, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784, A5: 880, B5: 987.8, C6: 1046.5, D6: 1174.7, E6: 1318.5, G6: 1568, C7: 2093 };

  // ===== A: きらきら（鈴と紙の音）＝ 12/04 夜までの音。そのまま =====
  var A = {
    tap: function () { tone({ f: vary(900), to: 640, dur: 0.07, vol: 0.16, type: 'triangle' }); },
    back: function () { tone({ f: vary(620), to: 420, dur: 0.07, vol: 0.14, type: 'triangle' }); },
    tab: function () { noise({ f: 3200, dur: 0.03, vol: 0.14, type: 'highpass' }); tone({ f: 1200, dur: 0.04, vol: 0.08, type: 'square' }); },
    // 札を選ぶ（持ち上げる）
    pick: function () { noise({ f: 5200, to: 2600, dur: 0.07, vol: 0.14, type: 'highpass' }); tone({ f: vary(1250), dur: 0.05, vol: 0.09, at: 0.03 }); },
    // 札がめくれる・置かれる（紙の音＋小さな鈴）
    card: function () { noise({ f: 2400, to: 900, dur: 0.13, vol: 0.3 }); bell(vary(1760), 0.05, 0.1, 0.25); },
    flip: function () { noise({ f: 1800, to: 3600, dur: 0.11, vol: 0.2 }); },
    // 袋を切る
    tear: function () { noise({ f: 900, to: 5200, dur: 0.42, vol: 0.34, q: 0.6 }); noise({ f: 6500, dur: 0.1, vol: 0.2, type: 'highpass', at: 0.36 }); },
    // 札をステージに置く（少し重い「トン」）
    place: function () { tone({ f: vary(170), to: 70, dur: 0.16, vol: 0.5 }); noise({ f: 1400, dur: 0.05, vol: 0.2 }); },
    // ぶつかり
    clash: function () { noise({ f: 900, to: 200, dur: 0.28, vol: 0.5, q: 0.5 }); tone({ f: 120, to: 45, dur: 0.35, vol: 0.55 }); tone({ f: 1800, to: 500, dur: 0.12, vol: 0.14, type: 'sawtooth' }); },
    // ステージを取った・取られた
    stageWin: function () { [N.C5, N.E5, N.G5, N.C6].forEach(function (f, i) { bell(f, i * 0.09, 0.22, 0.45); }); tone({ f: N.C4, dur: 0.5, vol: 0.18, type: 'triangle', at: 0.27 }); },
    stageLose: function () { tone({ f: N.G4, dur: 0.22, vol: 0.2, type: 'triangle' }); tone({ f: N.E4 * 0.94, dur: 0.4, vol: 0.2, type: 'triangle', at: 0.2 }); },
    stageDraw: function () { tone({ f: N.E4, dur: 0.18, vol: 0.18, type: 'triangle' }); tone({ f: N.E4, dur: 0.3, vol: 0.18, type: 'triangle', at: 0.18 }); },
    // 重なった（上がっていく音）
    stack: function (lv) { var s = [N.G5, N.A5, N.C6, N.E6]; for (var i = 0; i < Math.min(4, 1 + (lv || 1)); i++) bell(s[i], i * 0.07, 0.18, 0.35); },
    // レア札のお披露目。lv: 2=SR 3=SSR 4=SSSR 5=最大まで重なった（lv が上がるほど、粒の数・低い音の厚み・余韻を足す）
    rare: function (lv) {
      lv = lv || 2;
      var seq = lv >= 4 ? [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6, N.C7] : (lv === 3 ? [N.C5, N.E5, N.G5, N.C6, N.E6] : [N.E5, N.G5, N.C6]), gap = lv >= 4 ? 0.075 : 0.085;
      if (lv >= 3) tone({ f: 300, to: 1400, dur: lv >= 4 ? 0.55 : 0.35, vol: 0.12, type: 'sawtooth' });          // 溜め（細い音が上がっていく）
      var base = lv >= 3 ? (lv >= 4 ? 0.55 : 0.35) : 0;
      seq.forEach(function (f, i) { bell(f, base + i * gap, 0.2 + lv * 0.015, 0.5 + lv * 0.12); });
      tone({ f: lv >= 4 ? 65 : 98, dur: 0.5 + lv * 0.15, vol: 0.3 + lv * 0.05, at: base, type: 'sine' });                  // 下の厚い音
      if (lv >= 3) [N.C5, N.E5, N.G5].forEach(function (f) { tone({ f: f, dur: 1.1 + (lv - 3) * 0.6, vol: 0.09, at: base + seq.length * gap, type: 'triangle', att: 0.05 }); });
      if (lv >= 4) for (var k = 0; k < 10; k++) bell(1800 + Math.random() * 2200, base + 0.6 + k * 0.11, 0.07, 0.3);      // きらきらの余韻
    },
    // 試合の勝ち・3タテ・負け・引き分け
    win: function () {
      [N.C5, N.E5, N.G5, N.C6].forEach(function (f, i) { tone({ f: f, dur: 0.22, vol: 0.22, at: i * 0.13, type: 'triangle' }); bell(f * 2, i * 0.13, 0.1, 0.3); });
      [N.C5, N.E5, N.G5, N.C6].forEach(function (f) { tone({ f: f, dur: 1.5, vol: 0.13, at: 0.55, type: 'triangle', att: 0.03 }); });
      tone({ f: 130.8, dur: 1.6, vol: 0.3, at: 0.55 });
    },
    sweep: function () {
      [N.G4, N.C5, N.E5, N.G5, N.C6, N.E6].forEach(function (f, i) { tone({ f: f, dur: 0.2, vol: 0.22, at: i * 0.1, type: 'triangle' }); bell(f * 2, i * 0.1, 0.1, 0.3); });
      [N.C5, N.E5, N.G5, N.C6, N.E6].forEach(function (f) { tone({ f: f, dur: 2.2, vol: 0.12, at: 0.65, type: 'triangle', att: 0.03 }); });
      tone({ f: 65.4, dur: 2.2, vol: 0.4, at: 0.65 });
      for (var k = 0; k < 14; k++) bell(1600 + Math.random() * 2600, 0.8 + k * 0.1, 0.07, 0.3);
    },
    lose: function () { tone({ f: N.A4, dur: 0.35, vol: 0.2, type: 'triangle' }); tone({ f: N.F4, dur: 0.35, vol: 0.2, type: 'triangle', at: 0.3 }); tone({ f: N.D4, dur: 0.9, vol: 0.2, type: 'triangle', at: 0.6, att: 0.02 }); },
    draw: function () { tone({ f: N.E4, dur: 0.3, vol: 0.2, type: 'triangle' }); tone({ f: N.G4, dur: 0.6, vol: 0.2, type: 'triangle', at: 0.28 }); },
    // 会場ランクが上がった
    rankup: function () {
      [N.C5, N.C5, N.G5, N.E5, N.G5, N.C6].forEach(function (f, i) { tone({ f: f, dur: 0.16, vol: 0.24, at: i * 0.12, type: 'square' }); });
      [N.C5, N.E5, N.G5, N.C6].forEach(function (f) { tone({ f: f, dur: 1.6, vol: 0.12, at: 0.76, type: 'triangle', att: 0.03 }); });
      for (var k = 0; k < 12; k++) bell(1700 + Math.random() * 2400, 0.8 + k * 0.1, 0.07, 0.3);
    }
  };

  // ===== B: やわらか（木琴と、丸い低い音。耳にやさしい） =====
  var B = {
    tap: function () { mar(vary(520), 0, 0.22, 0.09); },
    back: function () { mar(vary(390), 0, 0.2, 0.09); },
    tab: function () { mar(660, 0, 0.16, 0.06); },
    pick: function () { mar(vary(700), 0, 0.18, 0.1); mar(1050, 0.04, 0.1, 0.08); },
    card: function () { noise({ f: 1200, to: 600, dur: 0.1, vol: 0.2, type: 'lowpass' }); mar(vary(880), 0.04, 0.16, 0.22); },
    flip: function () { noise({ f: 1200, to: 2200, dur: 0.09, vol: 0.15 }); mar(600, 0.02, 0.1, 0.08); },
    tear: function () { noise({ f: 700, to: 3000, dur: 0.5, vol: 0.28, q: 0.5 }); mar(330, 0.42, 0.2, 0.22); },
    place: function () { tone({ f: vary(140), to: 60, dur: 0.2, vol: 0.5 }); mar(280, 0, 0.2, 0.15); },
    clash: function () { tone({ f: 100, to: 40, dur: 0.4, vol: 0.6 }); noise({ f: 500, to: 150, dur: 0.3, vol: 0.4, type: 'lowpass' }); mar(196, 0.02, 0.25, 0.2); },
    stageWin: function () { [N.C5, N.E5, N.G5, N.C6].forEach(function (f, i) { mar(f, i * 0.1, 0.26, 0.4); }); pad([N.C4, N.G4], 0.3, 0.6, 0.12, 'sine'); },
    stageLose: function () { mar(N.G4, 0, 0.24, 0.3); mar(N.Eb4, 0.22, 0.24, 0.5); },
    stageDraw: function () { mar(N.E4, 0, 0.22, 0.2); mar(N.E4, 0.18, 0.22, 0.3); },
    stack: function (lv) { var s = [N.G4, N.A4, N.C5, N.D5, N.E5]; for (var i = 0; i < Math.min(5, 2 + (lv || 1)); i++) mar(s[i], i * 0.08, 0.22, 0.3); },
    rare: function (lv) {
      lv = lv || 2;
      var seq = [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6].slice(0, lv + 1), rounds = lv >= 4 ? 2 : 1, gap = 0.09, t = 0;
      for (var r = 0; r < rounds; r++) { seq.forEach(function (f) { mar(f, t, 0.24, 0.35 + lv * 0.05); t += gap; }); }   // 上がっていく木琴（SSSR から2回り）
      pad([N.C4, N.E4, N.G4], 0.05, 0.8 + lv * 0.35, 0.09 + lv * 0.01, 'sine');
      tone({ f: lv >= 4 ? 65.4 : 98, dur: 0.7 + lv * 0.2, vol: 0.28 + lv * 0.04, at: 0.02 });
      if (lv >= 3) pad([N.C5, N.E5, N.G5, N.C6], t, 1.0 + (lv - 3) * 0.6, 0.08, 'sine');
      if (lv >= 4) sparkle(t, 8 + (lv - 4) * 4, 0.05);
    },
    win: function () {
      [N.C5, N.E5, N.G5, N.C6, N.E6].forEach(function (f, i) { mar(f, i * 0.12, 0.28, 0.4); });
      pad([N.C4, N.E4, N.G4, N.C5], 0.6, 1.6, 0.11, 'sine'); tone({ f: N.C3, dur: 1.6, vol: 0.3, at: 0.6 });
    },
    sweep: function () {
      [N.G4, N.C5, N.E5, N.G5, N.C6, N.E6, N.G6].forEach(function (f, i) { mar(f, i * 0.1, 0.28, 0.4); });
      [N.G6, N.E6, N.C6, N.G6].forEach(function (f, i) { mar(f, 0.75 + i * 0.12, 0.2, 0.4); });
      pad([N.C4, N.E4, N.G4, N.C5, N.E5], 0.7, 2.3, 0.1, 'sine'); tone({ f: 65.4, dur: 2.3, vol: 0.38, at: 0.7 });
      sparkle(1.0, 10, 0.05);
    },
    lose: function () { mar(N.A4, 0, 0.24, 0.4); mar(N.F4, 0.32, 0.24, 0.4); mar(N.D4, 0.64, 0.24, 0.9); tone({ f: N.D3, dur: 1.0, vol: 0.2, at: 0.64, att: 0.03 }); },
    draw: function () { mar(N.E4, 0, 0.22, 0.3); mar(N.G4, 0.26, 0.22, 0.6); },
    rankup: function () {
      [N.C5, N.D5, N.E5, N.G5, N.C6, N.E6].forEach(function (f, i) { mar(f, i * 0.11, 0.28, 0.4); });
      pad([N.C4, N.E4, N.G4, N.C5], 0.7, 1.7, 0.11, 'sine'); tone({ f: N.C3, dur: 1.7, vol: 0.3, at: 0.7 });
      sparkle(0.8, 10, 0.05);
    }
  };

  // ===== C: ピコピコ（昔のゲーム機のような音。はっきり聞こえる） =====
  var C = {
    tap: function () { chip(vary(1320), 0, 0.04, 0.09); },
    back: function () { chip(vary(660), 0, 0.05, 0.09); },
    tab: function () { chip(990, 0, 0.03, 0.07); chip(1320, 0.03, 0.03, 0.07); },
    pick: function () { chip(880, 0, 0.04, 0.09); chip(1175, 0.04, 0.05, 0.09); },
    card: function () { tone({ f: 400, to: 1200, dur: 0.08, vol: 0.1, type: 'square' }); },
    flip: function () { tone({ f: 1200, to: 600, dur: 0.07, vol: 0.09, type: 'square' }); },
    tear: function () { for (var i = 0; i < 7; i++) noise({ f: 2500 + i * 700, dur: 0.04, vol: 0.22, type: 'highpass', at: i * 0.05 }); chip(1760, 0.36, 0.08, 0.09); },
    place: function () { tone({ f: 220, to: 110, dur: 0.1, vol: 0.13, type: 'square' }); tone({ f: 90, to: 50, dur: 0.12, vol: 0.4 }); },
    clash: function () { noise({ f: 1200, to: 300, dur: 0.2, vol: 0.45 }); tone({ f: 220, to: 55, dur: 0.25, vol: 0.2, type: 'sawtooth' }); },
    stageWin: function () { [N.C5, N.E5, N.G5].forEach(function (f, i) { chip(f, i * 0.07, 0.07, 0.11); }); chip(N.C6, 0.21, 0.3, 0.11); chip(N.C4, 0.21, 0.3, 0.2, 'triangle'); },
    stageLose: function () { chip(N.G4, 0, 0.12, 0.1); chip(N.E4, 0.12, 0.12, 0.1); chip(N.C4, 0.24, 0.3, 0.1); },
    stageDraw: function () { chip(N.E4, 0, 0.1, 0.1); chip(N.E4, 0.14, 0.2, 0.1); },
    stack: function (lv) { var s = [N.C5, N.E5, N.G5, N.C6, N.E6]; for (var i = 0; i < Math.min(5, 2 + (lv || 1)); i++) chip(s[i], i * 0.05, 0.06, 0.1); },
    rare: function (lv) {
      lv = lv || 2;
      var base = [N.C5, N.E5, N.G5], t = 0, oct, i;
      for (oct = 0; oct < lv - 1; oct++) for (i = 0; i < 3; i++) { chip(base[i] * Math.pow(2, oct % 3), t, 0.055, 0.1); t += 0.055; }   // 速い分散和音が、1オクターブずつ上がる
      chip(N.C6 * (lv >= 4 ? 2 : 1), t, 0.35 + lv * 0.12, 0.11);
      chip(lv >= 4 ? N.C3 : N.C4, 0, t + 0.35 + lv * 0.12, 0.22, 'triangle');
      if (lv >= 3) chip(N.G5, t, 0.35 + lv * 0.12, 0.07);
      if (lv >= 4) for (i = 0; i < 6 + (lv - 4) * 6; i++) chip([N.C6, N.E6, N.G6, N.C7][i % 4], t + 0.2 + i * 0.07, 0.05, 0.06);
    },
    win: function () {
      [N.G4, N.C5, N.E5, N.G5].forEach(function (f, i) { chip(f, i * 0.1, 0.09, 0.11); });
      chip(N.E5, 0.4, 0.1, 0.11); chip(N.G5, 0.5, 0.6, 0.11); chip(N.E5, 0.5, 0.6, 0.06);
      [N.C4, N.C4, N.C4, N.C4].forEach(function (f, i) { chip(f, i * 0.1, 0.09, 0.2, 'triangle'); }); chip(N.C3, 0.5, 0.6, 0.25, 'triangle');
    },
    sweep: function () {
      [N.G4, N.C5, N.E5, N.G5, N.C6, N.E6].forEach(function (f, i) { chip(f, i * 0.08, 0.075, 0.11); });
      [N.D6, N.E6, N.G6].forEach(function (f, i) { chip(f, 0.5 + i * 0.1, 0.09, 0.11); });
      chip(N.C7, 0.8, 0.9, 0.1); chip(N.E6, 0.8, 0.9, 0.06); chip(N.G5, 0.8, 0.9, 0.06); chip(N.C3, 0.8, 0.9, 0.28, 'triangle');
      for (var i = 0; i < 12; i++) chip([N.C6, N.E6, N.G6, N.C7][i % 4], 1.0 + i * 0.06, 0.05, 0.05);
    },
    lose: function () { chip(N.C5, 0, 0.18, 0.1); chip(N.B4, 0.2, 0.18, 0.1); chip(N.Bb4, 0.4, 0.22, 0.1); chip(N.A4, 0.64, 0.6, 0.1); chip(N.A3, 0.64, 0.6, 0.2, 'triangle'); },
    draw: function () { chip(N.E4, 0, 0.1, 0.1); chip(N.G4, 0.12, 0.1, 0.1); chip(N.E4, 0.24, 0.25, 0.1); },
    rankup: function () {
      [N.C5, N.E5, N.G5, N.C6, N.G5].forEach(function (f, i) { chip(f, i * 0.09, 0.08, 0.11); });
      chip(N.C6, 0.45, 0.8, 0.11); chip(N.E5, 0.45, 0.8, 0.06); chip(N.C3, 0.45, 0.8, 0.26, 'triangle');
      for (var i = 0; i < 10; i++) chip([N.E6, N.G6, N.C7][i % 3], 0.55 + i * 0.07, 0.05, 0.05);
    }
  };
  // ===== D: 見本の「型」を数字で読んで、PM が作り直した音（12/05）=====
  // 見本 = 効果音ラボの定番の音（snd/lab/）。読んだのは 長さ・山の位置・大きさの動き・おおよその高さ だけ（tools/snd_analyze.py）。
  // 音そのものは写していない（高さの並び・音色はこのゲーム用に作った）。PM は耳で聞けないので、良し悪しは内田さんの耳で決める。
  function brass(f, at, dur, vol) {          // ラッパのような音（のこぎり波＋三角波。立ち上がりを少し遅く）
    tone({ f: f, at: at, dur: dur, vol: (vol || 0.2) * 0.55, type: 'sawtooth', att: 0.025 });
    tone({ f: f, at: at, dur: dur, vol: vol || 0.2, type: 'triangle', att: 0.02 });
    tone({ f: f * 2, at: at, dur: dur * 0.7, vol: (vol || 0.2) * 0.25, type: 'sine', att: 0.03 });
  }
  function shine(f, at, n, step, vol) { for (var i = 0; i < n; i++) bell(f * [1, 1.26, 1.5, 2][i % 4], at + i * (step || 0.06), vol || 0.07, 0.3); }   // きらきらの粒
  var D = {
    tap: function () { tone({ f: 1046, dur: 0.17, vol: 0.3, att: 0.002 }); tone({ f: 2093, dur: 0.08, vol: 0.09, att: 0.002 }); },                              // 見本: 高めの1音がすっと消える
    back: function () { tone({ f: 330, to: 247, dur: 0.11, vol: 0.3, type: 'triangle', att: 0.003 }); },                                                       // 見本: 低めの短い1音
    tab: function () { tone({ f: 1318, dur: 0.06, vol: 0.22, att: 0.002 }); noise({ f: 4000, dur: 0.02, vol: 0.06, type: 'highpass' }); },                    // 見本: 高い点のような音
    pick: function () { tone({ f: 988, dur: 0.1, vol: 0.26, att: 0.002 }); tone({ f: 1480, at: 0.055, dur: 0.12, vol: 0.15, att: 0.002 }); },                 // 見本: 1000Hz あたりの短い音
    flip: function () { noise({ f: 1300, to: 5200, dur: 0.22, vol: 0.24, q: 0.7, att: 0.12 }); noise({ f: 6500, at: 0.19, dur: 0.05, vol: 0.14, type: 'highpass' }); },   // 見本: 後ろへ向けてふくらむ紙の音
    tear: function () {                                                                                                                                         // 見本: だんだん大きくなって、まん中すぎが山
      noise({ f: 450, to: 4200, dur: 0.52, vol: 0.3, q: 0.6, att: 0.3 });
      for (var i = 0; i < 6; i++) noise({ f: 2600 + i * 700, at: 0.14 + i * 0.055, dur: 0.035, vol: 0.07 + i * 0.015, type: 'highpass' });
      noise({ f: 1800, to: 700, at: 0.5, dur: 0.22, vol: 0.1 });
    },
    card: function () {                                                                                                                                         // 見本: 札を扇に開く。細かい粒が続いて、後ろの方が山
      for (var i = 0; i < 6; i++) noise({ f: 2200 + i * 450, at: i * 0.075, dur: 0.06, vol: 0.08 + i * 0.028, q: 1.3 });
      noise({ f: 3600, to: 1500, at: 0.47, dur: 0.17, vol: 0.2 });
    },
    stack: function (k) {                                                                                                                                       // 見本: きらっ（すぐ山が来て、尾を引く）
      var b = [659, 784, 988][Math.min(2, (k || 1) - 1)];
      bell(b, 0, 0.2, 0.55); bell(b * 1.5, 0.08, 0.22, 0.6); bell(b * 2, 0.16, 0.14, 0.5); noise({ f: 8000, at: 0.02, dur: 0.25, vol: 0.05, type: 'highpass' });
      if ((k || 1) >= 3) shine(b * 2, 0.3, 8, 0.05, 0.08);
    },
    rare: function (lv) {
      lv = lv || 2;
      if (lv <= 2) {                                                                                                                                            // 見本: シャキーン（最初から山・高い音が1秒のびる）
        noise({ f: 7000, dur: 0.12, vol: 0.2, type: 'highpass', att: 0.002 });
        tone({ f: 880, to: 1760, dur: 0.09, vol: 0.22, type: 'sawtooth', att: 0.002 });
        bell(1760, 0.05, 0.24, 1.1); bell(2637, 0.07, 0.14, 0.9); tone({ f: 1768, at: 0.05, dur: 1.0, vol: 0.08 });
        shine(1760, 0.2, 6, 0.09, 0.06);
        return;
      }
      // 見本: ジャジャーン（短い一打ち → 長くのびる和音。低い音が下で支える）
      var up = lv >= 5 ? 1.335 : (lv === 4 ? 1.189 : 1), L2 = lv >= 4 ? 1.9 : 1.5;
      [523, 659, 784].forEach(function (f) { brass(f * up, 0, 0.13, 0.17); });
      tone({ f: 117 * up, at: 0, dur: 0.16, vol: 0.3, type: 'triangle' }); noise({ f: 3000, dur: 0.08, vol: 0.2, att: 0.002 });
      [523, 659, 784, 1046].forEach(function (f) { brass(f * up, 0.2, L2, 0.18); });
      tone({ f: 117 * up, at: 0.2, dur: L2, vol: 0.32, type: 'triangle', att: 0.01 }); tone({ f: 58.5 * up, at: 0.2, dur: L2 * 0.8, vol: 0.22, type: 'sine' });
      noise({ f: 6000, at: 0.2, dur: 0.5, vol: 0.14, type: 'highpass', att: 0.003 });
      shine(1568 * up, 0.35, lv >= 4 ? 18 : 10, 0.07, 0.07);
      if (lv >= 5) { [523, 784, 1046, 1568].forEach(function (f, i) { bell(f * up * 2, 1.0 + i * 0.09, 0.12, 0.7); }); }
    },
    place: function () { noise({ f: 900, dur: 0.05, vol: 0.32, type: 'lowpass', att: 0.002 }); tone({ f: 190, to: 85, dur: 0.09, vol: 0.32, att: 0.002 }); noise({ f: 5000, dur: 0.02, vol: 0.1, type: 'highpass' }); },   // 見本: 短いトン
    clash: function () {                                                                                                                                        // 見本: 打ち合う金物。最初が山、0.3秒あたりにもう一打ち
      noise({ f: 5200, dur: 0.09, vol: 0.34, type: 'highpass', att: 0.001 }); tone({ f: 310, to: 140, dur: 0.13, vol: 0.3, type: 'sawtooth', att: 0.002 });
      tone({ f: 2637, dur: 0.42, vol: 0.12 }); tone({ f: 3560, dur: 0.3, vol: 0.07 }); tone({ f: 4190, dur: 0.22, vol: 0.05 });
      noise({ f: 4200, at: 0.24, dur: 0.07, vol: 0.2, type: 'highpass', att: 0.001 }); tone({ f: 940, at: 0.24, dur: 0.3, vol: 0.1 }); tone({ f: 2793, at: 0.24, dur: 0.3, vol: 0.07 });
    },
    stageWin: function () { mar(392, 0, 0.26, 0.2); mar(587, 0.09, 0.26, 0.22); bell(1175, 0.18, 0.24, 0.6); bell(1568, 0.2, 0.1, 0.5); },                      // 見本: 低い音 → 高い音へ上がって決まる
    stageLose: function () { tone({ f: 104, dur: 0.42, vol: 0.2, type: 'sawtooth', att: 0.01 }); tone({ f: 110, dur: 0.42, vol: 0.18, type: 'square', att: 0.01 }); },   // 見本: ブー（低い音が同じ大きさで続く）
    stageDraw: function () { tone({ f: 440, dur: 0.16, vol: 0.24, type: 'triangle', att: 0.004 }); tone({ f: 440, at: 0.19, dur: 0.22, vol: 0.2, type: 'triangle', att: 0.004 }); },   // 見本: 同じ高さの音
    win: function () {                                                                                                                                          // 見本: ラッパのファンファーレ（タタ・ター。まん中すぎが山）
      brass(523, 0, 0.14, 0.2); brass(523, 0.17, 0.14, 0.2); brass(659, 0.34, 0.16, 0.22); brass(784, 0.53, 0.2, 0.24);
      [523, 659, 784, 1046].forEach(function (f) { brass(f, 0.78, 1.0, 0.2); });
      tone({ f: 131, at: 0.78, dur: 0.9, vol: 0.28, type: 'triangle' }); noise({ f: 6000, at: 0.78, dur: 0.3, vol: 0.12, type: 'highpass', att: 0.003 });
      shine(1568, 0.95, 8, 0.08, 0.06);
    },
    sweep: function () {                                                                                                                                        // 見本: 歓声と拍手（4秒）。うちはファンファーレ＋歓声＋手びょうし
      brass(523, 0, 0.12, 0.2); brass(659, 0.14, 0.12, 0.2); brass(784, 0.28, 0.12, 0.22); brass(1046, 0.42, 0.22, 0.24);
      [659, 784, 1046, 1318].forEach(function (f) { brass(f, 0.7, 1.3, 0.2); });
      tone({ f: 131, at: 0.7, dur: 1.2, vol: 0.3, type: 'triangle' });
      noise({ f: 1500, at: 0.5, dur: 3.2, vol: 0.2, q: 0.5, att: 0.5 }); noise({ f: 2800, at: 0.6, dur: 3.0, vol: 0.12, q: 0.6, att: 0.8 });   // 歓声
      for (var i = 0; i < 26; i++) noise({ f: 2400 + Math.random() * 1500, at: 0.8 + i * 0.105 + Math.random() * 0.03, dur: 0.035, vol: 0.13 * (1 - i / 34), q: 1.4, att: 0.001 });   // 拍手
      shine(1568, 1.0, 16, 0.09, 0.06);
    },
    lose: function () {                                                                                                                                         // 見本: 暗い下がる旋律（2.5秒・最初が山・こもった音）
      [[440, 0], [392, 0.42], [349, 0.84], [330, 1.26]].forEach(function (x, i) {
        tone({ f: x[0], at: x[1], dur: i === 3 ? 1.15 : 0.5, vol: 0.26 - i * 0.03, type: 'triangle', att: 0.02 });
        tone({ f: x[0] / 2, at: x[1], dur: i === 3 ? 1.15 : 0.5, vol: 0.2 - i * 0.02, type: 'sine', att: 0.02 });
      });
      tone({ f: 82, at: 1.26, dur: 1.1, vol: 0.22, type: 'sine' });
    },
    draw: function () {                                                                                                                                         // 見本: ちゃんちゃん（一打ち・間・一打ち）
      [294, 370, 440].forEach(function (f) { tone({ f: f, dur: 0.16, vol: 0.2, type: 'triangle', att: 0.004 }); });
      [294, 370, 440].forEach(function (f) { tone({ f: f, at: 0.5, dur: 0.14, vol: 0.2, type: 'triangle', att: 0.004 }); });
      tone({ f: 147, at: 0.5, dur: 0.35, vol: 0.24, type: 'triangle' }); tone({ f: 1175, at: 0.5, dur: 0.2, vol: 0.08 });
    },
    rankup: function () {                                                                                                                                       // 見本: レベルアップ（上がっていって、0.4秒あたりが山、あとは余いん）
      [523, 659, 784, 1046].forEach(function (f, i) { mar(f, i * 0.085, 0.24, 0.2); tone({ f: f, at: i * 0.085, dur: 0.1, vol: 0.1, type: 'square', att: 0.003 }); });
      [784, 1046, 1318, 1568].forEach(function (f) { bell(f, 0.38, 0.17, 1.4); });
      tone({ f: 131, at: 0.38, dur: 1.0, vol: 0.26, type: 'triangle' }); noise({ f: 7000, at: 0.38, dur: 0.4, vol: 0.1, type: 'highpass', att: 0.003 });
      shine(2093, 0.5, 14, 0.075, 0.06);
    }
  };
  // ===== L: 効果音ラボの音（mp3 のファイル。snd/lab/。規約＝ゲームへの組みこみ可・クレジット不要。outputs/hit_song_cards/snd_lab_note.md）=====
  // 公開する時の注意: 効果音ラボは「音を一覧して鳴らす画面」を再配布として禁じている。sim/sound_picker.html は手元で選ぶためのページなので、公開する物には入れない。
  var BASE = (function () { try { return root.document.currentScript.src.replace(/js\/sound\.js.*$/, 'snd/'); } catch (e) { return 'snd/'; } })(), FILES = {};
  function playFile(path, vol) {
    try { var a = FILES[path] ? FILES[path].cloneNode() : (FILES[path] = new root.Audio(BASE + path)); a.volume = Math.min(1, (vol || 0.6) * 1.45 * vf()); var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) { /* 鳴らせなくても、ゲームは止めない */ }
  }
  var L = {};
  Object.keys(A).forEach(function (n) { L[n] = function (arg) { playFile('lab/' + (n === 'rare' ? ((arg || 2) >= 3 ? 'rare_2' : 'rare_1') : n) + '.mp3'); }; });
  // ===== E・F: 内田さんが「直したい」と印を付けた場面の、直した版（12/05）。E・F にあるのは rare と sweep だけ =====
  // 選ばれていたのはどちらも A（きらきら）。A の弱い所 = 溜めが細い・決めの一打ちが無い・SR が3音で終わる・段ごとの差が小さい、と読んで直した
  var E = {
    rare: function (lv) {                                   // E: 溜め → パーン → きらきら（A の鈴はそのまま、下に太い音と一打ちを足す）
      lv = lv || 2;
      var pre = [0.22, 0.4, 0.62, 0.8][lv - 2] || 0.22, up = lv >= 5 ? 1.122 : 1, r, k;
      noise({ f: 500, to: 6000, dur: pre, vol: 0.16 + lv * 0.02, q: 0.8, att: pre * 0.85 });                                // 溜め（吸いこまれる風）
      tone({ f: 220, to: 880 * up, dur: pre, vol: 0.1, type: 'triangle', att: pre * 0.7 });
      for (r = 0; r < 2 + lv * 2; r++) bell(1568 + r * 120, pre * Math.sqrt(r / (2 + lv * 2)), 0.05 + r * 0.008, 0.12);     // 鈴がだんだん速く
      var t0 = pre, hold = 0.5 + (lv - 2) * 0.45;
      tone({ f: 150, to: 50, at: t0, dur: 0.22, vol: 0.32, att: 0.002 });                                                    // パーン（低い一打ち）
      noise({ f: 6500, at: t0, dur: 0.18 + lv * 0.05, vol: 0.13, type: 'highpass', att: 0.002 });                            // 明るいはじけ
      (lv >= 4 ? [N.C5, N.E5, N.G5, N.C6, N.E6] : (lv === 3 ? [N.C5, N.E5, N.G5, N.C6] : [N.E5, N.G5, N.C6])).forEach(function (f) {
        bell(f * up, t0, 0.125, hold + 0.4); tone({ f: f * up, at: t0, dur: hold, vol: 0.065, type: 'triangle', att: 0.01 });
      });
      tone({ f: (lv >= 4 ? 65.4 : 130.8) * up, at: t0, dur: hold, vol: 0.22, type: 'sine' });
      if (lv >= 3) [N.G5, N.C6, N.E6, N.G6, N.C7].slice(0, lv).forEach(function (f, i) { bell(f * up, t0 + 0.14 + i * 0.07, 0.12, 0.5); });   // かけ上がり
      for (k = 0; k < (lv - 1) * 6; k++) bell(1700 + Math.random() * 2600, t0 + 0.25 + k * (hold + 0.5) / ((lv - 1) * 6), 0.06, 0.28);   // きらきらの雨
      if (lv >= 4) { var t1 = t0 + 0.75; [N.G5, N.C6, N.E6, N.G6].forEach(function (f) { bell(f * up, t1, 0.12, 1.3); }); brass(N.C5 * up, t1, 1.0, 0.07); brass(N.G5 * up, t1, 1.0, 0.06); noise({ f: 7000, at: t1, dur: 0.4, vol: 0.14, type: 'highpass', att: 0.003 }); }   // SSSR: もう一度、上で決める
      if (lv >= 5) { var t2 = t0 + 1.5; [N.C6, N.E6, N.G6, N.C7].forEach(function (f, i) { bell(f * up, t2 + i * 0.05, 0.13, 1.5); }); tone({ f: 65.4 * up, at: t2, dur: 1.3, vol: 0.24, type: 'sine' }); tone({ f: 150, to: 50, at: t2, dur: 0.22, vol: 0.3, att: 0.002 }); }   // 最大: 3度目の決め
    },
    sweep: function () {                                    // E: 勝ちどきのファンファーレ（タッタカター・タッタター → 長い和音 → きらきら）
      [[N.G4, 0, 0.11], [N.C5, 0.12, 0.11], [N.E5, 0.24, 0.11], [N.G5, 0.36, 0.3], [N.E5, 0.72, 0.11], [N.G5, 0.84, 0.11], [N.C6, 0.96, 0.4]].forEach(function (x) { brass(x[0], x[1], x[2], 0.2); bell(x[0] * 2, x[1], 0.1, 0.3); });
      [0, 0.36, 0.72, 0.96].forEach(function (t) { tone({ f: 110, to: 60, at: t, dur: 0.14, vol: 0.34, att: 0.002 }); });                  // ティンパニ
      var t0 = 1.42, k;
      [N.C5, N.E5, N.G5, N.C6, N.E6].forEach(function (f) { brass(f, t0, 1.7, 0.13); bell(f * 2, t0, 0.1, 1.6); });
      tone({ f: 65.4, at: t0, dur: 1.7, vol: 0.38, type: 'sine' }); tone({ f: 130, to: 48, at: t0, dur: 0.25, vol: 0.5, att: 0.002 });
      noise({ f: 6000, at: t0, dur: 1.2, vol: 0.18, type: 'highpass', att: 0.002 });
      [0.48, 0.6].forEach(function (d) { tone({ f: 98, to: 60, at: t0 + d, dur: 0.12, vol: 0.3, att: 0.002 }); });
      for (k = 0; k < 20; k++) bell(1600 + Math.random() * 2800, t0 + 0.15 + k * 0.085, 0.06, 0.3);
      bell(N.C7, t0 + 1.5, 0.16, 1.2); bell(N.G6, t0 + 1.5, 0.1, 1.2);
    }
  };
  var F = {
    rare: function (lv) {                                   // F: 小太鼓のロール → ジャーン（ラッパと鈴）→ きらきら
      lv = lv || 2;
      var roll = [0.3, 0.55, 0.85, 1.1][lv - 2] || 0.3, n = Math.round(roll / 0.045), i, k;
      for (i = 0; i < n; i++) noise({ f: 1900, at: i * 0.045, dur: 0.04, vol: 0.06 + 0.2 * i / n, q: 1.2, att: 0.001 });               // ロール（だんだん大きく）
      if (lv >= 4) tone({ f: 98, to: 196, dur: roll, vol: 0.14, type: 'triangle', att: roll * 0.8 });
      var t0 = roll + 0.03, hold = 0.7 + (lv - 2) * 0.4;
      noise({ f: 5000, at: t0, dur: 0.9 + lv * 0.25, vol: 0.2, type: 'highpass', att: 0.002 });                                        // シンバル
      tone({ f: 130, to: 48, at: t0, dur: 0.25, vol: 0.5, att: 0.002 });                                                               // 大太鼓
      [N.C5, N.E5, N.G5, N.C6].forEach(function (f) { brass(f, t0, hold, 0.13); bell(f * 2, t0, 0.12, hold); });
      tone({ f: 65.4, at: t0, dur: hold, vol: 0.34, type: 'sine' });
      if (lv >= 3) [N.E6, N.G6, N.C7].forEach(function (f, j) { bell(f, t0 + 0.2 + j * 0.09, 0.15, 0.6); });
      for (k = 0; k < (lv - 1) * 5; k++) bell(1800 + Math.random() * 2400, t0 + 0.3 + k * hold / ((lv - 1) * 5), 0.06, 0.28);
      if (lv >= 4) { var t1 = t0 + hold * 0.55; tone({ f: 130, to: 48, at: t1, dur: 0.25, vol: 0.45, att: 0.002 }); [N.E5, N.G5, N.C6, N.E6].forEach(function (f) { brass(f, t1, 1.1, 0.12); }); noise({ f: 6000, at: t1, dur: 0.7, vol: 0.16, type: 'highpass', att: 0.002 }); }
      if (lv >= 5) { var t2 = t0 + hold * 0.55 + 0.6; tone({ f: 130, to: 48, at: t2, dur: 0.25, vol: 0.45, att: 0.002 }); [N.G5, N.C6, N.E6, N.G6].forEach(function (f) { brass(f, t2, 1.4, 0.12); bell(f * 2, t2, 0.1, 1.4); }); }
    },
    sweep: function () {                                    // F: お祭り（太鼓 ドンドンドン → 鈴のかけ上がり → 歓声と手びょうし）
      var t0 = 1.0, i, k;
      [0, 0.16, 0.32].forEach(function (t, j) { tone({ f: 140 - j * 10, to: 50, at: t, dur: 0.2, vol: 0.5, att: 0.002 }); noise({ f: 600, at: t, dur: 0.05, vol: 0.2, type: 'lowpass', att: 0.001 }); });
      [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6, N.C7].forEach(function (f, j) { bell(f, 0.48 + j * 0.07, 0.2, 0.5); mar(f, 0.48 + j * 0.07, 0.12, 0.2); });
      [N.C5, N.E5, N.G5, N.C6].forEach(function (f) { tone({ f: f, at: t0, dur: 2.0, vol: 0.12, type: 'triangle', att: 0.02 }); bell(f * 2, t0, 0.14, 1.8); });
      tone({ f: 65.4, at: t0, dur: 2.0, vol: 0.38, type: 'sine' }); tone({ f: 130, to: 48, at: t0, dur: 0.25, vol: 0.5, att: 0.002 });
      noise({ f: 1400, at: t0 - 0.1, dur: 2.6, vol: 0.16, q: 0.5, att: 0.4 }); noise({ f: 2600, at: t0, dur: 2.4, vol: 0.1, q: 0.6, att: 0.6 });   // 歓声
      for (i = 0; i < 8; i++) { noise({ f: 2200, at: t0 + 0.25 + i * 0.25, dur: 0.05, vol: 0.2, q: 1.3, att: 0.001 }); noise({ f: 3000, at: t0 + 0.262 + i * 0.25, dur: 0.04, vol: 0.12, q: 1.3, att: 0.001 }); }   // そろった手びょうし
      for (k = 0; k < 18; k++) bell(1600 + Math.random() * 2800, t0 + 0.1 + k * 0.11, 0.06, 0.3);
    }
  };
  // G・H: 9番（レアな札が出た）の短い版。内田さん「もうちょっと短く、テンションが上がるような感じに」（12/05）
  // 短くする = 溜めを0.1秒に・余いんを短く。上げる = 音がかけ上がる・段が上がるほど全体の高さも上がる（ド→レ→ミ→ファ）
  var G2 = {
    rare: function (lv) {                                   // G: シュッ → パーン → 鈴がかけ上がって キーン
      lv = lv || 2;
      var up = [1, 1.122, 1.26, 1.335][lv - 2] || 1, t0 = 0.09, n = 2 + lv, gap = 0.042, i, sc = [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6, N.C7, N.C7 * 1.26];
      tone({ f: 400, to: 2400 * up, dur: 0.09, vol: 0.13, type: 'sawtooth', att: 0.005 }); noise({ f: 1500, to: 8000, dur: 0.09, vol: 0.14, q: 0.8, att: 0.06 });   // シュッ
      tone({ f: 150, to: 55, at: t0, dur: 0.16, vol: 0.32, att: 0.002 }); noise({ f: 6500, at: t0, dur: 0.1, vol: 0.14, type: 'highpass', att: 0.002 });           // パーン
      [N.C5, N.E5, N.G5].forEach(function (f) { brass(f * up, t0, 0.16, 0.1); bell(f * 2 * up, t0, 0.1, 0.25); });
      for (i = 0; i < n; i++) bell(sc[i] * up, t0 + 0.06 + i * gap, 0.13, 0.22);                                                                                   // かけ上がり
      var t1 = t0 + 0.06 + n * gap, tail = 0.22 + (lv - 2) * 0.12;
      bell(sc[n - 1] * up, t1, 0.16, tail + 0.2); bell(sc[n - 1] * up * 1.5, t1, 0.08, tail); tone({ f: 130.8 * up, at: t1, dur: tail, vol: 0.2, type: 'sine' });  // キーン
      if (lv >= 3) [N.C5, N.E5, N.G5, N.C6].forEach(function (f) { tone({ f: f * up, at: t1, dur: tail, vol: 0.06, type: 'triangle', att: 0.01 }); });
      if (lv >= 4) { tone({ f: 150, to: 55, at: t1, dur: 0.16, vol: 0.3, att: 0.002 }); [N.C5, N.E5, N.G5, N.C6].forEach(function (f) { brass(f * up, t1, tail, 0.08); }); noise({ f: 7000, at: t1, dur: 0.25, vol: 0.12, type: 'highpass', att: 0.002 }); }
      if (lv >= 5) for (i = 0; i < 8; i++) bell(2000 + Math.random() * 2400, t1 + 0.08 + i * 0.05, 0.06, 0.2);
    }
  };
  var H2 = {
    rare: function (lv) {                                   // H: タ・タ・ターン！（一打ちごとに高さが上がって、最後で決める）
      lv = lv || 2;
      var up = [1, 1.122, 1.26, 1.335][lv - 2] || 1, hits = lv >= 4 ? [0, 0.08, 0.16, 0.24] : [0, 0.09, 0.18], tl = hits[hits.length - 1], tail = 0.3 + (lv - 2) * 0.13, i, top = Math.pow(1.0595, (hits.length - 1) * 2);
      hits.forEach(function (t, j) {
        var last = j === hits.length - 1, sh = up * Math.pow(1.0595, j * 2);
        (last ? [N.C5, N.E5, N.G5, N.C6] : [N.C5, N.E5, N.G5]).forEach(function (f) { brass(f * sh, t, last ? tail : 0.06, last ? 0.11 : 0.09); if (last) bell(f * 2 * sh, t, 0.1, tail + 0.15); });
        tone({ f: 150, to: 55, at: t, dur: last ? 0.18 : 0.07, vol: last ? 0.32 : 0.2, att: 0.002 });
        noise({ f: last ? 6500 : 3000, at: t, dur: last ? 0.2 : 0.04, vol: last ? 0.15 : 0.1, type: 'highpass', att: 0.002 });
      });
      tone({ f: 130.8 * up * top, at: tl, dur: tail, vol: 0.2, type: 'sine' });
      for (i = 0; i < (lv - 1) * 3; i++) bell(2000 + Math.random() * 2400, tl + 0.05 + i * 0.045, 0.06, 0.2);
    }
  };
  // 16番（完全勝利）: 内田さん「勝った時がファンファーレ。それプラス、おーっという歓声プラス拍手」（12/05）
  G2.sweep = function () {                                  // G: ファンファーレ（15番と同じ音）＋ 少し遅れて 歓声と拍手（どちらも効果音ラボ）
    playFile('lab/win.mp3', 0.6);
    root.setTimeout(function () { playFile('lab/sweep.mp3', 0.5); }, 550);
  };
  H2.sweep = function () {                                  // H: ファンファーレ（15番と同じ音）＋ PM が作った「おーっ」と拍手
    var t0 = 0.5, i;
    playFile('lab/win.mp3', 0.6);
    if (!ctx) return;
    noise({ f: 480, to: 760, at: t0, dur: 2.4, vol: 0.26, q: 1.6, att: 0.35 });                    // おーっ（「お」の口の形の高さ 500・900 あたりをふくらませる）
    noise({ f: 900, to: 1150, at: t0, dur: 2.3, vol: 0.16, q: 1.8, att: 0.4 });
    noise({ f: 2600, at: t0 + 0.1, dur: 2.2, vol: 0.07, q: 0.6, att: 0.6 });
    [147, 165, 196, 220, 247].forEach(function (f, j) { tone({ f: f, to: f * 1.12, at: t0 + j * 0.03, dur: 1.6, vol: 0.035, type: 'sawtooth', att: 0.3 }); });   // 声の芯（大ぜいの声が少しずつ上がる）
    for (i = 0; i < 70; i++) noise({ f: 1900 + Math.random() * 1900, at: t0 + 0.45 + i * 0.038 + Math.random() * 0.03, dur: 0.03, vol: 0.11 * (1 - i / 95), q: 1.5, att: 0.001 });   // 拍手（ばらばらの手）
  };
  // ===== R1〜R5: ぶつかりの音の候補（12/05 夜 内田さん「カードがぶつかる音を、バンドどうしがぶつかった時のような音に。ギターのジャーン、対バンの音。5つ作って」）=====
  // ぜんぶ、このゲームのために組んだ合成の音（借り物の音は使っていない）。ギター = のこぎり波の和音をひずませて、弦を少しずつずらして鳴らす
  var gcurve = null;
  function gtr(fs, at, dur, vol, strum, bright, drive) {
    var t0 = ctx.currentTime + (at || 0), ws = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), i;
    if (!gcurve) { gcurve = {}; }
    var dk = drive || 6;
    if (!gcurve[dk]) { var cv = new Float32Array(1024); for (i = 0; i < 1024; i++) { var x = i * 2 / 1024 - 1; cv[i] = Math.tanh(x * dk); } gcurve[dk] = cv; }
    ws.curve = gcurve[dk]; lp.type = 'lowpass'; lp.frequency.setValueAtTime(bright || 2600, t0); lp.frequency.exponentialRampToValueAtTime(Math.max(500, (bright || 2600) * 0.45), t0 + dur); lp.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    ws.connect(lp); lp.connect(g); g.connect(out);
    fs.forEach(function (f, k) {
      var o = ctx.createOscillator(), og = ctx.createGain(), ts = t0 + k * (strum === undefined ? 0.012 : strum);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f * (1 + (Math.random() - 0.5) * 0.005), ts);
      og.gain.setValueAtTime(0.0001, ts); og.gain.exponentialRampToValueAtTime(0.24, ts + 0.006); og.gain.exponentialRampToValueAtTime(0.03, ts + dur);
      o.connect(og); og.connect(ws); o.start(ts); o.stop(t0 + dur + 0.05);
    });
  }
  function kick(at, vol) { tone({ f: 150, to: 42, at: at, dur: 0.24, vol: vol || 0.7 }); noise({ f: 2500, at: at, dur: 0.02, vol: 0.2, type: 'highpass' }); }
  function snare(at, vol) { noise({ f: 1900, at: at, dur: 0.15, vol: vol || 0.45, q: 0.6 }); tone({ f: 200, to: 130, at: at, dur: 0.1, vol: 0.25, type: 'triangle' }); }
  function tom(f, at, vol) { tone({ f: f, to: f * 0.6, at: at, dur: 0.16, vol: vol || 0.45 }); }
  function crash(at, vol, dur) { noise({ f: 6500, to: 4200, at: at, dur: dur || 0.9, vol: vol || 0.28, type: 'highpass', q: 0.4 }); noise({ f: 9000, at: at, dur: 0.12, vol: (vol || 0.28) * 0.8, type: 'highpass' }); }
  var PE = [82.4, 123.5, 164.8, 247, 329.6], PA = [110, 164.8, 220, 329.6, 440], PD = [146.8, 220, 293.7, 440], PG = [98, 146.8, 196, 293.7, 392];      // パワーコード（E・A・D・G）
  var R1 = { clash: function () { gtr(PE, 0, 1.15, 0.34, 0.014, 2400, 7); kick(0, 0.6); } };                                                                 // ギターのジャーン（低い・王道）
  var R2 = { clash: function () { gtr(PA, 0, 1.2, 0.11, 0.01, 3200, 6); kick(0, 0.25); crash(0, 0.105, 1.0); } };   /* 12/05 夜 内田さん「ちょっと大きい」→ 約7割（0.22・0.5・0.21）→ 12/06 朝「まだ大きい。この半分に」→ 3つとも半分（はじめは 0.32・0.7・0.3） */                                                  // バンドの一発（ギター＋バスドラ＋シンバル）
  var R3 = { clash: function () { gtr(PE, 0, 0.11, 0.3, 0.004, 2000, 8); kick(0, 0.6); gtr(PE, 0.17, 1.0, 0.34, 0.012, 2800, 7); snare(0.17, 0.4); crash(0.17, 0.26, 0.9); } };   // ジャッ・ジャーン（2発）
  var R4 = { clash: function () { snare(0, 0.4); tom(180, 0.08, 0.45); tom(140, 0.16, 0.45); tom(105, 0.24, 0.5); kick(0.33, 0.7); gtr(PD, 0.33, 1.0, 0.33, 0.012, 2800, 6); crash(0.33, 0.3, 1.0); } };   // ドラムのフィル → ジャーン
  var R5 = { clash: function () { gtr(PE, 0, 0.36, 0.3, 0.012, 2200, 7); kick(0, 0.55); gtr(PA.map(function (f) { return f * 2; }), 0.15, 0.36, 0.24, 0.01, 4200, 5); snare(0.15, 0.3); gtr(PG, 0.34, 0.95, 0.34, 0.006, 3000, 7); kick(0.34, 0.7); crash(0.34, 0.28, 0.9); } };   // 低いギターと高いギターのかけ合い → いっしょにジャーン
  var SETS = { A: A, B: B, C: C, D: D, E: E, F: F, G: G2, H: H2, L: L, R1: R1, R2: R2, R3: R3, R4: R4, R5: R5 };
  // 12/05 内田さんが聞いて選んだ音（はじめて開いた端末でも、この選び方で鳴る。端末の中に選び直した記録があれば、そちらが先）
  var DEF = { tap: 'A', back: 'A', tab: 'C', pick: 'A', flip: 'D', tear: 'D', card: 'C', stack: 'D', rare: 'G', place: 'D', clash: 'R2', stageWin: 'A', stageLose: 'L', stageDraw: 'D', win: 'L', sweep: 'G', lose: 'C', draw: 'D', rankup: 'D' };
  S.cur = function (name) { var v = S.pick[name]; return (v && SETS[v] && SETS[v][name]) ? v : (DEF[name] || 'A'); };
  S.hasFx = function (name, v) { return !!(SETS[v] && SETS[v][name]); };
  S.note = { rare: { E: '溜め→パーン→きらきら', F: '太鼓のロール→ジャーン', G: '短い: シュッ→パーン→かけ上がり', H: '短い: タ・タ・ターン！' }, sweep: { E: 'ファンファーレ', F: 'お祭り（太鼓と歓声）', G: '15番のファンファーレ＋歓声と拍手（サイトの音）', H: '15番のファンファーレ＋歓声と拍手（歓声は PM 作）' } };
  S.sets = { A: 'きらきら（鈴と紙）', B: 'やわらか（木琴）', C: 'ピコピコ（ゲーム機）', D: 'PM 作（見本を踏まえて作り直し）', E: '直し1（12/05）', F: '直し2（12/05）', G: '短い版1（12/05）', H: '短い版2（12/05）', L: '効果音ラボ（サイトの音）' };
  S.sets.R1 = 'ぶつかり用1'; S.sets.R2 = 'ぶつかり用2'; S.sets.R3 = 'ぶつかり用3'; S.sets.R4 = 'ぶつかり用4'; S.sets.R5 = 'ぶつかり用5';
  S.note.clash = { R1: 'ギターのジャーン（低い・王道）', R2: 'バンドの一発（ギター＋バスドラ＋シンバル）', R3: 'ジャッ・ジャーン（2発）', R4: 'ドラムのフィル → ジャーン', R5: '低いギターと高いギターのかけ合い → ジャーン' };
  S.names = Object.keys(A);
  function fx(name, v) { var set = SETS[v || S.cur(name)] || A; return set[name] || A[name]; }

  S.play = function (name, arg, delay) {
    if (FX[name] || SK[name]) return S.fx(name, arg, delay);      // 12/23 足した音（必殺技・メダル・SSSR）は、新しい表を先に見る
    if (!S.on || !A[name]) return;
    var run = function () { if (S.cur(name) !== 'L' && !ready()) return; try { fx(name)(arg); } catch (e) { /* 音が出せなくても、ゲームは止めない */ } };
    if (delay) setTimeout(run, delay); else run();
  };
  // 聞き比べ用: 選んでいない音も鳴らせる（音の入切に関係なく鳴る）
  S.audition = function (name, v, arg) { if (v !== 'L' && !ready()) return; if (!A[name]) return; try { fx(name, v)(arg); } catch (e) { /* 聞き比べで出せない音は、黙って飛ばす */ } };
  S.setPick = function (name, v) {
    if (name === '*') S.names.forEach(function (n) { S.pick[n] = v; }); else S.pick[name] = v;
    try { root.localStorage.setItem(PKEY, JSON.stringify(S.pick)); } catch (e) { /* 記録できない時も、その場の選び方は効く */ }
  };
  S.toggle = function () {
    S.on = !S.on;
    try { root.localStorage.setItem(KEY, S.on ? '1' : '0'); } catch (e) { /* 記録できない時も、その場の切りかえは効く */ }
    if (S.on) S.play('tap'); else S.bgm(false);
    return S.on;
  };

  // ===== BGM（対戦の間だけ流す。曲の試し聞きの枠とぶつからないように、ほかの面では流さない）=====
  // 候補: A=おまつり（明るい・速め）／B=夜のフェス（ゆったり）／C=ピコピコ。'0'=なし（最初はこれ）
  // 1小節=8つの刻み。和音の進みを4小節でくり返す。音はぜんぶここで作る（ほかの人の曲を借りない）
  S.bgms = { '0': 'なし', A: 'おまつり（明るい・速め）', B: '夜のフェス（ゆったり）', C: 'ピコピコ',
    D: 'PM 作 フェスの朝（鉄琴・明るい）', E: 'PM 作 ステージ裏（わくわく・少し速い）',
    G: '直し1 ピコピコ改（旋律が8小節つづく・高い音ひかえめ）', H: '直し2 ピコピコゆったり（耳にやさしい）',
    K1: 'たたかい1 王道（短調・まっすぐ）', K2: 'たたかい2 かけ足（低音がはねる）', K3: 'たたかい3 落ち着き（ゆっくりめ・長く聞ける）',
    K4: 'たたかい4 勇ましい（明るめ）', K5: 'たたかい5 強敵（重い）', K6: 'たたかい6 フェス（短調で踊れる）',
    F1: 'サイトの曲 おどれグロッケンシュピール（OpenTracks・しゃろう）', F2: 'サイトの曲 SUMMER TRIANGLE（OpenTracks・しゃろう）',
    F3: 'サイトの曲 ハッピータイム（甘茶の音楽工房）', F4: 'サイトの曲 ピコピコディスコ（甘茶の音楽工房）' };
  // サイトの曲（mp3）。決まり: OpenTracks は「音源を取り出しにくくする」か「ゲームの利用規約に、音源の抜き出し・ゲームの外での利用の禁止を書く」が条件。甘茶は BGM としてだけ。くわしくは outputs/hit_song_cards/snd_bgm_note.md
  var BGFILE = { F1: 'bgm/opentracks_1.mp3', F2: 'bgm/opentracks_2.mp3', F3: 'bgm/amacha_1.mp3', F4: 'bgm/amacha_2.mp3' }, bgAudio = null;
  function mf(n) { return n === null ? null : 440 * Math.pow(2, (n - 69) / 12); }     // 音の番号（60=まん中のド）→ 高さ
  // D・E の旋律（8小節ぶん。数字は音の番号・null は休み）。見本から読んだのは 速さ（1分に119〜130拍）と明るさ、鉄琴が主役という型だけ。旋律は PM が書いた
  var MEL_D = [[76, null, 79, null, 84, null, 79, 76], [74, null, 79, null, 83, null, 79, null], [72, null, 76, null, 81, null, 76, 72], [72, null, 77, null, 81, 79, 77, null],
               [76, null, 79, null, 84, null, 88, null], [83, null, 79, null, 76, null, 79, null], [81, null, 77, null, 84, null, 81, 77], [79, null, 83, null, 86, null, null, null]];
  var MEL_E = [[69, null, null, 72, null, 76, null, 77], [79, null, 77, null, 76, null, 74, null], [76, null, null, 71, null, 74, null, 76], [72, null, null, null, 69, null, 72, 74],
               [77, null, null, 81, null, 84, null, 81], [79, null, 83, null, 86, null, 83, null], [84, null, 83, null, 81, null, 79, 76], [81, null, null, null, null, null, 76, 79]];
  // G・H: 選ばれた C（ピコピコ）の直し。C の弱い所 = 4小節のくり返しで単調・高い四角い音が続いて耳が疲れる、と読んで直した
  var MEL_G = [[84, null, 79, 84, null, 88, 86, null], [86, null, 83, 86, null, 91, null, 86], [84, null, 81, 84, null, 88, null, 84], [83, null, 79, null, 76, null, 79, 83],
               [84, null, 81, 84, null, 89, 88, null], [88, null, 84, null, 79, null, 84, 88], [86, null, 89, 86, null, 81, null, 86], [91, null, null, 86, null, 83, 86, null]];
  var MEL_H = [[null, 72, null, 76, 77, null, 76, null], [74, null, null, 79, null, null, 74, null], [null, 71, null, 76, 79, null, 76, null], [72, null, null, 76, null, null, 69, null],
               [null, 72, null, 76, 77, null, 81, null], [79, null, null, 74, null, null, 71, null], [72, null, 76, null, 79, null, 84, null], [null, null, 79, null, 76, null, null, null]];
  var BG = {
    G: { bpm: 132,
      chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [52, 55, 59], [53, 57, 60], [60, 64, 67], [50, 53, 57], [55, 59, 62]].map(function (c) { return c.map(mf); }),
      bass: [48, 43, 45, 40, 41, 48, 38, 43].map(mf),
      step: function (c, b, i, t, d, g, bar) {
        var m = MEL_G[(bar || 0) % 8][i];
        if (m !== null) { tone({ f: mf(m - 12), abs: t, dur: d * 1.6, vol: 0.085, type: 'square', att: 0.004, dst: g }); tone({ f: mf(m), abs: t + d * 0.5, dur: d * 0.6, vol: 0.022, type: 'square', att: 0.003, dst: g }); }   // 旋律（1つ下の高さ）＋半拍おくれの小さなこだま
        tone({ f: c[[0, 1, 2, 1][i % 4]], abs: t, dur: d * 0.5, vol: 0.04, type: 'square', att: 0.003, dst: g });                               // 分散和音（小さく）
        tone({ f: b * (i % 4 === 2 ? 2 : 1), abs: t, dur: d * 0.8, vol: i % 2 ? 0.16 : 0.3, type: 'triangle', dst: g });                         // ベース
        if (i % 4 === 0) tone({ f: 120, to: 46, abs: t, dur: 0.1, vol: 0.36, dst: g });
        if (i % 4 === 2) noise({ f: 2600, abs: t, dur: 0.06, vol: 0.14, dst: g });
        if (i % 2 === 1) noise({ f: 8000, abs: t, dur: 0.025, vol: 0.05, type: 'highpass', dst: g });
        if ((bar || 0) % 8 === 7 && i >= 6) noise({ f: 2000 + i * 200, abs: t, dur: 0.05, vol: 0.14, dst: g });                                  // 8小節めの終わりの タタ
      } },
    H: { bpm: 104,
      chords: [[53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67], [60, 64, 67]].map(function (c) { return c.map(mf); }),
      bass: [41, 43, 40, 45, 41, 43, 48, 48].map(mf),
      step: function (c, b, i, t, d, g, bar) {
        var m = MEL_H[(bar || 0) % 8][i];
        if (m !== null) { tone({ f: mf(m), abs: t, dur: d * 2.2, vol: 0.11, type: 'triangle', att: 0.008, dst: g }); tone({ f: mf(m), abs: t, dur: d * 1.2, vol: 0.03, type: 'square', att: 0.006, dst: g }); }   // 旋律（丸い音に、四角い音を少しだけ）
        if (i === 0 || i === 4) c.forEach(function (f) { tone({ f: f, abs: t, dur: d * 3.4, vol: 0.05, type: 'triangle', att: 0.03, dst: g }); });   // 和音（ふわっと）
        if (i === 0 || i === 3 || i === 4) tone({ f: b * 2, abs: t, dur: d * 1.4, vol: 0.28, type: 'triangle', dst: g });                        // ベース
        if (i === 0 || i === 4) tone({ f: 105, to: 46, abs: t, dur: 0.1, vol: 0.26, dst: g });
        if (i === 2 || i === 6) noise({ f: 6000, abs: t, dur: 0.04, vol: 0.05, type: 'highpass', dst: g });
      } },
    D: { bpm: 122,
      chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [60, 64, 67], [52, 55, 59], [53, 57, 60], [55, 59, 62]].map(function (c) { return c.map(mf); }),
      bass: [36, 43, 45, 41, 36, 40, 41, 43].map(mf),
      step: function (c, b, i, t, d, g, bar) {
        var m = MEL_D[(bar || 0) % 8][i];
        if (m !== null) { tone({ f: mf(m), abs: t, dur: d * 2.4, vol: 0.2, type: 'sine', att: 0.003, dst: g }); tone({ f: mf(m) * 3, abs: t, dur: d * 0.7, vol: 0.035, type: 'sine', att: 0.002, dst: g }); }   // 鉄琴（主役）
        if (i % 2 === 1) c.forEach(function (f) { tone({ f: f, abs: t, dur: d * 0.55, vol: 0.075, type: 'triangle', att: 0.004, dst: g }); });      // 裏で刻む和音（ちゃっ・ちゃっ）
        tone({ f: b * (i % 2 ? 4 : 2), abs: t, dur: d * 0.85, vol: i % 2 ? 0.2 : 0.32, type: 'triangle', dst: g });                                // はねるベース（下・上・下・上）
        if (i % 2 === 0) tone({ f: 120, to: 46, abs: t, dur: 0.12, vol: 0.42, dst: g });                                                           // ドン（4つ打ち）
        if (i % 4 === 2) { noise({ f: 1700, abs: t, dur: 0.08, vol: 0.2, dst: g }); noise({ f: 2600, abs: t + 0.012, dur: 0.05, vol: 0.12, dst: g }); }   // 手びょうし
        if (i % 2 === 1) noise({ f: 8000, abs: t, dur: 0.035, vol: 0.09, type: 'highpass', dst: g });                                              // 裏のチッ
        if ((bar || 0) % 8 === 7 && i >= 4) noise({ f: 900 + i * 300, abs: t, dur: 0.06, vol: 0.14, dst: g });                                     // 8小節めの終わりの タタタタ
      } },
    E: { bpm: 132,
      chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59], [57, 60, 64]].map(function (c) { return c.map(mf); }),
      bass: [45, 41, 43, 45, 41, 43, 40, 45].map(mf),
      step: function (c, b, i, t, d, g, bar) {
        var m = MEL_E[(bar || 0) % 8][i];
        if (m !== null) { tone({ f: mf(m), abs: t, dur: d * 1.9, vol: 0.13, type: 'triangle', att: 0.012, dst: g }); tone({ f: mf(m) * 2, abs: t, dur: d * 1.2, vol: 0.05, type: 'sine', att: 0.01, dst: g }); }   // 旋律（やわらかい笛のような音）
        if (i === 0 || i === 3 || i === 6) c.forEach(function (f) { tone({ f: f, abs: t, dur: d * 1.3, vol: 0.07, type: 'sawtooth', att: 0.01, dst: g }); });   // 和音（タン・タ・タン）
        tone({ f: b * 2, abs: t, dur: d * 0.8, vol: i % 4 === 0 ? 0.32 : 0.22, type: 'triangle', dst: g });                                        // 走るベース（8つ）
        if (i === 0 || i === 5) tone({ f: 115, to: 45, abs: t, dur: 0.12, vol: 0.42, dst: g });                                                    // ドン
        if (i === 2 || i === 6) noise({ f: 1900, abs: t, dur: 0.09, vol: 0.2, dst: g });                                                           // タン
        noise({ f: 7500, abs: t, dur: 0.03, vol: i % 2 ? 0.045 : 0.08, type: 'highpass', dst: g });                                                // チッ
      } },
    A: { bpm: 126, chords: [[N.C4, N.E4, N.G4], [N.A3, N.C4, N.E4], [N.F3, N.A3, N.C4], [N.G3, N.B3, N.D4]], bass: [N.C3 / 2, N.A3 / 2, N.F3 / 2, N.G3 / 2],
      step: function (c, b, i, t, d, g) {
        var arp = [0, 1, 2, 1, 0, 2, 1, 2];
        tone({ f: c[arp[i]] * 2, abs: t, dur: d * 0.9, vol: 0.2, type: 'sine', att: 0.004, dst: g });                          // 木琴の分散和音
        if (i % 2 === 0) tone({ f: b * 2, abs: t, dur: d * 1.6, vol: 0.34, type: 'triangle', dst: g });                         // ベース（4分音符）
        if (i % 4 === 0) tone({ f: 110, to: 45, abs: t, dur: 0.12, vol: 0.45, dst: g });                                        // ドン
        if (i % 4 === 2) noise({ f: 1800, abs: t, dur: 0.07, vol: 0.2, dst: g });                                               // タン
        noise({ f: 7000, abs: t, dur: 0.03, vol: i % 2 ? 0.05 : 0.09, type: 'highpass', dst: g });                              // チッ
      } },
    B: { bpm: 88, chords: [[N.F3, N.A3, N.C4, N.E4], [N.G3, N.B3, N.D4], [N.E3, N.G3, N.B3], [N.A3, N.C4, N.E4]], bass: [N.F3 / 2, N.G3 / 2, N.E3 / 2, N.A3 / 2],
      step: function (c, b, i, t, d, g) {
        if (i === 0) { c.forEach(function (f) { tone({ f: f, abs: t, dur: d * 8, vol: 0.09, type: 'triangle', att: 0.25, dst: g }); }); tone({ f: b * 2, abs: t, dur: d * 7, vol: 0.3, type: 'sine', att: 0.02, dst: g }); }   // ふわっとした和音とベース
        var mel = [null, 2, null, 1, 2, null, 0, null][i];
        if (mel !== null) tone({ f: c[mel] * 2, abs: t, dur: d * 2.2, vol: 0.16, type: 'sine', att: 0.006, dst: g });           // ぽろん
        if (i === 4) noise({ f: 5000, abs: t, dur: 0.12, vol: 0.05, type: 'highpass', dst: g });
      } },
    C: { bpm: 138, chords: [[N.C4, N.E4, N.G4], [N.G3, N.B3, N.D4], [N.A3, N.C4, N.E4], [N.F3, N.A3, N.C4]], bass: [N.C3, N.G3 / 2, N.A3 / 2, N.F3 / 2],
      step: function (c, b, i, t, d, g) {
        var arp = [0, 2, 1, 2, 0, 2, 1, 2], mel = [2, null, 2, 1, null, 0, 1, null][i];
        tone({ f: c[arp[i]], abs: t, dur: d * 0.8, vol: 0.05, type: 'square', att: 0.003, dst: g });
        if (mel !== null) tone({ f: c[mel] * 4, abs: t, dur: d * 1.5, vol: 0.07, type: 'square', att: 0.003, dst: g });
        if (i % 2 === 0) tone({ f: b, abs: t, dur: d * 1.5, vol: 0.3, type: 'triangle', dst: g });
        if (i % 4 === 2) noise({ f: 3000, abs: t, dur: 0.05, vol: 0.12, type: 'highpass', dst: g });
      } }
  };
  // ===== たたかいの曲 K1〜K6（12/05）。昔のゲーム機の RPG の戦闘曲の「型」で、PM が書いた曲 =====
  // 型 = 短調（K4 だけ長調）・走る低音・四角い音の旋律と分散和音・打楽器。派手すぎないように、旋律は1つ下の高さで鳴らし、大きさもひかえめ。
  // 書き方: ch = 16小節の和音（前半8・後半8）／mel = 1小節8つ（8分音符）。'-' は音をのばす・休む
  var CH = { Am: [57, 60, 64], A: [57, 61, 64], Bb: [58, 62, 65], Bm: [59, 62, 66], B: [59, 63, 66], C: [60, 64, 67], Cm: [60, 63, 67], Dm: [50, 53, 57], D: [50, 54, 57], Eb: [51, 55, 58], Em: [52, 55, 59], E: [52, 56, 59], F: [53, 57, 60], Fm: [53, 56, 60], G: [55, 59, 62], Gm: [55, 58, 62], Ab: [56, 60, 63],
    FM7: [53, 57, 60, 64], Em7: [52, 55, 59, 62], Dm7: [50, 53, 57, 60], G7: [55, 59, 62, 65], CM7: [60, 64, 67, 71], Am7: [57, 60, 64, 67] };
  function nn(tk) {                                                    // 'c#5' → 音の番号（'-' は null）
    if (tk === '-') return null;
    var m = /^([a-g])([#b]?)(\d)$/.exec(tk); if (!m) throw new Error('音の名前が読めない: ' + tk);
    return 12 * (+m[3] + 1) + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1]] + (m[2] === '#' ? 1 : (m[2] === 'b' ? -1 : 0));
  }
  function hit(kind, t, g, v) {                                        // 打楽器（ドン・タン・チッ）
    if (kind === 'k') tone({ f: 118, to: 45, abs: t, dur: 0.1, vol: 0.36 * v, dst: g });
    else if (kind === 's') { noise({ f: 2300, abs: t, dur: 0.07, vol: 0.15 * v, dst: g }); tone({ f: 190, to: 140, abs: t, dur: 0.05, vol: 0.1 * v, dst: g }); }
    else noise({ f: 8000, abs: t, dur: 0.025, vol: 0.05 * v, type: 'highpass', dst: g });
  }
  var DRUM = {                                                         // 1小節8つのうち、どこで何を鳴らすか
    rock: ['kh', 'h', 'sh', 'h', 'kh', 'k', 'sh', 'h'], fast: ['kh', 'h', 'sh', 'kh', 'kh', 'h', 'sh', 'h'], soft: ['k', '', 'h', '', 'k', '', 'sh', ''],
    four: ['k', 'h', 'ks', 'h', 'k', 'h', 'ks', 'h'], heavy: ['kh', '', 'sh', 'k', 'kh', '', 'sh', 'k']
  };
  function mk(o) {
    var bars = o.ch.split(' '), mel = o.mel.map(function (b) { var r = b.split(' ').map(nn); if (r.length !== 8) throw new Error('1小節は8つ: ' + b); return r; });
    if (bars.length !== mel.length) throw new Error('和音と旋律の小節の数がちがう');
    return { bpm: o.bpm, chords: bars.map(function (n) { return CH[n].map(mf); }), bass: bars.map(function (n) { return mf(48 + CH[n][0] % 12); }),
      step: function (c, b, i, t, d, g, bar) {
        bar = (bar || 0) % mel.length;
        var row = mel[bar], m = row[i], len = 1, k, late = bar >= mel.length / 2;
        if (m !== null) {                                                                                       // 旋律（次の音まで のばす）
          for (k = i + 1; k < 8 && row[k] === null; k++) len++;
          tone({ f: mf(m - 12), abs: t, dur: d * len * 0.92, vol: o.lv, type: o.lead, att: 0.006, dst: g });
          if (late) tone({ f: mf(m), abs: t, dur: d * len * 0.8, vol: o.lv * 0.28, type: o.lead, att: 0.006, dst: g });   // 後半は、上の高さをうすく重ねて盛り上げる
          else tone({ f: mf(m - 12), abs: t + d * 1.5, dur: d * 0.5, vol: o.lv * 0.22, type: o.lead, att: 0.004, dst: g });   // 前半は、小さなこだま
        }
        if (o.arp) { var a = [0, 1, 2, 1], x = i * 2;                                                           // 分散和音（16分音符）
          tone({ f: c[a[x % 4]], abs: t, dur: d * 0.4, vol: o.arp, type: 'square', att: 0.003, dst: g });
          tone({ f: c[a[(x + 1) % 4]], abs: t + d / 2, dur: d * 0.4, vol: o.arp * 0.8, type: 'square', att: 0.003, dst: g }); }
        if (o.pad && i % 4 === 0) c.forEach(function (f) { tone({ f: f, abs: t, dur: d * 3.6, vol: o.pad, type: 'triangle', att: 0.02, dst: g }); });
        // 低音
        if (o.bass === 'drive') tone({ f: b * (i === 3 || i === 7 ? 2 : 1), abs: t, dur: d * 0.8, vol: i % 2 ? 0.2 : 0.3, type: 'triangle', dst: g });
        else if (o.bass === 'gallop') { tone({ f: b, abs: t, dur: d * 0.45, vol: 0.3, type: 'triangle', dst: g }); if (i % 2) tone({ f: b, abs: t + d / 2, dur: d * 0.4, vol: 0.22, type: 'triangle', dst: g }); }
        else if (o.bass === 'walk') tone({ f: b * [1, 1, 1.5, 1, 2, 1, 1.5, 1][i], abs: t, dur: d * 0.85, vol: i % 2 ? 0.18 : 0.28, type: 'triangle', dst: g });
        else if (o.bass === 'four') tone({ f: b * (i % 2 ? 2 : 1), abs: t, dur: d * 0.7, vol: i % 2 ? 0.2 : 0.3, type: 'triangle', dst: g });
        else if (o.bass === 'heavy') { if (i === 0 || i === 3 || i === 4 || i === 6) { tone({ f: b, abs: t, dur: d * 1.3, vol: 0.3, type: 'triangle', dst: g }); tone({ f: b / 2, abs: t, dur: d * 1.3, vol: 0.22, type: 'sine', dst: g }); } }
        // 打楽器（8小節ごとの終わりは タタタタ）
        var dr = DRUM[o.drum][i], fill = bar % 8 === 7 && i >= 6;
        if (dr.indexOf('k') >= 0) hit('k', t, g, o.dv); if (dr.indexOf('s') >= 0) hit('s', t, g, o.dv); if (dr.indexOf('h') >= 0) hit('h', t, g, o.dv);
        if (fill) { hit('s', t, g, o.dv * 0.8); hit('s', t + d / 2, g, o.dv); }
      } };
  }
  BG.K1 = mk({ bpm: 144, lead: 'square', lv: 0.075, arp: 0.03, bass: 'drive', drum: 'rock', dv: 1,
    ch: 'Am Am F G Am Am F E F G Em Am F G E E',
    mel: ['e5 - a5 - e5 - c5 e5', 'd5 - c5 b4 a4 - - -', 'f5 - a5 - f5 - c5 f5', 'e5 - d5 b4 g4 - b4 d5', 'e5 - a5 - c6 - b5 a5', 'g5 - e5 - a5 - - -', 'a5 - f5 - c5 - f5 a5', 'g#5 - e5 - b4 - e5 g#5',
          'a5 - - c6 a5 - f5 -', 'b5 - - d6 b5 - g5 -', 'g5 - - b5 g5 - e5 -', 'a5 - e5 - c5 - e5 a5', 'c6 - a5 - f5 - a5 c6', 'd6 - b5 - g5 - b5 d6', 'e6 - - - b5 - g#5 -', 'e5 g#5 b5 e6 - - - -'] });
  BG.K2 = mk({ bpm: 152, lead: 'square', lv: 0.07, arp: 0.025, bass: 'gallop', drum: 'fast', dv: 0.9,
    ch: 'Em Em C D Em Em C B C D Bm Em C D B B',
    mel: ['b4 - e5 - g5 - f#5 e5', 'b4 - - - e5 f#5 g5 -', 'e5 - g5 - c6 - b5 g5', 'a5 - f#5 - d5 - f#5 a5', 'b5 - g5 - e5 - g5 b5', 'e6 - - - b5 - - -', 'c6 - b5 - g5 - e5 g5', 'f#5 - d#5 - b4 - d#5 f#5',
          'g5 e5 g5 c6 - - b5 -', 'a5 f#5 a5 d6 - - c6 -', 'b5 - f#5 - d5 - f#5 b5', 'g5 - e5 - b4 - - -', 'e5 g5 c6 - e6 - c6 -', 'f#5 a5 d6 - f#6 - d6 -', 'd#6 - b5 - f#5 - b5 d#6', 'b5 - - - f#5 - b4 -'] });
  BG.K3 = mk({ bpm: 126, lead: 'triangle', lv: 0.15, arp: 0.02, pad: 0.04, bass: 'walk', drum: 'soft', dv: 0.8,
    ch: 'Dm Bb C Dm Dm Bb C A Gm C F Dm Gm A Dm Dm',
    mel: ['d5 - - f5 - a5 - -', 'g5 - f5 - d5 - - -', 'e5 - - g5 - c6 - -', 'a5 - - - f5 - d5 -', 'd5 - - f5 - a5 - d6', 'c6 - bb5 - f5 - - -', 'g5 - - e5 - c5 - e5', 'e5 - c#5 - a4 - c#5 e5',
          'g5 - bb5 - d6 - bb5 -', 'g5 - e5 - c5 - e5 g5', 'a5 - - c6 - a5 f5 -', 'f5 - d5 - a4 - - -', 'bb5 - g5 - d5 - g5 bb5', 'a5 - e5 - c#5 - e5 a5', 'd6 - - a5 - f5 - d5', 'd5 - - - - - - -'] });
  BG.K4 = mk({ bpm: 138, lead: 'square', lv: 0.07, arp: 0.028, bass: 'drive', drum: 'rock', dv: 0.9,
    ch: 'C G Am Em F C Dm G Am Em F C F G C C',
    mel: ['g5 - c6 - - g5 e5 g5', 'd6 - b5 - g5 - - -', 'c6 - a5 - e5 - a5 c6', 'b5 - g5 - e5 - - -', 'a5 - c6 - f6 - e6 c6', 'e6 - c6 - g5 - - -', 'f5 a5 d6 - f5 a5 d6 -', 'd6 - b5 - g5 a5 b5 -',
          'e6 - - c6 a5 - c6 -', 'b5 - - g5 e5 - g5 -', 'a5 - - f5 c5 - f5 a5', 'g5 - e5 - c5 - e5 g5', 'a5 c6 f6 - e6 - c6 -', 'b5 d6 g6 - f6 - d6 -', 'e6 - c6 - g5 - c6 e6', 'c6 - - - - - g5 -'] });
  BG.K5 = mk({ bpm: 132, lead: 'square', lv: 0.07, arp: 0.022, pad: 0.03, bass: 'heavy', drum: 'heavy', dv: 1,
    ch: 'Cm Cm Ab Bb Cm Cm Ab G Fm G Cm Ab Fm G Cm G',
    mel: ['c5 - - eb5 - - g5 -', 'f5 - eb5 - c5 - - -', 'c5 - - eb5 - - ab5 -', 'g5 - f5 - d5 - f5 -', 'c5 - eb5 - g5 - c6 -', 'bb5 - g5 - eb5 - - -', 'ab5 - - c6 - ab5 eb5 -', 'g5 - d5 - b4 - d5 g5',
          'f5 ab5 c6 - - ab5 f5 -', 'g5 b5 d6 - - b5 g5 -', 'eb6 - c6 - g5 - c6 eb6', 'c6 - ab5 - eb5 - - -', 'f5 - ab5 - c6 - f6 -', 'd6 - b5 - g5 - b5 d6', 'c6 - - - g5 - eb5 -', 'd5 - g5 - b5 - d6 -'] });
  BG.K6 = mk({ bpm: 128, lead: 'square', lv: 0.07, arp: 0.022, pad: 0.03, bass: 'four', drum: 'four', dv: 0.9,
    ch: 'Am Em F G Am Em F E Dm G C Am Dm E Am Am',
    mel: ['- a5 - a5 c6 - a5 -', '- g5 - g5 b5 - g5 -', '- a5 - a5 c6 - f5 -', 'g5 - b5 - d6 - b5 -', '- e5 a5 - c6 - e6 -', '- e5 g5 - b5 - e6 -', 'f6 - e6 - c6 - a5 -', 'g#5 - b5 - e6 - - -',
          'd6 - - f6 d6 - a5 -', 'd6 - - g6 d6 - b5 -', 'e6 - - g6 e6 - c6 -', 'c6 - a5 - e5 - a5 -', 'f5 a5 d6 - f5 a5 d6 -', 'e5 g#5 b5 - e5 g#5 b5 -', 'a5 - c6 - e6 - a6 -', 'a5 - - - - - e5 -'] });
  // ===== 最初の画面の音楽 M1〜M5（12/05）。ほんのり流す、やさしい曲。旋律はぜんぶ PM が書いた =====
  // lead = 旋律の音色（bell=オルゴール／ep=電気ピアノ風／mar=木琴）・arp = 分散和音を鳴らす刻み（和音の何番目の音か。null は休み）・bass = 低音を鳴らす刻み（倍率。0 は休み）・perc = 打楽器（''／shaker／soft）
  function mkHome(o) {
    var bars = o.ch.split(' '), mel = o.mel.map(function (b) { var r = b.split(' ').map(nn); if (r.length !== 8) throw new Error('1小節は8つ: ' + b); return r; });
    if (bars.length !== mel.length) throw new Error('和音と旋律の小節の数がちがう');
    return { bpm: o.bpm, chords: bars.map(function (n) { return CH[n].map(mf); }), bass: bars.map(function (n) { return mf(48 + CH[n][0] % 12); }),
      step: function (c, b, i, t, d, g, bar) {
        var row = mel[(bar || 0) % mel.length], m = row[i], len = 1, k, f;
        if (m !== null) {
          for (k = i + 1; k < 8 && row[k] === null; k++) len++;
          f = mf(m);
          if (o.lead === 'bell') { tone({ f: f, abs: t, dur: Math.max(0.9, d * len * 1.5), vol: o.lv, type: 'sine', att: 0.003, dst: g }); tone({ f: f * 2, abs: t, dur: 0.5, vol: o.lv * 0.28, type: 'sine', att: 0.002, dst: g }); tone({ f: f * 3.01, abs: t, dur: 0.22, vol: o.lv * 0.1, type: 'sine', att: 0.002, dst: g }); }
          else if (o.lead === 'ep') { tone({ f: f, abs: t, dur: d * len * 1.25, vol: o.lv, type: 'sine', att: 0.006, dst: g }); tone({ f: f, abs: t, dur: d * len, vol: o.lv * 0.35, type: 'triangle', att: 0.006, dst: g }); tone({ f: f * 2, abs: t, dur: 0.3, vol: o.lv * 0.18, type: 'sine', att: 0.004, dst: g }); }
          else { tone({ f: f, abs: t, dur: 0.42, vol: o.lv, type: 'sine', att: 0.003, dst: g }); tone({ f: f * 4, abs: t, dur: 0.07, vol: o.lv * 0.16, type: 'sine', att: 0.002, dst: g }); }
        }
        if (o.pad && i === 0) c.forEach(function (x) { tone({ f: x, abs: t, dur: d * 8.4, vol: o.pad, type: 'triangle', att: d * 2, dst: g }); });
        if (o.arp && o.arp[i] !== null && o.arp[i] !== undefined) tone({ f: c[o.arp[i] % c.length] * (o.arpOct || 1), abs: t, dur: d * 1.6, vol: o.av || 0.07, type: 'sine', att: 0.005, dst: g });
        if (o.bass && o.bass[i]) tone({ f: b * o.bass[i], abs: t, dur: d * 1.7, vol: 0.26, type: 'triangle', att: 0.008, dst: g });
        if (o.perc) { noise({ f: 7500, abs: t, dur: 0.03, vol: i % 2 ? 0.022 : 0.04, type: 'highpass', dst: g }); if (o.perc === 'soft' && (i === 0 || i === 4)) tone({ f: 95, to: 48, abs: t, dur: 0.1, vol: 0.2, dst: g }); }
      } };
  }
  BG.M1 = mkHome({ bpm: 84, lead: 'bell', lv: 0.2, arp: [0, null, 1, null, 2, null, 1, null], av: 0.06, bass: [1, 0, 0, 0, 1, 0, 0, 0],
    ch: 'C G Am Em F C Dm G C G Am Em F G C C',
    mel: ['e5 - g5 - c6 - g5 -', 'd5 - g5 - b5 - g5 -', 'c5 - e5 - a5 - e5 -', 'b4 - e5 - g5 - - -', 'a4 - c5 - f5 - a5 -', 'g5 - e5 - c5 - - -', 'f5 - d5 - a4 - d5 f5', 'g5 - - - d5 - b4 -',
          'e5 - g5 - c6 - e6 -', 'd6 - b5 - g5 - b5 -', 'c6 - a5 - e5 - a5 -', 'g5 - - - e5 - - -', 'a5 - c6 - f5 - a5 -', 'b5 - g5 - d5 - g5 b5', 'c6 - - - g5 - e5 -', 'c5 - - - - - - -'] });
  BG.M2 = mkHome({ bpm: 78, lead: 'ep', lv: 0.17, pad: 0.035, bass: [1, 0, 0, 1, 0, 0, 1.5, 0], perc: 'shaker',
    ch: 'FM7 Em7 Dm7 G7 CM7 Am7 Dm7 G7 FM7 Em7 Am7 Am7 Dm7 G7 CM7 CM7',
    mel: ['- - a4 - c5 - e5 -', '- - g4 - b4 - d5 -', '- - f4 - a4 - c5 -', 'b4 - - - d5 - - -', '- - g4 - b4 - e5 -', '- - e5 - c5 - a4 -', '- - f4 - a4 - d5 -', 'd5 - - b4 - - g4 -',
          '- - a4 - c5 - e5 a5', 'g5 - - e5 - - b4 -', '- - c5 - e5 - a5 -', 'g5 - e5 - c5 - - -', '- - f5 - d5 - a4 -', '- - d5 - b4 - g4 -', 'e5 - - - g5 - - -', 'e5 - - - - - - -'] });
  BG.M3 = mkHome({ bpm: 100, lead: 'mar', lv: 0.2, arp: [null, 0, null, 1, null, 2, null, 1], av: 0.045, bass: [1, 0, 0, 0, 1.5, 0, 1, 0], perc: 'soft',
    ch: 'G D Em C G D C D Em C G D C D G G',
    mel: ['g4 b4 d5 - g5 - d5 -', 'f#4 a4 d5 - f#5 - d5 -', 'e4 g4 b4 - e5 - b4 -', 'e5 - c5 - g4 - - -', 'g4 b4 d5 - g5 - b5 -', 'a5 - f#5 - d5 - - -', 'e5 g5 c6 - g5 - e5 -', 'd5 - f#5 - a5 - - -',
          'b5 - g5 - e5 - g5 -', 'c6 - g5 - e5 - - -', 'b5 - g5 - d5 - g5 -', 'a5 - f#5 - d5 - - -', 'e5 g5 c6 - e6 - c6 -', 'd6 - a5 - f#5 - a5 -', 'g5 - b5 - d6 - b5 -', 'g5 - - - - - - -'] });
  BG.M4 = mkHome({ bpm: 92, lead: 'ep', lv: 0.16, arp: [null, null, 0, null, null, 1, null, null], av: 0.05, arpOct: 1, pad: 0.025, bass: [1, 0, 0, 1.5, 1, 0, 0, 1.5], perc: 'shaker',
    ch: 'CM7 Am7 Dm7 G7 CM7 Am7 Dm7 G7 FM7 Em7 Dm7 G7 FM7 G7 CM7 CM7',
    mel: ['e5 - - g5 - e5 - d5', 'c5 - - e5 - - - -', 'f5 - - a5 - f5 - e5', 'd5 - - - b4 - - -', 'e5 - - g5 - b5 - a5', 'g5 - - e5 - - c5 -', 'd5 - f5 - a5 - - f5', 'g5 - - - - - d5 -',
          'a5 - - c6 - a5 - g5', 'g5 - - b5 - g5 - e5', 'f5 - - a5 - f5 - d5', 'b4 - d5 - f5 - - -', 'a5 - - e5 - - c5 -', 'b5 - - g5 - - d5 -', 'c6 - - - g5 - e5 -', 'c5 - - - - - - -'] });
  BG.M5 = mkHome({ bpm: 66, lead: 'bell', lv: 0.15, pad: 0.06, bass: [1, 0, 0, 0, 0, 0, 0, 0],
    ch: 'Am7 FM7 CM7 G7 Am7 FM7 CM7 CM7',
    mel: ['- - - - e5 - - -', '- - a5 - - - - -', '- - - - g5 - - -', '- - d5 - - - b4 -', '- - - - c6 - - -', '- - a5 - - - e5 -', '- - - - g5 - - -', '- - - - - - - -'] });
  // ===== 最初の画面の音楽 P1〜P3（12/06）。借りている曲「ハッピータイム」の代わりに使う、自作の曲の候補 =====
  // 内田さん「借りている曲のイメージでいい。耳が慣れているから。2〜3曲作って。選びます」
  // 合わせたのは雰囲気だけ（数えた目安: ハ長調・1分に120拍・はねるリズム）。旋律・和音の並びは、ぜんぶ PM が新しく書いた（元の曲の旋律は写していない）
  // swing = はねる強さ（8分音符の裏を、この割合だけ遅らせる）・lead = 旋律の音色（glock=鉄琴／pluck=はじく音／whistle=口ぶえ風）
  // stab = 和音をきざむ所（1=鳴らす）・bass = 低音（倍率。1=根音・1.5=5度上・2=1つ上の高さ・0=休み）・drum = 打楽器（k=ドン・s=タン・h=チッ・c=手びょうし）
  function mkPop(o) {
    var bars = o.ch.split(' '), mel = o.mel.map(function (b) { var r = b.split(' ').map(nn); if (r.length !== 8) throw new Error('1小節は8つ: ' + b); return r; });
    if (bars.length !== mel.length) throw new Error('和音と旋律の小節の数がちがう');
    return { bpm: o.bpm, chords: bars.map(function (n) { return CH[n].map(mf); }), bass: bars.map(function (n) { return mf(36 + CH[n][0] % 12); }),
      step: function (c, b, i, t, d, g, bar) {
        bar = (bar || 0) % mel.length;
        if (o.swing && i % 2) t += d * o.swing;                                                                 // はねるリズム（裏の音を少し遅らせる）
        var row = mel[bar], m = row[i], len = 1, k, f, late = bar >= mel.length / 2;
        if (m !== null) {
          for (k = i + 1; k < 8 && row[k] === null; k++) len++;
          f = mf(m);
          if (o.lead === 'glock') { tone({ f: f, abs: t, dur: 0.55, vol: o.lv, type: 'sine', att: 0.002, dst: g }); tone({ f: f * 2, abs: t, dur: 0.3, vol: o.lv * 0.3, type: 'sine', att: 0.002, dst: g }); tone({ f: f / 2, abs: t, dur: 0.16, vol: o.lv * 0.5, type: 'triangle', att: 0.003, dst: g }); }
          else if (o.lead === 'pluck') { tone({ f: f, abs: t, dur: 0.34, vol: o.lv, type: 'triangle', att: 0.002, dst: g }); tone({ f: f * 2, abs: t, dur: 0.06, vol: o.lv * 0.22, type: 'square', att: 0.001, dst: g }); tone({ f: f, abs: t, dur: 0.5, vol: o.lv * 0.3, type: 'sine', att: 0.003, dst: g }); }
          else { tone({ f: f, abs: t, dur: Math.min(0.9, d * len * 0.95), vol: o.lv, type: 'sine', att: 0.03, dst: g }); tone({ f: f * 2, abs: t, dur: Math.min(0.5, d * len * 0.6), vol: o.lv * 0.12, type: 'sine', att: 0.03, dst: g }); }
          if (late && o.harm) tone({ f: mf(m - o.harm), abs: t, dur: 0.3, vol: o.lv * 0.38, type: 'sine', att: 0.003, dst: g });      // 後半は、下にもう1つ音を重ねて、にぎやかに
        }
        if (o.stab[i]) c.forEach(function (x) { tone({ f: x, abs: t, dur: d * 0.55, vol: o.sv, type: 'triangle', att: 0.003, dst: g }); });      // 和音のきざみ（ウクレレやピアノの「チャッ」）
        if (o.bass[i]) tone({ f: b * o.bass[i], abs: t, dur: d * 0.9, vol: 0.24, type: 'triangle', att: 0.006, dst: g });
        var dr = o.drum[i] || '';
        if (dr.indexOf('k') >= 0) tone({ f: 100, to: 46, abs: t, dur: 0.11, vol: 0.2, dst: g });
        if (dr.indexOf('s') >= 0) { noise({ f: 2400, abs: t, dur: 0.06, vol: 0.055, dst: g }); tone({ f: 190, to: 150, abs: t, dur: 0.04, vol: 0.04, dst: g }); }
        if (dr.indexOf('h') >= 0) noise({ f: 8000, abs: t, dur: 0.025, vol: i % 2 ? 0.02 : 0.034, type: 'highpass', dst: g });
        if (dr.indexOf('c') >= 0) { noise({ f: 1500, abs: t, dur: 0.035, vol: 0.06, dst: g }); noise({ f: 1500, abs: t + 0.012, dur: 0.04, vol: 0.05, dst: g }); }
      } };
  }
  // P1 おはこパレード: はねるリズム・鉄琴の旋律・「ドン・チャッ」の伴奏（行進のように元気）
  BG.P1 = mkPop({ bpm: 120, swing: 0.3, lead: 'glock', lv: 0.19, harm: 3, sv: 0.032, stab: [0, 0, 1, 0, 0, 0, 1, 0], bass: [1, 0, 0, 0, 1.5, 0, 0, 0], drum: ['k', 'h', 'sh', 'h', 'k', 'h', 'sh', 'h'],
    ch: 'C C F G C Am Dm G F G Em Am Dm G C C',
    mel: ['e5 - g5 e5 c6 - g5 -', 'a5 g5 e5 - g5 - - -', 'f5 - a5 f5 c6 - a5 -', 'b5 a5 g5 - d5 - - -', 'e5 - g5 e5 c6 - e6 -', 'd6 c6 a5 - c6 - - -', 'd5 f5 a5 - d6 - c6 a5', 'g5 - b5 - d6 - - -',
          'c6 - a5 f5 a5 - c6 -', 'd6 - b5 g5 b5 - d6 -', 'e6 - d6 b5 g5 - b5 -', 'c6 - a5 - e5 - - -', 'f5 - a5 - d6 - c6 a5', 'b5 - g5 - d5 g5 b5 d6', 'c6 - g5 e5 g5 - c6 -', 'c6 - - - - - g5 -'] });
  // P2 フェスの朝: まっすぐなリズム・はじく音の旋律・手びょうし（2拍目と4拍目）・裏で和音をきざむ（明るく軽い）
  BG.P2 = mkPop({ bpm: 120, lead: 'pluck', lv: 0.2, harm: 4, sv: 0.03, stab: [0, 1, 0, 1, 0, 1, 0, 1], bass: [1, 0, 0, 1, 0, 0, 1.5, 0], drum: ['k', 'h', 'c', 'h', 'k', 'kh', 'c', 'h'],
    ch: 'C G Am F C G F G Am F C G F G C C',
    mel: ['g5 - e5 g5 - c6 - g5', 'b5 - g5 d5 - - - -', 'a5 - e5 a5 - c6 - a5', 'a5 - f5 c5 - - - -', 'g5 - e5 g5 - c6 - e6', 'd6 - b5 g5 - - b5 -', 'c6 a5 f5 - a5 f5 c5 -', 'd5 - g5 - b5 - - -',
          'c6 - - a5 c6 - e6 -', 'c6 - - a5 f5 - a5 -', 'g5 - - e5 g5 - c6 -', 'b5 - d6 - g5 - - -', 'a5 c6 f6 - e6 - c6 -', 'b5 d6 g6 - f6 - d6 -', 'e6 - c6 - g5 - e5 g5', 'c6 - - - c5 - - -'] });
  // P3 カード日和: はねるリズム・口ぶえ風の旋律・歩く低音（のんびり、散歩のよう）
  BG.P3 = mkPop({ bpm: 112, swing: 0.34, lead: 'whistle', lv: 0.17, sv: 0.026, stab: [0, 0, 1, 0, 0, 1, 0, 0], bass: [1, 0, 1.5, 0, 2, 0, 1.5, 0], drum: ['k', '', 'h', 'h', 's', '', 'h', 'h'],
    ch: 'CM7 Am7 FM7 G7 CM7 Am7 Dm7 G7 Em7 Am7 FM7 G7 Dm7 G7 CM7 CM7',
    mel: ['e5 - - g5 - e5 d5 c5', 'e5 - - - c5 - - -', 'a5 - - c6 - a5 g5 f5', 'g5 - - - d5 - - -', 'e5 - - g5 - b5 a5 g5', 'c6 - - - a5 - e5 -', 'f5 - a5 - d6 - c6 a5', 'b5 - - g5 - - d5 -',
          'g5 - b5 - e6 - d6 b5', 'c6 - - a5 - - e5 -', 'a5 - c6 - f6 - e6 c6', 'd6 - - b5 - - g5 -', 'f5 a5 d6 - c6 - a5 -', 'g5 b5 d6 - f6 - d6 b5', 'e6 - c6 - g5 - e5 -', 'c5 - - - - - - -'] });
  // ===== 最初の画面の音楽 Q1〜Q3（12/06 昼。P1〜P3 の作り直し）=====
  // 内田さん「ガチャを引く前。遊園地やゲームセンターに行く時のような、上品で、リズミカル、早すぎず遅すぎず」「P2 フェスの朝は近いけど、ハッピータイムのわくわく感がほしい。タンタンタン…タタタン タタタン タタタン…の感じ」（口ずさんでくれた刻み）
  // 借りている曲の刻みを数え直した（scratchpad の analyze_feel.py）: はねていない（まっすぐ）・1拍に約3つ音が出る（にぎやか）・16分の細かい音がまじる
  //   → P1・P3 は「はねる」で作っていたので外れていた。Q はまっすぐ・8分音符を休まず並べる旋律・ところどころに「タタタン」（16分2つ＋8分）
  // 旋律・和音の並びは、ぜんぶ PM が新しく書いた（元の曲の旋律は写していない。合わせたのは速さ・調・刻みの細かさ・楽器の明るさ）
  // 書き方: 1小節8つ（8分音符）。'g5.a5' = その8分の中に16分を2つ（＝次の音と合わせて「タタタン」）。'-' = のばす
  function mkHappy(o) {
    var bars = o.ch.split(' '), mel = o.mel.map(function (b) { var r = b.split(' ').map(function (tk) { return tk.indexOf('.') > 0 ? tk.split('.').map(nn) : nn(tk); }); if (r.length !== 8) throw new Error('1小節は8つ: ' + b); return r; });
    if (bars.length !== mel.length) throw new Error('和音と旋律の小節の数がちがう');
    function lead(f, t, dur, v, g) {
      if (o.lead === 'toy') { tone({ f: f, abs: t, dur: Math.min(0.4, dur), vol: v, type: 'triangle', att: 0.002, dst: g }); tone({ f: f * 2, abs: t, dur: 0.05, vol: v * 0.3, type: 'square', att: 0.001, dst: g }); tone({ f: f * 3, abs: t, dur: 0.12, vol: v * 0.12, type: 'sine', att: 0.001, dst: g }); }
      else if (o.lead === 'whistle') { tone({ f: f, abs: t, dur: Math.min(0.6, dur * 0.95), vol: v, type: 'sine', att: 0.015, dst: g }); tone({ f: f * 2, abs: t, dur: Math.min(0.3, dur * 0.6), vol: v * 0.1, type: 'sine', att: 0.015, dst: g }); }
      else { tone({ f: f, abs: t, dur: 0.5, vol: v, type: 'sine', att: 0.002, dst: g }); tone({ f: f * 2, abs: t, dur: 0.28, vol: v * 0.32, type: 'sine', att: 0.002, dst: g }); tone({ f: f * 4.2, abs: t, dur: 0.05, vol: v * 0.08, type: 'sine', att: 0.001, dst: g }); }      // glock = 鉄琴
      if (o.dbl) tone({ f: f / 2, abs: t, dur: Math.min(0.2, dur), vol: v * o.dbl, type: 'triangle', att: 0.002, dst: g });      // 1つ下の高さで、はじく音を重ねる（にぎやかに）
    }
    return { bpm: o.bpm, chords: bars.map(function (n) { return CH[n].map(mf); }), bass: bars.map(function (n) { return mf(36 + CH[n][0] % 12); }),
      step: function (c, b, i, t, d, g, bar) {
        bar = (bar || 0) % mel.length;
        var row = mel[bar], m = row[i], len = 1, k;
        if (Array.isArray(m)) { lead(mf(m[0]), t, d * 0.45, o.lv * 0.9, g); lead(mf(m[1]), t + d / 2, d * 0.45, o.lv * 0.9, g); }      // タタ（16分2つ）
        else if (m !== null) { for (k = i + 1; k < 8 && row[k] === null; k++) len++; lead(mf(m), t, d * len, o.lv, g); }
        if (o.stab[i]) c.forEach(function (x) { tone({ f: x, abs: t, dur: d * 0.45, vol: o.sv, type: 'triangle', att: 0.002, dst: g }); });      // 裏で和音を「チャッ」
        if (o.pad && i === 0) c.forEach(function (x) { tone({ f: x * 2, abs: t, dur: d * 8.2, vol: o.pad, type: 'sine', att: d * 1.5, dst: g }); });      // 後ろでやわらかく和音をのばす（弦のように。上品さ）
        if (o.bass[i]) tone({ f: b * o.bass[i], abs: t, dur: d * 0.8, vol: 0.24, type: 'triangle', att: 0.005, dst: g });
        var dr = o.drum[i] || '';
        if (dr.indexOf('k') >= 0) tone({ f: 105, to: 46, abs: t, dur: 0.11, vol: 0.22, dst: g });
        if (dr.indexOf('c') >= 0) { noise({ f: 1500, abs: t, dur: 0.035, vol: 0.065, dst: g }); noise({ f: 1500, abs: t + 0.012, dur: 0.045, vol: 0.055, dst: g }); }      // 手びょうし
        if (dr.indexOf('s') >= 0) { noise({ f: 2400, abs: t, dur: 0.06, vol: 0.05, dst: g }); }
        if (o.hat) { noise({ f: 8500, abs: t, dur: 0.02, vol: 0.026, type: 'highpass', dst: g }); noise({ f: 8500, abs: t + d / 2, dur: 0.015, vol: 0.016, type: 'highpass', dst: g }); }      // チキチキ（16分）
        if (o.tamb && (i === 2 || i === 6)) noise({ f: 6500, abs: t, dur: 0.09, vol: 0.03, type: 'highpass', dst: g });      // タンバリン
      } };
  }
  // Q1 ガチャの前: 鉄琴の旋律＋はじく音を重ねる・裏でピアノの「チャッ」・手びょうし・後ろにうすく弦（いちばんハッピータイム寄り）
  BG.Q1 = mkHappy({ bpm: 120, lead: 'glock', lv: 0.16, dbl: 0.35, pad: 0.018, sv: 0.028, stab: [0, 1, 0, 1, 0, 1, 0, 1], bass: [1, 0, 2, 0, 1, 0, 2, 1.5], drum: ['k', '', 'c', '', 'k', 'k', 'c', ''], hat: true,
    ch: 'C G Am Em F C Dm G C G Am Em F G C C',
    mel: ['c5 e5 g5 e5 c6 g5 e5 g5', 'd5 g5 b5 g5 d6 b5 g5.a5 b5', 'c6 b5 a5 e5 a5 b5 c6 e6', 'b5.a5 g5 b5.a5 g5 b5.a5 g5 e5 g5', 'a5 c6 f6 c6 a5 c6 f5 a5', 'g5 e5 c5 e5 g5 c6 e6.d6 c6', 'd5 f5 a5 d6 c6 a5 f5 a5', 'g5 a5 b5 d6 g6 - d6.c6 b5',
          'e6 d6 c6 g5 e6 d6 c6 g5', 'd6 c6 b5 g5 d6 c6 b5 g5', 'c6 b5 a5 e5 c6 b5 a5 e5', 'b5.c6 b5 g5 e5 b5.c6 b5 g5 e5', 'a5 g5 f5 a5 c6 f6 e6 c6', 'd6.e6 d6 b5 g5 d6.e6 d6 b5.c6 d6', 'e6 c6 g5 e5 g5 c6 e6 g6', 'c6 - - - g5.g5 c6 - -'] });
  // Q2 ゲームセンターの入口: おもちゃのピアノ・同じ音を2つずつはずませる・タンバリン（かわいく、はずむ）
  BG.Q2 = mkHappy({ bpm: 120, lead: 'toy', lv: 0.21, dbl: 0.25, sv: 0.026, stab: [0, 1, 0, 1, 0, 1, 0, 1], bass: [1, 0, 1.5, 0, 2, 0, 1.5, 0], drum: ['k', '', 'c', '', 'k', '', 'c', 'k'], hat: true, tamb: true,
    ch: 'C F G C Am F G G C F G Am F G C C',
    mel: ['g5 g5 e5 g5 c6 c6 g5 e5', 'a5 a5 f5 a5 c6.d6 c6 a5 f5', 'g5 b5 d6 b5 g5.a5 b5 g5.a5 b5', 'c6 g5 e5 g5 c6 - - -', 'e6 e6 c6 e6 a6 a6 e6 c6', 'f6 e6 d6 c6 a5 c6 f6.e6 d6', 'd6.c6 b5 d6.c6 b5 d6.c6 b5 g5 b5', 'd6 - b5 - g5 a5 b5 d6',
          'e6 c6 g5 c6 e6 c6 g5 c6', 'f6 c6 a5 c6 f6 c6 a5.b5 c6', 'g6 d6 b5 d6 g6 f6 e6 d6', 'c6 a5 e5 a5 c6 e6 a6 e6', 'f6 e6 f6 a6 f6 e6 c6 a5', 'b5.c6 d6 b5.c6 d6 g5.a5 b5 d6 f6', 'e6 d6 c6 g5 e5 g5 c6 e6', 'c6 - g5.g5 c6 - - - -'] });
  // Q3 遊園地の入口: 口ぶえ風の旋律＋はじく音・後ろに弦のような和音・タンバリン（上品に、門をくぐる時のわくわく。少しだけゆっくり 116）
  BG.Q3 = mkHappy({ bpm: 116, pad: 0.026, lead: 'whistle', lv: 0.16, dbl: 0.4, sv: 0.028, stab: [0, 1, 0, 1, 0, 1, 0, 1], bass: [1, 0, 2, 0, 1, 1.5, 2, 0], drum: ['k', '', 'c', '', 'k', '', 'c', ''], hat: true, tamb: true,
    ch: 'C Em F G C Em F G Am Em F C Dm G C C',
    mel: ['c5 d5 e5 g5 e5 d5 c5 e5', 'g5 - e5 g5 b5 - g5.a5 b5', 'a5 g5 f5 a5 c6 a5 f5 a5', 'g5.a5 g5 d5 g5 g5.a5 g5 d5.e5 f5', 'e5 f5 g5 c6 g5 e5 c5 e5', 'b5 a5 g5 e5 g5 b5 e6.d6 b5', 'c6 a5 f5 a5 c6 f6 c6 a5', 'b5 - g5 - d5.e5 f5 g5 b5',
          'c6 c6 b5 a5 e6 e6 d6 c6', 'b5 b5 a5 g5 e6.d6 b5 g5 e5', 'a5 a5 g5 f5 c6.d6 c6 a5 f5', 'g5 e5 c5 e5 g5 c6 e6 c6', 'd6.e6 f6 d6.e6 f6 d6.e6 f6 a6 f6', 'g6 f6 e6 d6 b5 d6 g6.f6 d6', 'e6 g6 e6 c6 g5 c6 e6 g6', 'c6 - - - c6.c6 g5 c6 -'] });
  // 面ごとの音楽 N1〜N4（12/05 夜。内田さん「図鑑・絆・デッキ・パックを開けた時にも、後ろで流れる音楽を」）。旋律は PM が書いた
  BG.N1 = mkHome({ bpm: 72, lead: 'ep', lv: 0.15, pad: 0.04, bass: [1, 0, 0, 0, 0, 0, 1.5, 0], perc: 'shaker',
    ch: 'Am7 Dm7 G7 CM7 FM7 Dm7 Em7 Am7',
    mel: ['- - e5 - - c5 - -', 'd5 - - - f5 - - -', '- - d5 - - b4 - -', 'e5 - - - g5 - - -', '- - a5 - - e5 - -', 'f5 - - d5 - - a4 -', '- - g4 - b4 - d5 -', 'c5 - - - - - - -'] });
  BG.N2 = mkHome({ bpm: 88, lead: 'bell', lv: 0.17, arp: [0, 1, 2, 1, 0, 1, 2, 1], av: 0.05, bass: [1, 0, 0, 0, 0, 0, 0, 0],
    ch: 'C Am F G C Am Dm G',
    mel: ['g5 - - - e5 - - -', 'a5 - - - e5 - c5 -', 'a5 - - - f5 - - -', 'g5 - - d5 - - b4 -', 'c6 - - - g5 - - -', 'a5 - - - c6 - a5 -', 'f5 - - a5 - - d5 -', 'd5 - - - g5 - - -'] });
  BG.N3 = mkHome({ bpm: 104, lead: 'mar', lv: 0.18, arp: [null, 0, null, 2, null, 1, null, 2], av: 0.04, bass: [1, 0, 1, 0, 1.5, 0, 1, 0], perc: 'soft',
    ch: 'Dm7 G7 CM7 Am7 Dm7 G7 Em7 Am7',
    mel: ['d5 f5 a5 - f5 - d5 -', 'b4 d5 g5 - d5 - b4 -', 'c5 e5 g5 - b5 - g5 -', 'a4 c5 e5 - - - c5 -', 'f5 - a5 - c6 - a5 -', 'g5 - b5 - d6 - b5 -', 'e5 g5 b5 - g5 - e5 -', 'a4 - c5 - e5 - - -'] });
  BG.N4 = mkHome({ bpm: 116, lead: 'mar', lv: 0.16, arp: [0, 2, 1, 2, 0, 2, 1, 2], arpOct: 2, av: 0.035, bass: [1, 0, 0, 1, 0, 0, 1, 0], perc: 'soft',
    ch: 'Am F G E Am F G E',
    mel: ['a4 - c5 - e5 - a5 -', 'a5 - f5 - c5 - f5 -', 'g4 - b4 - d5 - g5 -', 'g#5 - e5 - b4 - e5 -', 'a4 c5 e5 a5 - e5 c5 -', 'f5 a5 c6 - a5 - f5 -', 'g5 b5 d6 - b5 - g5 -', 'e5 g#5 b5 e6 - - - -'] });
  // 候補の名前（M・N=PM 作・F=サイトの曲）。'0' はなし
  S.homes = { '0': 'なし', Q1: '【新2】ガチャの前（鉄琴・手びょうし・いちばんハッピータイム寄り）', Q2: '【新2】ゲームセンターの入口（おもちゃのピアノ・はずむ）', Q3: '【新2】遊園地の入口（口ぶえ風・弦・上品）', P1: '【新】おはこパレード（はねる・鉄琴・元気）', P2: '【新】フェスの朝（手びょうし・明るく軽い）', P3: '【新】カード日和（口ぶえ風・のんびり）', M1: 'オルゴール（やさしい・明るい）', M2: '夕暮れのエレピ（ゆったり・おとな）', M3: '朝のフェス会場（木琴・わくわく）', M4: 'ボサノバの午後（かるい）', M5: '星空（とても静か）',
    N1: 'レコード棚（静か・図鑑向き）', N2: 'つながり（あたたかい・絆向き）', N3: '作戦会議（木琴・デッキ向き）', N4: 'どきどき（パックを開ける時向き）',
    F1: 'サイトの曲 おどれグロッケンシュピール（OpenTracks・しゃろう）', F2: 'サイトの曲 SUMMER TRIANGLE（OpenTracks・しゃろう）', F3: 'サイトの曲 ハッピータイム（甘茶の音楽工房）', F4: 'サイトの曲 ピコピコディスコ（甘茶の音楽工房）' };
  var HKEY = 'oshifes_home', wantHome = false;
  try { S.homePick = root.localStorage.getItem(HKEY) || 'Q2'; } catch (e) { S.homePick = 'Q2'; }      // 12/06 昼 内田さんが選んだ曲 = Q2「ゲームセンターの入口」（自作）。前は F3（甘茶の音楽工房 ハッピータイム・借り物）
  if (/^F/.test(S.homePick) && !root.SND_PICKER) S.homePick = 'Q2';      // 前に借り物の曲（F）を選んだ記録が残っていても、ゲームでは自作の Q2 にする（借り物の曲は公開用の束に入れない）。手元の音を選ぶページ（SND_PICKER）では、聞き比べのため残す
  var bg = { timer: null, gain: null, id: null, next: 0, n: 0, kind: '' };
  function bgTick() {
    var p = BG[bg.id]; if (!p || !ctx) return;
    var d = 60 / p.bpm / 2;                                              // 1つの刻み（8分音符）の長さ
    while (bg.next < ctx.currentTime + 0.25) {                           // 0.25秒先までの音を、先に並べておく
      var bar = Math.floor(bg.n / 8) % p.chords.length, i = bg.n % 8;
      try { p.step(p.chords[bar], p.bass[bar], i, bg.next, d, bg.gain, Math.floor(bg.n / 8)); } catch (e) { /* 1つ鳴らせなくても、流れは止めない */ }
      bg.next += d; bg.n++;
    }
  }
  // S.bgm(true) = 選んである BGM を流す／S.bgm(false) = 止める／S.bgm('A') = その候補を流す（聞き比べ用。音の入切に関係なく鳴る）
  S.bgm = function (v, vol) {                               // vol = 大きさ（なければ対戦用の 0.3）
    if (bg.timer) { clearInterval(bg.timer); bg.timer = null; }
    if (bgAudio) { try { bgAudio.pause(); } catch (e) { /* 止められなくても先へ */ } bgAudio = null; }
    if (bg.gain && ctx) { try { bg.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08); } catch (e) { /* 止める時のなめらかさだけの話 */ } bg.gain = null; }
    bg.id = null; bg.kind = '';
    if (v === false || v === '0') return;
    var id = v === true ? S.bgmPick : v;
    if (BGFILE[id]) {                                                               // サイトの曲はファイルをくり返し流す
      if (v === true && !S.on) return;
      try { bgAudio = new root.Audio(BASE + BGFILE[id]); bgAudio.loop = true; bgAudio._base = 0.54 * (vol ? vol / 0.3 : 1); bgAudio.volume = Math.min(1, bgAudio._base * vf()); var pr = bgAudio.play(); if (pr && pr.catch) pr.catch(function () {}); bg.id = id; } catch (e) { bgAudio = null; }
      return;
    }
    if (!BG[id] || (v === true && !S.on) || !ready()) return;
    bg.id = id; bg.n = 0; bg.next = ctx.currentTime + 0.08;
    bg.gain = ctx.createGain(); bg.gain.gain.value = vol || 0.3; bg.gain.connect(out);      // 効果音より小さく
    bgTick(); bg.timer = setInterval(bgTick, 60);
  };
  S.bgmNow = function () { return bg.id; };
  // 最初の画面の音楽。S.home(true) = 選んである曲を流す（もう流れていれば何もしない）／S.home(false) = 止める（対戦の BGM は止めない）／S.home('M2') = その候補を流す（聞き比べ用）
  // ブラウザは、画面を触るまで音を出せない。触る前に呼ばれた時は覚えておいて、最初に触った時に流す。
  S.home = function (v) {
    if (v === false) { wantHome = false; if (bg.kind === 'home') S.bgm(false); return; }
    var id = v === true ? S.homePick : v;
    if (v === true) { wantHome = true; if (!S.on || id === '0' || !S.homes[id]) { if (bg.kind === 'home') S.bgm(false); return; } if (bg.kind === 'home' && bg.id === id) return; if (bg.id && bg.kind !== 'home') return; if (!ctx || ctx.state !== 'running') return; }
    S.bgm(id, 0.06); if (bg.id === id) bg.kind = 'home';      // 12/05 内田さん「大きい。10なら3〜5で」→ 前の4割（対戦の BGM の5分の1）
  };
  S.homeNow = function () { return bg.kind === 'home' ? bg.id : null; };
  // 面ごとの音楽。S.scene('zukan') のように呼ぶ（'home' は最初の画面・'' は止める）。同じ曲が流れている時は、そのまま続ける
  S.scenes = { zukan: '図鑑', bond: '絆の一覧', deck: 'デッキ', open: 'パックを開けている間' };
  S.scenePick = { zukan: 'N4', bond: 'N1', deck: 'N3', open: 'N4' };      // 12/05 夜 内田さんが聞いて決めた（図鑑 N4・絆の一覧 N1・デッキ N3・パックを開けている間 N4）                // PM のおすすめ（内田さんが音を選ぶページで選び直せる）
  try { var sp0 = JSON.parse(root.localStorage.getItem('oshifes_scene') || '{}') || {}; Object.keys(sp0).forEach(function (k) { if (S.scenes[k]) S.scenePick[k] = sp0[k]; }); } catch (e) { /* 読めない時は、おすすめのまま */ }
  S.setScene = function (name, v) { S.scenePick[name] = v; try { root.localStorage.setItem('oshifes_scene', JSON.stringify(S.scenePick)); } catch (e) { /* その場の選び方は効く */ } };
  S.scene = function (name) {
    if (!name) return S.home(false);
    var id = name === 'home' ? S.homePick : (S.scenePick[name] || '0');
    wantHome = name;
    if (!S.on || id === '0' || !S.homes[id]) { if (bg.kind === 'home') S.bgm(false); return; }
    if (bg.kind === 'home' && bg.id === id) return;
    if (bg.id && bg.kind !== 'home') return;
    if (!ctx || ctx.state !== 'running') return;
    S.bgm(id, 0.06); if (bg.id === id) bg.kind = 'home';
  };
  S.setHome = function (v) { S.homePick = v; try { root.localStorage.setItem(HKEY, v); } catch (e) { /* 記録できない時も、その場の選び方は効く */ } };
  try { root.addEventListener('pointerdown', function () { if (wantHome && bg.kind !== 'home') { ready(); root.setTimeout(function () { if (wantHome) S.scene(wantHome === true ? 'home' : wantHome); }, 120); } }, true); } catch (e) { /* 画面の無い所（計算の確かめ）では何もしない */ }
  S.setBgm = function (v) { S.bgmPick = v; try { root.localStorage.setItem(BKEY, v); } catch (e) { /* 記録できない時も、その場の選び方は効く */ } };

  // 確かめ: ぜんぶの音が作れるか（鳴らしてみる）
  S.selfTest = function () {
    var bad = [], n = 0; if (!ready()) return { ok: false, why: '音の出口が作れない' };
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach(function (v) { S.names.forEach(function (k) { if (!SETS[v][k]) return; n++; try { SETS[v][k](k === 'rare' ? 4 : 2); } catch (e) { bad.push(v + ' ' + k + ': ' + e.message); } }); });
    return { ok: !bad.length, count: n, bad: bad, state: ctx.state, rate: ctx.sampleRate };
  };
  // 確かめ: 1つの音を、鳴らさずに計算だけして、長さ・いちばん大きい所・平均の大きさを返す（耳の代わりの数字。音の良し悪しは分からない）
  S.measure = function (name, v, arg, bgmId) {
    var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext; if (!OAC) return Promise.resolve(null);
    var len = bgmId ? 8 : 5, off = new OAC(1, 44100 * len, 44100), keepC = ctx, keepO = out;
    ctx = off; out = off.createGain(); out.gain.value = 0.55; out.connect(off.destination);
    try {
      if (bgmId) { var p = BG[bgmId], d = 60 / p.bpm / 2, g = off.createGain(); g.gain.value = 0.3; g.connect(out); for (var k = 0, t = 0.05; t < len - 0.5; k++, t += d) p.step(p.chords[Math.floor(k / 8) % p.chords.length], p.bass[Math.floor(k / 8) % p.chords.length], k % 8, t, d, g, Math.floor(k / 8)); }
      else SETS[v][name](arg);
    } catch (e) { ctx = keepC; out = keepO; return Promise.resolve({ err: e.message }); }
    ctx = keepC; out = keepO;
    return off.startRendering().then(function (buf) {
      var ch = buf.getChannelData(0), peak = 0, sq = 0, last = 0, i;
      for (i = 0; i < ch.length; i++) { var a = Math.abs(ch[i]); if (a > peak) peak = a; sq += a * a; if (a > 0.003) last = i; }
      return { dur: +(last / 44100).toFixed(2), peak: +peak.toFixed(3), rms: +Math.sqrt(sq / Math.max(1, last)).toFixed(3) };
    });
  };
  // ===== 必殺技・メダル・SSSR の音（2026-12-23）=====
  // 内田さん「必殺技のやつ、音とかも考えといてください。まあ、ファンの声援みたいなやつとか、そんなような音みたいなやつ。その画像に合った音を考えといてください。」
  // ここから下は「足しただけ」（上にある音・関数の動きは変えていない。S.play に足したのは、新しい表を先に見る1行だけ）。
  // ぜんぶプログラムで作る（音のファイルは使わない・借り物の音は無い）。主役は ライブ会場の 歓声・かけ声・手びょうし・拍手・どよめき。
  // 使い方:
  //   Snd.skill('sk_shineitai', 重ねの段 1〜4, 'SR' | 'SSR' | 'SSSR', おくらせる ms)   … 必殺技の音（段が上がるほど長く豪華。SSSR は低い「ドーン」が入る）
  //   Snd.play('sssrRoll') / Snd.play('sssrFlap', 何枚目か) / Snd.play('sssrNo1') / Snd.play('medal', 1〜3) / Snd.play('exchange')   （Snd.play('sk_yaji', 段) でも鳴る。レア度は SR あつかい）
  //   Snd.fxStop()        … 鳴っている必殺技・SSSR の音を、すっと止める（演出を押して飛ばした時に呼ぶ）
  //   Snd.fxWarm([名前])  … 声の元を先に計算しておく（対戦の始めに呼ぶと、最初の1回がもたつかない。呼ばなくても鳴る）
  //   Snd.auditionFx(名前, 段, レア度) … 試し聞き用（音の入切に関係なく鳴る）／Snd.measureFx(名前, 段, レア度) … 鳴らさずに計算して 長さ・大きさを返す
  // 動画との合わせ方: 音の山場は「動画の最初の2秒を、段の長さ（1.0・1.3・1.6・2.0秒）に合わせて早回しで出す」つもりで置いてある
  //   （例: 鉄壁の親衛隊 = 長さの45%の所で「ガーン」）。別の切り出し方にする時は、技ごとの fn の頭にある割合（L * 0.45 など）を変えれば合う。
  // 作り方のこつ（古いスマホで重くならないよう、1つの音で作る節＝ノードを60個までにおさえる）:
  //   ・人の声らしさ = 大ぜいの声（のこぎり波を、1人ずつちがう高さ・ふらつきで重ねる）を、口の形の山（ア・オ・イ・ウ）に合わせて通した物を、
  //     先に計算してためておく（kRaw。2秒ぶん・くり返して使う）。鳴らす時は、高さ・大きさの形を変えるだけ＝節は2〜3個で済む。
  //   ・拍手も同じ（ばらばらの手の音を数百個、先に混ぜてためておく）。そろった手びょうしは、ためた拍手を短く切り出して鳴らす。
  //   ・きらきら・鐘・ラッパは、1つの発振器の高さを次々に変えて鳴らす（音の数だけ発振器を作らない）。
  var KSR = 22050, kraw = {}, kbuf = {}, kbufCtx = null, kLive = [], kTimers = [], kOff = false;
  // 声の元の決め方: g = 声の組（n=人数・lo〜hi=声の高さ Hz（fs があれば決まった高さ＝合唱）・dr=高さのふらつき・vib=ビブラート・seg=ふらつく速さ・F=口の形の山 [高さ, 鋭さ, 大きさ]）
  //                nz = 息・遠くのざわめき（雑音を通す山）・mix = 雑音の割合・wob = 全体の波打ち
  var KV = {
    cheer: { len: 2.0, mix: 0.4, wob: 0.22, nz: [[900, 0.7, 1], [2300, 0.9, 0.8], [4300, 1.0, 0.35]], g: [      // 歓声「ワーッ」（男女まじり・口は「ア」・遠くのざわめき多め）
      { n: 8, lo: 150, hi: 300, dr: 0.1, seg: 0.08, jit: 0.5, F: [[250, 0.8, 0.2], [730, 3, 1], [1150, 3.5, 0.8], [2500, 4, 0.45]] },
      { n: 10, lo: 280, hi: 620, dr: 0.12, seg: 0.07, jit: 0.5, whoop: 9, F: [[880, 3, 1], [1400, 3.5, 0.9], [2900, 4, 0.6]] }] },
    oh: { len: 2.0, mix: 0.16, wob: 0.1, nz: [[600, 0.8, 1], [1500, 1, 0.3]], g: [                              // どよめき・かけ声「オー」
      { n: 9, lo: 150, hi: 270, dr: 0.035, seg: 0.16, jit: 0.4, F: [[200, 0.8, 0.2], [480, 4, 1], [820, 5, 0.85], [2500, 5, 0.25]] },
      { n: 6, lo: 270, hi: 460, dr: 0.04, seg: 0.16, jit: 0.4, F: [[560, 4, 1], [940, 5, 0.85], [2800, 5, 0.3]] }] },
    ih: { len: 1.2, mix: 0.12, wob: 0.1, nz: [[2600, 1.2, 1], [4000, 1.5, 0.5]], g: [                           // かけ声の後ろ半分「イ」
      { n: 9, lo: 150, hi: 270, dr: 0.035, seg: 0.16, jit: 0.4, F: [[220, 0.9, 0.2], [290, 4, 1], [2250, 6, 2.4], [2950, 6, 1.6]] },
      { n: 6, lo: 270, hi: 460, dr: 0.04, seg: 0.16, jit: 0.4, F: [[330, 4, 1], [2600, 6, 2.4], [3300, 6, 1.5]] }] },
    boo: { len: 2.0, mix: 0.16, wob: 0.15, nz: [[350, 0.8, 1], [900, 1, 0.5]], g: [                             // ブーイング「ブー」（低い男の声が中心）
      { n: 12, lo: 85, hi: 175, dr: 0.04, seg: 0.18, jit: 0.5, F: [[150, 0.8, 0.15], [300, 3.5, 1], [760, 4, 1.2], [1150, 4, 0.55], [2200, 5, 0.15]] },
      { n: 4, lo: 170, hi: 260, dr: 0.05, seg: 0.18, jit: 0.5, F: [[330, 3.5, 1], [850, 4, 1.1], [1250, 4, 0.4]] }] },
    choir: { len: 2.0, mix: 0.05, wob: 0, nz: [[1500, 0.8, 1]], g: [                                            // 大合唱「アー」（ド・ミ・ソの和音。男声と女声・ビブラートあり）
      { n: 8, fs: [130.8, 196, 261.6, 329.6], dr: 0.004, vib: 0.011, amin: 0.7, seg: 0.3, jit: 0.15, F: [[220, 0.8, 0.35], [690, 4.5, 1], [1090, 5.5, 0.75], [2550, 6, 0.35]] },
      { n: 10, fs: [261.6, 329.6, 392, 523.3, 659.3], dr: 0.004, vib: 0.013, amin: 0.7, seg: 0.3, jit: 0.15, F: [[400, 0.8, 0.3], [840, 4.5, 1], [1230, 5.5, 0.8], [2850, 6, 0.4]] }] },
    clap: { len: 2.0, clap: 200 }                                                                                // 拍手（1秒に200回ぶんの手）
  };
  function kRes(x, y, f, q, g) {            // 山を1つ通して y に足す（帯域フィルタ・山の頂点はそのままの大きさ）
    var w = 2 * Math.PI * f / KSR, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, i, v, n = x.length;
    for (i = 0; i < n; i++) { v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] += g * v; }
  }
  function kVoice(x, f0, dr, vib, amin, seg, jit) {      // 1人ぶんの声（のこぎり波）を x に足す。高さと大きさが少しずつふらつき、声のざらつき（jit）も入る
    var n = x.length, ph = Math.random(), f = f0 * (1 + (Math.random() - 0.5) * 2 * dr), a = amin + Math.random() * (1 - amin), pos = 0, sl, df, da, i, vm = 1, vp = Math.random() * 6.283, vr = (4.8 + Math.random() * 1.5) * 6.283 / KSR;
    while (pos < n) {
      sl = Math.min(n - pos, Math.round(KSR * seg * (1 + Math.random())));
      df = (f0 * (1 + (Math.random() - 0.5) * 2 * dr) - f) / sl; da = (amin + Math.random() * (1 - amin) - a) / sl;
      for (i = 0; i < sl; i++) {
        if (vib && !(i & 31)) vm = 1 + vib * Math.sin(vp + vr * (pos + i));
        ph += f * vm * (1 + jit * (Math.random() - 0.5)) / KSR; if (ph >= 1) ph -= 1;
        x[pos + i] += (2 * ph - 1) * a; f += df; a += da;
      }
      pos += sl;
    }
  }
  function kRms(x) { var s = 0, i; for (i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length) || 1; }
  function kRaw(name) {                     // 声・拍手の元を計算してためる（1回だけ。2秒ぶんで 0.01〜0.05秒ほどかかる）
    if (kraw[name]) return kraw[name];
    var d = KV[name], n = Math.round(KSR * d.len), xf = d.clap ? 0 : Math.round(KSR * 0.12), m = n + xf, y = new Float32Array(m), o = new Float32Array(n), i, j, k, w, r, x, v;
    if (d.clap) {                           // 拍手: 短い雑音（手の1回）を、高さ・大きさ・時刻をばらばらにして重ねる
      for (k = 0; k < d.len * d.clap; k++) {
        var st = Math.floor(Math.random() * n), dec = Math.exp(-1 / (KSR * (0.003 + Math.random() * 0.006))), rr = 0.86 + Math.random() * 0.06, c1 = 2 * rr * Math.cos(2 * Math.PI * 900 * Math.pow(3.2, Math.random()) / KSR), c2 = -rr * rr, y1 = 0, y2 = 0, p1 = 0, p2 = 0, pin, e = 1, amp = (0.25 + Math.random() * Math.random() * 0.75) * (1 - rr);
        for (j = 0; e > 0.002; j++) { pin = (Math.random() * 2 - 1) * e; v = pin - p2 + c1 * y1 + c2 * y2; p2 = p1; p1 = pin; y2 = y1; y1 = v; y[(st + j) % n] += v * amp; e *= dec; }
      }
    } else {
      var yv = new Float32Array(m), yn = new Float32Array(m), rv, rn;
      d.g.forEach(function (gr) {
        x = new Float32Array(m);
        for (v = 0; v < gr.n; v++) kVoice(x, gr.fs ? gr.fs[v % gr.fs.length] * (1 + (Math.random() - 0.5) * 0.012) : gr.lo * Math.pow(gr.hi / gr.lo, Math.random()), gr.dr, gr.vib || 0, gr.amin || 0.3, gr.seg || 0.1, gr.jit || 0);
        for (v = 0; v < (gr.whoop || 0); v++) {      // 「フゥー！」「キャー！」と、上がっていく1人ずつの声
          var ws = Math.floor(Math.random() * (m - KSR * 0.6)), wl = Math.round(KSR * (0.25 + Math.random() * 0.3)), f1 = 420 + Math.random() * 380, f2 = f1 * (1.4 + Math.random() * 0.8), wp = 0, wa = 0.8 + Math.random() * 0.8;
          for (i = 0; i < wl; i++) { w = i / wl; wp += (f1 + (f2 - f1) * Math.sqrt(w)) * (1 + 0.3 * (Math.random() - 0.5)) / KSR; if (wp >= 1) wp -= 1; x[ws + i] += (2 * wp - 1) * wa * Math.sin(Math.PI * Math.pow(w, 0.6)); }
        }
        gr.F.forEach(function (F) { kRes(x, yv, F[0], F[1], F[2]); });
      });
      x = new Float32Array(m); for (i = 0; i < m; i++) x[i] = Math.random() * 2 - 1;
      d.nz.forEach(function (F) { kRes(x, yn, F[0], F[1], F[2]); });
      rv = kRms(yv); rn = kRms(yn);
      for (i = 0; i < m; i++) y[i] = yv[i] / rv * (1 - d.mix) + yn[i] / rn * d.mix;
      if (d.wob) { var a = 1, da = 0, left = 0; for (i = 0; i < m; i++) { if (left <= 0) { left = Math.round(KSR * (0.08 + Math.random() * 0.1)); da = (1 - d.wob * Math.random() - a) / left; } y[i] *= a; a += da; left--; } }   // 人の波の波打ち
    }
    for (i = 0; i < n; i++) o[i] = y[i];
    for (i = 0; i < xf; i++) { w = i / xf; o[i] = y[i] * Math.sqrt(w) + y[n + i] * Math.sqrt(1 - w); }      // くり返しのつなぎ目を、なめらかに
    r = 0.25 / kRms(o); for (i = 0; i < n; i++) o[i] *= r;                                                    // 大きさをそろえる
    kraw[name] = o; return o;
  }
  function kBuf(name) {
    if (kbufCtx !== ctx) { kbufCtx = ctx; kbuf = {}; }
    if (kbuf[name]) return kbuf[name];
    var raw = kRaw(name), b = null, ch, i, m, p, q;
    try { b = ctx.createBuffer(1, raw.length, KSR); b.getChannelData(0).set(raw); } catch (e) { b = null; }
    if (!b) {                               // 22050Hz の入れ物を作れない古い端末: 端末の速さに引きのばして入れる
      m = Math.round(raw.length * ctx.sampleRate / KSR); b = ctx.createBuffer(1, m, ctx.sampleRate); ch = b.getChannelData(0);
      for (i = 0; i < m; i++) { p = i * KSR / ctx.sampleRate; q = Math.floor(p); ch[i] = raw[q % raw.length] + (raw[(q + 1) % raw.length] - raw[q % raw.length]) * (p - q); }
    }
    kbuf[name] = b; return b;
  }
  function kNbuf() {                        // noise() と同じ白い雑音（1秒）。まだ無ければ作る
    if (!nbuf || nbufCtx !== ctx) { nbufCtx = ctx; nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var ch = nbuf.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    return nbuf;
  }
  function kSrc(t, d) { var s = ctx.createBufferSource(); s.buffer = kNbuf(); s.loop = true; s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05); return s; }
  // noise() と同じ形の雑音（立ち上がって、消える）。ちがいは1つだけ: 鳴り始める前の大きさを 0・フィルタの高さを始めから合わせてある。
  // （noise() は、鳴り始めの時刻が音の刻みの区切りにちょうど重なると、最初の1点だけが素通しで出て「プチッ」となることがある。数えると、そこだけ飛び抜けて大きくなる）
  function kNz(o) {
    var t = ctx.currentTime + (o.at || 0), d = o.dur || 0.15, s = kSrc(t, d), f = kFil(o.type || 'bandpass', o.f || 2000, o.q || 0.8), g = ctx.createGain();
    if (o.to) { f.frequency.setValueAtTime(o.f || 2000, t); f.frequency.exponentialRampToValueAtTime(o.to, t + d); }
    g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.25, t + (o.att || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out);
  }
  function kLoop(name, t, d) { var s = ctx.createBufferSource(), b = kBuf(name); s.buffer = b; s.loop = true; s.start(t, Math.random() * (b.duration - 0.1)); s.stop(t + d + 0.05); return s; }
  function kFil(type, f, q) { var x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q || 0.8; return x; }
  function kAmp(pts, t, dst) {              // 大きさの形（[秒, 大きさ] を直線でつなぐ）
    var g = ctx.createGain(), i; g.gain.value = 0; g.gain.setValueAtTime(pts[0][1], t + pts[0][0]);
    for (i = 1; i < pts.length; i++) g.gain.linearRampToValueAtTime(pts[i][1], t + pts[i][0]);
    g.connect(dst || out); return g;
  }
  function kSw(d, v, att, rel, wob) {       // ふくらんで消える形（att 秒で立ち上がり・rel 秒かけて消える・wob = 人の波のゆらぎ）
    var e = Math.max(att + 0.02, d - rel), p = [[0, 0], [att, v]], t = att + 0.08;
    for (; t < e - 0.03; t += 0.07 + Math.random() * 0.06) p.push([t, v * (1 - (wob || 0) * Math.random())]);
    p.push([e, v * (1 - (wob || 0) * 0.4)], [Math.max(d, e + 0.02), 0]); return p;
  }
  function kPan(pts) {                      // 左右に動かす（使えない古い端末では、まん中のまま）
    if (!ctx.createStereoPanner) return out;
    var p = ctx.createStereoPanner(), t = ctx.currentTime, i; p.pan.setValueAtTime(pts[0][1], t + pts[0][0]);
    for (i = 1; i < pts.length; i++) p.pan.linearRampToValueAtTime(pts[i][1], t + pts[i][0]);
    p.connect(out); return p;
  }
  // ためた声・拍手を鳴らす。pts = 大きさの形・o.rate = 高さ（1 = そのまま。上げると若い声、下げると太い声）・o.rateTo = 終わりの高さ・o.fil = [種類, 高さ, 鋭さ, 終わりの高さ]
  function kPlay(name, at, d, pts, o) {
    o = o || {};
    var t = ctx.currentTime + at, s = kLoop(name, t, d), g = kAmp(pts, t, o.dst), f;
    s.playbackRate.setValueAtTime(o.rate || 1, t);
    if (o.rateTo) s.playbackRate.exponentialRampToValueAtTime(o.rateTo, t + (o.rateDur || d));
    if (o.fil) { f = kFil(o.fil[0], o.fil[1], o.fil[2]); if (o.fil[3]) { f.frequency.setValueAtTime(o.fil[1], t); f.frequency.exponentialRampToValueAtTime(o.fil[3], t + d); } s.connect(f); f.connect(g); } else s.connect(g);
    return s;
  }
  // 雑音を、形を付けて長く鳴らす（雨・風）。fl = [[種類, 高さ, 鋭さ, [[秒, 高さ], ...]], ...]（並べて通す）
  function kAir(at, d, pts, fl, dst) {
    var t = ctx.currentTime + at, s = kSrc(t, d), g = kAmp(pts, t, dst);
    fl.forEach(function (b) { var x = kFil(b[0], b[1], b[2]); if (b[3]) { x.frequency.setValueAtTime(b[1], t); b[3].forEach(function (p) { x.frequency.exponentialRampToValueAtTime(p[1], t + p[0]); }); } s.connect(x); x.connect(g); });
  }
  // 1つの発振器で、音を次々に鳴らす。ns = [[秒, 高さ, 長さ, 大きさ, 終わりの高さ], ...]（時刻の順。次の音が来たら、前の音は止まる）
  function kSeq(type, ns, att, dst) {
    var t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), i, n, t, d, end = ns[0][0];
    att = att || 0.006; o.type = type; g.gain.value = 0;
    for (i = 0; i < ns.length; i++) {
      n = ns[i]; t = t0 + n[0]; d = n[2]; if (i + 1 < ns.length) d = Math.min(d, ns[i + 1][0] - n[0] - 0.004);
      if (d <= att + 0.004) continue;
      o.frequency.setValueAtTime(n[1], t); if (n[4]) o.frequency.exponentialRampToValueAtTime(n[4], t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(n[3], t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      end = n[0] + d;
    }
    o.connect(g); g.connect(dst || out); o.start(t0 + ns[0][0]); o.stop(t0 + end + 0.05);
  }
  // 雑音（または、ためた拍手 src）を、短い山の並びで鳴らす（手びょうし・太鼓のロール・ぱちぱち・足音）。ps = [[秒, 大きさ, 長さ], ...]（時刻の順）
  function kHits(ps, fl, att, src) {
    var t0 = ctx.currentTime, a = ps[0][0], last = ps[ps.length - 1], s = src ? kLoop(src, t0 + a, last[0] + last[2] - a) : kSrc(t0 + a, last[0] + last[2] - a), g = ctx.createGain(), i, p, t, d;
    att = att || 0.002; g.gain.value = 0;
    for (i = 0; i < ps.length; i++) {
      p = ps[i]; t = t0 + p[0]; d = p[2]; if (i + 1 < ps.length) d = Math.min(d, ps[i + 1][0] - p[0] - 0.002);
      if (d <= att + 0.002) continue;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p[1], t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    }
    s.connect(g);      // 山の形を先に付けてから、フィルタへ（低い雑音を急に開くと「プチッ」と鳴るので）
    if (fl && fl.length) fl.forEach(function (b) { var x = kFil(b[0], b[1], b[2]); g.connect(x); x.connect(out); }); else g.connect(out);
  }
  // 雑音の高さを動かして「シュルッ」「ひゅうっ」と飛ぶ音を、次々に鳴らす。ws = [[秒, 長さ, 始めの高さ, 終わりの高さ, 大きさ], ...]・flut = 1秒あたりのふるえ（紙テープのシュルシュル）
  function kSweeps(ws, q, flut) {
    var t0 = ctx.currentTime, last = ws[ws.length - 1], s = kSrc(t0 + ws[0][0], last[0] + last[1] - ws[0][0]), f = kFil('bandpass', ws[0][2], q), g = ctx.createGain();
    g.gain.value = 0;
    ws.forEach(function (w) {
      var t = t0 + w[0], m, k;
      f.frequency.setValueAtTime(w[2], t); f.frequency.exponentialRampToValueAtTime(w[3], t + w[1] - 0.004);
      g.gain.setValueAtTime(0, t);
      if (flut) { m = Math.max(3, Math.round(w[1] * flut)); for (k = 1; k <= m; k++) g.gain.linearRampToValueAtTime(w[4] * (k % 2 ? 1 : 0.4) * Math.sin(Math.PI * k / (m + 1)), t + (w[1] - 0.004) * k / (m + 1)); }
      else g.gain.linearRampToValueAtTime(w[4], t + w[1] * 0.4);
      g.gain.linearRampToValueAtTime(0, t + w[1] - 0.004);
    });
    s.connect(f); f.connect(g); g.connect(out);
  }
  // 金の鐘（のど自慢の鐘のような、管の鐘）。ns = [[秒, 高さ, 大きさ, 長さ], ...]。上の音ほど早く消える
  var KCH = [[1, 0.4, 1], [2, 1, 0.9], [3, 0.55, 0.6], [4.17, 0.3, 0.4]];
  function kChime(ns) { KCH.forEach(function (p) { kSeq('sine', ns.map(function (n) { return [n[0], n[1] * p[0], n[3] * p[2], n[2] * p[1]]; }), 0.004); }); }
  // ラッパの合奏（同じリズムで動く声部を、1つのフィルタ・1つの大きさにまとめる）。ns = [[秒, 長さ, [高さ, 高さ, ...]], ...]
  function kHorns(ns, vol, bright, att) {
    var t0 = ctx.currentTime, nv = ns[0][2].length, lp = kFil('lowpass', bright, 0.9), g = ctx.createGain(), end = 0, v, i, o, n, t, d;
    att = att || 0.022; g.gain.value = 0;
    for (i = 0; i < ns.length; i++) {
      n = ns[i]; t = t0 + n[0]; d = n[1]; if (i + 1 < ns.length) d = Math.min(d, ns[i + 1][0] - n[0] - 0.012);
      lp.frequency.setValueAtTime(bright * 0.35, t); lp.frequency.exponentialRampToValueAtTime(bright, t + att * 2); lp.frequency.exponentialRampToValueAtTime(bright * 0.5, t + d);   // 吹き始めに明るく開く
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(vol * 0.7, t + d * 0.72); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      end = n[0] + d;
    }
    for (v = 0; v < nv; v++) {
      o = ctx.createOscillator(); o.type = 'sawtooth';
      for (i = 0; i < ns.length; i++) o.frequency.setValueAtTime(ns[i][2][v] * (1 + (v - 1) * 0.002), t0 + ns[i][0]);
      o.connect(lp); o.start(t0 + ns[0][0]); o.stop(t0 + end + 0.05);
    }
    lp.connect(g); g.connect(out);
  }
  var KPEN = [2093, 2349, 2637, 3136, 3520, 4186], KDARK = [1865, 2637, 2794, 3729];      // きらきらの高さ（明るい＝ドレミソラド／いやな感じ＝にごる並び）
  function kGlit(from, to, n, vol, set, dur, dst) {      // きらきら（2つの発振器を かわりばんこに鳴らす）
    var a = [], b = [], i, s = set || KPEN;
    for (i = 0; i < n; i++) (i % 2 ? b : a).push([from + (to - from) * (i + Math.random() * 0.6) / n, s[Math.floor(Math.random() * s.length)], dur || 0.24, (vol || 0.06) * (0.7 + Math.random() * 0.5)]);
    if (a.length) kSeq('sine', a, 0.004, dst); if (b.length) kSeq('sine', b, 0.004, dst);
  }
  function kBoom(at, vol, dur) {            // 低い「ドーン」（スマホの小さなスピーカーでも分かるよう、少し上の高さから落とす）
    tone({ f: 165, to: 40, at: at, dur: dur, vol: vol, att: 0.004 });
    kNz({ f: 520, to: 110, at: at, dur: dur * 0.6, vol: vol * 0.9, type: 'lowpass', q: 0.7, att: 0.003 });
  }
  function kCoins(ts, vol) {                // メダルの「チャリン」。ts = [[秒, 高さの倍率], ...]（時刻の順。前の1枚の音は、次の1枚が当たった所で止まる＝チャリ・チャリ・チャリーン）
    var a = [], b = [], c = [], tk = [];
    ts.forEach(function (x, i) {
      var t = x[0], u = x[1] * (0.985 + Math.random() * 0.03), r = i === ts.length - 1 ? 1 : 0.6;
      tk.push([t, vol * 1.5, 0.016]);                                                         // 当たる「チャ」
      a.push([t, 2100 * u, 0.045, vol * 0.8], [t + 0.05, 3140 * u, 0.46 * r, vol]);           // 「リン」の芯
      b.push([t + 0.05, 4720 * u, 0.3 * r, vol * 0.5]); c.push([t + 0.05, 7030 * u, 0.16 * r, vol * 0.22]);   // 上で鳴る金属の音
    });
    kHits(tk, [['highpass', 4800, 0.7]], 0.001); kSeq('sine', a, 0.002); kSeq('sine', b, 0.002); kSeq('sine', c, 0.002);
  }

  // ----- 必殺技（15個）。fn(L, lv, w) = 元の音を作る（L = 長さ 秒・lv = 重ねの段・w = 歓声の大きさ）。返す値 = [低いドーンを置く時刻, 鐘を置く時刻] -----
  // g = 元の音の大きさ・m = 段ごとの全体の大きさ（どちらも S.measureFx で数えて、今ある stageWin と同じくらいに合わせた）・mood = 段が上がった時の飾りの色（bright 明るい／dark いやな感じ／calm 静か）・use = 使う「ためた声」
  var KL = [1.0, 1.3, 1.6, 2.0];            // 重ねの段ごとの長さ（1枚目〜4枚目）
  var KLG = 0.5;                            // 飾り（きらきら・鐘・ファンファーレ・ドーン）の大きさ
  var SK = {
    // 親衛隊コール: そろった手びょうし＋「オイ！オイ！」→ まん中で歓声がはじける（動画: 赤い光が下から突き上がり、まん中あたりで紙吹雪がはじける）
    sk_shineitai: { g: 0.483, m: [1, 1.022, 1.102, 1.166], mood: 'bright', use: ['oh', 'ih', 'clap', 'cheer'], fn: function (L, lv, w) {
      var n = [2, 3, 3, 4][lv - 1], tb = L * 0.5, step = Math.min(0.4, (tb - 0.04) / (n - 1)), t0 = ctx.currentTime, cl = [], c2 = [], oh = [[0, 0]], ih = [[0, 0]], st = [], i, t, v, last, so, si;
      for (i = 0; i < n; i++) {                                                                                                   // かけ声は、光がはじける所（まん中）に最後の1回が来るように並べる
        t = tb - (n - 1 - i) * step; last = i === n - 1; v = 0.8 + 0.2 * i / (n - 1);
        cl.push([t, 1.1 * v, 0.13]); c2.push([t, 0.3 * v, 0.07]);
        oh.push([t, 0], [t + 0.02, 1.1 * v], [t + 0.08, 1.1 * v], [t + 0.125, 0]);                                                // 「オ」
        ih.push([t + 0.075, 0], [t + 0.115, 1.1 * v], [t + (last ? 0.24 : 0.17), 0.9 * v], [t + (last ? 0.36 : 0.24), 0]);        // 「イ！」（最後の1回だけ長くのばす）
        st.push([t, 125, 0.16, 0.5 * v, 55]);
      }
      for (t = tb + step, i = 0; t < L - 0.16; t += step, i++) { cl.push([t, Math.max(0.3, 0.6 - 0.1 * i), 0.12]); c2.push([t, 0.16, 0.06]); }   // 歓声の下で、手びょうしは続く
      kHits(cl, null, 0.003, 'clap'); kHits(c2, [['bandpass', 1500, 1.1]], 0.002);                                               // そろった手びょうし（大ぜいの手＋芯）
      so = kPlay('oh', 0, tb + 0.4, oh); si = kPlay('ih', 0, tb + 0.4, ih);
      for (i = 0; i < n; i++) [so, si].forEach(function (s) { var u = t0 + tb - (n - 1 - i) * step; s.playbackRate.setValueAtTime(1.07 + i * 0.015, u); s.playbackRate.linearRampToValueAtTime(0.95 + i * 0.015, u + 0.26); });   // 1回ごとに高さが少し下がる（人が叫ぶ時の形）・回を追って少し高く
      kSeq('sine', st, 0.004);                                                                                                    // 足ぶみ（低いドン）
      kPlay('cheer', tb + 0.08, L - tb - 0.08, kSw(L - tb - 0.08, 0.45 * w, 0.07, 0.2, 0.3), { rate: 1.25 });                     // はじける歓声
      return [tb, tb];
    } },
    // 古参ファンの底力: 灯りが1つ「ポッ」→ 低く太い「おおー」が、じわっと大きくなる（動画: 琥珀色の灯りが1つ灯り、じわっと大きくなって、6割あたりで火の粉になって広がる）
    sk_kosan: { g: 0.531, m: [1, 1.068, 0.921, 1.183], mood: 'bright', crowd: 'oh', crate: 0.9, use: ['oh', 'cheer'], fn: function (L, lv, w) {
      var tk = L * 0.6;
      mar(196, L * 0.1, 0.14, 0.3);                                                                                                  // 灯りが「ポッ」
      kPlay('oh', 0.05, L - 0.05, [[0, 0], [L * 0.25, 0.28 * w], [tk, 0.9 * w], [L * 0.8, 0.8 * w], [L - 0.05, 0]], { rate: 0.78, rateTo: 0.86 });   // 低く太い声
      kPlay('cheer', 0.2, L - 0.2, [[0, 0], [L * 0.5, 0.4 * w], [L * 0.68, 0.36 * w], [L - 0.2, 0]], { rate: 0.72, fil: ['lowpass', 800, 0.7, 2400] });   // こもった歓声が、だんだん開く
      [130.8, 196, 329.6].forEach(function (f) { tone({ f: f, dur: L * 1.05, vol: 0.09, type: 'triangle', att: L * 0.58 }); });         // 暖かい和音がふくらむ
      tone({ f: 115, to: 55, at: tk, dur: 0.32, vol: 0.4, att: 0.004 });                                                              // 灯りがはじける所で、底からの「ドン」
      return [tk, tk];
    } },
    // ペンライトの海: 高い光の粒が左右にゆれる＋やわらかい歓声（動画: 色とりどりの光の点が、左右に波打つ）
    sk_penlight: { g: 1.232, m: [1, 1.012, 0.831, 0.954], mood: 'bright', use: ['cheer'], fn: function (L, lv, w) {
      var lo = [1046.5, 1318.5, 1568, 1760, 2093], hi = [1568, 2093, 2349, 2637, 3136], vs = [[], [], [], []], t, k = 0, sw, pa = [[0, -0.75]], pb = [[0, 0.75]], da, db;
      for (t = 0.02; t < L - 0.22; t += 0.0575, k++) {                                                                              // 4つの発振器で順番に鳴らす（1つ1つの粒が、0.2秒ほど尾を引く）
        sw = 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.35 * t);                                                                          // 左右のゆれ（1秒に1.35往復）
        vs[k % 4].push(k % 2 ? [t, hi[Math.floor(Math.random() * 5)], 0.26, 0.06 + 0.12 * (1 - sw)] : [t, lo[Math.floor(Math.random() * 5)], 0.28, 0.07 + 0.13 * sw]);
      }
      for (t = 0.37; t < L + 0.4; t += 0.37) { pa.push([t, pa.length % 2 ? 0.75 : -0.75]); pb.push([t, pb.length % 2 ? -0.75 : 0.75]); }
      da = kPan(pa); db = kPan(pb);
      vs.forEach(function (v, i) { if (v.length) kSeq('sine', v, 0.004, i % 2 ? db : da); });                                       // 低めの粒は左から、高めの粒は右から、入れかわる
      kPlay('cheer', 0.08, L - 0.08, kSw(L - 0.08, 0.26 * w, 0.32, 0.35, 0.3), { rate: 1.12, fil: ['lowpass', 1600, 0.6] });         // やわらかい歓声
      pad([523.3, 784], 0, L, 0.03, 'sine');
      return [0.05, L * 0.3];
    } },
    // 紙テープの雨: シュルシュルと飛ぶ音がいくつも＋昭和のコンサートの黄色い歓声（動画: 紙テープが下から上へ何十本も投げこまれ、ひらひら落ちる）
    sk_kamitape: { g: 0.617, m: [1, 1.016, 0.881, 0.976], mood: 'bright', crate: 1.6, use: ['cheer'], fn: function (L, lv, w) {
      var a = [], b = [], t, k = 0;
      for (t = 0; t < L - 0.3; t += 0.21, k++) {
        a.push(t < L * 0.55 ? [t, 0.19, 650, 3900, 1.3] : [t, 0.2, 3400, 1300, 0.8]);                                               // 前半 = 投げ上げる（上がる）／後半 = ひらひら落ちる（下がる）
        b.push(t < L * 0.55 ? [t + 0.1, 0.2, 900, 4800, 1.1] : [t + 0.1, 0.2, 4200, 1600, 0.65]);
      }
      kSweeps(a, 3.4, 42); kSweeps(b, 3.8, 48);
      kPlay('cheer', 0.14, L - 0.14, kSw(L - 0.14, 0.42 * w, 0.16, 0.3, 0.3), { rate: 1.65, fil: ['highpass', 700, 0.7] });         // 黄色い歓声（声の高さを上げる）
      tone({ f: 1250, to: 1650, at: 0.24, dur: 0.28, vol: 0.035, type: 'triangle', att: 0.04 }); tone({ f: 1480, to: 1900, at: 0.5, dur: 0.3, vol: 0.03, type: 'triangle', att: 0.05 });   // 「キャー」の芯
      return [0.02, L * 0.35];
    } },
    // 大御所あらわる: どよめき「おおー」→ 重いファンファーレ（動画: 太い金色のスポットライトが降り、足もとに煙。まん中あたりから大階段が見えてくる）
    sk_ogosho: { g: 0.556, m: [1, 1.119, 0.972, 1.01], mood: 'bright', use: ['oh', 'cheer'], fn: function (L, lv, w) {
      var td = L * 0.5 - 0.04, tf = td - 0.1;                                                                                           // 大階段が見えてくる まん中で「ターン」が鳴るように
      kPlay('oh', 0, td + 0.14, [[0, 0], [0.1, 0.5 * w], [td * 0.75, 0.9 * w], [td + 0.14, 0]], { rate: 0.9, rateTo: 1.05 });          // どよめき（少しずつ高く、大きく）
      kPlay('cheer', 0.04, td + 0.1, [[0, 0], [td * 0.7, 0.3 * w], [td + 0.1, 0]], { rate: 0.8, fil: ['lowpass', 1500, 0.7] });
      kHorns([[tf, 0.12, [98, 146.8, 196, 246.9]], [tf + 0.14, L - tf - 0.04, [130.8, 196, 261.6, 329.6]]], 0.11, 1700, 0.03);        // 重いラッパ「タ・ターン」
      kSeq('sine', [[tf, 100, 0.13, 0.42, 62], [tf + 0.14, 132, 0.5, 0.5, 60]], 0.004);                                              // 大太鼓「ド・ドーン」
      kNz({ f: 5600, at: tf + 0.14, dur: Math.min(0.7, L - tf), vol: 0.1, type: 'highpass', att: 0.004 });                         // シンバル
      return [tf + 0.14, tf + 0.14];
    } },
    // ラストコンサート: 静かな鐘とピアノのような余韻 → あたたかい拍手（動画: 白いスポットライト1本。花びらが静かに舞い、最後に光がふわっと広がる）
    sk_last: { g: 0.574, m: [1, 1.054, 0.887, 1.07], mood: 'calm', boom: 0.28, crowd: 'clap', crate: 1, use: ['clap'], fn: function (L, lv, w) {
      tone({ f: 1318.5, dur: 0.9, vol: 0.1, att: 0.004 }); tone({ f: 1318.5 * 2.76, dur: 0.4, vol: 0.022, att: 0.003 });               // 静かな鐘
      [[220, 0, 0.17], [329.6, 0.02, 0.15], [523.3, 0.17, 0.16], [659.3, 0.31, 0.13]].forEach(function (x) {                          // ピアノのような音（ラ・ミ → ド → ミ。少しさびしい和音）
        tone({ f: x[0], at: x[1], dur: 1.0, vol: x[2], att: 0.005 }); tone({ f: x[0], at: x[1], dur: 0.4, vol: x[2] * 0.3, type: 'triangle', att: 0.004 });
      });
      kPlay('clap', 0.3, L - 0.3, kSw(L - 0.3, 0.6 * w, Math.max(0.2, L * 0.58 - 0.3), 0.3, 0.15), { fil: ['lowpass', 3600, 0.5] });   // あたたかい拍手（光がふわっと広がる所で、いちばん大きく。高い所を少し丸める）
      pad([261.6, 392], 0.3, L - 0.25, 0.05, 'sine');                                                                                // 拍手の下で、明るい和音へ
      return [0.32, 0.02];
    } },
    // 国民的大合唱: 大ぜいが「アー」と歌う和音がふくらむ（動画: 白と金の光が中央から外へ灯っていき、光の海になってゆれる）
    sk_gassho: { g: 0.398, m: [1, 1.091, 1.068, 1.298], mood: 'bright', use: ['choir', 'cheer'], fn: function (L, lv, w) {
      kPlay('choir', 0, L, [[0, 0], [0.12, 0.3], [L * 0.6, 1], [L * 0.82, 0.92], [L, 0]], { rate: 0.975, rateTo: 1, rateDur: 0.22, fil: ['lowpass', 900, 0.7, 5200] });   // 歌い出しは少し下から。口がだんだん開く
      kPlay('choir', L * 0.25, L * 0.75, [[0, 0], [L * 0.3, 0.6], [L * 0.55, 0.6], [L * 0.75, 0]], { fil: ['highpass', 520, 0.7] });                                     // 後から加わる人たち
      tone({ f: 130.8, dur: L * 1.05, vol: 0.14, type: 'triangle', att: L * 0.55 }); tone({ f: 65.4, dur: L, vol: 0.16, att: L * 0.55 });
      kNz({ f: 6000, at: L * 0.15, dur: L * 0.6, vol: 0.05, type: 'highpass', att: L * 0.42 });                                   // 山場へ向けてふくらむ空気
      return [L * 0.58, L * 0.58];
    } },
    // 伝説の一夜: 一瞬の静けさ → 雷のような大歓声と金の鐘
    sk_densetsu: { g: 0.485, m: [1, 0.996, 0.822, 0.877], mood: 'bright', use: ['cheer', 'clap'], fn: function (L, lv, w) {
      var ts = 0.26, d = L - ts;
      tone({ f: 2637, dur: 0.27, vol: 0.02, att: 0.05 }); kNz({ f: 700, to: 2600, dur: 0.25, vol: 0.05, q: 1.2, att: 0.22 });       // 静けさ（息をのむ）
      kPlay('cheer', ts, d, kSw(d, 0.8 * w, 0.025, 0.35, 0.2), { rate: 1.02 });                                                      // 大歓声
      kPlay('cheer', ts, d, kSw(d, 0.55 * w, 0.02, 0.4, 0.3), { rate: 0.55, fil: ['lowpass', 750, 0.7] });                            // 雷のような低いうなり
      kPlay('clap', ts + 0.04, d - 0.04, kSw(d - 0.04, 0.35 * w, 0.1, 0.3, 0.1));
      kNz({ f: 380, to: 90, at: ts, dur: 0.5, vol: 0.5, type: 'lowpass', q: 0.7, att: 0.003 }); tone({ f: 150, to: 42, at: ts, dur: 0.45, vol: 0.5, att: 0.003 });   // ドカン
      kChime([[ts, 784, 0.19, 0.5], [ts + 0.2, 1046.5, 0.21, 1.2]]);                                                                 // 金の鐘
      return [ts, ts + 0.42];
    } },
    // ヤジ: 低い「ブー」のうねり（動画: 紫と黄色のギザギザの輪が、上から3つ続けて飛んでくる）
    sk_yaji: { g: 0.415, m: [1, 1.041, 0.821, 0.905], mood: 'dark', crowd: 'boo', crate: 0.9, use: ['boo'], fn: function (L, lv, w) {
      var p = [[0, 0]], th = [], hs = [], t, k = 0;
      for (t = 0.1; t < L - 0.25; t += 0.28, k++) { p.push([t, w], [t + 0.16, 0.5 * w]); th.push([t - 0.04, 165 - k * 8, 0.17, 0.3, 78]); hs.push([t - 0.04, 0.5, 0.15]); }   // うねり（0.28秒ごとに押し寄せる）
      p.push([L - 0.12, 0.6 * w], [L, 0]);
      kPlay('boo', 0, L, p, { rate: 1.05, rateTo: 0.9 });                                                                            // ブー（だんだん低く）
      kPlay('boo', 0.06, L - 0.06, kSw(L - 0.06, 0.6 * w, 0.12, 0.25, 0.35), { rate: 0.76 });                                        // もっと低い声の重なり
      tone({ f: 131, to: 122, dur: L, vol: 0.1, type: 'triangle', att: 0.1 }); tone({ f: 139, to: 129, dur: L, vol: 0.1, type: 'triangle', att: 0.1 });   // にごった低い音（半音ずれで、うなる）
      kSeq('triangle', th, 0.005); kHits(hs, [['bandpass', 420, 1.1]], 0.004);                                                       // 輪が当たる「ズン」
      return [0.06, 0.06];
    } },
    // ゲリラ豪雨: ザーッという雨と、雷2回（動画: 激しい雨が斜めに降り、稲妻が2回光る。小さいのが始めのほう、大きいのが6割あたり）
    sk_gouu: { g: 0.478, m: [1, 1.056, 1.065, 1.194], mood: 'dark', crowd: 'oh', crate: 0.85, use: ['oh'], fn: function (L, lv, w) {
      var t1 = 0.02 + L * 0.15, t2 = L * 0.62, R = L - t2, dr = [], th, t;
      kAir(0, L, [[0, 0], [0.06, 0.3], [L * 0.5, 0.25], [L - 0.3, 0.27], [L, 0]], [['highpass', 2400, 0.5], ['bandpass', 1400, 0.5]]);   // 雨（いきなり降り出す）
      for (t = 0.03; t < L - 0.15; t += 0.03 + Math.random() * 0.06) dr.push([t, 0.1 + Math.random() * 0.2, 0.02]);
      kHits(dr, [['highpass', 5200, 0.7]], 0.001);                                                                                   // しぶき
      th = [[t1, 2.2, 0.11], [t1 + 0.115, 1.3, 0.1], [t1 + 0.22, 0.9, 0.14], [t2, 2.8, 0.13], [t2 + 0.135, 1.8, 0.12], [t2 + 0.26, 1.2, R < 0.5 ? Math.max(0.08, R - 0.28) : 0.1]];
      if (R >= 0.5) th.push([t2 + 0.365, 0.8, R - 0.385]);
      kHits(th, [['lowpass', 190, 0.8], ['bandpass', 430, 0.8]], 0.006);                                                             // 雷のゴロゴロ（1回目は小さめ・2回目が大きい）
      kHits([[t1, 0.5, 0.06], [t2, 0.62, 0.07]], [['bandpass', 2200, 0.7]], 0.001);                                                  // 雷のバリッ
      kSeq('sine', [[t1, 92, 0.34, 0.45, 40], [t2, 104, Math.max(0.3, R), 0.55, 36]], 0.004);                                        // 地ひびき
      return [t2, t2];
    } },
    // 推し変: 歓声が上から下へ、すーっと移っていく → きらっ（動画: ピンクの光の粒が渦を巻いて流れ落ち、下で1つの光にまとまる）
    sk_oshihen: { g: 0.58, m: [1, 1.041, 0.909, 0.963], mood: 'bright', use: ['cheer'], fn: function (L, lv, w) {
      var tk = L * 0.72, run = [2093, 1760, 1568, 1318.5, 1174.7, 1046.5, 880, 784, 659.3, 587.3, 523.3], a = [], b = [];
      kPlay('cheer', 0, L * 0.82, [[0, 0], [0.07, 0.9 * w], [L * 0.5, 0.8 * w], [L * 0.82, 0]], { rate: 1.6, rateTo: 0.78, fil: ['bandpass', 3200, 0.9, 800] });   // 歓声が、高い所から低い所へ流れる
      kSweeps([[0.02, L * 0.7, 4200, 700, 0.25]], 2.5);                                                                              // すーっ
      run.forEach(function (f, i) { var t = 0.04 + i * (tk - 0.1) / run.length; (i % 2 ? b : a).push([t, f * 2, 0.2, 0.12]); });
      kSeq('sine', a, 0.004); kSeq('sine', b, 0.004);                                                                                // 流れ落ちる光の粒
      kPlay('cheer', tk - 0.08, L - tk + 0.08, [[0, 0], [0.12, 0.5 * w], [L - tk - 0.07, 0.36 * w], [L - tk + 0.08, 0]], { rate: 0.9 });   // こちら側に着いた歓声
      bell(1976, tk, 0.14, 0.42); bell(2637, tk + 0.035, 0.11, 0.36); kNz({ f: 7000, at: tk, dur: 0.1, vol: 0.07, type: 'highpass', att: 0.002 });   // きらっ
      return [tk, tk];
    } },
    // ファンの大移動: 大ぜいの足音「ゴゴゴ」＋歓声が大きく移る（動画: 金色の光の川が上から下へ太く流れ落ち、まん中あたりで下に着いて、大きく渦を巻く）
    sk_daiidou: { g: 0.551, m: [1, 1.038, 0.951, 0.982], mood: 'bright', use: ['cheer', 'oh'], fn: function (L, lv, w) {
      var tk = L * 0.52, te = L * 0.88, fs = [], st = [], t, k;
      for (t = 0; t < te; t += 0.055 + Math.random() * 0.03) { k = (0.45 + 0.55 * Math.min(1, t / (L * 0.3))) * (t > tk ? 1 - 0.5 * (t - tk) / (te - tk) : 1); fs.push([t, (1.4 + Math.random() * 1.4) * k, 0.07]); st.push([t, 100 + Math.random() * 50, 0.065, (0.22 + Math.random() * 0.14) * k, 62]); }   // だんだん近づいてきて、着いた後は静まっていく
      kHits(fs, [['lowpass', 150, 0.9], ['bandpass', 340, 1]], 0.006); kSeq('sine', st, 0.005);                                      // 足音（細かい低い音の群れ）
      tone({ f: 60, to: 48, dur: L, vol: 0.3, att: L * 0.3 });
      kPlay('cheer', 0.03, L * 0.62, [[0, 0], [0.12, 0.6 * w], [L * 0.4, 0.85 * w], [L * 0.62, 0]], { rate: 1.4, rateTo: 0.72, fil: ['bandpass', 2600, 0.7, 700] });   // 歓声が大きく移る
      kPlay('oh', 0.1, L * 0.56, [[0, 0], [L * 0.3, 0.5 * w], [L * 0.56, 0]], { rate: 1.2, rateTo: 0.72 });
      kPlay('cheer', tk - 0.05, L - tk + 0.05, [[0, 0], [0.1, 0.6 * w], [(L - tk) * 0.6, 0.5 * w], [L - tk + 0.05, 0]], { rate: 0.85 });   // こちら側で渦になる
      tone({ f: 130, to: 48, at: tk, dur: 0.3, vol: 0.45, att: 0.003 }); bell(1568, tk, 0.13, 0.45); kNz({ f: 6500, at: tk, dur: 0.14, vol: 0.07, type: 'highpass', att: 0.002 });   // 光の川が着いた「ドン」
      return [tk, tk];
    } },
    // どこ吹く風（よける）: 風がひゅうっと吹き抜ける＋軽い鈴（動画: 白と若草色の風の筋が左から右へ吹き抜け、木の葉が舞う）
    sk_dokofuku: { g: 0.544, m: [1, 1.081, 1.03, 1.088], mood: 'calm', fan: 'bright', crowd: 'cheer', crate: 1.2, use: ['cheer'], fn: function (L, lv, w) {
      var pn = kPan([[0, -0.8], [L * 0.7, 0.8]]), n = Math.max(3, Math.round(L * 3.4)), a = [], b = [], c = [], i, t, f, set = [3136, 3520, 4186, 2637, 3520, 2793.8, 4186];
      kAir(0, L, [[0, 0], [L * 0.28, 3], [L * 0.52, 1.6], [L, 0]], [['bandpass', 480, 5, [[L * 0.33, 2000], [L * 0.98, 800]]]], pn);     // ひゅうっ（左から右へ）
      kAir(0.03, L * 0.8, [[0, 0], [L * 0.3, 0.22], [L * 0.8, 0]], [['highpass', 4200, 0.6]], pn);                                                    // 空気の音
      kAir(L * 0.44, L * 0.56, [[0, 0], [L * 0.18, 1.6], [L * 0.56, 0]], [['bandpass', 650, 4.5, [[L * 0.22, 1500], [L * 0.56, 700]]]], pn);               // 2つめの小さな風
      for (i = 0; i < n; i++) { t = 0.24 + i * (L - 0.42) / n + Math.random() * 0.04; f = set[i % set.length]; (i % 2 ? b : a).push([t, f, 0.45, 0.09]); c.push([t, f * 2.4, 0.09, 0.02]); }
      kSeq('sine', a, 0.003); kSeq('sine', b, 0.003); kSeq('sine', c, 0.002);                                                                        // 軽い鈴（風鈴のように）
      return [0.05, L * 0.3];
    } },
    // 鉄壁の親衛隊（受ける）: 盾が現れる → ガーンと受ける金属の音 → 「おー！」（動画: 青白い六角形の光の盾が現れ、まん中の少し手前で赤い光を受け止めて、火花と波紋）
    sk_teppeki: { g: 0.721, m: [1, 1.009, 0.876, 1.188], mood: 'bright', crowd: 'oh', crate: 1.0, use: ['oh', 'cheer'], fn: function (L, lv, w) {
      var ti = L * 0.45, r = 0.75 + L * 0.25, d = L - ti - 0.2;
      kSweeps([[L * 0.08, L * 0.3, 600, 3000, 0.8]], 3); tone({ f: 330, to: 660, at: L * 0.08, dur: L * 0.32, vol: 0.13, type: 'triangle', att: L * 0.2 });   // 光の盾が「ブゥン」と現れる
      [[1, 0.2, 0.75], [1.58, 0.19, 0.62], [2.27, 0.15, 0.5], [3.1, 0.11, 0.4]].forEach(function (p) { tone({ f: 331 * p[0], at: ti, dur: Math.min(p[2] * r, L - ti + 0.08), vol: p[1], att: 0.002 }); });   // ガーン（金属の板のような、にごった響き）
      kNz({ f: 2500, at: ti, dur: 0.05, vol: 0.42, q: 0.7, att: 0.001 }); kNz({ f: 6000, at: ti, dur: 0.26, vol: 0.09, type: 'highpass', att: 0.002 });
      tone({ f: 150, to: 50, at: ti, dur: 0.26, vol: 0.5, att: 0.002 });                                                                              // 受け止めた重み
      kPlay('oh', ti + 0.2, d, [[0, 0], [0.07, 0.9 * w], [d * 0.55, 0.72 * w], [d, 0]], { rate: 0.97, rateTo: 1.1 });                                  // 「おー！」
      kPlay('oh', ti + 0.22, d - 0.02, [[0, 0], [0.08, 0.5 * w], [d - 0.02, 0]], { rate: 0.78 });
      kPlay('cheer', ti + 0.23, d - 0.03, kSw(d - 0.03, 0.25 * w, 0.1, 0.25, 0.3), { rate: 1.1 });
      return [ti, ti + 0.24];
    } },
    // 神対応（はね返す）: 光の輪が現れる → キラーンと跳ね返す高い音 → 上へ抜ける（動画: 金と白の光の輪が現れ、まん中あたりで紫の光を鏡のように跳ね返して、上へ撃ち返す）
    sk_kamitaiou: { g: 1.013, m: [1, 1.045, 0.936, 1.314], mood: 'bright', crate: 1.3, use: ['cheer'], fn: function (L, lv, w) {
      var ta = L * 0.1, tr = L * 0.53, tu = tr + 0.12, du = 0.16 + L * 0.14, d = L - tr - 0.1, bd = Math.min(0.75, L - tr + 0.1), up = [], i;
      kSeq('sine', [[ta, 1046.5, 0.3, 0.13], [ta + 0.09, 1568, 0.3, 0.11], [tr, 1568, 0.022, 0.08], [tr + 0.02, 2093, 0.022, 0.08], [tr + 0.04, 2637, 0.03, 0.08]], 0.002);   // 光の輪が現れる「ポワン」→ はね返す「キラ」
      bell(2093, tr + 0.055, 0.12, bd); bell(3136, tr + 0.07, 0.085, bd * 0.8); kNz({ f: 6500, at: tr + 0.05, dur: 0.24, vol: 0.08, type: 'highpass', att: 0.004 });   // ーン
      kSweeps([[L * 0.3, L * 0.22, 3200, 900, 0.6], [tu, du, 1100, 6500, 0.7]], 3);                                                                   // 紫の光が降ってくる「ひゅー」→ 上へ撃ち返す
      tone({ f: 1318.5, to: 4186, at: tu, dur: du, vol: 0.05, att: 0.05 });
      for (i = 0; i < 6; i++) up.push([tu + 0.03 + i * du / 6, [1568, 2093, 2637, 3136, 3520, 4186][i], 0.12, 0.08]);
      kSeq('sine', up, 0.003);                                                                                                                        // 光の粒が上へのぼる
      kPlay('cheer', tr + 0.1, d, kSw(d, 0.44 * w, 0.1, 0.25, 0.3), { rate: 1.3 });                                                                   // 「わぁっ」
      return [tr, tr + 0.1];
    } }
  };
  // 重ねの段・レア度の飾り: 2枚目 = 高い所にきらきら／3枚目 = 金の鐘と歓声／4枚目 = 最後に短いファンファーレ／SSSR = 低い「ドーン」
  function kLayers(L, lv, rar, sk, at) {
    var mood = sk.mood, tf = L - 0.8, tb = at[1], d;
    if (lv >= 2) kGlit(Math.min(0.3, L * 0.3), L - 0.14, [0, 6, 9, 12][lv - 1], mood === 'bright' ? 0.06 : 0.045, mood === 'dark' ? KDARK : KPEN, mood === 'dark' ? 0.1 : 0.24);
    if (lv >= 3) {
      if (mood === 'dark') kChime([[tb, 196, 0.22, Math.min(1.3, L - tb + 0.25)]]);                                               // いやな技は、低く重い鐘「ゴーン」
      else if (mood === 'calm') kChime([[tb, 659.3, 0.11, Math.min(1.1, L - tb + 0.25)]]);                                        // 静かな技は、やさしい鐘を1つ
      else kChime([[tb, 784, 0.15, 0.4], [tb + 0.16, 1046.5, 0.17, Math.min(1.1, L - tb + 0.1)]]);                               // 金の鐘「キン・コーン」
      d = (lv >= 4 ? Math.max(tb + 0.5, tf + 0.3) : L) - tb - 0.06;                                    // 4枚目は、ファンファーレに場所をゆずって早めに引く
      kPlay(sk.crowd || 'cheer', tb + 0.06, d, kSw(d, 0.4, 0.12, 0.3, 0.3), { rate: sk.crate || 1.1 });   // 歓声（ヤジはブーイング・ラストコンサートは拍手）を足す
    }
    if (lv >= 4) {
      mood = sk.fan || mood;
      if (mood === 'dark') { kHorns([[tf, 0.1, [207.7, 261.6, 349.2]], [tf + 0.13, 0.1, [207.7, 261.6, 349.2]], [tf + 0.27, 0.6, [196, 261.6, 311.1]]], 0.155, 1400); kNz({ f: 5200, at: tf + 0.27, dur: 0.45, vol: 0.07, type: 'highpass', att: 0.004 }); }   // 暗いラッパ「ダ・ダ・ダーン」
      else if (mood === 'calm') kHorns([[tf, 0.34, [220, 261.6, 349.2]], [tf + 0.36, 0.52, [196, 261.6, 329.6]]], 0.125, 1000, 0.06);                                                                                      // やわらかいホルン（おごそかに終わる）
      else { kHorns([[tf, 0.1, [392, 523.3, 659.3]], [tf + 0.13, 0.1, [392, 523.3, 659.3]], [tf + 0.27, 0.6, [523.3, 659.3, 784]]], 0.145, 2600); kNz({ f: 6000, at: tf + 0.27, dur: 0.5, vol: 0.09, type: 'highpass', att: 0.003 }); }   // ファンファーレ「タ・タ・ターン」
    }
    if (rar === 'SSSR') kBoom(at[0], sk.boom || 0.45, Math.max(0.5, Math.min(0.9, L - at[0] + 0.15)));
  }

  // ----- SSSR の演出・メダルの音（S.play で鳴らす。arg は medal と sssrFlap だけ使う）-----
  var FX = {
    // ドラムロール（1.6秒・だんだん大きく。最後は「タッ」と止まる）
    sssrRoll: { g: 1.236, use: [], fn: function () {
      var D = 1.6, ps = [], bs = [], t = 0, i = 0, v;
      while (t < D - 0.03) { v = (0.1 + 0.4 * Math.pow(t / D, 1.3)) * (i % 2 ? 0.8 : 1) * (0.9 + Math.random() * 0.2); ps.push([t, v, 0.034]); if (i % 2 === 0) bs.push([t, 192, 0.03, v * 0.3, 165]); t += 0.037 - 0.009 * (t / D) + (Math.random() - 0.5) * 0.004; i++; }
      ps.push([D, 0.5, 0.09]); bs.push([D, 200, 0.08, 0.2, 150]);
      kHits(ps, [['bandpass', 2800, 0.45]], 0.0015); kSeq('triangle', bs, 0.002);                                                    // 小太鼓のロール（1打ちずつ＋胴）
      kAir(0, D + 0.02, [[0, 0.03], [D * 0.5, 0.09], [D - 0.02, 0.22], [D + 0.02, 0]], [['bandpass', 3200, 0.5]]);                   // 響き線の「ザーッ」（打ちと打ちの間をつなぐ）
      tone({ f: 82, to: 98, dur: D, vol: 0.2, type: 'triangle', att: D * 0.9 });                                                     // 下でふくらむ低い音
      kNz({ f: 500, to: 2600, dur: D, vol: 0.05, q: 0.8, att: D * 0.92 });                                                         // 期待の空気
    } },
    // ランキング板が1枚「パタッ」と回る（arg = 何枚目か。回るほど、少しずつ高くなる）
    sssrFlap: { g: 2.637, use: [], fn: function (k) {
      var up = (1 + Math.min(0.3, (k || 0) * 0.015)) * (0.97 + Math.random() * 0.06);
      kNz({ f: 2600 * up, dur: 0.024, vol: 0.5, q: 1.2, att: 0.001 }); kNz({ f: 1700 * up, at: 0.036, dur: 0.045, vol: 0.42, q: 1.5, att: 0.001 });      // パ・タッ（板どうしが当たる）
      tone({ f: 520 * up, to: 300, dur: 0.05, vol: 0.13, type: 'triangle', att: 0.002 }); tone({ f: 400 * up, to: 240, at: 0.036, dur: 0.055, vol: 0.11, type: 'triangle', att: 0.002 });   // 板の胴（スマホでも聞こえる高さ）
    } },
    // 「第1位！」: ジャ・ジャーン＋大歓声＋花火3発（約2.5秒）
    sssrNo1: { g: 0.462, use: ['cheer', 'clap'], fn: function () {
      var fw = [0.62, 1.16, 1.66], ck = [], t, j;
      kHorns([[0, 0.11, [261.6, 329.6, 392, 523.3]], [0.14, 1.75, [329.6, 392, 523.3, 659.3]]], 0.1, 2700);                         // ジャ・ジャーン
      kHorns([[0, 0.11, [65.4, 130.8]], [0.14, 1.6, [65.4, 130.8]]], 0.13, 800);
      kNz({ f: 6500, to: 4200, at: 0.14, dur: 1.3, vol: 0.17, type: 'highpass', q: 0.4 }); kNz({ f: 9000, at: 0.14, dur: 0.12, vol: 0.136, type: 'highpass' }); kBoom(0.14, 0.45, 0.9);   // シンバル・ドーン
      tone({ f: 120, to: 60, dur: 0.13, vol: 0.4, att: 0.003 });
      kPlay('cheer', 0.12, 2.4, kSw(2.4, 0.75, 0.4, 0.6, 0.25), { rate: 1.05 });                                                     // 大歓声
      kPlay('cheer', 0.2, 2.25, kSw(2.25, 0.4, 0.45, 0.6, 0.3), { rate: 1.5, fil: ['highpass', 900, 0.7] });
      kPlay('clap', 0.3, 2.2, kSw(2.2, 0.4, 0.5, 0.6, 0.1));                                                                         // 拍手
      kSeq('sine', fw.map(function (x, i) { return [x, 135 - i * 8, 0.32, 0.5, 44]; }), 0.003);                                      // 花火の「ドン」
      kHits(fw.map(function (x) { return [x, 0.6, 0.2]; }), [['lowpass', 520, 0.7]], 0.003);
      fw.forEach(function (x) { for (j = 0, t = x + 0.1; j < 9; j++, t += 0.02 + Math.random() * 0.035) ck.push([t, 0.25 + Math.random() * 0.45, 0.02]); });
      kHits(ck, [['highpass', 4200, 0.7]], 0.001);                                                                                   // 花火の「パラパラ」
      kChime([[0.14, 784, 0.13, 0.5], [0.42, 1046.5, 0.14, 1.3]]); kGlit(0.5, 2.2, 12, 0.05);                                        // 金の鐘ときらきら
      return 2.5;
    } },
    // メダルをもらった「チャリン」（arg = 枚数の段 1〜3。多いほど華やか）
    medal: { g: 1.245, use: [], fn: function (n) {
      n = Math.max(1, Math.min(3, Math.round(n) || 1));
      if (n === 1) kCoins([[0, 1]], 0.2);
      else if (n === 2) { kCoins([[0, 1], [0.1, 1.06], [0.2, 1.12]], 0.2); kGlit(0.28, 0.6, 4, 0.045); }
      else {
        kCoins([[0, 1], [0.075, 1.06], [0.15, 0.94], [0.225, 1.12], [0.3, 1.0], [0.4, 1.19]], 0.2);                                  // ジャラジャラ・チャリーン
        [1046.5, 1318.5, 1568, 2093].forEach(function (f, i) { bell(f, 0.42 + i * 0.06, 0.1, 0.5); });                                // 鈴のかけ上がり
        kGlit(0.5, 1.0, 7, 0.05); tone({ f: 130.8, at: 0.42, dur: 0.6, vol: 0.14, type: 'triangle', att: 0.01 });
      }
    } },
    // メダル交換でカードを受け取る、短いお祝い（約1.5秒）: チャリ・チャリン → かけ上がり → ジャン！＋拍手と歓声
    exchange: { g: 0.615, use: ['clap', 'cheer'], fn: function () {
      var up = [523.3, 659.3, 784, 1046.5, 1318.5, 1568], a = [], b = [], th = 0.46;
      kCoins([[0, 1], [0.085, 1.1]], 0.16);
      up.forEach(function (f, i) { (i % 2 ? b : a).push([0.16 + i * 0.047, f, 0.3, 0.11]); });
      kSeq('sine', a, 0.003); kSeq('sine', b, 0.003);                                                                                // かけ上がり
      kHorns([[th, 0.95, [392, 523.3, 659.3]]], 0.065, 2500); tone({ f: 130.8, at: th, dur: 0.8, vol: 0.2, type: 'triangle', att: 0.008 });   // ジャン！
      kChime([[th, 1046.5, 0.13, 1.1]]); kNz({ f: 6000, at: th, dur: 0.4, vol: 0.09, type: 'highpass', att: 0.003 });
      kPlay('clap', th + 0.04, 1.0, kSw(1.0, 0.6, 0.15, 0.4, 0.1)); kPlay('cheer', th + 0.04, 1.0, kSw(1.0, 0.4, 0.12, 0.4, 0.3), { rate: 1.2 });   // 拍手と歓声
      kGlit(th + 0.12, 1.35, 8, 0.05);
    } }
  };
  // 1つの音を組み立てる（a = 段または arg・b = レア度）。専用の出口（大きさの調整と、途中で止めるため）を1つはさむ
  function kMake(name, a, b) {
    var sk = SK[name], fx = FX[name], keep = out, bus = ctx.createGain(), bb, bl, lv, L, at;
    if (!sk && !fx) return null;
    bus.connect(keep);
    try {
      if (sk) {
        lv = Math.max(1, Math.min(4, Math.round(a) || 1)); L = KL[lv - 1]; b = String(b || 'SR').toUpperCase();
        bus.gain.value = sk.m[lv - 1];                                                      // 段ごとの全体の大きさ（数えて合わせた）
        bb = ctx.createGain(); bb.gain.value = sk.g; bb.connect(bus); out = bb;             // 元の音の出口（技ごとの大きさ。4枚目のファンファーレの間は、少し下げる）
        at = sk.fn(L, lv, [1, 1, 1.2, 1.25][lv - 1]);
        if (lv >= 4) { bb.gain.setValueAtTime(sk.g, ctx.currentTime + L - 0.86); bb.gain.linearRampToValueAtTime(sk.g * 0.5, ctx.currentTime + L - 0.72); }
        if (lv >= 2 || b === 'SSSR') { bl = ctx.createGain(); bl.gain.value = KLG; bl.connect(bus); out = bl; kLayers(L, lv, b, sk, at); }   // 飾りの出口（どの技でも同じ大きさで聞こえるように）
      } else { out = bus; bus.gain.value = fx.g; L = fx.fn(a) || 2; }
    } finally { out = keep; }
    if (!kOff) { kLive = kLive.filter(function (x) { return x.end > ctx.currentTime; }); kLive.push({ g: bus, end: ctx.currentTime + L + 1 }); }
    return bus;
  }
  function kGo(name, a, b, delay, force) {
    var run = function () { if ((!S.on && !force) || !ready()) return; try { kMake(name, a, b); } catch (e) { /* 音が出せなくても、ゲームは止めない */ } };
    var id;
    if (delay) { id = setTimeout(function () { kTimers = kTimers.filter(function (x) { return x !== id; }); run(); }, delay); kTimers.push(id); } else run();
  }
  S.skillNames = Object.keys(SK);
  S.fxNames = Object.keys(FX);
  S.skillNote = { sk_shineitai: '親衛隊コール', sk_kosan: '古参ファンの底力', sk_penlight: 'ペンライトの海', sk_kamitape: '紙テープの雨', sk_ogosho: '大御所あらわる', sk_last: 'ラストコンサート', sk_gassho: '国民的大合唱', sk_densetsu: '伝説の一夜',
    sk_yaji: 'ヤジ', sk_gouu: 'ゲリラ豪雨', sk_oshihen: '推し変', sk_daiidou: 'ファンの大移動', sk_dokofuku: 'どこ吹く風（よける）', sk_teppeki: '鉄壁の親衛隊（受ける）', sk_kamitaiou: '神対応（はね返す）' };
  S.fxNote = { sssrRoll: 'ドラムロール', sssrFlap: 'ランキング板が回る「パタッ」', sssrNo1: '「第1位！」のジャーン＋大歓声＋花火', medal: 'メダルの「チャリン」', exchange: 'メダル交換のお祝い' };
  // 必殺技の音。lv = 重ねの段 1〜4（省くと1）・rar = 'SR' | 'SSR' | 'SSSR'（省くと 'SR'）・delay = おくらせる ms
  S.skill = function (key, lv, rar, delay) { if (!S.on || !SK[key]) return; kGo(key, lv, rar, delay); };
  // 新しい表の音（S.play から、ここへ回ってくる）。必殺技の名前で呼ばれた時は S.skill と同じ（arg = 段）
  S.fx = function (name, arg, delay) { if (!S.on || (!FX[name] && !SK[name])) return; kGo(name, arg, undefined, delay); };
  S.auditionFx = function (name, a, b) { if (FX[name] || SK[name]) kGo(name, a, b, 0, true); };
  S.fxStop = function () {
    kTimers.forEach(function (id) { clearTimeout(id); }); kTimers = [];
    if (!ctx) return;
    var t = ctx.currentTime;
    kLive.forEach(function (x) { try { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0.0001, t, 0.03); } catch (e) { /* 止められなくても先へ */ } });
    kLive = [];
  };
  S.fxWarm = function (names) {
    var need = {}, list;
    (names || S.skillNames.concat(S.fxNames)).forEach(function (n) { ((SK[n] || FX[n] || {}).use || []).forEach(function (u) { need[u] = 1; }); });
    list = Object.keys(need).filter(function (u) { return !kraw[u]; });
    (function next() { if (!list.length) return; try { kRaw(list.shift()); } catch (e) { return; } setTimeout(next, 30); })();      // 1つずつ、間をあけて計算する（画面を止めない）
  };
  // 確かめ: 新しい音を、鳴らさずに計算だけして、長さ・いちばん大きい所・平均の大きさを返す（S.measure と同じやり方）
  S.measureFx = function (name, a, b) {
    var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext; if (!OAC) return Promise.resolve(null);
    var off = new OAC(1, 44100 * 5, 44100), keepC = ctx, keepO = out;
    ctx = off; out = off.createGain(); out.gain.value = 0.55; out.connect(off.destination); kOff = true;
    try { if (!kMake(name, a, b)) throw new Error('その名前の音は無い: ' + name); } catch (e) { ctx = keepC; out = keepO; kOff = false; return Promise.resolve({ err: e.message }); }
    ctx = keepC; out = keepO; kOff = false;
    return off.startRendering().then(function (buf) {
      var ch = buf.getChannelData(0), peak = 0, sq = 0, last = 0, i;
      for (i = 0; i < ch.length; i++) { var x = Math.abs(ch[i]); if (x > peak) peak = x; sq += x * x; if (x > 0.003) last = i; }
      return { dur: +(last / 44100).toFixed(2), peak: +peak.toFixed(3), rms: +Math.sqrt(sq / Math.max(1, last)).toFixed(3) };
    });
  };
  // 確かめ: 新しい音がぜんぶ組み立てられるか（鳴らさない。15の技 × 4段 × 3つのレア度 ＋ ほかの音）
  S.fxSelfTest = function () {
    var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext, bad = [], n = 0; if (!OAC) return { ok: false, why: '計算用の出口が作れない' };
    var keepC = ctx, keepO = out, one = function (name, a, b) { ctx = new OAC(1, 44100, 44100); out = ctx.createGain(); out.connect(ctx.destination); n++; try { kMake(name, a, b); } catch (e) { bad.push(name + ' ' + a + ' ' + b + ': ' + e.message); } };
    kOff = true;
    try {
      S.skillNames.forEach(function (k) { [1, 2, 3, 4].forEach(function (lv) { ['SR', 'SSR', 'SSSR'].forEach(function (r) { one(k, lv, r); }); }); });
      S.fxNames.forEach(function (k) { (k === 'medal' ? [1, 2, 3] : [undefined]).forEach(function (a) { one(k, a); }); });
    } finally { ctx = keepC; out = keepO; kOff = false; }
    return { ok: !bad.length, count: n, bad: bad };
  };
  root.Snd = S;
})(typeof window !== 'undefined' ? window : globalThis);
