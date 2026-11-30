// Telas: entrada, início (jogador e técnico), jogos, detalhe do jogo, craque do jogo e ranking.
import { db } from './store.js?v=14';
import {
  S, atualizar, ir, souAdmin, membro, nome, jogo, jogadores, proximos, encerrados, proximoJogo, ultimoJogo,
  contagem, minhaResposta, midiasDoJogo, votacaoAberta, possoVotar, estatisticas, campanha,
  temporadaAtiva, temporadaVista, listaTemporadas, temporadaDe, posicaoEspera, lider, craquesDoMes, confrontos
} from './state.js?v=14';
import { e, ic, escudo, camisa, dataLonga, dataCurta, hora, dia, mes, diaSemanaC, emQuanto, prazo, hojeTexto, resultado, titulo, plural, aviso, PAPEIS } from './util.js?v=14';
import { miniatura } from './media.js?v=14';
import { APPS_SCRIPT_URL } from './config.js?v=14';
import { cardJogo, compartilharImagem, baixarImagem, linkWhatsApp } from './share.js?v=14';

const voltar = (href, txt) => `<a class="voltar" href="#${href}">${ic.voltar()}${e(txt)}</a>`;
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeMes = (d) => MESES_LONGOS[d.getMonth()];

/* ---------- Seletor de temporada (Jogos, Ranking, Elenco, Perfil) ---------- */
export function chipsTemporada() {
  const ts = listaTemporadas();
  if (ts.length < 2) return '';
  const v = temporadaVista();
  return `<div class="chips" role="group" aria-label="Temporada">${ts.map((t) => `<button type="button" class="chip" aria-pressed="${t.id === v}" data-temporada="${e(t.id)}">${e(t.id)}${t.status === 'ativa' ? ' · atual' : ''}</button>`).join('')}</div>`;
}
export const ligarTemporada = (r) => r.querySelectorAll('[data-temporada]').forEach((b) => (b.onclick = () => {
  S.temporadaSel = b.dataset.temporada === temporadaAtiva() ? null : b.dataset.temporada; atualizar();
}));
const urlApp = () => location.origin + location.pathname;

/* ================= Entrada ================= */
const ent = { etapa: 1, modo: 'entrar', codigo: sessionStorage.getItem('convite') || '', email: '', nome: '', erro: '', ok: '', ocupado: false, tentou: false };

/** Volta a tela de entrada ao começo (ao sair da conta). */
export function reiniciarEntrada() {
  Object.assign(ent, { etapa: 1, modo: 'entrar', codigo: sessionStorage.getItem('convite') || '', erro: '', ok: '', ocupado: false, tentou: false });
}

async function entrarNoTime() {
  const codigo = ent.codigo.trim().toUpperCase();
  if (!codigo) { ent.erro = 'Digite o código de convite.'; ent.etapa = 1; atualizar(); return; }
  ent.ocupado = true; ent.erro = ''; atualizar();
  try {
    const c = await db.get(`convites/${codigo}`);
    if (!c || c.ativo !== true) throw new Error('Código inválido ou desativado. Confira com o técnico.');
    await db.set(`membros/${S.user.uid}`, {
      nome: (S.user.nome || ent.nome || (S.user.email || 'Jogador').split('@')[0]).slice(0, 30), foto: S.user.foto || '', numero: null, posicao: null,
      papel: c.papel, codigo, criadoEm: Date.now(), ativo: true
    });
    sessionStorage.removeItem('convite');
    location.hash = '/perfil';
    aviso(`Bem-vindo à Família Centenário! Entrou como ${PAPEIS[c.papel].toLowerCase()}.`);
  } catch (err) {
    ent.erro = err?.code === 'permission-denied'
      ? 'O banco recusou o acesso: as regras do Firestore não foram publicadas (Firestore → Regras → Publicar).'
      : (err.message || 'Não deu para entrar. Tente de novo.');
    ent.etapa = 1;
  }
  ent.ocupado = false; atualizar();
}

