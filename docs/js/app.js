// Ponto de entrada: login, assinaturas em tempo real, rotas e menu.
import { iniciar, db, modoDemo } from './store.js?v=14';
import { S, definirRender, atualizar, ir, souAdmin, proximos } from './state.js?v=14';
import { e, ic, aviso } from './util.js?v=14';
import * as M from './views-main.js?v=14';
import * as G from './views-media.js?v=14';
import * as T from './views-time.js?v=14';
import * as A from './views-admin.js?v=14';

const raiz = document.getElementById('app');

/* ---------- Rotas ---------- */
const ROTAS = [
  [/^\/?$|^\/inicio$/, () => (souAdmin() ? M.inicioTecnico() : M.inicio()), 'inicio'],
  [/^\/jogos$/, () => M.jogos(), 'jogos'],
  [/^\/jogo\/([\w-]+)$/, (id) => M.detalhe(id), 'jogos'],
  [/^\/craque\/([\w-]+)$/, (id) => M.craque(id), 'jogos'],
  [/^\/ranking$/, () => M.ranking(), 'elenco'],
  [/^\/temporadas$/, () => M.comparar(), 'jogos'],
  [/^\/galeria$/, () => G.galeria(), 'galeria'],
  [/^\/galeria\/([\w-]+)$/, (id) => G.galeria(id), 'galeria'],
  [/^\/midia\/([\w-]+)$/, (id) => G.visualizador(id), null],
  [/^\/elenco$/, () => T.elenco(), 'elenco'],
  [/^\/perfil$/, () => T.perfil(), 'elenco'],
  [/^\/perfil\/([\w-]+)$/, (id) => T.perfil(id), 'elenco'],
  [/^\/escalacao$/, () => T.escalacao(), 'escalacao'],
  [/^\/escalacao\/([\w-]+)$/, (id) => T.escalacao(id), 'escalacao'],
  [/^\/admin\/jogo\/novo$/, () => A.formJogo(null), null, true],
  [/^\/admin\/jogo\/([\w-]+)$/, (id) => A.formJogo(id), null, true],
  [/^\/admin\/resultado\/([\w-]+)$/, (id) => A.formResultado(id), null, true],
  [/^\/admin\/escalacao\/([\w-]+)$/, (id) => A.montarEscalacao(id), null, true],
  [/^\/admin\/convites$/, () => A.convites(), null, true],
  [/^\/admin\/temporadas$/, () => A.temporadas(), null, true],
  [/^\/admin\/membros$/, () => A.membros(), null, true]
];

const MENU = [
  ['inicio', '/inicio', 'Início', ic.casa],
  ['jogos', '/jogos', 'Jogos', ic.cal],
  ['galeria', '/galeria', 'Galeria', ic.foto],
  ['elenco', '/elenco', 'Elenco', ic.time],
  ['escalacao', '/escalacao', 'Escalação', ic.campo]
];

const menu = (ativo) => `<nav class="menu" aria-label="Menu">${MENU.map(([k, href, txt, i]) =>
  `<a href="#${href}"${k === ativo ? ' aria-current="page"' : ''}>${i()}${txt}</a>`).join('')}</nav>`;

const faixaDemo = () => modoDemo ? `<div class="faixa-demo"><span>Modo demonstração · nada é salvo</span>${S.eu ? `<button type="button" data-demo-papel>Ver como ${souAdmin() ? 'jogador' : 'técnico'}</button>` : ''}</div>` : '';

let rotaAtual = null, telaAtual = null, esperaDesde = 0;

