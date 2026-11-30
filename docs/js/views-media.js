// Telas: galeria por jogo, envio com compressão e visualizador.
import { db } from './store.js?v=14';
import { S, atualizar, ir, souAdmin, nome, membro, jogo, encerrados, proximos } from './state.js?v=14';
import { e, ic, camisa, dataCurta, hora, emQuanto, titulo, tamanho, plural, aviso } from './util.js?v=14';
import { miniatura, imagemGrande, videoEmbutido, ehVideoDemo, preparar, enviar, apagarNoDrive, obterArquivo, compartilharArquivo } from './media.js?v=14';
import { linkWhatsApp } from './share.js?v=14';

/* ---------- Envio ---------- */
const up = { aberto: false, jogoId: '', legenda: '', itens: [], rodando: false };

function abrirEnvio(jogoId) {
  if (!up.rodando) { up.itens = up.itens.filter((i) => i.fase !== 'ok'); }
  up.aberto = true;
  up.jogoId = jogoId || up.jogoId || encerrados()[0]?.id || proximos()[0]?.id || '';
  atualizar();
}

async function processar() {
  if (up.rodando) return;
  up.rodando = true; atualizar();
  const j = jogo(up.jogoId);
  const pasta = j ? `${new Date(j.data).toISOString().slice(0, 10)} ${titulo(j)}` : 'Sem jogo';
  const legenda = up.legenda.trim().slice(0, 140);
  for (const it of up.itens) {
    if (it.fase !== 'aguardando') continue;
    try {
      it.fase = 'comprimindo'; it.p = 0; atualizar();
      const prep = await preparar(it.file, (p) => { it.p = p; atualizar(); });
      it.de = prep.tamOriginal; it.para = prep.tam;
      it.fase = 'enviando'; it.p = 0; atualizar();
      const driveId = await enviar(prep, pasta, (p) => { it.p = p; atualizar(); });
      await db.add('midias', {
        jogoId: up.jogoId || null, driveId, tipo: prep.tipo, autor: S.user.uid, legenda,
        tam: prep.tam, tamOriginal: prep.tamOriginal, criadoEm: Date.now()
      });
      it.fase = 'ok'; it.file = null;
    } catch (err) {
      it.fase = 'erro'; it.erro = err.message || 'Falhou';
    }
    atualizar();
  }
  up.rodando = false;
  const ok = up.itens.filter((i) => i.fase === 'ok').length;
  if (ok) aviso(`${plural(ok, 'arquivo enviado', 'arquivos enviados')} para a galeria.`);
  if (!up.itens.some((i) => i.fase === 'erro')) { up.aberto = false; up.legenda = ''; }
  atualizar();
}

function linhaFila(it, i) {
  const fases = {
    aguardando: ['', 'na fila'], comprimindo: ['esp', `comprimindo ${Math.round(it.p * 100)}%`],
    enviando: ['esp', `enviando ${Math.round(it.p * 100)}%`], ok: ['', 'enviado'], erro: ['', 'falhou']
  };
  const [cls, txt] = fases[it.fase];
  const cor = it.fase === 'ok' ? 'var(--verde)' : it.fase === 'erro' ? 'var(--der-ink)' : 'var(--lar-ink)';
  const reduz = it.para ? ` · <span class="mute">${tamanho(it.de)} → ${tamanho(it.para)}</span>` : ` · <span class="mute">${tamanho(it.tamanho)}</span>`;
  return `<div class="it"><div><span>${e(it.nome)}${reduz}</span><b style="color:${cor};white-space:nowrap">${txt}${it.fase === 'aguardando' && !up.rodando ? ` <button type="button" data-tirar="${i}" aria-label="Tirar da fila" style="border:0;background:none;color:var(--mute);cursor:pointer">×</button>` : ''}</b></div>
    ${['comprimindo', 'enviando'].includes(it.fase) ? `<div class="progresso ${cls}"><i style="width:${Math.round(it.p * 100)}%"></i></div>` : ''}
    ${it.fase === 'erro' ? `<small style="color:var(--der-ink)">${e(it.erro)}</small>` : ''}</div>`;
}

