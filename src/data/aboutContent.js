/**
 * Copy for the /about page. Everything you read there lives in this file:
 * edit the text here, nothing in the components needs to change.
 */

/** Technology wall in "What I build" (About), grouped by layer.
    Names must match keys in src/data/toolIcons.js; order here = order on the page. */
export const TECH_GROUPS = [
  {
    name: 'What you see',
    note: 'Interfaces and design',
    items: ['JavaScript', 'TypeScript', 'React', 'Angular', 'HTML', 'CSS', 'Figma'],
  },
  {
    name: 'What runs behind it',
    note: 'Languages and frameworks',
    items: ['Java', 'Spring Boot', 'C#', '.NET', 'Node.js', 'Python'],
  },
  {
    name: 'Where the data lives',
    note: 'Databases',
    items: ['MySQL', 'PostgreSQL', 'MariaDB', 'MongoDB', 'Neo4j'],
  },
  {
    name: 'What I build with',
    note: 'Cloud, tooling and AI',
    items: ['Docker', 'AWS', 'Azure', 'Linux', 'Git', 'GitHub', 'Postman', 'Claude', 'Antigravity'],
  },
]

/** Records on the turntable. Add more: any Spotify track id works. */
export const RECORDS = [
  {
    id: 'red-moon',
    title: 'Red Moon',
    artist: 'Lil Uzi Vert',
    spotifyId: '6odqveUIgvpWWvtANLcZpH',
  },
  {
    id: 'xo-tour-llif3',
    title: 'XO TOUR Llif3',
    artist: 'Lil Uzi Vert',
    spotifyId: '7GX5flRQZVHRAGd6B4TmDO',
  },
  {
    id: 'night-blooming-jasmine',
    title: 'Night, Blooming Jasmine.',
    artist: 'fakemink',
    spotifyId: '6375si7D25yp8RmN8t1tTX',
  },
  {
    id: 'dark-thoughts',
    title: 'Dark Thoughts',
    artist: 'Lil Tecca',
    spotifyId: '7EW7Yivb93qKAtp5qEm5of',
  },
  {
    id: 'hvn-on-earth',
    title: 'HVN ON EARTH',
    artist: 'Lil Tecca & Kodak Black',
    spotifyId: '4367dXCt02KMgELPisJ2D4',
  },
  {
    id: 'circadian-rhythm',
    title: 'Circadian Rhythm',
    artist: 'Drake',
    spotifyId: '1eroCliWpJrEu1V7VSObcO',
  },
]

/**
 * Section 05 "Off the screen.": the sticker pinwall.
 * TODO: most captions are placeholders. Rewrite them in your own words.
 * A sticker without `caption` shows no note on hover. The order here is
 * also the order of the "Sort" grid.
 */
export const OFF_SCREEN = {
  title: 'Off the',
  accent: 'screen.',
  sub: 'Everything on my wall that isn’t code. Drag them around, or let the buttons do it.',
  stickers: [
    { id: 'me', title: 'Me', caption: 'Holding up my own name. Somebody has to.' },
    { id: 'skis', title: 'Skiing', caption: 'Atomic Bent 110 for the pow days, Faction Prodigy 1 for the park and slush days.' },
    { id: 'music', title: 'On repeat', caption: 'Press to play my favs.' },
    { id: 'earbuds', title: 'Earbuds', caption: 'Sometimes I like to disappear into the world of music.' },
    { id: 'goals', title: 'Goals' },
    { id: 'keyboard', title: 'Keyboard' },
    { id: 'vscode', title: 'VS Code' },
    { id: 'claude', title: 'Claude', caption: 'My daily companion, for programming, school and everything in between.' },
    { id: 'gemini', title: 'Gemini', caption: 'The second opinion. Great for images and my macro tracking :)' },
    { id: 'gym', title: 'Gym' },
    { id: 'burger', title: 'Food' },
    { id: 'swiss', title: 'Switzerland', caption: 'Home: Bern.' },
    { id: 'tv', title: 'Movies, series, anime', caption: '“Just one more episode.” Then it’s 3 a.m. and I know every opening by heart.' },
    { id: 'tomoe', title: 'Naruto' },
    { id: 'spider', title: 'Hunter x Hunter' },
    { id: 'gaming', title: 'Gaming', caption: 'Rocket League, Fortnite, Minecraft. Games are why I wanted to build things in the first place.' },
    { id: 'fam', title: 'Family', caption: 'Where it all started.' },
    { id: 'mountain', title: 'The mountains', caption: 'Out in nature, on skis or on foot. Where I switch off.' },
    { id: 'guatemala', title: 'Guatemala', caption: 'Never far away.' },
    { id: 'supreme', title: 'Fashion' },
    { id: 'bape', title: 'Fashion, again' },
    { id: 'money', title: 'Money' },
  ],
  outro: {
    line: 'That’s me,',
    accent: 'more or less.',
    text: 'The rest is easier over a coffee.',
    cta: 'Tell me what you’re building.',
  },
}
