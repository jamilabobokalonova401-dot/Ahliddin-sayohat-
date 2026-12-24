export const SHELL_OUTER =
  'M27 54C9 47-1 34 5 24Q3 15 14 14Q15 4 27 7Q36-2 45 7Q57 4 58 14Q69 15 67 24C73 34 63 47 45 54Q49 62 36 56Q23 62 27 54Z';
export const SHELL_INNER =
  'M5 24Q8 38 30 52Q15 32 14 14Q16 30 32 51Q24 24 27 7Q26 27 34 51L36 6L38 51Q46 27 45 7Q48 24 40 51Q56 30 58 14Q57 32 42 52Q64 38 67 24M27 54Q36 51 45 54';

export function buildShellFileSvg(stroke = '#133961') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 62" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <path d="${SHELL_OUTER}"/>
  <path d="${SHELL_INNER}"/>
</svg>
`;
}

export function renderShellInline(className = 'shell-icon', width = 32, height = 28) {
  return `<svg class="${className}" viewBox="0 0 72 62" width="${width}" height="${height}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${SHELL_OUTER}"/><path d="${SHELL_INNER}"/></svg>`;
}

export function renderWaveField(className = 'water') {
  const paths = [];
  for (let i = 0; i < 29; i += 1) {
    const y = 70 + 10 * i;
    const cy = (32 + 38 * Math.sin(0.12 * i)).toFixed(2);
    const sw = i % 3 === 0 ? '1.8' : '0.9';
    const d = `M-90 ${y}q85 ${cy} 173 0${'t173 0'.repeat(10)}`;
    paths.push(`<path d="${d}" stroke-width="${sw}"/>`);
  }
  return `<svg class="${className}" viewBox="0 0 1400 370" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true" focusable="false">${paths.join('')}</svg>`;
}

export function renderCancellationStamp() {
  const waveYs = [35, 47, 59, 71, 83, 95];
  const waves = waveYs
    .map(
      (y) =>
        `<path d="M126 ${y}q10 -5 20 0t20 0t20 0t20 0" stroke="var(--vermilion, #a33221)" stroke-width="1.15" fill="none" stroke-linecap="round"/>`
    )
    .join('');
  return `<div class="cancellation" aria-hidden="true">
    <svg class="cancel-ring" viewBox="0 0 210 130" fill="none" aria-hidden="true" focusable="false">
      <circle cx="68" cy="65" r="61" stroke="var(--vermilion, #a33221)" stroke-width="1.6"/>
      <circle cx="68" cy="65" r="52" stroke="var(--vermilion, #a33221)" stroke-width="1.15"/>
      ${waves}
    </svg>
    ${renderShellInline('cancel-shell', 72, 62)}
  </div>`;
}

export function renderCompassRose(className = 'compass') {
  return `<div class="${className}" aria-hidden="true">
    <span class="compass-n">Sh</span>
    <svg viewBox="0 0 44 44" width="40" height="40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <circle cx="22" cy="22" r="15" stroke-width="0.9" opacity="0.55"/>
      <path d="M22 3L25.2 18.8L41 22L25.2 25.2L22 41L18.8 25.2L3 22L18.8 18.8Z" stroke-width="1.1"/>
      <path d="M22 3L25.2 18.8L22 22Z" fill="currentColor" stroke="none"/>
      <path d="M13 13L19.5 19.5M31 13L24.5 19.5M31 31L24.5 24.5M13 31L19.5 24.5" stroke-width="0.85" opacity="0.65"/>
    </svg>
  </div>`;
}

