const paths={
  grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  down:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',chev:'M6 9l6 6 6-6',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  expand:'M6 18L18 6M7 6h11v11', copy:'M9 8h10q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2V9q0-1 1-1M15 5V3H3v12h2',
  plus:'M12 4v16M4 12h16',x:'M5 5l14 14M5 19L19 5',check:'m4 12 5 5L20 6',up:'M12 20V4m-6 6 6-6 6 6',below:'M12 4v16m-6-6 6 6 6-6',
  prompt:'M4 4h16v14H8l-4 3Z M8 9l2 2-2 2 M13 13h3',
  book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4Q16 3 12 6v15',
  bulb:'M9 18h6m-5 3h4M9 15C9 13 5 12 5 8a7 7 0 1 1 14 0c0 4-4 5-4 7M10 8a2 2 0 0 1 2-2',
  pen:'M4 15L17 2l5 5-13 13-6 1ZM14 5l5 5M4 15l5 5M13 21h8',
  scale:'M12 3v17M8 21h8M3 7l18-2M5 7l-4 9h8L5 7M19 6l-4 9h8l-4-9M1 16q4 5 8 0M15 15q4 5 8 0',
  code:'M7 6L1 12l6 6M17 6l6 6-6 6M14 4l-4 16',
  risk:'M12 2l9 4v5q-1 7-9 11-8-4-9-11V6ZM8 12l3 3 5-6',
  speed:'M3 18a10 10 0 1 1 18 0H3ZM12 15l5-7 M5 11l2 1M12 6v2',
  quote:'M4 6h6v8l-4 4H4l3-6H4ZM14 6h6v8l-4 4h-2l3-6h-3Z',
  branch:'M5 7a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5v10m0 5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5M5 15c0-5 14-1 14-8m0 0a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5',
  layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 8l-3 5-5 3 3-5Z',
  target:'M21 10a9 9 0 1 1-7-7M17 11a5 5 0 1 1-4-4M12 12l9-9M17 3v4h4',
  wave:'M2 12h5l3-9 4 18 3-9h5',
  file:'M5 2h10l5 5v15H5ZM14 3v5h5M9 12h7M9 16h5',
  chat:'M21 11a9 8 0 0 1-12 7L3 21l1-6A9 8 0 1 1 21 11ZM8 10h8M8 13h5',
  lens:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.1',
  calendar:'M3 5h18v16H3ZM3 10h18M7 3v4M17 3v4M8 15l3 2 5-4',
  flask:'M9 2h6M10 2v7l-7 11q0 1 2 1h14q2 0 2-1L14 9V2M7 14h10',
  list:'M3 6l2 2 3-4M11 6h10M3 12l2 2 3-4M11 12h10M3 18l2 2 3-4M11 18h10',
  feather:'M3 21l13-13M7 17V9l5-5a5.7 5.7 0 0 1 8 8l-1 1h-4l2 2-2 2Z'
};
function icon(name){
  const ns='http://www.w3.org/2000/svg', el=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  el.setAttribute('viewBox','0 0 24 24');el.setAttribute('aria-hidden','true');el.setAttribute('class','icon');
  p.setAttribute('d',paths[name]||paths.book);el.append(p);return el;
}
const categories={
  '思考与决策':['compass','#916422','#f3ead6'],
  '研究与学习':['book','#176452','#e0eee6'],
  '开发与测试':['code','#41658d','#e6ecf6'],
  '工程治理':['layers','#695887','#ede9f3'],
  '需求与协作':['chat','#925842','#f4e8df']
};
const symbols='compass lens chat chat layers search layers target book layers feather book pen layers bulb branch compass scale risk chat risk scale branch flask wave lens calendar branch layers speed list file code risk list chat bulb speed branch book quote calendar flask chat list pen feather code file layers target'.split(' ');

