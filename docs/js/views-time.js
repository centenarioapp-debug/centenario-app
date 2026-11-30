// Telas: elenco, perfil e escalação.
import { db } from './store.js?v=12';
import { S, atualizar, ir, souAdmin, membro, nome, jogo, jogadores, proximos, encerrados, estatisticas } from './state.js?v=12';
import { e, ic, camisa, dataLonga, dataCurta, titulo, plural, aviso, POSICOES, PAPEIS } from './util.js?v=12';
import { naoEncontrado } from './views-main.js?v=12';

const voltar = (href, txt) => `<a class="voltar" href="#${href}">${ic.voltar()}${e(txt)}</a>`;

/* ---------- Esquemas táticos (posições em % do campo; o primeiro é o goleiro) ---------- */
export const ESQUEMAS = {
  '4-3-3': { pos: [[50, 90], [85, 70], [62, 74], [38, 74], [15, 70], [50, 52], [72, 46], [28, 46], [80, 22], [50, 14], [20, 22]], nomes: ['GOL', 'LD', 'ZAG', 'ZAG', 'LE', 'VOL', 'MEI', 'MEI', 'PD', 'CA', 'PE'] },
  '4-4-2': { pos: [[50, 90], [85, 70], [62, 74], [38, 74], [15, 70], [60, 50], [84, 44], [40, 50], [16, 44], [62, 18], [38, 18]], nomes: ['GOL', 'LD', 'ZAG', 'ZAG', 'LE', 'VOL', 'MD', 'VOL', 'ME', 'ATA', 'ATA'] },
  '3-5-2': { pos: [[50, 90], [86, 48], [70, 74], [50, 76], [30, 74], [62, 54], [38, 54], [50, 34], [14, 48], [62, 16], [38, 16]], nomes: ['GOL', 'ALA', 'ZAG', 'ZAG', 'ZAG', 'VOL', 'VOL', 'MEI', 'ALA', 'ATA', 'ATA'] },
  '4-2-3-1': { pos: [[50, 90], [85, 70], [62, 74], [38, 74], [15, 70], [62, 56], [38, 56], [82, 34], [50, 36], [18, 34], [50, 14]], nomes: ['GOL', 'LD', 'ZAG', 'ZAG', 'LE', 'VOL', 'VOL', 'PD', 'MEI', 'PE', 'CA'] }
};

/** Desenha o campo com os 11 titulares. */
export function gramado(esquema, slots, { editavel = false, sel = null } = {}) {
  const E = ESQUEMAS[esquema] || ESQUEMAS['4-3-3'];
  const linhas = `<div class="l" style="inset:12px;border-radius:6px"></div><div class="l" style="left:12px;right:12px;top:50%;height:0;border-width:2px 0 0"></div>
    <div class="l" style="left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%"></div>
    <div class="l" style="left:50%;bottom:12px;width:150px;height:56px;margin-left:-75px;border-bottom:0"></div>
    <div class="l" style="left:50%;top:12px;width:150px;height:56px;margin-left:-75px;border-top:0"></div>`;
  const jogs = E.pos.map(([x, y], i) => {
    const m = membro(slots?.[i]);
    const tag = editavel ? 'button type="button"' : 'div';
    const fecha = editavel ? 'button' : 'div';
    return `<${tag} class="jog ${editavel ? 'edit' : ''} ${sel === i ? 'sel' : ''}" style="left:${x}%;top:${y}%" ${editavel ? `data-slot="${i}" aria-label="Posição ${E.nomes[i]}${m ? ': ' + e(m.nome) : ' vaga'}"` : ''}>
      ${m ? `<span class="num">${e(m.numero ?? '–')}</span><span>${e(m.nome)}</span>` : `<span class="num vago">${E.nomes[i]}</span><span>${editavel ? 'escolher' : 'vaga'}</span>`}</${fecha}>`;
  }).join('');
  return `<div class="gramado">${linhas}${jogs}</div>`;
}

/* ---------- Elenco ---------- */
let posFiltro = 'T';

function presencaPct(id, m) {
  const desde = m.criadoEm || 0;
  const jogosDesde = encerrados().filter((j) => j.data >= desde - 30 * 864e5 && (j.jogaram || []).length);
  if (!jogosDesde.length) return null;
  const foi = jogosDesde.filter((j) => j.jogaram.includes(id)).length;
  return Math.round((foi / jogosDesde.length) * 100);
}

