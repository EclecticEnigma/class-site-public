/* Wordplay Lab data. Every entry is a fact about English checked by hand; the computed ones (palindromes, anagrams, pangrams,
   lipograms, alphabet quirks) are also re-checked by code when the page loads (see WP_SELFTEST in the console).
   Each category: { id, n, intro, how, items:[{t,d,m,s,qs:[Q]}], extra:[Q], make:[{p,min,chk}] }
   Q = { q, a, w:[wrong...], fb }   (multiple choice)   or   { tap:1, q, s, k, fb }  (tap the word k in sentence s). */
(function () {
'use strict';
const sh = a => a.slice().sort(() => Math.random() - .5);
const L = s => s.trim().split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);
const uniq = a => [...new Set(a)];
const oth = (pool, not, n) => sh(uniq(pool).filter(x => x && !not.includes(x))).slice(0, n || 3);
const mc = (q, a, w, fb) => ({ q, a, w: uniq(w).filter(x => x !== a), fb });
const tp = (s, k, q, fb) => ({ tap: 1, q: q || 'Tap the word that shows it.', s, k, fb });
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const letters = s => s.toLowerCase().replace(/[^a-z]/g, '');
const isPal = s => { const x = letters(s); return x.length > 1 && x === [...x].reverse().join(''); };
const srt = s => [...letters(s)].sort().join('');
const isPan = s => new Set(letters(s)).size === 26;
const rev = s => [...s].reverse().join('');
const CATS = [];
const add = c => { c.items.forEach(i => { i.m = i.m || ''; i.s = i.s || i.t; }); CATS.push(c); };
// generic pair builder: rows [a, b, ...]; qa(a) asks for b; qb(b) asks for a
function pairItems(rows, o) {
  const A = rows.map(r => r[0]), B = rows.map(r => r[1]);
  return rows.map((r, i) => {
    const qs = [];
    if (o.qa) qs.push(mc(o.qa(r), r[1], oth(B, [r[1]]), o.fa ? o.fa(r) : r[0] + ' = ' + r[1] + '.'));
    if (o.qb) qs.push(mc(o.qb(r), r[0], oth(A, [r[0]]), o.fa ? o.fa(r) : r[0] + ' = ' + r[1] + '.'));
    return { t: o.t ? o.t(r) : r[0], d: o.d(r), m: o.m ? o.m(r) : r[1], s: o.s ? o.s(r) : r[0], qs };
  });
}
window.WPLIB = { sh, L, uniq, oth, mc, tp, cap, letters, isPal, srt, isPan, rev, CATS, add, pairItems };
})();

