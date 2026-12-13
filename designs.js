/* Yak Stack card designs. Backs use a 120 x 170 viewBox and the shared #mk emblem. */
(function () {
  const G = '#D4AF6A', IV = '#F6EFDD';
  const mark = (x, y, w, h, color, cut, extra = '') =>
    `<use href="#mk" x="${x}" y="${y}" width="${w}" height="${h}" style="color:${color};--cut:${cut}" ${extra}/>`;
  const svg = (body) => `<svg viewBox="0 0 120 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
  const daisies = [[4,6,26],[48,4,20],[88,8,28],[2,122,28],[52,146,20],[90,128,24],[100,72,16],[4,74,16]]
    .map(([x,y,s]) => `<use href="#daisy" x="${x}" y="${y}" width="${s}" height="${s}"/>`).join('');

  const DESIGNS = [
    { id: 'northwoods', name: 'Northwoods', frame: '#1F4A3A', accent: '#1F4A3A',
      back: svg(`<rect width="120" height="170" rx="8" fill="url(#plaid)"/>
        <rect x="5" y="5" width="110" height="160" rx="6" fill="none" stroke="${G}" stroke-width="1.2"/>
        <circle cx="60" cy="85" r="37" fill="#163A2D" stroke="${G}" stroke-width="2"/>
        <circle cx="60" cy="85" r="33" fill="none" stroke="${G}" stroke-width="0.7"/>
        ${mark(34, 55, 52, 60, G, '#163A2D')}`) },
    { id: 'diner', name: 'Diner', frame: '#7A1F2B', accent: '#7A1F2B',
      back: svg(`<rect width="120" height="170" rx="8" fill="#7A1F2B"/>
        <rect x="8" y="10" width="104" height="14" fill="url(#chk)"/><rect x="8" y="146" width="104" height="14" fill="url(#chk)"/>
        <rect x="5" y="5" width="110" height="160" rx="6" fill="none" stroke="${G}" stroke-width="1.2"/>
        <circle cx="60" cy="85" r="35" fill="#5E1520" stroke="${G}" stroke-width="2"/>
        ${mark(32, 53, 56, 64, G, '#5E1520')}`) },
    { id: 'groovy', name: 'Groovy 70s', frame: '#5A2E14', accent: '#A2441E',
      back: svg(`<g clip-path="url(#cc)"><rect width="120" height="170" fill="#5A2E14"/>
        <path d="M-6 0 A66 40 0 0 0 126 0" fill="none" stroke="#C8562A" stroke-width="10"/>
        <path d="M6 0 A54 28 0 0 0 114 0" fill="none" stroke="${G}" stroke-width="10"/>
        <path d="M-6 170 A66 40 0 0 1 126 170" fill="none" stroke="#C8562A" stroke-width="10"/>
        <path d="M6 170 A54 28 0 0 1 114 170" fill="none" stroke="${G}" stroke-width="10"/></g>
        ${mark(30, 50, 60, 69, IV, '#5A2E14')}`) },
    { id: 'classic', name: 'Classic', frame: '#1E2A4A', accent: '#1E2A4A',
      back: svg(`<rect width="120" height="170" rx="8" fill="${IV}"/>
        <rect x="7" y="7" width="106" height="156" rx="5" fill="#1E2A4A"/>
        <rect x="11" y="11" width="98" height="148" rx="3" fill="none" stroke="${G}" stroke-width="1.2"/>
        <path d="M14 85 L106 85" stroke="${G}" stroke-width="0.8"/>
        <path d="M60 79 L66 85 L60 91 L54 85 Z" fill="${G}"/>
        ${mark(40, 22, 40, 46, G, '#1E2A4A')}
        <g transform="rotate(180 60 85)">${mark(40, 22, 40, 46, G, '#1E2A4A')}</g>`) },
    { id: 'sunburst', name: 'Sunburst', frame: '#6E1E2A', accent: '#8A5A12',
      back: svg(`<g clip-path="url(#cc)"><rect width="120" height="170" fill="#6E1E2A"/>
        <circle cx="60" cy="85" r="60" fill="none" stroke="${G}" stroke-width="120" stroke-dasharray="15.7 15.7"/></g>
        <rect x="3" y="3" width="114" height="164" rx="7" fill="none" stroke="#6E1E2A" stroke-width="5"/>
        <circle cx="60" cy="85" r="31" fill="#6E1E2A" stroke="${G}" stroke-width="2.5"/>
        ${mark(36, 58, 48, 55, G, '#6E1E2A')}`) },
    { id: 'flower', name: 'Flower Power', frame: '#2E4A1E', accent: '#2E4A1E',
      back: svg(`<rect width="120" height="170" rx="8" fill="#2E4A1E"/>${daisies}
        <circle cx="60" cy="85" r="33" fill="#2E4A1E" stroke="${G}" stroke-width="2.5"/>
        ${mark(36, 58, 48, 55, IV, '#2E4A1E')}`) },
    { id: 'mod', name: 'Mod Op-Art', frame: '#141414', accent: '#141414',
      back: svg(`<rect width="120" height="170" rx="8" fill="#141414"/>
        <rect x="8" y="8" width="104" height="154" rx="4" fill="${IV}"/>
        <rect x="15" y="15" width="90" height="140" rx="3" fill="#141414"/>
        <rect x="22" y="22" width="76" height="126" rx="2" fill="${G}"/>
        <rect x="29" y="29" width="62" height="112" rx="2" fill="#141414"/>
        ${mark(34, 55, 52, 60, G, '#141414')}`) },
    { id: 'deco', name: 'Art Deco', frame: '#141414', accent: '#8A6A1E',
      back: svg(`<rect width="120" height="170" rx="8" fill="url(#fan)"/>
        <rect x="6" y="6" width="108" height="158" rx="4" fill="none" stroke="${G}" stroke-width="2"/>
        <rect x="10" y="10" width="100" height="150" rx="3" fill="none" stroke="${G}" stroke-width="0.8"/>
        <circle cx="60" cy="85" r="33" fill="#141414" stroke="${G}" stroke-width="2.5"/>
        <circle cx="60" cy="85" r="29" fill="none" stroke="${G}" stroke-width="0.8"/>
        ${mark(37, 59, 46, 53, G, '#141414')}
        <path d="M60 38 L64 46 L60 54 L56 46 Z M60 116 L64 124 L60 132 L56 124 Z" fill="${G}"/>`) },
    { id: 'atomic', name: 'Atomic', frame: '#1D4D4F', accent: '#1D4D4F',
      back: svg(`<rect width="120" height="170" rx="8" fill="#1D4D4F"/>
        <g fill="none" stroke="${G}" stroke-width="1.4">
        <ellipse cx="60" cy="85" rx="50" ry="17" transform="rotate(30 60 85)"/>
        <ellipse cx="60" cy="85" rx="50" ry="17" transform="rotate(-30 60 85)"/>
        <ellipse cx="60" cy="85" rx="50" ry="17" transform="rotate(90 60 85)"/></g>
        <g stroke="${IV}" stroke-width="1.4"><path d="M18 18 L18 32 M11 25 L25 25 M13 20 L23 30 M23 20 L13 30"/><path d="M102 138 L102 152 M95 145 L109 145 M97 140 L107 150 M107 140 L97 150"/></g>
        <circle cx="60" cy="85" r="27" fill="#1D4D4F"/>
        ${mark(38, 60, 44, 51, G, '#1D4D4F')}`) },
    { id: 'vinyl', name: 'Vinyl', frame: '#3D1A3A', accent: '#3D1A3A',
      back: svg(`<rect width="120" height="170" rx="8" fill="#3D1A3A"/>
        <circle cx="60" cy="85" r="50" fill="#141414"/>
        <g fill="none" stroke="#3A3A3A" stroke-width="0.8"><circle cx="60" cy="85" r="45"/><circle cx="60" cy="85" r="40"/><circle cx="60" cy="85" r="35"/><circle cx="60" cy="85" r="30"/></g>
        <circle cx="60" cy="85" r="24" fill="#6E1E2A" stroke="${G}" stroke-width="1.2"/>
        ${mark(44, 67, 32, 37, G, '#6E1E2A')}`) }
  ];

  /* Classic frame laid over a custom photo back. */
  const PHOTO_FRAME = `<svg class="photo-frame" viewBox="0 0 120 170" preserveAspectRatio="none" aria-hidden="true">
    <path fill-rule="evenodd" fill="#6E1E2A" d="M0 0 H120 V170 H0 Z M10 10 V160 H110 V10 Z"/>
    <rect x="3.5" y="3.5" width="113" height="163" rx="4" fill="none" stroke="${G}" stroke-width="1.2"/>
    <rect x="9.5" y="9.5" width="101" height="151" fill="none" stroke="${G}" stroke-width="1.4"/>
    <rect x="12" y="12" width="96" height="146" fill="none" stroke="${G}" stroke-width="0.6"/>
    <g fill="${G}"><path d="M10 4 L13 7 L10 10 L7 7 Z"/><path d="M110 4 L113 7 L110 10 L107 7 Z"/><path d="M10 160 L13 163 L10 166 L7 163 Z"/><path d="M110 160 L113 163 L110 166 L107 163 Z"/>
    <path d="M60 4 L63 7 L60 10 L57 7 Z"/><path d="M60 160 L63 163 L60 166 L57 163 Z"/></g>
  </svg>`;

  const FONTS = [
    ['Lora', "Lora, Georgia, serif"],
    ['Playfair', "'Playfair Display', Georgia, serif"],
    ['Cormorant', "'Cormorant Garamond', Georgia, serif"],
    ['Baskerville', "'Libre Baskerville', Georgia, serif"],
    ['Merriweather', "Merriweather, Georgia, serif"],
    ['Cinzel', "Cinzel, Georgia, serif"],
    ['Abril bold', "'Abril Fatface', Georgia, serif"],
    ['Typewriter', "'Special Elite', 'Courier New', monospace"],
    ['Script', "'Great Vibes', cursive"],
    ['Oswald', "Oswald, 'Arial Narrow', sans-serif"]
  ];

  window.YAK_DESIGNS = DESIGNS;
  window.YAK_PHOTO_FRAME = PHOTO_FRAME;
  window.YAK_FONTS = FONTS;
})();
