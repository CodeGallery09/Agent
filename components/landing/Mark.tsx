/** Flightpath's mark for dark grounds: the climbing path of `components/Logo.tsx`, white tile, black path. */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="7" fill="#fff" />
      <path d="M5 16.5c3.5 0 4.5-9 8-9 2.2 0 2.6 3 6 3" stroke="#000" strokeWidth="2" strokeLinecap="round" />
      <circle cx="19" cy="10.5" r="2" fill="#000" />
    </svg>
  );
}
