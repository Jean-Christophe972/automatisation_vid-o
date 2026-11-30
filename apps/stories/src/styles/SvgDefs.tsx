// Filtres SVG partagés (papier découpé, tableau blanc). À placer une fois dans chaque <svg>.
export const SvgDefs: React.FC<{ seed?: number }> = ({ seed = 1 }) => (
  <defs>
    {/* Grain du papier : bruit fin multiplié sur les formes, sans déborder. */}
    <filter id="paperTex" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={3} seed={7} result="noise" />
      <feColorMatrix in="noise" type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 0.55" result="grain" />
      <feComposite in="grain" in2="SourceGraphic" operator="in" result="grainIn" />
      <feBlend in="SourceGraphic" in2="grainIn" mode="multiply" />
    </filter>
    <filter id="paperShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx={7} dy={9} stdDeviation={4} floodColor="#3A2A1A" floodOpacity={0.35} />
    </filter>
    {/* Fond de tableau blanc : très léger voile et traces d'effaceur. */}
    <filter id="boardTex">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.02" numOctaves={2} seed={seed} />
      <feColorMatrix type="matrix" values="0 0 0 0 0.6  0 0 0 0 0.62  0 0 0 0 0.66  0 0 0 0.08 0" />
    </filter>
  </defs>
);