export function entrada() {
  // Já entrou na conta, mas ainda não é do elenco: usa o código guardado.
  if (S.user && !S.eu && ent.codigo && !ent.tentou && !ent.ocupado) { ent.tentou = true; queueMicrotask(entrarNoTime); }
  const logado = !!S.user;
  if (!ent.erro && db.erroLogin?.()) ent.erro = db.erroLogin();
  const erro = ent.erro ? `<p role="alert" style="margin:0;color:var(--der-ink);font-size:14px">${e(ent.erro)}</p>` : '';
  const ok = ent.ok ? `<p role="status" style="margin:0;color:var(--verde);font-size:14px">${e(ent.ok)}</p>` : '';
  const link = (attr, txt, cor = 'var(--mute)') => `<button type="button" class="btn bloco" style="background:none;color:${cor};min-height:44px" ${attr}>${txt}</button>`;
  let painel;
  if (ent.ocupado) {
    painel = `<h2 style="margin:0;color:var(--verde2)">Entrando…</h2><p class="mute" style="margin:0">Um instante.</p>`;
  } else if (!logado && ent.etapa === 'metodo') {
    painel = `<h2 style="margin:0;font-size:20px;color:var(--verde2)">${ent.codigo ? 'Agora entre com sua conta' : 'Entrar'}</h2>
      <p class="mute" style="margin:0;font-size:14px">Use sempre o mesmo jeito de entrar. Google e e-mail viram contas diferentes.</p>
      <button class="btn bloco sec" data-google>${ic.time(20)} Entrar com Google</button>
      <button class="btn bloco sec" data-ir-email>${ic.convite(20)} Entrar com e-mail e senha</button>
      ${erro}${link('data-voltar', ent.codigo ? 'Usar outro código' : 'Tenho um código de convite')}`;
  } else if (!logado && ent.etapa === 'email') {
    const criar = ent.modo === 'criar';
    painel = `<h2 style="margin:0;font-size:20px;color:var(--verde2)">${criar ? 'Criar conta' : 'Entrar com e-mail'}</h2>
      ${criar ? `<label class="campo">Seu nome<input data-nome autocomplete="name" maxlength="30" value="${e(ent.nome || '')}" placeholder="Como o time te chama"></label>` : ''}
      <label class="campo">E-mail<input data-email type="email" inputmode="email" autocomplete="email" value="${e(ent.email || '')}" placeholder="voce@exemplo.com"></label>
      <label class="campo">Senha ${criar ? '<small>(mínimo 6 caracteres)</small>' : ''}<input data-senha type="password" autocomplete="${criar ? 'new-password' : 'current-password'}" minlength="6"></label>
      ${erro}${ok}
      <button class="btn bloco" type="submit" data-email-ok>${criar ? 'Criar conta e entrar' : 'Entrar'}</button>
      ${criar ? link('data-modo="entrar"', 'Já tenho conta', 'var(--verde2)') : `<div class="trio">${link('data-modo="criar"', 'Criar conta', 'var(--verde2)')}${link('data-esqueci', 'Esqueci a senha')}</div>`}
      ${link('data-ir-metodo', 'Voltar')}`;
  } else {
    painel = `<h2 style="margin:0;font-size:20px;color:var(--verde2)">${logado ? 'Falta o código do time' : 'Entrar no time'}</h2>
      <label class="campo">Código de convite
        <input class="codigo" data-cod value="${e(ent.codigo)}" placeholder="Ex.: CENT-JOGA" autocomplete="off" autocapitalize="characters" maxlength="24">
      </label>
      ${erro}
      <p class="mute" style="margin:0;font-size:12.5px">${logado ? `Você entrou como ${e(S.user.email || S.user.nome)}, mas essa conta ainda não está no elenco. Se você já é do time, talvez tenha entrado com outro e-mail ou outro jeito (Google x e-mail).` : 'Peça o código ao técnico. Ele define se você entra como jogador, técnico ou diretoria. Só precisa dele na primeira vez.'}</p>
      <button class="btn bloco" type="submit" data-continuar>Continuar</button>
      ${logado ? link('data-sair', 'Sair e entrar com outra conta') : link('data-ja', 'Já sou do time · entrar', 'var(--verde2)')}`;
  }
  return {
    fixa: true,
    html: `<div class="entrada"><div class="faixa3"></div>
      <div class="marca"><img src="img/escudo.png" alt="Escudo do Centenário F.C." width="190" height="184" style="filter:drop-shadow(0 10px 18px rgba(0,0,0,.35))"><h1>FAMÍLIA CENTENÁRIO</h1><p style="margin:0;opacity:.85">App dos jogadores · desde 1964</p></div>
      <form class="painel" novalidate>${painel}</form></div>`,
    ligar(r) {
      const f = r.querySelector('form');
      const q = (sel) => r.querySelector(sel);
      const em = (sel, fn) => { const el = q(sel); if (el) el.onclick = fn; };
      const mudar = (dados) => { Object.assign(ent, { erro: '', ok: '' }, dados); atualizar(); };
      const cod = q('[data-cod]');
      if (cod) cod.oninput = () => { ent.codigo = cod.value.toUpperCase(); };
      ['email', 'nome'].forEach((k) => { const el = q(`[data-${k}]`); if (el) el.oninput = () => (ent[k] = el.value); });

      const continuar = () => {
        ent.codigo = (cod?.value || '').trim().toUpperCase();
        if (!ent.codigo) { mudar({ erro: 'Digite o código de convite.' }); return; }
        sessionStorage.setItem('convite', ent.codigo);
        if (S.user) entrarNoTime(); else mudar({ etapa: 'metodo' });
      };
      const entrarEmail = async () => {
        const email = (q('[data-email]')?.value || '').trim(), senha = q('[data-senha]')?.value || '';
        ent.email = email;
        ent.ocupado = true; ent.erro = ''; atualizar();
        try {
          if (ent.modo === 'criar') await db.criarConta(email, senha, (ent.nome || '').trim().slice(0, 30));
          else await db.entrarEmail(email, senha);
          ent.ocupado = false;
        } catch (err) { ent.ocupado = false; mudar({ erro: err.message }); }
      };
      f.onsubmit = (ev) => { ev.preventDefault(); if (q('[data-continuar]')) continuar(); else if (q('[data-email-ok]')) entrarEmail(); };
      em('[data-google]', async () => { try { await db.entrar(); } catch (err) { mudar({ erro: err.message || 'Login com Google cancelado ou bloqueado.' }); } });
      em('[data-ir-email]', () => mudar({ etapa: 'email', modo: ent.codigo ? 'criar' : 'entrar' }));
      em('[data-ir-metodo]', () => mudar({ etapa: 'metodo' }));
      em('[data-voltar]', () => mudar({ etapa: 1 }));
      em('[data-ja]', () => mudar({ etapa: 'metodo' }));
      r.querySelectorAll('[data-modo]').forEach((b) => (b.onclick = () => mudar({ modo: b.dataset.modo })));
      em('[data-esqueci]', async () => {
        const email = (q('[data-email]')?.value || '').trim();
        if (!email) { mudar({ erro: 'Digite seu e-mail e toque em "Esqueci a senha" de novo.' }); return; }
        try { await db.esqueciSenha(email); mudar({ ok: `Mandamos um link para ${email} criar uma senha nova. Olhe também o spam.` }); }
        catch (err) { mudar({ erro: err.message }); }
      });
      em('[data-sair]', () => { ent.tentou = false; db.sair(); });
    }
  };
}

/* ================= Presença ================= */
async function responder(jogoId, resposta) {
  if (minhaResposta(jogoId) === resposta) return; // tocar de novo não tira o lugar na fila
  const c = contagem(jogoId);
  const lotado = resposta === 'vou' && c.vagas > 0 && c.vou.length >= c.vagas;
  try {
    await db.set(`jogos/${jogoId}/presenca/${S.user.uid}`, { resposta, em: Date.now() });
    aviso(lotado ? `Vagas completas: você é o ${c.espera.length + 1}º da lista de espera.` : resposta === 'vou' ? 'Presença confirmada. Bom jogo!' : resposta === 'talvez' ? 'Marcado como talvez.' : 'Ok, você não vai.');
  } catch { aviso('Não deu para salvar. Confira a internet.'); }
}

const botoesPresenca = (j) => {
  const r = minhaResposta(j.id);
  const b = (k, t) => `<button type="button" class="btn resp ${k}" aria-pressed="${r === k}" data-resp="${k}" data-jogo="${e(j.id)}">${t}</button>`;
  const c = contagem(j.id);
  const pos = posicaoEspera(j.id);
  const lotado = c.vagas > 0 && c.vou.length >= c.vagas;
  let nota = '';
  if (pos) nota = `<p class="peq" style="margin:8px 0 0;color:var(--lar-ink)"><b>Você é o ${pos}º da lista de espera.</b> Se alguém desistir, você entra sozinho.</p>`;
  else if (lotado && r !== 'vou') nota = `<p class="mute peq" style="margin:8px 0 0">As ${c.vagas} vagas estão completas. Quem tocar em Vou agora entra na lista de espera.</p>`;
  return `<div class="trio">${b('vou', lotado && r !== 'vou' ? 'Espera' : 'Vou')}${b('talvez', 'Talvez')}${b('nao', 'Não vou')}</div>${nota}`;
};
const ligarPresenca = (r) => r.querySelectorAll('[data-resp]').forEach((b) => (b.onclick = () => responder(b.dataset.jogo, b.dataset.resp)));

function rostos(ids, max = 5) {
  const vis = ids.slice(0, max).map((id) => camisa(membro(id))).join('');
  const resto = ids.length - max;
  return `<div class="rostos">${vis}${resto > 0 ? `<span class="num mais">+${resto}</span>` : ''}</div>`;
}

