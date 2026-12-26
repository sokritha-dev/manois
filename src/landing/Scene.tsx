import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { CATALOG } from '../engine/catalog';
import { Simulation } from '../engine/sim';
import type { Design, Kind } from '../engine/types';
import { addDots, removeDots } from '../ui/dots';
import { PartDrawing } from '../ui/PartArt';
import { health } from '../ui/status';
import type { Said } from './talk';

const UNIT = 150;
const C = Math.cos(Math.PI / 6);
const point = (x: number, y: number) => [(x - y) * C * UNIT, (x + y) * 0.5 * UNIT] as const;
const tile = (x: number, y: number, half: number) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([a, b]) => point(x + a, y + b).map((n) => n.toFixed(1)).join()).join(' ');

/** Runs a small design with the real engine, but only while it is on screen. */
export function useLiveDesign(design: Design) {
  const [sim] = useState(() => {
    const s = new Simulation(design);
    s.runUntil(3000); // start in the middle of things
    return s;
  });
  const [, beat] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(false);

  useEffect(() => sim.applyDesign(design), [design, sim]);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; });
    if (box.current) watch.observe(box.current);
    let last = performance.now();
    let shown = 0;
    let frame = requestAnimationFrame(function loop(now) {
      frame = requestAnimationFrame(loop);
      const step = Math.min(100, now - last);
      last = now;
      if (!seen.current) return;
      sim.runWithin(sim.now + step, 10);
      if (now - shown > 200) {
        shown = now;
        beat((n) => n + 1);
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [sim]);
  return { sim, box, seen };
}

type Live = ReturnType<typeof useLiveDesign>;

/** How far above its place the top of a part is. */
const MOUTH: Partial<Record<Kind, number>> = { users: 84, lb: 60, server: 88, cache: 62, db: 66, attacker: 76, waf: 72, model: 98, guard: 72 };

/** Draws a design on an isometric floor. Here x and y of a node are floor squares, not pixels. */
export function Scene({ design, live, label, view, notes = {}, says = [] }: { design: Design; live: Live; label: string; view: string; /** A short word under a part, by its id. */ notes?: Record<string, string>; /** What is being said. The newest line comes last. */ says?: Said[] }) {
  const { sim, box, seen } = live;
  const stats = sim.history[sim.history.length - 1]?.nodes;
  const byId = new Map(design.nodes.map((n) => [n.id, n]));
  const inOrder = [...design.nodes].sort((a, b) => a.x + a.y - (b.x + b.y));
  return (
    <div className="scene" ref={box}>
      <svg viewBox={view} role="img" aria-label={label}>
        {design.edges.map((e) => {
          const a = byId.get(e.from)!;
          const b = byId.get(e.to)!;
          const d = `M${point(a.x, a.y)}L${point(b.x, a.y)}L${point(b.x, b.y)}`;
          return <Road key={e.id} id={e.id} d={d} sim={sim} seen={seen} />;
        })}
        {inOrder.map((n) => {
          const [x, y] = point(n.x, n.y);
          const s = stats?.[n.id];
          return (
            <g key={n.id} className={`spot-${health(n, s)} family-${CATALOG[n.kind].family}`}>
              <polygon className="floor" points={tile(n.x, n.y, 0.34)} />
              <g transform={`translate(${x} ${y})`}>
                <PartDrawing kind={n.kind} state={{ machines: sim.machines(n.id), fill: sim.fill(n.id), waiting: s?.waiting ?? 0, active: !!s?.rps }} />
                <text y={66} textAnchor="middle">{n.name}</text>
                {notes[n.id] && <text className="part-note" y={86} textAnchor="middle">{notes[n.id]}</text>}
              </g>
            </g>
          );
        })}
      </svg>
      <Bubbles design={design} view={view} says={says} />
    </div>
  );
}

/** Breaks a long line in the middle, so the bubble is only as wide as its words. */
function twoLines(text: string): string {
  if (text.length < 25) return text;
  let best = -1;
  for (let i = text.indexOf(' '); i > 0; i = text.indexOf(' ', i + 1)) if (Math.abs(i - text.length / 2) < Math.abs(best - text.length / 2)) best = i;
  return best < 0 ? text : `${text.slice(0, best)}\n${text.slice(best + 1)}`;
}

/** Speech above the parts. The words are only for fun, so screen readers get the numbers and not the jokes. */
function Bubbles({ design, view, says }: { design: Design; view: string; says: Said[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [vx, vy, vw, vh] = view.split(' ').map(Number);
  // When two neighbours talk, the newest line needs the room more than the one before it.
  useLayoutEffect(() => {
    const [a, b] = [...(box.current?.children ?? [])] as HTMLElement[];
    if (!a || !b) return;
    const place = (e: HTMLElement) => {
      const left = e.offsetLeft - Number(e.dataset.at) * e.offsetWidth;
      return { left, right: left + e.offsetWidth, top: e.offsetTop - e.offsetHeight, bottom: e.offsetTop + 8 };
    };
    const [p, q] = [place(a), place(b)];
    a.classList.toggle('covered', p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom);
  });
  return (
    <div className="bubbles" ref={box} aria-hidden="true">
      {says.map(({ who, text, mood }) => {
        const n = design.nodes.find((x) => x.id === who);
        if (!n) return null;
        const [x, y] = point(n.x, n.y);
        // A bubble leans as far as its part stands to the side, so it never leaves the picture.
        const at = Math.min(0.9, Math.max(0.1, (x - vx) / vw));
        return <span key={`${who} ${text}`} data-at={at} className={`says ${mood}`} style={{ left: `${((x - vx) / vw) * 100}%`, top: `${((y - (MOUTH[n.kind] ?? 70) - vy) / vh) * 100}%`, '--lean': `${at * 100}%` } as CSSProperties}>{twoLines(text)}</span>;
      })}
    </div>
  );
}

function Road({ id, d, sim, seen }: { id: string; d: string; sim: Simulation; seen: Live['seen'] }) {
  const line = useRef<SVGPathElement>(null);
  const group = useRef<SVGGElement>(null);
  useEffect(() => {
    if (!line.current || !group.current) return;
    addDots(id, line.current, group.current, () => ({ sim, speed: 1, running: seen.current }));
    return () => removeDots(id);
  }, [id, d, sim, seen]);
  return <><path ref={line} className="road" d={d} /><g ref={group} className="dots" /></>;
}