function render() {
  const foco = document.activeElement;
  // Não redesenha um formulário enquanto a pessoa digita.
  if (telaAtual?.fixa && rotaAtual === location.hash && foco && raiz.contains(foco) && /INPUT|TEXTAREA|SELECT/.test(foco.tagName)) return;

  if (S.erro) { raiz.innerHTML = `<div class="tela sem-nav"><div class="conteudo"><div class="vazio"><b>Algo deu errado</b>${e(S.erro)}</div></div></div>`; return; }
  if (S.user === undefined) return; // ainda verificando login
  if (!S.user || !S.eu) { telaAtual = M.entrada(); pinta(telaAtual, null); return; }
  if (!S.pronto.membros || !S.pronto.jogos) {
    if (!esperaDesde) { esperaDesde = Date.now(); setTimeout(atualizar, 9000); }
    const demorou = Date.now() - esperaDesde > 8000 || S.erroDados;
    raiz.innerHTML = `<div class="splash"><div class="splash-escudo"></div><p>Carregando o time…</p>
      ${demorou ? `<p style="max-width:300px;text-align:center;font-size:14px;opacity:.85;margin:0 20px">${S.erroDados ? 'Erro: ' + e(S.erroDados) : 'Está demorando mais que o normal. Confira a internet.'}</p>
      <button type="button" class="btn claro" data-recarregar style="margin-top:6px">Tentar de novo</button>
      <button type="button" class="btn" style="background:none;color:#fff;min-height:40px;font-weight:500" data-sair-splash>Sair da conta</button>` : ''}</div>`;
    const rec = raiz.querySelector('[data-recarregar]'); if (rec) rec.onclick = () => location.reload();
    const sai = raiz.querySelector('[data-sair-splash]'); if (sai) sai.onclick = () => db.sair();
    return;
  }
  esperaDesde = 0;

  const caminho = location.hash.replace(/^#/, '') || '/inicio';
  for (const [re, fn, aba, soAdmin] of ROTAS) {
    const m = caminho.match(re);
    if (!m) continue;
    if (soAdmin && !souAdmin()) { ir('/inicio'); return; }
    telaAtual = fn(...m.slice(1));
    pinta(telaAtual, aba);
    rotaAtual = location.hash;
    return;
  }
  ir('/inicio');
}

function pinta(tela, aba) {
  const rolagem = rotaAtual === location.hash ? window.scrollY : 0;
  raiz.innerHTML = faixaDemo() + tela.html + (aba ? menu(aba) : '');
  tela.ligar?.(raiz);
  if (rolagem) window.scrollTo(0, rolagem);
  const demo = raiz.querySelector('[data-demo-papel]');
  if (demo) demo.onclick = async () => {
    await db.upd(`membros/${S.user.uid}`, { papel: souAdmin() ? 'jogador' : 'tecnico' });
    aviso(souAdmin() ? 'Vendo como jogador' : 'Vendo como técnico');
  };
}

addEventListener('hashchange', () => { telaAtual = null; window.scrollTo(0, 0); atualizar(); });
definirRender(render);

/* ---------- Assinaturas em tempo real ---------- */
let desligar = [];
const presencaAssinada = new Map();

function assinarPresencas() {
  const ids = new Set(proximos().map((j) => j.id));
  const rota = location.hash.match(/\/(?:jogo|escalacao|admin\/escalacao|admin\/resultado)\/([\w-]+)/);
  if (rota) ids.add(rota[1]);
  for (const [id, off] of presencaAssinada) if (!ids.has(id)) { off(); presencaAssinada.delete(id); S.presenca.delete(id); }
  for (const id of ids) {
    if (presencaAssinada.has(id)) continue;
    presencaAssinada.set(id, db.watchCol(`jogos/${id}/presenca`, {}, (docs) => {
      S.presenca.set(id, new Map(docs.map((d) => [d.id, d])));
      atualizar();
    }, () => {}));
  }
}
addEventListener('hashchange', () => S.eu && assinarPresencas());

function assinarTudo() {
  if (desligar.length) return;
  const falha = (err) => {
    console.error(err);
    S.erroDados = err?.code === 'permission-denied' ? 'o banco recusou o acesso (regras do Firestore ou conta fora do elenco)' : (err?.code || err?.message || 'sem conexão com o banco');
    aviso('Sem conexão com o banco.'); atualizar();
  };
  desligar.push(db.watchCol('membros', {}, (docs) => {
    S.membros = new Map(docs.map((d) => [d.id, d])); S.pronto.membros = true; atualizar();
  }, falha));
  desligar.push(db.watchCol('jogos', { order: ['data', 'asc'] }, (docs) => {
    S.jogos = docs; S.pronto.jogos = true; assinarPresencas(); atualizar();
  }, falha));
  desligar.push(db.watchCol('temporadas', {}, (docs) => { S.temporadas = docs; atualizar(); }, () => {}));
  desligar.push(db.watchCol('midias', { order: ['criadoEm', 'desc'], limit: 600 }, (docs) => {
    S.midias = docs; S.pronto.midias = true; atualizar();
  }, falha));
}

function desligarTudo() {
  desligar.forEach((f) => f()); desligar = [];
  presencaAssinada.forEach((f) => f()); presencaAssinada.clear();
  S.membros = new Map(); S.jogos = []; S.midias = []; S.presenca = new Map(); S.temporadas = []; S.temporadaSel = null;
  S.pronto = { membros: false, jogos: false, midias: false };
}

/* ---------- Imagens do Drive: tenta o endereço reserva e, se ainda falhar, avisa que está processando ---------- */
document.addEventListener('error', (ev) => {
  const img = ev.target;
  if (!(img instanceof HTMLImageElement)) return;
  const m = img.src.match(/lh3\.googleusercontent\.com\/d\/([^=?/]+)=w(\d+)/);
  if (m && !img.dataset.tentou) { img.dataset.tentou = '1'; img.src = `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${m[2]}`; return; }
  if (/drive\.google\.com\/thumbnail/.test(img.src) && !img.dataset.falhou) {
    img.dataset.falhou = '1';
    const aviso = document.createElement('span');
    aviso.textContent = 'O Drive ainda está preparando esta imagem. Abra de novo em 1 minuto.';
    aviso.style.cssText = 'display:flex;align-items:center;justify-content:center;text-align:center;padding:12px;font-size:13px;color:#cfe6d6;background:#173521;width:100%;height:100%;min-height:90px;border-radius:12px';
    img.replaceWith(aviso);
  }
}, true);

/* ---------- Início ---------- */
// Qualquer erro inesperado aparece na tela (em vez de travar no "Carregando").
addEventListener('error', (ev) => { if (!S.pronto.jogos) { S.erroDados = ev.message || 'erro no app'; atualizar(); } });
addEventListener('unhandledrejection', (ev) => { if (!S.pronto.jogos) { S.erroDados = ev.reason?.code || ev.reason?.message || 'erro no app'; atualizar(); } });
S.user = undefined;
(async () => {
  try {
    await iniciar();
  } catch (err) {
    console.error(err);
    S.erro = 'Não foi possível carregar o Firebase. Confira a internet e o arquivo config.js.';
    render();
    return;
  }
  let offEu = null;
  db.onUser((u) => {
    S.user = u;
    offEu?.(); offEu = null;
    if (!u) { S.eu = null; desligarTudo(); M.reiniciarEntrada(); atualizar(); return; }
    offEu = db.watchDoc(`membros/${u.uid}`, (m) => {
      S.eu = m && m.ativo !== false ? m : null;
      if (S.eu) sessionStorage.removeItem('convite');
      if (S.eu) assinarTudo(); else desligarTudo();
      atualizar();
    }, () => { S.eu = null; atualizar(); });
  });
})();