(function () {
'use strict';
const { sh, L, uniq, oth, mc, tp, cap, isPal, rev, add, pairItems } = WPLIB;

/* 1. stress shift */
add({ id: 'stress', n: 'Stress shift', intro: 'Some words change their job when you change which part you say louder. Stress the FIRST part and the word is usually a noun. Stress the SECOND part and it is usually a verb.',
  how: 'Say it out loud both ways. REcord (noun) / reCORD (verb). The loud part is written in capitals.',
  items: L(`
record|REcord|reCORD|I broke the school record.|Please record the show.
present|PREsent|preSENT|She gave me a present.|He will present his project.
object|OBject|obJECT|What is that strange object?|I object to that rule.
permit|PERmit|perMIT|You need a permit to fish here.|They do not permit dogs inside.
contract|CONtract|conTRACT|Both of them signed the contract.|Metal can contract when it gets cold.
conduct|CONduct|conDUCT|Her conduct was kind.|She will conduct the band.
desert|DEsert|deSERT|The desert is hot and dry.|A good soldier will not desert the team.
produce|PROduce|proDUCE|Fresh produce is in aisle three.|Farms produce corn.
project|PROject|proJECT|My science project is due Friday.|Lights project the picture onto the wall.
progress|PROgress|proGRESS|We made progress today.|We progress to the next level after the quiz.
protest|PROtest|proTEST|The protest was peaceful.|Some people protest the new rule.
rebel|REbel|reBEL|The rebel hid in the forest.|Do not rebel against your coach.
refund|REfund|reFUND|I got a refund for the broken toy.|The store will refund your money.
reject|REject|reJECT|The factory threw out each reject.|They reject any late homework.
subject|SUBject|subJECT|Math is my favorite subject.|Do not subject the cat to loud noise.
suspect|SUSpect|susPECT|The suspect ran away.|I suspect the cat knocked it over.
insult|INsult|inSULT|That insult hurt his feelings.|Please do not insult your friends.
increase|INcrease|inCREASE|There was an increase in price.|Prices will increase in May.
decrease|DEcrease|deCREASE|We saw a decrease in noise.|The noise will decrease soon.
convict|CONvict|conVICT|The convict was released.|A jury can convict someone of a crime.
contest|CONtest|conTEST|She won the spelling contest.|They contest the final score.
convert|CONvert|conVERT|The new convert joined the club.|Please convert inches to centimeters.
combine|COMbine|comBINE|A combine is a farm machine that cuts wheat.|Combine the flour and the eggs.
compound|COMpound|comPOUND|The prison compound has a high fence.|Bad weather will compound the problem.
discount|DIScount|disCOUNT|I used a discount on the shoes.|You should discount that rumor.
escort|ESCort|esCORT|The police escort led the parade.|I will escort you to class.
export|EXport|exPORT|Coffee is a major export.|That country will export coffee.
import|IMport|imPORT|Oil is an important import.|We import oil from other countries.
extract|EXtract|exTRACT|Add one spoon of vanilla extract.|Dentists extract bad teeth.
insert|INsert|inSERT|Read the insert that came in the box.|Insert the coin in the slot.
survey|SURvey|surVEY|The survey had ten questions.|Hikers survey the valley from the top.
torment|TORment|torMENT|His long wait was a torment.|Do not torment the cat.
transfer|TRANSfer|transFER|The transfer was approved.|I will transfer to a new school.
transport|TRANSport|transPORT|Bus transport is free for students.|Trucks transport food to stores.
upset|UPset|upSET|The upset surprised the fans.|Do not upset your sister.
defect|DEfect|deFECT|There is a defect in this toy.|A spy might defect to the other side.
rebound|REbound|reBOUND|He caught the rebound under the net.|The ball will rebound off the wall.
overflow|OVerflow|overFLOW|The overflow ran into a bucket.|Heavy rain can make the river overflow.
digest|DIgest|diGEST|I read a digest of the news.|Your body must digest food.
mismatch|MISmatch|misMATCH|It was a mismatch between the two teams.|Do not mismatch your socks.
rewrite|REwrite|reWRITE|My rewrite got a better grade.|Please rewrite the last line.
reprint|REprint|rePRINT|The book is a reprint.|They will reprint the poster.
replay|REplay|rePLAY|The replay showed the whole goal.|Replay that song.
discard|DIScard|disCARD|Put the discard in the bin.|Discard the old batteries.
attribute|ATtribute|atTRIBute|Kindness is her best attribute.|Do not attribute that quote to me.
`).map(r => {
    const [w, N, V, ns, vs] = r;
    return { t: w, d: 'Noun: ' + N + '. Verb: ' + V + '. The capital letters are the louder part.\nNoun: ' + ns + '\nVerb: ' + vs, m: N + ' / ' + V, s: w,
      qs: [mc('Read the sentence: "' + ns + '" How do you say "' + w + '" here?', N, [V], 'Here it is a noun, so the FIRST part is louder: ' + N + '.'),
           mc('Read the sentence: "' + vs + '" How do you say "' + w + '" here?', V, [N], 'Here it is a verb, so the SECOND part is louder: ' + V + '.')] };
  }),
  extra: [mc('Which part is usually stressed in a NOUN like "record" or "present"?', 'the first part', ['the second part', 'both parts equally', 'the last letter'], 'Nouns in these pairs get first-part stress.'),
          mc('Which part is usually stressed in a VERB like "reject" or "produce"?', 'the second part', ['the first part', 'both parts equally', 'neither part'], 'Verbs in these pairs get second-part stress.')],
  make: [{ p: 'Pick one stress-shift word. Write TWO sentences: one where it is a noun and one where it is a verb. Say each aloud.', min: 40 }, { p: 'Write a sentence that uses both "record" words, REcord and reCORD.', min: 25 }] });

/* 2. palindromes */
(function () {
  const W = 'mom dad wow noon level radar refer civic kayak madam racecar rotor tenet solos stats eye pop did deed peep sees sagas redder repaper deified reviver rotator redivider minim nun pup toot tot bob gag nan Otto sexes Hannah Anna Eve Ava Elle tat wow pip gig'.split(' ');
  const S = ['A man, a plan, a canal: Panama.', 'Never odd or even.', 'Was it a car or a cat I saw?', 'Madam, I’m Adam.', 'Able was I ere I saw Elba.', 'Step on no pets.', 'No lemon, no melon.', 'Do geese see God?', 'Mr. Owl ate my metal worm.', 'Eva, can I see bees in a cave?', 'A Santa at NASA.', 'Dennis sinned.', 'Was it a rat I saw?', 'Red rum, sir, is murder.', 'Won’t lovers revolt now?', 'Yo, banana boy!', 'Rise to vote, sir.', 'Live not on evil.', 'Nurses run.', 'Taco cat.', 'Too hot to hoot.', 'Sit on a potato pan, Otis.', 'Go hang a salami, I’m a lasagna hog.', 'Never a foot too far, even.', 'Evil is a name of a foeman, as I live.'];
  const D = 'rocket table garden window planet camera school pencil basket button purple monkey pillow circle butter finger'.split(' ');
  const NEAR = [['A man, a plan, a canal: Suez.', 'It ends with Suez, but backward it starts with Panama.'], ['Was it a car or a dog I saw?', 'Backward it says "was I god a ro rac a ti saw", so no.'], ['Step on no cats.', 'Backward it starts "stac on no pets".'], ['No lemon, no apple.', 'Backward it starts "elppa on".'], ['Never odd or odd.', 'Backward the ending changes.'], ['Madam, I’m Eve.', 'Backward it starts "evE m’I madam".']];
  const items = [];
  W.forEach(w => { if (!isPal(w)) throw new Error('pal ' + w); const lw = w.toLowerCase();
    items.push({ t: lw, d: 'Reads the same forward and backward: ' + lw + ' ⇄ ' + rev(lw) + '.', m: 'same both ways', s: lw,
      qs: [mc('Which of these words is a palindrome?', lw, oth(D, []), '"' + lw + '" spelled backward is "' + rev(lw) + '".')] }); });
  S.forEach(s => { if (!isPal(s)) throw new Error('pal ' + s);
    items.push({ t: s, d: 'A palindrome sentence. Ignore spaces, capitals and punctuation and the letters read the same both ways.', m: 'palindrome sentence', s: s,
      qs: [mc('Is this a palindrome (ignoring spaces and punctuation)? "' + s + '"', 'Yes', ['No'], 'Yes. Letters only: ' + s.toLowerCase().replace(/[^a-z]/g, '') + '.')] }); });
  NEAR.forEach(([s, why]) => { if (isPal(s)) throw new Error('near ' + s);
    items.push({ t: s, d: 'NOT a palindrome (a near miss). ' + why, m: 'near miss', s: s, qs: [mc('Is this a palindrome (ignoring spaces and punctuation)? "' + s + '"', 'No', ['Yes'], why)] }); });
  add({ id: 'palin', n: 'Palindromes', intro: 'A palindrome reads the same forward and backward. Words and whole sentences can do it. For sentences, ignore spaces, capital letters and punctuation.',
    how: 'Read the letters from the end to the start. If they match the start, it is a palindrome.', items,
    extra: [mc('Which one is a palindrome?', 'level', ['lever', 'levels', 'leaves']), mc('Which word is NOT a palindrome?', 'garden', ['radar', 'civic', 'kayak'])],
    make: [{ p: 'Write your own palindrome word or sentence. (We will check it.)', min: 3, chk: 'pal' }, { p: 'Write a palindrome that is a name, like Hannah, Anna or Bob.', min: 3, chk: 'pal' }] });
})();

/* 3. reversible words */
(function () {
  const P = 'stressed|desserts\ndrawer|reward\nstop|pots\nlive|evil\ndiaper|repaid\nstar|rats\ntops|spot\nlager|regal\nflow|wolf\nkeep|peek\ntool|loot\nbard|drab\nstraw|warts\ndenim|mined\nsmart|trams\ngulp|plug\nmood|doom\nnap|pan\nspit|tips\nstrap|parts\nward|draw\nyam|may\ntrap|part\ntime|emit\ngnat|tang\nabut|tuba\ndevil|lived\npals|slap\nmug|gum\ndecaf|faced\nrail|liar\nsleep|peels\nknits|stink\nsnoops|spoons\ndeliver|reviled'.split('\n').map(x => x.split('|'));
  P.forEach(([a, b]) => { if (rev(a) !== b) throw new Error('sem ' + a); });
  const B = P.map(p => p[1]);
  add({ id: 'semor', n: 'Reversible words', intro: 'Some words spell a different word when you read them backward. The puzzle name is "semordnilap", which is "palindromes" spelled backward.',
    how: 'Spell the word backward. If you get a new real word, it is a reversible word.',
    items: P.map(([a, b]) => ({ t: a + ' ⇄ ' + b, d: '"' + a + '" backward is "' + b + '".', m: a + ' backward', s: a + ' / ' + b,
      qs: [mc('Spell "' + a + '" backward. What word do you get?', b, oth(B, [b]), a + ' backward is ' + b + '.')] })),
    extra: [mc('What is the word "semordnilap" itself spelled backward?', 'palindromes', ['reversible', 'palindrome', 'mirrorwords'], 'Semordnilap backward = palindromes.')],
    make: [{ p: 'Find a pair of words that are each other backward (not on the list). Write them like: bard / drab.', min: 5 }] });
})();

/* 4. homophones */
(function () {
  const G = L(`
to=toward; too=also, or more than needed; two=the number 2|We are going ___ the zoo.|to
to=toward; too=also, or more than needed; two=the number 2|I want to come ___.|too
to=toward; too=also, or more than needed; two=the number 2|She has ___ cats.|two
there=in that place; their=belongs to them; they're=they are|Put the box over ___.|there
there=in that place; their=belongs to them; they're=they are|The kids packed ___ lunches.|their
there=in that place; their=belongs to them; they're=they are|I think ___ going to be late.|they're
your=belongs to you; you're=you are|___ coat is on the chair.|Your
your=belongs to you; you're=you are|I hope ___ ready for the test.|you're
its=belongs to it; it's=it is, or it has|The dog wagged ___ tail.|its
its=belongs to it; it's=it is, or it has|___ raining outside.|It's
hear=listen with your ears; here=in this place|Can you ___ the music?|hear
hear=listen with your ears; here=in this place|Come over ___.|here
write=put words on paper; right=correct, or the opposite of left; rite=a ceremony|Please ___ your name at the top.|write
write=put words on paper; right=correct, or the opposite of left; rite=a ceremony|Turn ___ at the corner.|right
write=put words on paper; right=correct, or the opposite of left; rite=a ceremony|The old ___ is done each spring.|rite
see=use your eyes; sea=the ocean|I can ___ the bus coming.|see
see=use your eyes; sea=the ocean|The ___ was calm and blue.|sea
sun=the star we orbit; son=a boy child of a parent|The ___ rose at six.|sun
sun=the star we orbit; son=a boy child of a parent|He is her only ___.|son
flour=ground grain for baking; flower=a plant’s bloom|Mix the eggs and ___.|flour
flour=ground grain for baking; flower=a plant’s bloom|A red ___ grew by the gate.|flower
knight=a soldier in armor; night=when it is dark|The ___ rode a white horse.|knight
knight=a soldier in armor; night=when it is dark|Stars come out at ___.|night
know=to understand a fact; no=the opposite of yes|Do you ___ the answer?|know
know=to understand a fact; no=the opposite of yes|There is ___ more milk.|no
new=not old; knew=understood in the past|I got a ___ backpack.|new
new=not old; knew=understood in the past|She ___ all the answers.|knew
whole=all of it; hole=an opening or pit|I ate the ___ pizza.|whole
whole=all of it; hole=an opening or pit|The dog dug a ___ in the yard.|hole
wear=to have on your body; where=in what place; ware=goods for sale|What will you ___ today?|wear
wear=to have on your body; where=in what place; ware=goods for sale|___ did you put my book?|Where
weather=the sky and temperature; whether=if|The ___ is sunny today.|weather
weather=the sky and temperature; whether=if|I don’t know ___ I can come.|whether
which=what one; witch=a woman in fairy tales with magic|___ shirt do you want?|Which
which=what one; witch=a woman in fairy tales with magic|The ___ stirred her pot.|witch
peace=calm, no fighting; piece=a part|The two countries signed a ___ treaty.|peace
peace=calm, no fighting; piece=a part|May I have a ___ of pie?|piece
plain=simple; plane=an airplane, or a flat surface|She wore a ___ white shirt.|plain
plain=simple; plane=an airplane, or a flat surface|The ___ landed on time.|plane
steal=to take what is not yours; steel=a strong metal|It is wrong to ___.|steal
steal=to take what is not yours; steel=a strong metal|The bridge is made of ___.|steel
tail=the back part of an animal; tale=a story|The fox has a bushy ___.|tail
tail=the back part of an animal; tale=a story|Grandpa told a funny ___.|tale
wait=to stay until something happens; weight=how heavy something is|Please ___ for me.|wait
wait=to stay until something happens; weight=how heavy something is|What is the ___ of this box?|weight
wood=material from trees; would=a helper word, like "would you"|The table is made of ___.|wood
wood=material from trees; would=a helper word, like "would you"|___ you like some juice?|Would
ate=past of eat; eight=the number 8|She ___ her lunch.|ate
ate=past of eat; eight=the number 8|There are ___ planets.|eight
bare=not covered; bear=an animal, or to carry|The floor was ___.|bare
bare=not covered; bear=an animal, or to carry|A ___ ate the berries.|bear
be=to exist; bee=an insect that makes honey|I want to ___ a teacher.|be
be=to exist; bee=an insect that makes honey|A ___ landed on the flower.|bee
blew=moved air out; blue=a color|The wind ___ the leaves away.|blew
blew=moved air out; blue=a color|The sky is ___.|blue
brake=a way to stop a vehicle; break=to split, or a rest|Press the ___ to stop the bike.|brake
brake=a way to stop a vehicle; break=to split, or a rest|Be careful not to ___ the glass.|break
buy=to purchase; by=near, or made by; bye=goodbye|I want to ___ a new hat.|buy
buy=to purchase; by=near, or made by; bye=goodbye|The book was written ___ my aunt.|by
buy=to purchase; by=near, or made by; bye=goodbye|She waved and said ___.|bye
cell=a tiny unit of life, or a small room; sell=to trade for money|Every plant is made of one or more cells; each ___ is tiny.|cell
cell=a tiny unit of life, or a small room; sell=to trade for money|We will ___ lemonade at the fair.|sell
dear=loved; deer=an animal with antlers|She is a ___ friend.|dear
dear=loved; deer=an animal with antlers|A ___ crossed the road.|deer
die=to stop living; dye=to change color|Flowers ___ without water.|die
die=to stop living; dye=to change color|We will ___ the shirt red.|dye
fair=just, or a festival; fare=the cost of a ride|It is not ___ to cut in line.|fair
fair=just, or a festival; fare=the cost of a ride|The bus ___ is two dollars.|fare
flea=a tiny jumping insect; flee=run away|The dog has a ___.|flea
flea=a tiny jumping insect; flee=run away|People ___ from the fire.|flee
for=on behalf of; four=the number 4; fore=the front|This gift is ___ you.|for
for=on behalf of; four=the number 4; fore=the front|A square has ___ sides.|four
hair=what grows on your head; hare=a fast animal like a rabbit|She brushed her ___.|hair
hair=what grows on your head; hare=a fast animal like a rabbit|The ___ raced the tortoise.|hare
heal=to get better; heel=the back of your foot|A cut will ___ in a week.|heal
heal=to get better; heel=the back of your foot|My ___ hurts from the new shoes.|heel
hi=hello; high=far up|She said ___ to everyone.|hi
hi=hello; high=far up|The kite flew ___ in the sky.|high
hour=60 minutes; our=belongs to us|The movie lasts one ___.|hour
hour=60 minutes; our=belongs to us|We cleaned ___ room.|our
in=inside; inn=a small hotel|The cat is ___ the box.|in
in=inside; inn=a small hotel|We slept at an ___ by the lake.|inn
mail=letters; male=a boy or man|The ___ carrier came at noon.|mail
mail=letters; male=a boy or man|A rooster is a ___ chicken.|male
meat=animal flesh as food; meet=to come together|We grilled the ___.|meat
meat=animal flesh as food; meet=to come together|Let’s ___ at the library.|meet
one=the number 1; won=got first place|I have ___ pencil.|one
one=the number 1; won=got first place|Our team ___ the game.|won
pair=two of something; pear=a fruit; pare=to peel or trim|I need a ___ of shoes.|pair
pair=two of something; pear=a fruit; pare=to peel or trim|The ___ was ripe and sweet.|pear
pair=two of something; pear=a fruit; pare=to peel or trim|Please ___ the apple with a knife.|pare
pause=a short stop; paws=animal feet|Hit ___ and the video stops.|pause
pause=a short stop; paws=animal feet|The cat licked its ___.|paws
principal=the head of a school, or main; principle=a rule or belief|The ___ spoke at the assembly.|principal
principal=the head of a school, or main; principle=a rule or belief|Honesty is an important ___.|principle
rain=water from clouds; reign=to rule as king or queen; rein=a strap to steer a horse|Take an umbrella; it may ___.|rain
rain=water from clouds; reign=to rule as king or queen; rein=a strap to steer a horse|The queen’s ___ lasted fifty years.|reign
rain=water from clouds; reign=to rule as king or queen; rein=a strap to steer a horse|Pull the ___ to turn the horse.|rein
role=a part in a play; roll=a small bread, or to turn over and over|She got the lead ___ in the play.|role
role=a part in a play; roll=a small bread, or to turn over and over|I ate a warm ___ with butter.|roll
sail=to travel on a boat; sale=a time when prices are lower|We will ___ across the bay.|sail
sail=to travel on a boat; sale=a time when prices are lower|Shoes are on ___ today.|sale
scene=part of a play or a view; seen=past of see|That is a pretty ___ by the lake.|scene
scene=part of a play or a view; seen=past of see|Have you ___ my keys?|seen
some=a few; sum=the answer to adding|I ate ___ grapes.|some
some=a few; sum=the answer to adding|The ___ of 4 and 5 is 9.|sum
stair=one step; stare=to look for a long time|He tripped on the top ___.|stair
stair=one step; stare=to look for a long time|It is rude to ___.|stare
stake=a pointed post; steak=a slice of meat|Hammer the ___ into the ground.|stake
stake=a pointed post; steak=a slice of meat|Dad grilled a ___.|steak
sweet=tasting like sugar; suite=a set of rooms|The candy was very ___.|sweet
sweet=tasting like sugar; suite=a set of rooms|They stayed in a hotel ___.|suite
threw=tossed; through=from one side to the other|She ___ the ball to me.|threw
threw=tossed; through=from one side to the other|We walked ___ the tunnel.|through
toe=a part of your foot; tow=to pull behind|I stubbed my big ___.|toe
toe=a part of your foot; tow=to pull behind|A truck came to ___ the car.|tow
vain=too proud of yourself; vein=a blood tube; vane=a spinning pointer|The ___ prince looked in every mirror.|vain
vain=too proud of yourself; vein=a blood tube; vane=a spinning pointer|Blood moves through a ___.|vein
vain=too proud of yourself; vein=a blood tube; vane=a spinning pointer|The weather ___ shows the wind direction.|vane
waist=the middle of your body; waste=to use badly, or trash|The belt goes around your ___.|waist
waist=the middle of your body; waste=to use badly, or trash|Do not ___ water.|waste
war=fighting between countries; wore=had on|The long ___ finally ended.|war
war=fighting between countries; wore=had on|She ___ a red scarf.|wore
weak=not strong; week=seven days|The baby bird was ___.|weak
weak=not strong; week=seven days|There are seven days in a ___.|week
yolk=the yellow part of an egg; yoke=a wooden bar that joins oxen|Separate the ___ from the egg white.|yolk
yolk=the yellow part of an egg; yoke=a wooden bar that joins oxen|The oxen wore a wooden ___.|yoke
allowed=permitted; aloud=out loud|Dogs are not ___ in the store.|allowed
allowed=permitted; aloud=out loud|Please read the poem ___.|aloud
board=a flat piece of wood, or to get on; bored=not interested|Write it on the ___.|board
board=a flat piece of wood, or to get on; bored=not interested|The movie was so slow I was ___.|bored
cereal=breakfast grain food; serial=happening in a series|I ate a bowl of ___.|cereal
cereal=breakfast grain food; serial=happening in a series|The ___ number is on the back.|serial
coarse=rough; course=a path, or a class|The sandpaper is very ___.|coarse
coarse=rough; course=a path, or a class|We took a golf ___.|course
council=a group that makes decisions; counsel=advice|The town ___ voted yes.|council
council=a group that makes decisions; counsel=advice|She gave me good ___.|counsel
current=happening now, or a flow; currant=a small dried berry|The river’s ___ is strong.|current
current=happening now, or a flow; currant=a small dried berry|The scone had a ___ in it.|currant
dew=tiny drops on grass; due=expected, or owed|The grass was wet with morning ___.|dew
dew=tiny drops on grass; due=expected, or owed|The paper is ___ on Friday.|due
guessed=gave an answer without knowing; guest=a visitor|She ___ the right number.|guessed
guessed=gave an answer without knowing; guest=a visitor|We have a ___ for dinner.|guest
idle=not working; idol=a hero, or a statue worshiped|The engine sat ___.|idle
idle=not working; idol=a hero, or a statue worshiped|The singer is her ___.|idol
lessen=to make smaller; lesson=something you learn|Rest can ___ your pain.|lessen
lessen=to make smaller; lesson=something you learn|Today’s ___ was about fractions.|lesson
medal=a prize you wear; meddle=to interfere|She won a gold ___.|medal
medal=a prize you wear; meddle=to interfere|Please do not ___ in my business.|meddle
mist=a thin fog; missed=did not hit or catch|A light ___ covered the hills.|mist
mist=a thin fog; missed=did not hit or catch|He ___ the bus.|missed
patience=staying calm while waiting; patients=people a doctor treats|Waiting in line takes ___.|patience
patience=staying calm while waiting; patients=people a doctor treats|The nurse helped many ___.|patients
profit=money gained; prophet=a person who speaks for God or predicts|The shop made a big ___.|profit
profit=money gained; prophet=a person who speaks for God or predicts|The ancient ___ warned the people.|prophet
stationary=not moving; stationery=paper and pens|Stay ___ while I take the photo.|stationary
stationary=not moving; stationery=paper and pens|She bought pretty ___ for letters.|stationery
wail=a loud cry; whale=a huge sea animal|The baby let out a ___.|wail
wail=a loud cry; whale=a huge sea animal|A blue ___ is the biggest animal.|whale
grate=to shred, or a metal frame; great=very good, or large|Please ___ the cheese.|grate
grate=to shred, or a metal frame; great=very good, or large|You did a ___ job.|great
mane=long hair on a lion’s neck; main=most important|The lion shook its ___.|mane
mane=long hair on a lion’s neck; main=most important|The ___ road was closed.|main
band=a music group; banned=not allowed|The ___ played loudly.|band
band=a music group; banned=not allowed|Phones are ___ in the library.|banned
berry=a small fruit; bury=to cover with earth|I picked a ripe ___.|berry
berry=a small fruit; bury=to cover with earth|Dogs like to ___ bones.|bury
cent=a coin; scent=a smell; sent=past of send|One ___ is worth a penny.|cent
cent=a coin; scent=a smell; sent=past of send|The flower has a sweet ___.|scent
cent=a coin; scent=a smell; sent=past of send|I ___ a letter yesterday.|sent
chews=bites food; choose=to pick|She ___ her food slowly.|chews
chews=bites food; choose=to pick|Please ___ a book.|choose
creak=a squeaky sound; creek=a small stream|The old door made a ___.|creak
creak=a squeaky sound; creek=a small stream|We waded in the ___.|creek
days=24-hour periods; daze=a confused state|There are seven ___ in a week.|days
days=24-hour periods; daze=a confused state|He walked around in a ___.|daze
fir=an evergreen tree; fur=an animal’s hair|A tall ___ stood by the cabin.|fir
fir=an evergreen tree; fur=an animal’s hair|The rabbit’s ___ is soft.|fur
gorilla=a large ape; guerrilla=a small group fighting in a war|The ___ beat its chest.|gorilla
heard=past of hear; herd=a group of cattle|I ___ a loud noise.|heard
heard=past of hear; herd=a group of cattle|The ___ crossed the field.|herd
lose=to not win, or misplace; loose=not tight|Try not to ___ your keys.|lose
lose=to not win, or misplace; loose=not tight|My tooth is ___.|loose
or=a choice word; oar=a paddle for a boat; ore=rock with metal in it|Do you want tea ___ juice?|or
or=a choice word; oar=a paddle for a boat; ore=rock with metal in it|He pulled hard on the ___.|oar
or=a choice word; oar=a paddle for a boat; ore=rock with metal in it|Miners dug up iron ___.|ore
pail=a bucket; pale=light in color|She filled the ___ with sand.|pail
pail=a bucket; pale=light in color|He turned ___ when he saw the spider.|pale
passed=went by; past=time before now|A car ___ us on the road.|passed
passed=went by; past=time before now|In the ___ people rode horses.|past
real=true; reel=a spool, or a lively dance|Is that a ___ diamond?|real
real=true; reel=a spool, or a lively dance|He wound the fishing line onto the ___.|reel
ring=a circle of metal, or to make a bell sound; wring=to twist and squeeze|The bell will ___ at noon.|ring
ring=a circle of metal, or to make a bell sound; wring=to twist and squeeze|___ out the wet towel.|Wring
sole=bottom of a shoe, or only; soul=spirit|The ___ of my shoe has a hole.|sole
sole=bottom of a shoe, or only; soul=spirit|The music touched her ___.|soul
tide=the rise and fall of the sea; tied=fastened with a knot|The ___ comes in twice a day.|tide
tide=the rise and fall of the sea; tied=fastened with a knot|He ___ his shoes.|tied
wade=to walk in water; weighed=measured how heavy|We will ___ across the shallow stream.|wade
wade=to walk in water; weighed=measured how heavy|She ___ the apples on the scale.|weighed
`).filter(r => r[0] !== undefined);
  // group by first column
  const grp = {};
  G.forEach(r => { (grp[r[0]] = grp[r[0]] || { m: r[0], s: [] }).s.push([r[1], r[2]]); });
  const keys = Object.keys(grp).filter(k => k.split(';').length >= 2);
  const items = [];
  keys.forEach(k => {
    const ws = k.split(';').map(x => { const [w, m] = x.trim().split('='); return { w: w.trim(), m: (m || '').trim() }; });
    const names = ws.map(x => x.w);
    const qs = [];
    grp[k].s.forEach(([sen, ans]) => {
      const opts = names.slice();
      const right = ans.charAt(0) === ans.charAt(0).toUpperCase() ? ans.toLowerCase() : ans;
      const optsC = opts.map(o => ans.charAt(0) === ans.charAt(0).toUpperCase() && sen.startsWith('___') ? cap(o) : o);
      const aC = ans;
      if (!optsC.includes(aC)) throw new Error('hp ' + k + ' ' + ans);
      const w = optsC.filter(o => o !== aC); if (w.length < 2) w.push(oth(['hear', 'bare', 'cell', 'vein', 'tide', 'real', 'pause'], names, 1)[0]);
      const mean = ws.find(x => x.w.toLowerCase() === aC.toLowerCase());
      qs.push(mc('Which word fits? "' + sen + '"', aC, w, aC + ' means ' + (mean ? mean.m : '') + '.'));
    });
    const pick = ws[Math.floor(Math.random() * ws.length)];
    items.push({ t: names.join(' / '), d: ws.map(x => x.w + ': ' + x.m).join('.\n'), m: 'sound alike', s: names[0],
      qs, _ws: ws });
  });
  // meaning questions added after we know all words
  const FW = items.map(i => i._ws[0].w);
  items.forEach(it => { const w = it._ws[0]; it.qs.push(mc('Which word means "' + w.m + '"?', w.w, it._ws.slice(1).map(x => x.w).concat(oth(FW, [w.w], 1)), w.w + ' = ' + w.m + '.')); delete it._ws; });
  add({ id: 'homoph', n: 'Homophones', intro: 'Homophones sound the same but have different spellings and meanings, like "to", "too" and "two". Your ear cannot help here. The meaning of the sentence tells you which spelling to use.',
    how: 'Ask what the word means in the sentence, then pick the spelling that has that meaning.', items,
    extra: [mc('Which sentence uses the right word?', 'Their dog is friendly.', ['There dog is friendly.', 'They’re dog is friendly.', 'Thair dog is friendly.'], 'Their = belongs to them.'),
            mc('Which sentence uses the right word?', 'It’s a nice day.', ['Its a nice day.', 'Its’ a nice day.', 'Is a nice day.'], 'It’s = it is.')],
    make: [{ p: 'Pick a set of homophones (like flour / flower). Write one sentence that uses BOTH words correctly.', min: 30 }, { p: 'Write a sentence with there, their, or they’re. Circle which one you used and why.', min: 30 }] });
})();

/* 5. homographs */
add({ id: 'homog', n: 'Homographs', intro: 'Homographs are words that are spelled the same but mean different things. In this list the pronunciation stays the same too. Context tells you which meaning is meant.',
  how: 'Look at the other words in the sentence. They give clues to the right meaning.',
  items: L(`
bat|a flying mammal|a stick for hitting a ball|A bat hung upside down in the cave.|He swung the bat and hit a home run.
bark|the sound a dog makes|the outside covering of a tree|The dog began to bark.|The bark of the oak tree is rough.
bank|a place that keeps money|the side of a river|She put her savings in the bank.|We fished from the river bank.
can|a metal container|is able to|Put the can in the recycling bin.|She can swim very fast.
club|a group with a shared interest|a heavy stick|I joined the chess club.|The caveman carried a club.
crane|a tall bird|a machine that lifts heavy things|A crane stood in the shallow water.|A crane lifted the steel beam.
date|a day on the calendar|a sweet brown fruit|What is today’s date?|I ate a date for a snack.
duck|a water bird|to lower your head quickly|A duck swam in the pond.|Duck or you will hit the branch.
fair|a festival with rides|just and equal|We rode the Ferris wheel at the fair.|The referee was fair to both teams.
fan|something that blows cool air|a person who loves a team or star|Turn on the fan, it is hot.|She is a big fan of the team.
file|a folder of papers|a tool for smoothing|Put the paper in the file.|Use a file to smooth the edge.
jam|fruit spread|a crowd or blockage|I spread jam on my toast.|A traffic jam blocked the road.
kind|a type|caring and gentle|What kind of dog is that?|She is kind to everyone.
lap|the top of your legs when sitting|one trip around a track|The cat sat in my lap.|He ran one more lap.
left|the opposite of right|went away|Turn left at the light.|She left early.
light|not heavy|brightness from a lamp|The box is very light.|Turn on the light.
match|a small stick that makes fire|a contest|Strike a match to light the candle.|We won the soccer match.
mean|unkind|to have a certain meaning|Do not be mean to others.|What does this word mean?
mouse|a small rodent|a computer pointing device|A mouse ran across the floor.|Click the mouse to open the file.
nail|a thin metal spike|the hard part of a fingertip|Hammer the nail into the board.|She painted every nail pink.
novel|a long story book|new and different|I am reading a novel.|That is a novel idea.
palm|the inside of your hand|a tropical tree|He held the coin in his palm.|A palm tree grew by the beach.
park|a place with grass and trees|to leave a car in a spot|We played at the park.|Please park the car here.
pitcher|a container for pouring|a baseball player who throws|Pour water from the pitcher.|The pitcher threw a fastball.
plant|a living thing that grows in soil|a factory|Water the plant.|My uncle works at a car plant.
pool|a place to swim|a game like billiards|We swam in the pool.|He is good at pool.
ring|a piece of jewelry|to make a bell sound|She wore a gold ring.|Please ring the bell.
rock|a stone|to move back and forth|He picked up a rock.|Rock the baby gently.
saw|a tool for cutting wood|past of see|Dad used a saw on the plank.|I saw a rainbow.
scale|a tool for weighing|the small plates on a fish|Stand on the scale.|A fish scale shines in the sun.
season|spring, summer, fall or winter|to add salt and spices|Summer is my favorite season.|Season the soup with salt.
seal|a sea animal|to close tightly|The seal clapped its flippers.|Seal the envelope.
spring|the season after winter|a coil of metal|Flowers bloom in spring.|The bed has a broken spring.
star|a bright point in the night sky|a famous performer|The star twinkled.|She is a movie star.
tip|extra money for good service|the pointed end|Leave a tip for the waiter.|The tip of the pencil broke.
trunk|an elephant’s nose|the storage space in a car|The elephant lifted a log with its trunk.|Put the bags in the trunk.
watch|a small clock on your wrist|to look at something|He checked his watch.|We watch a movie on Friday.
well|a hole that holds water|in a good way|They drew water from the well.|She sings well.
yard|the grass space around a house|three feet|The kids play in the yard.|The cloth is one yard long.
bear|a large furry animal|to carry or put up with|A bear slept in the cave.|I cannot bear that noise.
cap|a hat|a lid|He wore a baseball cap.|Put the cap on the bottle.
change|coins|to make different|I have change in my pocket.|I will change my shirt.
chip|a thin crunchy snack|a small piece broken off|I ate a potato chip.|There is a chip in the plate.
bowl|a dish for soup or cereal|to roll a ball at pins|She poured cereal into a bowl.|We go to bowl on Saturdays.
order|a request for food|a neat arrangement|He gave his order to the waiter.|Put the books in order.
pen|a writing tool|a fenced area for animals|Sign with a pen.|The pig is in the pen.
point|the sharp end|a score in a game|The point of the pin is sharp.|She scored one point.
`).map(r => { const [w, a, b, sa, sb] = r;
    return { t: w, d: w + ' can mean "' + a + '" or "' + b + '".\n' + sa + '\n' + sb, m: a + ' / ' + b, s: w,
      qs: [mc('In this sentence, what does "' + w + '" mean? "' + sa + '"', a, [b], 'The clues in the sentence point to "' + a + '".'),
           mc('In this sentence, what does "' + w + '" mean? "' + sb + '"', b, [a], 'The clues in the sentence point to "' + b + '".')] }; }),
  extra: [], make: [{ p: 'Choose a homograph (bat, bark, bank, fair). Write two sentences that use it with different meanings.', min: 40 }, { p: 'Find a new homograph not on the list. Write both meanings.', min: 25 }] });

/* 6. heteronyms */
add({ id: 'heter', n: 'Heteronyms', intro: 'Heteronyms are words spelled the same but said differently, and the meaning changes with the sound. "Lead the way" and "a lead pipe" are not said alike.',
  how: 'Use the rest of the sentence to decide the meaning, then you know how to say it.',
  items: L(`
lead|LEED|to guide|Follow me and I will lead the way.|LED|a heavy gray metal|The old pipe was made of lead.
tear|TEER|a drop from the eye|A tear ran down her cheek.|TAIR|to rip|Do not tear the paper.
wind|WIND|moving air|The wind blew the leaves.|WYND|to turn or twist|Wind the string around the stick.
bow|BOH|a ribbon knot, or a tool for shooting arrows|She tied a bow in her hair.|BOW (like "cow")|to bend at the waist|Actors bow at the end of the play.
bass|BAYSS|a low sound in music|He plays the bass guitar.|BASS (like "mass")|a kind of fish|We caught a bass in the lake.
close|KLOHZ|to shut|Please close the door.|KLOHS|near|The store is close to my house.
live|LIV|to be alive or reside|I live in Georgia.|LYVE|happening right now, not recorded|We watched the live concert.
minute|MIN-it|sixty seconds|Wait one minute.|my-NOOT|very tiny|The scientist studied minute details.
dove|DUHV|a type of bird|A dove sat on the fence.|DOHV|past tense of dive|She dove into the pool.
row|ROH|to paddle a boat, or a line|We row the boat across the lake.|ROW (like "cow")|a noisy argument|The twins had a row about the game.
sow|SOH|to plant seeds|Farmers sow seeds in spring.|SOW (like "cow")|an adult female pig|The sow fed her piglets.
wound|WOOND|an injury|The nurse cleaned the wound.|WOWND|past tense of wind|He wound the clock.
does|DUZ|acts or performs|She does her homework.|DOHZ|female deer|Two does ate in the meadow.
polish|POL-ish|to rub until shiny|I will polish my shoes.|POH-lish|from Poland|She speaks Polish.
refuse|ri-FYOOZ|to say no|I refuse to give up.|REF-yoos|garbage|Put the refuse in the can.
resume|ri-ZOOM|to start again|We will resume class after the bell.|REZ-oo-may|a paper listing your jobs|He wrote his resume.
invalid|in-VAL-id|not valid|The ticket was invalid.|IN-vuh-lid|a person who is sick or disabled|The invalid rested in bed.
content|KON-tent|what is inside something|Read the content of the letter.|kun-TENT|happy and satisfied|The cat looked content.
entrance|EN-truns|the way in|Meet me at the entrance.|en-TRANS|to fill with wonder|The music will entrance the crowd.
use|YOOZ|to put to work|I use a pencil.|YOOS|a purpose|What is the use of this tool?
excuse|ek-SKYOOZ|to forgive|Please excuse my mistake.|ek-SKYOOSS|a reason given|What is your excuse for being late?
house|HOWZ|to give shelter to|The barn will house the horses.|HOWSS|a building to live in|They bought a house.
sewer|SOH-er|a person who sews|The sewer fixed the torn jacket.|SOO-er|an underground drain|Rainwater runs into the sewer.
read|REED|to look at words and understand|I like to read at night.|RED|past tense of read|I read that book last week.
axes|AK-siz|more than one axe|The campers brought two axes.|AK-seez|more than one axis|A graph has two axes.
buffet|buh-FAY|a self-serve meal|We ate at a buffet.|BUF-it|to hit again and again|Waves buffet the ship.
desert|DEZ-ert|a dry sandy land|The desert is hot.|di-ZERT|to leave behind|Do not desert your friends.
separate|SEP-uh-rit|apart from others|The twins sleep in separate rooms.|SEP-uh-rayt|to divide|Separate the red socks from the white.
graduate|GRAJ-oo-it|a person who finished school|She is a college graduate.|GRAJ-oo-ayt|to finish school|He will graduate in June.
estimate|ES-tuh-mit|a rough guess|Give me an estimate.|ES-tuh-mayt|to make a rough guess|Estimate how many beans are in the jar.
lives|LIVZ|exists or resides|She lives next door.|LYVZ|more than one life|A cat is said to have nine lives.
moderate|MOD-er-it|medium|Enjoy a moderate walk.|MOD-er-ayt|to lead a discussion|She will moderate the debate.
`).map(r => { const [w, p1, m1, s1, p2, m2, s2] = r;
    return { t: w, d: w + ' can be said two ways.\n' + p1 + ': ' + m1 + '. ' + s1 + '\n' + p2 + ': ' + m2 + '. ' + s2, m: p1 + ' / ' + p2, s: w,
      qs: [mc('How do you say "' + w + '" here? "' + s1 + '"', p1, [p2], 'Here it means "' + m1 + '", said ' + p1 + '.'),
           mc('How do you say "' + w + '" here? "' + s2 + '"', p2, [p1], 'Here it means "' + m2 + '", said ' + p2 + '.')] }; }),
  extra: [mc('What do you call words that are spelled the same but said differently, with different meanings?', 'heteronyms', ['homophones', 'synonyms', 'palindromes'], 'Hetero = different. Same spelling, different sound.')],
  make: [{ p: 'Pick a heteronym. Write two sentences, one for each pronunciation, and add the sound in capitals after each.', min: 45 }, { p: 'Write one sentence that uses "wind" two ways (air and to turn).', min: 25 }] });

/* 7. eye rhymes */
(function () {
  const E = L(`
love|move|LUV|MOOV
cough|dough|KOFF|DOH
bough|rough|BOW (cow)|RUFF
cost|ghost|KOST|GOHST
bomb|tomb|BOM|TOOM
mind|wind (air)|MYND|WIND
give|dive|GIV|DYVE
have|save|HAV|SAYV
one|stone|WUN|STOHN
done|bone|DUN|BOHN
gone|phone|GAWN|FOHN
come|home|KUM|HOHM
flood|food|FLUD|FOOD
blood|mood|BLUD|MOOD
great|heat|GRAYT|HEET
steak|beak|STAYK|BEEK
dead|bead|DED|BEED
break|freak|BRAYK|FREEK
watch|catch|WOCH|KACH
word|ford|WURD|FORD
worm|storm|WURM|STORM
bowl|howl|BOHL|HOWL
heard|beard|HURD|BEERD
good|food|GUD|FOOD
pint|mint|PYNT|MINT
touch|couch|TUCH|KOWCH
daughter|laughter|DAW-ter|LAF-ter
breath|heath|BRETH|HEETH
lose|hose|LOOZ|HOHZ
sew|few|SOH|FYOO
does|goes|DUZ|GOHZ
most|lost|MOHST|LAWST
post|cost|POHST|KAWST
height|weight|HYTE|WAYT
shove|stove|SHUV|STOHV
plough|enough|PLOW|ee-NUF
tough|though|TUF|THOH
wasp|clasp|WOSP|KLASP
`);
  const T = L(`
blue|through
eight|great
pain|reign
sea|key
pole|soul
too|shoe
pie|buy
slay|weigh
fair|where
dough|toe
phone|moan
queue|view
`);
  const items = [];
  E.forEach(([a, b, pa, pb]) => items.push({ t: a + ' / ' + b, d: 'Eye rhyme: they look like they rhyme, but they do not. ' + a + ' is said ' + pa + ' and ' + b + ' is said ' + pb + '.', m: 'looks like a rhyme', s: a + ' / ' + b,
    qs: [mc('Do "' + a + '" and "' + b + '" rhyme when you say them?', 'No, it is an eye rhyme', ['Yes, a true rhyme'], a + ' = ' + pa + ' and ' + b + ' = ' + pb + '.')] }));
  T.forEach(([a, b]) => items.push({ t: a + ' / ' + b, d: 'A true rhyme that does NOT look alike. They sound the same, but the spellings are different.', m: 'rhymes, looks different', s: a + ' / ' + b,
    qs: [mc('Do "' + a + '" and "' + b + '" rhyme when you say them?', 'Yes, a true rhyme', ['No, it is an eye rhyme'], 'They sound alike even though they are spelled differently.')] }));
  add({ id: 'eyer', n: 'Eye rhymes', intro: 'An eye rhyme looks like it should rhyme, but it does not when you say it, like "love" and "move". The opposite also happens: words that rhyme but look different, like "blue" and "through".',
    how: 'Rhyme lives in the ear, not the eye. Say both words aloud before you decide.', items,
    extra: [mc('What is an eye rhyme?', 'Words that look like they rhyme but do not sound alike', ['Words that rhyme but are spelled differently', 'Two words with the same meaning', 'A rhyme in the middle of a line'], 'Eye rhymes fool your eyes, not your ears.')],
    make: [{ p: 'Find an eye rhyme pair that is NOT on the list. Write the pair and how each word sounds.', min: 15 }, { p: 'Write a two-line poem that ends with a true rhyme that is spelled differently (like blue / through).', min: 25 }] });
})();

/* 8. portmanteaus */
(function () {
  const P = L(`
brunch|breakfast|lunch
smog|smoke|fog
motel|motor|hotel
spork|spoon|fork
chortle|chuckle|snort
galumph|gallop|triumph
podcast|iPod|broadcast
blog|web|log
camcorder|camera|recorder
cyborg|cybernetic|organism
ginormous|gigantic|enormous
guesstimate|guess|estimate
hangry|hungry|angry
infomercial|information|commercial
jeggings|jeans|leggings
liger|lion|tiger
mockumentary|mock|documentary
moped|motor|pedal
netiquette|net|etiquette
Pokemon|pocket|monsters
sitcom|situation|comedy
skort|skirt|shorts
staycation|stay|vacation
telethon|television|marathon
tween|between|teen
vlog|video|blog
webinar|web|seminar
workaholic|work|alcoholic
zonkey|zebra|donkey
Spanglish|Spanish|English
chillax|chill|relax
frenemy|friend|enemy
cosplay|costume|play
bromance|brother|romance
humongous|huge|monstrous
modem|modulator|demodulator
malware|malicious|software
Eurasia|Europe|Asia
mocktail|mock|cocktail
edutainment|education|entertainment
electrocute|electric|execute
emoticon|emotion|icon
travelogue|travel|monologue
transistor|transfer|resistor
simulcast|simultaneous|broadcast
`);
  const B = P.map(r => r[1] + ' + ' + r[2]);
  const D = 'bottle garden pencil sandwich window button forest river basket';
  add({ id: 'portm', n: 'Portmanteaus', intro: 'A portmanteau (port-MAN-toe) blends two words into one new word, like "brunch" from breakfast and lunch. Lewis Carroll used the name for words he made up, like "chortle".',
    how: 'Look for pieces of two words stuck together, usually the start of one and the end of the other.',
    items: P.map(([w, a, b]) => ({ t: w, d: w + ' = ' + a + ' + ' + b + '.', m: a + ' + ' + b, s: w,
      qs: [mc('Which two words blend to make "' + w + '"?', a + ' + ' + b, oth(B, [a + ' + ' + b]), w + ' is a portmanteau of ' + a + ' and ' + b + '.'),
           mc('Which of these is a blend of two words?', w, oth(D.split(' '), []), w + ' = ' + a + ' + ' + b + '.')] })),
    extra: [], make: [{ p: 'Invent a new portmanteau. Write the word, the two words it blends, and what it means.', min: 30 }, { p: 'Blend two foods or two animals into a funny new word and describe it.', min: 25 }] });
})();
})();

