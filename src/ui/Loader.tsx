import { useEffect, useLayoutEffect, useRef } from 'react';

/** ម្នាស់, which is "manois" (pineapple) in Khmer. Outlines of Kantumruy Pro Bold (SIL Open Font License), so it looks the same everywhere. */
const LETTERS = [
  /* ម and ា */ 'M718 -414Q718 -478 659 -478H554V-606H719Q888 -606 888 -436V0H718ZM321 10Q206 10 141 -39.5Q76 -89 76 -180V-368Q76 -394 67.5 -406.5Q59 -419 44 -425V-498Q44 -551 70 -578.5Q96 -606 147 -606H252V-478H204Q186 -478 186 -458V-448Q218 -436 232 -417.5Q246 -399 246 -364V-180Q246 -147 266.5 -128.5Q287 -110 321 -110Q356 -110 376 -128.5Q396 -147 396 -180V-368Q396 -394 387.5 -406.5Q379 -419 364 -425V-498Q364 -551 390 -578.5Q416 -606 467 -606H572V-478H524Q506 -478 506 -458V-448Q538 -436 552 -417.5Q566 -399 566 -364V-180Q566 -89 501.5 -39.5Q437 10 321 10ZM154 -233V-343H488V-233Z',
  /* the small ន below */ 'M210 264Q152 264 118 235.5Q84 207 84 158Q84 105 121.5 77.5Q159 50 226 50H550V114H275Q255 114 243.5 123Q232 132 232 149Q232 165 242 173.5Q252 182 268 182Q280 182 293.5 177.5Q307 173 321 167.5Q335 162 348 157.5Q361 153 373 153H384V223H373Q358 223 342 229Q326 235 307 243.5Q288 252 264 258Q240 264 210 264ZM484 225Q495 225 501.5 219.5Q508 214 508 204Q508 194 501.5 188.5Q495 183 484 183ZM459 264Q410 264 389 250.5Q368 237 368 212V73H508V163L480 145H488Q517 145 533.5 158.5Q550 172 550 201Q550 234 528.5 249Q507 264 459 264Z',
  /* ស */ 'M1600 10Q1485 10 1421.5 -39.5Q1358 -89 1358 -180V-252Q1358 -283 1338 -300.5Q1318 -318 1284 -318Q1250 -318 1230 -300.5Q1210 -283 1210 -252V-138L1169 -176H1182Q1232 -176 1256.5 -154Q1281 -132 1281 -87Q1281 -41 1252.5 -17.5Q1224 6 1161 6Q1099 6 1069.5 -11Q1040 -28 1040 -62V-252Q1040 -340 1104.5 -388Q1169 -436 1284 -436Q1399 -436 1463.5 -388Q1528 -340 1528 -252V-180Q1528 -147 1547 -128.5Q1566 -110 1600 -110Q1634 -110 1653 -128.5Q1672 -147 1672 -180V-368Q1672 -394 1663.5 -406.5Q1655 -419 1640 -425V-498Q1640 -551 1666 -578.5Q1692 -606 1743 -606H1848V-478H1800Q1782 -478 1782 -458V-448Q1814 -436 1828 -417.5Q1842 -399 1842 -364V-180Q1842 -89 1778.5 -39.5Q1715 10 1600 10ZM1186 -50Q1218 -50 1218 -85Q1218 -120 1186 -120ZM1171 -341 1071 -435V-498Q1071 -551 1097.5 -578.5Q1124 -606 1176 -606H1467V-478H1232Q1224 -478 1218.5 -473Q1213 -468 1213 -458V-448L1275 -392Z',
  /* the mark ់ on top */ 'M1534 -670V-868H1666V-670Z',
];
const BOX = { x: 44, y: -868, w: 1804, h: 1132 };
/** How a hand writes the word: the middle of every stroke, in the order of writing. The outline of the letter cuts off what is too wide. */
const STROKES = [
  { letter: 0, width: 205, long: 2201, way: 'M262 -541H165Q115 -541 115 -470Q160 -430 160 -340V-180Q160 -50 320 -50Q481 -50 481 -180V-350Q481 -430 435 -470Q435 -541 510 -541H720Q803 -541 803 -400V15' },
  { letter: 0, width: 125, long: 178, way: 'M232 -288H410' },
  { letter: 1, width: 140, long: 1149, way: 'M562 82H225Q155 82 155 150Q155 224 230 224Q310 216 380 184Q438 160 438 96V200Q450 236 490 236Q530 225 530 195Q525 150 490 135' },
  { letter: 2, width: 215, long: 448, way: 'M1482 -541H1200Q1140 -541 1142 -470L1175 -420' },
  { letter: 2, width: 150, long: 431, way: 'M1172 -120Q1232 -135 1236 -85Q1232 -25 1160 -45L1105 -70V-250' },
  { letter: 2, width: 205, long: 1731, way: 'M1125 -10V-250Q1130 -375 1285 -377Q1443 -370 1443 -250V-180Q1443 -50 1600 -50Q1757 -50 1757 -180V-350Q1757 -430 1711 -470Q1711 -541 1790 -541H1860' },
  { letter: 3, width: 150, long: 215, way: 'M1600 -875V-660' },
];
/** The hand moves through the air between two strokes. */
const LIFT = 150;
const WAY = STROKES.reduce((sum, s) => sum + s.long + LIFT, -LIFT);
const INK = '#17171b';
const PAINT = ['#ffd640', '#ffab1a'];

