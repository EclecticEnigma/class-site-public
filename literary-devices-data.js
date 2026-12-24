/* Literary Devices Lab data. Definitions and examples are original or public domain (Shakespeare, Dickens, Burns, Poe, Dickinson, Twain, Aesop and similar, each marked).
   Each group: { id, n, intro, how, items:[{t,d,m,s,std,qs:[Q]}], extra:[Q], make:[{p,min}] }. Q = { q, a, w, fb } or { tap:1, q, s, k, fb }. */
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

/* raw device list: group | name | standard | definition | how to spot it | example ;; example ;; example */
window.LDDEV = `
sound|Alliteration|RL.6.4|The repeating of the same beginning sound in words that are close together.|Read it aloud and listen for the same first sound again and again.|Sally sells shiny seashells by the shore.;;The bear bounced big, blue balloons.;;Peter Piper picked a peck of pickled peppers. (nursery rhyme)
sound|Assonance|RL.6.4|The repeating of the same vowel sound in nearby words, usually in the middle of the words.|Listen for the same vowel sound (a, e, i, o, u sound) inside words, not just at the start.|Go slow over the road, Joe.;;The light of the night was bright and white.;;The rain in the plain came again and again.
sound|Consonance|RL.6.4|The repeating of the same consonant sound in nearby words, often at the ends or in the middle.|Listen for the same consonant sound anywhere in the words.|Mike likes his bike.;;He struck a stack of black sticks.;;The lumpy, bumpy road was damp and limp with mud.
sound|Onomatopoeia|RL.6.4|A word that imitates the sound it names.|Say the word. Does it sound like a noise?|The bacon sizzled and popped in the pan.;;Crash! The pans clattered to the floor.;;The bee went buzz, buzz, buzz around the flower.
sound|Rhyme|RL.6.4|Words that end with the same sound, usually at the ends of lines in a poem.|Look at the last word of each line. Do they sound alike?|Twinkle, twinkle, little star, how I wonder what you are. (Jane Taylor, 1806);;I looked at the sky and watched the clouds go by.;;A little frog sat on a log.
sound|Internal rhyme|RL.6.4|A rhyme that happens inside a single line, not only at the end.|Find two rhyming words in the same line.|Once upon a midnight dreary, while I pondered, weak and weary. (Edgar Allan Poe, 1845);;I spy a fly drifting by in the sky.;;The king of the swing loves to sing.
sound|Repetition|RL.6.4|Using the same word or phrase again on purpose for emphasis or rhythm.|A word or phrase shows up more than once in a short space.|It was a long, long, long night.;;Run, run, as fast as you can! (the Gingerbread Man, a folk tale);;She waited and waited and waited for the bus.
sound|Refrain|RL.6.4|A line or group of lines that repeats at regular times in a poem or song.|A whole line comes back again and again, like a chorus.|Jingle bells, jingle bells, jingle all the way. (James Lord Pierpont, 1857);;Row, row, row your boat. (traditional round);;A song that ends every verse with: "Come on home, come on home."
figurative|Simile|RL.6.4 · L.6.5a|A comparison between two unlike things that uses like or as.|Look for the words "like" or "as" joining two different things.|Her smile was as bright as the sun.;;He ran like the wind.;;My love is like a red, red rose. (Robert Burns, 1794)
figurative|Metaphor|RL.6.4 · L.6.5a|A comparison that says one thing IS another, without using like or as.|One thing is said to be another thing, with no "like" or "as".|The classroom was a zoo.;;Time is a thief.;;All the world’s a stage. (William Shakespeare, As You Like It)
figurative|Extended metaphor|RL.6.4 · L.6.5a|A metaphor that continues for several lines or sentences, adding more details to the comparison.|The same comparison keeps going through more than one sentence.|Life is a road. Some days are smooth highway, some days are potholes, and sometimes you have to stop for directions.;;My brain is a computer. It boots slowly, freezes on hard problems, and needs a restart every morning.;;Hope is the thing with feathers that perches in the soul. (Emily Dickinson, 1891)
figurative|Personification|RL.6.4 · L.6.5a|Giving human actions or feelings to an animal, object or idea.|A non-human thing does something only a person can do, like whisper, smile or sleep.|The wind whispered secrets through the trees.;;The old house groaned and sighed as we walked in.;;The angry sea punched the rocks.
figurative|Analogy|L.6.5b|A comparison that explains something by showing how two pairs of things have the same relationship.|It explains an idea by comparing it to something similar, often in the pattern "A is to B as C is to D".|A pilot is to a plane as a captain is to a ship.;;Finger is to hand as toe is to foot.;;A cell is like a tiny factory. The nucleus is the office, and the workers are the parts inside.
figurative|Hyperbole|RL.6.4 · L.6.5a|An exaggeration so big nobody would believe it is literally true.|The statement is way too big to be true. It is for effect, not fact.|I have told you a million times!;;This backpack weighs a ton.;;I am so hungry I could eat a horse.
figurative|Understatement|RL.6.4|Saying something is much smaller or less serious than it really is.|The speaker plays down something big. It is the opposite of hyperbole.|After hiking twenty miles, she said, "I’m a little tired.";;"It’s a bit warm," said the man standing in the desert.;;After the hurricane flattened the town, the mayor said, "We had a little wind."
figurative|Imagery|RL.6.4|Descriptive language that appeals to the five senses: sight, sound, smell, taste and touch.|Ask which senses the words make you feel.|The warm, buttery smell of fresh popcorn filled the dark theater.;;Cold rain stung her cheeks, and the streetlights blurred into gold smears.;;The cinnamon rolls were sticky, sweet and still steaming.
figurative|Symbolism|RL.6.4|Using an object, color, animal or action to stand for a bigger idea.|An ordinary thing seems to mean more than itself, like a dove for peace.|A dove stands for peace.;;The red rose symbolized love.;;In the story, the cracked mirror symbolized Lena’s broken confidence.
figurative|Allusion|RL.6.4 · L.6.5a|A short reference to a well-known person, place, event or story, without explaining it.|Ask: does this name or phrase point to something famous from a story or history?|He was a real Scrooge about sharing his lunch. (Scrooge is from Charles Dickens’s "A Christmas Carol");;She met her Waterloo at the spelling bee. (Waterloo was Napoleon’s final defeat);;Studying for the test was my Achilles’ heel. (a weakness, from Greek myth)
figurative|Idiom|RL.6.4 · L.6.5a|A phrase whose meaning is different from the literal meanings of its words.|If you took the words literally the sentence would be silly. You must know the phrase.|It’s raining cats and dogs.;;Break a leg tonight!;;Don’t spill the beans about the party.
figurative|Proverb|L.6.5a|A short, well-known saying that gives advice or wisdom.|It sounds like old advice that many people repeat.|Look before you leap.;;Don’t count your chickens before they hatch.;;The early bird gets the worm.
figurative|Cliche|L.6.5a|An expression used so often that it has lost its freshness.|It is a phrase you have heard a hundred times.|Avoid it like the plague.;;Only time will tell.;;It was a dark and stormy night.
contrast|Oxymoron|RL.6.4 · L.6.5a|Two opposite words placed together on purpose.|Two words side by side that seem to contradict each other.|Jumbo shrimp;;Deafening silence;;Parting is such sweet sorrow. (William Shakespeare, Romeo and Juliet)
contrast|Paradox|RL.6.4 · L.6.5a|A statement that seems to contradict itself but actually holds a truth.|It sounds impossible until you think about it.|Less is more.;;The more you learn, the less you know.;;I can resist everything except temptation. (Oscar Wilde, 1892)
contrast|Verbal irony|RL.6.4 · L.6.5a|Saying the opposite of what you mean.|The words say one thing but the speaker means the reverse.|Looking out at a thunderstorm, Dad said, "What lovely weather for a picnic.";;After tripping on air, she said, "Smooth move.";;His room was a disaster, and Mom said, "I see you cleaned."
contrast|Dramatic irony|RL.6.4|When the audience or reader knows something the characters do not.|You know something important that the character does not know.|We see the villain hiding behind the door, while the hero says, "Now I am finally safe.";;In Romeo and Juliet, Romeo thinks Juliet is dead, but the audience knows she is only asleep.;;The reader knows the cake is full of salt, but the guests take big bites and smile.
contrast|Situational irony|RL.6.4|When the opposite of what you expect happens.|The outcome is the reverse of what everyone expected.|A fire station burns down.;;A lifeguard needs rescuing from a pool.;;In "The Gift of the Magi" (O. Henry, 1905), she sells her hair to buy a watch chain, and he sells his watch to buy combs for her hair.
contrast|Sarcasm|RL.6.4|A sharp, mocking remark that says the opposite of what is meant, often to hurt or tease.|The tone is bitter or mocking, not just playful.|"Oh great, another pop quiz. Just what I wanted," said Jo.;;"Wow, you are SO helpful," she snapped when he dropped the tray.;;"Nice job breaking it," he said with an eye roll.
contrast|Antithesis|RL.6.4 · L.6.5a|Putting opposite ideas next to each other in balanced phrases.|Two opposite ideas, in matching grammar, in the same sentence.|To err is human; to forgive, divine. (Alexander Pope, 1711);;It was the best of times, it was the worst of times. (Charles Dickens, 1859);;Easy to say, hard to do.
contrast|Juxtaposition|RL.6.4|Placing two very different things side by side so the difference stands out.|Opposite things sit close together so you compare them.|A tiny kitten curled up next to the huge, snoring bulldog.;;The glittering palace stood beside the crumbling shack.;;The quiet library sat across from the noisy construction site.
contrast|Pun|RL.6.4 · L.6.5a|A joke that plays on a word with two meanings or two words that sound alike.|One word could mean two things, and both fit.|I used to be a baker, but I couldn’t make enough dough.;;Time flies like an arrow; fruit flies like a banana.;;The scarecrow won an award because he was outstanding in his field.
contrast|Euphemism|RL.6.4 · L.6.5c|A gentle or polite word used instead of a harsher one.|A soft phrase replaces something blunt or upsetting.|She said her grandfather had "passed away.";;The company let him go. (He was fired.);;The vet said they would put the old dog to sleep.
structure|Exposition|RL.6.5|The part of a story that introduces the characters, the setting and the background.|It is the beginning, where you learn who, where and when.|Once, in a small town by the sea, a girl named Maya lived with her grandmother and a one-eyed cat.;;The year was 1850, and the Parker family had just arrived at the edge of the prairie.;;Every morning, Ben took the 7:15 bus to a school he hated.
structure|Setting|RL.6.5|The time and place where a story happens.|Ask: where and when is this happening?|A dusty attic, lit by one flickering bulb, at midnight.;;A crowded subway platform on a rainy Monday morning.;;The desert at noon, with heat shimmering off the sand.
structure|Foreshadowing|RL.6.5|Hints that suggest what will happen later in the story.|A small detail seems to warn you that something is coming.|Little did Mia know the old key would change everything.;;Dark clouds gathered over the picnic, but nobody looked up.;;The ice looked thin, but the boys laughed and ran onto it.
structure|Flashback|RL.6.5|A scene that jumps back to an earlier time.|The story suddenly shows something that happened before the main events.|As Dad turned the old bike over, Leo remembered the summer he was seven, when Dad ran behind him holding the seat.;;She closed her eyes, and suddenly she was back in Grandma’s kitchen ten years ago.;;The detective stared at the photograph. Five years earlier, she had stood in that exact spot.
structure|Flash-forward|RL.6.5|A scene that jumps ahead to a time later than the main story.|The story jumps into the future, then comes back.|Twenty years later, Rosa would remember that rainy afternoon as the day everything changed.;;Years from now, he would tell this story at every family dinner.;;The chapter ends with a glimpse of the grown-up Ana accepting an award.
structure|Cliffhanger|RL.6.5|An ending that stops at a tense moment to make you want to read on.|The chapter ends at the most exciting or scary point.|The door creaked open and a hand reached out of the dark. To be continued…;;Just then the ground began to shake.;;The phone rang. The voice on the other end said, "We know where you are."
structure|Suspense|RL.6.5|The feeling of tension and curiosity about what will happen next.|Your heart beats faster. You want to know what happens.|The floorboard creaked. Ana held her breath. Someone was in the hall.;;The clock ticked. Only one minute left to find the key.;;Footsteps stopped right outside his door.
structure|In medias res|RL.6.5|Starting the story in the middle of the action rather than at the beginning. (Latin for "into the middle of things.")|The story begins with action already happening.|The ladder crashed to the ground, and Jo clung to the roof.;;"Run!" yelled Kai, and the three of them sprinted down the alley.;;The wave hit the boat just as Captain Lee shouted, "Hold on!"
structure|Red herring|RL.6.5|A false clue that leads readers (or characters) to the wrong conclusion.|A clue that points one way but turns out to be unimportant or wrong.|The detective suspects the gardener because of the muddy boots, but the mud came from watering the roses.;;Everyone thinks the quiet new boy took the trophy, but he was only at the library.;;A suspicious note turns out to be a grocery list.
structure|External conflict|RL.6.3 · RL.6.5|A struggle between a character and an outside force, such as another person, nature or society.|The problem comes from outside the character.|Two teams fight for the last place in the finals.;;A hiker struggles against a blizzard.;;A student stands up to a bully.
structure|Internal conflict|RL.6.3 · RL.6.5|A struggle inside a character’s mind between wants, fears or beliefs.|The problem is in the character’s own thoughts and feelings.|Dev wonders whether to tell the truth about the broken window.;;Mina wants to join the team but is afraid she will fail.;;He wants to keep the secret, but guilt keeps him awake.
structure|Climax|RL.6.5|The turning point and most intense moment of a story, when the main conflict reaches its peak.|The most exciting moment, when everything is at stake.|Kai grabs the rope just as the bridge begins to fall.;;The two rivals face each other in the final seconds of the game.;;Lena opens the locked door and finally sees who has been following her.
structure|Resolution|RL.6.5|The end of the story, where the conflict is solved and things settle down.|The problem is solved and loose ends are tied up.|The lost puppy is back home, and Sam finally sleeps well.;;After the apology, the two friends sit together again at lunch.;;The villagers rebuild the bridge and the town returns to normal.
structure|Motif|RL.6.5|A symbol, image, sound or idea that appears again and again in a story.|The same thing keeps showing up in different scenes.|In the book, a crow appears every time bad news arrives.;;The sound of a ticking clock returns in every chapter.;;Water shows up in each scene: rain, a river, a spilled glass.
structure|Theme|RL.6.2|The central message or lesson about life that a story shows.|Ask: what is the big idea the author wants me to take away?|The theme of "The Tortoise and the Hare" is that slow and steady wins.;;Friendship means standing up for each other.;;Honesty matters even when it is hard.
structure|Allegory|RL.6.4 · RL.6.5|A story in which characters and events stand for bigger ideas about life, morals or politics.|The whole story has a hidden second meaning.|In "The Pilgrim’s Progress" (John Bunyan, 1678), a man named Christian walks a hard road toward a Celestial City.;;A tale where a small town’s clock stands for time, and the mayor stands for fear.;;Each character in the play represents a virtue, like Honesty or Courage.
voice|First-person point of view|RL.6.6|A story told by a character using "I" and "we".|Look for I, me, my, we.|I crept down the stairs, my heart pounding.;;We pushed the boat into the water and held our breath.;;I never told anyone what I saw that night.
voice|Second-person point of view|RL.6.6|A story that speaks directly to the reader as "you".|Look for you and your.|You step into the cave and hear water dripping.;;You open the box and find a map.;;You walk down the hall and turn left.
voice|Third-person limited|RL.6.6|A narrator outside the story who knows the thoughts of only one character.|He, she, they, plus we only see inside one character’s mind.|Ben crept down the stairs. He wondered if anyone could hear him.;;Zoe stared at the test. She hoped she had studied enough.;;Max felt the dog tug the leash and wished he had worn better shoes.
voice|Third-person omniscient|RL.6.6|A narrator outside the story who knows the thoughts of ALL the characters.|The narrator knows what several characters think and feel.|Ben crept down the stairs, never guessing his sister lay awake upstairs, planning to follow him.;;The teacher hoped the class would behave, while the students hoped for a quick bell.;;The cat watched the mouse, and the mouse thought the cat was asleep.
voice|Tone|RL.6.4|The author’s or speaker’s attitude toward the subject, shown by word choice.|Ask: how does the writer FEEL about this? Words like mocking, joyful or serious name the tone.|Sure, because homework is the greatest invention ever made. (sarcastic tone);;We are deeply sorry for your loss. (serious, sympathetic tone);;What a glorious morning! The whole world sparkled. (joyful tone)
voice|Mood|RL.6.4|The feeling a reader gets from a piece of writing.|Ask: how does this make ME feel? Eerie, cozy, tense and cheerful are moods.|Fog crept over the empty playground, and the swings creaked in the dark. (eerie mood);;The fire crackled, and the whole room smelled of cocoa. (cozy mood);;The last second ticked down and no one dared to breathe. (tense mood)
voice|Dialogue|RL.6.3|The words characters say to each other, usually in quotation marks.|Look for quotation marks and people talking.|"Where are you going?" asked Mom. "To the library," said Dev.;;"I can’t believe it!" cried Ana. "We won!";;"Be careful," whispered Pop, "the ice is thin."
voice|Monologue|RL.6.3|A long speech by one character that other characters can hear.|One character talks at length while others listen.|The coach paced the locker room. "Listen up. We have worked all season for this moment, and I know you will give everything you have.";;The knight stood before the king and told the whole story of the dragon.;;Grandpa told, for ten minutes, how he lost his first fishing pole.
voice|Soliloquy|RL.6.3|A speech in which a character alone speaks their private thoughts aloud, mostly in plays.|A character is alone on stage, thinking aloud.|To be, or not to be, that is the question. (William Shakespeare, Hamlet);;Alone on the stage, the king asks himself whether he has been a fair ruler.;;Juliet, alone on her balcony, whispers: "O Romeo, Romeo! wherefore art thou Romeo?" (Shakespeare)
voice|Aside|RL.6.3|A short remark a character makes to the audience that other characters on stage do not hear.|A character whispers to the audience, with others not hearing.|The butler turned to the audience and whispered, "I hope they do not find out I took the pie.";;While the king praised her, the princess muttered to the audience, "He has no idea.";;In a play, a character says quietly to the crowd, "This plan will never work."
voice|Unreliable narrator|RL.6.6|A narrator whose account cannot be fully trusted.|What the narrator says does not match what the clues show.|"I never ate the cookies," I said, licking crumbs off my lips.;;"I am the best driver in the world," the narrator insisted, as the car rolled into a mailbox.;;"I wasn’t scared at all," he said, hiding behind the couch.
voice|Direct characterization|RL.6.3|When the author tells you straight out what a character is like.|The narrator names the trait: brave, lazy, kind.|Ella was brave and curious.;;Mr. Park was a grumpy man who hated noise.;;Tia was the kindest girl in the whole school.
voice|Indirect characterization|RL.6.3|When we learn what a character is like from their actions, words, thoughts or what others say.|You figure out the trait from what the character does or says.|Ella marched into the dark cave and asked what was inside.;;Mr. Park slammed his window every time a child laughed outside.;;Tia gave her lunch to the new student and sat beside her.
voice|Foil|RL.6.3|A character who contrasts with another character to make the other’s traits stand out.|Two characters are opposites, and the contrast teaches you about one.|Calm, careful Ben makes loud, reckless Max look even wilder.;;In Arthur Conan Doyle’s stories (1887), the ordinary Dr. Watson makes Sherlock Holmes’s genius shine.;;Serious Jun is the foil to goofy Luis.
voice|Dialect|RL.6.4|The way people in a certain region or group speak, shown through spelling and word choice.|The spelling shows how a character sounds.|You don’t know about me without you have read a book by the name of The Adventures of Tom Sawyer; but that ain’t no matter. (Mark Twain, 1884);;Aye, laddie, ye’ll be wantin’ yer supper.;;Y’all come back now, ya hear?
voice|Apostrophe|RL.6.4|Speaking directly to someone absent or to an object or idea as if it could listen.|The speaker addresses a thing or a person who is not there, often starting with "O".|Twinkle, twinkle, little star, how I wonder what you are. (Jane Taylor, 1806);;O Wind, why do you blow so cold?;;Oh, pencil, please do not break on me now!
voice|Rhetorical question|RL.6.4|A question asked for effect, not to get an answer.|Nobody is expected to answer.|Who doesn’t love pizza?;;Do you think money grows on trees?;;Is that really the best you can do?
voice|Anaphora|RL.6.4|Repeating the same word or words at the beginning of several sentences or phrases.|Each line begins the same way.|We will practice. We will improve. We will win.;;It was the age of wisdom, it was the age of foolishness. (Charles Dickens, 1859);;Every morning I wake early. Every morning I walk the dog. Every morning I smile.
voice|Parallelism|RL.6.4 · L.6.5a|Using the same grammar pattern for related ideas.|The phrases match in structure, like a list built the same way.|I came, I saw, I conquered. (Julius Caesar, in Latin);;She likes swimming, hiking and biking.;;The team ran fast, jumped high and landed softly.
voice|Denotation|L.6.5c|The dictionary meaning of a word.|It is the plain meaning with no feelings attached.|"Home" denotes the place where a person lives.;;"Slender" denotes thin.;;"Thrifty" denotes careful with money.
voice|Connotation|L.6.5c · RL.6.4|The feelings or ideas a word suggests beyond its dictionary meaning.|Two words can mean about the same but feel different: positive or negative.|"Thrifty" sounds positive but "cheap" sounds negative, though both mean careful with money.;;"Slender" sounds nicer than "skinny".;;"Home" feels warmer than "house".
voice|Colloquialism|RL.6.4|Informal words or phrases used in everyday talk rather than formal writing.|It sounds like casual talk: gonna, kinda, y’all.|I’m gonna grab some grub.;;That movie was kinda boring.;;He was totally bummed out.
`;