(function () {
'use strict';
const { sh, L, uniq, oth, mc, tp, cap, letters, isPal, srt, isPan, rev, add, pairItems } = WPLIB;

/* 9. initialisms vs acronyms */
(function () {
  const R = L(`
NASA|National Aeronautics and Space Administration|A
NATO|North Atlantic Treaty Organization|A
scuba|self-contained underwater breathing apparatus|A
laser|light amplification by stimulated emission of radiation|A
radar|radio detection and ranging|A
sonar|sound navigation and ranging|A
UNICEF|United Nations International Children’s Emergency Fund|A
AWOL|absent without official leave|A
OPEC|Organization of the Petroleum Exporting Countries|A
SWAT|Special Weapons and Tactics|A
FEMA|Federal Emergency Management Agency|A
Taser|Thomas A. Swift’s Electric Rifle|A
CAPTCHA|Completely Automated Public Turing test to tell Computers and Humans Apart|A
RAM|random access memory|A
ZIP code|Zone Improvement Plan|A
PIN|personal identification number|A
YOLO|you only live once|A
FBI|Federal Bureau of Investigation|I
CIA|Central Intelligence Agency|I
USA|United States of America|I
TV|television|I
DVD|digital versatile disc|I
USB|universal serial bus|I
ATM|automated teller machine|I
CEO|chief executive officer|I
PTA|Parent Teacher Association|I
BBC|British Broadcasting Corporation|I
NBA|National Basketball Association|I
DIY|do it yourself|I
FYI|for your information|I
IQ|intelligence quotient|I
MVP|most valuable player|I
PE|physical education|I
RSVP|répondez s’il vous plaît (please reply)|I
VIP|very important person|I
GPS|Global Positioning System|I
HTML|HyperText Markup Language|I
SAT|Scholastic Assessment Test|I
ID|identification|I
CD|compact disc|I
DJ|disc jockey|I
ETA|estimated time of arrival|I
BFF|best friends forever|I
IDK|I don’t know|I
ICU|intensive care unit|I
OMG|oh my gosh|I
PS|postscript|I
`);
  const E = R.map(r => r[1]);
  add({ id: 'acro', n: 'Initialisms and acronyms', intro: 'Both are made from the first letters of a phrase. An ACRONYM is said as a word: NASA is "NAH-suh". An INITIALISM is said one letter at a time: FBI is "eff-bee-eye".',
    how: 'Try to say it as a word. If it works, it is an acronym. If you must spell it out, it is an initialism.',
    items: R.map(([s, e, k]) => ({ t: s, d: s + ' = ' + e + '. It is ' + (k === 'A' ? 'an acronym: you say it as a word.' : 'an initialism: you say each letter.'), m: k === 'A' ? 'acronym' : 'initialism', s: s,
      qs: [mc('Is "' + s + '" an acronym (said as a word) or an initialism (said letter by letter)?', k === 'A' ? 'acronym' : 'initialism', [k === 'A' ? 'initialism' : 'acronym'], s + ' stands for ' + e + '.'),
           mc('What does "' + s + '" stand for?', e, oth(E, [e]), s + ' = ' + e + '.')] })),
    extra: [mc('FBI is said "eff-bee-eye". What is it?', 'an initialism', ['an acronym', 'a portmanteau', 'a palindrome'], 'Letters are said one by one.'), mc('NASA is said "NAH-suh". What is it?', 'an acronym', ['an initialism', 'an anagram', 'a contraction'], 'It is said as a word.')],
    make: [{ p: 'Make up an acronym for your class or club. Write the letters and the words they stand for.', min: 25 }, { p: 'Write three initialisms you see every day and what each stands for.', min: 30 }] });
})();

/* 10. collective nouns */
(function () {
  const R = L(`
crows|murder
owls|parliament
lions|pride
geese on the ground|gaggle
geese in the air|skein
fish|school
whales|pod
dolphins|pod
cattle|herd
elephants|herd
sheep|flock
birds|flock
wolves|pack
bees|swarm
ants|colony
monkeys|troop
starlings|murmuration
larks|exaltation
ravens|unkindness
finches|charm
giraffes|tower
rhinoceroses|crash
hippopotamuses|bloat
zebras|dazzle
tigers|ambush
leopards|leap
ferrets|business
mice|mischief
cats|clowder
kittens|kindle
puppies|litter
frogs|army
toads|knot
alligators|congregation
bears|sloth
kangaroos|mob
otters|romp
apes|shrewdness
gorillas|band
hyenas|cackle
flamingos|flamboyance
nightingales|watch
eagles|convocation
peacocks|muster
vultures|wake
hawks|kettle
penguins|waddle
quail|bevy
turkeys|rafter
ducks on the water|paddling
herons|siege
buffalo|obstinacy
donkeys|pace
camels|caravan
horses|stud
locusts|plague
gnats|cloud
turtles|bale
lizards|lounge
hens|brood
chickens|peep
sharks|shiver
jellyfish|smack
stingrays|fever
porcupines|prickle
moles|labor
bats|colony
squirrels|scurry
cockroaches|intrusion
badgers|cete
foxes|skulk
pheasants|bouquet
oysters|bed
whales|gam
bees|hive
swans|bevy
cranes|sedge
`);
  const seen = {}; const rows = R.filter(r => { const k = r[0]; if (seen[k]) return false; seen[k] = 1; return true; });
  const GEN = ['herd', 'flock', 'school', 'pack', 'swarm', 'colony', 'troop', 'band', 'army', 'mob', 'cloud', 'plague', 'bevy'];   // everyday group words: "a herd of horses" is right too, so never a wrong choice
  const noun = rows.map(r => r[1]).filter(n => !GEN.includes(n)), an = c => (/^[aeiou]/.test(c) ? 'an ' : 'a ') + c;   // an army, an obstinacy
  add({ id: 'collect', n: 'Collective nouns for animals', intro: 'A collective noun names a group. Some animal groups have surprising names, like a murder of crows or a parliament of owls. Many of these are old and playful, and some groups have more than one name.',
    how: 'Learn the funny ones by picturing the animal: crows look dark and tough, owls look wise like lawmakers.',
    items: rows.map(([a, c]) => ({ t: an(c) + ' of ' + a, d: 'A group of ' + a + ' is called ' + an(c) + '.', m: an(c), s: an(c) + ' of ' + a,
      qs: [mc('A group of ' + a + ' is called a…', an(c), oth(noun.map(an), [an(c)]), an(c) + ' of ' + a + '.'),
           mc('A group called "' + c + '" is made of which animal?', a, oth(rows.filter(r => r[1] !== c).map(r => r[0]), [a]), an(c) + ' of ' + a + '.')] })),
    extra: [], make: [{ p: 'Invent a fun new collective noun for a group of animals (or things in school). Write it like "a ___ of ___" and say why it fits.', min: 25 }, { p: 'Pick a real collective noun from the list and draw it in words: describe what a whole group looks like.', min: 40 }] });
  WPLIB.CATS[WPLIB.CATS.length - 1].gen = GEN;   // Spot It never offers these as a wrong group name (see SX below)
})();

/* 11. anagrams */
(function () {
  const G = ['listen silent enlist tinsel inlets', 'evil vile live veil', 'dusty study', 'night thing', 'angel angle glean', 'cinema iceman', 'earth heart hater', 'Elvis lives', 'stressed desserts', 'save vase', 'dear read dare', 'lemon melon', 'below elbow bowel', 'state taste', 'stone notes tones onset', 'races scare cares acres', 'steal least tales slate', 'resist sister', 'tea eat ate', 'mate team tame meat', 'cheater teacher', 'schoolmaster the classroom', 'dormitory dirty room', 'astronomer moon starer', 'the eyes they see', 'conversation voices rant on', 'a gentleman elegant man', 'debit card bad credit', 'the Morse code here come dots', 'eleven plus two twelve plus one', 'Statue of Liberty built to stay free', 'a decimal point I’m a dot in place', 'school master the classroom', 'listen to this silent hot is', 'astronomers no more stars', 'clint eastwood old west action', 'the earthquakes that queer shake', 'a stitch in time’s not meant', 'rescue secure', 'brag grab', 'diet edit tide tied', 'loop pool polo', 'pots stop spot tops post opts', 'seat east eats teas', 'drawer reward redraw', 'hasty. no', 'lived devil', 'martian marital', 'bats stab tabs', 'cat act', 'dog god', 'night thing', 'bored robed', 'snooze', 'ocean canoe', 'inch chin', 'fired fried', 'trace crate cater react caret', 'nameless salesmen', 'mad dam', 'rat art tar', 'wasp paws swap', 'lime mile emil', 'pea ape', 'sore rose', 'flow wolf fowl', 'palm lamp', 'moon mono', 'friend finder', 'tinsel listen', 'mean name amen mane', 'pale leap plea peal', 'stare tears rates aster', 'thing night', 'diary dairy', 'secure rescue recuse', 'shore horse'].filter(x => x.split(' ').length > 1 && !/hasty|snooze|emil|mono|a stitch|school master|listen to this|astronomers no|clint|earthquakes|a decimal/.test(x));
  // phrase groups are written as two phrases; individual-word groups as many words. Check every group in code: all members share one letter signature.
  const phr = [['dormitory', 'dirty room'], ['astronomer', 'moon starer'], ['the eyes', 'they see'], ['conversation', 'voices rant on'], ['a gentleman', 'elegant man'], ['debit card', 'bad credit'], ['the Morse code', 'here come dots'], ['eleven plus two', 'twelve plus one'], ['Statue of Liberty', 'built to stay free'], ['schoolmaster', 'the classroom'], ['Elvis', 'lives'], ['stressed', 'desserts'], ['cheater', 'teacher'], ['friend', 'finder']];
  phr.forEach(p => { if (srt(p[0]) !== srt(p[1])) throw new Error('anagram ' + p); });
  const words = [['listen', 'silent', 'enlist', 'tinsel', 'inlets'], ['evil', 'vile', 'live', 'veil'], ['dusty', 'study'], ['night', 'thing'], ['angel', 'angle', 'glean'], ['cinema', 'iceman'], ['earth', 'heart', 'hater'], ['save', 'vase'], ['dear', 'read', 'dare'], ['lemon', 'melon'], ['below', 'elbow', 'bowel'], ['state', 'taste'], ['stone', 'notes', 'tones', 'onset'], ['races', 'scare', 'cares', 'acres'], ['steal', 'least', 'tales', 'slate'], ['resist', 'sister'], ['mate', 'team', 'tame', 'meat'], ['rescue', 'secure'], ['brag', 'grab'], ['diet', 'edit', 'tide', 'tied'], ['loop', 'pool', 'polo'], ['pots', 'stop', 'spot', 'tops', 'post', 'opts'], ['seat', 'east', 'eats', 'teas'], ['drawer', 'reward', 'redraw'], ['bats', 'stab', 'tabs'], ['cat', 'act'], ['dog', 'god'], ['bored', 'robed'], ['ocean', 'canoe'], ['inch', 'chin'], ['fired', 'fried'], ['trace', 'crate', 'cater', 'react', 'caret'], ['mad', 'dam'], ['rat', 'art', 'tar'], ['wasp', 'paws', 'swap'], ['pea', 'ape'], ['sore', 'rose'], ['flow', 'wolf', 'fowl'], ['palm', 'lamp'], ['mean', 'name', 'amen', 'mane'], ['pale', 'leap', 'plea', 'peal'], ['stare', 'tears', 'rates', 'aster'], ['diary', 'dairy'], ['shore', 'horse']];
  words.forEach(g => g.forEach(w => { if (srt(w) !== srt(g[0])) throw new Error('ana ' + g); }));
  const all = [].concat.apply([], words);
  const items = [];
  words.forEach(g => {
    const key = g[0], correct = g[1];
    const wrongs = sh(all.filter(w => srt(w) !== srt(key) && Math.abs(w.length - key.length) <= 1)).slice(0, 3);
    items.push({ t: g.join(' = '), d: 'These words use exactly the same letters: ' + g.join(', ') + '.', m: 'same letters', s: g[0],
      qs: [mc('Which word is an anagram of "' + key + '"?', correct, wrongs, 'Same letters, new order: ' + key + ' / ' + correct + '.')] });
  });
  phr.forEach(([a, b]) => items.push({ t: a + ' = ' + b, d: 'A famous anagram: the letters of "' + a + '" can be rearranged to spell "' + b + '".', m: 'phrase anagram', s: a,
    qs: [mc('Rearrange the letters of "' + a + '". What do you get?', b, oth(phr.map(p => p[1]), [b]), a + ' → ' + b + '.')] }));
  add({ id: 'anag', n: 'Anagrams', intro: 'An anagram rearranges all the letters of a word or phrase to make a new one. "Listen" and "silent" use exactly the same letters.',
    how: 'Count the letters. Check that each letter shows up the same number of times in both words.', items,
    extra: [], make: [{ p: 'Write a pair of words that are anagrams (not from the list).', min: 5 }, { p: 'Write a sentence that uses two anagrams, like "The ___ is ___."', min: 20 }] });
})();

/* 12. spoonerisms */
(function () {
  const S = L(`
belly jeans|jelly beans
bunny phone|funny bone
flutter by|butterfly
lighting a fire|fighting a liar
a lack of pies|a pack of lies
sad bat|bad sat
tease my ears|ease my tears
shake a tower|take a shower
wave the sails|save the whales
bedding wells|wedding bells
blushing crow|crushing blow
nosy cook|cozy nook
sam handwich|ham sandwich
mad bunny|bad money
pea soup|see oop
cat flap|fat clap
queer old dean|dear old queen
a well-boiled icicle|a well-oiled bicycle
hissing my mystery lectures|missing my history lectures
fighting a liar|lighting a fire
you have hissed all my mystery lectures|you have missed all my history lectures
crook the book|book the crook
`).filter(r => !['pea soup', 'cat flap', 'mad bunny', 'fighting a liar', 'you have hissed all my mystery lectures', 'crook the book', 'hissing my mystery lectures'].includes(r[0]));
  const O = S.map(r => r[1]);
  add({ id: 'spoon', n: 'Spoonerisms', intro: 'A spoonerism swaps the starting sounds of two words, so "jelly beans" becomes "belly jeans". They are named for Reverend William Spooner of Oxford, who was famous for mixing up his words (some famous ones were probably made up by his students).',
    how: 'Find the first sound of each word, swap them, and say the result.',
    items: S.map(([s, o]) => ({ t: s, d: 'Swap the starting sounds of "' + s + '" and you get "' + o + '".', m: o, s: s,
      qs: [mc('Swap the starting sounds of "' + s + '". What was the original phrase?', o, oth(O, [o]), s + ' → ' + o + '.'),
           mc('Which phrase is the spoonerism of "' + o + '"?', s, oth(S.map(r => r[0]), [s]), o + ' → ' + s + '.')] })),
    extra: [], make: [{ p: 'Make a spoonerism from a phrase (like "ice cream" or "hot dog"). Write the original and your swap.', min: 15 }, { p: 'Write a short sentence that is a spoonerism and explain the original sentence.', min: 30 }] });
})();

/* 13. oxymorons */
(function () {
  const O = L(`
jumbo shrimp|jumbo means huge, shrimp are small
deafening silence|silence has no sound to deafen you
living dead|alive and dead
bittersweet|bitter and sweet at once
awfully good|awful is bad, good is good
old news|news is supposed to be new
open secret|a secret that everybody knows
same difference|same and different
pretty ugly|pretty and ugly
original copy|an original is not a copy
only choice|choice means more than one
act naturally|acting is not natural
definitely maybe|definite and unsure
clearly confused|clear and confused
alone together|alone and together
found missing|found and missing
civil war|war is not civil
controlled chaos|control and chaos
working vacation|work and rest
seriously funny|serious and funny
silent scream|screams are loud
random order|random has no order
minor crisis|a crisis is major
virtual reality|virtual means not real
cruel kindness|cruel and kind
passive aggressive|passive and aggressive
growing smaller|growing means bigger
small crowd|a crowd is large
accidentally on purpose|accident and purpose
sweet sorrow|sweet and sad (Shakespeare, Romeo and Juliet)
cruel to be kind|cruel and kind (Shakespeare, Hamlet)
loving hate|love and hate (Shakespeare, Romeo and Juliet)
wise fool|wise and foolish
friendly fire|fire that hurts friends
bad luck, good luck|opposites
`).filter(r => r[0] !== 'bad luck, good luck');
  const D = ['big elephant', 'red apple', 'tiny ant', 'cold ice', 'fast car', 'loud drum', 'green grass', 'hot sun', 'happy puppy', 'tall tree', 'soft pillow', 'sweet candy'];
  add({ id: 'oxy', n: 'Oxymorons', intro: 'An oxymoron puts two opposite ideas together on purpose, like "deafening silence" or "jumbo shrimp". The name itself is Greek for "sharp-dull".',
    how: 'Look for two words that seem to fight each other.',
    items: O.map(([p, w]) => ({ t: p, d: '"' + p + '": ' + w + '.', m: w, s: p,
      qs: [mc('Which of these is an oxymoron?', p, oth(D, []), 'In "' + p + '", ' + w + '.')] })),
    extra: [mc('What is an oxymoron?', 'two opposite words used together', ['two words that rhyme', 'a word that sounds like its meaning', 'a word that reads the same backward'], 'Opposites side by side.')],
    make: [{ p: 'Write an original oxymoron and use it in a sentence.', min: 25 }, { p: 'Find an oxymoron in a book, show, or song title (or on the list) and explain why it is one.', min: 30 }] });
})();

/* 14. onomatopoeia */
(function () {
  const R = L(`
buzz|a bee
hiss|a snake
sizzle|bacon in a hot pan
boom|thunder or a big explosion
crash|something falling and breaking
splash|water hitting something
drip|a leaky faucet
murmur|a soft, low voice
whisper|a soft quiet voice
thud|a heavy thing dropping
bang|a loud shot or slammed door
zoom|a fast car
click|a mouse button or a camera
clang|metal hitting metal
oink|a pig
meow|a cat
woof|a dog
moo|a cow
quack|a duck
ribbit|a frog
tweet|a small bird
cuckoo|a cuckoo bird or clock
achoo|a sneeze
hiccup|a sudden breathing jerk
burp|gas coming up from the stomach
gurgle|a stream or a baby
plop|something dropping into water
fizz|soda bubbles
pop|a balloon bursting
crackle|a campfire
snap|a twig breaking
swish|a basketball going through the net
whoosh|something moving fast through air
honk|a car horn or a goose
beep|a car horn or a computer
ding-dong|a doorbell
tick-tock|a clock
thump|a heartbeat
rustle|dry leaves
splat|something soft hitting a surface
squish|stepping in mud
squeak|a mouse or a rusty door
creak|an old door or floor
jingle|keys or small bells
clatter|dishes or pans falling
gulp|swallowing a drink fast
slurp|drinking noisily
growl|an angry dog
roar|a lion
hoot|an owl
neigh|a horse
baa|a sheep
cock-a-doodle-doo|a rooster
chirp|a cricket or small bird
tinkle|a small bell
vroom|a car engine
choo-choo|a train
knock|a hand on a door
smack|a loud kiss or a slap
`);
  const OV = [['honk', 'beep'], ['chirp', 'tweet'], ['tinkle', 'jingle'], ['murmur', 'whisper'], ['creak', 'squeak'], ['splash', 'plop']]; // sound words whose meanings overlap: never offer one as a wrong answer for the other
  add({ id: 'onoma', n: 'Onomatopoeia', intro: 'An onomatopoeia (on-uh-mat-uh-PEE-uh) is a word that sounds like the thing it names, like "buzz" or "sizzle". Different languages hear animals differently: a dog says "woof" in English but "wau-wau" in German and "ouaf" in French.',
    how: 'Say the word out loud. Does it sound like the noise?',
    items: R.map(([w, s]) => ({ t: w, d: '"' + w + '" imitates the sound of ' + s + '.', m: s, s: w,
      qs: [mc('Which word imitates the sound of ' + s + '?', w, oth(R.map(r => r[0]).filter(x => !(OV.find(g => g.includes(w)) || []).includes(x)), [w]), '"' + w + '" sounds like ' + s + '.')] })),
    extra: [mc('Which of these is NOT onomatopoeia?', 'table', ['buzz', 'sizzle', 'hiss'], 'Table does not imitate a sound.'), mc('Which word is onomatopoeia?', 'thud', ['grass', 'quiet', 'orange'], 'Thud sounds like the thing it names.')],
    make: [{ p: 'Write a sentence with at least two onomatopoeia words.', min: 30 }, { p: 'Invent a new sound word for something around school (the pencil sharpener, a locker). Use it in a sentence.', min: 25 }] });
})();

/* 15. contronyms */
add({ id: 'contro', n: 'Contronyms', intro: 'A contronym (also called a Janus word) is a word that can mean two opposite things. "Cleave" can mean to split apart or to stick together.',
  how: 'The sentence around the word tells you which of the two opposite meanings is meant.',
  items: L(`
cleave|to split apart|to stick together|The axe will cleave the log.|Glue helps the pieces cleave together.
sanction|to approve|to punish|The principal will sanction the field trip.|The league will sanction the team for cheating.
dust|to remove dust|to sprinkle with dust or powder|Dust the shelf.|Dust the cake with sugar.
oversight|careful supervision|a mistake from not noticing|A teacher provides oversight of the lab.|Missing the typo was an oversight.
bolt|to run away quickly|to fasten tightly|The horse might bolt.|Bolt the door.
buckle|to fasten|to bend or collapse|Buckle your seat belt.|The bridge may buckle under the weight.
fast|moving quickly|held firmly in place|A cheetah is fast.|The boat was stuck fast in the mud.
left|gone away|still remaining|She left the room.|Two cookies are left.
trim|to add decoration|to cut off|Trim the tree with lights.|Trim the hedge.
screen|to show|to hide or block|Screen the movie on Friday.|A fence will screen the yard.
weather|to wear away|to come through safely|The wind will weather the rocks.|The ship can weather the storm.
clip|to attach|to cut off|Clip the paper to the board.|Clip the coupon from the paper.
seed|to plant seeds in|to remove seeds from|Seed the garden in spring.|Seed the peppers before cooking.
rent|to pay to use something|to let someone use something for pay|We rent an apartment.|They rent rooms to students.
temper|to soften or make less harsh|to harden or toughen|Kind words temper anger.|Smiths temper steel by heating it.
overlook|to supervise|to fail to notice|A tower will overlook the camp.|Do not overlook the last problem.
ravel|to tangle up|to untangle|Do not ravel the yarn.|Ravel the knot into a straight thread.
`).map(r => { const [w, a, b, sa, sb] = r;
    return { t: w, d: w + ' means both "' + a + '" and "' + b + '".\n' + sa + '\n' + sb, m: a + ' / ' + b, s: w,
      qs: [mc('In this sentence, what does "' + w + '" mean? "' + sa + '"', a, [b], 'In this sentence it means "' + a + '".'),
           mc('In this sentence, what does "' + w + '" mean? "' + sb + '"', b, [a], 'In this sentence it means "' + b + '".')] }; }),
  extra: [mc('What is a contronym?', 'a word that can mean two opposite things', ['two words that sound alike', 'a word that reads the same backward', 'a word that sounds like its meaning'], 'Contra = against, so it can mean its own opposite.')],
  make: [{ p: 'Write two sentences that use "bolt" (or "fast") with opposite meanings.', min: 40 }, { p: 'Write a sentence using "left" with two meanings at once (gone and remaining).', min: 25 }] });

/* 16. tautonyms and double words */
(function () {
  const T = L(`
bonbon|a candy (French for "good good")|word
couscous|a small pasta-like grain|word
dodo|an extinct flightless bird|word
murmur|a low, quiet sound|word
tutu|a ballet skirt|word
pawpaw|a tree with sweet fruit|word
beriberi|a disease from a lack of vitamin B1|word
cancan|a lively dance|word
bulbul|a songbird|word
mama|mother|word
papa|father|word
yo-yo|a spinning toy|word
boo-boo|a minor injury (child talk)|word
choo-choo|a train|word
tom-tom|a small drum|word
bye-bye|goodbye|word
hush-hush|very secret|word
Gorilla gorilla|gorilla|species
Bison bison|American bison|species
Vulpes vulpes|red fox|species
Rattus rattus|black rat|species
Meles meles|European badger|species
Bufo bufo|common toad|species
Alces alces|moose (elk)|species
Lutra lutra|European otter|species
Naja naja|Indian cobra|species
Troglodytes troglodytes|northern wren|species
Martes martes|European pine marten|species
Mola mola|ocean sunfish|species
`);
  const W = T.filter(r => r[2] === 'word'), S = T.filter(r => r[2] === 'species');
  const D = ['chitchat', 'zigzag', 'knickknack', 'ping-pong', 'flip-flop', 'riffraff', 'tick-tock', 'see-saw'];
  add({ id: 'tauto', n: 'Tautonyms and double words', intro: 'A tautonym repeats the same word, like "bonbon" or "murmur". Scientists use them too: the scientific name of the gorilla is Gorilla gorilla. Look-alikes like "chitchat" change a sound, so they are not tautonyms.',
    how: 'Cover half. If the two halves are the same word, it is a tautonym.',
    items: T.map(([t, d, k]) => ({ t: t, d: t + ': ' + d + (k === 'species' ? '. A scientific name where the genus and species are the same.' : '.'), m: d, s: t,
      qs: k === 'word' ? [mc('Which of these is a true tautonym (the same word twice)?', t, oth(D, []), '"' + t + '" is the same word twice.')]
        : [mc('The scientific name "' + t + '" belongs to which animal?', d, oth(S.map(r => r[1]), [d]), t + ' = ' + d + '.')] })),
    extra: [mc('Why is "chitchat" not a tautonym?', 'the two halves are different', ['it has three halves', 'it is a verb', 'it is too long'], 'Chit and chat are different words.')],
    make: [{ p: 'Write a funny sentence using two doubled words (like "yo-yo" and "bye-bye").', min: 25 }, { p: 'Invent a tautonym name for a made-up animal and describe it.', min: 25 }] });
})();

/* 17. kangaroo words */
(function () {
  const K = L(`
masculine|male|having to do with men or boys
destruction|ruin|the act of wrecking something
observe|see|to watch carefully
encourage|urge|to give someone hope or push them on
respite|rest|a short break
indolent|idle|lazy
chicken|hen|a farm bird
disappear|vanish|to go out of sight
`).filter(r => r[0] !== 'disappear');
  K.forEach(([w, j]) => { let i = 0; for (const c of w) if (c === j[i]) i++; if (i !== j.length) throw new Error('kangaroo ' + w); });
  const J = K.map(r => r[1]);
  add({ id: 'kang', n: 'Kangaroo words', intro: 'A kangaroo word has a little word hiding inside it, with the same meaning, and its letters appear in the same order. The big word is the mother, the small one is the joey (a baby kangaroo in her pouch).',
    how: 'Look for a smaller word hiding in the big one whose letters appear in order but have gaps. The joey must also mean about the same thing.',
    items: K.map(([w, j, d]) => ({ t: w + ' → ' + j, d: '"' + j + '" (letters spread out inside "' + w + '") means about the same as "' + w + '": ' + d + '.', m: j, s: w,
      qs: [mc('Which word with a similar meaning is hiding inside "' + w + '"? (letters in order)', j, oth(J, [j]), j + ' hides in ' + w + ' with the same letters in order.')] })),
    extra: [], make: [{ p: 'Look for a new kangaroo word. Write the mother word and the joey inside it.', min: 10 }, { p: 'Explain in your own words what a kangaroo word is, and use one example.', min: 40 }] });
})();

/* 18. lipograms */
(function () {
  const Ls = [['Birds sing on a warm spring day.', 'e'], ['A quick brown fox jumps over a lazy dog.', 'e'], ['Bright stars shine in a calm, dark sky.', 'e'], ['Jack and Mary ran to a big hill and sat down.', 'e'], ['Our old cat naps in a warm spot all day long.', 'e'], ['Look at this big book on that high shelf.', 'a'], ['Which girl will sing this evening?', 'o'], ['Sixty small rabbits hid in tall grass.', 'e'], ['Mom took a long walk by a pond and saw two swans.', 'e'], ['Pick up your boots, then go to school.', 'a']];
  const out = [];
  Ls.forEach(([s, c]) => { if (s.toLowerCase().includes(c)) { /* fall through, validated below */ } });
  const good = Ls.filter(([s, c]) => !s.toLowerCase().includes(c));
  const alpha = 'abcdefghijklmnopqrstuvwxyz';
  const items = good.map(([s, c]) => {
    const have = [...alpha].filter(x => s.toLowerCase().includes(x));
    return { t: s, d: 'This sentence never uses the letter "' + c + '".', m: 'no "' + c + '"', s: s,
      qs: [mc('One letter never appears in this sentence: "' + s + '" Which one?', c, sh(have).slice(0, 3), 'The letter "' + c + '" is missing (a lipogram).')] };
  });
  items.push({ t: 'Gadsby', d: 'Ernest Vincent Wright wrote a whole novel, "Gadsby" (1939), of about 50,000 words without using the letter e once.', m: 'a book with no e', s: 'Gadsby',
    qs: [mc('What letter did Ernest Vincent Wright leave out of his novel "Gadsby"?', 'e', ['a', 't', 's'], 'E is the most common letter in English, which makes this hard.')] });
  items.push({ t: 'La Disparition', d: 'In 1969 the French writer Georges Perec wrote a novel, "La Disparition", without the letter e. It was later translated into English as "A Void".', m: 'a novel with no e', s: 'La Disparition',
    qs: [mc('Georges Perec’s novel "La Disparition" leaves out which letter?', 'e', ['a', 'o', 'z'], 'It was translated as "A Void".')] });
  items.push({ t: 'lipogram', d: 'A lipogram is writing that leaves out one letter on purpose. The word comes from Greek words meaning "leaving a letter".', m: 'writing missing a letter', s: 'lipogram',
    qs: [mc('A lipogram is writing that…', 'leaves out a chosen letter', ['uses every letter', 'reads the same backward', 'imitates sounds'], 'Lipo = leaving out.')] });
  add({ id: 'lipo', n: 'Lipograms', intro: 'A lipogram is writing that leaves out a letter on purpose. The most famous lipograms skip "e", the most common letter in English.',
    how: 'Check each letter of the alphabet. Which one never shows up?', items,
    extra: [], make: [{ p: 'Write a sentence of at least 8 words that never uses the letter "e".', min: 20, chk: 'noE' }, { p: 'Write a sentence of at least 6 words that never uses the letter "a".', min: 15, chk: 'noA' }] });
})();

})();

