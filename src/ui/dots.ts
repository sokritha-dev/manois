import type { Simulation } from '../engine/sim';
import { useStore } from '../state/store';

/**
 * The dots that travel along connections. They show how much traffic flows and how much of it fails.
 * They are not single requests: the engine handles thousands of those between two frames.
 */
interface Track {
  line: SVGPathElement;
  circles: SVGCircleElement[];
  at: number;
  /** The road as it was when the dots were last drawn. */
  drawn: string | null;
  source: Source;
}

const MOST = 9;
const SPEED = 95; // pixels per second at normal speed
type Source = () => { running: boolean; speed: number; sim: Simulation };
const tracks = new Map<string, Track>();
let frame = 0;
let last = 0;

export function addDots(id: string, line: SVGPathElement, group: SVGGElement, source: Source = useStore.getState): void {
  const circles = Array.from({ length: MOST }, () => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('r', '4');
    c.style.display = 'none';
    group.append(c);
    return c;
  });
  tracks.set(id, { line, circles, at: 0, drawn: null, source });
  if (!frame) frame = requestAnimationFrame(move);
}

export function removeDots(id: string): void {
  tracks.get(id)?.circles.forEach((c) => c.remove());
  tracks.delete(id);
}

function move(now: number): void {
  frame = tracks.size ? requestAnimationFrame(move) : 0;
  const step = Math.min(100, now - last) / 1000;
  last = now;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const [id, track] of tracks) {
    const { running, sim, speed } = track.source();
    const flow = sim.history[sim.history.length - 1]?.edges[id];
    const most = flow && flow.rps >= 0.5 ? Math.min(MOST, 1 + Math.round(Math.log2(flow.rps + 1) * 0.7)) : 0;
    // Dots stand still while the test is paused, unless somebody moves their road.
    const road = track.line.getAttribute('d');
    if (!running && track.at > 0 && most > 0 && road === track.drawn) continue;
    track.drawn = road;
    if (running && !still) track.at += step * SPEED * Math.sqrt(speed);
    const length = most ? track.line.getTotalLength() : 0;
    const shown = Math.min(most, Math.max(1, Math.floor(length / 20)));
    const failing = flow && flow.rps ? Math.ceil((flow.failed / flow.rps) * shown - 0.05) : 0;
    const hostile = flow && flow.rps ? Math.ceil((flow.attacks / flow.rps) * shown - 0.05) : 0;
    track.circles.forEach((c, i) => {
      if (!length || i >= shown) {
        c.style.display = 'none';
        return;
      }
      const p = track.line.getPointAtLength((track.at + (i * length) / shown) % length);
      c.style.display = '';
      c.setAttribute('cx', p.x.toFixed(1));
      c.setAttribute('cy', p.y.toFixed(1));
      // Spread the failed ones between the good ones.
      c.classList.toggle('attack', (i * hostile) % shown < hostile);
      c.classList.toggle('failed', (i * failing) % shown < failing && (i * hostile) % shown >= hostile);
    });
  }
}