export function elenco() {
  const st = estatisticas();
  const lista = jogadores().filter((m) => posFiltro === 'T' || m.posicao === posFiltro);
  const craque = [...st.entries()].sort((a, b) => b[1].craque - a[1].craque)[0];
  const art = [...st.entries()].sort((a, b) => b[1].gols - a[1].gols)[0];
  const chip = (k, t) => `<button class="chip" aria-pressed="${posFiltro === k}" data-pos="${k}">${t}</button>`;
  const pill = (v) => v == null ? '<span class="mute peq">–</span>' : `<span class="pill ${v >= 80 ? 'ok' : v >= 60 ? 'esp' : 'emp'}" style="padding:2px 8px">${v}%</span>`;
  return {
    html: `<div class="tela"><header class="topo"><div class="topo-linha" style="margin-bottom:10px"><h1>Elenco</h1><span class="sub" style="margin:0">${plural(jogadores().length, 'jogador', 'jogadores')}${art?.[1].gols ? ` · artilheiro: ${e(nome(art[0]))}` : ''}</span></div>
      <label class="busca">${ic.time(18)}<span class="sr">Buscar jogador</span><input type="search" data-busca placeholder="Buscar por nome ou número"></label></header>
      <main class="conteudo">
      ${craque?.[1].craque ? `<a class="card destaque-craque" href="#/ranking" style="color:var(--ink);padding:10px 14px"><div class="trofeu" style="width:40px;height:40px">${ic.trofeu()}</div><div style="flex:1"><div class="mute" style="font-size:12px">Craque da temporada</div><b>${e(nome(craque[0]))} · ${craque[1].craque}× craque do jogo</b></div><span class="link-mini">Ranking</span></a>` : ''}
      <div class="chips">${chip('T', 'Todos')}${Object.entries(POSICOES).map(([k, v]) => chip(k, v === 'Meio-campo' ? 'Meio' : v)).join('')}</div>
      <section class="tabela"><div class="cab"><span style="flex:1">Jogador</span><span class="n">Jogos</span><span class="n">Gols</span><span class="w">Pres.</span></div>
      ${lista.length ? lista.map((m) => { const s = st.get(m.id) || { jogos: 0, gols: 0 }; return `<a class="lin" data-nome="${e((m.nome + ' ' + (m.numero ?? '')).toLowerCase())}" href="#/perfil/${e(m.id)}">${camisa(m)}<span class="quem"><b>${e(m.nome)}${m.id === S.user.uid ? ' <span class="mute" style="font-weight:400">(você)</span>' : ''}</b><span>${e(POSICOES[m.posicao] || 'Posição a definir')}</span></span><span class="n">${s.jogos}</span><span class="n" style="font-weight:700">${s.gols}</span><span class="w">${pill(presencaPct(m.id, m))}</span></a>`; }).join('') : '<p class="mute peq">Ninguém nesta posição.</p>'}
      </section>
      ${souAdmin() ? `<a class="btn sec bloco" href="#/admin/convites">${ic.convite(20)} Convites e gestão do elenco</a>` : ''}
      </main></div>`,
    ligar(r) {
      r.querySelectorAll('[data-pos]').forEach((b) => (b.onclick = () => { posFiltro = b.dataset.pos; atualizar(); }));
      const busca = r.querySelector('[data-busca]');
      busca.oninput = () => {
        const q = busca.value.trim().toLowerCase();
        r.querySelectorAll('.tabela .lin').forEach((l) => (l.hidden = q && !l.dataset.nome.includes(q)));
      };
    },
    fixa: true
  };
}

