/* Original artwork: shaded icons, avatars, road gate. Each icon is {w,h,svg} drawn from 0,0. */
(() => {
const g = (id, a, b, v = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
Kit.iconDefs = dark => g('steel', '#F2F5F9', '#AEB8C8') + g('steelH', '#C3CCDA', '#EEF2F7', 0) + (dark ? g('dark', '#4A5774', '#262F45') + g('screen', '#4A5D82', '#28344F') : g('dark', '#364159', '#151B2B') + g('screen', '#3C4C6B', '#1D2740')) + g('gold', '#FFD777', '#D9901A') + g('blue', '#6EA8FF', '#2F65DB')
  + g('teal', '#4FD1BF', '#0F8A7E') + g('coral', '#FF9A76', '#DB4E2B') + g('violet', '#AE8CFA', '#6D3FD6') + g('green', '#6BD991', '#1F9A50') + g('paper', '#FFFFFF', '#E6EBF3') + g('cloudg', '#FFFFFF', '#C7D6EE') + g('wood', '#E9B77B', '#C0803F') + g('wood2', '#D59C5B', '#A66A2F');
const led = (x, y, c = '#4ADE80') => `<circle cx="${x}" cy="${y}" r="3.4" fill="${c}"/>`;
const disk = y => `<path d="M6 ${y}v30c0 11 24 19 54 19s54-8 54-19v-30z" fill="url(#steelH)"/><ellipse cx="60" cy="${y}" rx="54" ry="18" fill="#F7F9FC" stroke="#C2CBD9" stroke-width="1.5"/>${led(98, y + 28)}<rect x="22" y="${y + 24}" width="22" height="5" rx="2.5" fill="#8793A8"/>`;
const server = y => `<g transform="translate(0 ${y})"><rect width="250" height="60" rx="8" fill="url(#dark)"/><rect x="0" width="9" height="60" rx="3" fill="#8C97AB"/><rect x="241" width="9" height="60" rx="3" fill="#8C97AB"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${20 + i * 25}" y="11" width="19" height="38" rx="3" fill="#0C111D" stroke="#48546F" stroke-width="1.3"/><rect x="${24 + i * 25}" y="39" width="11" height="4" rx="2" fill="#5C6985"/>`).join('')}${[0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => `<circle cx="${160 + c * 9}" cy="${17 + r * 9}" r="2.2" fill="#55617C"/>`).join('')).join('')}${led(222, 20, '#5EC8FF')}${led(222, 33)}</g>`;

Kit.icons = {
  server: { w: 250, h: 60, svg: server(0) },
  rack: { w: 250, h: 196, svg: server(0) + server(68) + server(136) },
  database: { w: 120, h: 140, svg: disk(88) + disk(53) + disk(18) },
  laptop: { w: 190, h: 118, svg: `<rect x="24" width="142" height="96" rx="8" fill="#222A3C"/><rect x="30" y="6" width="130" height="84" rx="3" fill="url(#screen)"/><path d="M30 60L110 6h30L30 82z" fill="#fff" opacity=".06"/><path d="M0 98h190l-9 14q-4 6-11 6H20q-7 0-11-6z" fill="url(#steel)"/><path d="M76 98h38l-4 6H80z" fill="#97A2B6"/>` },
  phone: { w: 72, h: 136, svg: `<rect width="72" height="136" rx="14" fill="#1B2233"/><rect x="5" y="5" width="62" height="126" rx="10" fill="url(#screen)"/><rect x="25" y="10" width="22" height="6" rx="3" fill="#0C111D"/><rect x="14" y="36" width="44" height="26" rx="5" fill="#fff" opacity=".9"/><rect x="14" y="70" width="44" height="8" rx="4" fill="#fff" opacity=".4"/><rect x="14" y="86" width="30" height="8" rx="4" fill="#fff" opacity=".4"/>` },
  cloud: { w: 180, h: 112, svg: `<path d="M46 110a38 38 0 0 1-4-76A52 52 0 0 1 140 44a34 34 0 0 1 0 66z" fill="url(#cloudg)" stroke="#AFC1DE" stroke-width="2.5"/>` },
  globe: { w: 120, h: 120, svg: `<circle cx="60" cy="60" r="57" fill="url(#blue)"/><g fill="none" stroke="#fff" stroke-width="4" opacity=".75"><ellipse cx="60" cy="60" rx="25" ry="57"/><path d="M4 60h112M13 30h94M13 90h94"/></g>` },
  key: { w: 116, h: 48, svg: `<circle cx="24" cy="24" r="17" fill="none" stroke="url(#gold)" stroke-width="12"/><path d="M45 19h68v10h-5v12h-10V29h-8v9H79v-9H45z" fill="#E5A52F"/><path d="M45 19h68v4H45z" fill="#FFE09A"/>` },
  lock: { w: 92, h: 116, svg: `<path d="M22 54V34a24 24 0 0 1 48 0v20" fill="none" stroke="url(#steel)" stroke-width="13"/><rect y="48" width="92" height="68" rx="13" fill="url(#gold)"/><circle cx="46" cy="76" r="9" fill="#7A4B08"/><rect x="42" y="78" width="8" height="20" rx="4" fill="#7A4B08"/>` },
  shield: { w: 104, h: 122, svg: `<path d="M52 2l50 17v38c0 32-22 53-50 63C24 110 2 89 2 57V19z" fill="url(#teal)"/><path d="M52 2v118C24 110 2 89 2 57V19z" fill="#fff" opacity=".16"/><path d="M30 60l16 17 30-34" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>` },
  bug: { w: 112, h: 112, svg: `<g stroke="#5B2030" stroke-width="7" stroke-linecap="round" fill="none"><path d="M26 44L6 32M22 64H2M27 84L9 99M86 44l20-12M90 64h20M85 84l18 15M42 20L32 6M70 20L80 6"/></g><ellipse cx="56" cy="66" rx="33" ry="40" fill="url(#coral)"/><path d="M28 44a28 28 0 0 1 56 0z" fill="#5B2030"/><path d="M56 46v58" stroke="#5B2030" stroke-width="5"/><circle cx="43" cy="66" r="6" fill="#5B2030"/><circle cx="69" cy="76" r="6" fill="#5B2030"/>` },
  box: { w: 124, h: 126, svg: `<path d="M62 2l60 28-60 28L2 30z" fill="#F3CB97"/><path d="M2 30l60 28v66L2 95z" fill="url(#wood)"/><path d="M122 30L62 58v66l60-29z" fill="url(#wood2)"/><path d="M32 16l60 28v20l-12 6V50L20 22z" fill="#FBE9CE" opacity=".85"/>` },
  container: { w: 190, h: 104, svg: `<rect width="190" height="104" rx="7" fill="url(#blue)"/><rect x="7" y="9" width="176" height="86" rx="3" fill="#1F4FB8" opacity=".35"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${15 + i * 21}" y="14" width="11" height="76" rx="3" fill="#fff" opacity=".22"/>`).join('')}<path d="M0 8q0-8 8-8h174q8 0 8 8z" fill="#8DBBFF"/>` },
  gear: { w: 120, h: 120, svg: `<g transform="translate(60 60)">${[0, 45, 90, 135].map(a => `<rect x="-13" y="-60" width="26" height="120" rx="7" fill="url(#steel)" stroke="#8D99AE" stroke-width="2" transform="rotate(${a})"/>`).join('')}<circle r="44" fill="#C9D1DE" stroke="#8D99AE" stroke-width="2"/><circle r="18" fill="#FCFCFD" stroke="#8D99AE" stroke-width="3"/></g>` },
  queue: { w: 210, h: 76, svg: `<path d="M24 0h162a24 38 0 0 1 0 76H24z" fill="url(#steelH)"/><ellipse cx="24" cy="38" rx="23" ry="37" fill="#F7F9FC" stroke="#B8C2D2" stroke-width="2"/>${[0, 1, 2].map(i => `<rect x="${64 + i * 40}" y="21" width="30" height="34" rx="6" fill="url(#coral)"/>`).join('')}` },
  bucket: { w: 120, h: 116, svg: `<path d="M4 20h112l-15 84q-2 12-41 12t-41-12z" fill="url(#green)"/><ellipse cx="60" cy="20" rx="56" ry="18" fill="#B9F2CC"/><ellipse cx="60" cy="22" rx="46" ry="12" fill="#158045"/>` },
  file: { w: 92, h: 116, svg: `<path d="M10 0h52l30 30v76q0 10-10 10H10q-10 0-10-10V10Q0 0 10 0z" fill="url(#paper)" stroke="#B8C2D2" stroke-width="2.5"/><path d="M62 0l30 30H70q-8 0-8-8z" fill="#CBD4E2"/><g fill="#93A0B6"><rect x="16" y="46" width="58" height="7" rx="3.5"/><rect x="16" y="63" width="44" height="7" rx="3.5"/><rect x="16" y="80" width="52" height="7" rx="3.5"/></g>` },
  mail: { w: 136, h: 96, svg: `<rect width="136" height="96" rx="11" fill="url(#paper)" stroke="#B8C2D2" stroke-width="2.5"/><path d="M6 9l62 48 62-48M6 90l44-44M130 90L86 46" fill="none" stroke="#E0532F" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` },
  chart: { w: 136, h: 112, svg: `<rect width="136" height="112" rx="13" fill="url(#paper)" stroke="#B8C2D2" stroke-width="2.5"/><rect x="20" y="62" width="19" height="32" rx="4" fill="url(#teal)"/><rect x="47" y="44" width="19" height="50" rx="4" fill="url(#blue)"/><rect x="74" y="54" width="19" height="40" rx="4" fill="url(#violet)"/><rect x="101" y="22" width="19" height="72" rx="4" fill="url(#coral)"/>` },
  bell: { w: 104, h: 118, svg: `<circle cx="52" cy="102" r="14" fill="#B9740F"/><path d="M52 4c25 0 35 19 35 43 0 25 5 33 15 43q3 8-6 8H8q-9 0-6-8c10-10 15-18 15-43C17 23 27 4 52 4z" fill="url(#gold)"/>` },
  clock: { w: 116, h: 116, svg: `<circle cx="58" cy="58" r="55" fill="url(#paper)" stroke="#36415A" stroke-width="7"/><path d="M58 26v34l21 13" fill="none" stroke="#E0532F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` },
  check: { w: 104, h: 104, svg: `<circle cx="52" cy="52" r="52" fill="url(#green)"/><path d="M29 54l16 16 32-35" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>` },
  cross: { w: 104, h: 104, svg: `<circle cx="52" cy="52" r="52" fill="url(#coral)"/><path d="M34 34l36 36M70 34L34 70" stroke="#fff" stroke-width="12" stroke-linecap="round"/>` },
  balancer: { w: 150, h: 112, svg: `<rect x="50" width="50" height="46" rx="10" fill="url(#violet)"/><path d="M75 46v18M20 78V64h110v14M75 64v14" fill="none" stroke="#6D3FD6" stroke-width="6"/>${[0, 55, 110].map(x => `<rect x="${x}" y="76" width="40" height="36" rx="8" fill="url(#steel)" stroke="#9AA6BB" stroke-width="2"/>`).join('')}` },
  chip: { w: 116, h: 116, svg: `<g fill="#A9B4C6">${[26, 48, 70].map(p => `<rect x="${p}" width="10" height="116" rx="3"/><rect y="${p}" width="116" height="10" rx="3"/>`).join('')}</g><rect x="14" y="14" width="88" height="88" rx="12" fill="url(#dark)"/><rect x="36" y="36" width="44" height="44" rx="7" fill="url(#teal)"/>` },
};

