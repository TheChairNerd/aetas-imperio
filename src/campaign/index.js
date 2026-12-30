// The campaigns, in the order they stand in the menu. More of them can follow: each is a list of chapters (chapters/*.js) led by director.js.
import one from './chapters/one.js';
import two from './chapters/two.js';
import three from './chapters/three.js';
import four from './chapters/four.js';
import five from './chapters/five.js';
import six from './chapters/six.js';
import seven from './chapters/seven.js';
import eight from './chapters/eight.js';
import nine from './chapters/nine.js';
import ten from './chapters/ten.js';
export const CAMPAIGNS = [
  { id: 'chronicle', name: 'The Long Chronicle', pic: 'cover', note: 'A king loses everything and starts again with four people and a basket of berries. You start with him, and go on to the stars. Ten chapters that teach the whole game, one thing at a time.', chapters: [one, two, three, four, five, six, seven, eight, nine, ten] },
];
export const allChapters = () => CAMPAIGNS.flatMap((c) => c.chapters.map((ch) => ({ campaign: c, chapter: ch })));
