import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { COUNTRIES, countryName, flagOf, helloIn, teamColours } from '../content/countries';
import { LOOKS, surprise, type Owner, type Trait } from '../content/owner';
import { Pineapple } from '../shop/Pineapple';
import { useStore } from '../state/store';
import './owner.css';

const INK = '#2a1d1a';
const line = { fill: 'none', stroke: INK, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const SMILE = <path d="M107 119Q120 131 133 119" {...line} />;
const dot = (x: number, r = 4.4) => <circle cx={x} cy="98" r={r} fill={INK} />;

const FACES: ReactNode[] = [
  <>{dot(104)}{dot(136)}{SMILE}</>,
  <>{dot(104)}{dot(136)}<path d="M104 114h32a16 16 0 0 1-32 0z" fill="#7a1f22" /><path d="M107 114h26v4.500a2 2 0 0 1-2 2h-22a2 2 0 0 1-2-2z" fill="#fff" /></>,
  <>{dot(104)}<path d="M129 99q7-7 14 0" {...line} /><path d="M108 118q14 12 26-2" {...line} /></>,
  <><path d="M97 97q7 7 14 0M129 97q7 7 14 0" {...line} />{SMILE}</>,
  <>{dot(104)}{dot(136)}<path d="M110 122h20" {...line} /></>,
  <>{dot(104)}{dot(136)}{SMILE}<g fill="#8a3f1f" opacity=".6">{[[94, 108], [101, 111], [95, 115], [146, 108], [139, 111], [145, 115]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.9" />)}</g></>,
  <><path d="M97 98h14M129 98h14" {...line} /><path d="M99 106q5 4 10 0M131 106q5 4 10 0" {...line} strokeWidth={2.5} opacity=".45" /><path d="M110 123q10-6 20 0" {...line} /></>,
  <>{[104, 136].map((x) => <g key={x}><circle cx={x} cy="98" r="8" fill="#fff" /><circle cx={x} cy="98" r="3.8" fill={INK} /></g>)}<ellipse cx="120" cy="123" rx="6" ry="7.5" fill="#7a1f22" /></>,
];
/** Eyebrows follow the mood. */
const BROWS = ['M97 86q7-5 14-1M129 85q7-4 14 1', 'M97 84q7-6 14-1M129 83q7-5 14 1', 'M97 84q7-6 14-1M129 88q7-3 14 1', 'M97 86q7-5 14-1M129 85q7-4 14 1', 'M97 83l14 5M129 88l14-5', 'M97 86q7-5 14-1M129 85q7-4 14 1', 'M97 88l14-3M129 85l14 3', 'M97 80q7-6 14-1M129 79q7-5 14 1'];

const PARTED = 'M79 98C74 52 98 37 120 37s46 15 41 61C156 80 142 64 120 54 98 64 84 80 79 98z';
const HAIR: { back?: ReactNode; front?: ReactNode }[] = [
  { front: <path d="M79 94C74 52 96 35 122 35s44 19 39 59c-4-10-8-18-16-24-17 5-36 5-50 0-9 6-13 14-16 24z" /> },
  { front: <path d="M79 94C70 60 84 30 122 28c36-2 50 26 39 66-3-12-7-20-13-28-22 6-42 0-50-11-1 14-14 24-19 39z" /> },
  { back: <path d="M72 92C68 24 172 24 168 92v42c0 10-14 13-21 8H93c-7 5-21 2-21-8z" />, front: <path d="M79 98C74 54 98 37 120 37s46 17 41 61c-7-7-11-15-13-24-18 8-38 8-56 0-2 9-6 17-13 24z" /> },
  { back: <path d="M72 92C68 24 172 24 168 92c0 40 10 70 14 104 1 12-22 16-32 6H90c-10 10-33 6-32-6 4-34 14-64 14-104z" />, front: <path d={PARTED} /> },
  { back: <circle cx="120" cy="33" r="18" />, front: <path d="M79 96C74 52 98 38 120 38s46 14 41 58c-4-14-12-26-24-32-10-4-24-4-34 0-12 6-20 18-24 32z" /> },
  { back: <>{[[80, 74], [160, 74], [74, 94], [166, 94], [78, 114], [162, 114]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="15" />)}</>, front: <>{[[88, 58], [103, 46], [120, 41], [137, 46], [152, 58], [95, 66], [112, 60], [130, 60], [146, 66]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="13" />)}</> },
  { front: <><path fillRule="evenodd" d="M120 32c-36 0-50 28-48 66 1 30-6 50-14 68 20 22 104 22 124 0-8-18-15-38-14-68 2-38-12-66-48-66zm0 26c22 0 32 16 32 42 0 24-14 38-32 38S88 124 88 100c0-26 10-42 32-42z" /><path d="M76 156c30 14 62 10 82-20" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="4" strokeLinecap="round" /></> },
  { front: <path d="M82 86C80 56 98 44 120 44s40 12 38 42c-6-14-20-22-38-22s-32 8-38 22z" opacity=".28" /> },
];

const EXTRAS: ReactNode[] = [
  null,
  <g key="g" fill="#ffffff40" stroke="currentColor" strokeWidth="4"><circle cx="103" cy="99" r="13" /><circle cx="137" cy="99" r="13" /><path d="M116 98q4-3 8 0M90 97l-8-2M150 97l8-2" fill="none" /></g>,
  <g key="s" fill="currentColor"><path d="M87 89h31v9a14 14 0 0 1-14 14h-3a14 14 0 0 1-14-14zM122 89h31v9a14 14 0 0 1-14 14h-3a14 14 0 0 1-14-14zM80 89h80v4H80z" /><path d="M93 94l6 0-5 9zM128 94l6 0-5 9z" fill="#fff" opacity=".35" /></g>,
  <g key="h"><path d="M84 62C84 4 156 4 156 62z" fill="#efc97a" /><path d="M128 19c22 4 28 24 28 43h-24c2-18 0-32-4-43z" fill="#000" opacity=".1" /><path d="M84 50h72v14H84z" fill="currentColor" /><ellipse cx="120" cy="66" rx="70" ry="11" fill="#e3b659" /><path d="M56 68c20 9 108 9 128 0" fill="none" stroke="#000" strokeOpacity=".14" strokeWidth="4" strokeLinecap="round" /></g>,
  <path key="m" d="M120 112c-5-5-13-4-17 1-2 3-6 4-9 3 5 8 19 9 26 3 7 6 21 5 26-3-3 1-7 0-9-3-4-5-12-6-17-1z" fill="currentColor" />,
  <path key="b" fillRule="evenodd" d="M81 96c5 6 8 12 12 14 8-4 18-5 27-2 9-3 19-2 27 2 4-2 7-8 12-14v12c0 24-17 42-39 42s-39-18-39-42zM106 118q14 14 28 0c-8-5-20-5-28 0z" fill="currentColor" />,
  <g key="e" fill="currentColor" stroke="#000" strokeOpacity=".25" strokeWidth="1.5"><circle cx="80" cy="113" r="5" /><circle cx="160" cy="113" r="5" /></g>,
  <g key="p"><path d="M78 92C74 32 166 32 162 92" fill="none" stroke="currentColor" strokeWidth="7" /><rect x="69" y="84" width="17" height="30" rx="8" fill="currentColor" /><rect x="154" y="84" width="17" height="30" rx="8" fill="currentColor" /><path d="M78 112c0 18 12 24 26 23" fill="none" stroke="currentColor" strokeWidth="4" /><rect x="100" y="130" width="13" height="9" rx="4.5" fill="#e5533d" /></g>,
];

/** A small flag with a light edge, so it stands out on every cloth. */
const Flag = ({ code, x, y, w }: { code: string; x: number; y: number; w: number }) => (
  <g><rect x={x - 2} y={y - 2} width={w + 4} height={(w * 2) / 3 + 4} rx="3.5" fill="#fff" stroke="#000" strokeOpacity=".18" /><image href={flagOf(code)} x={x} y={y} width={w} height={(w * 2) / 3} preserveAspectRatio="xMidYMid slice" /></g>
);
/** Where the flag is pinned, for clothes that have something else in the usual place. */
const PIN: Record<string, [number, number]> = { Apron: [108, 201], Dungarees: [108, 212], 'T-shirt': [143, 180], 'Shirt and tie': [139, 200], Suit: [146, 206], Hoodie: [144, 206], Blouse: [139, 200], Krama: [134, 208] };

const TORSO = 'M66 370V214c0-32 20-46 42-52h24c22 6 42 20 42 52v156z';
const CLOTH = '#fbf7ee';

function Body({ owner, skin, colour, checks }: { owner: Owner; skin: string; colour: string; checks: string }) {
  const kind = LOOKS.clothes[owner.clothes];
  const team = teamColours(owner.country);
  const shirt = kind === 'Team shirt';
  const pin = PIN[kind];
  const short = shirt || kind === 'Apron' || kind === 'T-shirt' || kind === 'Dungarees';
  const cloth = kind === 'Apron' || kind === 'Krama' || kind === 'Shirt and tie' || kind === 'Dungarees' ? CLOTH : shirt ? team.cloth : colour;
  const arm = (d: string, width: number, fill: string) => <path d={d} fill="none" stroke={fill} strokeWidth={width} strokeLinecap="round" />;
  const front = (
    <>
      {shirt && <><path d="M100 160q20 30 40 0" fill="none" stroke={team.edge} strokeWidth="8" /><text x="120" y="249" textAnchor="middle" fontSize="44" fontWeight="800" fill={team.ink}>10</text>{owner.country && <Flag code={owner.country} x={101} y={180} w={38} />}</>}
      {kind === 'T-shirt' && <g transform="translate(97 192) scale(1.15)"><Pineapple /></g>}
      {kind === 'Apron' && <><path d="M96 162l-2 34M144 162l2 34" stroke={colour} strokeWidth="8" /><path d="M88 192h64v44c12 6 20 14 22 26v108H66V262c2-12 10-20 22-26z" fill={colour} /></>}
      {kind === 'Dungarees' && <><path d="M66 206h108M66 224h108" stroke={LOOKS.clothesColour[1]} strokeWidth="7" opacity=".75" /><path d="M94 164v36M146 164v36" stroke={colour} strokeWidth="13" /><path d="M84 200h72v40l18 12v118H66V252l18-12z" fill={colour} /><circle cx="94" cy="208" r="5" fill="#ffd640" /><circle cx="146" cy="208" r="5" fill="#ffd640" /></>}
      {kind === 'Hoodie' && <><path d="M88 164c6 26 58 26 64 0 10 6 12 14 8 22-16 18-64 18-80 0-4-8-2-16 8-22z" fill={colour} /><path d="M88 164c6 26 58 26 64 0 10 6 12 14 8 22-16 18-64 18-80 0-4-8-2-16 8-22z" fill="#000" opacity=".16" /><path d="M108 198v26M132 198v22" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>}
      {kind === 'Shirt and tie' && <><path d="M113 180h14l-3 12 8 54-12 14-12-14 8-54z" fill={colour} /><path d="M102 158l18 23-16 14-14-30zM138 158l-18 23 16 14 14-30z" fill="#fff" stroke="#000" strokeOpacity=".12" strokeWidth="2" /></>}
      {kind === 'Suit' && <><path d="M98 162l22 92 22-92z" fill="#fff" /><path d="M114 182h12l-2 10 6 32-10 26-10-26 6-32z" fill="#17171b" /><path d="M102 158L84 182l12 10-8 8 32 62 32-62-8-8 12-10-18-24 0 8-18 80-18-80z" fill="#000" opacity=".2" /></>}
      {kind === 'Blouse' && <><path d="M120 184v110" stroke="#000" strokeOpacity=".15" strokeWidth="3" />{[206, 228].map((y) => <circle key={y} cx="120" cy={y} r="4" fill="#fff" />)}<path d="M100 160c2 14 10 22 20 24-4 14-34 12-38-10 2-6 8-11 18-14zM140 160c-2 14-10 22-20 24 4 14 34 12 38-10-2-6-8-11-18-14z" fill="#fff" /></>}
      {kind === 'Krama' && <><path d="M96 184l-10 74h32l6-68z" fill={colour} /><path d="M96 184l-10 74h32l6-68z" fill={`url(#${checks})`} /><path d="M92 156c8 24 48 24 56 0 10 4 14 12 12 22-14 24-66 24-80 0-2-10 2-18 12-22z" fill={colour} /><path d="M92 156c8 24 48 24 56 0 10 4 14 12 12 22-14 24-66 24-80 0-2-10 2-18 12-22z" fill={`url(#${checks})`} /></>}
    </>
  );
  return (
    <>
      <path d={TORSO} fill={cloth} />
      {arm('M80 200C58 232 56 262 78 290', short ? 22 : 30, short ? skin : cloth)}
      {arm('M160 200C182 232 184 262 162 290', short ? 22 : 30, short ? skin : cloth)}
      {short && <>{arm('M81 198L68 224', 32, cloth)}{arm('M159 198L172 224', 32, cloth)}</>}
      <path d="M105 128h30v32q-15 22-30 0z" fill={skin} /><path d="M105 136q15 18 30 0v8q-15 16-30 0z" fill="#000" opacity=".14" />
      {shirt && <>{arm('M71 217L67.500 225', 33, team.edge)}{arm('M169 217L172.500 225', 33, team.edge)}</>}
      {front}
      {owner.country && pin && <Flag code={owner.country} x={pin[0] - 4} y={pin[1] - 3} w={32} />}
      <path d="M128 200c14 40 12 120 8 170h38V214c0-20-8-33-19-41-10 6-20 14-27 27z" fill="#000" opacity=".07" />
      <circle cx="80" cy="296" r="14" fill={skin} /><circle cx="160" cy="296" r="14" fill={skin} />
    </>
  );
}

const Basket = () => (
  <g>
    <g transform="translate(66 252) rotate(-9 25 25) scale(1.3)"><Pineapple /></g><g transform="translate(122 252) rotate(9 25 25) scale(1.3)"><Pineapple /></g><g transform="translate(90 240) scale(1.5)"><Pineapple /></g>
    <path d="M70 290h100l-12 58H82z" fill="#c98544" /><path d="M126 290h44l-12 58h-30z" fill="#000" opacity=".12" />
    <path d="M76 308h88M79 326h82" stroke="#8f5726" strokeWidth="5" /><path d="M94 298v46M120 298v46M146 298v46" stroke="#e2a665" strokeWidth="5" strokeDasharray="8 10" />
    <rect x="64" y="284" width="112" height="13" rx="6.5" fill="#e2a665" />
  </g>
);

const VIEWS = { full: '28 4 184 340', portrait: '52 12 136 136', head: '50 6 140 140', body: '46 142 148 148' };

const HEADS = ['M82 84a38 38 0 0 1 76 0v24c0 21-13 34-38 34s-38-13-38-34z', 'M82 84a38 38 0 0 1 76 0v12c0 26-22 46-38 46S82 122 82 96z'];
/** Faces with closed or half-closed eyes have no upper lashes. */
const LASHES: Record<number, string> = { 2: 'M100 95l-6-4M101 92l-4-5', 7: 'M98 93l-7-4M100 90l-4-6M142 93l7-4M140 90l4-6' };
const BOTH = 'M100 95l-6-4M101 92l-4-5M140 95l6-4M139 92l4-5';

/** The owner of the company, drawn from a look. */
export function OwnerArt({ owner, view = 'portrait' }: { owner: Owner; view?: keyof typeof VIEWS }) {
  const id = useId().replace(/\W/g, '');
  const checks = `checks${id}`;
  const woman = LOOKS.gender[owner.gender] === 'Woman';
  const head = HEADS[owner.gender];
  const skin = LOOKS.skin[owner.skin];
  const hair = LOOKS.hairColour[owner.hairColour];
  const { back, front } = HAIR[owner.hair];
  const covered = LOOKS.hair[owner.hair] === 'Headscarf';
  const extra = EXTRAS[owner.extra];
  const hidden = covered && LOOKS.extra[owner.extra] === 'Earrings';
  return (
    <svg className="owner-art" viewBox={VIEWS[view]} aria-hidden="true">
      <defs><pattern id={checks} width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 0h6v6H0zM6 6h6v6H6z" fill="#fff" opacity=".82" /></pattern><clipPath id={`face${id}`}><path d={head} /></clipPath></defs>
      <g fill={hair}>{back}{back && <g className="deep">{back}</g>}</g>
      <g transform={`translate(120 0) scale(${woman ? 0.9 : 1.07} 1) translate(-120 0)`}><Body owner={owner} skin={skin} colour={LOOKS.clothesColour[owner.clothesColour]} checks={checks} /></g>
      <g fill={skin}><circle cx="82" cy="100" r="9" /><circle cx="158" cy="100" r="9" /><path d={head} /></g>
      <path d="M134 46h30v100h-40c16-34 20-66 10-100z" clipPath={`url(#face${id})`} fill="#000" opacity=".07" />
      <g fill="#e5533d" opacity=".2"><circle cx="94" cy="112" r="7" /><circle cx="146" cy="112" r="7" /></g>
      <path d="M120 101q5 7-2 8" {...line} strokeWidth={3} opacity=".4" />
      {FACES[owner.face]}
      {woman && ![3, 6].includes(owner.face) && <path d={LASHES[owner.face] ?? BOTH} {...line} strokeWidth={2.8} />}
      <path d={BROWS[owner.face]} {...line} strokeWidth={woman ? 3.2 : 5.5} />
      {LOOKS.extra[owner.extra] === 'Beard' && <g color={hair}>{extra}</g>}
      <g fill={hair}>{front}</g>
      {LOOKS.extra[owner.extra] !== 'Beard' && !hidden && <g color={LOOKS.extra[owner.extra] === 'Moustache' ? hair : LOOKS.extraColour[owner.extraColour]}>{extra}</g>}
      {view === 'full' && <Basket />}
      {view === 'portrait' && owner.country && <Flag code={owner.country} x={138} y={113} w={46} />}
    </svg>
  );
}

const TABS: { name: string; pick: Trait; colour: Trait; view: keyof typeof VIEWS }[] = [
  { name: 'Face', pick: 'face', colour: 'skin', view: 'head' },
  { name: 'Hair', pick: 'hair', colour: 'hairColour', view: 'head' },
  { name: 'Clothes', pick: 'clothes', colour: 'clothesColour', view: 'body' },
  { name: 'Extras', pick: 'extra', colour: 'extraColour', view: 'head' },
];
const COUNTRY = TABS.length;
const COLOUR_NAMES: Partial<Record<Trait, string[]>> = {
  skin: ['Skin 1', 'Skin 2', 'Skin 3', 'Skin 4', 'Skin 5', 'Skin 6'],
  hairColour: ['Black hair', 'Brown hair', 'Red hair', 'Blond hair', 'Grey hair', 'Teal hair'],
  clothesColour: ['Green', 'Red', 'Blue', 'Purple', 'Pink', 'Black'],
  extraColour: ['Black', 'Gold', 'Red', 'Blue', 'Green', 'White'],
};

/** Every country, with a search. */
function Countries({ chosen, choose }: { chosen: string; choose: (code: string) => void }) {
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);
  // Begins at the chosen country, without moving the page.
  useEffect(() => {
    const box = list.current;
    const now = box?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (box && now) box.scrollTop = now.offsetTop - box.clientHeight / 2 + now.offsetHeight / 2;
  }, []);
  const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const looks = plain(text.trim());
  const found = COUNTRIES.filter((c) => plain(c.name).includes(looks) || c.code.toLowerCase() === looks)
    .sort((a, b) => Number(plain(b.name).startsWith(looks)) - Number(plain(a.name).startsWith(looks)));
  return (
    <div className="look-countries">
      <input id="find-country" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Find your country" aria-label="Find your country" />
      <div className="look-flags" role="group" aria-label="Country" ref={list}>
        {!looks && <button type="button" aria-pressed={!chosen} onClick={() => choose('')}><span className="no-flag" /><span>No flag</span></button>}
        {found.map((c) => <button type="button" key={c.code} aria-pressed={c.code === chosen} onClick={() => choose(c.code)}><img src={flagOf(c.code)} alt="" width="36" height="24" loading="lazy" /><span>{c.name}</span></button>)}
        {!found.length && <p>No country with that name. Try another spelling.</p>}
      </div>
    </div>
  );
}

/** Swaps the face, hair and clothes. Every choice is kept at once. */
export function OwnerEditor({ children }: { children?: ReactNode }) {
  const owner = useStore((s) => s.progress.owner);
  const { keep } = useStore.getState();
  const [tab, setTab] = useState(0);
  const { name, pick, view } = TABS[tab] ?? TABS[0];
  // A moustache or beard takes the colour of the hair.
  const colour = pick === 'extra' && ['Moustache', 'Beard'].includes(LOOKS.extra[owner.extra]) ? 'hairColour' : (TABS[tab] ?? TABS[0]).colour;
  // The team shirt has the colours of the country.
  const dyed = !(pick === 'clothes' && LOOKS.clothes[owner.clothes] === 'Team shirt');
  const wear = (change: Partial<Owner>) => keep({ owner: { ...owner, ...change } });
  return (
    <div className="look">
      <div className="look-stage">
        <OwnerArt owner={owner} view="full" />
        {owner.country && <p key={owner.country} className="look-hello"><img src={flagOf(owner.country)} alt="" width="100" height="64" /><b dir="auto">{helloIn(owner.country)}</b><small>{countryName(owner.country)}</small></p>}
        <div className="look-gender" role="group" aria-label="Gender">
          {LOOKS.gender.map((label, i) => <button type="button" key={label} aria-pressed={owner.gender === i} onClick={() => wear({ gender: i })}>{label}</button>)}
        </div>
      </div>
      {children && <div className="look-head">{children}</div>}
      <div className="look-panel">
        <div className="look-tabs" role="group" aria-label="What to change">
          {TABS.map((t, i) => <button type="button" key={t.name} aria-pressed={i === tab} onClick={() => setTab(i)}>{t.name}</button>)}
          <button type="button" aria-pressed={tab === COUNTRY} onClick={() => setTab(COUNTRY)}>Country</button>
        </div>
        {tab === COUNTRY ? <Countries chosen={owner.country} choose={(country) => wear({ country })} /> : <><div className="look-options" role="group" aria-label={name}>
          {LOOKS[pick].map((label, i) => (
            <button type="button" key={label} aria-pressed={owner[pick] === i} aria-label={label} title={label} onClick={() => wear({ [pick]: i })}><OwnerArt owner={{ ...owner, [pick]: i }} view={view} /></button>
          ))}
        </div>
        <div className="look-row">
          <div className="look-colours" role="group" aria-label="Colour">
            {dyed && LOOKS[colour].map((hex, i) => <button type="button" key={hex} aria-pressed={owner[colour] === i} aria-label={COLOUR_NAMES[colour]![i]} title={COLOUR_NAMES[colour]![i]} style={{ background: hex }} onClick={() => wear({ [colour]: i })} />)}
          </div>
          <button type="button" className="look-surprise" onClick={() => keep({ owner: surprise(owner) })}>Surprise me</button>
        </div></>}
      </div>
    </div>
  );
}