function cardProximo(j, { compacto = false } = {}) {
  const c = contagem(j.id);
  const goleiro = c.vou.some((id) => membro(id)?.posicao === 'GOL');
  const [esq, dir] = j.mandante !== false ? ['Centenário', j.adversario] : [j.adversario, 'Centenário'];
  return `<section class="card elevado" aria-label="Próximo jogo">
    <div class="card-topo"><span class="pill ok">Próximo jogo · ${e(j.tipo || 'Jogo')}</span><span class="mute peq">${emQuanto(j.data)}</span></div>
    <div class="confronto"><div><div class="time" style="color:var(--verde2)">${e(esq)}</div><div class="mute peq">${j.mandante !== false ? 'mandante' : 'visitante'}</div></div>
      <div class="x">x</div><div><div class="time">${e(dir)}</div><div class="mute peq">${j.mandante !== false ? 'visitante' : 'mandante'}</div></div></div>
    <div class="infos">
      <div class="info-linha">${ic.cal(16)}${dataLonga(j.data)}</div>
      <div class="info-linha">${ic.pin()}${j.mapa && /^https:\/\//.test(j.mapa) ? `<a href="${e(j.mapa)}" target="_blank" rel="noopener">${e(j.local || 'Local')} · abrir no mapa</a>` : e(j.local || 'Local a definir')}</div>
    </div>
    ${c.vou.length ? `<a class="quem-vai" href="#/jogo/${e(j.id)}">${rostos(c.vou)}<span class="mute peq" style="flex:1">${goleiro ? 'Goleiro confirmado' : '<b style="color:var(--der-ink)">Sem goleiro ainda</b>'} · <b style="color:var(--verde2)">ver lista</b></span></a>` : ''}
    ${compacto ? '' : `<p style="margin:14px 0 8px;font-weight:700">Você vai?</p>${botoesPresenca(j)}`}
  </section>`;
}

function kpisPresenca(j) {
  const c = contagem(j.id);
  return `<section class="kpis" aria-label="Presença">
    <div class="kpi"><span>Confirmados</span><b style="color:var(--verde)">${c.vou.length}${c.vagas ? `<small style="font-size:15px">/${c.vagas}</small>` : ''}</b><small>${c.vagas ? 'vagas' : 'mínimo 11'}</small></div>
    ${c.vagas ? `<div class="kpi"><span>Espera</span><b style="color:var(--lar)">${c.espera.length}</b><small>na fila</small></div>`
      : `<div class="kpi"><span>Talvez</span><b style="color:var(--lar)">${c.talvez.length}</b><small>a confirmar</small></div>`}
    <div class="kpi"><span>Não vão</span><b style="color:var(--cinza)">${c.nao.length}</b><small>de ${jogadores().length} no elenco</small></div>
  </section>`;
}

function cardCraque(j) {
  if (!j) return '';
  if (possoVotar(j)) {
    return `<section class="card verde destaque-craque"><div class="trofeu">${ic.trofeu(24)}</div>
      <div style="flex:1"><b style="display:block">Craque do jogo · ${e(titulo(j).replace('Centenário ', '').replace(' Centenário', ''))}</b>
      <span style="font-size:12.5px;opacity:.85">Votação aberta até ${prazo(j.craque.fechaEm)}</span></div>
      <a class="btn claro peq" href="#/craque/${e(j.id)}">Votar</a></section>`;
  }
  const res = resultado(j);
  return `<a class="card" href="#/jogo/${e(j.id)}" style="text-decoration:none;color:var(--ink)">
    <div class="card-topo"><h2>Último jogo</h2><span class="link-mini">Ver jogo</span></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px">
      <span style="font-size:15px">${e(titulo(j))}</span>${res ? `<span class="pill ${res[1]}">${res[0]}</span>` : ''}</div>
    ${j.craque?.vencedor ? `<p class="mute peq" style="margin:6px 0 0">Craque do jogo: <b style="color:var(--ink)">${e(nome(j.craque.vencedor))}</b></p>` : ''}
  </a>`;
}

function topoInicio(extra = '') {
  return `<header class="topo grande"><div class="ola"><img class="esc-img" src="img/escudo.png" alt="Escudo do Centenário F.C." width="64" height="62"><div style="flex:1;min-width:0"><p class="data">${hojeTexto()}</p>
    <p class="nome">Olá, ${e((S.eu.nome || '').split(' ')[0] || 'craque')}</p>${extra ? `<div style="margin-top:4px">${extra}</div>` : ''}</div>
    <a class="icone-btn" href="#/perfil" aria-label="Meu perfil">${ic.time(22)}</a></div></header>`;
}

export function inicio() {
  const j = proximoJogo();
  const u = ultimoJogo();
  return {
    html: `<div class="tela">${topoInicio()}<main class="conteudo">
      ${j ? cardProximo(j) + kpisPresenca(j) : `<div class="card elevado"><h2>Sem jogo marcado</h2><p class="mute" style="margin:6px 0 0">Quando o técnico marcar o próximo jogo, ele aparece aqui para você confirmar presença.</p></div>`}
      ${u ? cardCraque(u) : ''}
      ${blocoTime()}
      ${blocoDestaques()}
      ${blocoGaleria()}
      ${rodapeMarca()}
    </main></div>`,
    ligar: ligarPresenca
  };
}