/* identify-the-device practice: device | sentence | why */
window.LDID = `
Alliteration|The wild wind whistled through the weeping willows.|Many words start with the same w sound.
Alliteration|Busy bees buzzed by the blooming bushes.|Busy, bees, buzzed, by, blooming and bushes all start with b.
Alliteration|Five fierce frogs fought for the flies.|Five, fierce, frogs, fought and for all start with f.
Assonance|The goat in the boat floated slowly.|The long o sound repeats: goat, boat, floated, slowly.
Assonance|Fleet feet sweep by sleeping geese.|The long e sound repeats in fleet, feet, sweep, sleeping, geese.
Consonance|The thick brick and black rock clicked and clacked.|The k sound repeats at the ends and in the middles of words.
Consonance|The black duck pecked the thick, sticky bark.|The k sound repeats at the ends and middles of words, not only at the starts.
Onomatopoeia|The pot lid clanged and the kettle hissed.|Clanged and hissed imitate sounds.
Onomatopoeia|Splash! The dog leaped into the pond.|Splash imitates the sound of water.
Rhyme|The moon is bright, a lovely sight, and shines throughout the night.|Bright, sight and night all end with the same sound.
Rhyme|The cow jumped high up in the sky, and the dog laughed till he cried.|Sky and cried rhyme at the line ends.
Internal rhyme|I spy a fly drifting by in the sky.|Spy, fly, by and sky rhyme inside the line.
Internal rhyme|The snake by the lake will bake and shake.|Snake, lake, bake and shake rhyme within one line.
Repetition|Please, please, please, let me stay up late.|The word please is repeated for emphasis.
Repetition|It was cold, so cold, so very, very cold.|Cold and very repeat to stress the feeling.
Refrain|"Down by the river, we will rest." Each verse of the song ended with the same line: "Down by the river, we will rest."|A whole line repeats at the end of every verse.
Simile|The snow was as soft as a blanket.|It compares snow to a blanket using "as ... as".
Simile|He fought like a lion.|It compares him to a lion using "like".
Simile|The baby slept like a rock.|It uses "like" to compare sleeping to a rock.
Metaphor|The moon is a silver coin in the sky.|It says the moon IS a coin, with no like or as.
Metaphor|Her voice was a warm blanket on a cold day.|It says her voice WAS a blanket, without like or as.
Metaphor|The exam was a mountain I had to climb.|One thing (the exam) is said to be another (a mountain).
Extended metaphor|School is a ship. The teacher is the captain, homework is the anchor, and each test is a storm to sail through.|The ship comparison continues across several sentences.
Extended metaphor|Her anger was a volcano. First it rumbled, then it bubbled, and at last it exploded all over the room.|The volcano idea keeps building across the sentences.
Personification|The sun peeked over the hills and yawned.|The sun does human things: peeking and yawning.
Personification|The alarm clock screamed at me to get up.|An object screams, which only people do.
Personification|The flowers danced in the breeze.|Flowers do the human action of dancing.
Analogy|Reading is to the mind as exercise is to the body.|It compares two pairs that have the same relationship.
Analogy|A library is to books as a garage is to cars.|"A is to B as C is to D": the pairs have the same relationship.
Hyperbole|I waited in line for a hundred years.|Nobody waits a hundred years. It is exaggeration.
Hyperbole|My bag is so heavy it weighs a thousand pounds.|It is an impossible exaggeration.
Understatement|After the roof blew off in the storm, Dad said, "The weather has been a bit rough."|He plays down a huge problem.
Understatement|The marathon runner finished and said, "That was a little walk."|A hard race is described as a small thing.
Imagery|Salty wind tangled her hair as gulls screamed over the gray, rolling waves.|It uses touch, sound, smell and sight to paint a picture.
Imagery|The hot, sweet smell of cinnamon drifted from the kitchen, and the tile floor felt cool under my feet.|It appeals to smell and touch.
Symbolism|At the end of the story, a white bird flies away, showing that peace has come at last.|The bird stands for a bigger idea (peace).
Symbolism|In the story, the locked gate stands for the girl’s fear of the future.|The gate stands for something beyond itself.
Allusion|She said the new puppy was a Cinderella story: from the shelter to the throne.|Cinderella is a well-known fairy-tale reference.
Allusion|When he lifted the heavy box, Dad said, "I’m no Hercules."|Hercules is a famous strong hero from Greek myth.
Idiom|Don’t let the cat out of the bag.|The words do not literally mean a cat; it means to reveal a secret.
Idiom|The test was a piece of cake.|It does not mean actual cake; it means it was easy.
Idiom|I’m feeling under the weather.|It means feeling sick, not literally beneath the sky.
Proverb|A friend in need is a friend indeed.|It is a short, well-known saying of advice.
Proverb|Actions speak louder than words.|It is a familiar saying that gives wisdom.
Cliche|At the end of the day, it is what it is.|These are overused expressions that have lost their freshness.
Cliche|She was as pretty as a picture, and everyone lived happily ever after.|Tired, overused phrases.
Oxymoron|The actors played the living dead.|Living and dead are opposites joined together.
Oxymoron|They were friendly enemies.|Friendly and enemies are opposites joined together.
Paradox|The only thing we have to do is nothing; it is the hardest job of all.|It sounds contradictory but makes sense on reflection.
Paradox|I know one thing: that I know nothing. (Socrates)|It seems to contradict itself, but it holds a truth about wisdom.
Verbal irony|Standing in the pouring rain, Kai said, "I just love getting soaked."|He says the opposite of what he feels.
Verbal irony|When the team lost by thirty points, the coach said, "Close game."|He says the opposite of the truth.
Dramatic irony|The audience watches Red Riding Hood skip toward grandmother’s house, knowing the wolf waits inside.|The audience knows what the character does not.
Dramatic irony|The reader knows Tom is about to sit on the freshly painted bench, but Tom does not.|The reader is aware of the danger and the character is not.
Situational irony|The fire chief’s house burned down.|The opposite of what you would expect happens.
Situational irony|The dentist had the worst teeth in town.|It is the reverse of what we expect.
Sarcasm|"Oh sure, because I LOVE getting up at five a.m.," Jo muttered.|It is a mocking remark meaning the opposite.
Sarcasm|"Wow, what a brilliant idea," he sneered, as the plan fell apart.|It mocks, with a bitter tone.
Antithesis|We must learn to talk less and listen more.|Opposite ideas (talk less, listen more) in matching phrases.
Antithesis|Many are called, but few are chosen.|Two opposite ideas balanced against each other.
Juxtaposition|The soft pink bunny sat beside the rusty, spiked helmet.|Opposite things are placed together so the contrast shows.
Juxtaposition|Rows of shining skyscrapers loomed over the tiny, crumbling hut.|Great and tiny things are placed side by side.
Pun|I’m reading a book on anti-gravity. It’s impossible to put down!|"Put down" has two meanings.
Pun|The baker stopped making donuts because he got tired of the hole business.|"Hole" and "whole" sound alike.
Euphemism|The old hamster has gone to a farm upstate.|A gentler phrase takes the place of a blunt truth.
Euphemism|Our neighbor is between jobs.|A soft phrase for being unemployed.
Exposition|Maya lived with her grandmother in a small blue house at the end of Pine Road. Her grandmother had a talking parrot.|It introduces characters and setting.
Exposition|The story opens in a mountain village in 1920, where twelve-year-old Pablo helps his father herd goats.|It gives background: who, where and when.
Setting|The abandoned amusement park creaked under the gray, midnight fog.|It tells where and when the story happens.
Setting|The summer sun baked the dusty main street of the tiny desert town.|It describes the time and place.
Foreshadowing|Dad checked the weather one last time and said, "We’ll be fine," just as a distant rumble echoed over the lake.|The rumble hints at a coming storm.
Foreshadowing|When Lena found the strange, glowing stone in the creek, she tucked it in her pocket and forgot all about it.|It hints that the stone will matter later.
Flashback|Standing at the door of her old school, Ana remembered the first day she had walked through it, trembling and clutching a purple backpack.|The story jumps back to an earlier time.
Flashback|He looked at the scar on his hand, and the memory of the fall from the oak tree came rushing back.|A past event is shown in the present.
Flash-forward|Years later, standing on a stage, Omar would think back to this day in the empty gym.|The story jumps ahead to the future.
Flash-forward|The story pauses to show Jada as an old woman telling her grandkids about this very night.|It jumps to a later time and then returns.
Cliffhanger|The ropes snapped, and Leo’s fingers slipped from the cliff. Chapter ends.|The chapter ends at a tense moment.
Cliffhanger|Maya turned the key. The door swung open—and there stood… To be continued.|It stops at the exciting reveal.
Suspense|The lights flickered. Something scratched at the window. Eli did not move a muscle.|The scene builds nervous anticipation.
Suspense|Her hand hovered over the red button. Three seconds. Two seconds…|It creates tension about what will happen.
In medias res|"Duck!" Kayla shouted as the snowball whizzed past her ear.|The story starts in the middle of the action.
In medias res|Smoke filled the cabin and the plane dipped hard as Captain Ruiz grabbed the controls.|It begins mid-action, with no background yet.
Red herring|The class suspects the new janitor because of a missing lunchbox, but the lunchbox is just under the teacher’s desk.|The clue misleads, then is proved false.
Red herring|A torn note makes everyone think the librarian is hiding something, but it turns out to be her recipe.|The clue leads to a wrong conclusion.
Internal conflict|Nia wanted to confess she had broken the vase, but she feared her mother’s disappointment.|The struggle is inside her mind.
Internal conflict|Marco could not decide whether to stay loyal to his friend or tell the teacher the truth.|He struggles with his own choice.
External conflict|The hikers fought to get through the blizzard before dark.|The problem is an outside force (the storm).
External conflict|Two rival clubs argued over who could use the gym.|A struggle between two groups.
Climax|The bridge swayed as Kai edged across, with the flood roaring below. Then the final rope snapped.|It is the highest point of tension in the story.
Climax|With seconds left, Dani took the shot that would decide the whole championship.|The turning point of the main conflict.
Resolution|The map was found, the thieves were caught, and the whole class cheered as Ms. Lopez locked the door for the night.|The conflicts are solved and the story winds down.
Resolution|Everyone returned home safely, and the family sat down to dinner laughing about the day.|The ending ties up loose ends.
Motif|A lone red balloon floats across the first page, again in the middle chapter, and once more in the final scene.|The same image keeps coming back.
Motif|Every time Jun is worried, he hears a distant bell, which returns in every chapter.|A repeated sound runs through the story.
Theme|After the long journey, Mei learned that true friends are worth more than gold.|It states the big lesson of the story.
Theme|The story shows that even small kindnesses can change someone’s life.|It is the central message.
Allegory|In the tale, a farmer named Honesty fights a giant named Greed to protect the village.|The characters stand for abstract ideas.
Allegory|A story of a river that stands for life, with its rapids as hardship and its calm as peace.|The whole story has a hidden second meaning.
First-person point of view|I tiptoed into the kitchen, my heart pounding.|It uses "I".
First-person point of view|We could hardly believe our luck when we found the map.|It uses "we".
Second-person point of view|You wake up in a strange room. You rub your eyes.|It speaks directly to "you".
Second-person point of view|You walk to the door and pull the handle.|The narrator addresses the reader.
Third-person limited|Tara grabbed her coat. She hoped the bus would be on time, because she hated being late.|The narrator shows only Tara’s thoughts.
Third-person limited|Eli opened the box and wondered what his brother had hidden inside.|We only see inside Eli’s mind.
Third-person omniscient|Tara grabbed her coat, never knowing the bus driver was worried too, and her brother was secretly proud of her.|The narrator knows what many characters think.
Third-person omniscient|The mother worried while the children giggled, and the dog dreamed of bacon.|The narrator knows each character’s mind.
Tone|The author’s mocking description made the rich man seem foolish and silly.|Tone is the writer’s attitude (mocking).
Tone|The poem speaks with deep respect and sorrow about the lost sailors.|It shows the author’s serious, respectful attitude.
Mood|The abandoned house stood silent, with broken windows and a chill creeping from inside.|The reader feels uneasy and spooked.
Mood|Golden sunlight spilled over the picnic blanket as the kids laughed and ate peaches.|The reader feels warm and happy.
Dialogue|"Did you finish the project?" asked Maya. "Almost," said Ben.|Characters speak in quotation marks.
Dialogue|"Watch out!" shouted Jo. "I see it!" yelled Sam.|It is a conversation between characters.
Monologue|The captain stood before her crew and spoke for many minutes about courage, duty and home.|One character speaks at length while others listen.
Monologue|The old man leaned on the fence and told the neighbors, at great length, every detail of how his tomatoes grew.|A long speech by one character.
Soliloquy|Alone on stage, the prince says aloud, "Should I trust my friend or follow my heart?"|A character speaks private thoughts while alone.
Soliloquy|The lone figure steps into the spotlight and says, "Now I must choose my path."|One character alone speaks their thoughts to the audience.
Aside|The maid curtsied to the lady, then turned to the audience and whispered, "What a snob."|Only the audience hears the remark.
Aside|As the principal praised him, Tom muttered to the audience, "If only he knew."|A quiet remark to the audience, unheard by the others on stage.
Unreliable narrator|"I always tell the truth," said the boy who had just told three lies.|The narrator’s words don’t match the facts.
Unreliable narrator|"There was no mess," I said, standing knee-deep in flour.|The clues show the narrator is not truthful.
Direct characterization|Ravi was a shy, thoughtful boy who loved to read.|The narrator tells us his traits directly.
Direct characterization|Ms. Cole was a patient and generous teacher.|The author states her traits straight out.
Indirect characterization|Ravi stayed in the corner and answered in whispers, his eyes glued to his book.|We figure out he is shy from his actions.
Indirect characterization|Ms. Cole stayed after school every day to help any student who asked.|Her actions show she is generous.
Foil|Quiet, careful Nora makes bold, reckless Pip look even more daring.|The contrast between the two highlights each one.
Foil|Cheerful Cam is the perfect foil to grumpy Gus.|They are opposites who bring out each other’s traits.
Dialect|"Ain’t nothin’ to it," said the old fisherman, "just pull and hold fast."|The spelling shows a way of speaking.
Dialect|"Och, it’s a braw wee day," said the shepherd.|It captures a regional way of speaking.
Apostrophe|O Moon, why do you hide behind the clouds?|The speaker talks directly to the moon.
Apostrophe|Dear Sleep, please come and carry me away.|The speaker addresses an idea as if it were a person.
Rhetorical question|Who wouldn’t want to win a million dollars?|No answer is expected.
Rhetorical question|Can anyone really be that careless?|It is asked for effect.
Anaphora|Let us learn. Let us grow. Let us lead.|Each sentence begins with "Let us".
Anaphora|We shall play in the sun, we shall play in the rain, we shall play all day.|"We shall play" repeats at the start of each phrase.
Parallelism|Our team plans, practices and performs.|Three verbs with the same pattern.
Parallelism|She loves reading books, writing stories and sharing ideas.|Matching -ing phrases in a list.
Denotation|The word "snake" denotes a long, legless reptile.|It gives the dictionary meaning.
Denotation|Dictionary: "quiet" means making little or no noise.|It is the literal, dictionary meaning.
Connotation|"Pushy" and "determined" can describe the same person, but "pushy" sounds negative.|The words carry different feelings.
Connotation|"Childlike" feels warmer than "childish", though both refer to being like a child.|Connotation: the feelings a word suggests.
Colloquialism|I’m gonna grab some snacks, y’all.|It uses casual, everyday speech.
Colloquialism|That test was kinda tough, ya know?|It is informal, conversational language.
`;
/* tap practice: device | sentence | word to tap | why */
window.LDTAP = `
Personification|The wind whispered through the trees.|whispered|Only people whisper, so the wind is given a human action.
Personification|The old car coughed and sputtered to a stop.|coughed|Cars do not cough. This is a human action.
Onomatopoeia|The balloon went POP and the dog barked.|POP barked|"Pop" imitates the sound.
Onomatopoeia|Rain pattered softly on the tin roof.|pattered|It imitates the sound of light rain.
Hyperbole|I have a ton of homework tonight.|ton|A ton is an exaggeration for "a lot".
Hyperbole|She ran faster than the speed of light.|speed light|No one can run that fast. It is exaggeration.
Simile|The baby was as quiet as a mouse.|as|"As ... as" signals a simile.
Simile|He ran like the wind.|like|"Like" signals a simile.
Metaphor|The city is a jungle.|jungle|"Is" says the city IS a jungle: a metaphor.
Oxymoron|The room was filled with a deafening silence.|deafening silence|Deafening clashes with silence.
Alliteration|The silly seal slid slowly down the slippery slope.|silly seal slid slowly slippery slope|Slippery starts with the same s sound as silly, seal, slid and slowly.
Idiom|After the party, I was dead on my feet.|dead feet|It means very tired; not literally dead.
Euphemism|Our old dog passed away last week.|passed away|"Passed away" is a gentle way to say died.
Foreshadowing|Everything seems fine, but Dad frowned at the darkening sky.|frowned darkening|Dad’s frown hints that a storm is coming.
Sarcasm|Oh, perfect, another rainy day, just what we needed.|perfect needed|The speaker means the opposite: it is not perfect.
Apostrophe|Oh Time, why do you run away so fast?|Oh Time|The speaker addresses Time as if it were a person.
Connotation|The politician was stubborn about the rule.|stubborn|"Stubborn" has a negative feel; "determined" would sound positive.
Imagery|Warm, golden light spilled across the quiet kitchen.|Warm golden|"Golden" and "warm" help the reader see and feel the scene.
`;

