interface AppLogoProps {
  size?: 'sm' | 'lg';
}

export function AppLogo({ size = 'sm' }: AppLogoProps) {
  const box = size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-8 w-8 rounded-lg';
  const icon = size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';

  return (
    <div
      className={`flex ${box} shrink-0 items-center justify-center bg-stone-900 text-stone-50 shadow-sm`}
    >
      <svg viewBox="0 0 64 64" fill="none" className={icon}>
        <path
          d="M19 13C17.34 13 16 14.34 16 16V48C16 49.66 17.34 51 19 51H41C42.66 51 44 49.66 44 48V24L33 13H19Z"
          fill="#FAF9F6"
        />
        <path d="M33 13V22C33 23.1 33.9 24 35 24H44L33 13Z" fill="#D6D3D1" />
        <path
          d="M23 32H37M23 39H32"
          stroke="#1C1917"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="46" cy="44" r="8" fill="#C2410C" />
        <path
          d="M43 44L45 46L49 42"
          stroke="#FAF9F6"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}