export function inicioTecnico() {
  const j = proximoJogo();
  const u = ultimoJogo();
  const semPlacar = S.jogos.filter((x) => x.data < Date.now() - 2 * 3600e3 && !x.placar);
  let blocoJogo = `<div class="card elevado"><h2>Nenhum jogo marcado</h2><p class="mute" style="margin:6px 0 12px">Marque o próximo para o time confirmar presença.</p><a class="btn bloco" href="#/admin/jogo/novo">${ic.mais()} Marcar jogo</a></div>`;
  if (j) {
    const c = contagem(j.id);
    const total = Math.max(1, c.vou.length + c.talvez.length + c.nao.length + c.sem.length);
    const faltam = [...c.sem, ...c.talvez];
    const txt = `Fala, pessoal! Falta confirmar presença para ${titulo(j)} (${dataLonga(j.data)}): ${faltam.map(nome).join(', ')}. Confirma no app: ${urlApp()}`;
    blocoJogo = `<section class="card elevado">
      <div class="card-topo"><h2>${e(j.mandante !== false ? 'x ' + j.adversario : j.adversario + ' x')} · ${diaSemanaC(j.data)} ${dataCurta(j.data)}</h2><a href="#/admin/jogo/${e(j.id)}">Editar</a></div>
      <div class="barra" aria-hidden="true"><i style="width:${c.vou.length / total * 100}%;background:var(--verde)"></i><i style="width:${c.talvez.length / total * 100}%;background:#e9a24a"></i><i style="width:${c.nao.length / total * 100}%;background:#9aa7a0"></i></div>
      <div style="display:flex;justify-content:space-between;font-size:13px;flex-wrap:wrap;gap:4px"><span><b style="color:var(--verde)">${c.vou.length}</b>${c.vagas ? `/${c.vagas}` : ''} vão</span>${c.espera.length ? `<span><b style="color:var(--lar-ink)">${c.espera.length}</b> na espera</span>` : ''}<span><b style="color:var(--lar-ink)">${c.talvez.length}</b> talvez</span><span><b style="color:var(--cinza)">${c.nao.length}</b> não vão</span><span><b>${c.sem.length}</b> sem resposta</span></div>
      ${c.sem.length ? `<p class="mute peq" style="margin:10px 0 0">Sem resposta: ${e(c.sem.map(nome).join(', '))}</p>` : ''}
      ${faltam.length ? `<a class="btn bloco verde" style="margin-top:12px" href="${linkWhatsApp(txt)}" target="_blank" rel="noopener">${ic.zap()} Cobrar no WhatsApp (${faltam.length})</a>` : '<p class="peq" style="margin:10px 0 0;color:var(--verde)">Todo mundo respondeu.</p>'}
    </section>`;
  }
  const atalho = (href, icone, txt) => `<a class="card" href="${href}" style="text-decoration:none;color:var(--ink);min-height:92px;display:flex;flex-direction:column;justify-content:space-between;gap:8px"><span style="color:var(--verm)">${icone}</span><b style="font-size:15px">${txt}</b></a>`;
  const alvoPlacar = semPlacar[semPlacar.length - 1] || u;
  return {
    html: `<div class="tela">${topoInicio(`<span class="pill ouro">${e(PAPEIS[S.eu.papel])}</span>`)}<main class="conteudo">
      ${blocoJogo}
      <section aria-label="Ações do técnico" class="grade-2">
        ${atalho('#/admin/jogo/novo', ic.cal(24), 'Marcar jogo')}
        ${atalho(j ? `#/admin/escalacao/${e(j.id)}` : '#/admin/jogo/novo', ic.campo(24), 'Montar escalação')}
        ${atalho(alvoPlacar ? `#/admin/resultado/${e(alvoPlacar.id)}` : '#/jogos', ic.bola(24), 'Lançar placar e gols')}
        ${atalho('#/admin/convites', ic.convite(24), 'Convites e elenco')}
      </section>
      ${semPlacar.map((x) => `<a class="card" href="#/admin/resultado/${e(x.id)}" style="display:flex;gap:12px;align-items:center;text-decoration:none;color:var(--ink)"><span class="pill esp">Pendente</span><span style="flex:1;font-size:14px">Lançar placar de ${e(titulo(x))} · ${dataCurta(x.data)}</span></a>`).join('')}
      <a class="card destaque-craque" href="#/admin/temporadas" style="color:var(--ink);padding:10px 14px"><span style="color:var(--verm)">${ic.cal(24)}</span><div style="flex:1"><b>Temporada ${e(temporadaAtiva())}</b><div class="mute peq">Criar a próxima, arquivar e comparar</div></div><span class="link-mini">Gerir</span></a>
      ${blocoPrimeirosPassos()}
      ${j ? `<div class="card"><p style="margin:0 0 8px;font-weight:700">Você vai neste jogo?</p>${botoesPresenca(j)}</div>` : ''}
      ${u ? cardCraque(u) : ''}
      ${blocoTime()}
      ${blocoDestaques()}
      ${blocoGaleria()}
      ${rodapeMarca()}
    </main></div>`,
    ligar: ligarPresenca
  };
}

/* ---------- Blocos do Início (preenchem a tela com o que o time tem) ---------- */
function blocoTime() {
  const t = temporadaAtiva();
  const cp = campanha(t);
  const n = jogadores().length;
  return `<section aria-label="O time" class="kpis">
    <a class="kpi" href="#/elenco" style="text-decoration:none;color:inherit"><span>Elenco</span><b style="color:var(--verde2)">${n}</b><small>${n === 1 ? 'jogador' : 'jogadores'}</small></a>
    <a class="kpi" href="#/jogos" style="text-decoration:none;color:inherit"><span>Temporada</span><b style="color:var(--verde2)">${cp.v}-${cp.e}-${cp.d}</b><small>${e(t)} · V-E-D</small></a>
    <a class="kpi" href="#/galeria" style="text-decoration:none;color:inherit"><span>Galeria</span><b style="color:var(--verde2)">${S.midias.length}</b><small>fotos e vídeos</small></a>
  </section>`;
}

function blocoGaleria() {
  const ms = S.midias.slice(0, 6);
  if (!ms.length) {
    return `<a class="card destaque-craque" href="#/galeria" style="color:var(--ink)"><div class="trofeu" style="background:var(--verde-claro);color:var(--verde2)">${ic.foto(24)}</div>
      <div style="flex:1"><b>Galeria do time</b><div class="mute peq">Ainda vazia. Envie as fotos do último jogo.</div></div><span class="link-mini">Enviar</span></a>`;
  }
  return `<section><div class="album-cab"><h2 class="sec-titulo">Últimas da galeria</h2><a class="link-mini" href="#/galeria">Ver tudo</a></div>
    <div class="grade">${ms.map((m) => `<a class="miniatura" href="#/midia/${e(m.id)}"><img loading="lazy" src="${e(miniatura(m, 400))}" alt="${e(m.legenda || 'Mídia do time')}">${m.tipo === 'video' ? '<span class="tag">▶ vídeo</span>' : ''}</a>`).join('')}</div></section>`;
}

function blocoDestaques() {
  const t = temporadaAtiva();
  const st0 = estatisticas(t);
  const craque = lider(st0, 'craque');
  const art = lider(st0, 'gols');
  const mes = craquesDoMes(t)[0];
  if (!craque && !art) return '';
  const item = (rot, id, val) => `<a href="#/perfil/${e(id)}" style="flex:1 1 150px;display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink)">${camisa(membro(id))}<span><span class="mute" style="font-size:12px;display:block">${rot}</span><b>${e(nome(id))}</b> <span class="mute peq">${val}</span></span></a>`;
  return `<section class="card"><div class="card-topo"><h2>Destaques de ${e(t)}</h2><a href="#/ranking">Ranking</a></div>
    <div style="display:flex;gap:12px;margin-top:10px;flex-wrap:wrap">${craque ? item('Craque do jogo', craque[0], plural(craque[1].craque, 'vez', 'vezes')) : ''}${art ? item('Artilheiro', art[0], plural(art[1].gols, 'gol', 'gols')) : ''}${mes ? item(`Craque de ${nomeMes(mes.mes)}`, mes.id, plural(mes.vezes, 'vez', 'vezes')) : ''}</div></section>`;
}

function blocoPrimeirosPassos() {
  const passos = [
    [S.jogos.length > 0, 'Marcar o primeiro jogo', '#/admin/jogo/novo'],
    [jogadores().length > 1, 'Mandar o código de jogador no grupo', '#/admin/convites'],
    [!!APPS_SCRIPT_URL, 'Ligar a galeria no Drive do time', null],
    [S.midias.length > 0, 'Enviar a primeira foto', '#/galeria']
  ];
  const feitos = passos.filter((p) => p[0]).length;
  if (feitos === passos.length) return '';
  return `<section class="card"><div class="card-topo"><h2>Primeiros passos</h2><span class="mute peq">${feitos} de ${passos.length}</span></div>
    <div class="progresso" style="margin:10px 0 6px"><i style="width:${feitos / passos.length * 100}%"></i></div>
    ${passos.map(([ok, txt, href]) => {
      const marca = `<span aria-hidden="true" style="flex:none;width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;${ok ? 'background:var(--verde);color:#fff' : 'border:2px solid var(--line2)'}">${ok ? ic.check(16) : ''}</span>`;
      const corpo = `${marca}<span style="flex:1;${ok ? 'color:var(--mute);text-decoration:line-through' : ''}">${txt}</span>${!ok && href ? '<span class="link-mini">Fazer</span>' : ''}`;
      return !ok && href ? `<a href="${href}" style="display:flex;align-items:center;gap:10px;padding:8px 0;text-decoration:none;color:var(--ink)">${corpo}</a>` : `<div style="display:flex;align-items:center;gap:10px;padding:8px 0">${corpo}</div>`;
    }).join('')}</section>`;
}

const rodapeMarca = () => `<footer style="margin-top:auto;padding:22px 0 8px;display:flex;flex-direction:column;align-items:center;gap:6px;opacity:.75">
  <img src="img/escudo.png" alt="" width="72" height="70" style="filter:grayscale(.2)">
  <span class="oswald" style="font-size:15px;color:var(--verde2)">FAMÍLIA CENTENÁRIO · DESDE 16/02/1964</span></footer>`;

/* ================= Jogos ================= */
let abaJogos = 'todos';
export function jogos() {
  const t = temporadaVista();
  const cp = campanha(t);
  const atual = t === temporadaAtiva();
  // Na temporada atual, os próximos jogos aparecem todos; nas arquivadas, só os dela.
  const prox = atual ? proximos() : proximos().filter((j) => temporadaDe(j) === t);
  const enc = encerrados(t);
  const lista = abaJogos === 'prox' ? prox : abaJogos === 'res' ? enc : [...prox, ...enc];
  const chip = (k, t) => `<button class="chip" aria-pressed="${abaJogos === k}" data-aba="${k}">${t}</button>`;
  const linha = (j) => {
    const res = resultado(j);
    let lado;
    if (res) lado = `<span class="pill ${res[1]}">${res[0]}</span>`;
    else { const c = contagem(j.id); lado = `<span class="pill pend">${S.presenca.has(j.id) ? `${c.vou.length} vão` : 'presença'}</span>`; }
    const cont = new Map();
    (j.gols || []).filter((g) => g.autor).forEach((g) => cont.set(nome(g.autor), (cont.get(nome(g.autor)) || 0) + 1));
    const gols = [...cont].map(([n, q]) => (q > 1 ? `${n} (${q})` : n));
    const n = midiasDoJogo(j.id).length;
    const info = res ? [gols.length ? gols.join(', ') : 'sem gols nossos', n ? plural(n, 'mídia', 'mídias') : ''].filter(Boolean).join(' · ')
      : `${e(j.tipo || 'Jogo')} · ${hora(j.data)} · ${e(j.local || '')}`;
    return `<a class="card linha-jogo" href="#/jogo/${e(j.id)}"><div class="dia"><b>${dia(j.data)}</b><span>${mes(j.data)}</span></div>
      <div class="meio"><b>${e(titulo(j))}</b><span>${res ? e(info) : info}</span></div>${lado}</a>`;
  };
  return {
    html: `<div class="tela"><header class="topo"><div class="topo-linha"><div><h1>Jogos</h1><p class="sub">Temporada ${e(t)}${atual ? '' : ' · arquivo'}</p></div>
      ${souAdmin() ? `<a class="btn peq" href="#/admin/jogo/novo">${ic.mais(18)} Jogo</a>` : ''}</div>
      <div class="kpis-topo"><div><b>${cp.jogos}</b><span>jogos</span></div><div><b>${cp.v}</b><span>vitórias</span></div><div><b>${cp.e}</b><span>empates</span></div><div><b>${cp.d}</b><span>derrotas</span></div></div></header>
      <main class="conteudo">${chipsTemporada()}<div class="chips">${chip('todos', `Todos ${prox.length + enc.length}`)}${chip('prox', `Próximos ${prox.length}`)}${chip('res', `Resultados ${enc.length}`)}</div>
      ${lista.length ? lista.map(linha).join('') : '<div class="vazio"><b>Nenhum jogo aqui</b>Os jogos marcados pelo técnico aparecem nesta lista.</div>'}
      <a class="btn sec bloco" href="#/temporadas">${ic.cal(20)} Comparar temporadas</a>
      </main></div>`,
    ligar(r) { ligarTemporada(r); r.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => { abaJogos = b.dataset.aba; atualizar(); })); }
  };
}

/* ================= Detalhe do jogo ================= */
export function detalhe(id) {
  const j = jogo(id);
  if (!j) return naoEncontrado('/jogos', 'Jogos');
  const res = resultado(j);
  const futuro = !j.placar && j.status !== 'encerrado';
  const [esq, dir] = j.mandante !== false ? ['Centenário', j.adversario] : [j.adversario, 'Centenário'];
  const [pe, pd] = j.placar ? (j.mandante !== false ? [j.placar.nos, j.placar.eles] : [j.placar.eles, j.placar.nos]) : [];
  const fotos = midiasDoJogo(j.id);
  let corpo = '';
  if (futuro) {
    const c = contagem(j.id);
    const grupo = (t, ids, cls = '') => ids.length ? `<div><p class="peq" style="margin:10px 0 4px;font-weight:700">${t} · ${ids.length}</p><div class="etiquetas">${ids.map((x) => `<span class="etq ${cls}">${e(membro(x)?.numero ?? '')} ${e(nome(x))}</span>`).join('')}</div></div>` : '';
    corpo = `<section class="card"><h2>Você vai?</h2><div style="margin-top:10px">${botoesPresenca(j)}</div></section>
      <section class="card"><div class="card-topo"><h2>Presença</h2><span class="mute peq">${c.vou.length} confirmados</span></div>
      ${grupo(c.vagas ? `Confirmados (${c.vagas} vagas)` : 'Vão', c.vou, 'verde')}${c.espera.length ? `<div><p class="peq" style="margin:10px 0 4px;font-weight:700">Lista de espera · ${c.espera.length}</p><div class="etiquetas">${c.espera.map((x, i) => `<span class="etq">${i + 1}º ${e(nome(x))}</span>`).join('')}</div></div>` : ''}${grupo('Talvez', c.talvez)}${grupo('Não vão', c.nao)}${grupo('Sem resposta', c.sem)}</section>
      ${j.escalacao?.publicada ? `<a class="card destaque-craque" href="#/escalacao/${e(j.id)}" style="color:var(--ink)"><span style="color:var(--verm)">${ic.campo(26)}</span><div style="flex:1"><b>Escalação publicada</b><div class="mute peq">${e(j.escalacao.esquema)}</div></div><span class="link-mini">Ver</span></a>` : ''}`;
  } else {
    const gols = (j.gols || []).slice().sort((a, b) => (a.min ?? 0) - (b.min ?? 0));
    corpo = `<section class="card"><h2>Gols</h2>${gols.length ? gols.map((g) => `<div class="gol-lin"><b>${g.min != null ? e(g.min) + "'" : '–'}</b><span>${g.autor ? e(nome(g.autor)) + (g.assist ? ` <span class="mute">· assist. ${e(nome(g.assist))}</span>` : '') : '<span class="mute">Gol do adversário</span>'}</span></div>`).join('') : '<p class="mute peq" style="margin:6px 0 0">Nenhum gol lançado.</p>'}</section>
      ${j.craque ? `<a class="card destaque-craque" href="#/craque/${e(j.id)}" style="color:var(--ink)"><div class="trofeu">${ic.trofeu()}</div><div style="flex:1"><b>Craque do jogo</b><div class="mute peq">${j.craque.vencedor ? e(nome(j.craque.vencedor)) : votacaoAberta(j) ? `Votação aberta até ${prazo(j.craque.fechaEm)}` : 'Votação encerrada · ver resultado'}</div></div><span class="link-mini">${possoVotar(j) ? 'Votar' : 'Ver'}</span></a>` : ''}
      ${(j.jogaram || []).length ? `<section class="card"><div class="card-topo"><h2>Quem jogou</h2><span class="mute peq">${plural(j.jogaram.length, 'jogador', 'jogadores')}</span></div><div class="etiquetas">${j.jogaram.map((x) => `<span class="etq">${e(membro(x)?.numero ?? '')} ${e(nome(x))}</span>`).join('')}</div></section>` : ''}
      <button class="btn bloco verde" data-card>${ic.partilhar()} Card do fim de jogo · Instagram e WhatsApp</button>`;
  }
  const hist = confrontos(j.adversario, j.id);
  const blocoHist = hist.jogos.length ? `<section class="card"><div class="card-topo"><h2>Histórico contra ${e(j.adversario)}</h2><span class="mute peq">${plural(hist.jogos.length, 'jogo', 'jogos')}</span></div>
    <div class="kpis" style="margin-top:10px"><div class="kpi"><span>Vitórias</span><b style="color:var(--verde)">${hist.v}</b></div><div class="kpi"><span>Empates</span><b style="color:var(--cinza)">${hist.e}</b></div><div class="kpi"><span>Derrotas</span><b style="color:var(--der-ink)">${hist.d}</b></div></div>
    <p class="mute peq" style="margin:8px 0 4px">Gols: ${hist.pro} a favor · ${hist.contra} contra</p>
    ${hist.jogos.slice(0, 5).map((x) => { const rr = resultado(x); return `<a href="#/jogo/${e(x.id)}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--bg);text-decoration:none;color:var(--ink);font-size:14px"><span>${dataCurta(x.data)}/${new Date(x.data).getFullYear()} · ${e(titulo(x))}</span>${rr ? `<span class="pill ${rr[1]}" style="flex:none">${rr[0]}</span>` : ''}</a>`; }).join('')}</section>` : '';
  const album = `<section><div class="album-cab"><h2 class="sec-titulo">Álbum do jogo</h2><a class="link-mini" href="#/galeria/${e(j.id)}">${fotos.length ? `Ver ${fotos.length}` : 'Enviar fotos'}</a></div>
    ${fotos.length ? `<div class="grade">${fotos.slice(0, 6).map((m) => `<a class="miniatura" href="#/midia/${e(m.id)}"><img loading="lazy" src="${e(miniatura(m, 400))}" alt="${e(m.legenda || 'Mídia do jogo')}">${m.tipo === 'video' ? '<span class="tag">▶ vídeo</span>' : ''}</a>`).join('')}</div>` : '<p class="mute peq" style="margin:0">Ninguém enviou fotos deste jogo ainda.</p>'}</section>`;
  return {
    html: `<div class="tela"><header class="topo">${voltar('/jogos', 'Jogos')}
      <p class="sub" style="text-align:center;margin:2px 0 10px">${e(j.tipo || 'Jogo')} · ${dataLonga(j.data)} · ${e(j.local || '')}</p>
      <div class="placar"><span class="t">${e(esq)}</span><span class="gols">${j.placar ? `${pe} x ${pd}` : 'x'}</span><span class="t">${e(dir)}</span></div>
      ${res ? `<div style="text-align:center;margin-top:10px"><span class="pill ${res[1]}">${res[0]}</span></div>` : ''}
      ${souAdmin() ? `<div style="display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap"><a class="btn peq claro" href="#/admin/jogo/${e(j.id)}">${ic.lapis(16)} Editar</a><a class="btn peq claro" href="#/admin/resultado/${e(j.id)}">${ic.bola(16)} Resultado</a>${futuro ? `<a class="btn peq claro" href="#/admin/escalacao/${e(j.id)}">${ic.campo(16)} Escalação</a>` : ''}</div>` : ''}
      </header><main class="conteudo">${corpo}${blocoHist}${album}</main>${folhaCard()}</div>`,
    ligar(r) {
      ligarPresenca(r);
      const b = r.querySelector('[data-card]');
      if (b) b.onclick = () => abrirCard(j.id);
      ligarCard(r);
    }
  };
}

/* ================= Card de fim de jogo (Instagram / WhatsApp) ================= */
const cardUI = { jogoId: null, formato: 'post', url: null, blob: null, gerando: false };

addEventListener('hashchange', () => { cardUI.jogoId = null; });
export function abrirCard(jogoId) {
  cardUI.jogoId = jogoId; cardUI.blob = null;
  gerarCard();
}
async function gerarCard() {
  const j = jogo(cardUI.jogoId);
  if (!j) { cardUI.jogoId = null; return; }
  cardUI.gerando = true; atualizar();
  try {
    const venc = j.craque?.vencedor;
    const blob = await cardJogo(j, { nomeDe: nome, craque: venc ? nome(venc) : null, formato: cardUI.formato });
    if (cardUI.url) URL.revokeObjectURL(cardUI.url);
    cardUI.blob = blob; cardUI.url = URL.createObjectURL(blob);
  } catch { aviso('Não consegui gerar a imagem.'); cardUI.jogoId = null; }
  cardUI.gerando = false; atualizar();
}
const nomeCard = (j) => `centenario-${dataCurta(j.data).replace('/', '-')}-${cardUI.formato}.jpg`;

function folhaCard() {
  const j = jogo(cardUI.jogoId);
  if (!j) return '';
  const chip = (k, t) => `<button type="button" class="chip" aria-pressed="${cardUI.formato === k}" data-formato="${k}">${t}</button>`;
  return `<div class="veu" data-veu-card><div class="folha" role="dialog" aria-label="Card do fim de jogo">
    <div class="card-topo" style="align-items:center"><h2>Card do fim de jogo</h2><button type="button" class="icone-btn" style="background:var(--bg);color:var(--ink)" data-fechar-card aria-label="Fechar">×</button></div>
    <div class="chips">${chip('post', 'Post · feed')}${chip('story', 'Stories · status')}</div>
    <div style="display:flex;justify-content:center;background:var(--bg);border-radius:14px;padding:10px;min-height:200px;align-items:center">
      ${cardUI.url && !cardUI.gerando ? `<img src="${cardUI.url}" alt="Prévia do card: ${e(titulo(j))}" style="max-height:46dvh;max-width:100%;border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.2)">` : '<span class="mute">Gerando a imagem…</span>'}
    </div>
    <button type="button" class="btn bloco" data-partilhar ${cardUI.blob ? '' : 'disabled'}>${ic.partilhar()} Compartilhar no Instagram ou WhatsApp</button>
    <button type="button" class="btn bloco sec" data-baixar ${cardUI.blob ? '' : 'disabled'}>${ic.baixar()} Salvar no celular</button>
    <p class="mute peq" style="margin:0">Na lista do celular, escolha Instagram e depois Feed ou Story. Se o Instagram não aparecer, salve a imagem e poste pela galeria.</p>
  </div></div>`;
}

function ligarCard(r) {
  const veu = r.querySelector('[data-veu-card]');
  if (!veu) return;
  const j = jogo(cardUI.jogoId);
  veu.onclick = (ev) => { if (ev.target === veu) { cardUI.jogoId = null; atualizar(); } };
  veu.querySelector('[data-fechar-card]').onclick = () => { cardUI.jogoId = null; atualizar(); };
  veu.querySelectorAll('[data-formato]').forEach((b) => (b.onclick = () => { if (cardUI.formato !== b.dataset.formato) { cardUI.formato = b.dataset.formato; gerarCard(); } }));
  const p = veu.querySelector('[data-partilhar]');
  if (p) p.onclick = async () => {
    const r2 = await compartilharImagem(cardUI.blob, nomeCard(j), `${titulo(j)} · Família Centenário ⚽`);
    if (r2 === 'baixado') aviso('Imagem salva. Agora é só postar.');
  };
  const b = veu.querySelector('[data-baixar]');
  if (b) b.onclick = () => { baixarImagem(cardUI.blob, nomeCard(j)); aviso('Imagem salva.'); };
}

/* ================= Craque do jogo ================= */
const meusVotos = new Map(); // jogoId -> em (ou null)
const apuracao = new Map();  // jogoId -> [{id, votos}]
let escolhaCraque = null;

async function carregarVoto(j) {
  if (meusVotos.has(j.id)) return;
  meusVotos.set(j.id, undefined);
  const v = await db.get(`jogos/${j.id}/votos/${S.user.uid}`).catch(() => null);
  meusVotos.set(j.id, v ? v.em : null);
  atualizar();
}
async function carregarApuracao(j) {
  if (apuracao.has(j.id)) return;
  apuracao.set(j.id, null);
  try {
    const vs = await db.list(`jogos/${j.id}/votos`, {});
    const cont = new Map();
    vs.forEach((v) => cont.set(v.em, (cont.get(v.em) || 0) + 1));
    const ord = [...cont.entries()].map(([id, votos]) => ({ id, votos })).sort((a, b) => b.votos - a.votos);
    apuracao.set(j.id, ord);
    // O técnico grava o vencedor ao abrir o resultado (desempate: quem marcou mais gols no jogo).
    if (souAdmin() && ord.length && !j.craque.vencedor) {
      const gols = (id) => (j.gols || []).filter((g) => g.autor === id).length;
      const topo = ord.filter((x) => x.votos === ord[0].votos).sort((a, b) => gols(b.id) - gols(a.id));
      await db.upd(`jogos/${j.id}`, { 'craque.vencedor': topo[0].id }).catch(() => {});
    }
  } catch { apuracao.set(j.id, []); }
  atualizar();
}

function rankingTemporada(t, limite = 5) {
  const st = estatisticas(t);
  const lista = [...st.entries()].filter(([, s]) => s.craque > 0).sort((a, b) => b[1].craque - a[1].craque).slice(0, limite);
  if (!lista.length) return '<p class="mute peq" style="margin:6px 0 0">Ainda sem craques na temporada.</p>';
  return lista.map(([id, s], i) => `<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--bg)"><b style="width:18px;color:${i ? 'var(--mute)' : 'var(--lar)'}">${i + 1}</b><span style="flex:1;${i ? '' : 'font-weight:700'}">${e(nome(id))}</span><span class="mute peq">${plural(s.craque, 'vez', 'vezes')}</span></div>`).join('');
}

