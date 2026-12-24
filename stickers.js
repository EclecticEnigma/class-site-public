/* 🎨 Stickers for the Labs: emoji stickers and animated meme stickers.
   Loaded with labkit.js (the builds put both on every page). labkit reads window.MMStickers when it draws
   sticker spots, the lab pet, emoji rain and the Shop, so the load order does not matter.
   Meme stickers are animated pictures from SigStick packs (meme, Animal meme package, funny, fun, cat meme), shown from SigStick's own server (cdnstep.com).
   If a school filter blocks that server, the sticker shows 🖼️ instead.
   Rarity sets the price. The server has the same list and prices (Code.gs: STICKER_PRICE and STICKERS); build-stickers.js copies this list there. */
(function () {
  'use strict';
  var RAR = { c: { n: 'Common', col: '#9fb0d8' }, u: { n: 'Uncommon', col: '#3ddc97' }, r: { n: 'Rare', col: '#4cc9f0' }, e: { n: 'Epic', col: '#ffb020' }, l: { n: 'Legendary', col: '#ff5fd2' } };
  var PRICE = { c: 60, u: 120, r: 240, e: 480, l: 800 };
  var CAT = { e: 'Faces', y: 'Vibes', a: 'Animals', f: 'Food', i: 'Island & space', p: 'Sports', m: 'Memes' };
  // id|rarity|category|emoji|name. Animal stickers can be your lab pet. Any emoji you own can be your emoji rain.
  var EMOJI = (
    'sob|c|e|😭|Crying laughing,skull|c|e|💀|Skull (I\'m dead),joy|c|e|😂|Tears of joy,rofl|c|e|🤣|Rolling,cool|c|e|😎|Cool,smirk|c|e|😏|Smirk,' +
    'nerd|c|e|🤓|Nerd,party|c|e|🥳|Party,halo|c|e|😇|Angel,eyes|c|e|👀|Eyes,eyeroll|c|e|🙄|Eye roll,huff|c|e|😤|Huff,zany|c|e|🤪|Zany,' +
    'ghost|c|e|👻|Ghost,think|c|e|🤔|Thinking,starstruck|u|e|🤩|Star-struck,holdtears|u|e|🥹|Holding back tears,melt|u|e|🫠|Melting,' +
    'mindblown|u|e|🤯|Mind blown,cold|u|e|🥶|Ice cold,clown|u|e|🤡|Clown,salute|u|e|🫡|Salute,peek|u|e|🫣|Peeking,cowboy|u|e|🤠|Cowboy,' +
    'robot|u|e|🤖|Robot,alien|u|e|👽|Alien,shush|u|e|🤫|Shh,moai|r|e|🗿|Moai,sunglasses|r|e|🕶️|Shades,' +
    'fire|c|y|🔥|Fire,hundred|c|y|💯|100,sparkles|c|y|✨|Sparkles,zap|c|y|⚡|Zap,heart|c|y|❤️|Heart,purpleheart|c|y|💜|Purple heart,' +
    'flex|c|y|💪|Flex,thumbs|c|y|👍|Thumbs up,check|c|y|✅|Check,tada|c|y|🎉|Party popper,books|c|y|📚|Books,pencil|c|y|✏️|Pencil,' +
    'target|c|y|🎯|Bullseye,handshake|c|y|🤝|Handshake,brain|u|y|🧠|Big brain,cap|u|y|🧢|No cap,hearthands|u|y|🫶|Heart hands,' +
    'pinch|u|y|🤌|Chef\'s kiss,game|u|y|🎮|Gamer,headphones|u|y|🎧|Headphones,clover|u|y|🍀|Lucky,rocket|u|y|🚀|Rocket,trophy|u|y|🏆|Trophy,' +
    'rainbow|u|y|🌈|Rainbow,gem|r|y|💎|Diamond,crown|r|y|👑|Crown,crystal|r|y|🔮|Crystal ball,disco|r|y|🪩|Disco ball,goat|e|y|🐐|GOAT,' +
    'turtle|c|a|🐢|Turtle,cat|c|a|🐱|Cat,dog|c|a|🐶|Dog,chick|c|a|🐥|Chick,crab|c|a|🦀|Crab,monkey|c|a|🐒|Monkey,bee|c|a|🐝|Bee,' +
    'penguin|c|a|🐧|Penguin,owl|c|a|🦉|Owl,bear|c|a|🐻|Bear,frog|u|a|🐸|Frog,fox|u|a|🦊|Fox,panda|u|a|🐼|Panda,shark|u|a|🦈|Shark,' +
    'octopus|u|a|🐙|Octopus,butterfly|u|a|🦋|Butterfly,koala|u|a|🐨|Koala,dolphin|u|a|🐬|Dolphin,whale|u|a|🐳|Whale,lion|r|a|🦁|Lion,' +
    'unicorn|r|a|🦄|Unicorn,trex|r|a|🦖|T. rex,sloth|r|a|🦥|Sloth,otter|r|a|🦦|Otter,dragon|e|a|🐉|Dragon,' +
    'pizza|c|f|🍕|Pizza,donut|c|f|🍩|Donut,taco|c|f|🌮|Taco,burger|c|f|🍔|Burger,fries|c|f|🍟|Fries,icecream|c|f|🍦|Ice cream,' +
    'cookie|c|f|🍪|Cookie,watermelon|c|f|🍉|Watermelon,pineapple|c|f|🍍|Pineapple,chocolate|c|f|🍫|Chocolate,boba|u|f|🧋|Boba,' +
    'ramen|u|f|🍜|Ramen,mango|u|f|🥭|Mango,coconut|u|f|🥥|Coconut,riceball|u|f|🍙|Rice ball,' +
    'hibiscus|c|i|🌺|Hibiscus,palm|c|i|🌴|Palm tree,shell|c|i|🐚|Shell,moon|c|i|🌙|Moon,wave|u|i|🌊|Wave,sunset|u|i|🌅|Sunset,' +
    'planet|u|i|🪐|Planet,island|r|i|🏝️|Island,comet|r|i|☄️|Comet,ufo|r|i|🛸|UFO,volcano|r|i|🌋|Volcano,galaxy|e|i|🌌|Galaxy,' +
    'soccer|c|p|⚽|Soccer,basketball|c|p|🏀|Basketball,football|c|p|🏈|Football,baseball|c|p|⚾|Baseball,volleyball|c|p|🏐|Volleyball,' +
    'skate|u|p|🛹|Skateboard,surf|u|p|🏄|Surfing,gold|r|p|🥇|Gold medal'
  );
  // meme stickers from SigStick packs: [id prefix, pack id, file extension, rarity, sticker numbers]. Left out: a funeral, a gun, an explosion, rude words, hand signs and g35 (a smoking meme).
  var PACKS = [
    ['g', '3Z9iM32IU8i9XEUjzhMs', 'webp', 'e', [0, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48]],   // meme
    ['ga', 'kSlEMBnQ4LoerStalSwv', 'webp', 'r', range(0, 34)],                                        // Animal meme package
    ['gf', 'cvQwS8jlaVzvRA8zIVzl', 'webp', 'r', range(0, 29).concat([32, 33, 34, 35, 36, 38, 39])],     // funny (animals)
    ['gu', 'zcikJ4knk8hms9bXGYHJ', 'webp', 'r', [2, 4, 14]],                                          // fun
    ['gc', '1qI2dUmv0XQGHScRRLqO', 'png', 'u', range(0, 19)]                                          // cat meme (still pictures)
  ];
  var LEGEND = ['g2', 'g22', 'g24', 'g28', 'g33', 'g40'];
  function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
  var S = [], BY = {};
  function add(o) { o.price = PRICE[o.r]; S.push(o); BY[o.id] = o; }
  EMOJI.split(',').forEach(function (x) { var q = x.split('|'); add({ id: q[0], r: q[1], cat: q[2], emoji: q[3], name: q[4] }); });
  var mn = 0;
  PACKS.forEach(function (k) { k[4].forEach(function (n) { var id = k[0] + n; add({ id: id, r: LEGEND.indexOf(id) >= 0 ? 'l' : k[3], cat: 'm', gif: 'https://cdn2.cdnstep.com/' + k[1] + '/' + n + '-1.thumb128.' + k[2], name: 'Meme #' + (++mn) }); }); });

  // one sticker as HTML: an emoji or an animated picture
  function html(id) {
    var o = BY[id]; if (!o) return '';
    if (o.gif) return '<img class="mmst-g" src="' + o.gif + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<span class=&quot;mmst-e&quot;>🖼️</span>\'">';
    return '<span class="mmst-e" aria-hidden="true">' + o.emoji + '</span>';
  }
  (function css() {
    if (document.getElementById('mmStCss')) return;
    var st = document.createElement('style'); st.id = 'mmStCss';
    st.textContent = '.mmst-e{display:inline-grid;place-items:center;width:100%;height:100%;font-size:70cqmin;line-height:1;font-family:"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}' +
      '.mmst-g{width:100%;height:100%;object-fit:cover;border-radius:10px;display:block}';
    (document.head || document.documentElement).appendChild(st);
  })();
  window.MMStickers = {
    list: S.map(function (o) { return { id: o.id, name: o.name, cat: o.cat, catName: CAT[o.cat], rarity: o.r, rarityName: RAR[o.r].n, col: RAR[o.r].col, price: o.price }; }),
    cats: CAT, rar: RAR, price: PRICE,
    has: function (id) { return !!BY[id]; },
    svg: html, html: html,   // svg: the old name labkit used
    emoji: function (id) { var o = BY[id]; return o && o.emoji || ''; },
    info: function (id) { var o = BY[id]; return o ? { id: o.id, name: o.name, cat: o.cat, rarity: o.r, price: o.price, gif: !!o.gif, emoji: o.emoji || '' } : null; },
    server: function () { return S.map(function (o) { return o.id + ':' + o.r + ':' + o.cat; }).join(','); }   // the Code.gs STICKERS string
  };
})();
