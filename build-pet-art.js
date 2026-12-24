/* Packs the lab pet pixel art (pet-art/, all CC0, see pet-art/SOURCES.md) into pet-art.js as data URLs,
   so the pets never load anything from outside servers (school filters cannot block them).
   Run: node build-pet-art.js   (then rebuild the embeds: build-embed.py, build-nav-tools.py)
   Each animation: [file or [frame files], frame width (0 = whole picture), frames per second, loop (1) or play once (0)]. */
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, 'pet-art');
const imgs = {}, keyOf = {};
function key(f) {   // one data URL per file, shared by every animation that uses it
  if (keyOf[f]) return keyOf[f];
  const k = 'i' + Object.keys(imgs).length;
  imgs[k] = 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, f)).toString('base64');
  return (keyOf[f] = k);
}
function frames(dir) { return fs.readdirSync(path.join(DIR, dir)).filter(f => f.endsWith('.png')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(f => dir + '/' + f); }
function A(src, fw, fps, loop) { return { s: Array.isArray(src) ? src.map(key) : key(src), w: fw || 0, fps: fps || 10, loop: loop === 0 ? 0 : 1 }; }

/* The animals. f: the way the art faces (-1 left, 1 right, 0 front). h: height on screen in px.
   go: how it gets around: walk (runs and jumps on floors), hop (moves only by hopping), crawl (slow, sticks to walls and ceilings),
   fly, swim (only in water: the inside of cards and ponds), float (passes through everything).
   can: c climb walls, k ceilings, d dig, s swim too, b bonk (charges into walls), t tongue (grabs words), h hang (from ceilings),
   w web (drops on a thread), p perch, g ground-pound, v vanish. */
const SP = {
  chicken: { name: 'Chicken', r: 'c', f: -1, h: 40, go: 'walk', can: 'f', a: { idle: A('pa2/Chicken/Idle (32x34).png', 32, 12), move: A('pa2/Chicken/Run (32x34).png', 32, 16), hit: A('pa2/Chicken/Hit (32x34).png', 32, 12, 0) } },
  bunny: { name: 'Bunny', r: 'c', f: -1, h: 48, go: 'walk', can: 'd', jump: 1.4, a: { idle: A('pa2/Bunny/Idle (34x44).png', 34, 12), move: A('pa2/Bunny/Run (34x44).png', 34, 16), jump: A('pa2/Bunny/Jump.png'), fall: A('pa2/Bunny/Fall.png'), hit: A('pa2/Bunny/Hit (34x44).png', 34, 12, 0) } },
  frog: { name: 'Frog', r: 'c', f: -1, h: 34, go: 'hop', can: 's', jump: 1.3, a: { idle: A('sun/frog-idle.png', 35, 6), jump: A('sun/frog-jump.png', 35, 6, 0) } },
  duck: { name: 'Duck', r: 'c', f: -1, h: 38, go: 'hop', can: 'sf', a: { idle: A('pa2/Duck/Idle (36x36).png', 36, 12), prep: A('pa2/Duck/Jump Anticipation (36x36).png', 36, 14, 0), jump: A('pa2/Duck/Jump (36x36).png'), fall: A('pa2/Duck/Fall (36x36).png'), hit: A('pa2/Duck/Hit (36x36).png', 36, 12, 0) } },
  snail: { name: 'Snail', r: 'c', f: -1, h: 26, go: 'crawl', can: 'ck', speed: 0.35, a: { idle: A('pa2/Snail/Idle (38x24).png', 38, 10), move: A('pa2/Snail/Walk (38x24).png', 38, 10), hide: A('pa2/Snail/Shell Idle (38x24).png', 38, 10), hit: A('pa2/Snail/Hit (38x24).png', 38, 12, 0) } },
  slug: { name: 'Slug', r: 'c', f: -1, h: 22, go: 'crawl', can: 'ck', speed: 0.4, a: { idle: A('forest/slug.png', 32, 4), move: A('forest/slug.png', 32, 8) } },
  ant: { name: 'Ant', r: 'c', f: -1, h: 30, go: 'walk', can: 'ckd', speed: 0.8, a: { idle: A(frames('woods/enemies/ant'), 0, 6), move: A(frames('woods/enemies/ant'), 0, 14) } },
  beetle: { name: 'Beetle', r: 'c', f: 1, h: 28, go: 'crawl', can: 'ckd', speed: 0.6, a: { idle: A('sp/beetle-32px_strip8.png', 32, 4), move: A('sp/beetle-32px_strip8.png', 32, 12) } },
  slime: { name: 'Slime', r: 'c', f: -1, h: 30, go: 'crawl', can: 'ck', speed: 0.5, a: { idle: A('pa2/Slime/Idle-Run (44x30).png', 44, 6), move: A('pa2/Slime/Idle-Run (44x30).png', 44, 12), hit: A('pa2/Slime/Hit (44x30).png', 44, 12, 0) } },
  fish: { name: 'Fish', r: 'c', f: 1, h: 30, go: 'swim', can: '', a: { idle: A('sp/fish-32px_strip8.png', 32, 6), move: A('sp/fish-32px_strip8.png', 32, 12) } },
  bluebird: { name: 'Blue bird', r: 'c', f: -1, h: 32, go: 'fly', can: 'p', a: { idle: A('pa2/BlueBird/Flying (32x32).png', 32, 8), move: A('pa2/BlueBird/Flying (32x32).png', 32, 16), hit: A('pa2/BlueBird/Hit (32x32).png', 32, 12, 0) } },
  grasshopper: { name: 'Grasshopper', r: 'c', f: -1, h: 40, go: 'hop', can: '', jump: 1.7, a: { idle: A(frames('woods/enemies/grasshopper-idle'), 0, 6), jump: A(frames('woods/enemies/grasshopper-jump'), 0, 8, 0), fall: A(frames('woods/enemies/grasshopper-fall'), 0, 8) } },
  mushroom: { name: 'Mushroom', r: 'c', f: -1, h: 32, go: 'walk', can: '', speed: 0.8, a: { idle: A('pa2/Mushroom/Idle (32x32).png', 32, 12), move: A('pa2/Mushroom/Run (32x32).png', 32, 16), hit: A('pa2/Mushroom/Hit.png', 32, 12, 0) } },
  pig: { name: 'Piglet', r: 'r', f: -1, h: 32, go: 'walk', can: 'd', a: { idle: A('pa2/AngryPig/Idle (36x30).png', 36, 10), move: A('pa2/AngryPig/Walk (36x30).png', 36, 14), run: A('pa2/AngryPig/Run (36x30).png', 36, 16), hit: A('pa2/AngryPig/Hit 1 (36x30).png', 36, 12, 0) } },
  opossum: { name: 'Opossum', r: 'r', f: -1, h: 30, go: 'walk', can: 'ckh', a: { idle: A('sun/oposum.png', 36, 4), move: A('sun/oposum.png', 36, 12) } },
  squirrel: { name: 'Squirrel', r: 'r', f: 1, h: 52, go: 'walk', can: 'c', jump: 1.4, a: { idle: A(frames('woods/player/idle'), 0, 8), move: A(frames('woods/player/run'), 0, 14), jump: A(frames('woods/player/jump').slice(0, 2), 0, 8, 0), fall: A(frames('woods/player/jump').slice(2), 0, 8), crouch: A(frames('woods/player/crouch'), 0, 4), hit: A(frames('woods/player/hurt'), 0, 8, 0) } },
  turtle: { name: 'Turtle', r: 'r', f: -1, h: 28, go: 'walk', can: 's', speed: 0.3, a: { idle: A('pa2/Turtle/Idle 2 (44x26).png', 44, 10), move: A('pa2/Turtle/Idle 2 (44x26).png', 44, 14), hide: A('pa2/Turtle/Spikes in (44x26).png', 44, 12, 0), unhide: A('pa2/Turtle/Spikes out (44x26).png', 44, 12, 0), hit: A('pa2/Turtle/Hit (44x26).png', 44, 12, 0) } },
  spider: { name: 'Spider', r: 'r', f: 0, h: 32, go: 'crawl', can: 'ckw', speed: 0.7, a: { idle: A('sp/spider-32px_strip12.png', 32, 6), move: A('sp/spider-32px_strip12.png', 32, 14) } },
  bat: { name: 'Bat', r: 'r', f: -1, h: 30, go: 'fly', can: 'h', a: { idle: A('pa2/Bat/Idle (46x30).png', 46, 8), move: A('pa2/Bat/Flying (46x30).png', 46, 14), hang: A('pa2/Bat/Idle (46x30).png', 46, 8), cin: A('pa2/Bat/Ceiling In (46x30).png', 46, 12, 0), cout: A('pa2/Bat/Ceiling Out (46x30).png', 46, 12, 0), hit: A('pa2/Bat/Hit (46x30).png', 46, 12, 0) } },
  bee: { name: 'Bee', r: 'r', f: -1, h: 32, go: 'fly', can: 'p', a: { idle: A('pa2/Bee/Idle (36x34).png', 36, 12), move: A('pa2/Bee/Idle (36x34).png', 36, 18), hit: A('pa2/Bee/Hit (36x34).png', 36, 12, 0) } },
  fatbird: { name: 'Fat bird', r: 'r', f: -1, h: 44, go: 'fly', can: 'g', a: { idle: A('pa2/FatBird/Idle (40x48).png', 40, 10), move: A('pa2/FatBird/Idle (40x48).png', 40, 14), fall: A('pa2/FatBird/Fall (40x48).png', 40, 12), ground: A('pa2/FatBird/Ground (40x48).png', 40, 12, 0), hit: A('pa2/FatBird/Hit (40x48).png', 40, 12, 0) } },
  chameleon: { name: 'Chameleon', r: 'r', f: -1, h: 36, go: 'walk', can: 'ckt', speed: 0.7, ax: 0.72, a: { idle: A('pa2/Chameleon/Idle (84x38).png', 84, 10), move: A('pa2/Chameleon/Run (84x38).png', 84, 14), tongue: A('pa2/Chameleon/Attack (84x38).png', 84, 14, 0), hit: A('pa2/Chameleon/Hit (84x38).png', 84, 12, 0) } },
  fox: { name: 'Fox', r: 'l', f: 1, h: 40, go: 'walk', can: 'c', jump: 1.3, a: { idle: A('sun/player-idle.png', 33, 8), move: A('sun/payer-run.png', 33, 14), jump: A('sun/player-jump.png', 33, 1, 0), fall: A('sun/player-jump.png', 33, 1), climb: A('sun/player-climb.png', 33, 10), crouch: A('sun/player-crouch.png', 33, 4), hit: A('sun/player-hurt.png', 33, 8, 0) } },
  rhino: { name: 'Rhino', r: 'l', f: -1, h: 36, go: 'walk', can: 'b', speed: 1.3, a: { idle: A('pa2/Rino/Idle (52x34).png', 52, 10), move: A('pa2/Rino/Run (52x34).png', 52, 16), bonk: A('pa2/Rino/Hit Wall (52x34).png', 52, 10, 0), hit: A('pa2/Rino/Hit (52x34).png', 52, 12, 0) } },
  eagle: { name: 'Eagle', r: 'l', f: -1, h: 44, go: 'fly', can: 'p', speed: 1.4, a: { idle: A('sun/eagle-attack.png', 40, 6), move: A('sun/eagle-attack.png', 40, 12) } },
  ghost: { name: 'Ghost', r: 'l', f: -1, h: 32, go: 'float', can: 'v', a: { idle: A('pa2/Ghost/Idle (44x30).png', 44, 10), move: A('pa2/Ghost/Idle (44x30).png', 44, 12), vanish: A('pa2/Ghost/Desappear (44x30).png', 44, 10, 0), appear: A('pa2/Ghost/Appear (44x30).png', 44, 10, 0), hit: A('pa2/Ghost/Hit (44x30).png', 44, 12, 0) } },
  gator: { name: 'Gator', r: 'r', f: -1, h: 46, go: 'walk', can: 's', speed: 0.6, a: { idle: A(frames('woods/enemies/gator'), 0, 4), move: A(frames('woods/enemies/gator'), 0, 8) } },
  // added Dec 2026 from art already in pet-art/ (cat frames cleaned and cropped into cat/clean/)
  cat: { name: 'Kitty', r: 'c', f: -1, h: 40, go: 'walk', can: 'c', jump: 1.3, a: { idle: A(['cat/clean/cat-stand-1.png', 'cat/clean/cat-stand-2.png'], 0, 3), move: A(['cat/clean/cat-walk-1.png', 'cat/clean/cat-walk-2.png'], 0, 6), jump: A(['cat/clean/cat-jump-1.png', 'cat/clean/cat-jump-2.png'], 0, 8, 0), fall: A('cat/clean/cat-jump-3.png'), hit: A('cat/clean/cat-bump.png') } },
  radish: { name: 'Radish', r: 'c', f: -1, h: 38, go: 'walk', can: 'd', a: { idle: A('pa2/Radish/Idle 1 (30x38).png', 30, 10), move: A('pa2/Radish/Run (30x38).png', 30, 16), hit: A('pa2/Radish/Hit (30x38).png', 30, 12, 0) } },
  pebble: { name: 'Pebble', r: 'c', f: -1, h: 22, go: 'walk', can: '', speed: 0.9, a: { idle: A('pa2/Rocks/Rock3_Idle (22x18).png', 22, 12), move: A('pa2/Rocks/Rock3_Run (22x18).png', 22, 16), hit: A('pa2/Rocks/Rock3_Hit (22x18).png', 22, 12, 0) } },
  sparrow: { name: 'Sparrow', r: 'c', f: -1, h: 30, go: 'fly', can: 'p', a: { idle: A('sp/bird-32px_strip8.png', 32, 8), move: A('sp/bird-32px_strip8.png', 32, 14) } },
  bubblegum: { name: 'Bubblegum slime', r: 'c', f: 0, h: 30, go: 'hop', can: '', jump: 1.2, a: { idle: A('sp/slime-32px_strip10.png', 32, 6), jump: A('sp/slime-32px_strip10.png', 32, 12) } },
  plant: { name: 'Snap plant', r: 'c', f: -1, h: 40, go: 'hop', can: '', jump: 0.9, a: { idle: A('pa2/Plant/Idle (44x42).png', 44, 10), tongue: A('pa2/Plant/Attack (44x42).png', 44, 12, 0), hit: A('pa2/Plant/Hit (44x42).png', 44, 12, 0) } },
  boulder: { name: 'Boulder', r: 'r', f: -1, h: 34, go: 'walk', can: 'b', speed: 0.7, a: { idle: A('pa2/Rocks/Rock1_Idle (38x34).png', 38, 10), move: A('pa2/Rocks/Rock1_Run (38x34).png', 38, 14), hit: A('pa2/Rocks/Rock1_Hit.png') } },
  stump: { name: 'Stump', r: 'r', f: -1, h: 32, go: 'walk', can: '', speed: 0.8, ax: 0.6, a: { idle: A('pa2/Trunk/Idle (64x32).png', 64, 10), move: A('pa2/Trunk/Run (64x32).png', 64, 14), hit: A('pa2/Trunk/Hit (64x32).png', 64, 12, 0) } },
  wisp: { name: 'Wisp', r: 'r', f: -1, h: 30, go: 'float', can: 'v', a: { idle: A('sp/ghost-32px_strip12.png', 32, 8), move: A('sp/ghost-32px_strip12.png', 32, 12) } },
  fireskull: { name: 'Fire skull', r: 'l', f: -1, h: 46, go: 'float', can: 'b', a: { idle: A('pa2/Skull/Idle 1 (52x54).png', 52, 12), move: A('pa2/Skull/Idle 2 (52x54).png', 52, 14), bonk: A('pa2/Skull/Hit Wall 1 (52x54).png', 52, 12, 0), hit: A('pa2/Skull/Hit (52x54).png', 52, 12, 0) } }
};

/* Props the pet sets out around the lab and plays with. k: Kenney tile number (18x18 tiles), or a picture.
   use: bounce, wind, ledge, crate, ladder, pond, dirt, tree, rest, ball, food, flag, sign, coin, gem, deco. Price in points. */
const PROPS = {
  trampoline: { name: 'Trampoline', p: 120, use: 'bounce', a: { idle: A('pa1/Traps/Trampoline/Idle.png'), go: A('pa1/Traps/Trampoline/Jump (28x28).png', 28, 18, 0) } },
  fan: { name: 'Fan', p: 120, use: 'wind', a: { idle: A('pa1/Traps/Fan/On (24x8).png', 24, 20) } },
  platform: { name: 'Floating platform', p: 80, use: 'ledge', a: { idle: A('pa1/Traps/Platforms/Brown On (32x8).png', 32, 12) } },
  crate: { name: 'Crate', p: 40, use: 'crate', k: 26 },
  ladder: { name: 'Ladder', p: 60, use: 'ladder', k: 71 },
  pond: { name: 'Pond', p: 150, use: 'pond', draw: 'pond' },
  dirt: { name: 'Dirt patch', p: 60, use: 'dirt', k: 4 },
  tree: { name: 'Pine tree', p: 100, use: 'tree', k: 126 },
  mushroom: { name: 'Bouncy mushroom', p: 80, use: 'bounce', k: 128 },
  couch: { name: 'Couch', p: 150, use: 'rest', draw: 'couch' },
  bed: { name: 'Pet bed', p: 120, use: 'rest', draw: 'bed' },
  ball: { name: 'Ball', p: 60, use: 'ball', draw: 'ball' },
  apple: { name: 'Apple', p: 30, use: 'food', a: { idle: A('pa1/Fruits/Apple.png', 32, 16) } },
  melon: { name: 'Melon', p: 30, use: 'food', a: { idle: A('pa1/Fruits/Melon.png', 32, 16) } },
  flag: { name: 'Flag', p: 80, use: 'flag', k: 111, k2: 112 },
  sign: { name: 'Name sign', p: 60, use: 'sign', k: 84 },
  coinblock: { name: 'Coin block', p: 100, use: 'coin', k: 9 },
  gem: { name: 'Gem', p: 200, use: 'gem', k: 67 },
  // added Dec 2026. kb: a second tile under k (tall props). draw: pixel art drawn in pet.js
  banana: { name: 'Bananas', p: 30, use: 'food', a: { idle: A('pa1/Fruits/Bananas.png', 32, 16) } },
  cherries: { name: 'Cherries', p: 30, use: 'food', a: { idle: A('pa1/Fruits/Cherries.png', 32, 16) } },
  strawberry: { name: 'Strawberry', p: 30, use: 'food', a: { idle: A('pa1/Fruits/Strawberry.png', 32, 16) } },
  heart: { name: 'Heart', p: 50, use: 'gem', k: 44 },
  key: { name: 'Gold key', p: 60, use: 'gem', k: 27 },
  spincoin: { name: 'Spinning coin', p: 60, use: 'coin', k: 151, k2: 152 },
  sprouts: { name: 'Sprouts', p: 40, use: 'tree', k: 125 },
  cactus: { name: 'Cactus', p: 80, use: 'tree', k: 127 },
  snowman: { name: 'Snowman', p: 100, use: 'deco', k: 145 },
  arrow: { name: 'Arrow sign', p: 50, use: 'deco', k: 87 },
  door: { name: 'Little door', p: 120, use: 'deco', k: 130, kb: 150 },
  cloud: { name: 'Cloud', p: 120, use: 'ledge', draw: 'cloud' },
  chest: { name: 'Treasure chest', p: 150, use: 'chest', draw: 'chest' },
  seaweed: { name: 'Seaweed', p: 60, use: 'tree', draw: 'seaweed' },
  coral: { name: 'Coral', p: 80, use: 'tree', draw: 'coral' },
  castle: { name: 'Sand castle', p: 120, use: 'deco', draw: 'castle' },
  tomb: { name: 'Tombstone', p: 80, use: 'deco', draw: 'tomb' },
  pumpkin: { name: 'Pumpkin lantern', p: 100, use: 'deco', draw: 'pumpkin' }
};
const FX = { dust: A('pa1/Other/Dust Particle.png'), confetti: A('pa1/Other/Confetti (16x16).png', 16, 12), poof: A('sun/enemy-deadth.png', 40, 14, 0), sparkle: A('pa1/Fruits/Collected.png', 32, 18, 0), coin: A('sun/gem.png', 15, 10) };
const TILES = key('kenney/tilemap_packed.png');

// MMPetArt.draw(ctx, kind, id, anim, x, y, h, t, flip): one animation frame on a game's canvas, bottom-centre at (x, y), h px tall.
// kind: 'sp' (animals), 'props' or 'fx'. t: time in ms (picks the frame). Returns false until the picture has loaded.
const HELPER = `(function(A){var I={};function im(k){if(!I[k]){I[k]=new Image();I[k].src=A.img[k];}return I[k];}
A.draw=function(c,kind,id,anim,x,y,h,t,flip){var d=(A[kind]||{})[id];if(!d)return false;var a=d.a?(d.a[anim]||d.a.idle||d.a.move):d;if(!a||!a.s)return false;
var n,m,sx=0,sw,sh;if(Array.isArray(a.s)){n=a.s.length;var i0=Math.floor((t||0)/1000*a.fps);i0=a.loop?i0%n:Math.min(n-1,i0);m=im(a.s[i0]);sw=m.naturalWidth;sh=m.naturalHeight;}
else{m=im(a.s);sw=a.w||m.naturalWidth;sh=m.naturalHeight;n=Math.max(1,Math.round(m.naturalWidth/sw));var i1=Math.floor((t||0)/1000*a.fps);i1=a.loop?i1%n:Math.min(n-1,i1);sx=i1*sw;}
if(!m.complete||!sw)return false;var k=h/sh,w=sw*k;c.save();c.imageSmoothingEnabled=false;c.translate(x,y);if(flip)c.scale(-1,1);c.drawImage(m,sx,0,sw,sh,-w/2,-h,w,h);c.restore();return true;};})(window.MMPetArt);
`;
const out = '/* Generated by build-pet-art.js from pet-art/ (CC0 pixel art: Pixel Frog, ansimuz, SpritePilot, Kenney). Do not edit by hand. */\n' +
  'window.MMPetArt=' + JSON.stringify({ img: imgs, sp: SP, props: PROPS, fx: FX, tiles: TILES }) + ';\n' + HELPER;
fs.writeFileSync(path.join(__dirname, 'pet-art.js'), out);
console.log('wrote pet-art.js', out.length, 'bytes,', Object.keys(SP).length, 'animals,', Object.keys(PROPS).length, 'props,', Object.keys(imgs).length, 'pictures');
