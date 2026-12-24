/* vibes-groups.js: the Vibes quiz groups. ONE list, used by vibes-group.html (each group's page) and by
   build-nav-tools.py and build-embed.py (through vibes_groups.py), so the menus and the group pages never drift.
   Keep the part after "=" plain JSON (double quotes, no trailing commas): the build scripts read it with json.loads.
   group: id (vibes-group.html?g=<id>), key (its tool key in the menus), name, desc, parts: [{h: sub-heading or "", items}]
   item: [file name without .html, name, one-line description, unlock key or [keys, any one opens it] or null]
   New quiz: one h1, and never skip a heading level (h1, h2, h3), so screen readers can move around. VFX.hero (the result) and the VFX notes are h2.
   Unlock keys are the points ladder (unlock:<key> in backend/Code.gs SHOP). */
window.VIBES_GROUPS = [
  {"id": "personality", "key": "vibes-personality", "name": "Personality tests", "desc": "How you think, work and get along", "parts": [
    {"h": "About you", "items": [
      ["personality", "Personality quizzes", "Type, Big Five and more, with full profiles", "personality"],
      ["hexaco", "Six-trait personality", "HEXACO-style, 24 items", "mind"],
      ["temperament-colors", "Four working styles", "Original model, just for fun", "mind"],
      ["strengths", "Character strengths", "12 strengths, top 3", "mind"],
      ["values", "Life values", "Schwartz-style, top 3", "mind"],
      ["multiple-intelligences", "Multiple intelligences", "Gardner-inspired, 8 areas", "mind"],
      ["emotional-intelligence", "Emotional awareness", "Self-report, 4 skills", "mind"],
      ["grit-mindset", "Grit and growth mindset", "Two short self-reports", "mind"],
      ["career-interests", "Career interests", "Holland RIASEC-style interests", "mind"]]},
    {"h": "With other people", "items": [
      ["conflict-style", "How you handle disagreement", "5 styles", "mind"],
      ["friendship-style", "Friendship style", "4 styles", "mind"],
      ["love-language", "Love language", "How you like to give and get care", "lovelang"]]},
    {"h": "Picture tests", "items": [
      ["cube-test", "Cube test", "Build a desert scene, get a reading", "cube"],
      ["spirit-animal", "Animal match", "Twelve questions, fourteen animals", "spirit"]]}]},
  {"id": "astrology", "key": "vibes-astrology", "name": "Astrology", "desc": "Sun sign, moon and rising, and other sky calendars", "parts": [
    {"h": "", "items": [
      ["birth-chart", "Birth chart", "Your Western sun sign", "birthchart"],
      ["moon-and-rising", "Moon and rising sign", "From birth time and place", "stars"],
      ["vedic-sign", "Vedic sign", "Sidereal sun sign and nakshatra", "stars"],
      ["celtic-tree", "Celtic tree", "Tree-month and Ogham letter", "stars"],
      ["mayan-tzolkin", "Tzolk'in day", "Mayan day sign and tone", "stars"],
      ["birthstone-flower", "Birthstone and flower", "Modern and traditional", "stars"]]}]},
  {"id": "chinese-zodiac", "key": "vibes-chinese-zodiac", "name": "Chinese zodiac", "desc": "Your animal and element, and how two animals match", "parts": [
    {"h": "", "items": [
      ["chinese-zodiac", "Your Chinese zodiac animal", "Animal, element and yin or yang from a birthday", ["birthchart", "stars"]],
      ["chinese-zodiac-match", "Zodiac match", "Two birthdays compared", "stars"]]}]},
  {"id": "numerology", "key": "vibes-numerology", "name": "Numerology", "desc": "Numbers from your birthday and your name", "parts": [
    {"h": "", "items": [
      ["life-number", "Life number", "See the math, then the meaning", "lifenum"],
      ["name-numerology", "Name numerology", "Pythagorean and Chaldean, math shown", "stars"],
      ["numerology-year", "Numerology year", "Personal year, month and day", "stars"]]}]},
  {"id": "oracles", "key": "vibes-oracles", "name": "Tarot and oracles", "desc": "Cards, coins, runes and dreams to think about", "parts": [
    {"h": "", "items": [
      ["birthday-tarot", "Birthday tarot", "Flip the card your birthday picks", "tarot"],
      ["tarot-spread", "Tarot spread", "Three cards with reflection questions", "oracle"],
      ["i-ching", "I Ching", "Three coins, six tosses, short Legge passage", "oracle"],
      ["runes", "Runes", "Draw 1 or 3 Elder Futhark runes", "oracle"],
      ["dream-symbols", "Dream journal", "Reflection questions, not prediction", "oracle"]]}]},
  {"id": "habits", "key": "vibes-habits", "name": "Habits and check-ins", "desc": "Study, sleep, screens, stress and more, with tips", "parts": [
    {"h": "", "items": [
      ["study-habits", "Study habits check", "Evidence-based habits", "habits"],
      ["sleep-habits", "Sleep habits check", "Compared with sleep guidance", "habits"],
      ["social-media-habits", "Screen and social media habits", "16 items, no shaming", "habits"],
      ["stress-coping", "Stress coping check", "Self-report on coping, with healthy tips", "habits"],
      ["procrastination-style", "Procrastination style", "4 styles with tips", "habits"],
      ["test-anxiety-check", "Test nerves check", "Tips, not a diagnosis", "habits"]]}]},
  {"id": "brain", "key": "vibes-brain", "name": "Brain games", "desc": "Puzzles, memory and speed practice (not IQ tests)", "parts": [
    {"h": "Puzzles", "items": [
      ["iq-practice", "Brain puzzles", "Reasoning practice (not an IQ test)", "puzzles"],
      ["logic-puzzles", "Logic puzzles", "Yes, no or cannot tell", "puzzles"],
      ["number-series", "Number series", "Ten rule puzzles", "puzzles"],
      ["verbal-analogies", "Verbal analogies", "Ten items", "puzzles"],
      ["vocab-size", "Vocab size", "60 items, estimate of word knowledge", "puzzles"]]},
    {"h": "Memory", "items": [
      ["memory-span", "Digit memory span", "Forwards and backwards", "speedmem"],
      ["visual-memory", "Visual memory grid", "Corsi-style sequences", "speedmem"]]},
    {"h": "Speed and attention", "items": [
      ["stroop-test", "Stroop color test", "Clash cost in ms", "speedmem"],
      ["reaction-time", "Reaction time", "Five trials, median", "speedmem"],
      ["processing-speed", "Symbol-digit speed", "60-second coding", "speedmem"],
      ["attention-test", "Go / no-go attention", "40 trials", "speedmem"],
      ["typing-speed", "Typing speed", "Net WPM and accuracy", "speedmem"],
      ["color-vision", "Color-dot plates", "Not a medical test", "speedmem"]]}]}
];
