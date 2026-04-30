/* primitives.jsx — shared atoms for Mind Merge "the space between" */

const Phone = ({ children, theme = 'dark', overflow }) => (
  <div className={`phone ${theme === 'light' ? 'phone-light' : ''}`}>
    <div className="phone-notch" />
    <div className="statusbar">
      <span>9:41</span>
      <span className="right">
        <svg width="16" height="10" viewBox="0 0 16 10" fill="none"><path d="M1 8h2M5 6h2M9 4h2M13 2h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
        <svg width="14" height="10" viewBox="0 0 14 10" fill="none"><path d="M1 5l2 2 4-4 4 4 2-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <span style={{fontSize:11,fontWeight:700}}>100</span>
      </span>
    </div>
    <div className="screen" style={overflow ? {overflow} : {}}>
      {children}
    </div>
  </div>
);

// Cartoon brain halves — bumpy, lobed, brainy.
// Backwards-compat: accepts a `state` prop ('apart'|'close'|'merged') for static use,
// OR a `progress` prop (0..1) for one continuous smooth motion driven by a parent timer.
// When neither is passed, defaults to 'apart'.
const Halves = ({ size = 120, state, progress, label }) => {
  const brainW = size * 0.92;
  const brainH = size * 0.95;

  // Resolve translation distance (px). Single source of truth: a 0..1 t value.
  // t=0 → fully apart, t=1 → fully merged. Smooth, continuous.
  let t;
  if (typeof progress === 'number') {
    t = Math.max(0, Math.min(1, progress));
  } else {
    t = state === 'merged' ? 1 : state === 'close' ? 0.7 : 0;
  }
  const maxTx = brainW * 0.32;
  const tx = maxTx * (1 - t); // px each half is offset outward

  const containerW = brainW + maxTx * 2;

  const leftPath = "M50 4 C46 -2 38 0 34 6 C28 -2 18 2 16 12 C6 12 0 22 6 32 C-4 36 -4 50 6 54 C-2 62 4 76 14 76 C8 86 18 98 30 94 C32 104 44 106 50 100 Z";
  const rightPath = "M50 4 C54 -2 62 0 66 6 C72 -2 82 2 84 12 C94 12 100 22 94 32 C104 36 104 50 94 54 C102 62 96 76 86 76 C92 86 82 98 70 94 C68 104 56 106 50 100 Z";

  const leftFolds = (
    <g stroke="var(--navy-900)" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.6">
      <path d="M18 18 C24 14 32 18 30 26"/>
      <path d="M10 32 C18 28 26 34 22 42"/>
      <path d="M14 50 C22 46 30 52 26 60"/>
      <path d="M22 70 C30 66 38 72 34 80"/>
      <path d="M36 26 C42 22 46 28 42 34"/>
      <path d="M38 46 C44 42 48 48 44 54"/>
    </g>
  );
  const rightFolds = (
    <g stroke="var(--navy-900)" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.6">
      <path d="M82 18 C76 14 68 18 70 26"/>
      <path d="M90 32 C82 28 74 34 78 42"/>
      <path d="M86 50 C78 46 70 52 74 60"/>
      <path d="M78 70 C70 66 62 72 66 80"/>
      <path d="M64 26 C58 22 54 28 58 34"/>
      <path d="M62 46 C56 42 52 48 56 54"/>
    </g>
  );
  // central groove fades in as the halves meet
  const grooveOpacity = Math.max(0, (t - 0.85) / 0.15) * 0.5;

  return (
    <div style={{
      position:'relative',
      width: containerW,
      height: brainH,
      display:'inline-block',
    }}>
      {/* LEFT half */}
      <div style={{
        position:'absolute',
        left:'50%', top:0,
        width: brainW, height: brainH,
        marginLeft: -brainW/2,
        transform: `translate3d(${-tx}px, 0, 0)`,
        willChange:'transform',
      }}>
        <svg width={brainW} height={brainH} viewBox="0 0 100 108" style={{display:'block', overflow:'visible'}}>
          <path d={leftPath} fill="var(--pink-400)" stroke="var(--navy-900)" strokeWidth="3" strokeLinejoin="round"/>
          {leftFolds}
        </svg>
      </div>
      {/* RIGHT half */}
      <div style={{
        position:'absolute',
        left:'50%', top:0,
        width: brainW, height: brainH,
        marginLeft: -brainW/2,
        transform: `translate3d(${tx}px, 0, 0)`,
        willChange:'transform',
      }}>
        <svg width={brainW} height={brainH} viewBox="0 0 100 108" style={{display:'block', overflow:'visible'}}>
          <path d={rightPath} fill="var(--lilac-400)" stroke="var(--navy-900)" strokeWidth="3" strokeLinejoin="round"/>
          {rightFolds}
          {grooveOpacity > 0 && (
            <path d="M50 6 C49 22 51 40 50 58 C49 76 51 90 50 100"
              stroke="var(--navy-900)" strokeWidth="2" strokeLinecap="round" fill="none" opacity={grooveOpacity}/>
          )}
        </svg>
      </div>
      {label && (
        <div style={{
          position:'absolute', inset: 0,
          display:'flex', alignItems:'center', justifyContent:'center',
          fontFamily:'var(--hand)', fontWeight:400,
          fontSize: size * 0.22,
          color: 'var(--navy-900)',
        }}>{label}</div>
      )}
    </div>
  );
};

// A drifting orb of color
const Orb = ({ size, color = 'pink', style }) => (
  <span className={`aura ${color}`} style={{
    width: size, height: size,
    ...style,
  }}/>
);

const Avatar = ({ name, tone = 'dark', size = 40 }) => {
  const initials = name.split(' ').map(s => s[0]).join('').slice(0,2).toUpperCase();
  return (
    <span className={`av ${tone}`} style={{width:size, height:size, fontSize: size * 0.36}}>
      {initials}
    </span>
  );
};

// Render a giant numeric — chunky cartoon
const BigNumber = ({ children, size = 120 }) => (
  <span className="display" style={{
    fontSize: size,
    lineHeight: 0.85,
    color: 'var(--paper)',
  }}>{children}</span>
);

// "Word" — Caveat Brush, hand-painted feel for the words people write
const Word = ({ children, size = 28, color = 'var(--paper)', italic = true, weight = 400, tilt = 0 }) => (
  <span style={{
    fontFamily: italic ? 'var(--hand)' : 'var(--serif)',
    fontWeight: italic ? 400 : weight,
    fontSize: size,
    letterSpacing: italic ? '0.01em' : '-0.01em',
    color,
    lineHeight: 1,
    display: 'inline-block',
    transform: tilt ? `rotate(${tilt}deg)` : undefined,
  }}>{children}</span>
);

Object.assign(window, { Phone, Halves, Orb, Avatar, BigNumber, Word });
