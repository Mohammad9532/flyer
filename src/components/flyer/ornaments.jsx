// Inline SVG artwork for the single-flyer templates. Everything here is
// decorative: plain shapes coloured by CSS (fill: currentColor), so the artwork
// looks the same on every platform and exports cleanly.

function Svg({ viewBox, className, children, ...rest }) {
  return (
    <svg className={className} viewBox={viewBox} aria-hidden="true" focusable="false" {...rest}>
      {children}
    </svg>
  );
}

export function Crescent({ className }) {
  return (
    <Svg viewBox="0 0 24 24" className={className}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </Svg>
  );
}

export function Star({ className }) {
  return (
    <Svg viewBox="0 0 24 24" className={className}>
      <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3l-6.1 3.3 1.4-6.8L2.2 9.1l6.9-.8z" />
    </Svg>
  );
}

export function Leaf({ className }) {
  return (
    <Svg viewBox="0 0 24 24" className={className}>
      <path d="M3.5 20.5C3.5 10 9.5 4 20.5 3.5 20 14.500 14 20.500 3.500 20.500zm3.200-3.200l8.500-8.500-.9-.9-8.500 8.500z" fillRule="evenodd" />
    </Svg>
  );
}

export function Bolt({ className }) {
  return (
    <Svg viewBox="0 0 24 24" className={className}>
      <path d="M13.5 1.5L4 14h6.200l-1.200 8.500L19 9.500h-6.500z" />
    </Svg>
  );
}

export function Heart({ className }) {
  return (
    <Svg viewBox="0 0 24 24" className={className}>
      <path d="M12 21s-8.500-5.300-8.500-11.300A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 8.500 2.700C20.500 15.700 12 21 12 21z" />
    </Svg>
  );
}

export function Lantern({ className }) {
  return (
    <Svg viewBox="0 0 40 84" className={className}>
      <path d="M19 0h2v12h-2z" />
      <path d="M14 12h12l3 7H11z" />
      <path d="M10 19h20l4 13v18l-4 13H10L6 50V32z" />
      <path className="fc-art-glow" d="M15.500 26h9l2.500 8v14l-2.500 8h-9L13 48V34z" />
      <path d="M14 63h12v5H14z" />
      <path d="M19 68h2v10h-2z" />
      <circle cx="20" cy="80" r="3" />
    </Svg>
  );
}

export function Skyline({ className }) {
  return (
    <Svg viewBox="0 0 400 90" className={className} preserveAspectRatio="none">
      <path d="M0 90V70h28V46h5V24l5-12 5 12v22h5v24h34V60c0-18 15-31 33-34 18 3 33 16 33 34v10h28V38h5V16l5-14 5 14v22h5v32h44V58c0-13 11-22 24-24 13 2 24 11 24 24v12h30V46h5V26l5-12 5 12v20h5v24h27v20z" />
    </Svg>
  );
}

export function Palm({ className }) {
  return (
    <Svg viewBox="0 0 64 92" className={className}>
      <path d="M29 92c2-20 1-38 3-54h4c-2 16 0 34 1 54z" />
      <path d="M33 38C24 27 11 27 2 34c11-2 21 0 31 4z" />
      <path d="M33 38c9-12 21-14 29-8-11-1-19 2-29 8z" />
      <path d="M33 38C29 24 19 15 8 15c11 5 19 12 25 23z" />
      <path d="M33 38c2-14 12-23 23-23-10 5-17 12-23 23z" />
      <path d="M33 38c-3-11-1-23 4-32 1 11-1 21-4 32z" />
    </Svg>
  );
}

export function Flower({ className }) {
  return (
    <Svg viewBox="0 0 40 40" className={className}>
      <g className="fc-art-petal">
        <circle cx="20" cy="9" r="7" />
        <circle cx="30.500" cy="16.600" r="7" />
        <circle cx="26.500" cy="28.900" r="7" />
        <circle cx="13.500" cy="28.900" r="7" />
        <circle cx="9.500" cy="16.600" r="7" />
      </g>
      <circle className="fc-art-core" cx="20" cy="20" r="5" />
    </Svg>
  );
}

const BUNTING_COLOURS = ['#fde68a', '#f97316', '#ffffff', '#fbbf24', '#fb7185'];

export function Bunting({ className }) {
  const flags = Array.from({ length: 10 }, (_, index) => {
    const x = index * 40;
    // The string sags towards the middle of the flyer.
    const sag = (offset) => 6 + 14 * Math.sin(((x + offset) / 400) * Math.PI);
    return (
      <path
        key={x}
        d={`M${x + 4} ${sag(4)}L${x + 36} ${sag(36)}L${x + 20} ${sag(20) + 30}z`}
        fill={BUNTING_COLOURS[index % BUNTING_COLOURS.length]}
      />
    );
  });
  return (
    <Svg viewBox="0 0 400 56" className={className} preserveAspectRatio="none">
      <path d="M0 6Q200 34 400 6" fill="none" stroke="#fde68a" strokeWidth="1.500" />
      {flags}
    </Svg>
  );
}

const STAR_FIELD = [
  [6, 4, 5], [16, 15, 3], [91, 3, 4], [90, 20, 6], [42, 16, 2.5],
  [5, 44, 3], [94, 52, 3.500], [12, 78, 4], [86, 84, 5], [60, 92, 2.500], [34, 88, 3],
];

/** Scattered stars; positions are percentages of the flyer, sizes are percentages of its width. */
export function StarField({ className }) {
  return (
    <div className={className}>
      {STAR_FIELD.map(([left, top, size]) => (
        <span key={`${left}-${top}`} className="fc-art-star" style={{ left: `${left}%`, top: `${top}%`, width: `${size}%` }}>
          <Star />
        </span>
      ))}
    </div>
  );
}