(function () {
'use strict';
const { sh, L, uniq, oth, mc, tp, cap, letters, isPal, srt, isPan, rev, add } = WPLIB;

/* 19. pangrams */
(function () {
  const P = ['The quick brown fox jumps over the lazy dog.', 'Pack my box with five dozen liquor jugs.', 'How vexingly quick daft zebras jump!', 'Sphinx of black quartz, judge my vow.', 'The five boxing wizards jump quickly.', 'Jackdaws love my big sphinx of quartz.', 'Waltz, bad nymph, for quick jigs vex.', 'Quick zephyrs blow, vexing daft Jim.', 'Glib jocks quiz nymph to vex dwarf.', 'Bright vixens jump; dozy fowl quack.', 'Crazy Frederick bought many very exquisite opal jewels.', 'We promptly judged antique ivory buckles for the next prize.'];
  P.forEach(p => { if (!isPan(p)) throw new Error('pangram ' + p); });
  const N = ['The quick brown fox jumps over the lazy cat.', 'Pack my box with five dozen apples.', 'Sphinx of black marble, judge my vow.', 'The five boxing wizards jump slowly.', 'A quick brown dog jumps over the lazy fox.', 'How quickly daft zebras jump!'].filter(p => !isPan(p));
  const items = P.map(p => ({ t: p, d: 'A pangram: it uses every letter of the alphabet at least once.', m: 'uses all 26 letters', s: p,
    qs: [mc('Is this a pangram (does it use all 26 letters)? "' + p + '"', 'Yes', ['No'], 'Every letter from a to z appears.')] }))
    .concat(N.map(p => { const miss = [...'abcdefghijklmnopqrstuvwxyz'].filter(x => !p.toLowerCase().includes(x));
      return { t: p, d: 'NOT a pangram: it is missing ' + miss.join(', ') + '.', m: 'missing letters', s: p,
        qs: [mc('Is this a pangram (does it use all 26 letters)? "' + p + '"', 'No', ['Yes'], 'Missing: ' + miss.join(', ') + '.')] }; }));
  add({ id: 'pangr', n: 'Pangrams', intro: 'A pangram is a sentence that uses every letter of the alphabet at least once. "The quick brown fox jumps over the lazy dog" is the most famous. Typists and font designers use pangrams to test every letter.',
    how: 'Go through a to z and check each letter shows up.', items,
    extra: [mc('A pangram is a sentence that…', 'uses every letter of the alphabet', ['reads the same backward', 'leaves out the letter e', 'sounds like what it says'], 'Pan = all, gram = letter.')],
    make: [{ p: 'Write a pangram of your own (it is very hard! Try a short one). We will check it.', min: 26, chk: 'pan' }, { p: 'Write a sentence that uses as many different letters as you can, then count them.', min: 25 }] });
})();

/* 20. mondegreens */
(function () {
  const M = L(`
Lady Mondegreen|laid him on the green|"They hae slain the Earl o’ Moray, and laid him on the green." (Scottish ballad)
Harold be thy name|hallowed be thy name|the Lord’s Prayer
round John Virgin|round yon virgin|the carol "Silent Night"
gladly the cross-eyed bear|gladly the cross I’d bear|a hymn
Shirley Goodness and Mercy|surely goodness and mercy|Psalm 23
I pledge a lesion to the flag|I pledge allegiance to the flag|the Pledge of Allegiance
for Richard Stands|for which it stands|the Pledge of Allegiance
Hark, the Harold angels sing|Hark! the herald angels sing|the carol
my country tears of thee|my country, ’tis of thee|the song "America"
Jose, can you see|O say, can you see|the Star-Spangled Banner
saved a wreck like me|saved a wretch like me|the hymn "Amazing Grace"
`);
  const R = M.map(r => r[1]);
  add({ id: 'monde', n: 'Mondegreens', intro: 'A mondegreen is a mishearing of words, especially song or poem lines. The word comes from writer Sylvia Wright, who as a child heard "laid him on the green" as "Lady Mondegreen". She wrote about it in 1954. The examples here come from public-domain prayers, hymns and carols.',
    how: 'When a lyric or line does not quite make sense, check whether it sounds like something more ordinary.',
    items: M.map(([h, a, src]) => ({ t: h, d: 'Heard: "' + h + '". Real words: "' + a + '". From ' + src + '.', m: a, s: h,
      qs: [mc('Someone heard "' + h + '". What are the real words?', a, oth(R, [a]), 'The real words are "' + a + '". Source: ' + src + '.')] })),
    extra: [mc('What is a mondegreen?', 'a mishearing of song or poem words', ['a word that sounds like its meaning', 'a made-up blended word', 'a word spelled the same backward'], 'It is named after "Lady Mondegreen".')],
    make: [{ p: 'Think of a time you misheard a word or phrase. Write what you heard and what was really said.', min: 30 }, { p: 'Write a short silly mondegreen of a well-known sentence (like the Pledge) and give the real one.', min: 30 }] });
})();

/* 21. eponyms */
(function () {
  const E = L(`
sandwich|John Montagu, 4th Earl of Sandwich|Legend says he asked for meat between bread so he could eat without leaving a card game.
cardigan|the 7th Earl of Cardigan, James Brudenell|A British officer in the 1850s who wore a knitted wool jacket.
boycott|Captain Charles Boycott|An Irish land agent whose neighbors refused to work for him in 1880.
diesel|Rudolf Diesel|He invented the diesel engine in the 1890s.
braille|Louis Braille|He was blind and created the raised-dot reading system as a teenager.
saxophone|Adolphe Sax|A Belgian instrument maker who invented it in the 1840s.
silhouette|Étienne de Silhouette|A French official whose name became linked to cheap black paper outlines.
nicotine|Jean Nicot|A French diplomat who introduced tobacco to France.
bloomers|Amelia Bloomer|She promoted loose pants for women in the 1850s.
mesmerize|Franz Mesmer|An Austrian doctor who believed he could put people in a trance.
maverick|Samuel Maverick|A Texas rancher who did not brand his cattle.
Ferris wheel|George Washington Gale Ferris Jr.|He built the first giant wheel for the 1893 World’s Fair.
teddy bear|Theodore "Teddy" Roosevelt|He refused to shoot a bear on a hunt in 1902.
pasteurize|Louis Pasteur|The French scientist who showed that heating kills germs.
shrapnel|Henry Shrapnel|A British officer who invented an exploding shell.
sideburns|Ambrose Burnside|A Civil War general famous for his side whiskers.
leotard|Jules Léotard|A French acrobat who made the tight outfit famous.
guillotine|Joseph-Ignace Guillotin|A French doctor who wanted a quicker, more humane method.
volt|Alessandro Volta|An Italian scientist who made the first battery.
watt|James Watt|A Scottish inventor who improved the steam engine.
ampere|André-Marie Ampère|A French physicist who studied electric current.
zeppelin|Count Ferdinand von Zeppelin|A German count who built huge airships.
galvanize|Luigi Galvani|An Italian scientist who made frog legs twitch with electricity.
Bunsen burner|Robert Bunsen|A German chemist whose lab used the gas burner.
Doberman|Louis Dobermann|A German tax collector who bred the dogs.
sequoia|Sequoyah|The Cherokee scholar who created a writing system.
tarmac|John McAdam|A Scottish engineer who improved road surfaces (macadam).
wellington boots|the Duke of Wellington|A British leader who wore tall boots in the early 1800s.
dahlia|Anders Dahl|A Swedish botanist.
poinsettia|Joel Poinsett|A U.S. diplomat who brought the plant home from Mexico.
magnolia|Pierre Magnol|A French botanist.
begonia|Michel Bégon|A French official who sponsored plant collecting.
fuchsia|Leonhart Fuchs|A German botanist from the 1500s.
Bluetooth|Harald Bluetooth|A Danish king who united tribes, like the wireless tech unites devices.
Mach (speed)|Ernst Mach|An Austrian physicist who studied supersonic speed.
mason jar|John L. Mason|He patented the screw-top jar in 1858.
Caesar salad|Caesar Cardini|An Italian-born chef who made it in the 1920s.
pavlova|Anna Pavlova|A dessert named for the Russian ballerina.
gerrymander|Elbridge Gerry|A governor whose odd-shaped voting districts looked like a salamander.
Fahrenheit|Daniel Gabriel Fahrenheit|A German physicist who made the temperature scale.
Celsius|Anders Celsius|A Swedish astronomer who made the 100-degree scale.
`);
  const P = E.map(r => r[1]);
  add({ id: 'epon', n: 'Eponyms', intro: 'An eponym is a word that comes from a real person’s name. Many everyday words, foods, clothes and units began as someone’s name.',
    how: 'Ask: could this word be a person’s last name? Then look it up to find who.',
    items: E.map(([w, p, s]) => ({ t: w, d: w + ' is named after ' + p + '. ' + s, m: p, s: w,
      qs: [mc('The word "' + w + '" is named after…', p, oth(P, [p]), s)] })),
    extra: [mc('An eponym is a word that comes from…', 'a person’s name', ['a sound', 'a number', 'two words blended'], 'Epo = upon, onym = name.')],
    make: [{ p: 'Pick an eponym from the list and write one sentence about the person behind the word.', min: 30 }, { p: 'If a word were named after YOU, what would it mean? Write the word and its meaning.', min: 30 }] });
})();

/* 22. back-formations */
(function () {
  const B = L(`
edit|editor
burgle|burglar
donate|donation
enthuse|enthusiasm
babysit|babysitter
televise|television
laze|lazy
resurrect|resurrection
orient|orientation
sleepwalk|sleepwalker
peddle|peddler
swindle|swindler
emote|emotion
diagnose|diagnosis
opt|option
escalate|escalator
liaise|liaison
sculpt|sculptor
laser|lase|x
automate|automation
commentate|commentator
reminisce|reminiscence
surveil|surveillance
stoke|stoker
`).filter(r => r.length === 2);
  const L2 = B.map(r => r[1]);
  add({ id: 'backf', n: 'Back-formations', intro: 'A back-formation is a new, shorter word made by chopping an ending off a longer, older one. The noun "editor" came first, then people made the verb "edit".',
    how: 'Ask which word came first. If the longer word is older, the shorter one is a back-formation.',
    items: B.map(([s, l]) => ({ t: s, d: '"' + s + '" was formed by cutting the ending off "' + l + '".', m: 'from ' + l, s: s,
      qs: [mc('The word "' + s + '" was made by shortening which older word?', l, oth(L2, [l]), 'The older word is "' + l + '".')] })),
    extra: [], make: [{ p: 'Pick one back-formation (edit, burgle, donate). Write a sentence with the short word and one with the long word.', min: 40 }, { p: 'Invent a new back-formation by chopping the end off a long word. Define it.', min: 25 }] });
})();

/* 23. retronyms */
(function () {
  const R = L(`
acoustic guitar|guitar|a guitar without electricity, named once electric guitars existed
analog watch|watch|a watch with hands, named once digital watches existed
snail mail|mail|paper mail, named once email existed
landline|phone|a phone with a wire, named once cell phones existed
cloth diaper|diaper|a washable diaper, named once disposable ones existed
film camera|camera|a camera that uses film, named once digital cameras existed
rotary phone|phone|a phone with a dial, named once push-button phones existed
brick-and-mortar store|store|a store in a building, named once online shopping existed
World War I|the Great War|renamed once there was a second world war
hardcover book|book|a book with a hard cover, named once paperbacks existed
paper book|book|a printed book, named once e-books existed
regular milk|milk|plain whole milk, named once skim and flavored milks existed
real estate agent|agent|um
silent film|movie|a movie without sound, named once movies could talk
cloth bag|bag|named once plastic bags were everywhere
`).filter(r => r[2] !== 'um').filter(r => r[0] !== 'real estate agent');
  const O = R.map(r => r[1]);
  add({ id: 'retro', n: 'Retronyms', intro: 'A retronym is a new name for an old thing, made necessary because a newer version arrived. Nobody said "acoustic guitar" until electric guitars came along.',
    how: 'Ask: did this name need an extra word once a new version was invented?',
    items: R.map(([n, o, w]) => ({ t: n, d: '"' + n + '" is a retronym: ' + w + '.', m: 'old name: ' + o, s: n,
      qs: [mc('"' + n + '" is a retronym. What plain word did people use before?', o, oth(O, [o], 3).concat(['letter']), 'Before, people just said "' + o + '".')] })),
    extra: [], make: [{ p: 'Think of a modern gadget. Write the retronym its old version might need (like "paper map").', min: 20 }, { p: 'Write two retronyms you can think of that are not on the list, and explain what changed.', min: 40 }] });
})();

/* 24. malapropisms */
(function () {
  const M = L(`
detention|attention|The teacher asked us to listen with great detention.
rooster|router|Dad plugged a new rooster into the wall for the internet.
proscription|prescription|The doctor wrote me a proscription for my medicine.
sensible|sensitive|She is very sensible to criticism and cries when corrected.
pacific|specific|Please be more pacific about where we should meet.
distinguisher|extinguisher|The firefighters grabbed the fire distinguisher.
formality|formation|A flock of geese flew south in perfect formality.
decimal|decibel|The fire alarm was a deafening decimal level of noise.
species|spices|The soup tasted great because of the tasty species.
illiterate|obliterate|The storm will illiterate our sand castle.
pineapple|pinnacle|He is the very pineapple of politeness!|Sheridan
allegory|alligator|She is as headstrong as an allegory on the banks of the Nile.|Sheridan
derangement|arrangement|A nice derangement of epitaphs.|Sheridan
`);
  const R = M.map(r => r[1]);
  add({ id: 'malap', n: 'Malapropisms', intro: 'A malapropism swaps a word for a different word that sounds a bit like it, and the sentence becomes funny. The name comes from Mrs. Malaprop, a character in a 1775 play by Richard Brinsley Sheridan. She said things like "the very pineapple of politeness".',
    how: 'If a word makes no sense in the sentence, ask: what word does it sound like?',
    items: M.map(([w, r, s, src]) => ({ t: s, d: '"' + w + '" was used by mistake. The speaker meant "' + r + '".' + (src ? ' (From Sheridan’s play "The Rivals", 1775.)' : ''), m: w + ' for ' + r, s: s,
      qs: [mc('In "' + s + '", the wrong word is "' + w + '". What word was meant?', r, oth(R, [r]), 'They meant "' + r + '".'),
           tp(s, s.split(/[\s,.!]+/).find(x => x.toLowerCase() === w.toLowerCase()) || w, 'Tap the word that is wrong.', 'It should be "' + r + '".')] })),
    extra: [], make: [{ p: 'Write your own malapropism sentence and tell the right word.', min: 30 }, { p: 'Write a sentence that uses "specific" correctly, then one that swaps in "pacific" for a laugh.', min: 40 }] });
})();

/* 25. eggcorns */
(function () {
  const E = L(`
for all intensive purposes|for all intents and purposes|intents
escape goat|scapegoat|a goat that takes the blame
nip it in the butt|nip it in the bud|a bud is a young flower; you stop it early
a mute point|a moot point|moot means open to debate
tongue and cheek|tongue in cheek|joking, not serious
wet your appetite|whet your appetite|whet means to sharpen
free reign|free rein|rein is the strap that guides a horse
peaked my interest|piqued my interest|pique means to stir up
baited breath|bated breath|bated means held in
hone in|home in|to move toward a target
doggy-dog world|dog-eat-dog world|a harsh world
chester drawers|chest of drawers|a piece of furniture
case and point|case in point|an example
pre-Madonna|prima donna|a vain, demanding star
`);
  add({ id: 'egg', n: 'Eggcorns', intro: 'An eggcorn is a mishearing that still makes sense, like "escape goat" for "scapegoat". The word comes from someone who said "egg corn" instead of "acorn". Unlike a malapropism, an eggcorn feels logical.',
    how: 'The wrong phrase has a meaning of its own. Find the real phrase it replaced.',
    items: E.map(([w, r, n]) => ({ t: w, d: 'Common mistake: "' + w + '". Correct: "' + r + '" (' + n + ').', m: r, s: w,
      qs: [mc('Which is the correct phrase?', r, [w], '"' + r + '" is correct: ' + n + '.')] })),
    extra: [], make: [{ p: 'Pick an eggcorn from the list. Explain why the wrong phrase seems to make sense, and what the real one means.', min: 40 }, { p: 'Write a sentence using the right phrase from the list.', min: 25 }] });
})();

/* 26. puns */
(function () {
  const P = L(`
I used to be a baker, but I couldn’t make enough dough.|dough|bread dough and money
Why did the scarecrow win an award? He was outstanding in his field.|outstanding|excellent and standing out in a field
I’m reading a book about anti-gravity. It’s impossible to put down.|down|put down a book and fall down
Why did the math book look sad? It had too many problems.|problems|math problems and troubles
What do you call a fish with no eyes? A fsh.|fsh|a fish missing the letter i
A bicycle can’t stand on its own because it is two tired.|tired|"too tired" and "two tires"
Why can’t you trust stairs? They’re always up to something.|up|going up and being sneaky
I only know 25 letters of the alphabet. I don’t know y.|y|the letter Y and "why"
I’m on a seafood diet. I see food and I eat it.|see|"sea" food and "see" food
Why did the cookie go to the doctor? It felt crummy.|crummy|full of crumbs and feeling bad
What do you call cheese that isn’t yours? Nacho cheese.|Nacho|"not your" cheese and nacho cheese
I used to hate facial hair, but then it grew on me.|grew|hair grew and I came to like it
Why was the broom late? It over-swept.|over-swept|swept and overslept
Lettuce turnip the beat.|Lettuce|"let us" and lettuce
The shovel was a ground-breaking invention.|ground-breaking|digging the ground and very new
Why do bees have sticky hair? Because they use honeycombs.|honeycombs|a bee home and a comb for hair
What’s a ghost’s favorite fruit? Boo-berries.|Boo-berries|a spooky "boo" and blueberries
Why did the golfer bring two pairs of pants? In case he got a hole in one.|hole|a golf hole and a hole in pants
What do you call a bear with no teeth? A gummy bear.|gummy|a candy and having only gums
Where do pencils go on vacation? Pencil-vania.|Pencil-vania|Pennsylvania and pencils
What did the ocean say to the beach? Nothing, it just waved.|waved|ocean waves and a person waving
What do you call a sleeping bull? A bulldozer.|bulldozer|a machine and a bull that dozes
Why did the music teacher need a ladder? To reach the high notes.|high|musical high notes and far up
What do you call two birds in love? Tweethearts.|Tweethearts|tweet and sweethearts
Why are teddy bears never hungry? They are always stuffed.|stuffed|filled with fluff and full of food
What kind of tree fits in your hand? A palm tree.|palm|a palm tree and the palm of your hand
Why did the picture go to jail? It was framed.|framed|in a frame and set up for a crime
How does a penguin build its house? Igloos it together.|Igloos|igloos and "glues"
A pessimist’s blood type is always B-negative.|negative|a blood type and a gloomy attitude
Time flies like an arrow; fruit flies like a banana.|flies|moves fast and the insect called fruit flies
Why did the student eat his homework? The teacher said it was a piece of cake.|piece of cake|very easy and real cake
I wasn’t originally going to get a brain transplant, but then I changed my mind.|mind|a brain and an opinion
Don’t spell part backward. It’s a trap.|trap|"part" backward is "trap" and a trap for you
I would tell you a chemistry joke, but I know I wouldn’t get a reaction.|reaction|a chemical reaction and a response
Why don’t eggs tell jokes? They’d crack each other up.|crack|to break and to laugh
Two silkworms had a race. They ended in a tie.|tie|a draw and a necktie made of silk
`);
  const M = P.map(r => r[2]);
  add({ id: 'pun', n: 'Puns', intro: 'A pun plays on a word that has two meanings, or two words that sound alike. The joke works because both meanings fit at the same time.',
    how: 'Find the word that could mean two things, then say both meanings.',
    items: P.map(([s, w, m]) => ({ t: s, d: 'The pun word is "' + w + '": ' + m + '.', m: w, s: s,
      qs: [tp(s, w, 'Tap the word that makes this a pun.', 'The pun is on "' + w + '": ' + m + '.'),
           mc('What two meanings does the pun use here? "' + s + '"', m, oth(M, [m]), m + '.')] })),
    extra: [], make: [{ p: 'Write your own pun and underline the word that has two meanings.', min: 25 }, { p: 'Write a pun about school (a pencil, a locker, math, lunch).', min: 25 }] });
})();

/* 27. Tom Swifties */
(function () {
  const T = L(`
"I need a pencil," said Tom sharply.|sharply|a sharp pencil
"I love hot dogs," said Tom frankly.|frankly|frankfurter, a hot dog
"Who turned off the light?" said Tom darkly.|darkly|dark, with the light off
"I only have two hands," said Tom offhandedly.|offhandedly|off-hand, with hands
"This soup is cold," said Tom coolly.|coolly|cool soup
"I’m freezing," said Tom frigidly.|frigidly|frigid, very cold
"I can’t find the exit," said Tom outrageously.|outrageously|out (of the building)
"My tire is empty," said Tom flatly.|flatly|a flat tire
"I dropped the toothpaste," said Tom crestfallenly.|crestfallenly|Crest toothpaste
"I need to sharpen this knife," said Tom pointedly.|pointedly|a pointed knife
"It’s only a paper cut," said Tom bleedingly.|bleedingly|bleeding
"I broke my watch," said Tom timelessly.|timelessly|time
`).filter(r => !['bleedingly', 'timelessly', 'crestfallenly', 'outrageously'].includes(r[1]));
  const C = T.map(r => r[2]);
  add({ id: 'swift', n: 'Tom Swifties', intro: 'A Tom Swifty is a sentence where the adverb after "said Tom" plays on what Tom says. "I need a pencil," said Tom sharply. The pun lives in the adverb.',
    how: 'Read what Tom says, then ask how the adverb connects to it.',
    items: T.map(([s, a, c]) => ({ t: s, d: 'The pun is the adverb "' + a + '": ' + c + '.', m: a, s: s,
      qs: [tp(s, a, 'Tap the adverb that makes the pun.', '"' + a + '" connects to: ' + c + '.')] })),
    extra: [], make: [{ p: 'Write your own Tom Swifty. Put the pun in the adverb.', min: 25 }, { p: 'Write a Tom Swifty about food.', min: 25 }] });
})();

/* 28. rhyming slang */
(function () {
  const R = L(`
apples and pears|stairs
Adam and Eve|believe
barnet fair|hair
boat race|face
brown bread|dead
butcher’s hook|a look
china plate|mate (friend)
dog and bone|phone
plates of meat|feet
porky pies|lies
rosy lee|tea
trouble and strife|wife
whistle and flute|suit
loaf of bread|head
mince pies|eyes
Ruby Murray|curry
tea leaf|thief
bubble bath|laugh
pen and ink|stink
frog and toad|road
north and south|mouth
jam jar|car
currant bun|sun
daisy roots|boots
Scooby Doo|clue
bees and honey|money
Hampstead Heath|teeth
`);
  const M = R.map(r => r[1]);
  add({ id: 'cockn', n: 'Cockney rhyming slang', intro: 'Cockney rhyming slang began in London. A word is replaced by a phrase that rhymes with it: "stairs" becomes "apples and pears". Often the rhyming word is dropped, so people say "use your loaf" for "use your head" (loaf of bread = head).',
    how: 'Say the last word of the phrase. It rhymes with the word it stands for.',
    items: R.map(([p, m]) => ({ t: p, d: '"' + p + '" means "' + m + '". It rhymes with the real word.', m: m, s: p,
      qs: [mc('In Cockney rhyming slang, "' + p + '" means…', m, oth(M, [m]), p + ' = ' + m + '.'),
           mc('Which rhyming slang phrase means "' + m + '"?', p, oth(R.map(r => r[0]), [p]), m + ' = ' + p + '.')] })),
    extra: [], make: [{ p: 'Invent your own rhyming slang: choose a word, find a rhyming two-word phrase, and use it in a sentence.', min: 30 }, { p: 'Explain how "apples and pears" turns into "stairs" and why people drop the second word.', min: 40 }] });
})();

/* 29. capitonyms */
add({ id: 'capit', n: 'Capitonyms', intro: 'A capitonym is a word that changes meaning, and sometimes how you say it, when you capitalize it. "Polish" (from Poland) and "polish" (to shine) are said differently.',
  how: 'Look at the capital letter. It may mean a name, a place or a month.',
  items: L(`
Polish|from Poland (poh-lish)|to rub until shiny (pol-ish)|She speaks Polish.|Polish the silver.
March|the third month|to walk in step|We start school in March.|Soldiers march in the parade.
August|the eighth month|dignified and grand (aw-GUST)|Our trip is in August.|The august judge entered the court.
Turkey|a country|a large bird|We visited Turkey.|We ate turkey for dinner.
Nice|a city in France (neece)|pleasant|They stayed in Nice.|It was a nice day.
Mobile|a city in Alabama (moh-BEEL)|able to move (MOH-bul)|We drove to Mobile.|A mobile phone fits in your pocket.
Job|a man in the Bible (johb)|work you do (jahb)|Job was very patient.|She has a job at the library.
China|a country|fine plates and cups|We read about China.|Grandma uses her best china.
Reading|a town in England (RED-ing)|looking at words (REE-ding)|We visited Reading.|Reading is my favorite hobby.
Chile|a country in South America|a hot pepper (also chili)|We studied Chile.|Add one chile to the sauce.
Bill|a man’s name|a request for payment|Bill went to the store.|Pay the bill.
`).map(r => { const [w, a, b, sa, sb] = r;
    return { t: w, d: 'Capital "' + w + '" = ' + a + '. Lowercase "' + w.toLowerCase() + '" = ' + b + '.\n' + sa + '\n' + sb, m: a + ' / ' + b, s: w,
      qs: [mc('Which meaning fits? "' + sa + '"', a, [b], 'The capital letter shows a name or place.'), mc('Which meaning fits? "' + sb + '"', b, [a], 'Lowercase means the common word.')] }; }),
  extra: [], make: [{ p: 'Write two sentences using march and March (or polish and Polish).', min: 35 }, { p: 'Find another word that changes with a capital letter, and explain.', min: 25 }] });

/* 30. clipped words */
(function () {
  const C = L(`
gym|gymnasium
exam|examination
photo|photograph
phone|telephone
fridge|refrigerator
flu|influenza
pants|pantaloons
bike|bicycle
lab|laboratory
ad|advertisement
vet|veterinarian
math|mathematics
van|caravan
bus|omnibus
fan|fanatic
mob|mobile vulgus
taxi|taxicab
zoo|zoological garden
dorm|dormitory
quiz|inquisitive
memo|memorandum
pro|professional
app|application
champ|champion
limo|limousine
sub|submarine
condo|condominium
bro|brother
`).filter(r => r[0] !== 'quiz' && r[0] !== 'bro');
  const F = C.map(r => r[1]);
  add({ id: 'clip', n: 'Clipped words', intro: 'A clipped word is a long word cut short until the short version takes over, like "gym" for gymnasium. Some clipped words are so common that the long form sounds odd.',
    how: 'Say the short word and think of what it was cut from.',
    items: C.map(([s, l]) => ({ t: s, d: '"' + s + '" is short for "' + l + '".', m: l, s: s,
      qs: [mc('"' + s + '" is a clipped form of…', l, oth(F, [l]), s + ' = ' + l + '.')] })),
    extra: [], make: [{ p: 'Write a sentence using three clipped words (like gym, phone and fridge).', min: 30 }, { p: 'Invent a clipped form of a long word you say at school.', min: 15 }] });
})();

/* 31. hink pinks */
(function () {
  const H = L(`
chubby feline|fat cat
humorous rabbit|funny bunny
unhappy father|sad dad
cozy insect|snug bug
wet campsite|damp camp
chilly swimming spot|cool pool
happy father|glad dad
plain girl named Jane|plain Jane
boring contest|lame game
little sphere|small ball
overweight rodent|fat rat
large hog|big pig
`);
  const A = H.map(r => r[1]);
  add({ id: 'hink', n: 'Hink pinks', intro: 'A hink pink is a riddle whose answer is two rhyming words, one syllable each, like "fat cat" for "chubby feline". Longer versions have names too: hinky pinky (two syllables each) and hinkity pinkity (three).',
    how: 'Think of two words that match each clue word and also rhyme.',
    items: H.map(([c, a]) => ({ t: c, d: 'Clue: "' + c + '". Answer: "' + a + '".', m: a, s: c,
      qs: [mc('Hink pink: "' + c + '"', a, oth(A, [a]), '"' + c + '" = ' + a + '.')] })),
    extra: [], make: [{ p: 'Write your own hink pink clue and its answer (two rhyming words).', min: 20 }, { p: 'Try a hinky pinky (two syllables each), like "creepy spider" = "scary hairy". Write your own.', min: 20 }] });
})();

/* 32. letter quirks */
(function () {
  const alpha = w => { const x = w.toLowerCase(); return [...x].every((c, i) => !i || x[i - 1] <= c); };
  const ralpha = w => { const x = w.toLowerCase(); return [...x].every((c, i) => !i || x[i - 1] >= c); };
  const vow = w => 'aeiou'.split('').every(v => w.toLowerCase().includes(v));
  const top = w => /^[qwertyuiop]+$/.test(w.toLowerCase());
  const novow = w => !/[aeiou]/.test(w.toLowerCase());
  const AL = 'almost biopsy chintz begins billowy'.split(' '), RAL = 'spoonfeed wronged sponged'.split(' '), VO = 'education sequoia dialogue equation facetious abstemious'.split(' '), TR = 'typewriter proprietor perpetuity repertoire pottery quiet tiptoe writer pretty'.split(' '), NV = 'rhythm myth gym lynx nymph crypt'.split(' ');
  AL.forEach(w => { if (!alpha(w)) throw new Error('alpha ' + w); }); RAL.forEach(w => { if (!ralpha(w)) throw new Error('ralpha ' + w); });
  VO.forEach(w => { if (!vow(w)) throw new Error('vow ' + w); }); TR.forEach(w => { if (!top(w)) throw new Error('top ' + w); }); NV.forEach(w => { if (!novow(w)) throw new Error('nv ' + w); });
  const common = 'garden window planet camera school pencil basket button purple monkey pillow circle butter finger bottle rocket table summer winter jacket'.split(' ');
  const decoys = (test, n) => sh(common.filter(w => !test(w))).slice(0, n || 3);
  const items = [];
  AL.forEach(w => items.push({ t: w, d: 'The letters of "' + w + '" are in alphabetical order, a to z.', m: 'letters in alphabetical order', s: w, qs: [mc('Which word has its letters in alphabetical order?', w, decoys(alpha), w.split('').join(' → ') + '.')] }));
  RAL.forEach(w => items.push({ t: w, d: 'The letters of "' + w + '" are in reverse alphabetical order, z to a.', m: 'letters in backward alphabetical order', s: w, qs: [mc('Which word has its letters in reverse alphabetical order?', w, decoys(ralpha).concat(AL.slice(0, 1)).slice(0, 3), w.split('').join(' → ') + '.')] }));
  VO.forEach(w => items.push({ t: w, d: 'The word "' + w + '" has all five vowels: a, e, i, o, u.', m: 'all five vowels', s: w, qs: [mc('Which word contains all five vowels (a, e, i, o, u)?', w, decoys(vow), 'It has a, e, i, o and u.')] }));
  TR.forEach(w => items.push({ t: w, d: 'You can type "' + w + '" using only the top row of a keyboard (qwertyuiop).', m: 'typed on the top keyboard row', s: w, qs: [mc('Which word can be typed using only the top row of letters (qwertyuiop)?', w, decoys(top), 'Every letter is in the top row.')] }));
  NV.forEach(w => items.push({ t: w, d: '"' + w + '" has no a, e, i, o or u. The letter y does the vowel job.', m: 'no a, e, i, o, u', s: w, qs: [mc('Which word has none of the letters a, e, i, o, u?', w, decoys(novow), 'Y works as the vowel.')] }));
  items.push({ t: 'bookkeeper', d: '"Bookkeeper" has three double letters in a row: oo, kk, ee.', m: 'three double letters in a row', s: 'bookkeeper', qs: [mc('Which word has three double letters in a row?', 'bookkeeper', ['committee', 'balloon', 'coffee'].slice(0, 2).concat(['address']), 'oo + kk + ee. Committee has three doubles too, but not side by side.')] });
  items.push({ t: 'strengths', d: '"Strengths" is the longest English word with just one vowel (9 letters).', m: 'longest one-vowel word', s: 'strengths', qs: [mc('How many vowels are in "strengths"?', 'one', ['two', 'three', 'none'], 'Only the e.')] });
  items.push({ t: 'uncopyrightable', d: '"Uncopyrightable" has 15 letters and no letter repeats. It is often called the longest common word like that.', m: 'no repeated letters', s: 'uncopyrightable', qs: [mc('What is special about "uncopyrightable"?', 'no letter repeats', ['it is a palindrome', 'it has all five vowels', 'it is a tautonym'], 'Every letter appears just once.')] });
  items.push({ t: 'queue', d: '"Queue" is said "Q" but spelled with four more letters after it: ueue.', m: 'Q plus four silent letters', s: 'queue', qs: [mc('In "queue", how many letters come after the "q"?', 'four', ['two', 'three', 'five'], 'q-u-e-u-e: ueue is four letters, all silent after the Q sound.')] });
  add({ id: 'quirk', n: 'Letter quirks', intro: 'Some words have strange letter patterns: all five vowels, no vowels, letters in alphabet order, or all typed on the top row of a keyboard. These patterns are checked by computer when this page loads.',
    how: 'Write out the letters of the word and check the pattern one letter at a time.', items,
    extra: [], make: [{ p: 'Find a word with an unusual letter pattern (double letters, all vowels, no vowels). Write it and describe the pattern.', min: 25 }, { p: 'Write a sentence that uses two words from this category.', min: 25 }] });
})();

})();

