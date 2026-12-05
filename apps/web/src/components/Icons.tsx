export function GamepadIcon({ className = "" }: { className?: string }) {
  return <svg className={className} width="48" height="38" viewBox="0 0 48 38" fill="none" aria-hidden="true"><path d="M12 7c-5 0-8 8-9 18-1 10 5 10 12 1h18c7 9 13 9 12-1C44 15 41 7 36 7H12Z" stroke="currentColor" strokeWidth="2.4"/><path d="M10 17h10m-5-5v10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/><circle cx="33" cy="14" r="1.8" fill="currentColor"/><circle cx="38" cy="19" r="1.8" fill="currentColor"/><path d="m18 7 3-4h6l3 4" stroke="currentColor" strokeWidth="2.4"/></svg>;
}

export function SearchIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5" stroke="currentColor" strokeWidth="1.8"/><path d="m16 16 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;
}

export function PenIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m15 4 5 5M4 20l2-7L17 2l5 5-11 11-7 2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg>;
}

export function ArrowIcon({ direction = "right" }: { direction?: "right" | "left" | "up" | "up-right" }) {
  const paths = {
    right: "M4 12h16m-7-7 7 7-7 7",
    left: "M20 12H4m7-7-7 7 7 7",
    up: "M12 20V4m-7 7 7-7 7 7",
    "up-right": "M5 19 19 5M6 5h13v13",
  };
  return <svg className="arrow-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={paths[direction]} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
