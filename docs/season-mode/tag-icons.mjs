/* Season Mode style tags (12-10): an icon for each, smooth and bold so it reads at 14px, on a 24x24 grid.
 * Filled shapes carry F (no stroke); lines carry L (no fill, a thick round stroke). Colour is currentColor.
 *   import { TAG_ICONS, tagSVG } from './tag-icons.mjs'   tagSVG('Burner') -> '<svg ...>' */
const F = 'stroke="none"', L = 'fill="none"', EO = 'fill-rule="evenodd"';
/* an arc of the ring around (12,12), from angle a to b in degrees (0 = right, clockwise) */
const arc = (r, a, b) => { const p = d => [12 + r * Math.cos(d * Math.PI / 180), 12 + r * Math.sin(d * Math.PI / 180)].map(v => v.toFixed(2)).join(' ');
  return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`; };

export const TAG_ICONS = {
  /* QB */
  Cannon: `<g transform="rotate(-28 12 10)" ${F}><rect x="3.5" y="7" width="16" height="6.4" rx="2.4"/><rect x="18" y="5.8" width="3.6" height="8.8" rx="1.2"/></g>
    <path ${F} ${EO} d="M8 10.6a5.7 5.7 0 1 1 0 11.4a5.7 5.7 0 1 1 0-11.4zm0 3.7a2 2 0 1 0 0 4a2 2 0 1 0 0-4z"/>`,
  Surgeon: `<circle ${L} cx="12" cy="12" r="7"/><path ${L} d="M12 1.6v4.6M12 17.8v4.6M1.6 12h4.6M17.8 12h4.6"/><circle ${F} cx="12" cy="12" r="2.1"/>`,
  Gunslinger: `<path ${F} d="M1.6 5h20.6v4.6H13V13H8.9l-1.7 8.4H1.6L3.5 13H1.6z"/><rect ${F} x="19.2" y="3.4" width="2.2" height="2"/><path ${L} stroke-width="2" d="M9.2 13v1.8a2.1 2.1 0 0 0 4.2 0V13"/>`,
  'Escape Artist': `<path ${F} ${EO} d="M6.5 11h11A2.5 2.5 0 0 1 20 13.5v6a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-6A2.5 2.5 0 0 1 6.5 11zM12 14.2a1.8 1.8 0 0 0-1 3.3v2.1h2v-2.1a1.8 1.8 0 0 0-1-3.3z"/>
    <path ${L} stroke-width="2.8" d="M7.8 11V7a4.3 4.3 0 0 1 8.6 0v.6"/>`,
  'Dual Threat': `<path ${L} stroke-width="2.8" d="M12 22v-8.5M12 13.5L5 6.5M12 13.5l7-7M4.6 10.6V4.6h6M13.4 4.6h6v6"/>`,
  /* RB */
  'Home-Run Hitter': `<path ${L} stroke-width="2.8" d="M4.5 2.5V11h15V2.5M12 11v10.5M8 21.5h8"/>`,
  'Ankle Breaker': `<path ${L} stroke-width="2.8" d="M5.5 22l6.5-6.5-3.5-3.5 9.5-9.5M11.5 2.5H18v6.5"/>`,
  'Wrecking Ball': `<path ${L} stroke-width="2.6" d="M2.5 3h12M13.5 3v5.5"/><path ${F} ${EO} d="M13.5 8.4a6.9 6.9 0 1 1 0 13.8a6.9 6.9 0 1 1 0-13.8zm-2.6 2.8a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8z"/>`,
  'Swiss Army Knife': `<path ${F} d="M4.6 12.2 17.6 3.6a1.6 1.6 0 0 1 2.2.6l.2.4-10.3 7.6z"/>
    <path ${F} ${EO} d="M6 12h12a4.2 4.2 0 0 1 0 8.4H6A4.2 4.2 0 0 1 6 12zm5 1.6v1.8H9.2v2.2H11v1.8h2v-1.8h1.8v-2.2H13v-1.8z"/>`,
  'Freight Train': `<path ${F} ${EO} d="M7 1.8h10a3 3 0 0 1 3 3V16.8H4V4.8a3 3 0 0 1 3-3zM7 4.4h10v5.4H7zM8.4 11.6a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2zm7.2 0a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2z"/>
    <path ${F} d="M2.6 18.2h18.8l-3.2 4.2H5.8z"/>`,
  /* WR */
  Burner: `<path ${F} ${EO} d="M12 1.4c1.6 4.2 7.6 7.2 7.6 13.4a7.6 7.6 0 0 1-15.2 0c0-3.6 2-5.9 3.6-7.3.2 2.1 1 3.6 2.3 4.4C10.3 8 10.8 4.6 12 1.4zm0 11.2c-1.2 2.1-3.4 3.4-3.4 5.6a3.4 3.4 0 0 0 6.8 0c0-2.4-2.3-3.5-3.4-5.6z"/>`,
  'Route Artist': `<circle ${L} cx="17" cy="19" r="2.8"/><path ${L} stroke-width="2.8" d="M17 16.2V8H6.2M9.8 4.4 6.2 8l3.6 3.6"/>`,
  Velcro: `<path ${L} stroke-width="4.6" stroke-linecap="butt" d="M5 7.6V11a7 7 0 0 0 14 0V7.6"/><rect ${F} x="2.7" y="1.8" width="4.6" height="4.2" rx=".6"/><rect ${F} x="16.7" y="1.8" width="4.6" height="4.2" rx=".6"/>`,
  'Jump Ball King': `<path ${F} d="M2.6 7.6l5 4.6L12 4.4l4.4 7.8 5-4.6-2 10.8H4.6z"/><rect ${F} x="4.6" y="19.8" width="14.8" height="2.6" rx="1"/>
    <circle ${F} cx="2.6" cy="6.6" r="1.7"/><circle ${F} cx="12" cy="3.3" r="1.7"/><circle ${F} cx="21.4" cy="6.6" r="1.7"/>`,
  Moonshot: `<path ${F} ${EO} d="M12 1.2c3.2 2.6 4.8 6.2 4.8 10.4v5.2H7.2v-5.2C7.2 7.4 8.8 3.8 12 1.2zm0 6.1a2 2 0 1 0 0 4a2 2 0 1 0 0-4z"/>
    <path ${F} d="M7.2 12.4 3.6 16v4.4l3.6-2.2zM16.8 12.4l3.6 3.6v4.4l-3.6-2.2zM9.8 18h4.4L12 23.2z"/>`,
  'Chain Mover': `<g transform="rotate(-45 12 12)" ${L} stroke-width="2.7"><rect x="1.6" y="8.3" width="11.6" height="7.4" rx="3.7"/><rect x="10.8" y="8.3" width="11.6" height="7.4" rx="3.7"/></g>`,
  /* TE */
  'Sixth Lineman': `<path ${F} d="M12 1.4l8.8 3.2v6.6c0 5.6-3.7 9.9-8.8 11.6-5.1-1.7-8.8-6-8.8-11.6V4.6z"/>`,
  'Safety Blanket': `<path ${L} stroke-width="5" stroke-linecap="butt" d="${[0, 90, 180, 270].map(a => arc(7.4, a + 56, a + 124)).join('')}"/><circle ${L} stroke-width="1.6" cx="12" cy="12" r="9.6"/>`,
  'Seam Ripper': `<rect ${F} x="1.6" y="10" width="5.2" height="12" rx="1.2"/><rect ${F} x="17.2" y="10" width="5.2" height="12" rx="1.2"/><path ${L} stroke-width="2.8" d="M12 22.2V4.6M7.6 9 12 4.6 16.4 9"/>`,
  'Vertical Threat': `<path ${L} stroke-width="2.8" d="M3.6 3h16.8M12 21.6V8.4M7 13.4l5-5 5 5"/>`,
  'Tow Truck': `<path ${F} ${EO} d="M12.2 7.4h5.2l4.4 5.2v5.8H1.8v-4h10.4zm2.2 2.2v3.4h4.6l-2.8-3.4z"/><circle ${F} cx="6.6" cy="20" r="2.8"/><circle ${F} cx="17.4" cy="20" r="2.8"/><path ${L} stroke-width="2.4" d="M9.4 14 3.6 5.2v4.4"/>`,
  Mismatch: `<path ${L} stroke-width="2.8" d="M3.6 9h16.8M3.6 15h16.8M15.6 3 8.4 21"/>`,
  /* (user 12-11) Gabe Davis has his own: a star, at every spot he plays */
  Gabe: `<path ${F} d="M12 1.4l3.2 6.7 7.3 1-5.3 5.1 1.3 7.3L12 18l-6.5 3.5 1.3-7.3-5.3-5.1 7.3-1z"/>` };

export const tagSVG = (tag, cls = '') => TAG_ICONS[tag] ? `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TAG_ICONS[tag]}</svg>` : '';
