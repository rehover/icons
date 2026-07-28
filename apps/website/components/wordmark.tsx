/**
 * The mark.
 *
 * A cursor arrow resting on a surface — the moment an icon comes alive. Drawn
 * on the same 24-unit canvas as the icon set so it sits correctly beside them.
 */
export function Wordmark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="text-accent"
    >
      <path d="M5 3.5 18.5 11 12.5 13 10 19.5z" />
    </svg>
  );
}