function folhaEnvio() {
  if (!up.aberto) return '';
  const opcoes = [...proximos(), ...encerrados()].sort((a, b) => b.data - a.data);
  const pend = up.itens.filter((i) => i.fase === 'aguardando').length;
  return `<div class="veu" data-veu><form class="folha" novalidate aria-label="Enviar fotos e vídeos">
    <div class="card-topo" style="align-items:center"><h2>Enviar fotos e vídeos</h2><button type="button" class="icone-btn" style="background:var(--bg);color:var(--ink)" data-fechar aria-label="Fechar">×</button></div>
    <label class="campo">De qual jogo?
      <select data-jogo ${up.rodando ? 'disabled' : ''}>${opcoes.map((j) => `<option value="${e(j.id)}" ${j.id === up.jogoId ? 'selected' : ''}>${e(titulo(j))} · ${dataCurta(j.data)}</option>`).join('')}<option value="" ${!up.jogoId ? 'selected' : ''}>Treino, resenha ou outro</option></select>
    </label>
    <label class="campo">Legenda <small>(opcional, vale para todos)</small><input data-legenda maxlength="140" value="${e(up.legenda)}" placeholder="Ex.: Gol do 9 no segundo tempo" ${up.rodando ? 'disabled' : ''}></label>
    <input type="file" accept="image/*,video/*" multiple hidden data-arquivos>
    ${up.rodando ? '' : `<button type="button" class="escolher" data-escolher>Escolher da galeria do celular<br><span style="font-weight:400;font-size:13px;color:var(--mute)">o app reduz o tamanho antes de enviar</span></button>`}
    ${up.itens.length ? `<div class="fila">${up.itens.map(linhaFila).join('')}</div>` : ''}
    ${up.itens.some((i) => i.tipo === 'video' && i.fase !== 'ok') ? '<p class="mute peq" style="margin:0">Vídeos levam o tempo do próprio vídeo para comprimir. Deixe o app aberto e a tela ligada.</p>' : ''}
    <button type="button" class="btn bloco" data-enviar ${pend && !up.rodando ? '' : 'disabled'}>${up.rodando ? 'Enviando…' : pend ? `Enviar ${plural(pend, 'arquivo', 'arquivos')}` : 'Escolha os arquivos'}</button>
  </form></div>`;
}

function ligarEnvio(r) {
  const veu = r.querySelector('[data-veu]');
  if (!veu) return;
  veu.querySelector('form').onsubmit = (ev) => ev.preventDefault();
  veu.onclick = (ev) => { if (ev.target === veu && !up.rodando) { up.aberto = false; atualizar(); } };
  veu.querySelector('[data-fechar]').onclick = () => { up.aberto = false; atualizar(); if (up.rodando) aviso('O envio continua enquanto o app estiver aberto.'); };
  const sel = veu.querySelector('[data-jogo]'); if (sel) sel.onchange = () => (up.jogoId = sel.value);
  const leg = veu.querySelector('[data-legenda]'); if (leg) leg.oninput = () => (up.legenda = leg.value);
  const inp = veu.querySelector('[data-arquivos]');
  const esc = veu.querySelector('[data-escolher]'); if (esc) esc.onclick = () => inp.click();
  inp.onchange = () => {
    for (const f of inp.files) up.itens.push({ file: f, nome: f.name, tamanho: f.size, tipo: f.type.startsWith('video/') ? 'video' : 'foto', fase: 'aguardando', p: 0 });
    inp.value = ''; atualizar();
  };
  veu.querySelectorAll('[data-tirar]').forEach((b) => (b.onclick = () => { up.itens.splice(+b.dataset.tirar, 1); atualizar(); }));
  veu.querySelector('[data-enviar]').onclick = processar;
}

/* ---------- Galeria ---------- */
let filtro = 'todos';

