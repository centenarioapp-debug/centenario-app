// Estado compartilhado do app e consultas prontas para as telas.
export const S = {
  user: null,        // usuário do Google
  eu: null,          // documento em membros/{uid}
  membros: new Map(),
  jogos: [],         // ordenados por data
  midias: [],        // mais recentes primeiro
  presenca: new Map(), // jogoId -> Map(uid -> {resposta})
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

const SEIS_HORAS = 6 * 3600e3;
export const proximos = () => S.jogos.filter((j) => j.status !== 'encerrado' && j.data > Date.now() - SEIS_HORAS);
export const encerrados = () => S.jogos.filter((j) => j.status === 'encerrado').sort((a, b) => b.data - a.data);
export const proximoJogo = () => proximos()[0] || null;
export const ultimoJogo = () => encerrados()[0] || null;

export function contagem(jogoId) {
  const p = S.presenca.get(jogoId) || new Map();
  const c = { vou: [], talvez: [], nao: [] };
  for (const [id, r] of p) if (c[r.resposta] && membro(id)) c[r.resposta].push(id);
  const responderam = new Set(p.keys());
  c.sem = jogadores().map((m) => m.id).filter((id) => !responderam.has(id));
  return c;
}
export const minhaResposta = (jogoId) => S.presenca.get(jogoId)?.get(S.user?.uid)?.resposta || null;

export const midiasDoJogo = (jogoId) => S.midias.filter((m) => m.jogoId === jogoId);

/** Votação do craque aberta para este jogo? */
export const votacaoAberta = (j) => !!(j?.craque && j.craque.fechaEm > Date.now());
export const possoVotar = (j) => votacaoAberta(j) && (j.jogaram || []).includes(S.user?.uid);

export function estatisticas() {
  const st = new Map();
  const de = (id) => { if (!st.has(id)) st.set(id, { jogos: 0, gols: 0, craque: 0, convocado: 0, foi: 0 }); return st.get(id); };
  for (const j of encerrados()) {
    for (const id of j.jogaram || []) de(id).jogos++;
    for (const g of j.gols || []) if (g.autor) de(g.autor).gols++;
    if (j.craque?.vencedor) de(j.craque.vencedor).craque++;
  }
  return st;
}

export function campanha() {
  const c = { jogos: 0, v: 0, e: 0, d: 0 };
  for (const j of encerrados()) {
    if (!j.placar) continue;
    c.jogos++;
    if (j.placar.nos > j.placar.eles) c.v++; else if (j.placar.nos < j.placar.eles) c.d++; else c.e++;
  }
  return c;
}
