/** The sign of LetterBox: a red letterbox with a letter that is just going in. */
export const Postbox = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true">
    <path d="M14 3h16v14H14Z" fill="#fff4dc" /><path d="M14 3l8 7 8-7" fill="none" stroke="#d8b98a" strokeWidth="1.600" />
    <path d="M6 20c0-5 3-8 8-8h16c5 0 8 3 8 8v14H6Z" fill="#d23b2f" /><path d="M27 12h3c5 0 8 3 8 8v14H27Z" fill="#ab2519" />
    <rect x="11" y="17" width="22" height="4" rx="2" fill="#4a0f0a" /><path d="M14 11.500h16V19H14Z" fill="#fff4dc" />
    <rect x="13" y="26" width="12" height="3" rx="1.500" fill="#ffd9a0" /><rect x="18" y="34" width="8" height="8" fill="#6b3f22" />
  </svg>
);

/** A small baby in a blanket. In every photo, it sleeps. */
export const Baby = ({ turn = 0 }: { turn?: number }) => (
  <svg viewBox="0 0 160 110" role="img" aria-label="A baby that sleeps">
    <rect width="160" height="110" fill={['#cfe3dc', '#f3d9c0', '#d9d6ef'][turn % 3]} /><ellipse cx="80" cy="98" rx="76" ry="22" fill="#fffaf0" />
    <g transform={`rotate(${[0, -14, 11][turn % 3]} 80 70)`}><path d="M34 88c0-26 20-40 46-40s46 14 46 40c0 8-92 8-92 0Z" fill="#e88a6a" /><path d="M50 60q30-20 60 0" stroke="#ffd9a0" strokeWidth="4" fill="none" strokeDasharray="1 9" strokeLinecap="round" /><circle cx="80" cy="42" r="21" fill="#e0a878" /><path d="M58.500 41a21.500 21.500 0 0 1 43 0q-21.500-10-43 0Z" fill="#fff4dc" /><path d="M69 44q4 4 8 0M84 44q4 4 8 0" stroke="#3a2015" strokeWidth="2" fill="none" strokeLinecap="round" /><ellipse cx="80" cy="53" rx="3" ry="2.200" fill="#a34a38" /></g>
    <text x="112" y="26" fontSize="15" fontWeight="700" fill="#3a2015" opacity=".6">z z z</text>
  </svg>
);