/* ---------- Perfil ---------- */
export function perfil(id) {
  const meu = !id || id === S.user.uid;
  const m = meu ? S.eu : membro(id);
  if (!m) return naoEncontrado('/elenco', 'Elenco');
  const uidAlvo = meu ? S.user.uid : id;
  const s = estatisticas().get(uidAlvo) || { jogos: 0, gols: 0, craque: 0 };
  const stats = `<section class="kpis"><div class="kpi"><span>Jogos</span><b>${s.jogos}</b></div><div class="kpi"><span>Gols</span><b>${s.gols}</b></div><div class="kpi"><span>Craque</span><b style="color:var(--lar)">${s.craque}</b></div></section>`;
  if (!meu) {
    return {
      html: `<div class="tela"><header class="topo">${voltar('/elenco', 'Elenco')}<div class="ola" style="margin-top:6px">${camisa(m)}<div><h1>${e(m.nome)}</h1><p class="sub">${e(POSICOES[m.posicao] || 'Posição a definir')} · ${e(PAPEIS[m.papel] || '')}</p></div></div></header>
        <main class="conteudo">${stats}${souAdmin() ? `<a class="btn sec bloco" href="#/admin/membros">Gerenciar no elenco</a>` : ''}</main></div>`
    };
  }
  const semNumero = m.numero == null && m.papel === 'jogador';
  return {
    fixa: true,
    html: `<div class="tela"><header class="topo">${voltar('/inicio', 'Início')}<h1>Meu perfil</h1><p class="sub">${e(PAPEIS[m.papel])} · ${e(S.user.email || '')}</p></header>
      <main class="conteudo">
      ${semNumero ? '<div class="card" style="background:var(--lar-bg);border-color:#f1cf9f"><b>Complete seu perfil</b><p class="peq" style="margin:4px 0 0">Coloque o número da camisa e a posição para aparecer certinho no elenco e na escalação.</p></div>' : ''}
      <form class="card" data-form style="display:flex;flex-direction:column;gap:12px" novalidate>
        <label class="campo">Nome no app<input name="nome" required maxlength="30" value="${e(m.nome)}"></label>
        <div class="lado">
          <label class="campo">Número da camisa<input name="numero" type="number" inputmode="numeric" min="0" max="99" value="${e(m.numero ?? '')}"></label>
          <label class="campo">Posição<select name="posicao"><option value="">—</option>${Object.entries(POSICOES).map(([k, v]) => `<option value="${k}" ${m.posicao === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        </div>
        <button class="btn bloco verde" type="submit">Salvar</button>
      </form>
      ${stats}
      <button class="btn sec bloco" data-sair>${ic.sair()} Sair da conta</button>
      <p class="mute peq" style="text-align:center;margin:0">Para instalar: no Android, menu ⋮ → "Adicionar à tela inicial". No iPhone, Compartilhar → "Adicionar à Tela de Início".</p>
      </main></div>`,
    ligar(r) {
      const f = r.querySelector('[data-form]');
      f.onsubmit = async (ev) => {
        ev.preventDefault();
        const d = new FormData(f);
        const nomeN = String(d.get('nome') || '').trim();
        if (!nomeN) { aviso('Coloque seu nome.'); return; }
        const num = d.get('numero') === '' ? null : Math.max(0, Math.min(99, parseInt(d.get('numero'), 10)));
        const dono = num != null && [...S.membros.values()].find((x) => x.id !== S.user.uid && x.numero === num && x.ativo !== false);
        try {
          await db.upd(`membros/${S.user.uid}`, { nome: nomeN.slice(0, 30), numero: num, posicao: d.get('posicao') || null });
          aviso(dono ? `Salvo. Atenção: ${dono.nome} também usa a ${num}.` : 'Perfil salvo.');
          document.activeElement?.blur(); atualizar();
        } catch { aviso('Não deu para salvar.'); }
      };
      r.querySelector('[data-sair]').onclick = () => db.sair();
    }
  };
}

/* ---------- Escalação ---------- */
export function escalacao(jogoId) {
  const candidatos = proximos();
  const j = jogoId ? jogo(jogoId) : (candidatos.find((x) => x.escalacao?.publicada) || candidatos[0]);
  const cabec = (sub) => `<header class="topo">${jogoId ? voltar('/jogo/' + jogoId, 'Jogo') : ''}<h1>Escalação</h1><p class="sub">${sub}</p>
    ${j?.escalacao?.publicada ? '<span class="pill ok" style="margin-top:8px">Publicada pelo técnico</span>' : ''}</header>`;
  if (!j) {
    return { html: `<div class="tela">${cabec('Sem jogo marcado')}<main class="conteudo"><div class="vazio"><b>Nenhum jogo marcado</b>A escalação aparece aqui quando o técnico publicar.</div></main></div>` };
  }
  const sub = `${e(j.mandante !== false ? 'x ' + j.adversario : j.adversario + ' x Centenário')} · ${dataLonga(j.data)}`;
  const esc = j.escalacao;
  if (!esc?.publicada) {
    return {
      html: `<div class="tela">${cabec(sub)}<main class="conteudo"><div class="vazio"><b>Ainda não publicada</b>O técnico monta a escalação depois que o pessoal confirma presença.</div>
        ${souAdmin() ? `<a class="btn bloco" href="#/admin/escalacao/${e(j.id)}">${ic.campo(20)} Montar escalação</a>` : ''}
        ${candidatos.length > 1 ? `<div class="chips">${candidatos.map((x) => `<a class="chip" href="#/escalacao/${e(x.id)}" aria-pressed="${x.id === j.id}" style="display:inline-flex;align-items:center;text-decoration:none;color:inherit">${dataCurta(x.data)} · ${e(x.adversario)}</a>`).join('')}</div>` : ''}
        </main></div>`
    };
  }
  const idx = (esc.slots || []).indexOf(S.user.uid);
  const reserva = (esc.reservas || []).includes(S.user.uid);
  const minhaPos = idx >= 0 ? (ESQUEMAS[esc.esquema] || ESQUEMAS['4-3-3']).nomes[idx] : null;
  return {
    html: `<div class="tela">${cabec(sub)}<main class="conteudo">
      ${minhaPos ? `<div class="card" style="background:var(--verde-claro);border-color:#bfe0c9;padding:10px 14px"><b>Você é titular</b> · ${e(minhaPos)}</div>` : reserva ? '<div class="card" style="padding:10px 14px"><b>Você está no banco</b> · fique pronto!</div>' : ''}
      <div class="chips"><span class="chip" aria-pressed="true" style="display:inline-flex;align-items:center">${e(esc.esquema)}</span></div>
      ${gramado(esc.esquema, esc.slots)}
      <section class="card"><div class="card-topo"><h2>Reservas</h2><span class="mute peq">${plural((esc.reservas || []).length, 'jogador', 'jogadores')}</span></div>
        <div class="etiquetas">${(esc.reservas || []).map((x) => `<span class="etq">${e(membro(x)?.numero ?? '')} · ${e(nome(x))}</span>`).join('') || '<span class="mute peq">Sem reservas</span>'}</div></section>
      ${souAdmin() ? `<a class="btn sec bloco" href="#/admin/escalacao/${e(j.id)}">${ic.lapis()} Editar escalação</a>` : ''}
      </main></div>`
  };
}