export function galeria(jogoId) {
  let lista = S.midias;
  if (filtro === 'foto') lista = lista.filter((m) => m.tipo === 'foto');
  if (filtro === 'video') lista = lista.filter((m) => m.tipo === 'video');
  if (filtro === 'meus') lista = lista.filter((m) => m.autor === S.user.uid);
  if (jogoId) lista = lista.filter((m) => m.jogoId === jogoId);
  const jAtual = jogoId ? jogo(jogoId) : null;

  const grupos = new Map();
  for (const m of lista) { const k = m.jogoId || '_'; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(m); }
  const ordem = [...grupos.keys()].sort((a, b) => (jogo(b)?.data || 0) - (jogo(a)?.data || 0));

  const mini = (m, extra = '', mais = 0) => `<a class="miniatura ${extra}" href="#/midia/${e(m.id)}"><img loading="lazy" src="${e(miniatura(m, extra ? 800 : 400))}" alt="${e(m.legenda || 'Mídia do time')}">${m.tipo === 'video' ? '<span class="tag">▶ vídeo</span>' : ''}${mais ? `<span class="mais">+${mais}</span>` : ''}</a>`;
  const album = (k) => {
    const ms = grupos.get(k);
    const j = jogo(k);
    const nf = ms.filter((m) => m.tipo === 'foto').length, nv = ms.length - nf;
    const resumo = [j ? dataCurta(j.data) : '', nf ? plural(nf, 'foto', 'fotos') : '', nv ? plural(nv, 'vídeo', 'vídeos') : ''].filter(Boolean).join(' · ');
    const mostrar = jogoId ? ms : ms.slice(0, 5);
    const resto = jogoId ? 0 : ms.length - 5;
    return `<section><a class="album-cab" href="${k === '_' ? '#/galeria' : `#/galeria/${e(k)}`}"><h2 class="sec-titulo">${e(j ? titulo(j) : 'Treinos e resenhas')}</h2><span class="mute peq">${resumo}</span></a>
      <div class="grade">${mostrar.map((m, i) => mini(m, !jogoId && i === 0 && ms.length >= 3 ? 'grande' : '', i === mostrar.length - 1 && resto > 0 ? resto : 0)).join('')}</div></section>`;
  };
  const enviando = up.rodando && !up.aberto ? `<button class="card" data-abrir style="display:flex;gap:12px;align-items:center;text-align:left;cursor:pointer;font:inherit"><div class="trofeu" style="background:var(--lar-bg);color:var(--lar-ink)">${ic.subir()}</div><div style="flex:1"><b>Enviando ${plural(up.itens.filter((i) => i.fase !== 'ok').length, 'arquivo', 'arquivos')}</b><div class="mute peq">Toque para ver o andamento</div></div></button>` : '';
  const chip = (k, t) => `<button class="chip" aria-pressed="${filtro === k}" data-filtro="${k}">${t}</button>`;
  const nF = S.midias.filter((m) => m.tipo === 'foto').length;

  return {
    fixa: up.aberto,
    html: `<div class="tela"><header class="topo"><div class="topo-linha">
      <div>${jAtual ? `<a class="voltar" href="#/jogo/${e(jogoId)}">${ic.voltar()}Jogo</a>` : ''}<h1>${jAtual ? 'Álbum do jogo' : 'Galeria'}</h1><p class="sub">${jAtual ? e(titulo(jAtual)) : `Drive do time · ${plural(S.midias.length, 'mídia', 'mídias')}`}</p></div>
      <button class="btn" data-abrir>${ic.mais(18)} Enviar</button></div></header>
      <main class="conteudo">
      <div class="chips">${chip('todos', `Todos ${S.midias.length}`)}${chip('foto', `Fotos ${nF}`)}${chip('video', `Vídeos ${S.midias.length - nF}`)}${chip('meus', 'Meus envios')}</div>
      ${enviando}
      ${ordem.length ? ordem.map(album).join('') : `<div class="vazio"><b>${S.midias.length ? 'Nada com esse filtro' : 'A galeria está vazia'}</b>${S.midias.length ? 'Troque o filtro para ver o resto.' : 'Toque em Enviar e suba as fotos e vídeos do último jogo.'}</div>`}
      </main>${folhaEnvio()}</div>`,
    ligar(r) {
      r.querySelectorAll('[data-abrir]').forEach((b) => (b.onclick = () => abrirEnvio(jogoId)));
      r.querySelectorAll('[data-filtro]').forEach((b) => (b.onclick = () => { filtro = b.dataset.filtro; atualizar(); }));
      ligarEnvio(r);
    }
  };
}

/* ---------- Visualizador ---------- */
let confirmarApagar = false;

/* Curtidas e comentários: assinados só enquanto a mídia está aberta.
   As mudanças entram direto na tela (sem redesenhar), para não reiniciar um vídeo tocando. */
const social = { id: null, offs: [], curtidas: [], comentarios: [], aberto: false };
function assinarSocial(id) {
  if (social.id === id) return;
  social.offs.forEach((f) => f());
  Object.assign(social, { id, offs: [], curtidas: [], comentarios: [], aberto: false });
  social.offs.push(db.watchCol(`midias/${id}/curtidas`, {}, (docs) => { social.curtidas = docs; pintarSocial(); }, () => {}));
  social.offs.push(db.watchCol(`midias/${id}/comentarios`, {}, (docs) => {
    social.comentarios = docs.sort((a, b) => (a.criadoEm || 0) - (b.criadoEm || 0)); pintarSocial();
  }, () => {}));
}
addEventListener('hashchange', () => {
  if (/^#\/midia\//.test(location.hash)) return;
  social.offs.forEach((f) => f());
  Object.assign(social, { id: null, offs: [], curtidas: [], comentarios: [], aberto: false });
});

const curti = () => social.curtidas.some((c) => c.id === S.user?.uid);
function quemCurtiu() {
  const ns = social.curtidas.map((c) => (c.id === S.user?.uid ? 'você' : nome(c.id)));
  if (!ns.length) return 'Seja o primeiro a curtir';
  if (ns.length <= 2) return `Curtido por ${ns.join(' e ')}`;
  return `Curtido por ${ns.slice(0, 2).join(', ')} e mais ${ns.length - 2}`;
}
function listaComentarios() {
  if (!social.comentarios.length) return '<p class="mute peq" style="margin:0">Nenhum comentário ainda.</p>';
  return social.comentarios.map((c) => {
    const pode = souAdmin() || c.autor === S.user?.uid;
    return `<div class="coment">${camisa(membro(c.autor))}<div style="flex:1;min-width:0"><b style="font-size:14px">${e(nome(c.autor))}</b> <span class="mute" style="font-size:12px">${emQuanto(c.criadoEm)} · ${hora(c.criadoEm)}</span>
      <p>${e(c.texto)}</p></div>${pode ? `<button type="button" class="icone-btn" style="background:none;color:var(--mute);width:36px;height:36px" data-apagar-coment="${e(c.id)}" aria-label="Apagar comentário">${ic.lixo(16)}</button>` : ''}</div>`;
  }).join('');
}
function pintarSocial() {
  const r = document.querySelector('.vis');
  if (!r || !social.id) return;
  const b = r.querySelector('[data-curtir]');
  if (b) { b.classList.toggle('curtido', curti()); b.setAttribute('aria-pressed', curti()); b.innerHTML = `${ic.coracao(20, curti())}<span>${social.curtidas.length || 'Curtir'}</span>`; }
  const c = r.querySelector('[data-comentar] span'); if (c) c.textContent = social.comentarios.length || 'Comentar';
  const q = r.querySelector('[data-quem-curtiu]'); if (q) q.textContent = quemCurtiu();
  const l = r.querySelector('[data-lista-coment]'); if (l) { l.innerHTML = listaComentarios(); ligarApagarComent(l); }
  const t = r.querySelector('[data-titulo-coment]'); if (t) t.textContent = `Comentários (${social.comentarios.length})`;
  const veu = r.querySelector('[data-veu-coment]'); if (veu) veu.hidden = !social.aberto;
}
function ligarApagarComent(raiz) {
  raiz.querySelectorAll('[data-apagar-coment]').forEach((b) => (b.onclick = async () => {
    try { await db.del(`midias/${social.id}/comentarios/${b.dataset.apagarComent}`); } catch { aviso('Não deu para apagar.'); }
  }));
}

export function visualizador(id) {
  const m = S.midias.find((x) => x.id === id);
  if (!m) {
    return { html: `<div class="vis"><div style="padding:16px"><a class="icone-btn" href="#/galeria" aria-label="Voltar">${ic.voltar(22)}</a></div><div class="palco"><p>${S.pronto.midias ? 'Esta mídia foi apagada.' : 'Carregando…'}</p></div></div>` };
  }
  const irmas = S.midias.filter((x) => (x.jogoId || null) === (m.jogoId || null));
  const i = irmas.findIndex((x) => x.id === id);
  const ant = irmas[(i - 1 + irmas.length) % irmas.length], prox = irmas[(i + 1) % irmas.length];
  const j = jogo(m.jogoId);
  const podeApagar = souAdmin() || m.autor === S.user.uid;
  const palco = m.tipo === 'video'
    ? (ehVideoDemo(m) ? `<video src="${e(videoEmbutido(m))}" controls playsinline style="max-width:100%;max-height:100%"></video>` : `<iframe src="${e(videoEmbutido(m))}" allow="autoplay; fullscreen" allowfullscreen title="${e(m.legenda || 'Vídeo do time')}"></iframe>`)
    : `<img src="${e(imagemGrande(m))}" alt="${e(m.legenda || 'Foto do time')}">`;
  const voltarPara = m.jogoId ? `#/galeria/${e(m.jogoId)}` : '#/galeria';
  assinarSocial(m.id);
  return {
    fixa: true,
    html: `<div class="vis">
      <header style="display:flex;align-items:center;justify-content:space-between;padding:calc(12px + var(--safe-t)) 12px 8px">
        <a class="icone-btn" href="${voltarPara}" aria-label="Voltar para a galeria">${ic.voltar(22)}</a>
        <span style="font-size:14px;opacity:.85">${i + 1} de ${irmas.length}</span>
        ${podeApagar ? `<button class="icone-btn" style="background:rgba(255,255,255,.1);color:#ffb3ba" data-apagar aria-label="Apagar esta mídia">${ic.lixo(20)}</button>` : '<span style="width:44px"></span>'}</header>
      <div class="palco">${palco}
        ${irmas.length > 1 ? `<a class="seta" style="left:8px;display:flex;align-items:center;justify-content:center;text-decoration:none" href="#/midia/${e(ant.id)}" aria-label="Anterior">‹</a><a class="seta" style="right:8px;display:flex;align-items:center;justify-content:center;text-decoration:none" href="#/midia/${e(prox.id)}" aria-label="Próxima">›</a>` : ''}</div>
      <div style="padding:12px 18px 4px"><b style="font-size:16px">${e(m.legenda || (m.tipo === 'video' ? 'Vídeo' : 'Foto'))}</b>
        <p style="margin:2px 0 0;font-size:13px;opacity:.75">${e(j ? titulo(j) : 'Treinos e resenhas')} · enviada por ${e(nome(m.autor))} · ${tamanho(m.tam || 0)}</p>
        <p data-quem-curtiu style="margin:4px 0 0;font-size:13px;opacity:.9">${e(quemCurtiu())}</p></div>
      <div class="acoes quatro">
        <button class="btn ${curti() ? 'curtido' : ''}" data-curtir aria-pressed="${curti()}">${ic.coracao(20, curti())}<span>${social.curtidas.length || 'Curtir'}</span></button>
        <button class="btn" data-comentar>${ic.balao()}<span>${social.comentarios.length || 'Comentar'}</span></button>
        <button class="btn" data-pegar="salvar">${ic.baixar()}<span>Salvar</span></button>
        <button class="btn" data-pegar="enviar">${ic.zap()}<span>WhatsApp</span></button>
      </div>
      <div class="veu" data-veu-coment ${social.aberto ? '' : 'hidden'}><form class="folha" data-form-coment novalidate aria-label="Comentários" style="color:var(--ink)">
        <div class="card-topo" style="align-items:center"><h2 data-titulo-coment>Comentários (${social.comentarios.length})</h2><button type="button" class="icone-btn" style="background:var(--bg);color:var(--ink)" data-fechar-coment aria-label="Fechar">×</button></div>
        <div data-lista-coment>${listaComentarios()}</div>
        <div class="coment-form"><label class="sr" for="txtComent">Escreva um comentário</label><textarea id="txtComent" data-texto-coment maxlength="300" rows="1" placeholder="Escreva um comentário…"></textarea>
          <button class="btn" type="submit" style="flex:none">Enviar</button></div>
      </form></div>
      ${confirmarApagar ? `<div class="veu" data-veu><div class="folha" role="alertdialog" aria-labelledby="tApagar"><h2 id="tApagar" style="color:var(--ink)">Apagar esta mídia?</h2>
        <p class="mute" style="margin:0">Ela some da galeria para todo mundo. O arquivo vai para a lixeira do Drive do time e pode ser recuperado lá por 30 dias.</p>
        <div class="trio"><button class="btn sec" data-nao>Cancelar</button><button class="btn" data-sim>Apagar</button></div></div></div>` : ''}
    </div>`,
    ligar(r) {
      r.querySelector('[data-curtir]').onclick = async () => {
        const ref = `midias/${m.id}/curtidas/${S.user.uid}`;
        try { if (curti()) await db.del(ref); else await db.set(ref, { em: Date.now() }); } catch { aviso('Não deu para curtir. Confira a internet.'); }
      };
      const veuC = r.querySelector('[data-veu-coment]');
      const abrir = (sim) => { social.aberto = sim; veuC.hidden = !sim; if (sim) setTimeout(() => r.querySelector('[data-texto-coment]')?.focus(), 50); };
      r.querySelector('[data-comentar]').onclick = () => abrir(true);
      r.querySelector('[data-fechar-coment]').onclick = () => abrir(false);
      veuC.onclick = (ev) => { if (ev.target === veuC) abrir(false); };
      ligarApagarComent(veuC);
      const fc = r.querySelector('[data-form-coment]');
      fc.onsubmit = async (ev) => {
        ev.preventDefault();
        const ta = fc.querySelector('[data-texto-coment]');
        const texto = ta.value.trim().slice(0, 300);
        if (!texto) return;
        ta.value = '';
        try { await db.add(`midias/${m.id}/comentarios`, { autor: S.user.uid, texto, criadoEm: Date.now() }); }
        catch { ta.value = texto; aviso('Não deu para comentar. As regras novas do Firestore foram publicadas?'); }
      };
      r.querySelectorAll('[data-pegar]').forEach((bt) => (bt.onclick = async () => {
        const rot = bt.querySelector('span'); const antes = rot.textContent;
        bt.disabled = true; rot.textContent = 'Preparando…';
        try {
          const f = await obterArquivo(m);
          const res = await compartilharArquivo(f, bt.dataset.pegar === 'enviar' ? `${m.legenda || 'Família Centenário'} ⚽` : undefined);
          if (res === 'baixado') aviso(m.tipo === 'video' ? 'Vídeo baixado.' : 'Foto baixada.');
        } catch (err) { aviso(err.message || 'Não deu para baixar agora.'); }
        bt.disabled = false; rot.textContent = antes;
      }));
      const a = r.querySelector('[data-apagar]'); if (a) a.onclick = () => { confirmarApagar = true; atualizar(); };
      const n = r.querySelector('[data-nao]'); if (n) n.onclick = () => { confirmarApagar = false; atualizar(); };
      const s = r.querySelector('[data-sim]');
      if (s) s.onclick = async () => {
        s.disabled = true;
        try {
          await apagarNoDrive(m.id);
          await db.del(`midias/${m.id}`);
          confirmarApagar = false; aviso('Mídia apagada.');
          ir(m.jogoId ? `/galeria/${m.jogoId}` : '/galeria');
        } catch (err) { aviso(err.message || 'Não deu para apagar.'); s.disabled = false; }
      };
      const tecla = (ev) => {
        if (!document.querySelector('.vis')) { removeEventListener('keydown', tecla); return; }
        if (/TEXTAREA|INPUT/.test(document.activeElement?.tagName || '')) { addEventListener('keydown', tecla, { once: true }); return; }
        if (ev.key === 'ArrowLeft' && irmas.length > 1) ir(`/midia/${ant.id}`);
        if (ev.key === 'ArrowRight' && irmas.length > 1) ir(`/midia/${prox.id}`);
        if (ev.key === 'Escape') location.hash = voltarPara.slice(1);
      };
      addEventListener('keydown', tecla, { once: true });
    }
  };
}