export function craque(id) {
  const j = jogo(id);
  if (!j || !j.craque) return naoEncontrado('/jogos', 'Jogos');
  const aberto = votacaoAberta(j);
  let corpo;
  if (aberto) {
    carregarVoto(j);
    const meu = meusVotos.get(j.id);
    if (meu === undefined) corpo = '<p class="mute">Carregando…</p>';
    else if (meu) corpo = `<div class="card" style="text-align:center;padding:22px 16px"><div style="width:56px;height:56px;margin:0 auto 8px;border-radius:50%;background:var(--verde-claro);color:var(--verde);display:flex;align-items:center;justify-content:center">${ic.check()}</div><b style="font-size:17px">Voto registrado em ${e(nome(meu))}</b><p class="mute peq" style="margin:6px 0 0">O resultado aparece ${prazo(j.craque.fechaEm)}, quando a votação fechar.</p></div>`;
    else if (!possoVotar(j)) corpo = `<div class="vazio"><b>Só vota quem jogou</b>A lista de quem jogou é marcada pelo técnico ao lançar o resultado.</div>`;
    else {
      const ops = (j.jogaram || []).map((x) => ({ id: x, m: membro(x) })).filter((o) => o.m).sort((a, b) => (a.m.numero ?? 99) - (b.m.numero ?? 99));
      const golsDe = (x) => (j.gols || []).filter((g) => g.autor === x).length;
      corpo = `<div class="grade-2">${ops.map(({ id: x, m }) => {
        const eu = x === S.user.uid;
        const g = golsDe(x);
        return `<button type="button" class="marcar" data-voto="${e(x)}" aria-pressed="${escolhaCraque === x}" ${eu ? 'disabled' : ''}>${camisa(m)}<span style="line-height:1.2"><b style="display:block;font-size:14px">${e(m.nome)}</b><span class="mute" style="font-size:12px">${eu ? 'você · não vale' : g ? plural(g, 'gol', 'gols') : e(m.posicao ? { GOL: 'goleiro', DEF: 'defesa', MEI: 'meio', ATA: 'ataque' }[m.posicao] : '')}</span></span></button>`;
      }).join('')}</div>
      <button class="btn bloco" data-votar ${escolhaCraque ? '' : 'disabled'}>${escolhaCraque ? 'Votar em ' + e(nome(escolhaCraque)) : 'Escolha um jogador'}</button>
      <p class="mute peq" style="margin:0;text-align:center">O voto é secreto e não dá para mudar depois.</p>`;
    }
  } else {
    carregarApuracao(j);
    const ap = apuracao.get(j.id);
    if (ap == null) corpo = '<p class="mute">Apurando…</p>';
    else if (!ap.length) corpo = '<div class="vazio"><b>Ninguém votou</b>A votação deste jogo terminou sem votos.</div>';
    else {
      const total = ap.reduce((s, x) => s + x.votos, 0);
      const venc = j.craque.vencedor || ap[0].id;
      corpo = `<section class="card verde" style="text-align:center"><div class="trofeu" style="margin:0 auto 8px;width:56px;height:56px">${ic.trofeu(30)}</div>
        <div class="oswald" style="font-size:30px">${e(nome(venc))}</div><p style="margin:2px 0 0;opacity:.85">Craque do jogo · ${plural(total, 'voto', 'votos')} no total</p></section>
        <section class="card"><h2>Votação</h2>${ap.map((x) => `<div style="margin-top:8px"><div style="display:flex;justify-content:space-between;font-size:14px"><span>${e(nome(x.id))}</span><b>${x.votos}</b></div><div class="progresso"><i style="width:${x.votos / total * 100}%"></i></div></div>`).join('')}</section>
        <button class="btn bloco verde" data-card>${ic.partilhar()} Card com o craque · Instagram e WhatsApp</button>`;
    }
  }
  return {
    html: `<div class="tela"><header class="topo">${voltar('/jogo/' + j.id, titulo(j).replace('Centenário', '').trim())}
      <h1>Craque do jogo</h1><p class="sub">${aberto ? `Fecha ${prazo(j.craque.fechaEm)} · resultado só depois` : `Votação encerrada em ${dataCurta(j.craque.fechaEm)}`}</p></header>
      <main class="conteudo">${corpo}<section class="card"><div class="card-topo"><h2>Ranking de ${e(temporadaDe(j))}</h2><a href="#/ranking">Ver tudo</a></div>${rankingTemporada(temporadaDe(j), 3)}</section></main>${folhaCard()}</div>`,
    ligar(r) {
      r.querySelectorAll('[data-voto]').forEach((b) => (b.onclick = () => { escolhaCraque = b.dataset.voto; atualizar(); }));
      const v = r.querySelector('[data-votar]');
      if (v) v.onclick = async () => {
        if (!escolhaCraque) return;
        v.disabled = true;
        try {
          await db.set(`jogos/${j.id}/votos/${S.user.uid}`, { em: escolhaCraque, criadoEm: Date.now() });
          meusVotos.set(j.id, escolhaCraque); escolhaCraque = null; aviso('Voto registrado!'); atualizar();
        } catch { aviso('Não deu para votar. A votação pode ter fechado.'); v.disabled = false; }
      };
      const c = r.querySelector('[data-card]');
      if (c) c.onclick = () => abrirCard(j.id);
      ligarCard(r);
    }
  };
}

