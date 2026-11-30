// Utilidades: escapar texto, datas em português, ícones e o escudo.

const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escapa qualquer valor vindo do banco antes de entrar no HTML. */
export const e = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => MAPA[c]);

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DIAS_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const p2 = (n) => String(n).padStart(2, '0');

export const dataCurta = (ms) => { const d = new Date(ms); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`; };
export const hora = (ms) => { const d = new Date(ms); return `${d.getHours()}h${p2(d.getMinutes())}`; };
export const diaSemana = (ms) => DIAS[new Date(ms).getDay()];
export const diaSemanaC = (ms) => DIAS_C[new Date(ms).getDay()];
export const dia = (ms) => p2(new Date(ms).getDate());
export const mes = (ms) => MESES[new Date(ms).getMonth()];
export const dataLonga = (ms) => `${diaSemana(ms)}, ${dataCurta(ms)} · ${hora(ms)}`;
export const hojeTexto = () => `${diaSemana(Date.now())}, ${dataCurta(Date.now())}`;

export function emQuanto(ms) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const alvo = new Date(ms); alvo.setHours(0, 0, 0, 0);
  const d = Math.round((alvo - hoje) / 864e5);
  if (d === 0) return 'hoje';
  if (d === 1) return 'amanhã';
  if (d > 1) return `em ${d} dias`;
  if (d === -1) return 'ontem';
  return `há ${-d} dias`;
}

export function prazo(ms) {
  const d = new Date(ms);
  return `${DIAS[d.getDay()].toLowerCase()}, ${hora(ms)}`;
}

/** valor para <input type="datetime-local"> */
export const paraInput = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
};

export const POSICOES = { GOL: 'Goleiro', DEF: 'Defesa', MEI: 'Meio-campo', ATA: 'Ataque' };
export const PAPEIS = { jogador: 'Jogador', tecnico: 'Técnico', diretoria: 'Diretoria' };

export const tamanho = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export function resultado(j) {
  if (!j.placar) return null;
  const { nos, eles } = j.placar;
  return nos > eles ? ['Vitória', 'ok'] : nos < eles ? ['Derrota', 'der'] : ['Empate', 'emp'];
}

export function titulo(j) {
  const nos = 'Centenário', eles = j.adversario || 'Adversário';
  if (j.placar) return j.mandante !== false ? `${nos} ${j.placar.nos} x ${j.placar.eles} ${eles}` : `${eles} ${j.placar.eles} x ${j.placar.nos} ${nos}`;
  return j.mandante !== false ? `${nos} x ${eles}` : `${eles} x ${nos}`;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

let tt;
export function aviso(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600);
}

const svg = (d, w = 22) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ic = {
  casa: (w) => svg('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', w),
  cal: (w) => svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', w),
  foto: (w) => svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>', w),
  time: (w) => svg('<circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><circle cx="17" cy="7" r="2.5"/><path d="M17 13c3 0 5 2 5 5"/>', w),
  campo: (w) => svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18"/><circle cx="12" cy="12" r="3"/>', w),
  pin: (w = 16) => svg('<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>', w),
  voltar: (w = 20) => svg('<path d="M15 5l-7 7 7 7"/>', w),
  trofeu: (w = 22) => svg('<path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', w),
  zap: (w = 20) => svg('<path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z"/>', w),
  baixar: (w = 20) => svg('<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>', w),
  lixo: (w = 20) => svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', w),
  mais: (w = 20) => svg('<path d="M12 5v14M5 12h14"/>', w),
  bola: (w = 24) => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7l3 2.5-1 3.5h-4l-1-3.5z"/>', w),
  convite: (w = 24) => svg('<circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6"/>', w),
  sair: (w = 20) => svg('<path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3"/>', w),
  check: (w = 28) => svg('<path d="M5 12l5 5 9-10"/>', w),
  partilhar: (w = 20) => svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>', w),
  lapis: (w = 20) => svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>', w),
  coracao: (w = 20, cheio = false) => svg(`<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"${cheio ? ' fill="currentColor"' : ''}/>`, w),
  balao: (w = 20) => svg('<path d="M4 5h16v11H9l-5 4z"/>', w),
  subir: (w = 22) => svg('<path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 20h16"/>', w)
};

/** Escudo do clube em SVG (o mesmo desenho do layout). */
export function escudo(w = 40, comTexto = false) {
  const h = Math.round(w * 1.15);
  const txt = comTexto ? `<g font-family="Oswald,Impact,sans-serif" fill="#fff" text-anchor="middle" stroke="#5a0d14" stroke-width="3" paint-order="stroke"><text x="100" y="104" font-size="28">CENTENÁRIO</text><text x="100" y="142" font-size="30">F.C.</text><text x="100" y="168" font-size="16">16/02/1964</text></g>` : '';
  const id = 'esc' + (++nEsc);
  const interno = 'M22 26 Q100 8 178 26 L178 120 Q178 186 100 216 Q22 186 22 120Z';
  return `<svg width="${w}" height="${h}" viewBox="0 0 200 230" role="img" aria-label="Escudo do Centenário F.C."><defs><clipPath id="${id}"><path d="${interno}"/></clipPath></defs><path d="M8 14 Q100 -8 192 14 L192 122 Q192 198 100 230 Q8 198 8 122Z" fill="#fff"/><path d="${interno}" fill="#c8202f"/><g fill="#17703a" clip-path="url(#${id})"><rect x="48" y="0" width="20" height="230"/><rect x="90" y="0" width="20" height="230"/><rect x="132" y="0" width="20" height="230"/></g>${txt}</svg>`;
}
let nEsc = 0;

/** Bolinha com o número da camisa (ou a foto, se houver). */
export function camisa(m, extra = '') {
  if (!m) return `<span class="num mais ${extra}">?</span>`;
  return `<span class="num ${extra}" title="${e(m.nome)}">${e(m.numero ?? '–')}</span>`;
}