/* Avatars: original people in crew-neck tops. hair: short bun long curls bald hijab bob ; extras: glasses, beard */
const looks = Kit.looks = {
  ada: { skin: '#8D5A3C', hair: '#1F1512', style: 'curls', top: '#0F8A7E', bg: '#D6F1EC' },
  ben: { skin: '#F0C5A2', hair: '#9A4A22', style: 'short', top: '#2F65DB', bg: '#DCE8FD', beard: 1 },
  chloe: { skin: '#F6D3B8', hair: '#D9A441', style: 'bob', top: '#D9602B', bg: '#FCE6DB' },
  dev: { skin: '#B97E54', hair: '#1B1B22', style: 'short', top: '#6D3FD6', bg: '#E8DFFC', glasses: 1 },
  eun: { skin: '#F3CFAE', hair: '#22202B', style: 'long', top: '#BE185D', bg: '#FBDDEA' },
  farah: { skin: '#D9A47C', hair: '#375A9E', style: 'hijab', top: '#26406F', bg: '#DFE7F5' },
  gus: { skin: '#E6B48E', hair: '#8E8E98', style: 'bald', top: '#4D7C0F', bg: '#E6F1D5', beard: 1, glasses: 1 },
  hana: { skin: '#A86C46', hair: '#3A2118', style: 'bun', top: '#B45309', bg: '#FBEBD0' },
};
Kit.avatar = (look, id) => {
  const a = typeof look === 'object' ? { ...looks.ada, ...look } : looks[look]; if (!a) throw new Error(`No look "${look}". Available: ${Object.keys(looks).join(', ')}`);
  const c = 'av' + id, back = {
    curls: `<g fill="${a.hair}"><circle cx="-24" cy="-12" r="15"/><circle cx="24" cy="-12" r="15"/><circle cx="-17" cy="-29" r="15"/><circle cx="17" cy="-29" r="15"/><circle cy="-36" r="16"/><circle cx="-27" cy="4" r="11"/><circle cx="27" cy="4" r="11"/></g>`,
    long: `<path d="M-29-8C-31-46 31-46 29-8L33 40H-33z" fill="${a.hair}"/>`, bob: `<path d="M-30-8C-32-46 32-46 30-8l3 22q-9 7-17 4H-16q-8 3-17-4z" fill="${a.hair}"/>`,
    bun: `<circle cy="-44" r="11" fill="${a.hair}"/>`, hijab: `<path d="M-31-4C-33-47 33-47 31-4q2 24 10 44H-41q8-20 10-44z" fill="${a.hair}"/>` }[a.style] || '';
  const front = { short: `<path d="M-24-8q-4-32 24-32t24 32q-3-13-11-17-16 4-29-3-6 7-8 20z" fill="${a.hair}"/>`, long: `<path d="M-24-5q-4-33 24-34 28 1 24 34-4-19-22-25-18 5-26 25z" fill="${a.hair}"/>`, bob: `<path d="M-25-6q-3-33 25-33t25 33q-5-12-10-15-20 3-30-2-7 6-10 17z" fill="${a.hair}"/>`,
    bun: `<path d="M-24-8q-2-31 24-31t24 31q-7-16-24-17-17 1-24 17z" fill="${a.hair}"/>`, curls: `<path d="M-23-12q3-22 23-22t23 22q-10-9-23-9t-23 9z" fill="${a.hair}"/>`, hijab: `<path d="M-25 2q-5-38 25-38T25 2q-2-25-25-26Q-23-23-25 2z" fill="${a.hair}"/><path d="M-25-2q5 27 25 27t25-27q9 34-4 38h-42q-13-4-4-38z" fill="${a.hair}"/><path d="M-22 10q8 18 22 18t22-18" fill="none" stroke="#000" opacity=".13" stroke-width="3"/>` }[a.style] || '';
  return `<clipPath id="${c}"><circle r="64"/></clipPath><circle r="66" fill="#fff" filter="url(#lift)"/><g clip-path="url(#${c})"><circle r="64" fill="${a.bg}"/>${back}<path d="M-52 74Q-50 35-18 32h36q32 3 34 42z" fill="${a.top}"/><path d="M-52 74Q-50 35-18 32h4Q-34 44-34 74z" fill="#fff" opacity=".13"/><path d="M-10 12h20v20q0 10-10 10T-10 32z" fill="${a.skin}"/><path d="M-10 22q10 9 20 0v6q-10 8-20 0z" fill="#000" opacity=".13"/><path d="M-15 32q15 18 30 0" fill="none" stroke="#fff" opacity=".4" stroke-width="4"/>`
    + `${a.style === 'hijab' ? '' : `<circle cx="-24" cy="-4" r="5.5" fill="${a.skin}"/><circle cx="24" cy="-4" r="5.5" fill="${a.skin}"/>`}<path d="M-24-12q0-23 24-23t24 23v8q0 27-24 27T-24-4z" fill="${a.skin}"/>${a.beard ? `<path d="M-24-4q4 8 10 9 14-4 28 0 6-1 10-9 1 29-24 30T-24-4z" fill="${a.style === 'bald' ? a.hair : a.hair}"/>` : ''}`
    + `<g fill="#1E1A1D"><ellipse cx="-9.5" cy="-6" rx="2.7" ry="3.4"/><ellipse cx="9.5" cy="-6" rx="2.7" ry="3.4"/></g><path d="M-14-14q4-3 8-1M14-14q-4-3-8-1" fill="none" stroke="#1E1A1D" stroke-opacity=".65" stroke-width="2.4" stroke-linecap="round"/><path d="M0-3q3 6-1 7" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="2.2" stroke-linecap="round"/><path d="M-7 ${a.beard ? 10 : 11}q7 6 14 0" fill="none" stroke="${a.beard ? '#fff' : '#7C2D2D'}" stroke-width="2.8" stroke-linecap="round"/>${front}`
    + `${a.glasses ? `<g fill="#fff" fill-opacity=".18" stroke="#1E2433" stroke-width="2.6"><rect x="-18" y="-13" width="15" height="13" rx="5"/><rect x="3" y="-13" width="15" height="13" rx="5"/><path d="M-3-8h6"/></g>` : ''}</g>`;
};

/* Post and pivoting arm, pivot at 0,0 of the arm */
Kit.gate = () => ({
  post: `<rect x="-20" y="32" width="40" height="8" rx="4" fill="#2A3347"/><rect x="-12" y="-22" width="24" height="56" rx="6" fill="url(#steel)" stroke="#8D99AE" stroke-width="1.5"/><rect x="-7" y="6" width="14" height="5" rx="2.5" fill="#E0532F"/>`,
  arm: `<rect x="-8" y="-7" width="112" height="14" rx="7" fill="#fff" stroke="#A73416" stroke-width="1.5"/>${[6, 38, 70].map(x => `<path d="M${x + 6}-6.5h15l-6 13h-15z" fill="#E0532F"/>`).join('')}<circle r="11" fill="#2A3347"/><circle r="4.5" fill="#C9D1DE"/>`,
});
})();