(function () {
'use strict';
const { letters, isPal, isPan, CATS } = WPLIB;
const missing = t => [...'abcdefghijklmnopqrstuvwxyz'].filter(x => !t.toLowerCase().includes(x));

/* Extra Spot It questions, built only from a taught card's own fields, so a first day (three cards) still has six questions.
   Each topic lists templates { q(it), a(it), w(it) = wrong choices from the same card, x(o) = what another taught card adds as a
   wrong choice (default: that card's own answer), ok(o, it) = may card o add a wrong choice }. A template that returns no
   question does not fit that card. Saved as ref "c:i:gK" (template K), so the order of each list must never change: add new ones at the end. */
const STOP = ['the', 'and', 'for', 'with', 'from', 'that', 'something', 'thing', 'sound', 'very', 'more', 'than', 'one', 'two', 'not', 'means', 'mean', 'was', 'are', 'has', 'you', 'your', 'its', 'off', 'out', 'all', 'can', 'who'];
const kw = s => (String(s).replace(/\([^)]*\)/g, '').toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !STOP.includes(w)).map(w => w.slice(0, 5));
const near = (a, b) => { const k = kw(b); return kw(a).some(w => k.includes(w)); };   // two meanings share a key word, so one could pass for the other
const ln = (it, k) => it.d.split('\n')[k] || '';
const mm = (it, k) => it.m.split(' / ')[k];
const after = (s, re) => { const r = String(s).match(re); return r ? r[1] : null; };
const hides = (big, small) => { let i = 0; for (const ch of big.toLowerCase()) if (ch === small[i]) i++; return i === small.length; };
const lc = s => s.charAt(0).toLowerCase() + s.slice(1);
const grp = gs => (a, b) => gs.some(g => g.includes(a) && g.includes(b));
const PLAIN = 'rocket table garden window planet camera school pencil basket button purple monkey pillow circle butter finger'.split(' ');
const pick = (s, a, n) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return a.map((_, i) => a[(h + i * 7) % a.length]).filter((x, i, r) => r.indexOf(x) === i).slice(0, n); };
const QUIRK = { 'letters in alphabetical order': w => w === [...w].sort().join(''), 'letters in backward alphabetical order': w => w === [...w].sort().reverse().join(''),
  'all five vowels': w => [...'aeiou'].every(v => w.includes(v)), 'typed on the top keyboard row': w => /^[qwertyuiop]+$/.test(w), 'no a, e, i, o, u': w => !/[aeiou]/.test(w),
  'three double letters in a row': w => /(.)\1(.)\2(.)\3/.test(w), 'no repeated letters': w => new Set(w).size === w.length, 'Q plus four silent letters': w => w === 'queue' };