/** In milliseconds: when the page is black, when the word is written, and how long the strokes take to open the page. */
export const DRAWING = { covered: 500, writes: 460, written: 1400, opens: 550 };

/**
 * The way from the front page into the playground. Big strokes paint the page black, the word writes itself, and the same strokes open the page.
 * - in: the page turns black and the word is written
 * - hold: the playground gets ready behind it. If that takes long, the word is painted again and again
 * - out: the strokes open the page
 * - boot: somebody opened the playground directly, or refreshed the page. It is black at once, and the word is written
 * - wait: somebody opened the playground directly, and it takes long
 */
export type LoaderStage = 'boot' | 'in' | 'hold' | 'out' | 'wait';

const part = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const soft = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);

/** Strokes from side to side, from the top to the bottom. `done` goes from 0 to 1. */
function sweep(g: CanvasRenderingContext2D, w: number, h: number, done: number) {
  const u = h / 800;
  const points = [[-120 * u, 120 * u]];
  for (let i = 0; i < 7; i++) points.push(i % 2 ? [-140 * u, (200 + i * 150) * u] : [w + 140 * u, (i * 150 - 60) * u]);
  const longs = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = done * longs.reduce((a, b) => a + b);
  g.lineWidth = 340 * u;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(points[0][0], points[0][1]);
  for (let i = 0; i < longs.length && left > 0; i++) {
    const m = Math.min(1, left / longs[i]);
    g.lineTo(points[i][0] + (points[i + 1][0] - points[i][0]) * m, points[i][1] + (points[i + 1][1] - points[i][1]) * m);
    left -= longs[i];
  }
  g.stroke();
}

/** Writes the word up to a part of the way. */
function write(g: CanvasRenderingContext2D, letters: Path2D[], ways: Path2D[], colour: string, done: number) {
  const go = done * WAY;
  let from = 0;
  g.strokeStyle = g.fillStyle = colour;
  g.lineCap = g.lineJoin = 'round';
  if (done >= 1) return letters.forEach((l) => g.fill(l));
  STROKES.forEach((s, i) => {
    const long = Math.min(go - from, s.long);
    from += s.long + LIFT;
    if (long <= 0) return;
    g.save();
    g.clip(letters[s.letter]);
    g.lineWidth = s.width;
    g.setLineDash([long, 9999]);
    g.stroke(ways[i]);
    g.restore();
  });
}

export function Loader({ stage }: { stage: LoaderStage }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef({ stage, since: 0 });
  useLayoutEffect(() => {
    now.current = { stage, since: performance.now() };
  }, [stage]);
  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext('2d');
    if (!g) return;
    const letters = LETTERS.map((d) => new Path2D(d));
    const ways = STROKES.map((s) => new Path2D(s.way));
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // After a refresh the page is black already, so the word begins at once.
    const born = performance.now() - (now.current.stage === 'boot' ? DRAWING.covered : 0);
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { stage: at, since } = now.current;
      const [w, h, sharp] = [innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1)];
      if (c.width !== Math.round(w * sharp) || c.height !== Math.round(h * sharp)) {
        c.width = Math.round(w * sharp);
        c.height = Math.round(h * sharp);
      }
      g.setTransform(sharp, 0, 0, sharp, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, w, h);
      // Nobody needs a loading picture when the playground is there at once.
      const t = still ? DRAWING.written : performance.now() - born - (at === 'wait' ? 400 : 0);
      if (t < 0) return;
      const cover = at === 'in' ? part(t, 0, DRAWING.covered) : 1;
      g.strokeStyle = g.fillStyle = INK;
      if (cover < 1) return sweep(g, w, h, soft(cover) * 0.6 + cover * 0.4);
      g.fillRect(0, 0, w, h);
      g.save();
      const size = Math.min(w * 0.68, 520) / BOX.w;
      g.translate(w / 2, h / 2);
      g.scale(size, size);
      g.translate(-BOX.x - BOX.w / 2, -BOX.y - BOX.h / 2);
      const pace = (x: number) => x * 0.7 + soft(x) * 0.3;
      write(g, letters, ways, PAINT[0], pace(part(t, DRAWING.writes, DRAWING.written)));
      const more = t - DRAWING.written - 900;
      if (more > 0) {
        const round = Math.floor(more / 1200);
        write(g, letters, ways, PAINT[round % 2], 1);
        write(g, letters, ways, PAINT[(round + 1) % 2], pace((more % 1200) / 1200));
      }
      g.restore();
      if (at !== 'out' || still) return;
      const open = part(performance.now() - since, 0, DRAWING.opens);
      g.globalCompositeOperation = 'destination-out';
      sweep(g, w, h, soft(open) * 0.5 + open * 0.5);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={canvas} className={`loader ${stage}`} role="status" aria-label="Opening the playground" />;
}
