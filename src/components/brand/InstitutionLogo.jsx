/**
 * Shared institutional crest: shield, monogram and a colonnade base.
 *
 * The same emblem is used on the sign-in panel, sidebar, top bar, public
 * header, print header and the browser tab icon (public/favicon.svg).
 * Stroke and fill follow `currentColor`, so it reads cleanly in both themes.
 */
export default function InstitutionLogo({ className }) {
  return (
    <svg
      viewBox="0 0 48 56"
      className={className}
      role="img"
      aria-label="Northfield University crest"
      fill="none"
      stroke="currentColor"
    >
      <path
        d="M24 2.5 43 8v17.5c0 12.4-7.9 21.6-19 27.5C12.9 47.1 5 37.9 5 25.5V8L24 2.5Z"
        strokeWidth="1.6"
      />
      <path
        d="M24 7.5 38.5 11.6v13.6c0 10-6.1 17.6-14.5 22.4-8.4-4.8-14.5-12.4-14.5-22.4V11.6L24 7.5Z"
        strokeWidth="0.9"
        opacity="0.5"
      />
      <text
        x="24"
        y="27"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="600"
        letterSpacing="1.2"
        fill="currentColor"
        stroke="none"
      >
        NU
      </text>
      <path d="M14.5 31h19" strokeWidth="1" opacity="0.7" />
      <path
        d="M17 34.5v5M21 34.5v5M25 34.5v5M29 34.5v5M33 34.5v5"
        strokeWidth="1"
        opacity="0.6"
      />
    </svg>
  );
}