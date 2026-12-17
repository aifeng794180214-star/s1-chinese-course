interface Props {
  chapter: number;
  lit?: boolean;
}

export function Mascot({ chapter, lit = false }: Props) {
  const accent = lit ? '#F4B000' : '#1F6B4A';
  return (
    <svg className="mascot" viewBox="0 0 72 72" aria-hidden="true">
      <circle cx="36" cy="38" r="22" fill={lit ? '#1F6B4A' : '#fff'} stroke="#1F6B4A" strokeWidth="2.5" />
      <circle cx="28" cy="34" r="2.2" fill={lit ? '#fff' : '#1C1917'} />
      <circle cx="44" cy="34" r="2.2" fill={lit ? '#fff' : '#1C1917'} />
      <path d="M28 44c3 4 13 4 16 0" fill="none" stroke={lit ? '#fff' : '#1F6B4A'} strokeWidth="2" strokeLinecap="round" />
      {chapter === 1 && <rect x="30" y="12" width="12" height="10" rx="2" fill={accent} />}
      {chapter === 2 && <path d="M36 10l4 8h-8z" fill={accent} />}
      {chapter === 3 && <path d="M24 16h24v6H24z" fill={accent} />}
      {chapter === 4 && <circle cx="36" cy="14" r="5" fill={accent} />}
      {chapter === 5 && <path d="M36 8l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill={accent} />}
      {chapter === 6 && <circle cx="50" cy="16" r="6" fill="none" stroke={accent} strokeWidth="2.5" />}
      {chapter === 7 && <path d="M32 8h8v12h-8z" fill={accent} />}
      {chapter === 8 && <path d="M22 16h28l-4 8H26z" fill={accent} />}
      {chapter === 9 && <path d="M30 18l12-6-2 10" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />}
      {chapter === 10 && <path d="M26 14h20v4H26zM30 18h12v4H30z" fill={accent} />}
    </svg>
  );
}
