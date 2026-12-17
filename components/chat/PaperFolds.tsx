/** Layered paper shapes behind the chat box. Pure SVG, decorative. */
export function PaperFolds() {
  return (
    <svg aria-hidden viewBox="0 0 1200 520" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-auto w-[170%] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-80 sm:w-[1100px]" fill="none">
      <defs>
        <linearGradient id="pf1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3c9b1" /><stop offset="1" stopColor="#e9a98a" /></linearGradient>
        <linearGradient id="pf2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#dbe5d2" /><stop offset="1" stopColor="#c4d4b8" /></linearGradient>
        <linearGradient id="pf3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9dcc3" /><stop offset="1" stopColor="#dccbab" /></linearGradient>
        <filter id="pfs" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#3c2414" floodOpacity="0.16" /></filter>
      </defs>
      <g className="float-slow" filter="url(#pfs)"><path d="M10 120 L330 40 L400 230 L90 330 Z" fill="url(#pf3)" /><path d="M330 40 L400 230 L240 190 Z" fill="#fff" fillOpacity=".28" /></g>
      <g filter="url(#pfs)"><path d="M860 60 L1170 130 L1120 360 L880 300 Z" fill="url(#pf2)" /><path d="M860 60 L880 300 L990 190 Z" fill="#fff" fillOpacity=".24" /></g>
      <g filter="url(#pfs)"><path d="M300 360 L880 340 L960 500 L380 515 Z" fill="url(#pf1)" /><path d="M300 360 L380 515 L560 420 Z" fill="#fff" fillOpacity=".22" /></g>
    </svg>
  );
}
