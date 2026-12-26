const PATHS = {
  play: 'M7 4.5v15l12-7.5z', pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', restart: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5',
  undo: 'M9 7H4V2M4.5 7A9 9 0 1 1 3 13', redo: 'M15 7h5V2M19.500 7A9 9 0 1 0 21 13', trash: 'M4 6h16M9 6V4h6v2M6.500 6l1 14h9l1-14M10 10v6M14 10v6',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4', close: 'M5 5l14 14M19 5 5 19', check: 'M4.500 12.500 10 18 20 6.500', cross: 'M6 6l12 12M18 6 6 18',
  warn: 'M12 3 22 20H2zM12 10v4.500M12 17.300v.2', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5M12 7.800v.2', arrow: 'M5 12h14M13 6l6 6-6 6',
  menu: 'M4 7h16M4 12h16M4 17h16', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5',
  fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', plus: 'M12 5v14M5 12h14', power: 'M12 3v9M6.500 7a8 8 0 1 0 11 0', turtle: 'M12 7v5l3.500 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18',
  bolt: 'M13 2 5 14h6l-1 8 9-13h-6z', panel: 'M4 5h16v14H4zM14 5v14', minus: 'M5 12h14', table: 'M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14', chart: 'M4 19h16M6 15l4-5 4 3 5-7', target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const solid = name === 'play' || name === 'pause';
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={solid ? 'currentColor' : 'none'} stroke={solid ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
