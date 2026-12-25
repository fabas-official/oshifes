/* 英語モード（2026-12-09）。海外の人（itch.io）がゲームをぜんぶ英語で遊べるようにする。
   しくみ:
   - 言葉を決める: ?lang=en / ?lang=ja が最優先 → 次に、遊んだ人が選んだもの（localStorage）→ 最後にブラウザの言葉（ja で始まらなければ英語）。
   - 日本語の時は何もしない（画面は今までと1文字も変わらない）。
   - 英語の時は、画面に出た文字（テキストと title などの属性）を見張って、辞書で英語に置きかえる（MutationObserver）。
     app.js の中の日本語を1つずつ書きかえる代わりに、こうしている。理由: 文字は HTML の切れはしをつないで作られていて、
     2,600行を書きかえると日本語の画面をこわしやすいため。辞書は「日本語そのもの」をキーにする。
   - 置きかえの順番: ①辞書にそのままある → ②数字や名前が入る形（テンプレート）→ ③知っている言葉を部分ごとに置きかえる。
   - 曲名・歌手名・曲の説明（data.js）は、置きかえない（日本語のまま出す）。
   - 画面の外に出る文字（シェアの文・結果の画像・確認のダイアログ）は、app.js から T() を呼ぶ。 */
(function (root) {
  'use strict';
  var KEY = 'oshifes_lang';
  var JP = /[\u3040-\u30ff\u3400-\u9fff\uff01-\uff5e\u3000-\u303f]/;     // 置きかえが要るか（全角の記号もふくむ）
  var JPK = /[\u3040-\u30ff\u3400-\u9fff]/;                                // かな・漢字が残っているか
  var JPW = /[\u3040-\u30fa\u30fc-\u30ff\u3400-\u9fff]/;                    // 同じ。ただし「・」は記号として数えない

  // ---------- 言葉を決める ----------
  function pick() {
    var m = /[?&]lang=(en|ja)\b/.exec(root.location ? root.location.search : '');
    if (m) return m[1];
    try { var s = root.localStorage.getItem(KEY); if (s === 'en' || s === 'ja') return s; } catch (e) { /* 読めない時はブラウザの言葉で */ }
    var nl = (root.navigator && (root.navigator.language || '')) || '';
    return /^ja/i.test(nl) || !nl ? 'ja' : 'en';
  }
  var lang = pick();

  // ---------- 辞書（日本語 → 英語）。前後の空白はキーに入れない ----------
  var EN = {
    // ---- 題・見出し・下のボタン ----
    '推しフェス ― おはこカードバトル': 'Oshi Fes — J-Pop Hit Song Card Battle',
    '推しフェス おはこカードバトル': 'Oshi Fes — Hit Song Card Battle',
    '推しフェス': 'OSHI FES', 'おはこカードバトル': 'CARD BATTLE',
    'パック': 'Packs', '図鑑': 'Collection', 'デッキ': 'Deck', '対戦': 'Battle', '遊び方': 'Help',
    '印の相性（押すと大きい図）': 'Type matchups (tap for the big chart)', '自分のページ': 'My page', '音を出す・消す': 'Sound on/off',
    '🔊 音': '🔊 Sound', '🔇 音': '🔇 Sound', '音の大きさ': 'Volume', '－ 小さく': '− Quieter', '＋ 大きく': '+ Louder',
    '🔇 音を消す': '🔇 Mute', '🔊 音を出す': '🔊 Sound on',
    '数字を押すと、その大きさで鳴ります。選んだ大きさは、次に開いた時もそのままです。': 'Tap a number to set the volume. It is remembered for next time.',
    '6 がふつう': '6 is normal',
    'です（曲の試し聞き＝Apple Music の音と、同じくらいの大きさ）。試し聞きの音そのものは、ここでは変わりません。': ' (about as loud as the Apple Music previews). This does not change the preview volume itself.',
    '▶ はじめる': '▶ Start', '音楽が流れます': 'with music', '音を出さずに はじめる': 'Start without sound',
    '矢印の先の': '→ =', '印に強い': 'beats',      // 上の小さい図の下（2行・せまい）
    '📖 図鑑': '📖 Cards', '🏟 あなたの今の会場': '🏟 Your current venue',
    // ---- パックの絵 ----
    '第1弾': 'VOL.1', '第': 'VOL', '1弾': '1', 'カード 5枚入り': '5 CARDS', '枚入り': 'CARDS',
    '年代': 'ERA', '洋楽': 'Western', '〜90年代': '–90s', '2000年〜': '2000–', 'ぜんぶ': 'All', 'の名曲': 'CLASSICS', '年代〜': 'ERA+', 'ヒット': 'HITS',
    '昭和': 'Showa', 'ミックス': 'Mix', 'ミックス（ぜんぶの年代）': 'Mix (all eras)',
    '昭和の名曲': 'Showa Classics', '〜70年代': '–70s', '洋楽ヒット 〜90年代': 'Western Hits –90s', '洋楽〜90s': 'Western –90s',
    '洋楽ヒット 2000年〜': 'Western Hits 2000–', '洋楽2000〜': 'Western 2000–',
    'キエルちゃんが主役': 'Kieru-chan as star', '数字が主役': 'Number as star', '年代の柄とまるい窓': 'Era pattern + round window', 'ロゴが主役・ななめ分け': 'Logo as star, diagonal',
    // ---- パックを開ける ----
    'SR 以上': 'SR or better', 'SSR 以上': 'SSR or better', 'R 以上': 'R or better',
    '10パックごとのプレゼント': 'Every-10-packs gift', '初めて開けるパックのプレゼント': 'First-time pack gift', 'はじめてのパックのプレゼント': 'First pack gift', 'Fabas のカードをプレゼント': 'A Fabas card for you', '：SSR 以上が1枚と、Fabas のカード（SR）が1枚': ': 1 SSR or better, plus 1 Fabas card (SR)',
    '今日のパックは終わりです': 'No packs left today', '明日また2パック引けます': 'You get 2 more packs tomorrow',
    '限定盤になった': 'became a Limited Edition', 'NEW! はじめての札': 'NEW! First copy', 'もう最大まで重ねています': 'Already stacked to max',
    '特性が強くなった': 'Skill powered up', '💗 推しの歌手': '💗 Oshi artist', '画面を押すと次へ': 'Tap to continue', 'まとめて見る': 'Show all',
    '最大': 'MAX', '最大まで重なった！': 'Stacked to max!', '重なった！ 重ね': 'Stacked! Stack',
    // ---- 毎週の新カード（12/10）----
    '今週の新カード': 'This week’s new cards', '最近の新カード': 'Recent new cards', '新カード': 'New card', 'NEW！': 'NEW!',
    // ---- パックの面の左の欄・スマホの帯（12/10 夕方）----
    'くわしく見る': 'See details',
    // 留守番デッキ（12/10 夜）
    '🏠 留守番': '🏠 Away', '🏠 留守番デッキ': '🏠 Away deck', '🏠 あなたの留守番デッキ': '🏠 Your away deck', '隠す': 'Hide', '🙈 隠し中': '🙈 Hidden', '隠し札': 'Hidden', 'わかった': 'Got it',
    '🏠 ここに組んだデッキが、ほかの人の対戦相手として置かれます（留守番デッキ）': '🏠 The deck you build here is set as an opponent for other players (your away deck)',
    '5枚そろうまでは、いちばん強いデッキを置いています': 'Until it has 5 cards, your strongest deck is used instead',
    '🙈 ほかの人には、推しと2枚が見えて、2枚は「？」に見えます。札の下の「隠す」を押すと、隠す札が入れかわります（推しは隠せません）': '🙈 Others see your Oshi and 2 more cards; 2 cards show as “?”. Tap “Hide” under a card to swap which ones are hidden (the Oshi can’t be hidden)',
    '作戦3は『留守番デッキ』になりました。ここに組んだデッキが、ほかの人の対戦相手として置かれます。': 'Plan 3 is now your “Away deck”. The deck you build there is set as an opponent for other players.',
    'デッキの「3 🏠 留守番」に組んだデッキです。ほかの人にはこう見えます': 'The deck in slot “3 🏠 Away”. This is how others see it',
    '「3 🏠 留守番」が5枚そろうまでは、いちばん強いデッキを置いています。ほかの人にはこう見えます': 'Until slot “3 🏠 Away” has 5 cards, your strongest deck is used. This is how others see it',
    'デッキが5枚そろうと、ここに出ます。': 'It appears here once a deck has 5 cards.', 'デッキの画面で変える ›': 'Change it on the Deck screen ›',
    '5枚のうち2枚は、戦うまで分かりません': '2 of the 5 cards stay hidden until you battle', '隠す札は2枚です': 'You hide exactly 2 cards',
    'ほかの札の「隠す」を押すと、入れかわります': 'Tap “Hide” on another card to swap',
    '🔓 隠れていた2枚も見せます': '🔓 Showing the 2 hidden cards too', '▼ くわしく見る（ステージごとの点数）': '▼ More (points per stage)', '▶ 今週の3枚を見る': '▶ See this week’s 3 cards', '▶ 3枚を見る': '▶ See 3', 'どのパックからも': 'From ANY pack', 'いまは ふつうの確率': 'Normal rate now', 'おわり': 'Ended', 'その週に無いレア度の時は、1つ下の札が出ます。どちらの時も、持っている札はずっと使えます。': 'If the week has no card of that rarity, you get the next lower one. Either way, cards you own are yours forever.', 'ぜんぶ見る': 'See all', '今日まで！': 'Last day!',
    // ---- 季節の限定カード（12/10・data/seasons.json）。季節を足したら、ここにも足す ----
    'クリスマス': 'Christmas', 'お正月': 'New Year', '聖夜': 'Holy Night', '初春': 'New Spring', '「聖夜」': '“Holy Night”', '「初春」': '“New Spring”',
    'クリスマス限定': 'Christmas Limited', 'お正月限定': 'New Year Limited', 'クリスマス版': 'Christmas edition', 'お正月版': 'New Year edition',
    'クリスマス限定カード': 'Christmas Limited Cards', '🎄 クリスマス限定カード': '🎄 Christmas Limited Cards', '🎍 お正月限定カード': '🎍 New Year Limited Cards', 'お正月限定カード': 'New Year Limited Cards', '限定': 'Ltd',
    '🎄 クリスマス限定！': '🎄 Christmas Limited!', '🎍 お正月限定！': '🎍 New Year Limited!', '🎄 限定': '🎄 Limited', '🎍 限定': '🎍 Limited',
    '季節の限定カード': 'Season limited cards', 'この季節は終わりました': 'This season has ended', 'パックを開けに行く': 'Go open packs',
    '元の札より人気が少し高い特別仕様（重さは同じ）': 'A special version with a little more Pop than the original (same weight)',
    '同じステージに2枚出すと、絆': 'Play 2 on the same stage for the bond',
    '期間中だけパックから出ました。持っている札はずっと使えます': 'These came from packs only during the season. Cards you own are yours forever',
    '期間中は、どのパックでも約3パックに1回、3枚目が限定カードに。期間がすぎると出なくなります（持っている札はずっと使えます）': 'During the season, about 1 in 3 packs (any pack) gets a limited card as its 3rd card. After the season they stop dropping (cards you own are yours forever)',
    '季節の間だけ、パックから出る特別な札です（元の札より人気が少し高い）。季節が終わると出なくなりますが、持っている札はずっと使えます。': 'Special cards that drop from packs only during the season (a little more Pop than the original). They stop dropping when the season ends, but cards you own are yours forever.',
    'まだ持っていない札です。この季節は終わったので、もう出ません。': 'You don’t own this card yet. This season is over, so it no longer drops.',
    '毎週木曜に新カード追加': 'New cards every Thursday', '毎週木曜に追加': 'New every Thursday', '追加した日': 'Added', '出るパック': 'Found in', '出るパックを選ぶ': 'Choose that pack',
    '✓ 持っている': '✓ Owned', 'カードを押すと、裏（曲の説明・Apple Music）が見られます': 'Tap a card to see its back (song notes and Apple Music)',
    'ぜんぶ表にする': 'Show all fronts', 'ぜんぶ裏にする': 'Show all backs', 'おまかせでデッキを組んで対戦へ': 'Auto-build a deck and battle',
    'ほかのパックを選ぶ': 'Choose another pack', '最初の画面へ戻る': 'Back to start', '図鑑を見る': 'View collection',
    '🃏 デッキを組む': '🃏 Build deck', '⚔ 対戦へ': '⚔ Battle',
    '🎁 はじめてのパックには SSR 以上が1枚入っています': '🎁 Your first pack has an SSR or better',
    '📅 遊んだ日': '📅 Day', '日目': '', '🎴 パックの種類をえらぶ': '🎴 Choose a pack',
    '（押すと下の袋が変わります。くわしくは「遊び方」）': ' (tap to switch the pack below; see “Help”)',
    '当たりUP': 'Rare UP', '準備中': 'Coming soon',
    '下の数字＝持っている札の数／そのパックの札の数（集めるほど左の数がふえます）': 'Numbers below = cards you own / cards in that pack',
    'このゲームのアドレスのQRコード': 'QR code for this game', '📱 スマホでも遊べます': '📱 Play on your phone too',
    'スマホのカメラで': 'Scan with your', '読み取ってください': 'phone camera', '記録はパソコンとは別々です': 'Progress is saved separately',
    'ミックスは、SR・SSR・SSSR が ほかのパックより出やすい！': 'Mix packs drop SR / SSR / SSSR more often!',
    'ぜんぶの年代から出ます（SSR 以上が出る割合は、ほかのパックの約1.25倍）': 'Cards from every era (SSR+ rate about 1.25× other packs)',
    '今日はあと': 'Left today:', '（1パック5枚）': ' (5 cards each)', 'パックを開ける': 'Open pack',
    '🎁 プレゼントコードを入れる': '🎁 Enter a gift code',
    '🎴 カードの出現率（N・R・SR・SSR・SSSR が、それぞれ何%で出るか）': '🎴 Drop rates (N / R / SR / SSR / SSSR)',
    '押すと開きます': 'tap to open', 'レア度': 'Rarity', '重さ': 'Weight', '人気': 'Pop', '1〜4枚目': 'Cards 1–4', '5枚目': 'Card 5',
    '% でその歌手の札。10パックごとに SSR 以上が1枚。同じ札は3回まで重なって少し強くなります。': '% chance to be that artist. Every 10 packs: 1 SSR+. Duplicate cards stack up to 3 times and get a bit stronger.',
    '完全無料': '100% free', '・非公式のファンメイド': ' · unofficial fan-made', '説明': 'Info',
    'お金は一切かかりません（課金なし・広告なし）': 'Costs nothing at all (no purchases, no ads)',
    '音楽で、みんなをつなぐ。': 'Connecting people through music.', 'ゲームで、みんなをつなぐ。': 'Connecting people through games.',
    '子どもからお年寄りまで、だれでも無料でカードを引いて、いっしょに遊べる。': 'A place where anyone, from kids to grandparents, can pull cards for free and play together.',
    'そんな場所を作りたくて、このゲームを作りました。': 'That is why I made this game.',
    'おじいちゃんの青春の一曲と、孫の「今の推し」が、同じステージに並びます。': 'Grandpa’s teenage favorite and the grandkid’s current fave share the same stage.',
    '「この曲、知ってる？」のひとことから、会話が始まりますように。': 'May “Do you know this song?” start a conversation.',
    '🎵 ここは、音楽を紹介する場所でもあります。': '🎵 This is also a place to discover music.',
    '気になった曲は、ぜひ': 'If a song catches your ear, please', 'Apple Music で聴いて、買って': 'listen to it and buy it on Apple Music',
    '、歌手を応援してください。': ' to support the artist.',
    '🎵 Apple Music（公式）を開く ›': '🎵 Open Apple Music (official) ›',
    '実況・配信・動画は自由にどうぞ': 'Streams, Let’s Plays and videos are welcome',
    '連絡はいりません。収益化もOKです。': 'No need to ask. Monetized videos are fine too.',
    '札の裏の Apple Music の試聴は、配信や動画には入れないでください（曲の権利は歌手・レコード会社のものです）。': 'Please keep the Apple Music previews on the back of the cards out of your streams and videos (the songs belong to the artists and labels).',
    '📺 実況・配信OK': '📺 Streaming OK',
    'ご意見': 'Feedback', '✉ ご意見・バグ報告': '✉ Feedback / bug report',
    'ご意見・バグ報告': 'Feedback / bug report',      // 右上の ✉ の説明（title）。前は部分の置きかえで「Feedback ・バグ報告」と日本語が残っていた
    '「うまく動かない」「こうしたら面白い」など、なんでも送ってください。読むのは作った人だけです（ほかの人には見えません）。': 'Tell us anything: something that doesn’t work, or an idea to make it more fun. Only the creator reads it (no one else can see it).',
    '🐞 バグ・うまく動かない': '🐞 Bug / something doesn’t work', '💡 こうしたら面白い': '💡 Idea to make it more fun', '✉ そのほか・感想': '✉ Other / comments',
    'どの画面で・何をしたら・どうなったか、を書いてもらえると助かります': 'Which screen, what you did, and what happened',
    '⚠ 名前・住所・学校など、自分のことは書かないでください。': '⚠ Please don’t write your name, address, school or other personal details.',
    '🎁 直した・取り入れた報告には、後で': '🎁 If we fix or adopt your report, a thank-you gift will later arrive', 'この端末に': 'on this device',
    'お礼のプレゼントが届きます（記録を消すと届きません）。': ' (it won’t arrive if you clear your data).',
    '送る': 'Send', '書いてから「送る」を押してください': 'Please write something, then press Send', '送っています…': 'Sending…',
    '✅ 届きました。ありがとうございます！': '✅ Received. Thank you!', '直した時・取り入れた時は、この端末にお礼が届きます。': 'If we fix or adopt it, a thank-you gift will arrive on this device.',
    '送れませんでした。電波がもどったら、もう一度押してください': 'Couldn’t send. Please try again when you’re back online.',
    'いまは送れません。時間をおいて、もう一度押してください': 'Can’t send right now. Please try again later.',
    '💌 あなたの報告で、ゲームが良くなりました！': '💌 Your report made the game better!',
    '送ってくれたご意見をもとに、直しました（取り入れました）。本当にありがとうございます。': 'We fixed (or added) something based on your feedback. Thank you so much!',
    '▶ YouTube でゲーム実況を見る ›': '▶ Watch our gameplay on YouTube ›',
    '1曲ずつなら、札を裏返した所の Apple Music のプレーヤーから、その曲のページへ飛べます': 'For a single song, use the Apple Music player on the back of its card',
    'これは': 'This is an', '非公式のファンメイド作品': 'unofficial fan-made work',
    'です。歌手・レコード会社・Apple とは関係ありません。': '. It is not affiliated with any artist, record label or Apple.',
    '曲名・歌手名は、曲を紹介するために載せています。記録はこの端末の中だけに残ります。': 'Song titles and artist names are shown to introduce the songs. Your progress stays on this device.',
    'どの入口から来た人が何人遊んだかを、名前の無い数だけ数えています（宣伝の効き目を知るためです）。': 'We count how many players arrive from each link, as anonymous numbers only (to see which announcements work).',
    'お試しデッキを入れ直す': 'Reload trial decks', 'お試しデッキを入れました': 'Trial decks loaded', 'デッキの面に3つあります。必殺技は対戦でめくった時に出ます': 'Three decks are on the Deck tab. Special moves roll when a card is revealed',
    'お試しデッキを入れ直しました': 'Trial decks reloaded', 'デッキ3つ・ファン 2,500人から': '3 decks, starting from 2,500 fans',
    '試作用：': 'Test:', 'パックを5つ足す': '+5 packs', '全部の札を1枚ずつもらう': 'Get every card', 'ごほうびの回数を戻す': 'Reset rewards',
    'ファン+250': 'Fans +250', '🔊 音を選ぶページ': '🔊 Sound picker', '最初からやり直す': 'Reset all',
    // ---- 推しの歌手 ----
    '持っている札': 'Owned', '変える': 'Change', '決める': 'Choose', '推しの歌手を決める': 'Choose your oshi artist',
    '% で出ます（どのパックを開けても）。いつでも変えられます。名前の横は「持っている札／ぜんぶの札」。': '% chance (in any pack). Change anytime. Next to each name: owned / total.',
    '決めない': 'None', '✕ とじる': '✕ Close', 'とじる': 'Close',
    // ---- 1つのパックの中身・図鑑 ----
    '持っている': 'Owned', 'で出るカード': ' — cards', 'ぜんぶ裏にする（ジャケットと試聴）': 'Show all backs (cover + preview)',
    'ぜんぶで': 'Total', '枚。': ' cards. ',
    'いまは裏です。上の枠は Apple Music のプレーヤーで、ジャケットが出て ▶ で試聴できます。枠の外を押すと説明が開きます。': 'Showing backs. The frame on top is the Apple Music player: cover art and ▶ preview. Tap outside it for details.',
    'カードを押すと、特性や絆の相手が見られます。': 'Tap a card to see its skill and bond partners.',
    'Fabas の札は、どのパックからも低い割合で出ます。': 'Fabas cards drop from any pack at a low rate.',
    '目玉のカード（SSSR・SSR）': 'Featured cards (SSSR / SSR)', 'そのほかのカード': 'Other cards',
    '表を見る': 'Show front', '裏返す（ジャケットと試聴）': 'Flip (cover + preview)',
    '印': 'Type', '十八番（このカードだけの技）': 'Signature (this card’s own move)', '特性': 'Skill',
    '言葉（ステージのお題と合うと人気が上がる）': 'Tags (Pop goes up when they match a stage theme)',
    '絆の相手（同じステージに出すと人気が上がる）': 'Bond partners (Pop goes up on the same stage)',
    '同じ歌手：': 'Same artist: ', '同じ歌手の札はまだありません': 'No other cards by this artist yet',
    '出やすさ': 'Drop rate', '（Fabas の札はその中でも出にくい）': ' (Fabas cards are rarer still)',
    'まだ持っていません': 'Not owned yet', '歌手でさがす': 'Find by artist', '集まっている順です。': 'Sorted by how many you have. ',
    'は5枚以上（推しの5枚がねらえる）、': ' = 5+ cards (Oshi Five possible), ', 'はその歌手の札をぜんぶ集めた印です。': ' = all of that artist’s cards collected.',
    'ぜんぶのパック': 'All packs', '集めた数': 'Collected', 'しぼりこむ': 'Filter', 'しぼりこみをやめる': 'Clear filter',
    'いまは、このパックの札をぜんぶ見せています': 'Showing every card in this pack',
    'いまは裏（曲を紹介する面）です。上の枠は Apple Music のプレーヤーで、ジャケットが出て、▶ で試聴できます。枠の外を押すと大きく開きます。': 'Showing backs (song info). The frame on top is the Apple Music player: cover art and ▶ preview. Tap outside it to open the card.',
    'いまは表（ゲームで使う面）です。カードを押すと大きく開きます。「ぜんぶ裏にする」でジャケットと試聴が並びます。': 'Showing fronts (game side). Tap a card to open it. “Show all backs” lines up covers and previews.',
    'いま引いた': 'Just pulled', 'まだ持っていない札です。パックから出ます。': 'You don’t own this card yet. It drops from packs.',
    '裏返す': 'Flip',
    '表＝ゲームで使う面／裏＝曲を紹介する面（本物のジャケットと試聴は Apple Music のプレーヤーが出します）': 'Front = game side / Back = song info (real cover art and previews come from the Apple Music player)',
    '🔗 この札の絆を見る': '🔗 This card’s bonds', '❓ カードの見方': '❓ Reading a card',
    '2枚で': '2 cards:', '・3枚で': ' · 3 cards:', '枚／合計': ' owned / total',
    'グループの仲間のソロ曲も、同じ歌手に数えます。': 'Solo songs by group members count as the same artist.',
    'グループの仲間のソロ曲も、同じ歌手に数えます': 'Solo songs by group members count as the same artist',
    '曲を紹介する言葉です。': 'A tag that describes the song. ', '絆（人気+）にはなりません': 'It does not form a bond (no Pop bonus)',
    'が、同じ言葉の付いた札を集めて楽しめます。': ', but it is fun to collect cards that share it.',
    'この言葉は': 'This tag ', '絆にはなりません': 'does not form a bond', '。ステージの': '. It works with a stage ', 'お題': 'Theme',
    '「人気+2」の意味': 'What “Pop +2” means',
    '：同じステージに一緒に出すと、そのステージの自分の点数に2点が足されます。● は持っている札。札の名前を押すと、その札が開きます。': ': play them together on the same stage and your score there gets +2. ● = owned. Tap a name to open that card.',
    '← カードに戻る': '← Back to card', '絆の一覧（ぜんぶ）': 'All bonds',
    // ---- カードの見方 ----
    'デッキは5枚で、重さの合計が': 'A deck is 5 cards with total weight up to', 'まで。強い札ほど重い。': '. Stronger cards weigh more.',
    '人気（いちばん大事な数字）': 'Pop (the key number)',
    '札の強さ。ステージに出した札の人気の合計が、そのステージの点数になります。': 'Card strength. The total Pop of your cards on a stage is your score there.',
    'ハート・しずく・メガホン・炎の4つ。同じターンに同じステージでぶつかると、強い印の側が人気+': 'Heart, Tear, Megaphone, Flame. When two cards clash on the same stage in the same turn, the stronger type gets Pop +',
    '+1 の印': '+1 badge', '重ね・推し・昭和で、人気が上がっている分。': 'Extra Pop from Stack, Oshi or Showa.',
    '絵（曲名と歌手名）': 'Art (title + artist)', 'カセット・CD・レコードなど、その時代の入れ物の絵。': 'A cassette, CD, record, etc. from the song’s era.',
    '言葉の札': 'Tags', '年や称号。同じ言葉の札を一緒に出すと「絆」。札を大きく開いて、ここを押すと、その絆の札が見られます。': 'Year and honors. Cards sharing a tag form a “bond” when played together. Open a card and tap here to see its bond cards.',
    'その札だけの力（例：1ターン目に出すと人気+3）。': 'The card’s own power (e.g. Played on turn 1: Pop +3).',
    'N・R・SR・SSR・SSSR の5つ。右ほどめずらしく、強い。': 'N, R, SR, SSR, SSSR. Rarer = stronger.',
    '重ね': 'Stack', '同じ札がまた出ると重なって、少し強くなる（3回まで）。': 'A duplicate stacks and gets a bit stronger (up to 3 times).',
    'カードの見方': 'Reading a card', 'カセットの札': 'Cassette card', 'CD の札': 'CD card',
    'レコード・携帯の札も、見方は同じです。札を押すと裏返って、その曲を少し聴けます。': 'Record and phone cards read the same way. Tap a card to flip it and hear a bit of the song.',
    // ---- おまかせのデッキ ----
    '推し・固定の札は入れたまま、ちがう札で組んだ形': 'Keeps Oshi/locked cards, different picks',
    '推し・固定の': 'Strongest build with your', '枚を入れた、いちばん強い組み合わせ': 'Oshi/locked cards',
    'いちばん強い組み合わせ（絆': 'Strongest build (bond', 'いちばん強い組み合わせ': 'Strongest build',
    '絆': 'Bond', 'でそろえた形': 'build', '称号': 'Honor', 'でそろえた形（世代をまたぐ）': 'build (across eras)', 'ちがう札で組んだ形': 'Different picks',
    'おすすめ': 'Pick', '（総合力': ' (Power',
    '矢印の先の印に強い（同じターン・同じステージでぶつかると人気+': 'Strong against the arrow’s target (clash on the same stage and turn: Pop +',
    '図で見る': 'Chart', '札の左上の数字。5枚で': 'Number at top-left. 5 cards up to', 'まで': '',
    '🔗 絆の一覧（ぜんぶ見る）': '🔗 All bonds', '絆ができます': 'Bond ready', 'あと1枚で絆': '1 more for a bond', 'まだ持っていない': 'Not owned',
    '絆の一覧': 'Bonds', '＝同じ歌手・同じ年・同じ称号の札を、': ' = cards with the same artist, year or honor ',
    '同じステージに2枚より多く出す': 'played 2 or more together on one stage', 'とできます。': '.',
    '：そのステージの': ': ', '自分の点数に、2点が足される': 'your score on that stage gets +2',
    'ということです。3枚そろうと、もっと足されます。ステージは点数の多い方が取るので、絆があると勝ちやすくなります。': '. With 3 cards you get even more. The higher score takes the stage, so bonds help you win.',
    '下の行を押すと、その絆になる札の名前が開きます（● は持っている札）。': 'Tap a row to see the cards in that bond (● = owned).',
    'そのほかの絆と、点の表を見る（5枚ぜんぶ同じ歌手 など）': 'Other bonds and the points table (all 5 same artist, etc.)',
    'そろえ方（同じステージに出す）': 'How (same stage)', '同じ歌手の札 2枚': '2 cards, same artist', '同じ歌手の札 3枚（ワンマンライブ）': '3 cards, same artist (One-Man Live)',
    'デッキの5枚ぜんぶ同じ歌手（推しの5枚）': 'All 5 deck cards by one artist (Oshi Five)', '出したステージぜんぶに +': 'Every stage you play on +',
    '同じ年の札 2枚': '2 cards, same year', '同じ年の札 3枚（同期）': '3 cards, same year (Same Class)',
    '同じ称号の札 2枚（レコード大賞・ミリオンセラーなど）': '2 cards, same honor (Record Award, Million Seller…)', '同じ称号の札 3枚': '3 cards, same honor',
    'デッキの5枚ぜんぶ同じ年（ベストヒット）': 'All 5 deck cards from one year (Best Hits)', 'Fabas の札がデッキに3枚（嘘から出たまこと）': '3 Fabas cards in the deck (Lies Come True)',
    'Fabas を出したステージに +': 'Each stage with a Fabas card +', '強いカード（SR より上）を出すと、ときどき必殺技が出て、人気の合計が変わります。押すボタンはありません。': 'Strong cards (SR and above) sometimes fire a special move that changes the popularity totals. There is no button to press.', '・人と対戦する時も、両方の画面で同じ結果になります（相手が古い版のままの時は、その試合だけ必殺技なしになります）。': '• Online matches show the same result on both screens (if your opponent is still on an older version, that match is played without special moves).',  'Fabas の札は「同じ歌手」の絆には数えません。Fabas だけの絆「嘘から出たまこと」が付きます。': 'Fabas cards do not count toward Same Artist bonds. They have their own bond, “Lies Come True”.',
    'お題が「きずなの広場」のステージでは、絆の点が': 'On a stage with the “Bond Plaza” theme, bond points are ×', '倍になります。': '.',
    '種）': ' kinds)', '組）': ')',
    '推し': 'Oshi', '固定': 'Lock', 'デッキの5枚の裏': 'Backs of your 5 deck cards',
    '🎉 会場が上がって、デッキの重さの上限が': '🎉 Venue up! Your deck weight limit is now', 'になりました！': '!',
    'いまのデッキは、上限いっぱいです。': 'Your deck is at the limit.', 'おまかせで組み直す': 'Auto rebuild', '自分で直す': 'Edit myself',
    'デッキ　': 'Deck ', 'カードの裏も見る': 'See card backs', 'デッキは3つ覚えておけます。相手に合わせて持ちかえられます。': 'You can save 3 decks and switch them per opponent.',
    '＋': '+', '押して選ぶ': 'Tap to pick', 'おまかせで組む': 'Auto build', '（次のおすすめ）': ' (next pick)', '⚔ このデッキで対戦へ': '⚔ Battle with this deck',
    'このデッキ': 'This deck', '総合力': 'Power',
    'まだ札が入っていません。上の「おまかせで組む」か、「＋」を押してください。': 'No cards yet. Tap “Auto build” above or “+”.',
    '絆はまだありません（同じ歌手・同じ年の札を2枚入れるとできます）。': 'No bonds yet (add 2 cards with the same artist or year).',
    '重さが上限をこえています。重い札を1枚、軽い札に替えてください。': 'Over the weight limit. Swap a heavy card for a lighter one.',
    'おまかせは、押すたびにちがうおすすめが出ます（1回目がいちばん強い）。上の札を押すと「推し」「固定」「外す」を選べます。': 'Auto gives a different pick each tap (the first is strongest). Tap a card above to set Oshi, Lock or Remove. ',
    '枚は、おまかせで入れ替わりません。': ' card(s) stay when you use Auto.',
    '残したい札は「推し」か「固定」にすると入れ替わりません（合わせて4枚まで）。': 'Mark cards as “Oshi” or “Lock” to keep them (up to 4 total).',
    '一覧': 'List', '右の「一覧」を ON にすると、持っている札がぜんぶ出ます（自分で選んで組みたい時に）。': 'Turn “List” ON to see all your cards (to build by hand).',
    '札を押すとデッキに入れる／外す。デッキが5枚いっぱいの時は、押すとその札が大きく開きます。': 'Tap a card to add/remove it. When the deck is full, tapping opens the card.',
    '大': 'L', 'まだ札がありません。先にパックを開けてください。': 'No cards yet. Open a pack first.',
    '推しをやめる': 'Remove Oshi', 'この札を「推し」にする': 'Make this my Oshi',
    '推し＝デッキの主役に決める1枚（1枚だけ）。①デッキが上限': 'Oshi = your deck’s star (just 1 card). ① For every point your deck is under the limit',
    'より軽い分だけ、その1枚の人気が上がります（': ', that card gains Pop (', 'いまなら +': 'now +', 'いまは重さがちょうど上限なので +0': 'now +0, deck is at the limit',
    '）。②「おまかせで組む」を押しても外れません。': '). ② It stays when you use “Auto build”.',
    '固定をやめる': 'Unlock', 'この札を固定する': 'Lock this card',
    '固定＝「おまかせで組む」を押しても、この札は入れ替わりません（人気は変わりません）。推しと合わせて4枚まで（いま': 'Lock = this card stays when you use “Auto build” (Pop unchanged). Up to 4 with Oshi (now',
    '枚）。': ').',
    '大きく見る': 'Enlarge', 'この札を外す': 'Remove this card', 'ぜんぶ外す': 'Remove all', 'デッキに入れる札を選ぶ': 'Choose a card to add',
    '入れられる札がありません。先にパックを開けてください。': 'No cards to add. Open a pack first.',
    'いまの重さで入れられる札がありません。先に重い札を外してください。': 'Nothing fits the current weight. Remove a heavy card first.',
    '重さが上限をこえます': 'Over the weight limit', 'もっと軽い札を選ぶか、先に重い札を外してください': 'Pick a lighter card or remove a heavy one',
    '残せるのは4枚までです': 'You can keep up to 4', '推しと固定を合わせて4枚まで。先にどれか1枚をやめてください': 'Oshi + Lock up to 4. Unmark one first.',
    // ---- コンピューターの相手 ----
    '紅白のトリ 大御所サブロー': 'Kohaku Headliner Saburo', '伝説のプロデューサー': 'Legendary Producer', 'ミリオンの女王 レイコ': 'Million Queen Reiko',
    'フェスの常連 ミドリ': 'Fest Regular Midori', 'レコード会社の女社長 キョウコ': 'Label President Kyoko', '歌謡祭の総監督 イワオ': 'Song Festival Director Iwao', '永遠のアイドル ヒカル': 'Forever Idol Hikaru', '指揮者 マエストロ銀次': 'Maestro Ginji', '世界ツアーの歌姫 ステラ': 'World Tour Diva Stella', '生放送の鬼ディレクター ツヨシ': 'Live TV Director Tsuyoshi', '駅前ピアノのシオリ': 'Station Pianist Shiori', '商店街の歌姫 ヨシエ': 'Shopping Street Diva Yoshie', '深夜タクシーのゲンジ': 'Midnight Cabbie Genji', '純喫茶のマスター': 'Old Café Master', 'ちんどん屋の三人衆': 'Street Band Trio', '文化祭実行委員 ナナ': 'School Fest Organizer Nana', 'スナックのママ ユキエ': 'Snack Bar Mama Yukie', '校内放送のヒロ': 'School Radio Hiro', '吹奏楽部のユイ': 'Brass Band Yui', '映画館のもぎり カズ': 'Cinema Usher Kazu', '夏祭りの屋台のおやじ': 'Summer Fest Stall Owner', '留学生のエミリー': 'Exchange Student Emily', '録画マニアのタクミ': 'Tape Collector Takumi', '縁側のトメばあちゃん': 'Grandma Tome on the Porch', '新人マネージャー ミク': 'Rookie Manager Miku', 'ドライブ好きのシンジ': 'Road Trip Shinji', '歌声喫茶の常連さん': 'Sing-Along Café Regular', 'ゲームセンターのレン': 'Arcade Kid Ren', '親衛隊長 ダイスケ': 'Fan Squad Leader Daisuke', '演歌ひとすじ ハマさん': 'Enka Devotee Hama', 'おつかい帰りのマメ太': 'Little Errand Boy Mameta', '売れる曲は、聴けばわかります': 'I know a hit the moment I hear it.', 'クライマックスは、最後にとっておくものだ': 'You save the climax for last.', '登場した瞬間が、いちばんの見せ場さ': 'The entrance is the best part of the show.', 'そろえて鳴らす。それがハーモニーだ': 'Play together. That is harmony.', 'ねらった会場は、必ず満員にするわ': 'The venues I pick always sell out.', 'きみの動きは、モニターで全部見えている': 'I can see your every move on the monitor.', 'ゆっくり聴いていってくださいね': 'Take your time and listen.', '1曲目から、商店街じゅうに響かせるわよ': 'From the first song, the whole street will hear me.', '夜の道なら、まかせてください': 'Leave the night roads to me.', 'この一曲には、この一杯。ごゆっくり': 'One song, one cup. Take it slow.', 'チンチンドンドン！ にぎやかにいくよ': 'Ding-dong, boom-boom! Let\'s make some noise.', 'クラスみんなで、同じステージに！': 'The whole class, on the same stage!', '十八番は、夜がふけてからよ': 'My best song comes out late at night.', 'リクエスト、追いかけて流します！': 'I\'ll chase your request and play it!', '一音目から、思いっきり吹くよ！': 'Full blast from the very first note!', '見どころは2つ。そこだけは外さない': 'Two highlights. I never miss those.', 'らっしゃい！ どんどん持ってきな': 'Step right up! Keep them coming.', '同じ年のヒット、並べるのが好きなの': 'I love lining up hits from the same year.', 'ここ一番のステージだけ、全力で': 'All in, but only on the stage that matters.', 'お茶を飲んでから、ゆっくり出すよ': 'Tea first. Then I\'ll play, nice and slow.', '先輩の動き、しっかり見てます！': 'I\'m watching your every move, senpai!', 'アクセル全開、1曲目からいくぜ': 'Pedal down from track one.', 'みんなで同じ歌を。それがいちばん': 'Everyone singing the same song. Nothing beats it.', 'とりあえず連打！ 考えるのは後': 'Mash the buttons first. Think later.', '声を合わせろ！ ここが勝負のステージだ': 'Voices together! This is the stage that counts.', 'こぶしは、じっくり回すもんだ': 'A good vibrato takes its time.', 'えっと…これ、出していい？': 'Um… can I play this one?', '夜ふかしDJ ケン': 'Night Owl DJ Ken', '歌番組の司会 タモツ': 'Music Show Host Tamotsu',
    'カセット屋の店長': 'Cassette Shop Owner', 'ラジオっ子 アキ': 'Radio Kid Aki', '放課後バンド部': 'After-School Band Club',
    'はじめてのお客さん': 'First-Time Fan', 'カラオケ係 ユウ': 'Karaoke Captain Yu', '鼻歌のおじさん': 'Humming Uncle',
    // 12/17 キャラを22人に（rivals.js）・戦い方・ひとこと
    '武道館の主 ゴロー': 'Budokan Boss Goro', '全米チャートのジョー': 'US Chart Joe', 'ヒットの魔術師 マドカ': 'Hit Magician Madoka',
    '応援うちわのサキ': 'Fan-Sign Saki', 'レコード屋の娘 ノリコ': 'Record Shop Noriko', 'ヘッドホン少年 リク': 'Headphone Kid Riku',
    '盆踊り名人 ゲンさん': 'Bon Dance Master Gen', '路上ライブのソラ': 'Street Singer Sora', 'ダンス部キャプテン マイ': 'Dance Club Captain Mai',
    '合唱団のハルおばあちゃん': 'Choir Grandma Haru',
    '真打ちは、夜の部に出るもんだ': 'The headliner always takes the night show.', 'きみの手は、もう読めているよ': 'I can already read your hand.',
    'ヒットは最初の一音で決まるの': 'A hit is decided by its very first note.', 'ねらうのは2つ。それで十分だ': 'Two stages. That is all I need.',
    '仲間をそろえて、一気に盛り上げるぜ': 'Line up the crew and blow the roof off!', 'あなたの出した所、ぜんぶ追いかけるわ': 'Wherever you play, I will follow.',
    '昼の部から一気にいくよ！': 'All out from the day show!', '本番は夜から。昼はウォーミングアップさ': 'The real show is at night. Day is just a warm-up.',
    'さあ、今週のランキングです！': "And now, this week's countdown!", '同じ年の名曲は、並べてこそ光るんだ': 'Hits from the same year shine brighter together.',
    'あなたが出した所、聴きに行くね': "I'll tune in wherever you play.", '考えるより、まず鳴らせ！': "Don't think. Just play!",
    'どれを出せばいいのかな…えいっ！': 'Which one do I play...? Here goes!', '1曲目からノリノリでいこう！': "Let's rock from the very first song!",
    'ふんふふ〜ん♪ 夜になったら本気出す': 'Hmm-hmm~♪ I get serious after dark.', '推しのステージだけは、絶対に取る！': "I will never lose my oshi's stage!",
    '同じ歌手の曲は、同じ部にそろえるの': 'Same artist, same stage. That is my rule.', 'その手、まねさせてもらうよ': 'Mind if I copy that move?',
    '踊ったもん勝ち！ どんどん出すぞ': 'Whoever dances wins! Here they come!', '勝負は2つで十分。1つはあげるよ': 'Two wins are enough. You can have one.',
    '最初から全力ダンス！': 'Full-power dance from the start!', 'ゆっくり、よく聴いてから置きますよ': 'I listen carefully before I play.',
    '🧠 堅実': '🧠 Careful', '⚡ 速攻': '⚡ Rush', '🌙 夜にためる': '🌙 Night saver', '💥 バンバン': '💥 Reckless', '🎯 一点集中': '🎯 Focused', '🤝 絆そろえ': '🤝 Combo', '👣 追いかけ': '👣 Shadow',
    '戦い方': 'Play style', '作戦のヒント': 'Tip',
    '👑 貫禄': '👑 Star power', '貫禄': 'Star power', 'この相手の札は、1枚ごとに人気': 'Each of their cards gets popularity',
    '（あなたの総合力が高いので、強さを足しています。総合力の数字に入っています）': '(added because your power is so high; already included in their power)',
    'よく考えて置く。ふつうに強い打ち方': 'Thinks every move through. Solid all round.',
    '強い札を早く出して、昼・夕方の部から取りに来る': 'Plays big cards early to grab the day and evening shows.',
    '昼は弱い札でしのいで、強い札を夜の部までとっておく': 'Holds the big cards back for the night show.',
    'あまり考えずに、大きい札からどんどん置く': "Doesn't think much. Slaps down the biggest cards anywhere.",
    'ステージを1つ捨てて、残りの2つに全力': 'Gives up one stage and goes all-in on the other two.',
    '同じ歌手・同じ年の札を同じステージにそろえて、絆で強くなる': 'Groups same-artist / same-year cards on one stage for bonds.',
    'あなたが前のターンに置いたステージへ、強い札をぶつけてくる': 'Hits the stage you played on last turn with a strong card.',
    '印の相性で差をつけよう': 'Win it with type matchups.', '昼の部はゆずって、夕方と夜を取ろう': 'Let them have the day show; take evening and night.',
    '昼と夕方を先に取ってしまおう': 'Grab the day and evening shows first.', '大きい札にぶつけず、空いたステージをねらおう': 'Dodge their big cards and aim for the open stages.',
    '捨てたステージを見つけたら、そこを軽い札で取ろう': 'Spot the stage they gave up and take it with a light card.',
    '仲間がそろう前に、そのステージで勝負しよう': 'Fight on that stage before their combo comes together.',
    '追ってくるので、おとりの札で空振りさせよう': 'They follow you. Use a decoy card to make them whiff.',
    '同じ数字・腕前が上': 'Same power, better player',
    'おはこ': 'Main', '作戦2': 'Plan 2', '作戦3': 'Plan 3', 'から': 'empty', 'あなた': 'You',
    // ---- 王冠・自分のページ ----
    '銅の王冠': 'Bronze Crown', '銀の王冠': 'Silver Crown', 'オパールの王冠': 'Opal Crown', 'プラチナの王冠': 'Platinum Crown',
    '黄金の王冠': 'Gold Crown', '星の王冠': 'Star Crown', '殿堂の王冠': 'Hall of Fame Crown', '王冠はまだありません': 'No crown yet',
    '集めた札': 'Collected', '🏟 いまのホーム会場': '🏟 Current home venue', '会場ランク': 'Venue rank', 'ファン': 'Fans', '人': '', '勝': 'W',
    'いちばん上の王冠です。': 'This is the top crown. ',
    '王冠は、集めた札の種類の数で上がります（見た目だけで、対戦の強さは変わりません）。': 'Crowns go up with how many different cards you collect (just for looks; no effect in battle).',
    '名前（12文字まで）': 'Name (up to 12 chars)', '名前を決める': 'Set name',
    'ひとこと紹介（40文字まで）　例: 80年代アイドルが大好き！ 推しは…': 'Short bio (up to 40 chars), e.g. I love 80s idols! My oshi is…',
    '紹介文を決める': 'Set bio', 'ランキングで、あなたのページを開いた人に見えます。リンク・メールアドレス・電話番号は入れられません。': 'Shown to people who open your page from the ranking. No links, emails or phone numbers.',
    '空き': 'Empty', '＋ 押して選ぶ': '+ Tap to pick', '曲）': ' songs)', '自分で選んだ曲': 'Hand-picked',
    '／12。札を押すと大きく見られて、ここから外せます': '/12. Tap a card to enlarge or remove it', '。点線の「空き」を押すと曲を入れられます': '. Tap a dotted “Empty” slot to add a song',
    'いまは自動（レア度の高い札から12曲）。札を押すと大きく見られて、ここから外せます': 'Auto right now (your 12 rarest cards). Tap a card to enlarge or remove it',
    '札を持つと、ここに並びます。': 'Your cards will show up here.', '🎵 12曲を自分で選ぶ': '🎵 Pick 12 songs myself',
    '🏆 みんなのランキングを見る': '🏆 See the ranking', '📱💻 ほかの端末と記録をそろえる': '📱💻 Sync with another device',
    'そろえています ✓': 'Synced ✓', 'パソコンとスマホで同じ記録で遊べます': 'Play with the same progress on PC and phone',
    '🏅 名プロデューサー': '🏅 Star Producer', 'マスター': 'Master', 'ほか': 'more',
    'まだありません。1人の歌手の札をぜんぶ集めると「◯◯ マスター」が付きます。': 'None yet. Collect every card of one artist to earn “◯◯ Master”.',
    '5枚以上そろった歌手': 'Artists with 5+ cards', '種類': 'kinds', '🏠 留守番デッキの成績': '🏠 Away deck record',
    '（あなたのデッキと、ほかの人が戦った結果）': ' (others battling your deck)',
    // ---- 結果の画像・シェア ----
    '勝利！': 'Victory!', '負け…': 'Defeat…', '引き分け': 'Draw', '－': '–', '相手': 'Opponent', '｜': '|',
    '無料で遊べる → fabas-official.github.io/oshifes': 'Play free → fabas-official.github.io/oshifes',
    '結果の画像': 'Result image', '📸 結果の画像': '📸 Result image', '📤 画像を送る・SNS に出す': '📤 Share image', '💾 画像を保存': '💾 Save image',
    'X に書く': 'Post on X', 'X に画像を付ける時は、先に「画像を保存」してから、X の画面で画像を選んでください。': 'To add the image on X, tap “Save image” first, then pick it on X.',
    'この端末では、画像を直接送れません': 'This device can’t share images directly', '「画像を保存」してから、SNS で選んでください': 'Save the image, then pick it in your SNS app',
    '推しフェス スタート特典': 'Oshi Fes starter bonus', '第2弾の記念': 'Update No. 2 celebration', 'お年玉': 'New Year’s gift', 'もプレゼント！': ' are yours too!',
    '🎉 あなたの紹介で、': '🎉 Thanks to you,', '人が始めました！': ' people started playing!',
    'ごほうびに、パックの券を': 'Reward: pack tickets ×', '称号「🏅 名プロデューサー」も付きました！': 'You also earned the “🏅 Star Producer” title!',
    'これまでに紹介した人': 'Referred so far:', '人（ごほうびは10人まで）': ' (rewards up to 10)',
    'あなたの紹介コード': 'Your referral code', 'コピー': 'Copy',
    '友だちがこのコードを入れて始めると、友だちにはスタート特典、あなたにも1人ごとにパックの券1枚（3人目で SSR・5人目で SSSR・10人目で称号「名プロデューサー」）': 'When a friend starts with this code, they get a starter bonus and you get 1 pack ticket per friend (3rd: SSR, 5th: SSSR, 10th: “Star Producer” title)',
    '🎁 プレゼントコード': '🎁 Gift code',
    'SNS などで配っているコードを入れると、パックの券・カード・メダルがもらえます（1つのコードは1回まで）。': 'Enter codes shared on social media to get pack tickets, cards and medals (each code works once).',
    'コードを入れる': 'Enter code', '受け取る': 'Redeem', 'コードを入れてください': 'Please enter a code',
    '紹介コードは、1人1回までです': 'One referral code per player', '紹介コードは、始めて3日以内の人だけ使えます': 'Referral codes work only within 3 days of starting',
    'しらべています…': 'Checking…', 'その紹介コードは見つかりませんでした': 'That referral code was not found', '自分の紹介コードは使えません': 'You can’t use your own code',
    '🎉 紹介スタート特典！': '🎉 Referral starter bonus!', 'パックの券を': 'Pack tickets ×', '🏅 メダルを': '🏅 Medals ×',
    'プレゼントコード': 'Gift codes', '：SNS などで配っているコードを、パックの面の「🎁 プレゼントコードを入れる」に入れると、パックの券・カード・メダルがもらえます（1つのコードは1回まで）': ': enter a code shared on social media under “🎁 Enter a gift code” on the Packs screen to get pack tickets, cards and medals (each code works once)', '枚 もらいました！': ' received!',
    'いまはつながりません。電波がもどったら、もう一度押してください': 'Can’t connect right now. Try again when you’re back online',
    'そのコードは見つかりませんでした。もう一度たしかめてください': 'Code not found. Please check it again', 'このコードは期限が切れています（': 'This code has expired (', 'まで）': ')',
    'このコードは、もう使いました': 'You already used this code', 'このコードは、まだ使えません（': 'This code is not active yet (from ', 'から）': ')', '🎁 パックの券 +': '🎁 Pack ticket +', 'パック開けられます': ' packs to open today',
    // ---- 記録をそろえる ----
    'いま準備中です。もうしばらくお待ちください。': 'Coming soon. Please wait a little.', '✓ この端末は、記録をそろえています': '✓ This device is synced',
    'もう1台でも、下の合言葉を入れてください。あとは自動で同じ記録になります。': 'Enter the passphrase below on your other device too. After that it syncs automatically.',
    '札・デッキ・ファンの数・勝ち数がそろいます。2台で同時に遊んでも、手に入れた札は消えません（多い方に合わせます）。音の大きさは端末ごとです。': 'Cards, decks, fans and wins are synced. Even if you play on both at once, no cards are lost (the larger count wins). Volume is per device.',
    'いまは置き場に届いていません（': 'Not reaching the server right now (', '）。電波がもどれば、自動でそろいます。': '). It will sync once you are back online.',
    'いますぐそろえる': 'Sync now', 'この端末ではやめる': 'Stop on this device',
    '合言葉を、2つの端末で1回ずつ入れるだけです。ログインもお金もいりません。': 'Just enter a passphrase once on each device. No login, no cost.',
    '① はじめの1台（こちらで作る）': '① First device (create here)', 'この合言葉を、メモか写真で残してください。': 'Write this passphrase down or take a photo.',
    'この合言葉で そろえはじめる': 'Start syncing with this passphrase', '② もう1台（もう作ってある時）': '② Second device (already created)',
    'はじめの1台に出ている合言葉を入れてください。': 'Enter the passphrase shown on the first device.', '例: ねこ さくら ぎたー 1234': 'e.g. cat star guitar 1234',
    'この合言葉で そろえる': 'Sync with this passphrase',
    'この端末の記録と、もう1台の記録は「足し合わせ」ます（札は多い方）。どちらの札も消えません。': 'Progress on both devices is merged (the larger card count wins). No cards are lost.',
    'そろえています…': 'Syncing…', '合言葉は覚えました。いまは置き場に届かないので、電波がもどったら自動でそろえます。': 'Passphrase saved. Can’t reach the server now; it will sync once you are online.',
    '✓ そろえました。': '✓ Synced.', '📱💻 もう1台の記録とそろえました': '📱💻 Synced with your other device', '札が': 'Cards', '種類ふえました': ' new kinds',
    'ファンの数をそろえました': 'Fan count synced',
    'いまは置き場に届きません。電波がもどったら自動でそろえます。': 'Can’t reach the server. It will sync once you are online.',
    'この端末では、そろえるのをやめました（記録はこの端末に残っています）。': 'Sync stopped on this device (your progress stays here).',
    // ---- 相手を選ぶ ----
    '自分よりだいぶ下': 'Much weaker', '自分よりかなり上': 'Much stronger', '強敵（かなり強い）': 'Boss (very strong)', '自分より少し上': 'A bit stronger',
    '同じ強さ': 'Even match', '自分より少し下': 'A bit weaker', '自分より上': 'Stronger', '自分より下': 'Weaker',
    '対人': 'Live', '留守番': 'Away', 'コンピューター': 'CPU', '相手のデッキ': 'Opponent’s deck', '（あなた': ' (you',
    '5枚のうち、この3枚が見えています（あとの2枚は、戦うまで分かりません）。札を押すと大きく見られます。': '3 of the 5 cards are visible (the other 2 stay hidden until battle). Tap a card to enlarge it.',
    '見えている3枚の印：': 'Types of the 3 visible cards: ', '相手のデッキの絆：': 'Opponent’s bonds: ', '相手のデッキの絆': 'Opponent’s bonds', 'なし': 'none', 'この相手に対戦を申し込む': 'Challenge this opponent',
    '？': '?', '相手のデッキ（5枚のうち3枚が見えます）': 'Opponent’s deck (3 of 5 visible)', '絆：': 'Bonds: ', '会場：': 'Venue: ',
    '🔍 押すと、くわしく見られます': '🔍 Tap for details', 'デッキの重さの上限': 'Deck weight limit', '毎日のパック': 'Daily packs', 'つ': '',
    '勝ちのごほうび 1日': 'Win rewards per day', '回': '', '推しの歌手の出やすさ': 'Oshi artist drop rate', '記念のカード（': 'Milestone card (', '以上）': '+)',
    '・いまは無い昔の会場': ' · a venue that no longer exists', '上がるたびにパック1つ。': '1 pack each time you rank up.', 'いちばん上の会場です。': 'This is the top venue.',
    '会場の道のり': 'Venue ladder',
    '路上ライブから日本でいちばん大きいスタジアムへ、その先は海外の有名な会場へ。ファンがふえると会場が上がります（下がりません）。上がるたびにパック1つ。': 'From street gigs to the biggest stadium in Japan, then on to famous venues overseas. More fans = bigger venue (it never goes down). 1 pack each time you rank up.',
    '路上ライブから、日本でいちばん大きいスタジアムまで。ファンがふえると会場が上がります（下がりません）。上がるたびにパック1つ。': 'From street gigs to the biggest stadium in Japan. More fans = bigger venue (it never goes down). 1 pack each time you rank up.',
    'の会場では、ずっと続く特典が付きます。': ' venues give permanent perks.', '🔍 会場を押すと、絵と特典が大きく開きます。': '🔍 Tap a venue to see its picture and perks.',
    '次の特典：': 'Next perk: ',
    'ファンは、勝つと多く、負けても少しふえます（強い相手ほど多く、強敵は同じくらいの相手の7倍。3タテは1.5倍。大きい会場ほど、一度にふえる数も多い）。ランクは下がりません。': 'You gain lots of fans for a win and a few even for a loss (more vs. stronger foes; a Boss gives 7× an even match; a sweep gives 1.5×; bigger venues give more). Rank never goes down.',
    '昔の会場': 'Former venue', 'いまここ': 'You are here', '記念のカード': 'Milestone card', '🎉 会場ランクアップ！': '🎉 Venue rank up!',
    'いまは無い、昔の会場': 'a venue that no longer exists',
    // ---- ミッション・スタンプ・主役 ----
    'パックを1つ開ける': 'Open 1 pack', '対戦を1回する（勝ち負けは問わない）': 'Play 1 battle (win or lose)', '対戦でステージを1つ取る': 'Take 1 stage in battle',
    '曲の紹介の面を1つ開く（札を押す）': 'Open 1 song info side (tap a card)', '対戦に1回勝つ': 'Win 1 battle',
    '🎯 今日のミッション達成！': '🎯 Today’s missions complete!', 'おまけのパック +1': 'Bonus pack +1', '🎯 今日のミッション': '🎯 Today’s missions',
    '🎁 達成！ おまけのパックを1つもらいました。': '🎁 Done! You got a bonus pack.', '3つとも終わると、': 'Finish all 3 for ', '3つ終わると、': 'Finish all 3 for ',
    '来た日のスタンプ': 'Visit stamps', '7つたまると': '7 stamps =', 'が1枚、パックに入ります': ' card in a pack',
    '🌟 きょうの主役': '🌟 Today’s star',
    '先にパックを開けて、札を5枚集めてください。': 'Open packs first and collect 5 cards.', 'デッキが5枚そろっていない（または重さが上限をこえています）。': 'Your deck doesn’t have 5 cards (or is over the weight limit).',
    'パックへ': 'To packs', 'デッキへ': 'To deck', '相手を選ぶ': 'Choose an opponent', 'の札は': ' cards get', '人気 +': 'Pop +', '（自分にも相手にも）': ' (for both sides)',
    'のデッキ': '’s deck', '🎁 勝つと、その場でカードが1枚': '🎁 Win to get a card right away',
    '今日のごほうび（1日3回）は、もうもらい終わりました。対戦はできますが、カードは出ません。明日になると、また3回もらえます。': 'You’ve used today’s rewards (3 per day). You can still battle, but no cards drop. You get 3 more tomorrow.',
    '試作用：ごほうびの回数を戻す': 'Test: reset rewards',
    '上の「1 おはこ・2 作戦2・3 🏠 留守番」でデッキを持ちかえても、相手は変わりません。相手に合わせて、デッキを選んでください。': 'Switching decks with “1 Main · 2 Plan 2 · 3 🏠 Away” above keeps the same opponents. Pick the deck that fits.',
    '相手を入れ替える': 'New opponents', 'デッキを直す': 'Edit deck', '戦績': 'Record', '分': 'D',
    '👍 おすすめ': '👍 Recommended', '🎁 勝つと': '🎁 Win:', 'SSR・SSSR が出やすい': 'SSR/SSSR more likely', 'ファン +': 'Fans +',
    '🎯 練習': '🎯 Practice', 'カードは出ません': 'no card drop', '（今日の分はもらい終わり）': ' (today’s rewards used)',
    '対戦を': 'Challenge', '申し込む': '', '練習で': 'Practice', '対戦する': 'battle',
    'この人の留守番デッキの成績': 'This player’s away deck record', 'Fabas 公式の留守番デッキ（': 'Fabas official away deck (',
    '人と対戦': 'Live battle', '1手 60秒。迷ったら「おまかせ」→「決定」': '60 sec per move. Unsure? “Auto” → “Confirm”',
    'でフェス開始': ': the fest begins', '昼 → 夕方 → 夜 の順に決着。2つ取った方の勝ち': 'Stages end Day → Evening → Night. Take 2 to win',
    // ---- はじめての対戦 ----
    'はじめての対戦': 'Your first battle', 'きょうの会場は': 'Today’s venue:', '。覚えることは3つだけです。': '. Just 3 things to know.',
    'むずかしく考えなくて大丈夫です。': 'Don’t overthink it. ', '「おまかせ」→「決定」を5回押すだけ': 'Just tap “Auto” → “Confirm” 5 times', 'でも遊べます。': ' and you can play.',
    '1. ステージを2つ取った方の勝ち': '1. Take 2 stages to win',
    'ステージは「昼の部・夕方の部・夜の部」の3つ。毎ターン、札を1枚えらんで、好きなステージに出します。そのステージに置いた札の': 'There are 3 stages: Day, Evening and Night. Each turn, pick 1 card and play it on any stage. Whoever has the higher ',
    '人気（札の右上の大きい数字）の合計': 'total Pop (the big number at a card’s top-right)', 'が多い方が、そのステージを取ります。': ' on a stage takes it.',
    '2. 昼 → 夕方 → 夜 の順に決着': '2. Stages end Day → Evening → Night',
    '3つのステージには、はじめからどこへでも出せます。早く決着するステージから取りに行くか、夜の部にためるかが、かけひきです。': 'You can play on any stage from the start. Go for the early stages, or save up for Night — that’s the strategy.',
    'きょうの会場の効き目「': 'Today’s venue effect “',
    '。3つのステージぜんぶで、あなたにも相手にも効きます。ステージごとの「お題」は、これとは別に毎回変わります。': '. It applies on all 3 stages, for both sides. Each stage also has its own theme that changes every battle.',
    '3. 印の相性': '3. Type matchups',
    '迷ったら「おまかせ」を押すと、おすすめの札と置き場所を選んでくれます。見方は、対戦の画面にいつも出ています。': 'Unsure? Tap “Auto” to pick a card and a stage for you. The guide is always on the battle screen.',
    'はじめる': 'Start', '矢印の先に': '→ =', '強い': 'beats', 'あと1ターンで決着': 'Ends next turn', 'あと1ターン': '1 turn left',      // 丸い図のまん中はせまいので短く
    'ハート': 'Heart', 'メガホン': 'Megaphone', '炎': 'Flame', 'しずく': 'Tear', '矢印の先の印に強い': 'Strong against the arrow’s target',
    '同じターンに同じステージへ出すと「ぶつかり」。勝った札の人気が+': 'Cards played on the same stage in the same turn “clash”. The winner gets Pop +',
    '同じターンに同じステージへ出すと「ぶつかり」。': 'Cards played on the same stage in the same turn “clash”. ', '矢印の先の印に強く': 'Each type beats the arrow’s target',
    '、勝った札の人気が+': ', and the winner gets Pop +', '例：': 'E.g. ', 'は': 'beats', 'に強く、': ', loses to', 'に弱い。': '.',
    'が決着': 'ends', '札を出すだけ': 'play a card', '印の相性': 'Type matchups', '札の数字の見方': 'Card numbers',
    '（左上の黒い丸）': ' (black circle, top-left)', '強い札ほど重い。デッキは5枚で合計': 'Stronger cards weigh more. 5-card deck total up to', 'まで。': '.',
    '（右上の大きい数字）': ' (big number, top-right)', 'これの合計で、ステージの勝ち負けが決まる。': 'The total decides each stage.',
    '（数字の右の丸）': ' (circle right of the number)', '上の図の相性に使う。': 'Used for the matchups above.',
    'ステージの点': 'Stage score', '赤＝相手、青＝あなた。押すと、足し算の内訳が見られる。': 'Red = opponent, blue = you. Tap for the breakdown.',
    '置くと◯': 'If placed: ◯', 'そこに置いた時の人気の見こみ。お題・会場・絆・特性こみ。ぶつかりは相手しだいなので入っていない。': 'Expected Pop if placed there, incl. theme, venue, bonds and skills. Clashes depend on the opponent, so they’re not included.',
    'きょうの会場': 'Today’s venue', '同じ会場の、昼・夕方・夜の3つの出番で勝負します。': 'You battle in 3 sets at the same venue: Day, Evening and Night.',
    '会場の効き目「': 'Venue effect “', '（3つのステージぜんぶ・相手にも効く）': ' (all 3 stages, both sides)',
    'の札は、人気 +': ' cards: Pop +', '（自分にも相手にも）。主役は毎日かわります。': ' (both sides). The star changes daily.',
    'フェスの流れ': 'Fest flow', '3つのステージには、はじめからどこへでも出せます。': 'You can play on any stage from the start. ', '2つ取った方の勝ち': 'Take 2 to win',
    '。3つとも取る（3タテ）と、ごほうびにいいカードが出やすくなります。': '. Take all 3 (a sweep) for a better reward card.',
    'あなたのデッキの絆': 'Your deck’s bonds', '同じステージに並べると': 'Put them on the same stage', '、人気が足されます。手札の「絆」の印が目じるし。': ' for extra Pop. Look for the “Bond” mark in your hand.',
    'いまのデッキに絆はありません。同じ歌手・同じ年・同じ称号の札を入れると、同じステージに並べた時に人気が足されます。': 'No bonds in this deck. Cards with the same artist, year or honor give extra Pop on the same stage.',
    '相手の手札': 'Opponent’s hand', '中身は見えません（枚数だけ）。出した札は、決定のあとに同時にめくります。': 'Hidden (count only). Played cards are revealed together after you confirm.',
    // ---- 対戦の画面 ----
    'お題に合う': 'Theme match', '絆になる': 'Makes a bond', '置くと': 'If placed', '決着': 'ends', '？見方': '? Guide', 'ターン': 'Turn',
    '取ったステージ': 'Stages taken', '決着ずみ': 'Done', 'このターンで決着！': 'Ends this turn!', 'いま決着！': 'Ends now!', 'で決着': 'until end',
    'うちわけ ›': 'details ›', '内訳›': 'info›', 'ここに置くと': 'Place here:', 'あなたの合計': 'Your total', 'ここに置く': 'Place here',
    'あなたの勝ち': 'You win', '相手の勝ち': 'Opponent wins', '試合が終わりました': 'The match is over',
    '相手が選ぶのを待っています…': 'Waiting for the opponent…', 'そろったら、同時にめくります。': 'Both cards flip at the same time.', '同時にめくります…': 'Revealing…',
    'この試合は負けが決まりました': 'This match is lost', 'のこりの札は自動で出して、結果へ進みます。': 'The remaining cards are played automatically.',
    '勝ちが決まりました！': 'Victory is yours!', 'のこりのステージも取れば、完全勝利（3タテ）です。札を押す → 「ここに置く」 → 決定。': 'Take the last stage too for a perfect sweep. Tap a card → “Place here” → Confirm.',
    'まだ勝てます。のこりを取れば、取った数が同じになります': 'You can still win. Take the rest to tie the stage count',
    'その時は、3つのステージの人気の合計が多い方の勝ちです。札を押す → 「ここに置く」 → 決定。': 'Then the higher total Pop across all 3 stages wins. Tap a card → “Place here” → Confirm.',
    '出す札を選んでください': 'Choose a card to play', '下の札を押す → ステージの「ここに置く」を押す → 決定。迷ったら「おまかせ」。': 'Tap a card below → tap “Place here” on a stage → Confirm. Unsure? “Auto”.',
    '→ 置くステージを選んでください': '→ choose a stage', 'よければ「決定」。札をもう一度押すと選び直せます。': 'Tap “Confirm” if OK. Tap the card again to re-pick.',
    'カードを大きく': 'Enlarge card', 'おまかせ': 'Auto', '決定': 'Confirm',
    '先に、下の札を選んでください': 'Pick a card below first', 'このステージはもう終わりました': 'This stage is already over', 'ここには置けません': 'Can’t place here',
    '1つのステージに3枚まで。最後の1枚は夜の部に出します': 'Up to 3 cards per stage. Your last card goes to Night.',
    'ぶつかり！': 'Clash!', 'に強い': 'beats', 'あなたの札が人気+': 'Your card Pop +', '相手の札が人気+': 'Opponent’s card Pop +', '相性はあいこでした': 'Even matchup',
    'おわり': 'over', 'まだ札がありません': 'No cards yet', '元の人気': 'Base Pop', 'のうちわけ': ' breakdown', 'まだ途中の数字です。': 'Not final yet. ',
    '人気の合計が多い方が、このステージを取ります。': 'The higher total Pop takes this stage.',
    '🎁 ごほうびのカードをもらいました': '🎁 You got a reward card', '残念賞のカードをもらいました': 'You got a consolation card', '大当たり': 'JACKPOT',
    '今日のごほうびは あと': 'Rewards left today:', '勝ち！': 'Win!', '次のめあて：': 'Next goal: ', '完全勝利！': 'Perfect sweep!', '完敗…': 'Swept…',
    '取ったステージ　あなた': 'Stages taken: You', '相手が戻ってきませんでした。': 'The opponent did not come back.', '相手が退出しました。': 'The opponent left.', '通信が切れたため、この試合は負けになりました。': 'Connection lost — this match counts as a loss.', 'あなたの勝ちです。': 'You win.',
    'いちばん惜しかったのは': 'Closest call:', '途中': 'Ongoing', '負け': 'Loss', '内訳 ›': 'details ›',
    'あなたに効いたもの': 'What helped you', '相手に効いたものを見る': 'What helped the opponent',
    '🏆 3タテ！': '🏆 Sweep!', '3つとも取ったので、いいカードが出やすくなりました': 'You took all 3, so better cards are more likely',
    '今日の残念賞は あと': 'Consolation prizes left today:', '負けても、残念賞のカード（R。たまに SR）が1枚もらえます。': 'Even if you lose, you get a consolation card (R, sometimes SR).',
    '今日のごほうび（勝ちで1日3回）は、もうもらい終わりました。対戦は何回でもできます。': 'You’ve used today’s rewards (3 wins per day). You can keep battling as much as you like.',
    'パック+1': 'Pack +1', '3タテで1.5倍': '×1.5 for a sweep', 'いま': 'Now', 'いまの会場': 'Current venue', '次はここを目指そう！': 'Next goal!',
    '上がると': 'Rank up:', 'いちばん上の会場です': 'This is the top venue', '道のり': 'Ladder', '）のデッキ': ')’s deck',
    '📸 結果を画像にして出す': '📸 Share result as image', '▼ くわしく見る（ステージごとの点数・相手のデッキ）': '▼ More (stage scores, opponent’s deck)',
    '▲ とじる': '▲ Close', 'この試合の曲': 'Songs in this match', '押すと、その曲を紹介する面が開きます。': 'Tap to open the song info side.',
    'もう1試合': 'Rematch', 'ななしのファン': 'Anonymous Fan',
    // ---- ベストアルバム・ランキング ----
    '大きく見る（裏返せます）': 'Enlarge (flippable)', '当てはまる札がありません。': 'No matching cards.', '曲目に入れる札を選ぶ': 'Choose a card for track',
    'やめる': 'Cancel', '押すと、その札が': 'Tap to put that card in track', '曲名・歌手名でさがす': 'Search by title or artist', '曲目に入ります。': '.',
    '🃏 表で見る': '🃏 Fronts', '💿 裏返す': '💿 Flip', '🃏 表（ゲームの面）を見る': '🃏 Fronts (game side)', '💿 曲名と歌手名で見る': '💿 By title & artist',
    '選んだ曲': 'Chosen', '／12': '/12', 'いまは自動で選んだ12曲です。押すと外れ、下から選ぶと入ります': 'These are 12 auto-picked songs. Tap to remove; pick from below to add',
    '点線の「空き」を押すと、そこに入れる札を選べます。空いた所は、自分で入れるまで空いたままです（12曲そろえなくても大丈夫）': 'Tap a dotted “Empty” slot to choose a card for it. Empty slots stay empty until you fill them (you don’t need all 12)',
    '‹ 自分のページへもどる': '‹ Back to my page', '💿 ベストアルバムの12曲を選ぶ': '💿 Pick 12 songs for your Best Album',
    '押すと入り、もう一度押すと外れます。選んだ順に1曲目・2曲目…になります。🔍 を押すと大きく見られます（裏返せます）。ランキングで、ほかの人があなたのページを開くと見られます。': 'Tap to add, tap again to remove. The order you pick becomes track 1, 2… Tap 🔍 to enlarge (flippable). Others can see it from the ranking.',
    '💿 裏（曲の紹介）で見る': '💿 Backs (song info)', 'おまかせ（自動）に戻す': 'Back to auto', 'これで決める': 'Save', '持っている札から選ぶ': 'Pick from your cards', 'すべて': 'All',
    '12曲までです': 'Up to 12 songs', '入れ替える時は、上の曲を押して外してから選んでください': 'To swap, tap a song above to remove it first',
    'ベストアルバムを決めました': 'Best Album saved', 'いまは自動（レア度の高い札から12曲）です': 'Now on auto (your 12 rarest cards)',
    '12曲そろいました': 'All 12 songs set', 'ベストアルバムから外しました': 'Removed from Best Album', '空いた所は、自分で入れるまで空いたままです': 'Empty slots stay empty until you fill them',
    '勝ち': 'Wins', '🏆 みんなのランキング': '🏆 Ranking', '読みこんでいます…': 'Loading…', 'あなたは': 'You are', '位': '',
    'あなたは 50位より下です。遊ぶほど上がります': 'You are below #50. Keep playing to climb',
    '1〜10位の人は、押すと その人のベストアルバム（いちばん良い札12曲）と留守番デッキが見られます。': 'Tap players ranked 1–10 to see their Best Album (top 12 cards) and away deck.',
    'まだだれもいません。': 'Nobody yet.', 'いまは読めません。電波がもどったら、もう一度押してください。': 'Can’t load right now. Try again when you’re back online.',
    '‹ ランキングへもどる': '‹ Back to ranking', '（あなた）': ' (you)', 'まだ曲が入っていません。': 'No songs yet.', '🏠 留守番デッキ': '🏠 Away deck',
    '留守番の成績': 'Away record', 'この人は、留守番デッキを置いていません。': 'This player has no away deck.', 'いまは読めません。': 'Can’t load right now.',
    // ---- ほかの人と対戦 ----
    '👥 ほかの人と対戦': '👥 Battle other players', '上の相手には、': 'The opponents above may include ',
    '（いまこの画面を開いている人）と': ' (people on this screen right now) and ',
    '（ほかの人が置いていったデッキ・動かすのはコンピューター）が入ることがあります。総合力の差が5くらいまでの人を選んで、コンピューターと入れ替えます。対人に申し込んで10秒で返事が無い時は、その人のデッキと留守番ライブで戦います。': ' (decks left by other players, run by the CPU). Players within about 5 Power replace CPU opponents. If a live player doesn’t answer within 10 seconds, you battle their deck as an away live.',
    '🔗 招待のリンクから来ました。呼んでくれた人が「対戦」の画面にいると、自動で申し込みます（いなければ、ここで少し待ってください）。': '🔗 You came from an invite link. If your friend is on the “Battle” screen, a challenge is sent automatically (if not, wait here a bit).',
    '😴 3分さわらなかったので、対人さがしをお休みしています。画面のどこかにさわると、また始まります。': '😴 Live matchmaking paused after 3 minutes idle. Tap anywhere to resume.',
    'ファン・勝ち・集めた札の数で、上位50人': 'Top 50 by fans, wins and cards collected', '🔗 友だちを対戦に呼ぶ': '🔗 Invite a friend to battle',
    'リンクを送ると、友だちと時間を合わせて対人ができます': 'Send a link and battle a friend live',
    '心の奥まで聴く Q': 'Q, Who Listens Deeply', '臨床心理士 Q が、こころ・夢・涙の歌でそろえたデッキ': 'Clinical psychologist Q’s deck of songs about hearts, dreams and tears',
    '7つの歌声を操る Kiku': 'Kiku of Seven Voices', '恋愛カウンセラー Kiku が、恋の歌でそろえたデッキ': 'Love counselor Kiku’s deck of love songs',
    '🏠 あなたの留守番デッキ（いちばん強いデッキが自動で置かれます）の成績': '🏠 Your away deck record (your strongest deck is posted automatically)',
    '🏠 留守番のあいだに': '🏠 While you were away', 'あなたのデッキが': 'Your deck went', '敗 しました': 'L',
    '⚡ 対人が来ました！': '⚡ A live player is here!', '🎉 紹介スタート特典': '🎉 Referral starter bonus', 'パックの券': 'Pack tickets', '枚と、SSR・SSSR のカードをもらいました': ' plus SSR and SSSR cards received',
    '推しフェス おはこカードバトルで対戦しよう！ このリンクを開いて、デッキを作ったら「対戦」の画面に来てね。': 'Let’s battle in Oshi Fes, the free J-pop hit song card game! Open this link, build a deck, then come to the “Battle” screen.',
    '🔗 友だちを対戦に呼ぶ ': '🔗 Invite a friend to battle',
    'このリンクを友だちに送ってください。友だちが開いて「対戦」の画面に来ると、あなたに申し込みが届きます。': 'Send this link to a friend. When they open it and go to “Battle”, you get a challenge.',
    'あなたは、この「対戦」の画面で待っていてください。': 'Please wait on this “Battle” screen.',
    '🔗 招待してくれた人と対戦': '🔗 Battle the friend who invited you', '🔗 招待してくれた人と対戦する': '🔗 Battle the friend who invited you', 'もう一度申し込む': 'Challenge again', 'ほかの相手と遊ぶ': 'Play someone else',
    '相手につないでいます…': 'Connecting to your friend…', '相手の画面を待っています。相手に「対戦」の画面を開いてもらってください。': 'Waiting for your friend. Ask them to open the “Battle” screen.',
    '相手は、ほかの人の申し込みに答えています。少し待ってください。': 'Your friend is answering another challenge. Please wait a moment.',
    '相手のデッキを読めませんでした。2台ともページを読み込み直してください。': 'Couldn’t read your friend’s deck. Please reload the page on both devices.',
    'いまはつながりません。電波を確かめてください。': 'Can’t connect right now. Please check your connection.', '返事がありませんでした。相手に「受ける」を押してもらってください。': 'No answer. Ask your friend to tap “Accept”.',
    '😴 しばらくさわらなかったので、対人さがしをお休みしています。画面のどこかにさわると、また始まります。': '😴 Live matchmaking paused while idle. Tap anywhere to resume.',
    '📷 近くにいる人は、これを読み取るだけ': '📷 Friend nearby? Just scan this', 'スマホのカメラを向けると、招待のページが開きます': 'Point a phone camera at it to open the invite page',
    '📤 送る': '📤 Share', '📋 コピー': '📋 Copy', 'LINE で送る': 'Send on LINE', 'X で送る': 'Post on X',
    'いまはつながりません': 'Can’t connect right now', '電波がもどったら、もう一度押してください': 'Try again when you’re back online',
    'コピーしました': 'Copied', 'LINE やメールに貼りつけて送ってください': 'Paste it into a message or email',
    '🔗 招待した友だちが来ました！': '🔗 Your invited friend is here!', '⚡ 対戦の申し込み': '⚡ Battle challenge',
    '）から、対戦の申し込みが来ました。': ') challenged you.', '秒で、自動で断ります': ' sec until auto-decline', '受ける': 'Accept', '断る': 'Decline',
    'つながりませんでした': 'Couldn’t connect', '相手が取り消したようです': 'The opponent seems to have canceled', '⚡ 対戦を申し込みました': '⚡ Challenge sent',
    'さんの返事を待っています…': ' — waiting for a reply…', '秒。': ' sec. ', '返事が無い時は、この人のデッキと留守番ライブで戦います。': 'If there’s no reply, you’ll battle their deck as an away live.',
    '返事がありませんでした': 'No reply', 'もう一度「対戦を申し込む」を押すと、また届きます': 'Tap “Challenge” again to resend',
    'ほかの人が先に申し込んでいました': 'Someone else challenged first', 'かわりに': 'Instead, battle',
    'さんのデッキと、留守番ライブで戦います': '’s deck as an away live',
    'デッキが5枚そろっていません': 'Your deck doesn’t have 5 cards', '「デッキ」で組んでから対戦できます': 'Build one in “Deck” first',
    '⚡ 人と対戦': '⚡ Live battle', 'もう一度さがす': 'Search again', '留守番ライブで遊ぶ': 'Play an away live',
    'いまのデッキ（総合力': 'Battling with your current deck (Power', '）で戦います。': ').', '相手をさがしています…': 'Looking for an opponent…', '秒': 'sec',
    'いま対戦を待っている人がいませんでした。少し時間をおいて、もう一度さがしてみてください。留守番ライブなら、すぐ遊べます。': 'Nobody is waiting to battle right now. Try again a bit later — or play an away live right away.',
    '相手とつながりませんでした': 'Couldn’t connect to the opponent', 'もう一度さがしてください': 'Please search again',
    '⏳ 相手を待っています': '⏳ Waiting for opponent', '⏱ のこり': '⏱', '相手が見つかりました。つないでいます…': 'Opponent found. Connecting…',
    // ---- 遊び方 ----
    'できた': 'Done', '名曲を集めよう': 'Collect hit songs', 'パックを開けると、あの頃のヒット曲がカードになって出てきます。': 'Open packs and hit songs from every era come out as cards.',
    '推しの5枚でデッキを組もう': 'Build a deck of 5', '「おまかせ」で自動でも組めます。いちばん好きな1枚を「推し」に決めると、その札が強くなります（推し活）。': '“Auto” builds one for you. Make your favorite card your “Oshi” and it gets stronger.',
    'フェスで対戦': 'Battle at the fest', '昼・夕方・夜の3つのステージに札を出して、2つ取った方の勝ち。勝つとカードがもらえます。': 'Play cards on 3 stages — Day, Evening, Night. Take 2 to win. Wins earn cards.',
    '対戦へ': 'To battle', '絆をそろえよう': 'Make bonds', '同じ歌手・同じ年の札をデッキに入れると「絆」ができて、人気が上がります。5枚ぜんぶ同じ歌手なら「推しの5枚」。': 'Cards with the same artist or year form a “bond” for extra Pop. All 5 by one artist = “Oshi Five”.',
    'このゲームは、これだけです': 'That’s all there is to it', 'なつかしい曲が、カードになって出てきます。': 'Songs you remember come out as cards.',
    'パックへ ›': 'Packs ›', '「おまかせで組む」を押す': 'Tap “Auto build”', '5枚のデッキが、自動でできます。': 'A 5-card deck is built for you.', 'デッキへ ›': 'Deck ›',
    '対戦で「おまかせ」→「決定」を5回': 'In battle, tap “Auto” → “Confirm” 5 times',
    '3つのステージのうち、2つ取った方の勝ち。勝っても負けても、カードが1枚もらえます（それぞれ1日3回まで）。': 'Take 2 of the 3 stages to win. Win or lose, you get a card (up to 3 times a day each).',
    '対戦へ ›': 'Battle ›', '出たカードを押して、曲を聴く': 'Tap your cards and listen',
    'カードを押すと裏返って、その曲を少し聴けます。「なつかしいな」と思えたら、それがこのゲームのいちばんの楽しみです。': 'Tap a card to flip it and hear a bit of the song. Finding an old favorite is the best part of this game.',
    '図鑑へ ›': 'Collection ›', '下のボタンの意味': 'The buttons at the bottom', 'カードを引く所。': 'Pull cards.', '対戦に使う5枚を決める所。': 'Choose 5 cards for battle.',
    '相手を選んで戦う所。': 'Choose an opponent and battle.', '集めたカードを見て、曲を聴く所（集めるのが好きな人向け）。': 'Browse your cards and listen (for collectors).',
    '「絆」（いっしょに出すと強くなる札の組み合わせ）の一覧は、デッキの面の上のボタンから見られます（もっと勝ちたい人向け）。': 'The list of “bonds” (card combos that power up together) is on the button at the top of the Deck screen (for players who want to win more).',
    '🃏 カードの見方（図で見る）': '🃏 Reading a card (diagram)', 'パック・デッキ・対戦の3つだけで遊べます。': 'Packs, Deck and Battle are all you need. ',
    '使わない物は、使わなくて大丈夫です。': 'Feel free to ignore the rest.', 'むずかしい決まりは、知らなくても遊べます。もっと知りたくなったら、上の「くわしく」を押してください。': 'You can play without knowing the detailed rules. Tap “Details” above if you want to learn more.',
    '🔰 かんたん': '🔰 Quick', 'これだけ読めば遊べます': 'Enough to start playing', '📖 くわしく': '📖 Details', '決まりをぜんぶ読みたい人へ': 'All the rules',
    'いちばんかんたんな遊び方': 'The easiest way to play', 'ぜんぶ「おまかせ」で遊べます。': 'You can play with “Auto” for everything.',
    '① デッキの画面で「おまかせで組む」': '① On the Deck screen, tap “Auto build”', '② 対戦で「おまかせ」→「決定」を5回くり返す': '② In battle, tap “Auto” → “Confirm” 5 times',
    'これだけです。ぜんぶおまかせでも、同じ強さの相手には10回のうち6〜7回ほど、少し下の相手には8〜9回ほど勝てます。': 'That’s it. Even on full auto you’ll beat an even opponent about 6–7 times in 10, and a slightly weaker one 8–9 times in 10.',
    '同じ相手・同じデッキでも、ステージのお題が毎回変わるので、勝ち負けも変わります。': 'Stage themes change every battle, so results vary even with the same deck and opponent. ',
    '負けても、もう1回どうぞ。': 'Lost? Try again.', '同じ相手に3回続けて負けたら、相手を変えるか、デッキを直すのがおすすめです。': 'If you lose 3 times in a row to the same opponent, try another opponent or tweak your deck.',
    '相手のことが分かる所': 'Reading your opponent', '相手を選ぶ面': 'Choosing an opponent',
    '：わくの色が強さです（青＝ふつうにやれば勝てる／黄＝なかなか勝てない／赤＝相当がんばらないと勝てない）。相手のデッキは5枚のうち3枚が見えます。下の「ここを押すと…」を押すと、その3枚をくわしく見られます。対戦は「対戦を申し込む」のボタンで始まります。': ': the frame color shows strength (blue = usually winnable / yellow = tough / red = very hard). 3 of their 5 cards are visible; tap the box below to see them in detail. Tap “Challenge” to start.',
    '対戦の間': 'During battle', '：上に相手の手札が並びます。分かっている3枚は表、あとの2枚は裏のままです。その横の「相手の札の言葉」は、相手の札の歌手・年・称号です。': ': the opponent’s hand is shown at the top — 3 known cards face up, 2 face down. Next to it, “opponent’s tags” lists their artists, years and honors. ',
    '金色で「×2」と出ている言葉は、同じステージにそろうと絆になります': 'Gold “×2” tags will form a bond if they meet on one stage', '（相手の人気が上がります）。相手が札を出すと、その分は消えます。': ' (raising their Pop). They disappear once played.',
    'プレゼント': 'Gifts', 'パックの5枚目が、決まった人気以上になります。': 'The 5th card of a pack is guaranteed a minimum rarity.', 'はじめてのパック': 'First pack', '：SSR 以上が1枚': ': 1 SSR or better',
    '遊んだ日数': 'Days played', '（休んでも減りません）：3日目に SR 以上、7日目に SSSR、そのあとは7日ごとに SSR 以上、30日ごとに SSSR': ' (breaks don’t reset it): day 3 SR+, day 7 SSSR, then SSR+ every 7 days and SSSR every 30 days',
    '初めて開ける種類のパック': 'A pack type you open for the first time', '：SSR 以上が1枚（1日に1回まで）': ': 1 SSR or better (once a day)', '10パックごと': 'Every 10 packs',
    'パックの種類': 'Pack types', '年代のパック': 'Era packs',
    '（〜70年代・80年代…・洋楽）：その年代の札だけが出ます。好きな年代をねらえて、同じ札が重なりやすく、同じ歌手や同じ年の絆を作りやすいです。': ' (–70s, 80s… Western): only cards from that era. Target your favorite era; duplicates stack more easily and same-artist/same-year bonds are easier.',
    '：ぜんぶの年代から出ます。': ': cards from every era. ', 'SR・SSR・SSSR が少し出やすい': 'SR, SSR and SSSR drop a bit more often',
    'です（SSR 以上が出る割合は、ほかのパックの約1.25倍）。図鑑を広く集めたい時に向きます。': ' (SSR+ about 1.25× other packs). Good for a wide collection.',
    '・パックの名前の下の数字は「持っている札の数／そのパックの札の数」です。': '· The numbers under a pack name are “cards owned / cards in that pack”.',
    '年代のパックに、ちがう年の曲が入っていることがあります。': 'Era packs can include songs from other years. ', '札は': 'Cards are grouped ', '歌手ごと': 'by artist',
    'に、その歌手がいちばん活躍した年代のパックへまとめて入れているためです（たとえば 80年代のパックの松任谷由実には、1994年の「春よ、来い」も入っています）。同じ歌手の札を1つのパックで集められます。': ' into the era when that artist was most active (e.g. the 80s pack’s Yumi Matsutoya cards include 1994’s “Haru yo, Koi”). That way you can collect one artist from one pack.',
    '1. 勝ち方': '1. How to win', 'ステージは3つ（昼の部・夕方の部・夜の部）。毎ターン、札を1枚ずつ同時に出します。': 'There are 3 stages (Day, Evening, Night). Each turn both players play 1 card at the same time. ',
    '人気の合計が多い方がそのステージを取り、2つ取った方の勝ち': 'The higher total Pop takes a stage; take 2 to win', 'です。': '.',
    '勝ち負けの決まり方（くわしく）': 'How winners are decided (details)', '・ステージを': '· Whoever takes ',
    '・引き分けのステージがあって、': '· If a stage is a draw and ', '取った数が同じ': 'stage counts are tied', '（1対1 など）の時は、': ' (e.g. 1–1), ',
    '3つのステージの人気の合計が多い方の勝ち': 'the higher total Pop across all 3 stages wins',
    'です。昼が引き分け・夕方を取られても、夜を取って合計で上回れば勝てます。': '. Even with a Day draw and a lost Evening, you can win by taking Night and leading on total.',
    '相手が先に2つ取った': 'If the opponent takes 2 first',
    '時は、負けが決まります。のこりの札は自動で出して、すぐ結果へ進みます（負けた時にもらえるファンと参加のカードは、取ったステージの数では変わりません）。': ', you lose. Remaining cards are played automatically and you go to the results (fans and the consolation card don’t depend on stages taken).',
    'こちらが先に2つ取った': 'If you take 2 first', '時は、最後まで続きます。3つとも取ると「完全勝利（3タテ）」で、ファンが': ', the match continues to the end. Take all 3 for a “perfect sweep”: fans ×',
    '倍になり、ごほうびのカードも良くなります。': ' and a better reward card.', '2. 決着の順番': '2. Stage order',
    '3つのステージは、同じ会場の「昼・夕方・夜」の出番です。はじめからどこへでも出せます。最後の1枚は、かならず夜の部に出ます。会場（ライブハウス・ホール・野外フェス・スタジアム）は、相手で変わります。': 'The 3 stages are the Day, Evening and Night sets at one venue. You can play on any stage from the start. Your last card always goes to Night. The venue (live house, hall, outdoor fest, stadium) depends on the opponent.',
    '3. 印の相性（ぶつかり）': '3. Type matchups (clashes)', '札の見方': 'Reading a card', '左上の丸＝重さ（デッキ5枚の合計は': 'Top-left circle = weight (5-card deck total up to',
    'まで）。右上の大きい数字＝人気（強さ）。「昭和の名曲」のパックの札は、人気が': '). Big number top-right = Pop (strength). Cards from the “Showa Classics” pack have Pop ×',
    '倍です。その横の印＝種類。下の白い箱＝その札の特性。': '. The icon next to it = type. The white box below = the card’s skill.',
    '知らなくても遊べるもの': 'Things you can ignore', '（同じ歌手や同じ年の札を同じステージに出す）・': ' (same artist or year on one stage) · ', 'ステージの効き目': 'stage effects',
    'は、ゲームが自動で足し算します。数字が動いた理由は、ステージの「うちわけ」を押すと見られます。迷ったら「おまかせ」を押してください。': ' are added up automatically. Tap a stage’s “details” to see why numbers changed. Unsure? Tap “Auto”.',
    '「おまかせ」の使い方': 'Using “Auto”', 'デッキの画面': 'Deck screen', '：「おまかせで組む」を押すと、いちばん強い組み合わせが入ります。': ': “Auto build” puts in the strongest combination. ',
    'もう1回押すと次のおすすめ': 'Tap again for the next pick',
    '（同じ歌手や同じ年の絆でそろえた形・ちがう札で組んだ形）に変わり、押すたびに順番に出ます。気に入った所で止めて「このデッキで対戦へ」。': ' (bond builds by artist or year, or different picks), cycling with each tap. Stop when you like it and tap “Battle with this deck”. ',
    '残したい札': 'Cards to keep', 'は、デッキの札を押して「推し」（主役の1枚・軽いデッキだと人気が上がる）か「固定」にすると、おまかせで入れ替わりません（合わせて4枚まで）。': ': tap a deck card and mark it “Oshi” (your star; gains Pop in a light deck) or “Lock” so Auto keeps it (up to 4 total).',
    '対戦の画面': 'Battle screen', '：「おまかせ」を押すと、出す札と置き場所を選んでくれます。よければ「決定」。自分で選び直すこともできます。': ': “Auto” picks a card and a stage. Tap “Confirm” if OK, or re-pick yourself.',
    '札の左上の丸の数字が重さです（N は1・R は2・SR は3・SSR は4・SSSR は5）。デッキ5枚の合計を': 'The number in the top-left circle is weight (N 1, R 2, SR 3, SSR 4, SSSR 5). Keep the 5-card total at',
    'までにします。強い札ほど重いので、強い札ばかりは入れられません。': ' or less. Strong cards weigh more, so you can’t use only strong ones.',
    '推しと重ね': 'Oshi and Stacks', 'デッキが上限より軽い時は、「推し」に決めた1枚がその分だけ強くなります。同じ札がまた出ると自動で重なり、3回まで少しずつ強くなります。': 'If your deck is under the weight limit, your “Oshi” card gets stronger by the difference. Duplicates stack automatically and get a bit stronger, up to 3 times.',
    'このゲームについて': 'About this game', '非公式のファンメイドです。無料・広告なし。記録は、この端末の中だけに残ります。': 'Unofficial and fan-made. Free, no ads. Your progress stays on this device.',
    '曲名・歌手名は、曲を紹介するために載せています。曲の試聴は Apple Music のプレーヤーで、曲とジャケットの権利は、それぞれの権利者にあります。': 'Song titles and artist names are shown to introduce the songs. Previews use the Apple Music player; songs and cover art belong to their rights holders.',
    'このゲームの音楽・効果音・絵・データを取り出して、ゲームの外で使うことはできません。': 'Please don’t extract this game’s music, sound effects, art or data for use outside the game.',
    '効果音の一部：効果音ラボ／そのほかの音と対戦の音楽、絵は、このゲームのために作ったものです。': 'Some sound effects: Koukaon Lab. All other sounds, battle music and art were made for this game.',
    'になりました': '— new crown!', '集めた札が': 'You’ve collected over', '種類をこえました。上の王冠を押すと見られます': ' kinds. Tap the crown at the top to see it',
    'デッキを組みました': 'Deck built', '「デッキ」でいつでも組み直せます': 'You can rebuild it anytime in “Deck”', '見方': 'Guide',
    '昔の会場（今はありません）': 'Former venue (no longer exists)', '✓ いまのあなたの会場です': '✓ Your current venue', '✓ もう通った会場です': '✓ Already passed',
    '上がった時にパック +1': 'Pack +1 when you rank up',
    '推しの歌手を決めました': 'Oshi artist set', 'の札が出やすくなります': ' cards will drop more often',
    '固定した札が重くて組めません': 'Locked cards are too heavy to build a deck', '固定を1枚やめるか、軽い札に替えてください': 'Unlock one or swap for a lighter card',
    '札が5枚ありません': 'You don’t have 5 cards', '先にパックを開けてください': 'Open a pack first', '紹介コードをコピーしました': 'Referral code copied',
    '入れられない文字があります': 'Contains characters that aren’t allowed', 'リンク・メールアドレス・電話番号は入れられません': 'No links, emails or phone numbers',
    '紹介文を決めました': 'Bio saved', '紹介文を消しました': 'Bio cleared', 'ランキングで、あなたのページを開いた人に見えます': 'Shown to people who open your page from the ranking',
    '💿 ベストアルバムから外す': '💿 Remove from Best Album', '💿 わたしのベストアルバム（': '💿 My Best Album (', '💿 ベストアルバム（': '💿 Best Album (',
    'この試合をやめますか？（やめると、相手の勝ちになります）': 'Quit this match? (Quitting gives the win to your opponent)', 'この試合をやめますか？': 'Quit this match?',
    'ごほうびの回数を戻しました': 'Rewards reset', '次の試合から、またカードがもらえます': 'You can earn cards again from the next match',
    '会場ランクが上がりました': 'Venue rank up', '全部の札を1枚ずつ入れました': 'Added every card', '記録を消して、最初からやり直しますか？': 'Erase your progress and start over?',
    // ---- 特性・十八番（traits.js）----
    '初舞台': 'Debut', '先乗り': 'First In', 'じわじわ': 'Slow Burn', '旅立ち': 'Farewell', '時をこえて': 'Timeless', 'デュエット': 'Duet',
    'ひとり舞台': 'Solo Act', '声援': 'Cheers', '大音量': 'Full Volume', 'トリ': 'Headliner', '一番手': 'Opening Act',
    '大賞の夜': 'Grand Prix Night', '最後の合唱': 'Final Chorus', '逆転の一曲': 'Comeback Song', 'アンコール': 'Encore', '嘘から出たまこと': 'Lies Come True',
    '同期の星': 'Star of the Class', '海をこえて': 'Across the Sea', 'ねばりの一曲': 'Never-Give-Up Song', '情熱の逆転': 'Passionate Comeback', '1981年の顔': 'Face of 1981',
    '十八番': 'Signature', '出した時': 'On play',
    // ---- ステージのお題（traits.js）----
    'ラブソング特集': 'Love Song Special', '泣ける歌特集': 'Tearjerker Special', '応援歌特集': 'Anthem Special', 'ダンスフロア': 'Dance Floor',
    'テレビの歌番組': 'TV Music Show', '大みそかの舞台': 'New Year’s Eve Show', '新人コーナー': 'Rookie Corner', '大物ゲスト': 'Big-Name Guest',
    'なつかしの名曲': 'Golden Oldies', 'CD の黄金時代': 'CD Golden Age', '最新ヒット': 'Latest Hits', '満員御礼': 'Sold Out', 'ソロステージ': 'Solo Stage',
    '世代をこえて': 'Across Generations', 'きずなの広場': 'Bond Plaza',
    '昼の部': 'Day Stage', '夕方の部': 'Evening Stage', '夜の部': 'Night Stage', '昼': 'Day', '夕方': 'Evening', '夜': 'Night', 'と': '&',
    // ---- 札の言葉・称号（data.js の words / rules.js の bondWords）----
    '大賞': 'Grand Prix', 'レコード大賞': 'Japan Record Award', 'ミリオン': 'Million', 'ミリオンセラー': 'Million Seller', '全米1位': 'US #1',
    'グラミー': 'Grammy', 'グラミー賞': 'Grammy Award', 'CMソング': 'CM Song', 'ロングヒット': 'Long Hit', 'デビュー曲': 'Debut Single',
    '2人組': 'Duo', '3人組': 'Trio', '4人組': 'Quartet', '5人組': 'Quintet', '6人以上': '6+ Members', '6人以上のグループ': 'Group of 6+',
    '主題歌': 'Theme Song', '紅白': 'Kohaku', '冬': 'Winter', '春': 'Spring', '夏': 'Summer', '秋': 'Fall', '新人賞': 'Rookie Award',
    '卒業': 'Graduation', '海外でも人気': 'Popular Abroad',
    // ---- 絆の名前・点数の内訳（engine.js / ai.js）----
    '推しの5枚': 'Oshi Five', 'ワンマンライブ': 'One-Man Live', '同じ歌手': 'Same Artist', 'ベストヒット': 'Best Hits', '同期': 'Same Class', '同じ年': 'Same Year',
    '会場': 'Venue', 'きょうの主役': 'Today’s star', 'ぶつかり': 'Clash',
    // ---- 会場（rules.js の30か所・venue.js の4種類）----
    'ライブハウス': 'Live House', 'ホール': 'Hall', '野外フェス': 'Outdoor Fest', 'スタジアム': 'Stadium',
    'お客さんがすぐ目の前の、小さな会場。': 'A small room with the crowd right in front of you.', '二階席まである、屋根のある会場。': 'An indoor venue with a balcony.',
    '山の見える、外の大きなステージ。': 'A big outdoor stage with a view of the mountains.', '何万人も入る、外のいちばん大きな会場。': 'The biggest venue, holding tens of thousands.',
    '距離が近い': 'Up Close', 'じっくり聴かせる': 'Heartfelt Listening', 'みんなで盛り上がる': 'Everyone Hypes Up', '大舞台': 'Grand Stage',
    '路上ライブ': 'Street Live', 'ギター1本。足を止めてくれた人がお客さん': 'Just a guitar. Anyone who stops to listen is your audience',
    '下北沢シェルター': 'Shimokitazawa SHELTER', '下北沢の地下のライブハウス': 'A basement live house in Shimokitazawa',
    '新宿ロフト': 'Shinjuku LOFT', '1976年から続くロックの老舗': 'A legendary rock venue since 1976',
    '渋谷ジァン・ジァン': 'Shibuya Jean-Jean', '渋谷の公園通りにあった小さな劇場': 'A small theater that stood on Koen-dori, Shibuya',
    '新宿ルイード': 'Shinjuku RUIDO', '1972年に新宿で開店。新人の登竜門と呼ばれた（いまは 新宿RUIDO K4）': 'Opened in Shinjuku in 1972, known as the gateway for new acts (now Shinjuku RUIDO K4)',
    '渋谷エッグマン': 'Shibuya eggman', '1981年に公園通りで開店した、渋谷の老舗ライブハウス': 'A veteran Shibuya live house, opened on Koen-dori in 1981',
    '渋谷クラブクアトロ': 'Shibuya CLUB QUATTRO', '渋谷のまん中のライブハウス': 'A live house in the heart of Shibuya',
    '日比谷野外音楽堂': 'Hibiya Open-Air Concert Hall', '「野音」。1923年から続く野外音楽堂（建て替えで休館中）': '“Yaon”. An open-air concert hall since 1923 (closed for rebuilding)',
    '赤坂BLITZ': 'Akasaka BLITZ', '赤坂にあった大きなライブハウス': 'A big live house that stood in Akasaka',
    'お台場にあった大きなライブハウス': 'A big live house that stood in Odaiba',
    '渋谷公会堂': 'Shibuya Public Hall', '「渋公」。いまは LINE CUBE SHIBUYA': '“Shibuko”. Now LINE CUBE SHIBUYA',
    '中野サンプラザ': 'Nakano Sunplaza', '1973年から2023年まであった、「音楽の聖地」と呼ばれたホール': 'A hall called “the holy land of music”, open from 1973 to 2023',
    '東京厚生年金会館': 'Tokyo Kosei Nenkin Hall', '新宿にあったホール': 'A hall that stood in Shinjuku',
    '新宿コマ劇場': 'Shinjuku Koma Theater', '演歌の殿堂と呼ばれた劇場': 'A theater known as the temple of enka',
    'NHKホール': 'NHK Hall', '紅白歌合戦の舞台': 'Home of the Kohaku Song Battle',
    '田園コロシアム': 'Den-en Coliseum', '田園調布にあった屋外の会場': 'An outdoor venue that stood in Den-en-chofu',
    '国立代々木競技場 第一体育館': 'Yoyogi National Gymnasium', '1964年の東京オリンピックのために建てられた体育館': 'An arena built for the 1964 Tokyo Olympics',
    '日本武道館': 'Nippon Budokan', '屋根の上の「玉ねぎ」。ここに立つのが目標': 'The “onion” on the roof. Every artist dreams of playing here',
    '大阪城ホール': 'Osaka-jo Hall', '大阪のアリーナ。「城ホール」': 'Osaka’s arena, “Shiro Hall”',
    '横浜アリーナ': 'Yokohama Arena', '「横アリ」。1万人をこえる客席': '“Yokoari”. Over 10,000 seats',
    'つま恋': 'Tsumagoi', '1975年、吉田拓郎とかぐや姫のオールナイトコンサートの地': 'Site of the 1975 all-night concert by Takuro Yoshida and Kaguyahime',
    '後楽園球場': 'Korakuen Stadium', '東京ドームの前にあった球場': 'The ballpark before Tokyo Dome',
    '大阪球場': 'Osaka Stadium', '大阪・難波にあった球場。西城秀樹のスタジアムコンサートで知られる': 'A ballpark in Namba, Osaka, known for Hideki Saijo’s stadium concerts',
    '西宮スタジアム': 'Nishinomiya Stadium', '兵庫・西宮にあった球場。1968年にザ・タイガースらがコンサート': 'A ballpark in Nishinomiya, Hyogo; The Tigers played there in 1968',
    '西武球場': 'Seibu Stadium', 'いまのベルーナドーム': 'Today’s Belluna Dome',
    '横浜スタジアム': 'Yokohama Stadium', '「ハマスタ」。横浜のまん中のスタジアム': '“Hamasta”. A stadium in the heart of Yokohama',
    '阪神甲子園球場': 'Koshien Stadium', '高校野球の聖地。夏のライブも行われてきた': 'The holy ground of high school baseball, also home to summer concerts',
    '東京ドーム': 'Tokyo Dome', '約5万5千人。ドームツアーの頂点': 'About 55,000 people. The peak of any dome tour',
    '国立競技場（旧）': 'National Stadium (old)', '旧 国立競技場。立てた歌手は数えるほど': 'The old National Stadium. Only a handful of artists ever played it',
    '日産スタジアム': 'Nissan Stadium', '約7万人。日本でいちばん大きいスタジアム': 'About 70,000 people. The largest stadium in Japan',
    // 12/23 海外の会場（31〜50）。ひとことは upgrade_work/venues_facts.md で確かめた事実だけ
    'ハリウッド・ボウル': 'Hollywood Bowl', '1922年開場の野外音楽堂。ビートルズも公演した': 'An outdoor amphitheater open since 1922; the Beatles played here',
    'マディソン・スクエア・ガーデン': 'Madison Square Garden', 'ニューヨークのアリーナ。ビリー・ジョエルが通算150回': 'The New York arena where Billy Joel played 150 shows',
    'ロイヤル・アルバート・ホール': 'Royal Albert Hall', '1871年開場。夏の音楽祭「プロムス」の舞台': 'Opened in 1871; home of the summer BBC Proms',
    'シェイ・スタジアム': 'Shea Stadium', '1965年、ビートルズが約5万5千人を集めた球場': 'The ballpark where the Beatles drew about 55,000 in 1965',
    'ドジャー・スタジアム': 'Dodger Stadium', '1975年、エルトン・ジョンが2日間公演した球場': 'The ballpark where Elton John played two shows in 1975',
    'ハイド・パーク': 'Hyde Park', 'ロンドンの公園。1969年にストーンズが無料コンサート': 'A London park; the Rolling Stones played a free concert here in 1969',
    'ソウル五輪主競技場': 'Seoul Olympic Stadium', '1988年のオリンピックの舞台。96年にマイケル・ジャクソン': 'Stage of the 1988 Olympics; Michael Jackson played here in 1996',
    'ベルリン・オリンピアシュタディオン': 'Olympiastadion Berlin', '約7万4千席の、ベルリンの競技場': 'Berlin’s stadium with about 74,000 seats',
    'サン・シーロ': 'San Siro', 'ミラノのスタジアム。1980年にボブ・マーリーが公演': 'Milan’s stadium; Bob Marley played here in 1980',
    'スタッド・ド・フランス': 'Stade de France', '1998年開場。最初のコンサートはローリング・ストーンズ': 'Opened in 1998; the Rolling Stones gave its first concert',
    '北京・鳥の巣': 'Beijing Bird’s Nest', '2008年の北京オリンピックの主会場。愛称は「鳥の巣」': 'Main stadium of the 2008 Beijing Olympics, nicknamed the Bird’s Nest',
    'メットライフ・スタジアム': 'MetLife Stadium', '約8万2千席。2026年サッカーW杯の決勝の会場': 'About 82,000 seats; site of the 2026 World Cup final',
    '旧ウェンブリー・スタジアム': 'Wembley Stadium (old)', '1985年、ライヴ・エイドの会場になった': 'The stage of Live Aid in 1985',
    'ウェンブリー・スタジアム': 'Wembley Stadium', '約9万席。建て替え後の最初の公演はジョージ・マイケル': 'About 90,000 seats; George Michael gave the first concert after the rebuild',
    'ローズボウル': 'Rose Bowl', '1988年、デペッシュ・モードが約6万人を集めた': 'Depeche Mode drew about 60,000 here in 1988',
    'カンプ・ノウ': 'Camp Nou', 'FCバルセロナの本拠地。1988年に人権コンサート': 'Home of FC Barcelona; hosted a human rights concert in 1988',
    'メルボルン・クリケット・グラウンド': 'Melbourne Cricket Ground', '2023年、エド・シーランに10万9500人': 'Ed Sheeran drew 109,500 here in 2023',
    'ネブワース': 'Knebworth', '1996年、オアシスが2日で約25万人を集めた野外': 'The park where Oasis drew about 250,000 over two days in 1996',
    'ナレンドラ・モディ・スタジアム': 'Narendra Modi Stadium', '約13万席のクリケット場。2025年にコールドプレイ': 'A cricket ground with about 130,000 seats; Coldplay played here in 2025',
    'マラカナン': 'Maracanã', '1990年、ポール・マッカートニーに約18万人。ここが頂点': 'About 180,000 saw Paul McCartney here in 1990. This is the summit',
    '海外デビュー': 'Overseas Debut', 'ワールドツアー': 'World Tour', '世界のスター': 'World Star', '生きる伝説': 'Living Legend', '世界の頂点': 'Top of the World',
    // ---- 12/23 メダルと交換所 ----
    '交換所': 'Exchange', 'メダル交換所': 'Medal Exchange', 'メダルを、好きな SSSR・SSR と交換': 'Trade medals for any SSSR or SSR',
    '🏅 メダル': '🏅 Medals', '枚': '', 'メダルのもらい方': 'How to earn medals', '🏅 メダルのもらい方': '🏅 How to earn medals', 'メダル': 'Medals',
    '持ち物': 'OWNED', '持っていない': 'Not owned',
    '当てはまる札がありません。さがす言葉や、しぼりこみを変えてみてください。': 'No cards match. Try another search or filter.',
    '重ね最大': 'Max stack', '重ねられます': 'Can stack', '交換できます': 'Can trade',
    '持っている札を選ぶと「重ね」になります（最大まで重ねた札は交換できません）。季節の限定カードは交換できません。毎週の新カードは、NEW の印が消えてから（14日後）並びます。': 'Choosing a card you own stacks it (fully stacked cards can’t be traded). Seasonal limited cards aren’t available. Weekly new cards appear once their NEW mark is gone (after 14 days).',
    '🏅 メダルと交換': '🏅 Trade medals', '交換する': 'Trade', '🔍 この曲の紹介（裏）を見る': '🔍 See this song’s back side',
    'この札は、もう最大まで重ねています。交換できません。': 'This card is already fully stacked. It can’t be traded.',
    'メダルが あと': 'You need', '枚 足りません。対戦に勝つと、メダルがもらえます。': 'more medals. Win battles to earn medals.',
    '🎉 交換しました！': '🎉 Traded!', 'つづけて見る': 'Keep browsing', '図鑑に入りました。デッキにも入れられます。': 'Added to your collection. You can put it in your deck.', '🏅 のこり': '🏅 Left:',
    '対戦に勝つと、メダルがもらえます。ためたメダルは、交換所で好きな SSSR・SSR と交換できます。': 'Win battles to earn medals. Trade saved medals for any SSSR or SSR at the Exchange.',
    '勝つと': 'Win', '決まり': 'Rule', 'コンピューター（下・同じ強さ）': 'Computer (weaker / equal)', 'コンピューター（少し上）': 'Computer (a bit stronger)', 'コンピューター（強敵）': 'Computer (Boss)',
    '今日のごほうびの回数の中だけ': 'Only within today’s win rewards', '同じ': 'Same', '留守番デッキに挑む': 'Challenge an away deck', '自分の留守番デッキが勝つ': 'Your away deck wins', '対人（リアルタイム）': 'PvP (real time)',
    'これまでにもらった合計': 'Total earned:', '枚／交換に使った合計': '· Total spent:',
    '🏅 練習の試合では、メダルは出ません': '🏅 No medals in practice matches',
    'メダル 300枚': '300 Medals', 'メダル 500枚': '500 Medals', 'メダル 2000枚': '2,000 Medals',
    '称号「海外デビュー」': 'Title “Overseas Debut”', '称号「ワールドツアー」': 'Title “World Tour”', '称号「世界のスター」': 'Title “World Star”', '称号「生きる伝説」': 'Title “Living Legend”', '称号「世界の頂点」': 'Title “Top of the World”',
    '🌏 海外デビュー': '🌏 Overseas Debut', '🌏 ワールドツアー': '🌏 World Tour', '🌏 世界のスター': '🌏 World Star', '🌏 生きる伝説': '🌏 Living Legend', '🌏 世界の頂点': '🌏 Top of the World',
    // ---- 札の面（card.js）----
    // ---- 太字などで分かれた文のかけら ----
    '🏆 これまで': '🏆 Total', '勝　強敵に': 'W · vs Boss', '勝　少し上の相手に': 'W · vs stronger', '勝　3タテ': 'W · Sweeps',
    'この会場での決まり：デッキの重さの上限': 'Rules here: weight limit', 'つ　勝ちのごほうび 1日': '· Win rewards/day',
    '勝ちました！': 'I beat', '負けました…次は勝つ！': 'I lost to', '引き分けでした': 'I drew with',      // シェアの文（{z} {x}…）
    'お題 絆': 'Theme · Bond', 'お題絆': 'Theme · Bond', '5枚以上そろった歌手': 'Artists with 5+ cards', '人　／　ぜんぶ集めた歌手': '· Completed', 'あと': '', '日で': 'more days:', 'が1枚': 'card', '枚　／　重さは あと': 'more cards · weight left:', '次は': 'Next:', '（ファン あと': '(',
    '人）で、重さの合計が': 'more fans) raises the weight limit to', 'までになります': '', '5枚・重さの合計は': '5 cards · weight up to', '人。': 'more fans.',
    'いまのデッキは、あと': 'Your deck can take', 'だけ重い札を入れられます。': 'more weight.',
    'おまかせは、押すたびにちがうおすすめが出ます（1回目がいちばん強い）。上の札を押すと「推し」「固定」「外す」を選べます。推し・固定の': 'Auto gives a different pick each tap (the first is strongest). Tap a card above to set Oshi, Lock or Remove. Your Oshi/locked',
    '・ステージを': '· Whoever takes ', '2つ取った方の勝ち': '2 stages wins', 'です。昼が引き分け・夕方を取られても、夜を取って合計で上回れば勝てます。': '. Even with a Day draw and a lost Evening, you can win by taking Night and leading on total.',
    '時は、負けが決まります。のこりの札は自動で出して、すぐ結果へ進みます（負けた時にもらえるファンと参加のカードは、取ったステージの数では変わりません）。': ', you lose. Remaining cards are played automatically and you go to the results (fans and the consolation card don’t depend on stages taken).',
    'YouTubeで見る': 'Watch on YouTube', 'MVを見る': 'Watch MV', '♪ 押すと聴けます': '♪ Tap to listen', '公式サイト': 'Official site',
    '♪ ヒットチャート': '♪ HIT CHART', '第3位': 'No. 3', '第2位': 'No. 2', '第1位': 'No. 1', '画面を押すと飛ばせます': 'Tap to skip',      // 12/23: SSSR が出た時のランキング板
    // 12/23: 必殺技（試し版・?sk=1 の時だけ出る）
    '試し版の間は、ランキングと対人戦には記録しません。': 'While this is a trial, results are not sent to rankings or online matches.',
    // SSSR の専用の技の名前
    '夜のとばりの手まねき': 'Beckoning Hand of Nightfall', '鉄の花ふぶき': 'Iron Petal Storm', 'ハーブの香りの追い風': 'Herb-Scented Tailwind', '満月のスポットライト': 'Full Moon Spotlight', '本音のひとこと': 'One Honest Word',
    '夜空へのつれさり': 'Night Sky Abduction', '冬ごもりの雪がこい': 'Winter Snow Fence', '水の都のにわか雨': 'Water City Shower', '窓辺の鉢植えの気品': 'Windowsill Grace', 'もやにとけるハミング': 'Misty Hum', 'お茶の間の大合唱': 'Living Room Sing-Along', '里ごころの大合唱': 'Homesick Chorus', 'しぶい男の受け流し': 'Cool Brush-Off', '風きる車輪に紙テープ': 'Streamers on Rolling Wheels', 'アンコールの灯りの波': 'Encore Lights', '名もなき職人の灯': 'Light of Unsung Craftsmen', '川霧のかけおち': 'Misty Elopement', 'はじける青春コール': 'Bursting Youth Call', '海をわたるファンの波': 'Fan Wave Across the Sea', '渚のおとなの余裕': 'Seaside Cool', 'となりどうしの大合唱': 'Side-by-Side Sing-Along', '青天のへきれき': 'Bolt from the Blue', '爆音ギターの夕立': 'Guitar Downpour', '反撃のおたけび': 'Counter Roar', '門出のライスシャワー': 'Rice Shower', '全速力の心どろぼう': 'Speeding Heart Thief', 'なつかしい顔なじみ': 'Old Familiar Faces', '胸をはって受けとめる': 'Head Held High', '世紀をまたぐ恋うた': 'Millennium Love Song', '十人十色のハーモニー': 'Colorful Harmony', '道ならぬ恋のささやき': 'Forbidden Whisper', '大変身に黄色い声援': 'Cheers for the Makeover', '春の駅のやさしい盾': 'Gentle Station Shield', 'うす紅の紙ふぶき': 'Blush Confetti', '泥だらけのスクラム': 'Muddy Scrum', 'ぬけがけ大作戦': 'Head Start Heist', '視線ひとりじめダンス': 'All Eyes Dance', '降りそそぐ重低音': 'Bass Rain', '変わり身どろん': 'Vanishing Swap', 'きらめくウインク返し': 'Dazzling Wink Back', '朝焼けの別れ道': 'Sunrise Farewell', '早口マシンガン': 'Rapid-Fire Rap', '口コミの人なだれ': 'Viral Stampede', 'デビューの日の大声援': 'Debut Day Cheers', '天までのびる歌声': 'Sky-High Voice', '教会ピアノのそよ風': 'Chapel Piano Breeze', '六分間の大歌劇': 'Six-Minute Opera', '泣きのギターの手招き': 'Beckoning Guitars', '色あせない弦の調べ': 'Timeless Strings', 'ミラーボールの夜': 'Mirror Ball Night', '白いピアノの祈りの盾': 'Prayer Shield of the White Piano', 'スタジアムの大合唱': 'Stadium Sing-Along', '皮肉まじりのひやかし': 'Wry Heckle', '紫の衝撃波': 'Purple Shockwave', 'がけっぷちの押し返し': 'Cliff-Edge Pushback', '森の騎士の盾': 'Forest Knight\'s Shield', 'さよならの四重唱': 'Farewell Quartet', '校庭の大ブーイング': 'Schoolyard Boos', 'しずかに高まる光': 'Quietly Rising Light', '木琴リズムのさそい': 'Marimba Lure', '歌姫の逆風がえし': 'Diva\'s Headwind Reversal', '留守番電話でかわす': 'Voicemail Dodge', '幕ぎわの二重唱': 'Curtain Call Duet', '光のごきげんステップ': 'Happy Steps of Light', '電子音のどしゃ降り': 'Electro Downpour', 'おすそ分けのシャワー': 'Giveaway Shower',
    '必殺': 'SP', '試し版': 'trial', 'よける': 'Dodge', '半分にする': 'Halve', 'はね返す': 'Reflect', 'よけた！': 'Dodged!', 'はね返した！': 'Reflected!',
    'あなたの必殺技': 'Your Special', '相手の必殺技': "Opponent's Special", 'あなたの守り': 'Your Guard', '相手の守り': "Opponent's Guard", '押すと飛ばせます': 'Tap to skip',
    '⏩ 演出を短くする': '⏩ Shorten effects', '✅ 演出を短くしています': '✅ Effects shortened',
    '親衛隊コール': 'Fan Squad Chant', '親衛隊の大コール': 'Fan Squad Roar', '親衛隊の総立ち': 'Fan Squad Ovation', '古参ファンの底力': 'Old Guard Grit', '古参ファンの意地': 'Old Guard Pride', '古参ファンの魂': 'Old Guard Soul',
    '大御所あらわる': 'Enter the Legend', '大御所の風格': "Legend's Aura", 'ラストコンサート': 'Farewell Concert', '伝説のラスト公演': 'Legendary Final Show',
    'ペンライトの海': 'Sea of Glow Sticks', 'ペンライトの大海原': 'Ocean of Glow Sticks', 'ペンライトの銀河': 'Galaxy of Glow Sticks', '紙テープの雨': 'Streamer Rain', '紙テープの嵐': 'Streamer Storm', '紙テープの大吹雪': 'Streamer Blizzard',
    '国民的大合唱': 'Nationwide Sing-Along', 'ヤジ': 'Heckle', '大ヤジ': 'Big Heckle', '怒号の嵐': 'Storm of Jeers', 'ゲリラ豪雨': 'Sudden Downpour', '記録的ゲリラ豪雨': 'Record Downpour',
    '推し変': 'Fave Switch', '電撃の推し変': 'Shock Fave Switch', '運命の推し変': 'Fated Fave Switch', 'ファンの大移動': 'Fan Exodus', 'ファンの民族大移動': 'Great Fan Migration',
    'どこ吹く風': 'Unbothered', '鉄壁の親衛隊': 'Iron Wall Squad', '神対応': 'Godly Fan Service',
    'この札を出したステージの、自分の合計が上がります。': 'Raises your total on the stage where this card is played. ',
    'ファンみんなで盛り上げて、この札を出したステージの、自分の合計が上がります。': 'The whole crowd joins in: raises your total on the stage where this card is played. ',
    'この札を出したステージの、相手の合計を下げます（0より下にはなりません）。': "Lowers the opponent's total on the stage where this card is played (never below 0). ",
    'この札を出したステージで、相手の合計からうばって、自分の合計に足します。': "Steals from the opponent's total on this stage and adds it to yours. ",
    '守りの技。このステージに相手の「下げる・うばう」が来た時に、無かった事にします。': 'Guard move. Cancels an opposing Lower / Steal move aimed at this stage. ',
    '守りの技。このステージに相手の「下げる・うばう」が来た時に、半分にします。': 'Guard move. Halves an opposing Lower / Steal move aimed at this stage. ',
    '守りの技。このステージに相手の「下げる・うばう」が来た時に、そのまま相手に返します。': 'Guard move. Sends an opposing Lower / Steal move straight back. ',
    '相手の技が来た時に抽選します。': "Rolled when the opponent's move arrives. ", '札をめくった時に抽選します。': 'Rolled when the card is revealed. ',
    '1つのステージで出るのは、1人1回までです。同じ札を重ねるほど、出やすく・強くなります。': 'One move per player per stage. The more copies you stack, the more often and the harder it hits.',
    'プチリリの歌詞のページを、新しいタブで開きます': 'Opens the lyrics page on PetitLyrics (a Japanese site) in a new tab', 'プチリリの検索の一覧を、新しいタブで開きます': 'Opens PetitLyrics search results (a Japanese site) in a new tab',
    // 12/24 遊び方（かんたん・くわしく）に足した説明
    '交換所': 'Exchange', '対戦でためたメダルを、好きなカードと交換する所。': 'Trade the medals you earn in battles for cards you want.', '遊んでいると出てくる物': 'Things you will meet as you play',
    '会場ランク': 'Venue rank', 'メダル': 'Medals', '歌詞カード': 'Lyrics', '必殺技': 'Special moves', '必殺技（試し版）': 'Special moves (trial)', '守りの技': 'Guard moves',
    '対戦に勝った時と、会場が上がった時にもらえます。「交換所」で、好きなカードと交換できます。': 'You get them for winning battles and for moving up a venue. Trade them for cards you want at the Exchange.',
    'これまでに上がった会場の分を、まとめて受け取りました': 'Medals for the venues you had already reached',
    'カードを押して大きく開くと、下に「歌詞カードを表示する」のボタンが出ます。': 'Tap a card to open it large, and a “Show lyrics” button appears below it.',
    '強いカード（SR より上）を出すと、ときどき必殺技が出て、人気の合計が変わります。押すボタンはありません（試し版）。': 'Strong cards (SR and above) sometimes fire a special move that changes the popularity totals. There is no button to press (trial).',
    '会場ランクとファン': 'Venue rank and fans', 'メダルと交換所': 'Medals and the Exchange',
    '・対戦するとファンが増えます。勝つと多く、負け・引き分けでも少し増えます。強い相手に勝つほど多く増えます。': '• Battles bring you fans: many for a win, a few even for a loss or draw, and more for beating stronger opponents.',
    '・会場が上がるたびに、パックが1つもらえます。会場によっては、毎日のパックの数・勝ちのごほうびの回数・推しの歌手の出やすさも増えます。': '• Each new venue gives you one pack. Some venues also raise your daily packs, daily win rewards, or the odds for your favorite artist.',
    '・対戦に勝つと、メダルがもらえます（人との対戦は、負け・引き分けでももらえます）。会場が上がった時にも、もらえます。': '• You earn medals by winning battles (in matches against real players, even a loss or draw earns some), and each time you move up a venue.',
    '・すでに持っているカードと交換すると、重ねが1つ進みます（最大まで重ねたカードは交換できません）。': '• Trading for a card you already own adds one copy to its stack (fully stacked cards cannot be traded for).',
    '🏅 メダルのもらい方（枚数の表）': '🏅 How to earn medals (table)',
    '今日の1問': 'Today’s Quiz', '🎵 今日の1問': '🎵 Today’s Quiz', '🏅 メダルがもらえる': '🏅 Earn medals', '▶ 答える': '▶ Answer', '答えを見る': 'See answer', '○ 正解！': '○ Correct!', '× ざんねん': '× Not quite', '× おしい！': '× So close!',
    'メダルがもらえる': 'Earn medals', '○ 正解・答えを見る': '○ Correct · see answer', '× ざんねん・答えを見る': '× Missed · see answer',
    'この曲は、何年の歌？': 'What year is this song from?', '答えられるのは、1日1回です。': 'One answer a day.', '参加賞': 'Thanks for playing', '正解は': 'Answer:',
    'このカードを開く（歌が聴けます）': 'Open this card (listen to the song)', 'このカードは、まだ持っていません。パックから出ます。': 'You don’t own this card yet. It comes from packs.', '明日は、新しい問題が出ます。': 'A new question comes tomorrow.',
    'パックの面に、毎日1問のクイズが出ます。答えると、メダルがもらえます。': 'A daily one-question quiz on the Packs screen. Answer it to earn medals.', '今日の1問（毎日のクイズ）': 'Today’s Quiz (daily)',
    '・パックの面の「🎵 今日の1問」を押すと、曲名と歌手名が出ます。その曲が何年の歌かを、3つの年から1つえらびます。': '• Tap “🎵 Today’s Quiz” on the Packs screen to see a song title and artist. Pick the song’s year from three choices.',
    '・答えた後に、正解の年と、その曲のカード・紹介が出ます。': '• After you answer, you see the correct year, the song’s card and its story.',
    '・答えられるのは1日1回です。問題は毎日かわります（その日は、みんな同じ問題です）。': '• One answer a day. The question changes daily (everyone gets the same one that day).',
    '🎁 ごほうびの袋を1つえらんでね': '🎁 Pick one reward bag', '💗 あなた好み': '💗 Your taste', '🌏 いろいろ': '🌏 Anything', 'レア度の出やすさは、どちらも同じです': 'Both bags have the same rarity odds', 'もう1つの袋：': 'Other bag: ',
    '🎁 ごほうびのカードを受け取りました': '🎁 Your reward card was delivered', 'ごほうび': 'Rewards', '対戦に勝つと、袋が2つ出ます。好きな方を1つえらぶと、カードが1枚もらえます。': 'Win a battle and two bags appear. Pick one to get a card.',
    '勝った時のごほうび（2つの袋）': 'Win rewards (two bags)', '・対戦に勝つと、ごほうびの袋が2つ出ます。1つえらぶと、中のカードが1枚もらえます（1日にもらえる回数は、会場で決まります）。': '• Win a battle and two reward bags appear. Pick one to get the card inside (the daily number depends on your venue).',
    '・「💗 あなた好み」は、推しの歌手か、いちばん多く持っている年代のカードが出やすい袋です。「🌏 いろいろ」は、全部のカードから出ます。': '• “💗 Your taste” favors your fave artist or the era you own the most. “🌏 Anything” draws from all cards.',
    '・レア度（SR・SSR・SSSR）の出やすさは、どちらの袋も同じです。えらばなかった袋の中身も、その場で見られます。': '• Rarity odds (SR / SSR / SSSR) are the same for both bags. You also get to see what was in the other bag.',
    '・えらばずに次へ進んだ時は、「あなた好み」の袋のカードが届きます。負けた時の残念賞は、袋は1つです。': '• If you move on without picking, you get the “Your taste” card. The consolation card after a loss comes in a single bag.',
    '🔥 冬休みの強化月間': '🔥 Winter Break Boost', '冬休みの強化月間': 'Winter Break Boost', '会場のメダルは、強化月間でも同じ枚数です。': 'Venue medals stay the same during a boost.',
    '・カードを押して大きく開くと、カードの下に「歌詞カードを表示する」のボタンが出ます。': '• Tap a card to open it large, and a “Show lyrics” button appears below the card.',
    '・押すと、歌詞サイト「プチリリ」の、その曲のページ（曲によっては検索の一覧）が、新しいタブで開きます。': '• It opens that song’s page (or search results, for some songs) on PetitLyrics, a Japanese lyrics site, in a new tab.',
    '・歌詞の権利を守るため、ゲームの中には歌詞を入れていません。': '• To respect lyric rights, the game itself contains no lyrics.',
    '・対戦中は出ません（結果が出た後は出ます）。洋楽は、歌詞のページがある曲にだけ出ます。': '• It is hidden during a battle (it comes back after the result). For Western songs it appears only when a lyrics page exists.',
    '・SR・SSR・SSSR のカードに、1つずつ付いています。カードの表の赤い字が、技の名前と効き目です。': '• Every SR, SSR and SSSR card has one. The red text on the card front shows its name and effect.',
    '・押すボタンはありません。カードをステージに出して、めくられた時に抽選します。当たると演出が出て、人気の合計が変わります（演出は、押すと飛ばせます）。': '• There is no button to press. When a card you played is revealed, the game rolls for its move. On a hit, an effect plays and the totals change (tap to skip the effect).',
    '・上げる技：そのカードを出したステージの、自分の合計が上がります。': '• Boost: raises your total on the stage where the card was played.',
    '・下げる技：そのステージの、相手の合計を下げます（0より下にはなりません）。': '• Drop: lowers the opponent’s total on that stage (never below 0).',
    '・うばう技：そのステージで、相手の合計からうばって、自分の合計に足します。': '• Steal: takes from the opponent’s total on that stage and adds it to yours.',
    '・守りの技：そのステージに相手の「下げる・うばう」が来た時に抽選して、よける・半分にする・はね返す、のどれかをします（カードごとに決まっています）。': '• Guard: when an opponent’s Drop or Steal hits that stage, it rolls to dodge it, halve it, or reflect it (which one depends on the card).',
    '・出る割合（同じカードを 1枚 → 4枚 持っている時）：': '• Chance to fire (owning 1 → 4 copies of the same card):',
    '・同じカードを重ねるほど、出やすく・強くなります。1つのステージで出るのは、1人1回までです。': '• The more copies you stack, the more often and the harder it hits. Each player can fire at most one move per stage.',
    '・SSSR には、その歌だけの専用の名前が付いています。カードを大きく開くと、下に、そのカードの必殺技のくわしい数字が出ます。': '• Each SSSR has a move name of its own. Open a card large to see the exact numbers for its move below it.',
    '・試し版の間は、ランキングと対人戦には記録しません。': '• During the trial, results are not recorded to the ranking or to matches against real players.',
    '歌詞カードを表示する': 'Show lyrics', '歌詞は、歌詞サイト「プチリリ」を新しいタブで開きます。': 'Lyrics open on PetitLyrics (a Japanese site) in a new tab.',
    '歌詞': 'Lyrics (JP site)', '歌詞を見る': 'Lyrics', '作詞・作曲 うっちーP': 'Words & music: Ucchi-P',      // 12/23: 英語モードでは、開く先が日本語のサイトだと分かるように添える
    'この曲は Apple Music に無いので、試し聞きはできません': 'This song isn’t on Apple Music, so there’s no preview', '初めて引いた日': 'First pulled'
    ,
    // ---- 12/25: 初めての人の道案内 ----
    '案内をやめる': 'Skip guide', 'つぎへ ›': 'Next ›', '「はじめる」を押そう': 'Tap “Start”',
    'まずはここを押して、パックを開けよう': 'Start here: tap to open a pack', '画面を押すと、次の札が出ます': 'Tap the screen for the next card',
    '札を押すと、裏が見られます': 'Tap a card to see its back', '「裏返す」を押すと、曲の紹介が出ます': 'Tap “Flip” to read about the song',
    'ここで曲が聴けます（Apple Music）': 'Listen to the song here (Apple Music)', 'ここで歌詞が見られます': 'See the lyrics here', '「とじる」を押そう': 'Tap “Close”',
    '「デッキを組む」を押そう': 'Tap “Build a deck”', '下の「デッキ」を押そう': 'Tap “Deck” below', 'おまかせを押すと、5枚が並びます': 'Tap Auto to line up 5 cards',
    '下の「対戦」を押そう': 'Tap “Battle” below', 'まずはこの相手と戦ってみよう': 'Try battling this opponent first', 'ステージを2つ取った方の勝ち': 'Take 2 stages to win',
    '「おまかせ」を押すと、札と置き場所が決まります': 'Tap “Auto” to pick a card and a stage', '「決定」を押して、札を出そう': 'Tap “Confirm” to play the card',
    '袋を1つえらぼう': 'Pick one bag', '「パックへ」を押そう': 'Tap “To packs”', '下の「パック」を押そう': 'Tap “Packs” below',
    'もう1パック開けられます。案内はここまで。あとは自由に遊んでね': 'You can open another pack. That’s the end of the guide — have fun!',
    '案内はここまで。あとは自由に遊んでね': 'That’s the end of the guide — have fun!'
  };

  // ---------- 数字や名前が入る形（テンプレート）。{n}{m}{k}{v} は数字、それ以外はなんでも ----------
  // 入った名前は「辞書にそのままある時だけ」英語にする（曲名・歌手名は変えない）
  var TPL = [
    // 12/24 遊び方に足した説明（数字入り）
    ['対戦するとファンが増えて、ライブの会場が大きくなっていきます（全部で{n}）。', 'Battles bring you fans, and your live venue keeps growing ({n} venues in all).'],
    ['・ファンが決まった数になると、会場が1つ上がります。会場は全部で {n} あります。', '• When your fans reach a set number, you move up one venue. There are {n} venues in all.'],
    ['・デッキの重さの上限は {n} から始まり、会場が上がると増えます：', '• The deck weight limit starts at {n} and grows as you move up:'],
    ['・会場が上がるたびに、メダルももらえます（{n}〜{m} 枚。大きい会場ほど多い）。', '• Each step up also gives medals ({n}–{m}; bigger venues give more).'], ['🏅 メダル {n} 枚', '🏅 {n} medals'],
    ['・会場ランク {n} から上（海外の会場）では、上がるたびにメダルももらえます。', '• From venue rank {n} up (overseas venues), each step up also gives medals.'],
    ['・下の「交換所」で、好きなカードと交換できます。SSSR は {n} 枚、SSR は {m} 枚です。', '• Trade them at the Exchange below for cards you want: {n} medals for an SSSR, {m} for an SSR.'],
    ['・毎週の新カードは、NEW の {n} 日が終わってから交換できます。季節の限定カードは交換できません。', '• Weekly new cards can be traded for after their {n} NEW days. Seasonal limited cards cannot.'],
    // 12/23: 必殺技（試し版）。上にある物から先に当てるので、長い形を先に書く
    ['必殺技「{x}」', 'Special: {x}'], ['{n}枚目（限定盤）', 'Copy {n} (Limited)'], ['{n}枚目', 'Copy {n}'], ['相手−{n}', 'Foe −{n}'], ['{n} うばう', 'Steal {n}'], ['{n}うばう', 'Steal {n}'],
    ['あなたの {x} の合計 −{n}（{y}の「{z}」で半分）', "Your {x} total −{n} (halved by {y}: {z})"], ['相手の {x} の合計 −{n}（{y}の「{z}」で半分）', "Opponent's {x} total −{n} (halved by {y}: {z})"],
    ['あなたから {n} うばった（{y}の「{z}」で半分）', 'Stole {n} from you (halved by {y}: {z})'], ['相手から {n} うばった（{y}の「{z}」で半分）', 'Stole {n} from the opponent (halved by {y}: {z})'],
    ['あなたの {x} の合計 +{n}', 'Your {x} total +{n}'], ['相手の {x} の合計 +{n}', "Opponent's {x} total +{n}"], ['あなたの {x} の合計 −{n}', 'Your {x} total −{n}'], ['相手の {x} の合計 −{n}', "Opponent's {x} total −{n}"],
    ['あなたから {n} うばった', 'Stole {n} from you'], ['相手から {n} うばった', 'Stole {n} from the opponent'],
    ['{y}の「{z}」で、何も起きなかった', '{y}: {z} — nothing happened'], ['{y}の「{z}」で、{w}に {n} うばい返し', '{y}: {z} — steals {n} back from {w}'], ['{y}の「{z}」で、{w}に −{n}', '{y}: {z} — −{n} back to {w}'],
    // 特性・お題（traits.js）。最後が「人気+{v}」の形は、数字が <em> で分かれた時の前半も自動で登録する
    ['1ターン目に出すと人気+{v}', 'Played on turn 1: Pop +{v}'],
    ['だれもいないステージに出すと人気+{v}', 'Played on an empty stage: Pop +{v}'],
    ['出したあと毎ターン人気+{v}', 'After played: Pop +{v} every turn'],
    ['、そのあと毎ターン人気+{v}', ', then Pop +{v} every turn'],
    ['最後のターンに出すと人気+{v}', 'Played on the last turn: Pop +{v}'],
    ['負けているステージに出すと人気+{v}', 'Played on a stage you’re losing: Pop +{v}'],
    ['同じステージに仲間がいると人気+{v}', 'With an ally on the same stage: Pop +{v}'],
    ['ステージに自分1枚だけなら人気+{v}', 'If it’s your only card on the stage: Pop +{v}'],
    ['同じステージの仲間ぜんぶ人気+{v}', 'All allies on this stage: Pop +{v}'],
    ['ぶつかった相手の札の人気−{v}', 'Clashing enemy card: Pop −{v}'],
    ['夜の部に出すと人気+{v}', 'Played on the Night Stage: Pop +{v}'],
    ['昼の部に出すと人気+{v}', 'Played on the Day Stage: Pop +{v}'],
    ['このステージが同点なら自分の勝ち。人気+{v}', 'Wins this stage on a tie. Pop +{v}'],
    ['このステージの仲間ぜんぶ人気+{v}', 'All allies on this stage: Pop +{v}'],
    ['ステージを先に取られていたら人気+{v}', 'If the opponent took a stage first: Pop +{v}'],
    ['負けたまま終わりそうな時、人気+{v}', 'If about to end on a loss: Pop +{v}'],
    ['ぶつかって相性で負けた時、逆に人気+{v}', 'If it loses a clash, instead Pop +{v}'],
    ['場にある同じ年の自分の札1枚ごとに人気+{v}', 'Per your same-year card in play: Pop +{v}'],
    ['夕方・夜の部に出すと人気+{v}', 'Played on the Evening or Night Stage: Pop +{v}'],
    ['「{w}」の札は人気+{v}', '“{w}” cards: Pop +{v}'],
    ['N と R の札は人気+{v}', 'N and R cards: Pop +{v}'],
    ['重さ3以上の札は人気+{v}', 'Weight 3+ cards: Pop +{v}'],
    ['{n}年までの札は人気+{v}', 'Cards up to {n}: Pop +{v}'],
    ['{n}〜{m}年の札は人気+{v}', 'Cards from {n}–{m}: Pop +{v}'],
    ['{n}年からの札は人気+{v}', 'Cards from {n} on: Pop +{v}'],
    ['の札は人気+{v}', 'cards: Pop +{v}'],
    ['札の枚数が多い方に+{v}', 'Side with more cards: +{v}'],
    ['1枚だけ置いた方に+{v}', 'Side with just 1 card: +{v}'],
    ['年がちがう札1枚ごとに+{v}', 'Per card from a different year: +{v}'],
    ['このステージの絆は{v}倍', 'Bonds on this stage ×{v}'],
    // 絆の名前・内訳（engine.js / ai.js）
    ['絆 同期 {n}', 'Bond: Same Class {n}'], ['絆 同じ年 {n}', 'Bond: Same Year {n}'], ['絆 ベストヒット{n}', 'Bond: Best Hits {n}'],
    ['ベストヒット{n}', 'Best Hits {n}'], ['絆 {w}', 'Bond: {w}'],
    ['相手（{x}）のデッキ　🔓 隠れていた2枚も見せます', 'Opponent ({x})’s deck — 🔓 showing the 2 hidden cards too'],
    ['🏠 あなたの留守番デッキ（デッキの「3 🏠 留守番」・5枚そろうまでは、いちばん強いデッキ）の成績　', '🏠 Your away deck (slot “3 🏠 Away”; your strongest deck until it has 5 cards) record: '],
    // 新カードの出る確率（12/10 夕方）
    ['🆕 今週の新カードが出る確率：1パックに{n}%（SR {m}%・SSR {k}%・SSSR {v}%）', '🆕 Chance of this week’s new cards: {n}% per pack (SR {m}% · SSR {k}% · SSSR {v}%)'],
    ['🆕 今週の新カードが出る確率：1パックに{n}%（SR {m}%・SSR {k}%・SSSR {v}%）。NEW の14日の間は、どのパックでも2枚目が替わります（その週に無いレア度の時は、1つ下の札）。', '🆕 Chance of this week’s new cards: {n}% per pack (SR {m}% · SSR {k}% · SSSR {v}%). For the 14 NEW days, the 2nd card of any pack can be swapped (if the week has no card of that rarity, you get the next lower one).'],
    ['どのパックからも出やすい：1パックに{n}%（SR {m}%・SSR {k}%・SSSR {v}%）', 'Boosted in every pack: {n}% per pack (SR {m}% · SSR {k}% · SSSR {v}%)'],
    ['📅 {x}〜{y}（14日間）', '📅 {x}–{y} (14 days)'], ['📅 {x}から', '📅 From {x}'],
    ['ふつうの確率にもどる：{x}のパックとミックスだけ（1枚ごとの確率は、札の下）', 'Back to normal rates: only the {x} pack and Mix (per-card chance below each card)'],
    ['{x}から 1パック約{n}%', 'From {x}: ~{n}% per pack'], ['ミックス 約{n}%', 'Mix: ~{n}%'],
    // 新カードの窓（12/10 夜）
    ['⏰ 今だけ！{x}まで', '⏰ Limited time! Until {x}'], ['1パックに{n}%で出る', '{n}% chance per pack'],
    ['SR {m}%・SSR {k}%・SSSR {v}%', 'SR {m}% · SSR {k}% · SSSR {v}%'],
    ['{x}からは出にくくなります', 'Harder to get from {x}'], ['（{x}パックで約{n}%）', '({x} pack: ~{n}%)'],
    ['いまは ふつうの確率です（{x}のパックとミックスだけ）', 'Normal rates now (only the {x} pack and Mix)'],
    ['{x}からのミックスでは1枚約{n}%。その週に無いレア度の時は、1つ下の札。持っている札はずっと使えます。', 'From {x}, each card is ~{n}% per Mix pack. If the week has no card of the rolled rarity, you get the next lower one. Cards you own are yours forever.'],
    ['{x}からのミックスでは1枚約{y}。その週に無いレア度の時は、1つ下の札。持っている札はずっと使えます。', 'From {x}, each card is ~{y} per Mix pack. If the week has no card of the rolled rarity, you get the next lower one. Cards you own are yours forever.'],
    // 季節の限定カード（12/10）
    ['🎄 {n} クリスマス限定', '🎄 {n} Christmas Limited'], ['🎍 {n} お正月限定', '🎍 {n} New Year Limited'],
    ['🎄 {n} クリスマス版', '🎄 {n} Christmas edition'], ['🎍 {n} お正月版', '🎍 {n} New Year edition'],
    ['{n} クリスマス版', '{n} Christmas edition'], ['{n} お正月版', '{n} New Year edition'],
    ['{n} クリスマス限定カード', '{n} Christmas Limited Cards'], ['{n} お正月限定カード', '{n} New Year Limited Cards'],
    ['🎄 クリスマス限定！ 人気+{n}', '🎄 Christmas Limited! Pop +{n}'], ['🎍 お正月限定！ 人気+{n}', '🎍 New Year Limited! Pop +{n}'],
    ['🎄 クリスマス限定カード 出現中（{x}まで）', '🎄 Christmas limited cards — until {x}'], ['🎍 お正月限定カード 出現中（{x}まで）', '🎍 New Year limited cards — until {x}'],
    ['出現中（{x}まで・あと {n} 日）', 'Available until {x} · {n} days left'], ['出現中（{x}まで・今日まで！）', 'Available until {x} · last day!'],
    ['出現中（{x}まで）', 'Available until {x}'], ['{x}から出現', 'From {x}'], ['もう出ません（{x}〜{y}）', 'No longer drops ({x}–{y})'],
    ['あと {n} 日', '{n} days left'], ['（限定 +{n}）', '(Limited +{n})'],
    ['まだ持っていない札です。{x}の間（{y}まで）、パックから出ます。', 'You don’t own this card yet. It drops from packs during {x} (until {y}).'],
    ['まだ持っていない札です。{x}から、パックから出ます。', 'You don’t own this card yet. It drops from packs from {x}.'],
    ['{a} {b}の間（{c}まで）は、どのパックでも3枚目が {n}% で限定カードに替わります（約3パックに1回）。', '{a} During {b} (until {c}), the 3rd card of any pack becomes a limited card {n}% of the time (about 1 in 3 packs).'],
    ['同じ歌手「{x}」', 'Same artist: {x}'], ['同じ年「{n}年」', 'Same year: {n}'], ['称号「{w}」', 'Honor: {w}'], ['歌手「{x}」', 'Artist “{x}”'],
    // パック・プレゼント
    ['遊んだ日 {n}日目のプレゼント', 'Day {n} gift'], ['第{n}弾', 'VOL.{n}'], ['{n}弾', '{n}'],
    ['あと{n}回で限定盤', '{n} more to Limited Edition'], ['人気+{n}', 'Pop +{n}'],
    ['重ね {n}／3　{x}', 'Stack {n}/3 · {x}'], ['重ね {n}／3', 'Stack {n}/3'], ['重ね{n}', 'Stack {n}'],
    ['{n}／{m}　画面を押すと次へ', '{n}/{m} · Tap to continue'], ['重なった！ 重ね {n}', 'Stacked! Stack {n}'],
    ['絆ができました：同じ歌手「{x}」', 'New bond: same artist {x}'], ['同じステージに出すと人気+{n}', 'Same stage: Pop +{n}'],
    ['同じパックをもう1つ開ける（あと{n}）', 'Open the same pack again ({n} left)'],
    ['🎁 次のパックの5枚目は {a}（{b}）', '🎁 Next pack’s 5th card: {a} ({b})'],
    ['このパックで出るカードを見る（{n}枚）', 'Cards in this pack ({n})'], ['{x} で出るカード', '{x} — cards'],
    ['今日はあと {n} パック', '{n} packs left today'],
    // 図鑑・札の説明
    ['同じ年（{n}年）の札：{m}枚', 'Same year ({n}): {m} cards'], ['同じ年（{n}年）の札：', 'Same year ({n}): '],
    ['{a} は 1〜4枚目で {n}%・5枚目で {m}%', '{a}: {n}% for cards 1–4, {m}% for card 5'],
    ['持っています（重ね {n}／3）', 'Owned (Stack {n}/3)'], ['つづきを見る（あと {n} 枚）', 'Show more ({n} left)'],
    ['いま：{x} だけ', 'Showing: {x} only'], ['しぼりこむ {x}', 'Filter {x}'],
    ['持っている札 {n}／{m}。どのパックを開けても、4枚目が {k}% でこの歌手の札になります。', 'Owned {n}/{m}. In any pack, card 4 is this artist {k}% of the time.'],
    ['決めると、どのパックを開けても、4枚目が {n}% でその歌手の札になります。5枚そろえて「推しの5枚」をねらえます。', 'Once chosen, card 4 of any pack is that artist {n}% of the time. Collect 5 to aim for “Oshi Five”.'],
    ['決めた歌手の札が、パックの4枚目に {n}% で出ます（どのパックを開けても）。いつでも変えられます。名前の横は「持っている札／ぜんぶの札」。', 'Your chosen artist appears as card 4 {n}% of the time (in any pack). Change anytime. Next to each name: owned / total.'],
    ['5枚目は R 以上。「推しの歌手」を決めると、4枚目が {n}% でその歌手の札。10パックごとに SSR 以上が1枚。同じ札は3回まで重なって少し強くなります。', 'Card 5 is R or better. With an oshi artist, card 4 is that artist {n}% of the time. Every 10 packs: 1 SSR+. Duplicates stack up to 3 times and get a bit stronger.'],
    ['ぜんぶで {n} 枚。', '{n} cards in total. '], ['2枚で 人気+{n}', '2 cards: Pop +{n}'],
    ['持っている {n} 枚／合計 {m} 枚', 'Owned {n} / {m} total'],
    ['「{x}」の札', '“{x}” cards'], ['「{x}」と同じ言葉の札', 'Cards sharing tags with “{x}”'], ['「{x}」の絆', 'Bonds of “{x}”'],
    ['で効く言葉です（お題が「{x}」のステージに出すと、点数が上がります）。', ' theme (play it on a stage with the theme “{x}” to score more).'],
    ['裏の「{a}」は、表の「{b}」と同じです。', '“{a}” on the back is the same as “{b}” on the front.'],
    ['{n}年', '{n}'], ['{n}年代', '{n}s'], ['{n}／{m}枚', '{n}/{m} cards'], ['{n}枚', '{n} cards'], ['+{n}枚', '+{n} cards'],
    // 12/23 メダルと交換所
    ['{n} 枚　札を押すと、交換の確認が開きます。', '{n} cards — tap a card to trade.'], ['あと {n} 枚', '{n} more'], ['🏅 {n} 枚', '🏅 {n}'], ['{n} 枚', '{n}'],
    ['持っている・重ね{n}', 'Owned · Stack {n}'], ['いま {n} 枚 → 交換のあと {m} 枚', 'Now {n} → after {m}'], ['いま {n} 枚', 'Now {n}'],
    ['持っている札なので「重ね」になります（重ね {n} → {m}）。重ねるほど、札が強くなります。', 'You own this card, so it will stack (Stack {n} → {m}). Stacking makes it stronger.'],
    ['重ね {n} になりました。', 'Now Stack {n}.'], ['🏅 メダル +{n} 枚', '🏅 Medals +{n}'], ['メダル {n}枚', '{n} Medals'],
    ['🏅 同じ相手とのメダルは、1日{n}試合までです', '🏅 Medals from the same opponent: up to {n} matches a day'], ['🏅 留守番の相手からのメダルは、1日{n}勝分までです', '🏅 Medals from away decks: up to {n} wins a day'],
    ['1日 {n} 勝分まで（今日 {m}）', 'Up to {n} wins a day (today {m})'], ['1勝 {n} 枚', '{n} per win'], ['1日 {n} 枚まで（今日 {m}）', 'Up to {n} a day (today {m})'],
    ['負け・引き分けでも {n} 枚。同じ相手は1日 {m} 試合まで', '{n} even for a loss or draw. Same opponent: up to {m} matches a day'],
    ['正解で 🏅 {n} 枚。外れても参加賞 {m} 枚。', '🏅 {n} for a correct answer, {m} just for playing.'], ['あなたの答え：{n}年', 'Your answer: {n}'],
    ['パックの面の「今日の1問」は、正解で {n} 枚、外れても {m} 枚です（1日1回）。', '“Today’s Quiz” on the Packs screen gives {n} for a correct answer and {m} otherwise (once a day).'],
    ['・正解で、メダルが {n} 枚もらえます。外れても、参加賞の {m} 枚がもらえます。', '• A correct answer earns {n} medals. A miss still earns {m}.'],
    ['対戦のメダル {n}倍', 'Battle medals ×{n}'], ['{n}/{m} まで', 'until {n}/{m}'], ['🔥 {n}倍', '🔥 ×{n}'], ['🔥 3タテで{n}倍', '🔥 Sweep ×{n}'],
    ['下の表は、{n}倍になった後の枚数です。', 'The table shows the amounts after the ×{n} boost.'], ['今回の期間：{n}/{m}〜{k}/{v}', 'This period: {n}/{m} – {k}/{v}'],
    ['・強化月間の間は、対戦でもらえるメダルが {n} 倍になります（会場が上がった時のメダルは、同じ枚数です）。', '• During a boost period, battle medals are ×{n} (venue medals stay the same).'],
    ['3タテ（3つとも取る）は {n} 倍。ごほうびをもらい終わった後の「練習」の試合では、メダルは出ません。会場が上がった時にも、メダルがもらえます。', 'A sweep (all 3 stages) gives ×{n}. No medals in “practice” matches after today’s rewards run out. Moving up a venue also gives medals.'],
    ['あなたのデッキが {n}勝 {m}敗 しました（メダル +{k} 枚）', 'Your deck went {n}W {m}L (Medals +{k})'],
    // デッキ
    ['推し・固定の {n} 枚を入れた、いちばん強い組み合わせ', 'Strongest build with your {n} Oshi/locked cards'],
    ['いちばん強い組み合わせ（絆 {x}）', 'Strongest build (bond: {x})'], ['絆 {x} でそろえた形（世代をまたぐ）', 'Bond build: {x} (across eras)'],
    ['絆 {x} でそろえた形', 'Bond build: {x}'],
    ['おすすめ {n}／{m}：{x}（総合力 {k}）', 'Pick {n}/{m}: {x} (Power {k})'],
    ['いまのデッキは、あと {n} だけ重い札を入れられます。', 'Your deck can take {n} more weight.'],
    ['次は {x}（ファン あと {n} 人）で、重さの合計が {m} までになります', 'Next: {x} ({n} more fans) raises the weight limit to {m}'],
    ['5枚・重さの合計は {n} まで', '5 cards · weight up to {n}'], ['総合力 {n}', 'Power {n}'], ['重さ {n}／{m}', 'Weight {n}/{m}'],
    ['同じステージに2枚で+{n}、3枚で+{m}。出したステージぜんぶに+{k}', 'Same stage: 2 cards +{n}, 3 cards +{m}. Every stage played +{k}'],
    ['同じステージに2枚で+{n}、3枚で+{m}', 'Same stage: 2 cards +{n}, 3 cards +{m}'],
    ['Fabas の札を出したステージに人気+{n}', 'Each stage with a Fabas card: Pop +{n}'],
    ['「{x}」：デッキが上限より {n} 軽いので、この1枚の人気+{m}', '“{x}”: deck is {n} under the limit, so this card gets Pop +{m}'],
    ['デッキが上限より {n} 軽いです。上の札を押して「推し」を決めると、その1枚が人気+{m}', 'Your deck is {n} under the limit. Tap a card above and make it your “Oshi” for Pop +{m}'],
    ['推し・固定の {n} 枚は、おまかせで入れ替わりません。', 'Your {n} Oshi/locked card(s) stay when you use Auto.'],
    ['持っている札（{n}）', 'Your cards ({n})'], ['持っている札 {n}／{m}', 'Owned {n}/{m}'],
    ['推し＝デッキの主役に決める1枚（1枚だけ）。①デッキが上限 {n} より軽い分だけ、その1枚の人気が上がります（いまなら +{m}）。②「おまかせで組む」を押しても外れません。', 'Oshi = your deck’s star (just 1 card). ① It gains Pop for every point your deck is under the {n} limit (now +{m}). ② It stays when you use “Auto build”.'],
    ['あと {n} 枚　／　重さは あと {m} まで', '{n} more cards · {m} weight left'], ['重くて入らない札（{n}）', 'Too heavy to add ({n})'],
    ['{n} おはこ', '{n} Main'], ['{n} 🏠 留守番', '{n} 🏠 Away'], ['{n} 作戦{m}', '{n} Plan {m}'],
    // 自分のページ・王冠・会場
    ['会場ランク {n}／{m}　{x}　{k}勝', 'Venue rank {n}/{m} · {x} · {k} W'], ['会場ランク {n}／{m}　ファン {k} 人　{w}勝', 'Venue rank {n}/{m} · {k} fans · {w} W'],
    ['会場ランク {n}／{m}', 'Venue rank {n}/{m}'], ['集めた札 {n} 種類／{m}', 'Collected {n} kinds / {m}'],
    ['あと {n} 種類で「{x}」。', '{n} more kinds for the {x}. '], ['5枚以上そろった歌手 ★ {n} 人　／　ぜんぶ集めた歌手 ◎ {m} 人', 'Artists with 5+ cards ★ {n} · completed ◎ {m}'],
    ['{x} マスター', '{x} Master'], ['ほか {n} 種類', '+{n} more'], ['ほか {n}', '+{n} more'],
    ['🏠 留守番デッキの成績　{n}勝 {m}敗', '🏠 Away deck record {n}W {m}L'], ['{n}勝 {m}敗', '{n}W {m}L'], ['{n}勝 {m}敗 {k}分', '{n}W {m}L {k}D'], ['{n}勝', '{n} W'],
    ['💿 わたしのベストアルバム（{n}曲）', '💿 My Best Album ({n} songs)'], ['💿 ベストアルバム（{n}曲）', '💿 Best Album ({n} songs)'],
    ['自分で選んだ曲 {n}／12。札を押すと大きく見られて、ここから外せます', 'Hand-picked {n}/12. Tap a card to enlarge or remove it'],
    ['ファン {n} 人', '{n} fans'], ['ファン +{n} 人', 'Fans +{n}'], ['いま {n} 人', 'Now {n}'], ['あと {n} 人', '{n} more fans'],
    ['次の会場「{x}」まで あと {n} 人。', '{n} more fans to “{x}”. '], ['会場の道のりを見る（{n}の会場と特典）', 'Venue ladder ({n} venues and perks)'],
    ['🏆 これまで {a} 勝　強敵に {b} 勝　少し上の相手に {c} 勝　3タテ {d} 回', '🏆 Total {a} W · vs Boss {b} W · vs stronger {c} W · Sweeps {d}'],
    ['次の特典：{x}（あと {n} 人）で {y}', 'Next perk: {x} ({n} more fans): {y}'],
    ['{n} 人で上がれます（あと {m} 人）', 'Unlock at {n} fans ({m} more)'], ['ファン {n} 人で上がれます（あと {m} 人）', 'Unlock at {n} fans ({m} more)'],
    ['デッキの重さの上限 {n}', 'Deck weight limit {n}'], ['毎日のパック {n}つ', 'Daily packs {n}'], ['勝ちのごほうび 1日 {n}回', 'Win rewards {n}/day'],
    ['推しの歌手の出やすさ {n}%', 'Oshi artist rate {n}%'], ['記念のカード（{x} 以上）', 'Milestone card ({x}+)'], ['記念のカード「{x}」（{y}）', 'Milestone card “{x}” ({y})'],
    ['この会場での決まり：デッキの重さの上限 {n}　毎日のパック {m}つ　勝ちのごほうび 1日 {k}回', 'Rules here: weight limit {n} · daily packs {m} · win rewards {k}/day'],
    ['{n}つ上がった', '+{n} ranks'], ['{x} へ（{n}／{m}）', 'to {x} ({n}/{m})'], ['パック +{n}', 'Pack +{n}'], ['上がると {x}', 'Rank up: {x}'],
    ['👑 {x} になりました', '👑 {x} earned'], ['集めた札が {n} 種類をこえました。上の王冠を押すと見られます', 'You’ve collected over {n} kinds. Tap the crown at the top to see it'],
    ['いま {n}', 'Now {n}'],
    // ミッション・スタンプ・主役
    ['スタンプ {n} 個目のプレゼント', 'Stamp #{n} gift'], ['今日のパックの5枚目が {x} になります', 'Today’s pack card 5 will be {x}'],
    ['{n}／3', '{n}/3'], ['この歌手の札は、今日の対戦で人気 +{n}（持っている札 {m} 枚）', 'This artist’s cards get Pop +{n} in today’s battles (you own {m})'],
    ['この歌手の札は、今日の対戦で人気 +{n}', 'This artist’s cards get Pop +{n} in today’s battles'],
    ['今日はあと {n} 回', '{n} left today'], ['ファン +{n}', 'Fans +{n}'],
    // 相手を選ぶ・対戦
    ['{x} のデッキ', '{x}’s deck'], ['Fabas の {x}', 'Fabas: {x}'], ['総合力 {n}　（あなた {m}）', 'Power {n} (you {m})'],
    ['ぜんぶ [{a}] の札。あなたのデッキに多い [{b}] に強い', 'All [{a}] cards. Strong against [{b}], common in your deck'],
    ['重さ {n}　人気 {m}', 'Weight {n} · Pop {m}'], ['特性「{x}」：{y}', 'Skill “{x}”: {y}'],
    ['{x} でフェス開始', '{x}: the fest begins'], ['あと{n}ターンで決着', 'Ends in {n} turns'], ['あと{n}ターン', '{n} turns left'],
    ['ターン {n}／{m}', 'Turn {n}/{m}'], ['会場の効き目「{x}」', 'Venue effect “{x}”'], ['きょうの会場の効き目「{x}」', 'Today’s venue effect “{x}”'],
    ['ここに置くと {n}', 'Place here: {n}'], ['あなたの合計 {n} → {m}', 'Your total {n} → {m}'],
    ['{x} を {y} に出す', 'Play {x} on {y}'], ['{x} は {y} に強い', '{x} beats {y}'], ['{x} おわり', '{x} over'],
    ['あなたの勝ち（{n} － {m}）', 'You win ({n} – {m})'], ['相手の勝ち（{n} － {m}）', 'Opponent wins ({n} – {m})'], ['引き分け（{n} － {m}）', 'Draw ({n} – {m})'],
    ['あなたの札が人気+{n}', 'Your card Pop +{n}'], ['相手の札が人気+{n}', 'Opponent’s card Pop +{n}'],
    ['元の人気 {n}', 'Base Pop {n}'], ['{x} のうちわけ', '{x} breakdown'], ['今日のごほうびは あと {n} 回', 'Rewards left today: {n}'], ['今日の残念賞は あと {n} 回', 'Consolation prizes left today: {n}'],
    ['{x} の札が {n} 枚。あと {m} 枚で「推しの5枚」がねらえます。', '{n} {x} cards. {m} more for an “Oshi Five”.'],
    ['取ったステージ　あなた {n} － {m} 相手', 'Stages taken: You {n} – {m} Opponent'], ['（同じ数なので人気の合計 {n} － {m} で決定）', ' (tied, decided by total Pop {n} – {m})'],
    ['いちばん惜しかったのは {x}。あと {n} で取れていました。', 'Closest call: {x}. Just {n} more and you’d have taken it.'],
    ['勝ったわけ：「{x}」が効きました（合わせて +{n}）。', 'Why you won: “{x}” helped (+{n} total).'],
    ['相手（{x}）のデッキ', '{x}’s deck'], ['{n} 位', '#{n}'], ['あなたは {n} 位', 'You are #{n}'], ['{n}位　{x}', '#{n} {x}'],
    ['総合力 {n}　留守番の成績 {m}勝 {k}敗', 'Power {n} · away record {m}W {k}L'],
    ['🏠 あなたの留守番デッキ（いちばん強いデッキが自動で置かれます）の成績　{n}勝 {m}敗', '🏠 Your away deck record (your strongest deck is posted automatically): {n}W {m}L'],
    ['あなたのデッキが {n}勝 {m}敗 しました', 'your deck went {n}W {m}L'],
    ['{x} さんが、いま対戦の画面にいます', '{x} is on the Battle screen now'],
    ['パックの券 {n} 枚と、SSR・SSSR のカードをもらいました', 'Received {n} pack tickets plus SSR and SSSR cards'],
    ['{x} さん（総合力 {n}）から、対戦の申し込みが来ました。', '{x} (Power {n}) challenged you.'],
    ['あと {n} 秒で、自動で断ります', 'Auto-decline in {n} sec'], ['{x} さんの返事を待っています…', 'Waiting for {x} to reply…'],
    ['あと {n} 秒。', '{n} sec left. '], ['かわりに {x} さんのデッキと、留守番ライブで戦います', 'Instead, you’ll battle {x}’s deck as an away live'],
    ['いまのデッキ（総合力 {n}）で戦います。', 'Battling with your current deck (Power {n}).'], ['相手をさがしています…　あと {n} 秒', 'Looking for an opponent… {n} sec left'],
    ['⏱ のこり {n} 秒', '⏱ {n} sec left'], ['のこり {n} 秒', '{n} sec left'],
    ['この人の留守番デッキの成績　{n}勝 {m}敗', 'This player’s away deck record {n}W {m}L'], ['Fabas 公式の留守番デッキ（{x}）', 'Fabas official away deck ({x})'],
    ['🎉 あなたの紹介で、{n}人が始めました！', '🎉 Thanks to you, {n} people started playing!'], ['ごほうびに、パックの券を {n} 枚。', 'Reward: {n} pack tickets. '],
    ['これまでに紹介した人 {n}人（ごほうびは10人まで）', 'Referred so far: {n} (rewards up to 10)'],
    ['パックの券を {n} 枚 もらいました！', 'You got {n} pack tickets!'], ['このコードは期限が切れています（{x} まで）', 'This code has expired (valid until {x})'], ['2台で同じ時に交換した分があるので、あと {x} 枚ぶんは、これからもらうメダルから引かれます。', 'Two devices exchanged at the same time, so the next {x} medals you earn will go toward that.'], ['このコードは、まだ使えません（{x} から）', 'This code is not active yet (starts {x})'],
    ['🎁 パックの券 +{n}', '🎁 Pack ticket +{n}'], ['🏅 メダル +{n} 枚／今日はあと {m} パック開けられます', '🏅 Medals +{n} / {m} packs left to open today'], ['🏅 メダルを {n} 枚 もらいました！', '🏅 You got {n} medals!'], ['今日はあと {n} パック開けられます', '{n} packs left to open today'],
    ['いまは置き場に届いていません（{x}）。電波がもどれば、自動でそろいます。', 'Not reaching the server right now ({x}). It will sync once you are back online.'],
    ['札が {n} 種類ふえました', '{n} new kinds of cards'], ['いま {n} 人・{x}', 'Now {n} fans · {x}'],
    ['{x} の札が出やすくなります', '{x} cards will drop more often'], ['🔊 音 {n}', '🔊 Sound {n}'],
    ['{x}・{y} が決着', '{x} · {y} end'], ['{x} が決着', '{x} ends'], ['戦績　{n}勝 {m}敗 {k}分', 'Record {n}W {m}L {k}D'],
    ['推しフェス おはこカードバトルで {x}（{y}）に{z}（{n}－{m}）\n好きな曲がカードになる、無料のカードゲームです。 #推しフェス', '{z} {x} ({y}) in Oshi Fes ({n}–{m})\nA free card game where your favorite songs become cards. #OshiFes'],
    ['あなた {n} － {m} 相手', 'You {n} – {m} Opponent'], ['総合力 {n}　｜　{x}　｜　#推しフェス', 'Power {n} | {x} | #OshiFes'],
    ['{x}  vs  {y}（{z}）', '{x}  vs  {y} ({z})'],
    ['重さ {n}　人気 {m}　印', 'Weight {n} · Pop {m} · Type'], ['次の会場「{x}」まで あと', 'Next venue “{x}”:'], ['？{n}枚', '? {n}'],
    ['札の左上の数字。5枚で {n} まで', 'Number at top-left. 5 cards up to {n}'],
    ['称号（世代をまたいでそろう・{n}種）', 'Honors (across eras · {n} kinds)'],
    ['同じ歌手（{n}組のうち、絆ができる {m}組）', 'Same artist ({n} groups, {m} ready to bond)'], ['同じ年（{n}組のうち、絆ができる {m}組）', 'Same year ({n} groups, {m} ready to bond)'],
    ['お題が「きずなの広場」のステージでは、絆の点が{n}倍になります。', 'On a stage with the “Bond Plaza” theme, bond points are ×{n}.'],
    ['固定＝「おまかせで組む」を押しても、この札は入れ替わりません（人気は変わりません）。推しと合わせて4枚まで（いま {n} 枚）。', 'Lock = this card stays when you use “Auto build” (Pop unchanged). Up to 4 with Oshi (now {n}).'],
    ['{x}。3つのステージぜんぶで、あなたにも相手にも効きます。ステージごとの「お題」は、これとは別に毎回変わります。', '{x}. It applies on all 3 stages, for both sides. Each stage also has its own theme that changes every battle.'],
    ['同じターンに同じステージへ出すと「ぶつかり」。勝った札の人気が+{n}。', 'Cards played on the same stage in the same turn “clash”. The winner gets Pop +{n}.'],
    ['、勝った札の人気が+{n}。', ', and the winner gets Pop +{n}.'],
    ['時は、最後まで続きます。3つとも取ると「完全勝利（3タテ）」で、ファンが{n}倍になり、ごほうびのカードも良くなります。', ', the match continues to the end. Take all 3 for a “perfect sweep”: fans ×{n} and a better reward card.'],
    ['左上の丸＝重さ（デッキ5枚の合計は{n}まで）。右上の大きい数字＝人気（強さ）。「昭和の名曲」のパックの札は、人気が{m}倍です。その横の印＝種類。下の白い箱＝その札の特性。', 'Top-left circle = weight (5-card deck total up to {n}). Big number top-right = Pop (strength). Cards from the “Showa Classics” pack have Pop ×{m}. The icon next to it = type. The white box below = the card’s skill.'],
    ['種類で「{x}」。{y}', 'more kinds to the {x}. {y}'], ['種類で「{x}」。', 'more kinds to the {x}.'],
    ['🎉 会場が上がって、デッキの重さの上限が {n} → {m} になりました！', '🎉 Venue up! Deck weight limit {n} → {m}!'],
    ['ぜんぶ [{a}] の札。あなたのデッキに多い [{b}] に強い', 'All [{a}] cards — strong against [{b}], your deck’s most common type'],
    ['[{a}] を多くしたデッキなら、逆にこちらが有利', 'A deck heavy on [{a}] turns the tables'],
    ['（同じステージでぶつかると、相手に +{n}）', ' (when they clash on the same stage, the opponent gets +{n})'],
    ['デッキの重さの上限 {n} → {m}', 'Deck weight limit {n} → {m}'], ['毎日のパック {n} → {m}つ', 'Daily packs {n} → {m}'],
    ['勝ちのごほうび 1日 {n} → {m}回', 'Win rewards/day {n} → {m}'], ['推しの歌手の出やすさ {n} → {m}%', 'Oshi artist rate {n} → {m}%'],
    ['（あと {n} 人）で {x}', '({n} more fans): {x}'], ['{n} 人', '{n} fans'], ['★ {x}', '★ {x}'],
    ['{x}決着', '{x} ends'], ['へ（{n}／{m}）', ' ({n}/{m})'], ['もっと見る（あと {n} 枚）', 'Show more ({n} left)'],
    ['取ったステージ　あなた {n} － {m} 相手　（同じ数なので人気の合計 {k} － {v} で決定）', 'Stages taken: You {n} – {m} Opponent (tied, decided by total Pop {k} – {v})'],
    ['{x}：{y}', '{x}: {y}'],
    ['（{x}）', '({x})'], ['{x}　{n}', '{x} {n}'], ['{x}「{y}」', '{x}: {y}']
  ];

  // ---------- 置きかえのしくみ ----------
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  // 毎週の新カードの「わけ」と「週のひとこと」（data/weekly の why_en・weekNote_en・12/10）。無い物は日本語のまま
  (root.WEEKLY || []).forEach(function (w) {
    Object.keys(w.why || {}).forEach(function (id) { if (w.why_en && w.why_en[id]) EN[w.why[id]] = w.why_en[id]; });
    if (w.weekNote && w.weekNote_en) EN[w.weekNote] = w.weekNote_en;
  });
  var TPLC = [];
  TPL.forEach(function (p) {
    var names = [], src = '^' + esc(p[0]).replace(/\\\{(\w)\\\}/g, function (m, k) { names.push(k); return /[nmkv]/.test(k) ? '([-+−]?[\\d,.]+%?)' : '([\\s\\S]+?)'; }) + '$';
    var lit = p[0].split(/\{\w\}/).sort(function (a, b) { return b.length - a.length; })[0];      // 先に indexOf で軽くふるいにかける
    TPLC.push({ re: new RegExp(src), names: names, en: p[1], lit: lit });
    // 「…人気+{v}」の前半だけ（数字が <em> で別になる時）も辞書へ
    var m = /^([\s\S]+?)\+\{v\}$/.exec(p[0]), e = /^([\s\S]+?)\s*\+\{v\}$/.exec(p[1]);
    if (m && e && EN[m[1]] === undefined) EN[m[1]] = e[1] + ' ';
  });
  var cache = {}, done = {};      // done: 英語にした結果。もう一度通っても、そのまま返す（曲名入りの文を2度置きかえない）
  // 曲名・歌手名の一覧（data.js）。これと同じ文字は、部分の置きかえをしない（曲名がこわれないように）
  var NAMES = null;
  function isName(s) {
    if (!NAMES) { NAMES = {}; (root.CARDS || []).forEach(function (c) { NAMES[c.title] = 1; NAMES[c.artist] = 1; if (c.sub) NAMES[c.sub] = 1; }); }
    return NAMES[s] === 1;
  }
  // テンプレートに入った部分: 辞書 → テンプレート → 曲名ならそのまま → 部分の置きかえ
  function capT(v) {
    var c = v.trim(); if (!JP.test(c)) return v;
    if (EN[c] !== undefined) return EN[c];
    if (isName(c)) return c;
    var r = tpl(c); if (r !== null) return r;
    return subst(c);
  }
  function tpl(core) {
    for (var i = 0; i < TPLC.length; i++) {
      var t = TPLC[i]; if (t.lit && core.indexOf(t.lit) < 0) continue;
      var m = t.re.exec(core); if (!m) continue;
      var out = t.en;
      t.names.forEach(function (k, j) { var v = m[j + 1]; out = out.replace('{' + k + '}', /[nmkv]/.test(k) ? v : capT(v)); });
      return out;
    }
    return null;
  }
  // 知っている言葉を部分ごとに置きかえる（長い言葉から）。2文字以上の言葉だけ使う
  // 部分の置きかえに使わない言葉（短くて、曲名や文の中にまぎれやすい・意味が場面で変わる）
  var NOSUB = ['強い', 'に強い', 'から', 'あなた', 'いま', '負け', '勝ち', 'に強く、', 'に弱い。', 'まで', 'あと', 'おわり', '途中', '見方', '置くと', '決着', 'が決着', 'で決着',
    '矢印の先に', 'ほか', '一覧', '空き', 'やめる', 'すべて', '説明', '相手', 'トリ',
    '人。', '日で', 'が1枚', '次は', '日目', 'ぜんぶ', '枚入り'];
  var SUBRE = null;
  function subst(core) {
    if (!SUBRE) {
      // 辞書の言葉と曲名・歌手名を1つの探し方にまとめ、長い方を先に当てる（同じ長さなら辞書が先）。
      // 曲名に当たった所はそのまま守り、辞書に当たった所だけ英語にする
      isName('');
      var ks = Object.keys(EN).filter(function (k) { return (k.length >= 2 || '春夏秋冬'.indexOf(k) >= 0) && JPK.test(k) && EN[k] && NOSUB.indexOf(k) < 0; });
      var nm = Object.keys(NAMES).filter(function (k) { return k.length >= 2 && JPK.test(k) && EN[k] === undefined; });
      SUBRE = new RegExp(ks.map(function (k) { return [k, 0]; }).concat(nm.map(function (k) { return [k, 1]; }))
        .sort(function (a, b) { return b[0].length - a[0].length || a[1] - b[1]; }).map(function (x) { return esc(x[0]); }).join('|'), 'g');
    }
    var keep = [];
    var s = core.replace(SUBRE, function (m) {
      if (EN[m] !== undefined) return ' ' + EN[m].trim() + ' ';
      keep.push(m); return '\u0001' + (keep.length - 1) + '\u0002';      // 曲名・歌手名はそのまま
    });
    s = s.replace(/(\d{4})年/g, '$1');
    if (!JPW.test(s.replace(/\u0001\d+\u0002/g, ''))) s = punct(s);       // 名前が残っていない時だけ記号も英語の形へ
    s = s.replace(/\u0001(\d+)\u0002/g, function (m, i) { return keep[+i]; });
    return tidy(s);
  }
  var PUN = { '（': ' (', '）': ') ', '：': ': ', '、': ', ', '。': '. ', '！': '! ', '？': '? ', '／': '/', '・': ' · ', '「': '“', '」': '”', '『': '“', '』': '”', '　': ' ', '〜': '–', '～': '–', '－': ' – ', '＋': '+', '＝': ' = ', '｜': ' | ' };
  function punct(s) { return s.replace(/[（）：、。！？／・「」『』　〜～－＋＝｜]/g, function (c) { return PUN[c]; }); }
  function tidy(s) { return s.replace(/[  ]{2,}/g, ' ').replace(/ ([,.:;!?)%”’])/g, '$1').replace(/([(“]) /g, '$1').replace(/([+−]) (\d)/g, '$1$2').trim(); }

  // 1つの文字列を英語にする（日本語の時は、そのまま返す）
  function T(s) {
    if (lang !== 'en' || s == null) return s;
    s = String(s);
    if (!JP.test(s)) return s;
    if (cache[s] !== undefined) return cache[s];
    if (done[s]) return s;
    var m = /^([\s　]*)([\s\S]*?)([\s　]*)$/.exec(s), lead = m[1].replace(/　/g, ' '), core = m[2], trail = m[3].replace(/　/g, ' '), r;
    if (EN[core] !== undefined) r = EN[core];
    else if (isName(core)) r = core;      // 曲名・歌手名そのもの
    else if ((r = tpl(core)) === null) r = subst(core);
    r = lead + r + trail; done[r] = 1; done[r.trim()] = 1;
    return (cache[s] = r);
  }

  // ---------- 画面の見張り（英語の時だけ）----------
  // 曲名・歌手名・曲の説明・自由な説明タグは置きかえない（年の「年」だけ取る）
  var SKIP = '.ctt,.cta,.cyr,.ctr,.ctags,.mn,.mar,.ampw,.art,.ma,.jk,.nf b,.nf span,.invu,script,style,textarea,input';
  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  function trText(n) {
    var v = n.nodeValue; if (!v || !JP.test(v)) return;
    var p = n.parentNode;
    if (p && p.closest && p.closest(SKIP)) { var y = v.replace(/(\d{4})年/g, '$1'); if (y !== v) n.nodeValue = y; return; }
    if (/^\s*[●○]/.test(v)) return;      // 「● 曲名」の行（絆の一覧）は曲名なので、そのまま
    var t = T(v); if (t !== v) n.nodeValue = t;
  }
  function trEl(el) {
    for (var i = 0; i < ATTRS.length; i++) { var a = el.getAttribute(ATTRS[i]); if (a && JP.test(a)) { var t = T(a); if (t !== a) el.setAttribute(ATTRS[i], t); } }
  }
  function walk(root0) {
    if (root0.nodeType === 3) return trText(root0);
    if (root0.nodeType !== 1) return;
    trEl(root0);
    var w = document.createTreeWalker(root0, 5, null), n;      // 1=要素 + 4=テキスト
    while ((n = w.nextNode())) { if (n.nodeType === 3) trText(n); else trEl(n); }
  }
  function watch() {
    document.documentElement.lang = 'en';
    document.title = EN['推しフェス ― おはこカードバトル'];
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', 'Free, no ads. Collect 2,000 Japanese hit songs from the Showa era to today as cards and battle with 5-card decks. An unofficial fan-made game. Listen to any song on Apple Music.');
    // CSS の content: で出る文字（デッキに入っている印・おすすめの印）
    var st = document.createElement('style');
    st.textContent = '.own .oc.in::after{content:"IN DECK"!important}.hand .hc.rec::before{content:"BEST"!important}';
    document.head.appendChild(st);
    walk(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') trText(m.target);
        else if (m.type === 'attributes') trEl(m.target);
      });
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  // ---------- 言葉の切りかえ（ボタンから）----------
  function setLang(l) {
    try { root.localStorage.setItem(KEY, l); } catch (e) { /* 覚えられなくても、その場では切りかえる */ }
    // URL の ?lang= も新しい方に直してから読み直す（そのままだと元の言葉に戻るため）
    var u = location.pathname + (location.search.replace(/([?&])lang=(en|ja)&?/, '$1').replace(/[?&]$/, '') || '');
    u += (u.indexOf('?') >= 0 ? '&' : '?') + 'lang=' + l + location.hash;
    location.replace(u);
  }
  // 切りかえボタンの HTML（英語の時は「日本語」、日本語の時は「English」と出す）。data-a="lang" は app.js が受ける
  function btn(cls) { return '<button class="btn sm lngb' + (cls ? ' ' + cls : '') + '" data-a="lang" lang="' + (lang === 'en' ? 'ja' : 'en') + '">' + (lang === 'en' ? '🌐 日本語' : '🌐 English') + '</button>'; }

  root.I18N = { lang: lang, T: T, setLang: setLang, btn: btn, toggle: function () { setLang(lang === 'en' ? 'ja' : 'en'); } };
  root.T = T;
  if (lang === 'en' && root.document) {
    if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
  }
})(typeof window !== 'undefined' ? window : globalThis);
