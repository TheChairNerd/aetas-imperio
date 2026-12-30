// The guide: how to make a game type, in ten steps, with one finished type as the example all the way through. It has an address of its own, rules/#guide. The whole
// manual (./manual.js, on the website also as the plain text rules/MANUAL.md) says everything about every part; this says where to begin.
import { el, icon } from '../ui/dom.js';

const PARTS = [
  ['book', 'Say what it is about', 'Press “Begin a new one”, give it a name and one sentence: what is it about, and how does one win? If that is hard to say, the idea is not ready yet.', 'Three hills lie around the middle. Hold them, and 900 points win.'],
  ['home', 'Decide how it begins', 'Goods, villagers, the first age, a truce. Whatever you leave alone stays as in an ordinary match.', '400 food and wood, 200 stone and gold, and six villagers.'],
  ['flag', 'Put places on the land', 'Where does it happen? A place belongs to the side whose soldiers stand there alone. Not every game needs one.', 'Three places around the middle, each with a flag.'],
  ['star', 'Count something', 'A counter is a number the game remembers: points, seconds, waves. It shows by itself on the screen.', '“Glory”, one number for every side, shown as a bar that is full at 900.'],
  ['gear', 'Say what happens', 'Every rule reads like a sentence: when something happens, sometimes only if something is true, then this is done.', 'Every second, for every side that holds a hill: one point of Glory for each of them.'],
  ['trophy', 'Give it an end', 'Say how one wins. If a match could go on for ever, add a time at which whoever is ahead wins.', 'Whoever has 900 points of Glory wins.'],
  ['eye', 'Tell the players', 'One sentence at the beginning tells everybody what to do. Buttons that do something special are possible too. Beside it you see at once how the screen will look.', '“Hold the hills: every hill brings a point a second.”'],
  ['army', 'Think of the computer players', 'They read your rules and work out what to go for. If they miss the point, tell them yourself.', 'Holding the hills matters most to them, fighting comes second.'],
  ['ok', 'Let it be checked', 'Press “Check”. The page looks whether your game can be won, and computer players try it in three whole matches. What is wrong is marked where it stands.', ''],
  ['gift', 'Play it, and share it', '“Play it” begins a match at once. “Share” makes a link that carries the whole game to your friends.', ''],
];
/** What stands in the sheet. there: the public list can be reached; begin, example, boom, ai, manual: what the buttons do; long: how the page makes its buttons. */
export function guide({ there, begin, example, boom, ai, manual, long }) {
  return el('div.w-page.w-guide', el('p', 'You can do it without a line of code: a game type is made of parts that read like sentences, and the page has a button for each of them. The example all the way through is “Three Hills”, which is ready to play.'),
    el('div.row', long('Begin a new one', begin, '.gold', 'plus'), long('Open the example', example, '', 'flag'), long('With an AI', ai, '', 'star')),
    el('ol', PARTS.map(([ic, name, text, like], i) => el('li', icon(ic), el('div', el('h3', name), el('p', text), i === PARTS.length - 1 && there ? el('p', 'It also puts your game into the public list, where everybody finds it, here and in the game.') : '', like ? el('p.w-like', el('b', 'Three Hills'), el('span', like)) : '')))),
    el('p', 'In a hurry? “Ready pieces” puts a whole mechanic into your game with one touch: its counter, its place and its rules.'),
    el('h3', 'For programmers: nodes and code'), el('p', '“Nodes and code” is a whole workshop of its own. You join functions with wires, or you write pure code; both are the same program, and one touch turns the one into the other. Events, functions of your own, variables, questions to the players, windows, loans, the thinking of the computer players: all of it can be made there.'), el('p', 'A trial match runs beside it and shows on every node how often it ran and what came out. “Boom and Bust” is made of nodes: open it to see how interest, payments and the bargaining of the computer players work, and change them.'), el('div.row', long('Open “Boom and Bust”', boom, '', 'graph')),
    el('h3', 'Every part in detail'), el('p', 'The manual names everything a game type can do, every unit and every building, and has two whole examples. It is in English, because AIs read it best that way.'),
    el('div.row', long('Read the manual', manual, '', 'book'), el('a.long', { href: './MANUAL.md', target: '_blank', rel: 'noopener' }, icon('copy'), 'As plain text, for an AI')));
}
