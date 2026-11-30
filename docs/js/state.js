// Estado compartilhado do app e consultas prontas para as telas.
export const S = {
  user: null,        // usuário do Google
  eu: null,          // documento em membros/{uid}
  membros: new Map(),
  jogos: [],         // ordenados por data
  midias: [],        // mais recentes primeiro
  presenca: new Map(), // jogoId -> Map(uid -> {resposta})
  temporadas: [],    // documentos de temporadas/{ano}
  temporadaSel: null, // temporada escolhida nas telas (null = a ativa)
  pronto: { membros: false, jogos: false, midias: false },
  erro: null
};

let _render = () => {};
export const definirRender = (f) => (_render = f);
let agendado = false;
/** Pede uma nova renderização (junta várias mudanças num quadro só). */
export function atualizar() {
  if (agendado) return;
  agendado = true;
  requestAnimationFrame(() => { agendado = false; _render(); });
}

export const ir = (rota) => { if (location.hash !== '#' + rota) location.hash = rota; else atualizar(); };

export const souAdmin = () => !!S.eu && ['tecnico', 'diretoria'].includes(S.eu.papel);
export const membro = (id) => (id ? S.membros.get(id) : null);
export const nome = (id) => membro(id)?.nome || 'Ex-jogador';
export const jogo = (id) => S.jogos.find((j) => j.id === id) || null;

export const jogadores = () => [...S.membros.values()]
  .filter((m) => m.ativo !== false && (m.papel === 'jogador' || m.numero != null))
  .sort((a, b) => (a.numero ?? 999) - (b.numero ?? 999));

/* ---------- Temporadas ---------- */
const anoDe = (ms) => String(new Date(ms).getFullYear());
/** Temporada de um jogo: a que o técnico escolheu, ou o ano da data. */
export const temporadaDe = (j) => String(j?.temporada || anoDe(j?.data || Date.now()));
/** Temporada ativa: a marcada como ativa (a mais nova, se houver mais de uma) ou o ano atual. */
export function temporadaAtiva() {
  const ativas = S.temporadas.filter((t) => t.status === 'ativa').map((t) => t.id).sort();
  return ativas[ativas.length - 1] || anoDe(Date.now());
}
/** Todas as temporadas conhecidas (cadastradas ou com jogos), da mais nova para a mais antiga. */
export function listaTemporadas() {
  const ids = new Set([temporadaAtiva(), ...S.temporadas.map((t) => t.id), ...S.jogos.map(temporadaDe)]);
  const ativa = temporadaAtiva();
  return [...ids].sort((a, b) => b.localeCompare(a)).map((id) => {
    const doc = S.temporadas.find((t) => t.id === id);
    return { id, nome: doc?.nome || `Temporada ${id}`, status: id === ativa ? 'ativa' : (doc?.status || 'arquivada'), cadastrada: !!doc };
  });
}
/** Temporada que as telas estão mostrando agora. */
export const temporadaVista = () => S.temporadaSel || temporadaAtiva();
export const naTemporada = (t) => (j) => !t || temporadaDe(j) === t;

const SEIS_HORAS = 6 * 3600e3;
export const proximos = () => S.jogos.filter((j) => j.status !== 'encerrado' && j.data > Date.now() - SEIS_HORAS);
/** Jogos encerrados (de uma temporada, ou de todas quando t for vazio), do mais recente ao mais antigo. */
export const encerrados = (t) => S.jogos.filter((j) => j.status === 'encerrado' && naTemporada(t)(j)).sort((a, b) => b.data - a.data);
export const proximoJogo = () => proximos()[0] || null;
export const ultimoJogo = () => encerrados()[0] || null;

/**
 * Presença de um jogo. Se o técnico definiu vagas, os primeiros a confirmar
 * ficam em "vou" e o resto vai para a lista de espera, na ordem em que confirmou.
 * Quando alguém desiste, o próximo da espera sobe sozinho (a conta é refeita).
 */
export function contagem(jogoId) {
  const p = S.presenca.get(jogoId) || new Map();
  const c = { vou: [], talvez: [], nao: [], espera: [] };
  for (const [id, r] of p) if (c[r.resposta] && membro(id)) c[r.resposta].push(id);
  c.vou.sort((a, b) => (p.get(a).em || 0) - (p.get(b).em || 0));
  const vagas = +jogo(jogoId)?.vagas || 0;
  if (vagas > 0 && c.vou.length > vagas) c.espera = c.vou.splice(vagas);
  c.vagas = vagas;
  const responderam = new Set(p.keys());
  c.sem = jogadores().map((m) => m.id).filter((id) => !responderam.has(id));
  return c;
}
/** Posição na lista de espera (1, 2, …) ou 0 se não está esperando. */
export const posicaoEspera = (jogoId, uid = S.user?.uid) => contagem(jogoId).espera.indexOf(uid) + 1;
export const minhaResposta = (jogoId) => S.presenca.get(jogoId)?.get(S.user?.uid)?.resposta || null;