/* ================= Ranking ================= */
export function ranking() {
  const t = temporadaVista();
  const st = estatisticas(t);
  const tab = (titulo, campo, unid, fmt = (s) => s[campo]) => {
    const xs = [...st.entries()].filter(([id, s]) => s[campo] > 0 && membro(id))
      .sort((a, b) => b[1][campo] - a[1][campo] || b[1].jogos - a[1].jogos).slice(0, 10);
    return `<section class="tabela"><div class="cab"><span style="flex:1">${titulo}</span><span>${unid}</span></div>
      ${xs.length ? xs.map(([id, s], i) => `<a class="lin" href="#/perfil/${e(id)}"><b style="width:18px;color:${i ? 'var(--mute)' : 'var(--lar)'}">${i + 1}</b>${camisa(membro(id))}<span class="quem"><b>${e(nome(id))}</b></span><span class="n" style="font-weight:700;width:auto;white-space:nowrap">${fmt(s)}</span></a>`).join('') : '<p class="mute peq">Ainda vazio.</p>'}</section>`;
  };
  const meses = craquesDoMes(t);
  const blocoMes = `<section class="tabela"><div class="cab"><span style="flex:1">Craque do mês</span><span>vezes</span></div>
    ${meses.length ? meses.map((x, i) => `<a class="lin" href="#/perfil/${e(x.id)}"><span style="width:76px;font-size:13px;color:var(--mute);text-transform:capitalize">${nomeMes(x.mes)}</span>${camisa(membro(x.id))}<span class="quem"><b>${e(nome(x.id))}</b><span>${plural(x.jogos, 'jogo', 'jogos')} no mês</span></span>${i === 0 ? `<span style="color:var(--lar)">${ic.trofeu(18)}</span>` : ''}<span class="n" style="font-weight:700">${x.vezes}</span></a>`).join('') : '<p class="mute peq">Aparece quando houver craque do jogo apurado.</p>'}</section>`;
  return {
    html: `<div class="tela"><header class="topo">${voltar('/elenco', 'Elenco')}<h1>Ranking ${e(t)}</h1><p class="sub">${t === temporadaAtiva() ? 'Temporada atual' : 'Temporada arquivada · ranking preservado'}</p></header>
      <main class="conteudo">${chipsTemporada()}
      ${blocoMes}
      ${tab('Craque do jogo', 'craque', 'vezes')}${tab('Artilharia', 'gols', 'gols')}${tab('Assistências', 'assist', 'assist.')}
      ${tab('Presença', 'presenca', 'jogos', (s) => `${s.presenca}% <span class="mute" style="font-weight:400;font-size:12px">${s.jogos}/${s.possiveis}</span>`)}
      ${tab('Mais jogos', 'jogos', 'jogos')}
      <a class="btn sec bloco" href="#/temporadas">${ic.cal(20)} Comparar temporadas</a>
      </main></div>`,
    ligar: ligarTemporada
  };
}