export function renderPostBoat(variant = 'outbound') {
  if (variant === 'return') {
    return `<svg class="post-boat" viewBox="0 0 240 100" width="216" height="90" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d="M24 68C58 75 162 76 212 63L222 50C178 55 98 56 34 52L24 68Z"/>
      <path d="M36 52L46 43H190L215 51"/>
      <path d="M74 43V26H118V43"/>
      <path d="M81 26V18H110V26"/>
      <path d="M84 31H94V38H84ZM100 31H110V38H100Z" stroke-width="1.15"/>
      <path d="M126 43V15H136V43"/>
      <path d="M125 22H137M125 27H137" stroke-width="1.15"/>
      <path d="M144 43V32H172V43"/>
      <circle cx="152" cy="37.5" r="2.2"/>
      <circle cx="163" cy="37.5" r="2.2"/>
      <path d="M66 43V11"/>
      <path d="M66 13L46 19L66 24" stroke="var(--vermilion, #a33221)" stroke-width="1.35"/>
      <path d="M66 17L196 48" stroke-width="0.95" opacity="0.7"/>
      <path d="M10 78Q36 73 62 78T114 78T166 78T226 78" stroke-width="1.1" opacity="0.6"/>
      <path d="M34 86Q62 82 90 86T146 86T204 86" stroke-width="0.9" opacity="0.4"/>
    </svg>`;
  }
  return `<svg class="post-boat" viewBox="0 0 240 100" width="216" height="90" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path d="M216 68C182 75 78 76 28 63L18 50C62 55 142 56 206 52L216 68Z"/>
    <path d="M204 52L194 43H50L25 51"/>
    <path d="M112 43V24H154V43"/>
    <path d="M118 24V17H148V24"/>
    <path d="M121 30H131V37H121ZM137 30H147V37H137Z" stroke-width="1.15"/>
    <path d="M96 43V14H106V43"/>
    <path d="M95 21H107M95 26H107" stroke-width="1.15"/>
    <path d="M60 43V33H88V43"/>
    <circle cx="69" cy="38" r="2.2"/>
    <circle cx="79" cy="38" r="2.2"/>
    <path d="M168 43V10"/>
    <path d="M168 12L188 18L168 23" stroke="var(--vermilion, #a33221)" stroke-width="1.35"/>
    <path d="M168 16L42 47" stroke-width="0.95" opacity="0.7"/>
    <path d="M14 78Q40 73 66 78T118 78T170 78T230 78" stroke-width="1.1" opacity="0.6"/>
    <path d="M36 86Q64 82 92 86T148 86T206 86" stroke-width="0.9" opacity="0.4"/>
  </svg>`;
}

export function renderLetterTin() {
  return `<svg class="tin" viewBox="0 0 124 106" width="124" height="106" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <rect x="14" y="22" width="96" height="66" rx="2"/>
    <path d="M14 24L62 59L110 24"/>
    <path d="M14 86L46 58M110 86L78 58" stroke-width="1.25" opacity="0.75"/>
    <rect x="82" y="30" width="20" height="24" stroke-dasharray="2.4 2.4" stroke-width="1.2"/>
    <path d="M88 45C84 42 84 37 88 35Q92 33 96 35C100 37 100 42 96 45Z" stroke-width="1.15"/>
    <path d="M22 76H52M22 81H44" stroke-width="1.15" opacity="0.7"/>
    <circle cx="62" cy="58" r="10" fill="var(--sea, #e1eae8)" stroke-width="1.35"/>
    <circle cx="62" cy="58" r="6.5" stroke-width="1"/>
  </svg>`;
}

export function renderEnvelopeSvg() {
  return `<svg class="env-svg" viewBox="0 0 116 74" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <rect class="env-body" x="3" y="4" width="110" height="66" rx="1.5"/>
    <path class="env-flap" d="M3 5L58 43L113 5"/>
    <path class="env-fold" d="M3 69L44 37M113 69L72 37" stroke-width="1.1" opacity="0.55"/>
    <rect class="env-stamp" x="90" y="11" width="16" height="19" stroke-dasharray="2 2" stroke-width="1.1"/>
  </svg>`;
}

export function renderTicketIcon(pathD, className = 'ticket-icon') {
  return `<svg class="${className}" viewBox="0 0 64 52" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${pathD}"/></svg>`;
}
