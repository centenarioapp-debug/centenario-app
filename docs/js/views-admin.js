// Telas do técnico e da diretoria: marcar jogo, lançar resultado, montar escalação, convites e elenco.
import { db } from './store.js?v=14';
import { S, atualizar, ir, membro, nome, jogo, jogadores, contagem, temporadaAtiva, temporadaDe, listaTemporadas, campanha } from './state.js?v=14';
import { e, ic, camisa, dataCurta, dataLonga, paraInput, titulo, plural, aviso, POSICOES, PAPEIS } from './util.js?v=14';
import { ESQUEMAS, gramado } from './views-time.js?v=14';
import { naoEncontrado, abrirCard } from './views-main.js?v=14';
import { linkWhatsApp } from './share.js?v=14';

const voltar = (href, txt) => `<a class="voltar" href="#${href}">${ic.voltar()}${e(txt)}</a>`;
const TIPOS = ['Amistoso', 'Campeonato', 'Copa do bairro', 'Festival', 'Treino'];

/* ---------- Marcar / editar jogo ---------- */
let apagarJogo = false;
export function formJogo(id) {
  const j = id ? jogo(id) : null;
  if (id && !j) return naoEncontrado('/jogos', 'Jogos');
  const padrao = new Date(Date.now() + 7 * 864e5); padrao.setHours(15, 0, 0, 0);
  const v = j || { adversario: '', data: padrao.getTime(), local: 'Campo do Centenário', mapa: '', tipo: 'Amistoso', mandante: true, vagas: null };
  const tempAtual = j ? temporadaDe(j) : temporadaAtiva();
  const temps = listaTemporadas().filter((t) => t.status !== 'arquivada' || t.id === tempAtual);
  return {
    fixa: true,
    html: `<div class="tela sem-nav"><header class="topo">${voltar(j ? '/jogo/' + j.id : '/inicio', j ? 'Jogo' : 'Início')}<h1>${j ? 'Editar jogo' : 'Marcar jogo'}</h1></header>
      <main class="conteudo"><form class="card" data-form style="display:flex;flex-direction:column;gap:12px" novalidate>
        <label class="campo">Adversário<input name="adversario" required maxlength="40" value="${e(v.adversario)}" placeholder="Ex.: Juventude"></label>
        <div class="lado">
          <label class="campo">Data e hora<input name="data" type="datetime-local" required value="${paraInput(v.data)}"></label>
          <label class="campo">Tipo<select name="tipo">${TIPOS.map((t) => `<option ${v.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        </div>
        <fieldset class="campo" style="border:0;padding:0;margin:0"><legend style="margin-bottom:4px">Mando</legend>
          <div class="trio"><label class="btn sec" style="font-weight:500"><input type="radio" name="mandante" value="1" ${v.mandante !== false ? 'checked' : ''}> Em casa</label><label class="btn sec" style="font-weight:500"><input type="radio" name="mandante" value="0" ${v.mandante === false ? 'checked' : ''}> Fora</label></div></fieldset>
        <div class="lado">
          <label class="campo">Temporada<select name="temporada">${temps.map((t) => `<option value="${e(t.id)}" ${t.id === tempAtual ? 'selected' : ''}>${e(t.id)}${t.status === 'arquivada' ? ' (arquivada)' : ''}</option>`).join('')}</select></label>
          <label class="campo">Vagas <small>(opcional)</small><input name="vagas" type="number" inputmode="numeric" min="0" max="40" value="${e(v.vagas || '')}" placeholder="sem limite"></label>
        </div>
        <p class="mute peq" style="margin:-4px 0 0">Com vagas definidas, quem confirmar depois de lotar entra na lista de espera e sobe sozinho se alguém desistir.</p>
        <label class="campo">Local<input name="local" maxlength="60" value="${e(v.local || '')}"></label>
        <label class="campo">Link do mapa <small>(opcional: cole o link do Google Maps)</small><input name="mapa" type="url" inputmode="url" value="${e(v.mapa || '')}" placeholder="https://maps.app.goo.gl/…"></label>
        <button class="btn bloco" type="submit">${j ? 'Salvar alterações' : 'Marcar jogo'}</button>
        ${j ? `<button class="btn perigo bloco" type="button" data-apagar>${ic.lixo()} Apagar jogo</button>` : ''}
      </form>
      ${apagarJogo ? `<div class="veu" data-veu><div class="folha" role="alertdialog"><h2 style="color:var(--ink)">Apagar ${e(titulo(j))}?</h2><p class="mute" style="margin:0">O jogo some da lista com placar, gols e votação. As fotos continuam na galeria. Não dá para desfazer.</p><div class="trio"><button class="btn sec" data-nao>Cancelar</button><button class="btn" data-sim>Apagar</button></div></div></div>` : ''}
      </main></div>`,
    ligar(r) {
      const f = r.querySelector('[data-form]');
      f.onsubmit = async (ev) => {
        ev.preventDefault();
        const d = new FormData(f);
        const adversario = String(d.get('adversario') || '').trim();
        const data = new Date(String(d.get('data'))).getTime();
        const mapa = String(d.get('mapa') || '').trim();
        if (!adversario || !data) { aviso('Preencha adversário, data e hora.'); return; }
        if (mapa && !/^https:\/\//.test(mapa)) { aviso('O link do mapa precisa começar com https://'); return; }
        const vagas = parseInt(d.get('vagas'), 10);
        const dados = { adversario: adversario.slice(0, 40), data, tipo: d.get('tipo'), mandante: d.get('mandante') !== '0', local: String(d.get('local') || '').trim().slice(0, 60), mapa,
          temporada: String(d.get('temporada') || temporadaAtiva()), vagas: vagas > 0 ? Math.min(40, vagas) : null };
        try {
          if (j) { await db.upd(`jogos/${j.id}`, dados); aviso('Jogo atualizado.'); ir(`/jogo/${j.id}`); }
          else {
            const novo = await db.add('jogos', { ...dados, status: 'agendado', placar: null, gols: [], jogaram: [], craque: null, escalacao: null, criadoEm: Date.now() });
            aviso('Jogo marcado! O time já pode confirmar presença.'); ir(`/jogo/${novo}`);
          }
        } catch { aviso('Não deu para salvar.'); }
      };
      const a = r.querySelector('[data-apagar]'); if (a) a.onclick = () => { apagarJogo = true; atualizar(); };
      const n = r.querySelector('[data-nao]'); if (n) n.onclick = () => { apagarJogo = false; atualizar(); };
      const s = r.querySelector('[data-sim]'); if (s) s.onclick = async () => { apagarJogo = false; await db.del(`jogos/${j.id}`); aviso('Jogo apagado.'); ir('/jogos'); };
    }
  };
}

/* ---------- Lançar resultado ---------- */
const rascunhos = new Map(); // jogoId -> estado do formulário

function rascunho(j) {
  if (rascunhos.has(j.id)) return rascunhos.get(j.id);
  const c = contagem(j.id);
  const sugeridos = j.jogaram?.length ? j.jogaram
    : j.escalacao ? [...(j.escalacao.slots || []), ...(j.escalacao.reservas || [])].filter(Boolean)
    : c.vou;
  const fecha = new Date(Math.max(Date.now(), j.data) + 2 * 864e5); fecha.setHours(20, 0, 0, 0);
  const r = {
    nos: j.placar?.nos ?? '', eles: j.placar?.eles ?? '',
    gols: (j.gols || []).map((g) => ({ ...g })),
    jogaram: new Set(sugeridos),
    craque: true,
    fechaEm: j.craque?.fechaEm || fecha.getTime()
  };
  rascunhos.set(j.id, r);
  return r;
}

export function formResultado(id) {
  const j = jogo(id);
  if (!j) return naoEncontrado('/jogos', 'Jogos');
  const r = rascunho(j);
  const elenco = jogadores();
  const opcoes = (sel, vazio) => `<option value="">${vazio}</option>` + elenco.map((m) => `<option value="${e(m.id)}" ${sel === m.id ? 'selected' : ''}>${e(m.numero ?? '')} ${e(m.nome)}</option>`).join('');
  const nGolsNossos = r.gols.filter((g) => g.autor !== null).length;
  return {
    fixa: true,
    html: `<div class="tela sem-nav"><header class="topo">${voltar('/jogo/' + j.id, 'Jogo')}<h1>Resultado</h1><p class="sub">${e(titulo({ ...j, placar: null }))} · ${dataCurta(j.data)}</p></header>
      <main class="conteudo"><form data-form novalidate style="display:flex;flex-direction:column;gap:14px">
      <section class="card"><h2>Placar</h2><div class="lado" style="margin-top:10px;align-items:end">
        <label class="campo">Centenário<input name="nos" type="number" inputmode="numeric" min="0" max="99" value="${e(r.nos)}" style="font-size:24px;text-align:center"></label>
        <label class="campo">${e(j.adversario)}<input name="eles" type="number" inputmode="numeric" min="0" max="99" value="${e(r.eles)}" style="font-size:24px;text-align:center"></label></div></section>

      <section class="card"><div class="card-topo"><h2>Gols</h2><span class="mute peq">${plural(r.gols.length, 'gol', 'gols')}</span></div>
        ${r.gols.map((g, i) => `<div class="gol-grid">
          <label class="campo">Min.<input type="number" inputmode="numeric" min="0" max="130" data-g="${i}" data-k="min" value="${e(g.min ?? '')}"></label>
          <label class="campo">Quem fez<select data-g="${i}" data-k="autor"><option value="" ${g.autor === '' ? 'selected' : ''}>— escolha —</option><option value="__adv" ${g.autor === null ? 'selected' : ''}>Gol do adversário</option>${elenco.map((m) => `<option value="${e(m.id)}" ${g.autor === m.id ? 'selected' : ''}>${e(m.numero ?? '')} ${e(m.nome)}</option>`).join('')}</select></label>
          <button type="button" class="icone-btn" style="background:var(--bg);color:var(--der-ink)" data-tirar="${i}" aria-label="Tirar gol">${ic.lixo(18)}</button>
          ${g.autor ? `<label class="campo assist">Assistência <small>(opcional)</small><select data-g="${i}" data-k="assist">${opcoes(g.assist || '', 'sem assistência')}</select></label>` : ''}
        </div>`).join('')}
        <div class="trio" style="margin-top:12px"><button type="button" class="btn sec peq" data-gol="nosso">${ic.mais(16)} Gol nosso</button><button type="button" class="btn sec peq" data-gol="adv">${ic.mais(16)} Gol deles</button></div>
        ${r.nos !== '' && +r.nos !== nGolsNossos ? `<p class="peq" style="margin:8px 0 0;color:var(--lar-ink)">O placar diz ${r.nos} gols nossos, mas há ${nGolsNossos} lançados.</p>` : ''}
      </section>

      <section class="card"><div class="card-topo"><h2>Quem jogou</h2><span class="mute peq">${r.jogaram.size} marcados · votam no craque</span></div>
        <div class="grade-2" style="margin-top:10px">${elenco.map((m) => `<button type="button" class="marcar" aria-pressed="${r.jogaram.has(m.id)}" data-jogou="${e(m.id)}">${camisa(m)}<b style="font-size:14px">${e(m.nome)}</b></button>`).join('')}</div></section>

      <section class="card"><h2>Craque do jogo</h2>
        <label class="marcar" style="margin-top:10px"><input type="checkbox" data-craque ${r.craque ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--verde)"> Abrir votação para quem jogou</label>
        ${r.craque ? `<label class="campo" style="margin-top:10px">Votação fecha em<input type="datetime-local" data-fecha value="${paraInput(r.fechaEm)}"></label>` : ''}
        ${j.craque && j.craque.vencedor ? `<p class="mute peq" style="margin:8px 0 0">Craque já apurado: ${e(nome(j.craque.vencedor))}</p>` : ''}
      </section>
      <button class="btn bloco" type="submit">Salvar resultado</button>
      </form></main></div>`,
    ligar(root) {
      const f = root.querySelector('[data-form]');
      const ler = () => {
        r.nos = f.nos.value; r.eles = f.eles.value;
        f.querySelectorAll('[data-g]').forEach((el) => {
          const g = r.gols[+el.dataset.g]; const k = el.dataset.k;
          if (k === 'min') g.min = el.value === '' ? null : +el.value;
          else if (k === 'autor') { g.autor = el.value === '__adv' ? null : el.value; if (!g.autor) delete g.assist; }
          else if (k === 'assist') g.assist = el.value || null;
        });
        const fe = f.querySelector('[data-fecha]'); if (fe?.value) r.fechaEm = new Date(fe.value).getTime();
      };
      f.querySelectorAll('select[data-k="autor"]').forEach((s) => (s.onchange = () => { ler(); atualizar(); }));
      f.querySelectorAll('[data-gol]').forEach((b) => (b.onclick = () => { ler(); r.gols.push({ min: null, autor: b.dataset.gol === 'adv' ? null : '' }); atualizar(); }));
      f.querySelectorAll('[data-tirar]').forEach((b) => (b.onclick = () => { ler(); r.gols.splice(+b.dataset.tirar, 1); atualizar(); }));
      f.querySelectorAll('[data-jogou]').forEach((b) => (b.onclick = () => { ler(); const k = b.dataset.jogou; r.jogaram.has(k) ? r.jogaram.delete(k) : r.jogaram.add(k); atualizar(); }));
      f.querySelector('[data-craque]').onchange = (ev) => { ler(); r.craque = ev.target.checked; atualizar(); };
      f.onsubmit = async (ev) => {
        ev.preventDefault(); ler();
        if (r.nos === '' || r.eles === '') { aviso('Preencha o placar.'); return; }
        if (r.gols.some((g) => g.autor === '')) { aviso('Escolha quem fez cada gol.'); return; }
        if (r.craque && r.jogaram.size < 2) { aviso('Marque quem jogou para abrir a votação.'); return; }
        const gols = r.gols.map((g) => ({ min: g.min ?? null, autor: g.autor || null, ...(g.assist ? { assist: g.assist } : {}) }));
        const craque = r.craque ? { fechaEm: r.fechaEm, vencedor: j.craque?.vencedor || null } : null;
        try {
          await db.upd(`jogos/${j.id}`, { placar: { nos: +r.nos, eles: +r.eles }, gols, jogaram: [...r.jogaram], craque, status: 'encerrado' });
          rascunhos.delete(j.id);
          aviso(craque ? 'Resultado salvo. Votação do craque aberta!' : 'Resultado salvo.');
          ir(`/jogo/${j.id}`);
          setTimeout(() => abrirCard(j.id), 400); // já oferece o card para postar
        } catch { aviso('Não deu para salvar.'); }
      };
    }
  };
}

/* ---------- Montar escalação ---------- */
const montagens = new Map();
export function montarEscalacao(id) {
  const j = jogo(id);
  if (!j) return naoEncontrado('/jogos', 'Jogos');
  if (!montagens.has(id)) {
    const base = j.escalacao || { esquema: '4-3-3', slots: Array(11).fill(null), reservas: [] };
    montagens.set(id, { esquema: base.esquema, slots: [...(base.slots || Array(11).fill(null))], reservas: new Set(base.reservas || []), sel: null });
  }
  const st = montagens.get(id);
  const c = contagem(j.id);
  const ordem = { vou: 0, espera: 1, talvez: 2 };
  const resp = (x) => (c.vou.includes(x) ? 'vou' : c.espera.includes(x) ? 'espera' : c.talvez.includes(x) ? 'talvez' : c.nao.includes(x) ? 'nao' : 'sem');
  const elenco = jogadores().slice().sort((a, b) => (ordem[resp(a.id)] ?? 3) - (ordem[resp(b.id)] ?? 3) || (a.numero ?? 99) - (b.numero ?? 99));
  const usados = new Set(st.slots.filter(Boolean));
  const etiqueta = { vou: ['ok', 'vai'], espera: ['esp', 'na espera'], talvez: ['esp', 'talvez'], nao: ['emp', 'não vai'], sem: ['pend', 'sem resposta'] };
  const nomesPos = (ESQUEMAS[st.esquema] || ESQUEMAS['4-3-3']).nomes;
  return {
    html: `<div class="tela sem-nav"><header class="topo">${voltar('/jogo/' + j.id, 'Jogo')}<h1>Montar escalação</h1><p class="sub">${e(titulo(j))} · ${dataLonga(j.data)} · ${c.vou.length} confirmados</p></header>
      <main class="conteudo">
      <div class="chips">${Object.keys(ESQUEMAS).map((k) => `<button class="chip" aria-pressed="${st.esquema === k}" data-esq="${k}">${k}</button>`).join('')}</div>
      <p class="mute peq" style="margin:0">${st.sel == null ? 'Toque numa posição do campo e depois no jogador.' : `Escolha quem joga de <b>${nomesPos[st.sel]}</b>.`}</p>
      ${gramado(st.esquema, st.slots, { editavel: true, sel: st.sel })}
      <section class="card"><div class="card-topo"><h2>${st.sel == null ? 'Elenco · toque para pôr no banco' : 'Escolher jogador'}</h2>${st.sel != null && st.slots[st.sel] ? '<button class="btn peq sec" data-vagar>Deixar vaga</button>' : ''}</div>
        <div class="grade-2" style="margin-top:10px">${elenco.map((m) => {
          const titular = usados.has(m.id); const banco = st.reservas.has(m.id); const [cls, txt] = etiqueta[resp(m.id)];
          return `<button type="button" class="marcar" data-jog="${e(m.id)}" aria-pressed="${titular || banco}">${camisa(m)}<span style="line-height:1.2"><b style="display:block;font-size:14px">${e(m.nome)}</b><span class="pill ${cls}" style="padding:1px 7px;font-size:11px">${titular ? 'titular' : banco ? 'banco' : txt}</span></span></button>`;
        }).join('')}</div></section>
      <div class="trio"><button class="btn sec" data-salvar="0">Salvar rascunho</button><button class="btn" data-salvar="1">Publicar</button></div>
      ${j.escalacao?.publicada ? '<p class="mute peq" style="margin:0;text-align:center">Já está publicada. Publicar de novo atualiza para todos.</p>' : ''}
      </main></div>`,
    ligar(r) {
      r.querySelectorAll('[data-esq]').forEach((b) => (b.onclick = () => { st.esquema = b.dataset.esq; atualizar(); }));
      r.querySelectorAll('[data-slot]').forEach((b) => (b.onclick = () => { const i = +b.dataset.slot; st.sel = st.sel === i ? null : i; atualizar(); }));
      const vg = r.querySelector('[data-vagar]'); if (vg) vg.onclick = () => { st.slots[st.sel] = null; st.sel = null; atualizar(); };
      r.querySelectorAll('[data-jog]').forEach((b) => (b.onclick = () => {
        const x = b.dataset.jog;
        if (st.sel != null) {
          const antes = st.slots.indexOf(x);
          if (antes >= 0) st.slots[antes] = st.slots[st.sel]; // troca de posição
          st.slots[st.sel] = x; st.reservas.delete(x); st.sel = null;
        } else if (st.slots.includes(x)) {
          st.slots[st.slots.indexOf(x)] = null; st.reservas.add(x);
        } else if (st.reservas.has(x)) st.reservas.delete(x);
        else st.reservas.add(x);
        atualizar();
      }));
      r.querySelectorAll('[data-salvar]').forEach((b) => (b.onclick = async () => {
        const publicar = b.dataset.salvar === '1';
        if (publicar && st.slots.filter(Boolean).length < 7) { aviso('Coloque pelo menos 7 titulares para publicar.'); return; }
        try {
          await db.upd(`jogos/${j.id}`, { escalacao: { esquema: st.esquema, slots: st.slots.map((x) => x || null), reservas: [...st.reservas], publicada: publicar || !!j.escalacao?.publicada } });
          montagens.delete(id);
          aviso(publicar ? 'Escalação publicada para o time.' : 'Rascunho salvo.');
          ir(publicar ? `/escalacao/${j.id}` : `/jogo/${j.id}`);
        } catch { aviso('Não deu para salvar.'); }
      }));
    }
  };
}

/* ---------- Convites ---------- */
let listaConvites = null;
async function carregarConvites() {
  listaConvites = [];
  try { listaConvites = await db.list('convites', {}); } catch { aviso('Sem permissão para ver os convites.'); }
  atualizar();
}
const gerarCodigo = (papel) => `CENT-${{ jogador: 'J', tecnico: 'T', diretoria: 'D' }[papel]}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

export function convites() {
  if (listaConvites === null) { listaConvites = []; carregarConvites(); }
  const url = location.origin + location.pathname;
  const linha = (c) => {
    const txt = `Bem-vindo à Família Centenário! Entre no app do time: ${url} e use o código ${c.id} (${PAPEIS[c.papel].toLowerCase()}).`;
    return `<div class="card" style="display:flex;flex-direction:column;gap:10px">
      <div class="card-topo" style="align-items:center"><div><div class="oswald" style="font-size:22px;letter-spacing:2px">${e(c.id)}</div><span class="mute peq">${e(PAPEIS[c.papel] || c.papel)}</span></div>
        <span class="pill ${c.ativo ? 'ok' : 'emp'}">${c.ativo ? 'Ativo' : 'Desativado'}</span></div>
      <div class="trio">${c.ativo ? `<a class="btn verde peq" href="${linkWhatsApp(txt)}" target="_blank" rel="noopener">${ic.zap(18)} Mandar</a>` : ''}
        <button class="btn sec peq" data-alternar="${e(c.id)}" data-ativo="${c.ativo ? 1 : 0}">${c.ativo ? 'Desativar' : 'Reativar'}</button></div></div>`;
  };
  return {
    html: `<div class="tela sem-nav"><header class="topo">${voltar('/inicio', 'Início')}<h1>Convites</h1><p class="sub">Um código por papel. Se um código vazar, desative e crie outro.</p></header>
      <main class="conteudo">
      ${listaConvites.length ? listaConvites.sort((a, b) => (b.ativo ? 1 : 0) - (a.ativo ? 1 : 0)).map(linha).join('') : '<div class="vazio"><b>Nenhum código ainda</b>Crie um para cada papel.</div>'}
      <section class="card"><h2>Criar código</h2><div class="trio" style="margin-top:10px">
        <button class="btn peq sec" data-novo="jogador">Jogador</button><button class="btn peq sec" data-novo="tecnico">Técnico</button><button class="btn peq sec" data-novo="diretoria">Diretoria</button></div></section>
      <a class="btn sec bloco" href="#/admin/membros">${ic.time(20)} Gerenciar elenco e papéis</a>
      </main></div>`,
    ligar(r) {
      r.querySelectorAll('[data-novo]').forEach((b) => (b.onclick = async () => {
        const papel = b.dataset.novo; const cod = gerarCodigo(papel);
        try { await db.set(`convites/${cod}`, { papel, ativo: true }); aviso(`Código ${cod} criado.`); carregarConvites(); }
        catch { aviso('Não deu para criar.'); }
      }));
      r.querySelectorAll('[data-alternar]').forEach((b) => (b.onclick = async () => {
        await db.upd(`convites/${b.dataset.alternar}`, { ativo: b.dataset.ativo !== '1' }); carregarConvites();
      }));
    }
  };
}

/* ---------- Elenco e papéis ---------- */
export function membros() {
  const todos = [...S.membros.values()].sort((a, b) => (b.ativo !== false) - (a.ativo !== false) || (a.numero ?? 999) - (b.numero ?? 999));
  return {
    html: `<div class="tela sem-nav"><header class="topo">${voltar('/admin/convites', 'Convites')}<h1>Elenco e papéis</h1><p class="sub">${plural(todos.filter((m) => m.ativo !== false).length, 'membro ativo', 'membros ativos')}</p></header>
      <main class="conteudo"><section class="tabela">${todos.map((m) => `<div class="lin lin-membro" style="${m.ativo === false ? 'opacity:.55' : ''}">${camisa(m)}
        <span class="quem"><b>${e(m.nome)}${m.id === S.user.uid ? ' (você)' : ''}</b><span>${e(POSICOES[m.posicao] || '—')}${m.ativo === false ? ' · desativado' : ''}</span></span>
        ${m.id === S.user.uid ? `<span class="pill ouro">${e(PAPEIS[m.papel])}</span>` : `<span class="ctrl"><select data-papel="${e(m.id)}" aria-label="Papel de ${e(m.nome)}" style="min-height:40px;border-radius:10px;border:1.5px solid var(--line2);background:#fff;padding:0 6px">${Object.entries(PAPEIS).map(([k, v]) => `<option value="${k}" ${m.papel === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <button class="btn peq ${m.ativo === false ? 'verde' : 'sec'}" data-ativo="${e(m.id)}" style="padding:0 10px">${m.ativo === false ? 'Reativar' : 'Tirar'}</button></span>`}
      </div>`).join('')}</section>
      <p class="mute peq" style="margin:0">"Tirar" bloqueia o acesso sem apagar o histórico de jogos e gols.</p></main></div>`,
    ligar(r) {
      r.querySelectorAll('[data-papel]').forEach((s) => (s.onchange = async () => { await db.upd(`membros/${s.dataset.papel}`, { papel: s.value }); aviso('Papel atualizado.'); }));
      r.querySelectorAll('[data-ativo]').forEach((b) => (b.onclick = async () => {
        const m = membro(b.dataset.ativo);
        await db.upd(`membros/${m.id}`, { ativo: m.ativo === false });
        aviso(m.ativo === false ? `${m.nome} voltou ao elenco.` : `${m.nome} saiu do app.`);
      }));
    }
  };
}

/* ---------- Temporadas: criar, deixar ativa, arquivar ---------- */
export function temporadas() {
  const ts = listaTemporadas();
  const prox = String(Math.max(new Date().getFullYear(), ...ts.map((t) => +t.id || 0)) + 1);
  const linha = (t) => {
    const cp = campanha(t.id);
    const n = S.jogos.filter((j) => temporadaDe(j) === t.id).length;
    return `<div class="card" style="display:flex;flex-direction:column;gap:10px">
      <div class="card-topo" style="align-items:center"><div><div class="oswald" style="font-size:24px">${e(t.id)}</div>
        <span class="mute peq">${plural(n, 'jogo', 'jogos')} · ${cp.v}V ${cp.e}E ${cp.d}D</span></div>
        <span class="pill ${t.status === 'ativa' ? 'ok' : 'pend'}">${t.status === 'ativa' ? 'Ativa' : 'Arquivada'}</span></div>
      ${t.status === 'ativa'
        ? '<span class="mute peq">Jogos novos entram aqui.</span>'
        : `<button class="btn peq verde" data-ativar="${e(t.id)}">Tornar ativa</button>`}</div>`;
  };
  return {
    fixa: true,
    html: `<div class="tela sem-nav"><header class="topo">${voltar('/temporadas', 'Temporadas')}<h1>Gestão de temporadas</h1>
      <p class="sub">Só uma fica ativa. Ao ativar outra, a anterior é arquivada: jogos, rankings e craques dela continuam guardados e dá para consultar a qualquer hora.</p></header>
      <main class="conteudo">
      <form class="card" data-nova style="display:flex;flex-direction:column;gap:10px" novalidate><h2>Nova temporada</h2>
        <div class="lado" style="align-items:end"><label class="campo">Ano<input name="ano" type="number" inputmode="numeric" min="2000" max="2100" value="${prox}"></label>
        <label class="marcar" style="min-height:48px"><input type="checkbox" name="ativar" checked style="width:22px;height:22px;accent-color:var(--verde)"> Já deixar ativa</label></div>
        <button class="btn bloco" type="submit">${ic.mais(18)} Criar temporada</button></form>
      ${ts.map(linha).join('')}
      <p class="mute peq" style="margin:0">Temporada arquivada não aparece ao marcar jogo novo, mas segue no seletor de Jogos, Ranking, Elenco e Perfil.</p>
      </main></div>`,
    ligar(r) {
      const ativar = async (ano) => {
        const agora = Date.now();
        for (const t of S.temporadas) if (t.status === 'ativa' && t.id !== ano) await db.upd(`temporadas/${t.id}`, { status: 'arquivada', arquivadaEm: agora });
        // A temporada que estava ativa só pelo ano (sem cadastro) vira cadastro arquivado.
        const antiga = temporadaAtiva();
        if (antiga !== ano && !S.temporadas.some((t) => t.id === antiga)) await db.set(`temporadas/${antiga}`, { nome: `Temporada ${antiga}`, status: 'arquivada', criadoEm: agora, arquivadaEm: agora });
        const doc = S.temporadas.find((t) => t.id === ano);
        if (doc) await db.upd(`temporadas/${ano}`, { status: 'ativa' });
        else await db.set(`temporadas/${ano}`, { nome: `Temporada ${ano}`, status: 'ativa', criadoEm: agora });
        S.temporadaSel = null;
      };
      const f = r.querySelector('[data-nova]');
      f.onsubmit = async (ev) => {
        ev.preventDefault();
        const ano = String(parseInt(f.ano.value, 10) || '');
        if (!/^\d{4}$/.test(ano)) { aviso('Digite o ano com 4 números.'); return; }
        if (listaTemporadas().some((t) => t.id === ano && t.cadastrada)) { aviso(`A temporada ${ano} já existe.`); return; }
        try {
          if (f.ativar.checked) await ativar(ano);
          else await db.set(`temporadas/${ano}`, { nome: `Temporada ${ano}`, status: 'arquivada', criadoEm: Date.now() });
          document.activeElement?.blur();
          aviso(f.ativar.checked ? `Temporada ${ano} criada e ativa.` : `Temporada ${ano} criada.`); atualizar();
        } catch { aviso('Não deu para salvar. Publique as regras novas do Firestore.'); }
      };
      r.querySelectorAll('[data-ativar]').forEach((b) => (b.onclick = async () => {
        try { await ativar(b.dataset.ativar); aviso(`Temporada ${b.dataset.ativar} ativa.`); } catch { aviso('Não deu para salvar.'); }
      }));
    }
  };
}