/* ================= Comparar temporadas ================= */
export function comparar() {
  const ts = listaTemporadas();
  const linhas = ts.map((t) => {
    const cp = campanha(t.id); const st = estatisticas(t.id);
    return { t, cp, art: lider(st, 'gols'), craque: lider(st, 'craque'), assist: lider(st, 'assist') };
  });
  const max = Math.max(1, ...linhas.map((l) => l.cp.aproveitamento));
  const card = ({ t, cp, art, craque, assist }) => `<section class="card">
    <div class="card-topo" style="align-items:center"><h2>${e(t.nome)}</h2><span class="pill ${t.status === 'ativa' ? 'ok' : 'pend'}">${t.status === 'ativa' ? 'Atual' : 'Arquivada'}</span></div>
    ${cp.jogos ? `<div class="kpis" style="margin-top:10px"><div class="kpi"><span>Jogos</span><b>${cp.jogos}</b><small>${cp.v}V · ${cp.e}E · ${cp.d}D</small></div>
      <div class="kpi"><span>Gols</span><b>${cp.pro}<small style="font-size:15px"> : ${cp.contra}</small></b><small>pró · contra</small></div>
      <div class="kpi"><span>Aproveit.</span><b style="color:var(--verde2)">${cp.aproveitamento}%</b><small>dos pontos</small></div></div>
      <div class="progresso" style="margin:10px 0 4px" aria-hidden="true"><i style="width:${cp.aproveitamento / max * 100}%"></i></div>
      <div style="display:flex;flex-direction:column;gap:4px;font-size:14px;margin-top:6px">
        ${art ? `<span><span class="mute">Artilheiro:</span> <b>${e(nome(art[0]))}</b> · ${plural(art[1].gols, 'gol', 'gols')}</span>` : ''}
        ${assist ? `<span><span class="mute">Garçom:</span> <b>${e(nome(assist[0]))}</b> · ${plural(assist[1].assist, 'assistência', 'assistências')}</span>` : ''}
        ${craque ? `<span><span class="mute">Mais vezes craque:</span> <b>${e(nome(craque[0]))}</b> · ${plural(craque[1].craque, 'vez', 'vezes')}</span>` : ''}
      </div>
      <button type="button" class="btn sec peq" style="margin-top:10px" data-ver="${e(t.id)}">Ver jogos e ranking de ${e(t.id)}</button>`
      : '<p class="mute peq" style="margin:8px 0 0">Nenhum jogo encerrado nesta temporada.</p>'}
  </section>`;
  return {
    html: `<div class="tela"><header class="topo">${voltar('/jogos', 'Jogos')}<h1>Temporadas</h1><p class="sub">Desempenho de cada ano lado a lado</p>
      ${souAdmin() ? `<a class="btn peq claro" style="margin-top:10px" href="#/admin/temporadas">${ic.lapis(16)} Criar e arquivar</a>` : ''}</header>
      <main class="conteudo">${linhas.map(card).join('')}</main></div>`,
    ligar(r) {
      r.querySelectorAll('[data-ver]').forEach((b) => (b.onclick = () => {
        S.temporadaSel = b.dataset.ver === temporadaAtiva() ? null : b.dataset.ver; ir('/ranking');
      }));
    }
  };
}

export function naoEncontrado(href, txt) {
  return { html: `<div class="tela"><header class="topo">${voltar(href, txt)}<h1>Não encontrado</h1></header><main class="conteudo"><div class="vazio"><b>Este item não existe mais</b>Pode ter sido apagado.</div></main></div>` };
}
