/** The AEGIS X mark: a shield split by the X of two crossing routes. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path
        d="M16 2.5 4.5 6.8v8.6c0 7.2 4.9 12.3 11.5 14.1 6.6-1.8 11.5-6.9 11.5-14.1V6.8L16 2.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M10.5 10.5 21.5 22M21.5 10.5 10.5 22" stroke="#F2A007" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ label }: { label: string }) {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-word" dir="ltr">
        AEGIS<span className="logo-x"> X</span>
      </span>
      <span className="visually-hidden">{label}</span>
    </span>
  );
}