export const midiasDoJogo = (jogoId) => S.midias.filter((m) => m.jogoId === jogoId);

/** Votação do craque aberta para este jogo? */
export const votacaoAberta = (j) => !!(j?.craque && j.craque.fechaEm > Date.now());
export const possoVotar = (j) => votacaoAberta(j) && (j.jogaram || []).includes(S.user?.uid);

/**
 * Números por jogador numa temporada (t vazio = todas).
 * presenca = % dos jogos encerrados da temporada (desde que entrou no time) em que jogou.
 */
export function estatisticas(t = temporadaVista()) {
  const st = new Map();
  const de = (id) => { if (!st.has(id)) st.set(id, { jogos: 0, gols: 0, assist: 0, craque: 0, possiveis: 0, presenca: null }); return st.get(id); };
  const lista = encerrados(t);
  for (const j of lista) {
    for (const id of j.jogaram || []) de(id).jogos++;
    for (const g of j.gols || []) { if (g.autor) de(g.autor).gols++; if (g.autor && g.assist) de(g.assist).assist++; }
    if (j.craque?.vencedor) de(j.craque.vencedor).craque++;
  }
  const comLista = lista.filter((j) => (j.jogaram || []).length);
  for (const m of S.membros.values()) {
    const desde = (m.criadoEm || 0) - 30 * 864e5; // quem entrou depois não perde % pelos jogos de antes
    const possiveis = comLista.filter((j) => j.data >= desde || (j.jogaram || []).includes(m.id)).length;
    if (!possiveis) continue;
    const s = de(m.id);
    s.possiveis = possiveis;
    s.presenca = Math.round((comLista.filter((j) => j.jogaram.includes(m.id)).length / possiveis) * 100);
  }
  return st;
}

export function campanha(t = temporadaVista()) {
  const c = { jogos: 0, v: 0, e: 0, d: 0, pro: 0, contra: 0, aproveitamento: 0 };
  for (const j of encerrados(t)) {
    if (!j.placar) continue;
    c.jogos++; c.pro += +j.placar.nos || 0; c.contra += +j.placar.eles || 0;
    if (j.placar.nos > j.placar.eles) c.v++; else if (j.placar.nos < j.placar.eles) c.d++; else c.e++;
  }
  c.aproveitamento = c.jogos ? Math.round(((3 * c.v + c.e) / (3 * c.jogos)) * 100) : 0;
  return c;
}

/** Maior valor de um campo das estatísticas: [id, s] ou null. */
export function lider(st, campo) {
  const xs = [...st.entries()].filter(([, s]) => s[campo] > 0).sort((a, b) => b[1][campo] - a[1][campo] || b[1].gols - a[1].gols);
  return xs[0] || null;
}

/**
 * Craque do mês: quem foi craque do jogo mais vezes no mês.
 * Desempate: gols no mês, depois assistências.
 * Devolve [{chave:'2026-05', mes:Date, id, vezes, jogos}] do mês mais recente ao mais antigo.
 */
export function craquesDoMes(t = temporadaVista()) {
  const meses = new Map();
  for (const j of encerrados(t)) {
    const d = new Date(j.data); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!meses.has(k)) meses.set(k, { jogos: [], data: new Date(d.getFullYear(), d.getMonth(), 1) });
    meses.get(k).jogos.push(j);
  }
  const out = [];
  for (const [k, { jogos: js, data }] of meses) {
    const cont = new Map();
    const conta = (id) => { if (!cont.has(id)) cont.set(id, { vezes: 0, gols: 0, assist: 0 }); return cont.get(id); };
    for (const j of js) {
      if (j.craque?.vencedor) conta(j.craque.vencedor).vezes++;
      for (const g of j.gols || []) { if (g.autor && cont.has(g.autor)) cont.get(g.autor).gols++; if (g.assist && cont.has(g.assist)) cont.get(g.assist).assist++; }
    }
    const ord = [...cont.entries()].sort((a, b) => b[1].vezes - a[1].vezes || b[1].gols - a[1].gols || b[1].assist - a[1].assist);
    if (ord.length) out.push({ chave: k, mes: data, id: ord[0][0], vezes: ord[0][1].vezes, jogos: js.length });
  }
  return out.sort((a, b) => b.chave.localeCompare(a.chave));
}

/** Retrospecto contra um adversário (nome comparado sem acento e sem maiúsculas). */
const normal = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
export function confrontos(adversario, exceto = null) {
  const alvo = normal(adversario);
  const js = encerrados().filter((j) => j.id !== exceto && j.placar && normal(j.adversario) === alvo);
  const r = { jogos: js, v: 0, e: 0, d: 0, pro: 0, contra: 0 };
  for (const j of js) {
    r.pro += +j.placar.nos || 0; r.contra += +j.placar.eles || 0;
    if (j.placar.nos > j.placar.eles) r.v++; else if (j.placar.nos < j.placar.eles) r.d++; else r.e++;
  }
  return r;
}