(function () {
'use strict';
const { sh, mc, tp, uniq, CATS } = WPLIB;
const rows = s => s.trim().split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);
const GROUP = {};
const setG = (g, names) => names.split(',').forEach(n => { GROUP[n.trim()] = g; });
setG('sound', 'Alliteration,Assonance,Consonance,Onomatopoeia,Rhyme,Internal rhyme,Repetition,Refrain');
setG('figurative', 'Simile,Metaphor,Extended metaphor,Personification,Analogy,Hyperbole,Understatement,Imagery,Symbolism,Allusion,Idiom,Proverb,Cliche');
setG('contrast', 'Oxymoron,Paradox,Verbal irony,Dramatic irony,Situational irony,Sarcasm,Antithesis,Juxtaposition,Pun,Euphemism');
setG('structure', 'Exposition,Setting,Foreshadowing,Flashback,Flash-forward,Cliffhanger,Suspense,In medias res,Red herring,External conflict,Internal conflict,Climax,Resolution,Motif,Theme,Allegory');
setG('pov', 'First-person point of view,Second-person point of view,Third-person limited,Third-person omniscient,Tone,Mood,Unreliable narrator');
setG('people', 'Dialogue,Monologue,Soliloquy,Aside,Direct characterization,Indirect characterization,Foil,Dialect');
setG('rhetoric', 'Apostrophe,Rhetorical question,Anaphora,Parallelism,Denotation,Connotation,Colloquialism');
const AV = {
  Personification: ['Metaphor', 'Imagery', 'Hyperbole', 'Symbolism', 'Mood'], Metaphor: ['Personification', 'Extended metaphor', 'Symbolism', 'Imagery', 'Analogy', 'Oxymoron', 'Idiom'], 'Extended metaphor': ['Metaphor', 'Analogy', 'Personification', 'Symbolism', 'Allegory'],
  Simile: ['Analogy', 'Cliche', 'Pun'], Analogy: ['Simile', 'Extended metaphor', 'Metaphor', 'Parallelism'], Hyperbole: ['Understatement', 'Idiom', 'Cliche'], Understatement: ['Verbal irony', 'Sarcasm', 'Euphemism'],
  Idiom: ['Cliche', 'Proverb', 'Hyperbole', 'Colloquialism', 'Euphemism', 'Metaphor'], Cliche: ['Idiom', 'Proverb', 'Colloquialism', 'Simile', 'Hyperbole'], Proverb: ['Idiom', 'Cliche', 'Theme'],
  Imagery: ['Mood', 'Simile', 'Metaphor', 'Personification', 'Setting', 'Onomatopoeia'], Symbolism: ['Motif', 'Allegory', 'Metaphor', 'Theme', 'Allusion'], Allusion: ['Symbolism'],
  Oxymoron: ['Paradox', 'Antithesis', 'Juxtaposition'], Paradox: ['Oxymoron', 'Antithesis', 'Irony'], 'Verbal irony': ['Sarcasm', 'Dramatic irony', 'Situational irony', 'Understatement', 'Tone'], Sarcasm: ['Verbal irony', 'Tone'],
  'Dramatic irony': ['Situational irony', 'Verbal irony', 'Suspense'], 'Situational irony': ['Dramatic irony', 'Verbal irony', 'Paradox'], Antithesis: ['Parallelism', 'Oxymoron', 'Paradox', 'Juxtaposition', 'Foil'],
  Juxtaposition: ['Antithesis', 'Foil', 'Oxymoron'], Pun: ['Euphemism', 'Idiom'], Euphemism: ['Understatement', 'Idiom', 'Connotation'],
  Alliteration: ['Consonance', 'Assonance', 'Repetition'], Assonance: ['Consonance', 'Rhyme', 'Internal rhyme', 'Alliteration'], Consonance: ['Alliteration', 'Assonance'],
  Rhyme: ['Internal rhyme', 'Refrain', 'Assonance', 'Consonance'], 'Internal rhyme': ['Rhyme', 'Assonance', 'Alliteration', 'Consonance'], Repetition: ['Anaphora', 'Refrain', 'Parallelism', 'Motif'], Refrain: ['Repetition', 'Rhyme', 'Motif', 'Anaphora'],
  Onomatopoeia: ['Imagery'], Anaphora: ['Repetition', 'Parallelism', 'Refrain'], Parallelism: ['Anaphora', 'Repetition', 'Antithesis', 'Analogy'],
  Foreshadowing: ['Suspense', 'Cliffhanger', 'Flash-forward', 'Red herring'], Suspense: ['Foreshadowing', 'Cliffhanger', 'Mood'], Cliffhanger: ['Suspense', 'Climax', 'Foreshadowing'], 'Red herring': ['Foreshadowing', 'Suspense'],
  Flashback: ['Flash-forward', 'Exposition'], 'Flash-forward': ['Flashback', 'Foreshadowing'], Exposition: ['Setting', 'Flashback'], Setting: ['Exposition', 'Imagery', 'Mood'],
  Climax: ['Cliffhanger', 'Suspense', 'Resolution'], Resolution: ['Climax', 'Theme'], Motif: ['Symbolism', 'Theme', 'Repetition', 'Refrain'], Theme: ['Motif', 'Symbolism', 'Proverb', 'Allegory'],
  Allegory: ['Symbolism', 'Extended metaphor', 'Theme'], 'External conflict': ['Internal conflict'], 'Internal conflict': ['External conflict'], 'In medias res': ['Exposition', 'Cliffhanger', 'Climax'],
  Tone: ['Mood', 'Connotation', 'Sarcasm', 'Verbal irony'], Mood: ['Tone', 'Imagery', 'Setting', 'Suspense'], 'First-person point of view': ['Dialogue', 'Monologue'], 'Second-person point of view': [], 'Third-person limited': ['Third-person omniscient'], 'Third-person omniscient': ['Third-person limited'],
  'Unreliable narrator': ['Verbal irony', 'Dramatic irony', 'Sarcasm'], Dialogue: ['Monologue', 'Soliloquy'], Monologue: ['Soliloquy', 'Dialogue', 'Aside'], Soliloquy: ['Monologue', 'Aside'], Aside: ['Soliloquy', 'Monologue'],
  'Direct characterization': ['Indirect characterization'], 'Indirect characterization': ['Direct characterization'], Foil: ['Juxtaposition', 'Antithesis'], Dialect: ['Colloquialism'], Colloquialism: ['Dialect', 'Idiom'],
  Apostrophe: ['Personification', 'Rhetorical question'], 'Rhetorical question': ['Apostrophe'], Denotation: ['Connotation'], Connotation: ['Denotation', 'Tone', 'Euphemism']
};
const GRP = [
  ['sound', 'Sound devices', 'Writers play with how words sound. Alliteration, assonance, consonance and rhyme repeat sounds, and onomatopoeia imitates sounds. Read each example aloud.', 'Read it aloud and listen for repeated sounds.',
    [{ p: 'Write two sentences: one with alliteration and one with onomatopoeia. Label each one.', min: 40 }, { p: 'Write a four-line poem where line 2 and line 4 rhyme. Circle the rhyming words.', min: 50 }]],
  ['figurative', 'Figurative language', 'Figurative language says one thing and means another, so you have to think about the meaning. Similes and metaphors compare, personification gives human traits to objects, and idioms have hidden meanings.', 'Ask: if I took this literally, would it make sense? If not, it is figurative.',
    [{ p: 'Write a simile and a metaphor about the same thing (a test, a storm, a pet). Label each one.', min: 50 }, { p: 'Write a sentence with personification about an object in your classroom.', min: 25 }]],
  ['contrast', 'Contrast and irony', 'These devices work by opposites: words that clash, meanings that flip, or outcomes you did not expect. Irony is the gap between what is said or expected and what is true.', 'Look for the gap between what is said and what is meant, or between what is expected and what happens.',
    [{ p: 'Write an example of verbal irony and explain what the speaker really means.', min: 40 }, { p: 'Write your own oxymoron or paradox and explain what it shows.', min: 35 }]],
  ['structure', 'Plot and structure', 'These devices describe how an author builds a story: where it starts, the hints and clues, the conflict, the high point and the ending. They help you read for how the story is built.', 'Ask: where is this part in the story, and what is it doing for the plot?',
    [{ p: 'Write three sentences that foreshadow a problem. Then tell what the problem will be.', min: 50 }, { p: 'Write the opening line of a story that begins in medias res (in the middle of the action).', min: 30 }]],
  ['pov', 'Point of view, tone and mood', 'Point of view is who tells the story. Tone is the author’s attitude, and mood is how the reader feels. Changing the narrator or the word choices changes the whole story.', 'Ask: who is telling this, how do they feel, and how do I feel when I read it?',
    [{ p: 'Write the same moment twice: once in first person and once in third-person limited.', min: 60 }, { p: 'Write two sentences about a rainy day: one with a cheerful tone and one with a gloomy mood.', min: 50 }]],
  ['people', 'Characters and voices', 'Authors show who characters are by what they say and do, who stands beside them, and how they speak. Plays also use special speeches, like soliloquies and asides.', 'Ask: how do I learn about this character: by being told, or by what they do and say?',
    [{ p: 'Write four lines of dialogue where one character’s personality shows through indirect characterization.', min: 60 }, { p: 'Write a soliloquy or an aside (2 to 3 sentences) for a character in a play.', min: 40 }]],
  ['rhetoric', 'Word power', 'These are tools for making words strong: repeating patterns, talking to someone who is not there, asking questions with no answer, and choosing words for their feelings as well as their meanings.', 'Notice the pattern of the sentence, and the feeling the words carry.',
    [{ p: 'Write three sentences that use anaphora (start each one with the same words).', min: 40 }, { p: 'Pick two words with the same denotation but different connotations (like thrifty and cheap). Write a sentence for each.', min: 50 }]]
];
const LAB_STD = ['RL.6.4', 'L.6.5.a', 'RL.6.5'];   // must match LABS.litdev in standards-rubrics.js: a device's tag keeps only these codes (none left = the lab's tag is shown)
const labStd = t => t.split('·').map(c => c.trim().replace(/^(L\.6\.5)([a-c])$/, '$1.$2')).filter(c => LAB_STD.includes(c)).join(' · ');
const dev = rows(window.LDDEV.replace(/\n(?=[^\n]*\|)/g, '\n')).map(r => ({ g: r[0], n: r[1], std: labStd(r[2]), def: r[3], how: r[4], ex: r[5].split(';;').map(x => x.trim()).filter(Boolean) }));
dev.forEach(d => { d.g = GROUP[d.n]; if (!d.g) throw new Error('no group ' + d.n); });
const byName = {}; dev.forEach(d => { byName[d.n] = d; });
const strip = s => s.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s*\(sarcastic tone\)|\s*\(serious, sympathetic tone\)|\s*\(joyful tone\)|\s*\(eerie mood\)|\s*\(cozy mood\)|\s*\(tense mood\)/g, '');
const allEx = dev.flatMap(d => d.ex.map(e => ({ d: d.n, e: strip(e) })));
function others(d, n) {
  n = n || 3; const avoid = (AV[d.n] || []).concat([d.n]);
  const same = sh(dev.filter(x => x.g === d.g && !avoid.includes(x.n)).map(x => x.n)), rest = sh(dev.filter(x => x.g !== d.g && !avoid.includes(x.n)).map(x => x.n));
  return same.slice(0, 2).concat(rest).slice(0, n);
}
const idRows = rows(window.LDID), tapRows = rows(window.LDTAP);
idRows.forEach(r => { if (!byName[r[0]]) throw new Error('id device ' + r[0]); }); tapRows.forEach(r => { if (!byName[r[0]]) throw new Error('tap device ' + r[0]); if (!r[2].split(/\s+/).every(w => r[1].split(/[^A-Za-z0-9'’\-]+/).includes(w))) throw new Error('tap word ' + r[1]); });
const itemsBy = {};
dev.forEach(d => {
  const qs = [];
  qs.push(mc('Which device is described here? “' + d.def + '”', d.n, others(d), d.n + ': ' + d.def));
  const wrongEx = sh(allEx.filter(x => !(AV[d.n] || []).includes(x.d) && x.d !== d.n && (x.d !== d.n))).slice(0, 3).map(x => x.e);
  qs.push(mc('Which of these is an example of ' + d.n.toLowerCase() + '?', strip(d.ex[0]), wrongEx, 'That one shows ' + d.n.toLowerCase() + '. ' + d.how));
  idRows.filter(r => r[0] === d.n).forEach(r => qs.push(mc('Which device does this show? “' + r[1] + '”', d.n, others(d), r[2])));
  tapRows.filter(r => r[0] === d.n).forEach(r => qs.push(tp(r[1], r[2], 'Tap the word that shows ' + d.n.toLowerCase() + '.', r[3])));
  const shortDef = d.def.length > 78 ? d.def.slice(0, 78).replace(/\s+\S*$/, '') + '…' : d.def;
  (itemsBy[d.g] = itemsBy[d.g] || []).push({ t: d.n, d: d.def + '\nExamples:\n' + d.ex.map(e => '• ' + e).join('\n'), m: shortDef, s: strip(d.ex[d.ex.length - 1]), std: d.std, how: d.how, avoid: AV[d.n] || [], qs });
});
const EXTRA = {
  figurative: [mc('What is the main difference between a simile and a metaphor?', 'A simile uses like or as; a metaphor says one thing is another', ['A simile is longer than a metaphor', 'A metaphor always uses like or as', 'There is no difference'], 'Simile = compare with like/as. Metaphor = says it IS.'),
    mc('Which sentence is a metaphor?', 'The stars are diamonds in the sky.', ['The stars are like diamonds in the sky.', 'The stars twinkled brightly.', 'Did you see the stars?'], 'It says the stars ARE diamonds, no like or as.'),
    mc('Which sentence is a simile?', 'The baby giggled like a happy bell.', ['The baby was a happy bell.', 'The baby giggled loudly.', 'The bell rang.'], 'It uses "like" to compare.')],
  contrast: [mc('Irony in a story where the audience knows a secret the character does not is called…', 'dramatic irony', ['situational irony', 'verbal irony', 'sarcasm'], 'The audience knows more than the character.')],
  pov: [mc('What is the difference between tone and mood?', 'Tone is the author’s attitude; mood is how the reader feels', ['They are the same thing', 'Tone is how the reader feels; mood is the author’s attitude', 'Tone is the setting; mood is the plot'], 'Tone comes from the author, mood lands on the reader.'),
    mc('A story told by a narrator who says "I" and takes part in the action uses…', 'first-person point of view', ['third-person omniscient', 'second-person point of view', 'third-person limited'], 'I = first person.')],
  rhetoric: [mc('Which pair shows different connotations for the same denotation?', 'thrifty and cheap', ['happy and sad', 'hot and cold', 'run and walk'], 'Both mean careful with money, but cheap sounds negative.')],
  structure: [mc('Which comes first in a typical plot?', 'exposition', ['climax', 'resolution', 'cliffhanger'], 'The story begins by introducing characters and setting.')]
};
GRP.forEach(([id, n, intro, how, make]) => {
  CATS.push({ id, n, intro, how, items: itemsBy[id], extra: EXTRA[id] || [], make });
});
// self test: every question has a unique correct answer
CATS.forEach(c => c.items.forEach(i => i.qs.forEach(q => { if (!q.tap && (q.w.includes(q.a) || q.w.length < 1)) throw new Error('bad Q ' + i.t); })));

window.LABDATA = {
  id: 'litdev', key: 'mmLitDevices.v1', name: 'Literary Devices Lab', emoji: '📚', std: 'RL.6.4 · L.6.5.a · RL.6.5', nameBy: 'item',
  sub: 'Learn the tools authors use: similes, irony, foreshadowing, point of view and more. Then spot them in sentences.',
  steps: { learn: ['Learn It', 'Read three devices from today’s group. Each has examples and a quick check.'], spot: ['Spot It', 'Name the device in up to six sentences, or tap the word that shows it.'], make: ['Write It', 'Write your own example of the device. It is saved in My creations.'] },
  cats: CATS, chk: {},
  tour: [
    { t: 'Welcome to Literary Devices Lab', x: 'Authors use devices like similes, irony and foreshadowing to make writing powerful. A new group of devices comes up each day. Skip this tour any time.' },
    { el: '#today', t: 'Today’s steps', x: 'Learn three devices, spot them in sentences, then write your own. Each step earns XP.' },
    { el: '#lkChip', t: 'Your level and streak', x: 'Your level, XP and day streak are here. Tap it any time to see your progress and badges.' },
    { el: '#lkGear', t: 'Settings', x: 'Sound, look and saving are in here. You can replay this tour from here.' },
    { el: '#more', t: 'More practice', x: 'Search the Field guide, take a Quick quiz, play games, or read My creations. Pick any group of devices.' },
    { t: 'You’re ready', x: 'Your work saves to your school account by itself. Start with step 1.' }
  ],
  badges: [
    { id: 'litdev_sharp', e: '🔎', n: 'Device detective', d: 'Finish Spot It with no misses in a day' },
    { id: 'litdev_maker', e: '✍️', n: 'Author at work', d: 'Save 10 creations' },
    { id: 'litdev_day', e: '📚', n: 'Full routine', d: 'Finish all three steps in one day' }
  ]
};
})();