// 以同一本翻开的书为底图，按分类绘制不同的章首插画。
function illustration(category){
 const center={
  '思考与决策':'<path d="M104 91V26m-15 65q15-7 30 0M61 43l86-10" stroke-width="2.6"/><circle cx="104" cy="38" r="5" fill="#fffdf2"/><circle cx="104" cy="24" r="3.4" fill="#d89c44"/><path d="M66 43 50 72h32ZM142 34l-16 28h32Z" stroke-width="1.3"/><path d="M48 72q18 23 36 0ZM124 62q18 23 36 0Z" fill="#e9b05e"/><path d="M66 44v27m76-37v27" stroke-width="1.1"/>',
  '研究与学习':'<g transform="rotate(-12 106 63)"><rect x="73" y="27" width="60" height="68" rx="5" fill="#fffff7"/><path d="M83 41h36m-36 9h31m-31 9h24m-24 9h36m-36 9h22" stroke="#81ab94"/><circle cx="123" cy="68" r="19" fill="#e6f3e8" stroke-width="3"/><path d="m137 83 13 20" stroke-width="7"/><path d="m137 83 13 20" stroke="#e9b05e" stroke-width="3"/><path d="M113 66h17m-17 7h12M128 58q5 2 5 7" /></g>',
  '开发与测试':'<rect x="50" y="32" width="106" height="58" rx="6" fill="#fffdf4"/><path d="M50 46h106M59 39h2m5 0h2m5 0h2"/><path d="m90 58-12 10 12 9m26-19 12 10-12 9m-9-23-8 26" stroke-width="3"/><path d="m150 58 21 8v12q-2 12-21 21-18-9-20-21V66Z" fill="#eab764"/><path d="m141 77 6 6 12-13" stroke-width="3"/>',
  '工程治理':'<path fill="#b2d2be" d="m50 78 52-24 53 24-53 26Z"/><path fill="#f6c579" d="m50 62 52-24 53 24-53 26Z"/><path fill="#fffdf4" d="m50 46 52-24 53 24-53 26Z"/><path d="m86 46 16-8 16 8-16 8Z" fill="#427b69"/>',
  '需求与协作':'<path d="M56 30h65q9 0 9 9v27q0 8-8 8H81L64 85V74h-8q-9 0-9-8V39q0-9 9-9Z" fill="#fffdf4"/><path d="M62 45h50M62 55h31"/><path d="M108 54h46q9 0 9 9v15q0 8-8 8h-6v12l-15-12h-26q-9 0-9-8V63q0-9 9-9Z" fill="#f5c577"/><path d="M117 70h1m12 0h1m12 0h1" stroke-width="4"/>'
 }[category];
 return '<svg viewBox="0 0 212 128" fill="none" stroke="#306856" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+
 '<path d="M21 103C12 68 35 50 58 49S75 6 119 12s25 27 50 36q28 12 14 53Z" fill="#edf5ed" stroke="none"/><path d="M24 108h166M18 108h1m176 0h5m-160 6h30m79 0h24" stroke="#b4cbbd"/>'+
 '<path d="M44 106Q43 83 26 72m15 26Q19 94 22 82q15 1 19 16m-5-13q-6-16 3-21 7 11-3 21M166 103q12-13 18-37m-10 23q1-16-8-19-6 14 8 19m4-4q18-3 14-14-8 1-14 14" fill="#94bda8" stroke-width="1.15"/>'+
 '<path d="M49 22v15m-6-8h12m111 0v12m-5-6h10M122 5v7m-3-3h6" stroke="#d39943"/>'+center+
 '<path fill="#42846a" d="m42 98 56 4h14l53-5 8 11h-56q-13 8-25 0H34Z"/><path fill="#fffcf0" d="M44 96q28-9 60 3 32-12 60-3l3 8q-36-5-63 4-26-9-63-4Z"/><path fill="#fffcf0" d="M50 90q29-6 54 8 24-13 54-8l5 10q-36-6-59 6-24-12-59-6Z"/><path d="M104 98v8m-48-12q22-2 35 4m28 0q20-7 34-4" stroke-width="1.1"/><path d="m127 99 9-1-2 17-5-4-5 4Z" fill="#ebb04f" stroke-width="1.2"/></svg>';
}
