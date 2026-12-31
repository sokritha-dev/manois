import {
  BaseEdge, ConnectionMode, EdgeLabelRenderer, Handle, Position, ReactFlow, ViewportPortal,
  useReactFlow, useViewport, type Edge, type EdgeProps, type Node, type NodeProps, type OnNodesChange,
} from '@xyflow/react';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import { focusOf } from '../content/focus';
import { COLUMN, ROW, nearestSquare, road, routes, type Route } from '../content/layout';
import { CATALOG, KINDS, wayToConnect } from '../engine/catalog';
import type { DesignNode, Kind } from '../engine/types';
import { onPhone, isBlind, showsNetwork, useStore } from '../state/store';
import { count } from './format';
import { Icon } from './icons';
import { NetworkMap } from './NetworkMap';
import { PartArt } from './PartArt';
import { HEALTH_TEXT, headline, health } from './status';
import { checkDesign } from '../engine/diagnose';
import { needsOf } from '../content/explain';
import { retell } from '../content/challenges';
import { isToolRoad, roadLabels } from '../content/roads';
import { addDots, removeDots } from './dots';

type PartNode = Node<{ part: DesignNode }, 'part'>;
/** When a part is selected, its own roads stand out and all the others step back. */
type Near = 'joined' | 'apart' | 'pale' | undefined;

const NODE_WIDTH = 160;
/** From the middle of a part to its connection dots. */
const HALF = NODE_WIDTH / 2 + 8;

const PartView = memo(function PartView({ data, selected }: NodeProps<PartNode>) {
  const { part } = data;
  const sim = useStore((s) => s.sim);
  const beat = useStore((s) => s.beat);
  const running = useStore((s) => s.running);
  void beat; // read again on every beat
  const blind = useStore(isBlind);
  const stats = blind ? undefined : sim.history[sim.history.length - 1]?.nodes[part.id];
  const machines = blind ? [] : sim.machines(part.id);
  // A part that misses something says so.
  // It does so once a test has run. Before that, finding out is up to the player.
  const missing = useStore((s) => (s.challenge && s.sim.history.length < 2 ? undefined : checkDesign(s.design, s.challenge ? needsOf(s.challenge) : undefined).find((f) => f.nodeId === part.id && f.level === 'bad' && f.short)?.short));
  const state = missing && stats && stats.up > 0 ? 'bad' : health(part, stats);
  const info = CATALOG[part.kind];
  // The very first road: show where it begins, as soon as there is something to connect.
  const pointer = useStore((s) => s.challenge?.id === 'static-page' && part.kind === 'users' && s.design.edges.length === 0 && s.design.nodes.length > 1);
  const extra = machines.length - (part.kind === 'server' ? 3 : part.kind === 'worker' ? 2 : part.kind === 'db' ? 3 : part.kind === 'gpu' || part.kind === 'live' ? 2 : 99);
  const meter = stats && ['server', 'db', 'worker', 'gpu'].includes(part.kind) ? stats.utilization : null;
  return (
    <div className={`part family-${info.family} is-${state}${selected ? ' selected' : ''}`}>
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} className={pointer ? 'start-here' : ''} />
      {selected && <button className="join nodrag nopan" onClick={(e) => { e.stopPropagation(); useStore.getState().startLinking(part.id, info.sendsTo.length > 0); }}><Icon name="plus" size={14} />Connect</button>}
      <PartArt kind={part.kind} id={part.id} state={{ machines, fill: sim.fill(part.id), waiting: stats?.waiting ?? 0, active: running && !!stats?.rps }} />
      {extra > 0 && <span className="more">+{extra}</span>}
      <div className="plaque">
        <strong>{part.name}</strong>
        <span className="reading">
          {(missing || state === 'warn' || state === 'bad' || state === 'down') && <span title={missing ? 'Something is missing' : HEALTH_TEXT[state]}><Icon name={state === 'down' ? 'power' : 'warn'} size={13} /></span>}
          {missing && !(stats && stats.up === 0) ? missing : blind ? 'No numbers' : headline(part, stats)}
        </span>
        {meter !== null && <span className="meter"><i style={{ width: `${meter * 100}%` }} /></span>}
      </div>
    </div>
  );
});

const shifted = (r: Route, dx: number, dy: number) => ({
  d: r.d.replace(/(-?[\d.]+(?:e-?\d+)?) (-?[\d.]+(?:e-?\d+)?)/g, (_, x, y) => `${Number(x) + dx} ${Number(y) + dy}`),
  x: r.x + dx, y: r.y + dy, end: { x: r.end.x + dx, y: r.end.y + dy },
});