const SOUNDS = grp([['boom', 'bang', 'crash', 'pop'], ['crash', 'clatter', 'clang'], ['thud', 'thump', 'knock'], ['smack', 'splat', 'squish'], ['drip', 'plop', 'splash', 'gurgle'],
  ['whoosh', 'swish', 'zoom', 'vroom'], ['squeak', 'creak'], ['gulp', 'slurp'], ['growl', 'roar', 'woof'], ['jingle', 'tinkle', 'ding-dong'], ['click', 'tick-tock'], ['snap', 'crackle', 'pop'],
  ['fizz', 'hiss', 'sizzle'], ['honk', 'beep', 'vroom'], ['tweet', 'chirp', 'hoot', 'cuckoo'], ['murmur', 'whisper']]);   // sounds close enough that one could pass for the other
const ani = it => after(it.d, /^A group of (.+) is called/);   // the animal of a collective noun card
const pw = it => it.t.split(' / ');   // eye rhyme pair
const ps = it => { const r = it.d.match(/is said (.+?) and .+ is said (.+)\.$/); return r ? [r[1], r[2]] : null; };   // eye rhyme sounds
const hm = it => [1, 2].map(k => after(ln(it, k), /: (.+?)\. /));   // heteronym meanings
const SX = {
  stress: [{ q: it => 'Which sentence uses "' + it.t + '" as a noun, said ' + mm(it, 0) + '?', a: it => ln(it, 1).replace('Noun: ', ''), w: it => [ln(it, 2).replace('Verb: ', '')],
    x: o => ln(o, 1).replace('Noun: ', ''), ok: (o, it) => !new RegExp('\\b' + it.t + '\\b', 'i').test(ln(o, 1)) }],
  palin: [
    { q: it => it.m === 'same both ways' ? 'Spell "' + it.t + '" backward. What word do you get?' : null, a: it => it.t, ok: o => o.m === 'same both ways', x: o => o.t },
    { q: it => it.m === 'palindrome sentence' ? 'Which of these is a palindrome?' : null, a: it => it.t, w: it => pick(it.t, PLAIN, 3), x: () => null },
    { q: () => 'Which of these is NOT a palindrome?', a: it => it.m === 'near miss' ? it.t : pick(it.t, PLAIN, 1)[0], w: it => it.m === 'near miss' ? [] : [it.t], x: o => o.m === 'near miss' ? null : o.t }],
  semor: [{ q: it => 'Which word spelled backward gives "' + it.t.split(' ⇄ ')[1] + '"?', a: it => it.t.split(' ⇄ ')[0] }],
  homoph: [0, 1, 2].map(k => ({ q: it => ln(it, k) ? 'Which word means "' + ln(it, k).replace(/^[^:]+: /, '').replace(/\.$/, '') + '"?' : null, a: it => ln(it, k).split(':')[0],
    w: it => it.d.split('\n').map(l => l.split(':')[0]).filter((_, j) => j !== k), x: o => o.d.split('\n').map(l => l.split(':')[0]), ok: (o, it) => !o.d.split('\n').some(l => near(l.replace(/^[^:]+: /, ''), ln(it, k).replace(/^[^:]+: /, ''))) })),
  homog: [{ q: it => 'Which word can mean "' + mm(it, 0) + '"?', a: it => it.t, ok: (o, it) => !near(o.m, mm(it, 0)) }],
  heter: [{ q: it => 'What does "' + it.t + '" mean when you say it ' + ln(it, 1).split(': ')[0] + '?', a: it => hm(it)[0], w: it => [hm(it)[1]],
    x: o => hm(o), ok: (o, it) => !hm(o).some(a => hm(it).some(b => near(a, b))) }],
  eyer: [
    { q: it => ps(it) ? 'How do you say "' + pw(it)[0] + '"?' : null, a: it => ps(it)[0], w: it => [ps(it)[1]], x: o => ps(o), ok: (o, it) => !pw(o).some(w => pw(it).includes(w)) },
    { q: it => ps(it) ? 'Which word is said ' + ps(it)[1] + '?' : null, a: it => pw(it)[1], w: it => [pw(it)[0]], x: o => ps(o) ? pw(o)[1] : null, ok: (o, it) => !pw(o).some(w => pw(it).includes(w)) },
    { q: it => ps(it) ? null : 'Which pair rhymes when you say them?', a: it => it.t, x: o => ps(o) ? o.t : null }],
  portm: [{ q: it => 'Which word is a blend of ' + it.m.replace(' + ', ' and ') + '?', a: it => it.t }],
  acro: [
    { q: it => 'Which of these is an ' + it.m + (it.m === 'acronym' ? ', said as a word?' : ', said letter by letter?'), a: it => it.t, x: o => o.t, ok: (o, it) => o.m !== it.m },
    { q: it => 'Which one stands for "' + it.qs[1].a + '"?', a: it => it.t }],
  anag: [{ q: it => 'Which of these uses exactly the same letters as "' + it.qs[0].a + '"?', a: it => it.s, x: o => o.s, ok: (o, it) => WPLIB.srt(o.s) !== WPLIB.srt(it.s) },
    { q: it => it.t.split(' = ').length > 2 ? 'Which of these uses exactly the same letters as "' + it.t.split(' = ').pop() + '"?' : null, a: it => it.s, x: o => o.s, ok: (o, it) => WPLIB.srt(o.s) !== WPLIB.srt(it.s) }],
  collect: [{ q: it => /^(birds|fish)$/.test(ani(it)) ? null : 'What is a group of ' + ani(it) + ' called?', a: it => it.m,   // birds and fish: a murder of crows is a group of birds too
    ok: (o, it) => o.m !== it.m && ani(o) !== ani(it) && !CATS.find(c => c.id === 'collect').gen.includes(o.m.replace(/^an? /, '')) }],
  oxy: [{ q: it => 'What makes "' + it.t + '" an oxymoron?', a: it => it.m, ok: (o, it) => !near(o.m, it.m) }],
  onoma: [{ q: it => 'The word "' + it.t + '" imitates the sound of…', a: it => it.m, ok: (o, it) => !near(o.m, it.m) && !SOUNDS(o.t, it.t) }],
  contro: [{ q: it => 'Which word can mean both "' + mm(it, 0) + '" and "' + mm(it, 1) + '"?', a: it => it.t, ok: (o, it) => !near(o.m, it.m) }],
  tauto: [
    { q: it => /scientific/.test(it.d) ? null : 'What does "' + it.t + '" mean?', a: it => it.m, x: o => o.m, ok: (o, it) => !near(o.m, it.m) },
    { q: it => /scientific/.test(it.d) ? 'What is the scientific name of the ' + it.m + '?' : null, a: it => it.t, x: o => o.t }],
  kang: [
    { q: it => 'Which longer word hides "' + it.m + '" inside it, with about the same meaning?', a: it => it.s, x: o => o.s, ok: (o, it) => !hides(o.s, it.m) },
    { q: it => 'What does "' + it.s + '" mean?', a: it => after(it.d, /": (.+?)\.?$/), x: o => after(o.d, /": (.+?)\.?$/) }],
  lipo: [{ q: it => /^no "."$/.test(it.m) ? 'Which sentence never uses the letter ' + it.m.slice(3) + '?' : null, a: it => it.t,
    x: o => /^no "."$/.test(o.m) ? o.t : null, ok: (o, it) => o.t.toLowerCase().includes(it.m.charAt(4)) }],
  pangr: [
    { q: it => it.m === 'uses all 26 letters' ? 'Which sentence uses all 26 letters?' : null, a: it => it.t, x: o => o.m === 'missing letters' ? o.t : null },
    { q: it => it.m === 'missing letters' ? 'Which sentence is NOT a pangram?' : null, a: it => it.t, x: o => o.m === 'uses all 26 letters' ? o.t : null },
    { q: it => it.m === 'missing letters' ? 'Which letters are missing from "' + it.t + '"?' : null, a: it => after(it.d, /missing (.+)\.$/),   // wrong choices: letters that are in the sentence
      w: it => [0, 1].map(k => [...new Set(WPLIB.letters(it.t))].filter((_, i) => i % 2 === k).slice(0, after(it.d, /missing (.+)\.$/).split(', ').length).sort().join(', ')), x: () => null }],
  monde: [
    { q: it => (s => s && !/^(the carol|a hymn)$/.test(s) && !s.includes(it.m) ? 'The real words "' + it.m + '" come from…' : null)(after(it.d, /From (.+)\.$/)), a: it => after(it.d, /From (.+)\.$/),
      x: o => (s => s && !/^(the carol|a hymn)$/.test(s) && !s.includes(o.m) ? s : null)(after(o.d, /From (.+)\.$/)), ok: (o, it) => !near(after(o.d, /From (.+)\.$/), after(it.d, /From (.+)\.$/)) },
    { q: it => 'Which mishearing comes from the real words "' + it.m + '"?', a: it => it.t }],
  epon: [{ q: it => (s => /^(A|An|The) /.test(s) && !/^A dessert/.test(s) && !s.toLowerCase().includes(it.t.toLowerCase()) ? 'Which word is named after ' + lc(s.replace(/\.$/, '')) + '?' : null)(it.d.split('. ').slice(1).join('. ').replace(/^He /, 'A man who ').replace(/^She /, 'A woman who ')), a: it => it.t, x: o => o.t }],
  backf: [{ q: it => 'Which word was made by shortening "' + it.qs[0].a + '"?', a: it => it.t }],
  retro: [{ q: it => after(it.d, /: (.+?), named/) ? 'Which retronym means "' + after(it.d, /: (.+?), named/) + '"?' : null, a: it => it.t, x: o => o.t },
    { q: it => 'Which retronym used to be called just "' + it.qs[0].a + '"?', a: it => it.t, ok: (o, it) => o.qs[0].a !== it.qs[0].a }],
  egg: [
    { q: () => 'Which of these phrases is correct?', a: it => it.m, w: it => [it.t], x: o => o.t },
    { q: it => 'Which is a common mistake for "' + it.m + '"?', a: it => it.t }],
  swift: [{ q: it => it.t + ' What does the pun on "' + it.m + '" connect to?', a: it => after(it.d, /": (.+?)\.$/),
    ok: (o, it) => !grp([['sharply', 'pointedly'], ['coolly', 'frigidly']])(o.m, it.m) }],
  capit: [{ q: it => 'Which word, with a capital letter, means "' + mm(it, 0) + '"?', a: it => it.t, ok: (o, it) => !near(o.m, mm(it, 0)) }],
  clip: [{ q: it => 'Which word is a clipped form of "' + it.m + '"?', a: it => it.t }],
  hink: [{ q: it => 'Which clue goes with the hink pink "' + it.m + '"?', a: it => it.t }],
  quirk: [{ q: it => QUIRK[it.m] || it.m === 'longest one-vowel word' ? 'What is special about "' + it.t + '"?' : null, a: it => it.m,
    w: it => ['all five vowels', 'no a, e, i, o, u', 'letters in alphabetical order', 'typed on the top keyboard row'].filter(m => m !== it.m && !QUIRK[m](it.t)),   // the four patterns the topic intro names
    x: o => QUIRK[o.m] ? o.m : null, ok: (o, it) => !QUIRK[o.m] || !QUIRK[o.m](it.t) }]
};
// Topics whose two-choice card questions (REcord or reCORD) also take the other taught cards' answers to the same kind of question
const AX = ['stress', 'homog', 'heter', 'contro', 'capit'];
CATS.forEach(c => { if (SX[c.id]) c.sx = SX[c.id]; if (AX.includes(c.id)) c.ax = 1; });
window.LABDATA = {
  id: 'wordplay', key: 'mmWordplay.v1', name: 'Wordplay Lab', emoji: '🔤', std: 'L.6.5',   // must match LABS.wordplay in standards-rubrics.js
  sub: 'Palindromes, puns, portmanteaus and more fun word stuff. A new topic every day.',
  steps: { learn: ['Discover It', 'Read three cards from today’s topic. Each one has a quick check.'], spot: ['Spot It', 'Answer up to six questions: pick the answer or tap the word.'], make: ['Make It', 'Create your own example. It is saved in My creations.'] },
  cats: CATS, nameHint: ['stress', 'homog', 'heter', 'contro', 'capit', 'homoph', 'quirk'],
  chk: {
    pal: t => ({ ok: isPal(t), msg: isPal(t) ? 'It reads the same backward (ignoring spaces and punctuation)' : 'Must read the same backward, ignoring spaces and punctuation' }),
    pan: t => { const m = missing(t); return { ok: !m.length, msg: m.length ? 'Missing letters: ' + m.join(', ') : 'Uses all 26 letters' }; },
    noE: t => ({ ok: !/e/i.test(t) && t.split(/\s+/).filter(Boolean).length >= 8, msg: /e/i.test(t) ? 'Contains the letter e' : 'No e, and at least 8 words' }),
    noA: t => ({ ok: !/a/i.test(t) && t.split(/\s+/).filter(Boolean).length >= 6, msg: /a/i.test(t) ? 'Contains the letter a' : 'No a, and at least 6 words' })
  },
  tour: [
    { t: 'Welcome to Wordplay Lab', x: 'Fun word stuff: palindromes, puns, words that blend, words that sound alike, and lots more. A new topic comes up each day. Skip this tour any time.' },
    { el: '#today', t: 'Today’s steps', x: 'Discover three cards, spot six answers, then make something of your own. Each step earns XP.' },
    { el: '#lkChip', t: 'Your level and streak', x: 'Your level, XP and day streak are here. Tap it any time to see your progress and badges.' },
    { el: '#lkGear', t: 'Settings', x: 'Sound, look and saving are in here. You can replay this tour from here.' },
    { el: '#more', t: 'More practice', x: 'Search the Field guide, take a Quick quiz, play games, or read My creations. Pick any topic.' },
    { t: 'You’re ready', x: 'Your work saves to your school account by itself. Start with step 1.' }
  ],
  badges: [
    { id: 'wordplay_sharp', e: '🔎', n: 'Sharp ears', d: 'Finish Spot It with no misses in a day' },
    { id: 'wordplay_maker', e: '✍️', n: 'Word maker', d: 'Save 10 creations' },
    { id: 'wordplay_day', e: '🔤', n: 'Full routine', d: 'Finish all three steps in one day' }
  ]
};
window.LABDATA.near = near;
})();