const FlowEdge = memo(function FlowEdge(props: EdgeProps) {
  const { id, sourceX, sourceY, targetX, targetY, selected } = props;
  const near = props.data?.near as Near;
  // Roads run from the middle of one part to the middle of the next, not between their edges.
  const route = props.data?.route as Route | undefined;
  const [ax, bx] = [sourceX - HALF, targetX + HALF];
  // The road was planned for the places in the design. The library measures from the middle of a part, so it moves along.
  // While somebody drags a part, a simple road is enough.
  const still = route && Math.hypot(bx - ax - (route.to.x - route.from.x), targetY - sourceY - (route.to.y - route.from.y)) < 3;
  const { d: path, x: middleX, y: middleY, end } = useMemo(() => (still ? shifted(route, ax - route.from.x, sourceY - route.from.y) : road(ax, sourceY, bx, targetY)), [still, route, ax, sourceY, bx, targetY]);
  const group = useRef<SVGGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const sim = useStore((s) => s.sim);
  useStore((s) => s.beat);
  const remove = useStore((s) => s.remove);
  const blind = useStore(isBlind);
  const flow = blind ? undefined : sim.history[sim.history.length - 1]?.edges[id];
  const carries = useStore((s) => { const text = roadLabels(s.design)[id]; return text && s.challenge ? retell(s.challenge, text) : text; });
  const [labelX, labelY] = carries ? [end.x, end.y] : [middleX, middleY];
  const tool = useStore((s) => isToolRoad(s.design, id));

  useEffect(() => {
    const g = group.current;
    if (!g || !line.current) return;
    addDots(id, line.current, g);
    return () => removeDots(id);
  }, [id]);

  return (
    <>
      <BaseEdge id={id} path={path} interactionWidth={26} className={tool ? 'tool-road' : flow && flow.failed > flow.rps * 0.05 ? 'failing' : ''} />
      {near === 'joined' && <path className="way" d={path} />}
      <path ref={line} d={path} fill="none" stroke="none" />
      <g ref={group} className="dots" style={blind ? { display: 'none' } : undefined} />
      <EdgeLabelRenderer>
        <div className={`edge-label nodrag nopan${near ? ` label-${near}` : ''}`} style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}>
          {selected
            ? <button className="round danger" onClick={() => remove(id)} aria-label="Remove this connection"><Icon name="trash" size={16} /></button>
            : carries || (flow && flow.rps >= 1) ? <span className={carries ? 'carries' : ''}>{carries && <em>{carries}</em>}{flow && flow.rps >= 1 && `${count(flow.rps)}/s`}</span> : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
});

const nodeTypes = { part: PartView };
const edgeTypes = { flow: FlowEdge };

/** The squares that parts stand on. */
function Floor() {
  const line = `M0 ${ROW / 2}L${COLUMN} 0L${COLUMN * 2} ${ROW / 2}L${COLUMN} ${ROW}Z`;
  return (
    <svg className="floor-grid" width="12000" height="12000" viewBox="0 0 12000 12000" aria-hidden="true">
      <defs><pattern id="squares" width={COLUMN * 2} height={ROW} patternUnits="userSpaceOnUse"><path d={line} /></pattern></defs>
      <rect width="12000" height="12000" fill="url(#squares)" />
    </svg>
  );
}

/** Leaves room for the run controls, and on small screens for the card at the top. */
function fitOptions() {
  const card = document.querySelector<HTMLElement>('.float');
  const over = card && getComputedStyle(card).position === 'absolute' ? card.offsetHeight : 0;
  // On a phone, the buttons over the floor take a line of their own.
  const buttons = onPhone() ? 62 : 24;
  return { padding: { top: `${over ? over + 24 : buttons}px`, bottom: onPhone() ? '78px' : '92px', left: '22px', right: '22px' } as const, minZoom: 0.14, maxZoom: 1.25 };
}

export function Canvas() {
  const design = useStore((s) => s.design);
  const selected = useStore((s) => s.selected);
  const fit = useStore((s) => s.fit);
  const card = useStore((s) => `${s.challenge?.id}`);
  const network = useStore(showsNetwork);
  const linking = useStore((s) => s.linking);
  const { select, moveNodes, addNode, startLinking, finishLinking } = useStore.getState();
  const challenge = useStore((s) => s.challenge);
  const everything = useStore((s) => s.everything);
  const ways = useMemo(() => routes(design), [design]);
  // In a big design, the parts of this chapter stay bright, and the others step back.
  const region = useMemo(() => (challenge ? focusOf(challenge, design) : null), [challenge, design]);
  const focus = everything ? null : region;
  /** What has to be on the screen. A big design is closer when it shows only the parts of the chapter. */
  const bright = useRef<{ id: string }[] | undefined>(undefined);
  useEffect(() => { bright.current = focus ? [...focus].map((id) => ({ id })) : undefined; }, [focus]);
  const [nodes, setNodes] = useState<PartNode[]>([]);
  const [dropped, refresh] = useState(0);
  const flow = useReactFlow();
  const box = useRef<HTMLDivElement>(null);
  // With many parts the floor is far away. The names then grow, so they can still be read.
  const zoom = Math.round(useViewport().zoom * 20) / 20;
  const far = zoom < 0.7;

  // The canvas keeps its own copy while things are dragged. The design is the truth in between.
  useEffect(() => {
    setNodes((old) => {
      const before = new Map(old.map((n) => [n.id, n]));
      return design.nodes.map((part) => ({
        ...before.get(part.id), id: part.id, type: 'part' as const, data: { part }, position: { x: part.x, y: part.y },
        selected: part.id === selected, ariaLabel: `${part.name}, ${CATALOG[part.kind].label}`,
      }));
    });
  }, [design, selected, dropped]);

  useEffect(() => {
    const t = setTimeout(() => flow.fitView({ ...fitOptions(), nodes: bright.current }), 60);
    return () => clearTimeout(t);
  }, [fit, card, everything, flow]);

  // On a phone the settings cover the lower part, so move the selected part above them.
  useEffect(() => {
    if (!selected || !onPhone()) return;
    const node = useStore.getState().design.nodes.find((n) => n.id === selected);
    const height = box.current?.clientHeight ?? 0;
    if (node) flow.setCenter(node.x + 80, node.y + 60 + (innerWidth > innerHeight ? 0 : height * 0.27), { zoom: 0.9, duration: 250 });
  }, [selected, flow]);

  // Keep everything in view when a panel opens or the window changes size.
  useEffect(() => {
    if (!box.current) return;
    let width = box.current.clientWidth;
    let height = box.current.clientHeight;
    const watch = new ResizeObserver(() => {
      const now = box.current?.clientWidth ?? width;
      const tall = box.current?.clientHeight ?? height;
      if (Math.abs(now - width) > 40 || Math.abs(tall - height) > 40) {
        width = now;
        height = tall;
        flow.fitView({ ...fitOptions(), nodes: bright.current });
      }
    });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [flow]);

  // While a part is dragged, its square on the network map moves along.
  const places = new Map(nodes.map((n) => [n.id, n.position]));
  const shown = { ...design, nodes: design.nodes.map((n) => ({ ...n, ...places.get(n.id) })) };
  const joined = design.edges.filter((e) => e.from === selected || e.to === selected);
  const friends = new Set(joined.flatMap((e) => [e.from, e.to]));
  // The roads of the selected part come last, so that no other road is drawn over them.
  const pale = (e: { from: string; to: string }) => focus !== null && !(focus.has(e.from) && focus.has(e.to));
  const edges: Edge[] = [...design.edges.filter((e) => !joined.includes(e) && pale(e)), ...design.edges.filter((e) => !joined.includes(e) && !pale(e)), ...joined].map((e) => {
    const near: Near = joined.length === 0 ? undefined : joined.includes(e) ? 'joined' : 'apart';
    return { id: e.id, source: e.from, target: e.to, type: 'flow', selected: e.id === selected, className: near ?? (!linking && pale(e) ? 'pale' : undefined), data: { near: near ?? (!linking && pale(e) ? 'pale' : undefined), route: ways.get(e.id) } };
  });

  const onNodesChange: OnNodesChange<PartNode> = useCallback((changes) => {
    // The store decides what is selected, so the library's own idea of it is replaced.
    setNodes((n) => changes.applyTo(n).map((x) => ({ ...x, selected: x.id === useStore.getState().selected })));
  }, []);

  // Escape stops a connection that was begun with a click.
  useEffect(() => {
    if (!linking || linking.drag) return;
    // On a phone, show the whole floor again, so that every part can be reached.
    if (onPhone()) flow.fitView({ ...fitOptions(), duration: 250 });
    const stop = (e: KeyboardEvent) => { if (e.key === 'Escape') finishLinking(null); };
    addEventListener('keydown', stop);
    return () => removeEventListener('keydown', stop);
  }, [linking, finishLinking, flow]);

  const look = (id: string) => {
    if (linking) return id === linking.id ? 'joining' : 'why' in wayToConnect(design, linking.id, id, linking.out) ? 'apart' : 'can-join';
    if (joined.length) return friends.has(id) ? undefined : 'apart';
    return focus && !focus.has(id) && id !== selected ? 'pale' : undefined;
  };
  /** The part under the finger or the mouse. Any place on it will do, not only its dots. */
  const partAt = (e: MouseEvent | TouchEvent) => {
    const at = 'changedTouches' in e ? e.changedTouches[0] : e;
    return document.elementsFromPoint(at.clientX, at.clientY).map((x) => x.closest<HTMLElement>('.react-flow__node')?.dataset.id).find(Boolean);
  };

  const onDrop = (e: DragEvent) => {
    const kind = e.dataTransfer.getData('application/part') as Kind;
    if (!KINDS.includes(kind)) return;
    e.preventDefault();
    const at = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    addNode(kind, { x: at.x - NODE_WIDTH / 2, y: at.y - 60 });
  };

  return (
    <div className={`canvas${far ? ' far' : ''}${focus ? ' focused' : ''}`} style={{ '--grow': far ? Math.min(3.4, (focus ? 0.84 : zoom < 0.3 ? 0.6 : 0.72) / zoom) : 1 } as CSSProperties} ref={box} onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
      <ReactFlow
        nodes={joined.length || linking || focus ? nodes.map((n) => ({ ...n, className: look(n.id) })) : nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange}
        connectionMode={ConnectionMode.Loose} connectOnClick={false}
        onConnectStart={(_, from) => { if (from.nodeId) startLinking(from.nodeId, from.handleType !== 'target', true); }}
        onConnectEnd={(e, state) => finishLinking(partAt(e) ?? state.toNode?.id ?? null)}
        onNodeClick={(e, n) => {
          const dot = (e.target as HTMLElement).closest('.react-flow__handle');
          if (linking) finishLinking(n.id);
          else if (dot) startLinking(n.id, dot.classList.contains('react-flow__handle-right'));
          else select(n.id);
        }}
        onEdgeClick={(_, e) => select(e.id)}
        onPaneClick={() => { finishLinking(null); select(null); useStore.getState().setSheet(false); }}
        onNodeDragStop={(_, __, moved) => {
          const others = design.nodes.filter((n) => !moved.some((m) => m.id === n.id));
          moveNodes(moved.map((n) => ({ id: n.id, ...nearestSquare(n.position, others) })));
          refresh((x) => x + 1);
        }}
        deleteKeyCode={null} selectionKeyCode={null} multiSelectionKeyCode={null} connectionRadius={70} minZoom={0.12} maxZoom={2}
        zoomOnDoubleClick={false} elevateNodesOnSelect={false} elevateEdgesOnSelect={false}
      >
        <ViewportPortal><Floor />{network && <NetworkMap design={shown} focus={linking || joined.length ? null : focus} />}</ViewportPortal>
      </ReactFlow>
      {linking && !linking.drag && (
        <p className="join-help" role="status">
          <span>Now click the part to connect with <b>{design.nodes.find((n) => n.id === linking.id)?.name}</b>. You can use the bright ones.</span>
          <button onClick={() => finishLinking(null)}>Cancel</button>
        </p>
      )}
      {design.nodes.length === 0 && (
        <div className="empty">
          <PartArt kind="users" size={130} />
          <h2>Start with some users</h2>
          <p>Every system begins with someone who needs it. Add the rest from the parts list.</p>
          <div className="row">
            <button className="primary" onClick={() => addNode('users', { x: 0, y: 0 })}>Add users</button>
          </div>
        </div>
      )}
      <div className="floor-tools">
        <button onClick={() => useStore.getState().arrange()}>Tidy up</button>
        <button aria-pressed={network} title="Blue: the internet can reach it. Green: only your own parts can." onClick={() => useStore.getState().setNetwork(!network)}>Zones</button>
        {region && <button aria-pressed={!everything} title="The parts of this chapter stay bright. The others are pale." onClick={() => useStore.setState({ everything: !everything })}>This chapter</button>}
      </div>
      <button className="round fit" onClick={() => flow.fitView({ ...fitOptions(), duration: 250 })} aria-label="Fit everything on screen"><Icon name="fit" /></button>
    </div>
  );
}
