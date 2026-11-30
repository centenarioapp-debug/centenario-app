// Card de imagem para compartilhar no WhatsApp (resultado do jogo e craque).
// Gerado no próprio celular: não precisa de servidor, então continua de graça.
import { dataCurta } from './util.js?v=14';

const VERDE = '#17703a', VERDE2 = '#0f4f28', VERM = '#c8202f', OURO = '#f2c230';
const EXTERNO = new Path2D('M8 14 Q100 -8 192 14 L192 122 Q192 198 100 230 Q8 198 8 122Z');
const INTERNO = new Path2D('M22 26 Q100 8 178 26 L178 120 Q178 186 100 216 Q22 186 22 120Z');

function escudo(ctx, x, y, escala) {
  ctx.save(); ctx.translate(x, y); ctx.scale(escala, escala);
  ctx.fillStyle = '#fff'; ctx.fill(EXTERNO);
  ctx.fillStyle = VERM; ctx.fill(INTERNO);
  ctx.save(); ctx.clip(INTERNO); ctx.fillStyle = VERDE;
  for (const xx of [48, 90, 132]) ctx.fillRect(xx, 0, 20, 230);
  ctx.restore(); ctx.restore();
}

let escudoImg = null;
async function carregarEscudo() {
  if (escudoImg) return escudoImg;
  try { const i = new Image(); i.src = 'img/escudo.png'; await i.decode(); escudoImg = i; } catch { escudoImg = null; }
  return escudoImg;
}

function texto(ctx, t, x, y, { tam = 40, cor = '#fff', peso = 600, fonte = 'Oswald', alinhar = 'center', max } = {}) {
  ctx.font = `${peso} ${tam}px ${fonte}, Impact, sans-serif`;
  ctx.fillStyle = cor; ctx.textAlign = alinhar; ctx.textBaseline = 'alphabetic';
  if (max) { while (ctx.measureText(t).width > max && tam > 18) { tam -= 2; ctx.font = `${peso} ${tam}px ${fonte}, Impact, sans-serif`; } }
  ctx.fillText(t, x, y);
}

/**
 * Card de fim de jogo.
 *  formato 'post'  → 1080x1350 (feed do Instagram e WhatsApp)
 *  formato 'story' → 1080x1920 (Stories e Status), com margem livre em cima e embaixo
 */
export async function cardJogo(j, { nomeDe, craque, formato = 'post' } = {}) {
  await Promise.all([document.fonts.load('600 80px Oswald'), document.fonts.load('700 40px "DM Sans"')]).catch(() => {});
  const W = 1080, H = formato === 'story' ? 1920 : 1350;
  const y0 = formato === 'story' ? 250 : 0; // Stories: tira a área coberta pela barra do Instagram
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, VERDE2); g.addColorStop(1, '#0a3a1d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = .06; ctx.fillStyle = '#fff';
  for (let i = -H; i < W; i += 140) { ctx.beginPath(); ctx.moveTo(i, H); ctx.lineTo(i + 60, H); ctx.lineTo(i + 60 + H, 0); ctx.lineTo(i + H, 0); ctx.fill(); }
  ctx.restore();
  if (formato === 'story') texto(ctx, 'FIM DE JOGO', W / 2, y0 + 10, { tam: 46, cor: OURO });

  const Y = (v) => y0 + v + (formato === 'story' ? 40 : 0);
  const ag = await carregarEscudo();
  if (ag) { const h = 300, w = h * ag.width / ag.height; ctx.drawImage(ag, W / 2 - w / 2, Y(60), w, h); }
  else escudo(ctx, W / 2 - 110, Y(80), 1.1);
  texto(ctx, (j.tipo || 'Jogo').toUpperCase() + ' · ' + dataCurta(j.data), W / 2, Y(420), { tam: 36, cor: '#cfe6d6', peso: 700, fonte: '"DM Sans"' });

  const nos = 'CENTENÁRIO', eles = (j.adversario || 'ADVERSÁRIO').toUpperCase();
  const [esq, dir] = j.mandante !== false ? [nos, eles] : [eles, nos];
  const [pe, pd] = j.placar ? (j.mandante !== false ? [j.placar.nos, j.placar.eles] : [j.placar.eles, j.placar.nos]) : ['', ''];
  texto(ctx, esq, 270, Y(540), { tam: 64, max: 400 });
  texto(ctx, dir, 810, Y(540), { tam: 64, max: 400 });
  if (j.placar) {
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 230, Y(580), 460, 220, 28); ctx.fill();
    texto(ctx, `${pe}  x  ${pd}`, W / 2, Y(750), { tam: 180 });
    const res = j.placar.nos > j.placar.eles ? ['VITÓRIA', VERDE] : j.placar.nos < j.placar.eles ? ['DERROTA', VERM] : ['EMPATE', '#55635a'];
    ctx.fillStyle = res[1]; ctx.beginPath(); ctx.roundRect(W / 2 - 120, Y(830), 240, 64, 32); ctx.fill();
    texto(ctx, res[0], W / 2, Y(876), { tam: 38 });
  } else {
    texto(ctx, 'x', W / 2, Y(720), { tam: 120, cor: '#9fc3ab' });
  }

  const gols = (j.gols || []).filter((x) => x.autor).map((x) => nomeDe(x.autor));
  if (gols.length) {
    const cont = {}; gols.forEach((n) => (cont[n] = (cont[n] || 0) + 1));
    const nomes = Object.entries(cont).map(([n, q]) => (q > 1 ? `${n} (${q})` : n));
    texto(ctx, 'GOLS', W / 2, Y(965), { tam: 30, cor: '#9fc3ab' });
    // quebra em até 2 linhas
    const linhas = [[]];
    ctx.font = '700 40px "DM Sans", sans-serif';
    for (const n of nomes) {
      const atual = linhas[linhas.length - 1];
      if (ctx.measureText([...atual, n].join(' · ')).width > W - 160 && atual.length) linhas.push([n]); else atual.push(n);
    }
    linhas.slice(0, 2).forEach((l, i) => texto(ctx, l.join(' · '), W / 2, Y(1018 + i * 52), { tam: 40, peso: 700, fonte: '"DM Sans"', max: W - 120 }));
  }
  if (craque) {
    const yc = formato === 'story' ? Y(1180) : Y(1100);
    ctx.fillStyle = OURO; ctx.beginPath(); ctx.roundRect(140, yc, W - 280, 104, 24); ctx.fill();
    texto(ctx, 'CRAQUE DO JOGO: ' + craque.toUpperCase(), W / 2, yc + 68, { tam: 46, cor: '#3b2a00', max: W - 340 });
  }
  texto(ctx, 'FAMÍLIA CENTENÁRIO', W / 2, formato === 'story' ? H - 330 : H - 80, { tam: 44, cor: '#e3f1e7' });
  if (formato === 'story') texto(ctx, 'DESDE 1964', W / 2, H - 280, { tam: 28, cor: '#9fc3ab' });
  ctx.fillStyle = VERM; ctx.fillRect(0, H - 24, W / 3, 24);
  ctx.fillStyle = '#fff'; ctx.fillRect(W / 3, H - 24, W / 3, 24);
  ctx.fillStyle = VERDE; ctx.fillRect(2 * W / 3, H - 24, W / 3, 24);
  return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
}

/**
 * Imagem da escalação (1080x1350) para mandar no grupo ou postar.
 * titulares: [{x, y (em % do campo), pos, numero, nome}] · reservas: ['10 Paulinho', …]
 */
export async function cardEscalacao({ jogo: j, esquema, titulares, reservas = [] }) {
  await Promise.all([document.fonts.load('600 80px Oswald'), document.fonts.load('700 40px "DM Sans"')]).catch(() => {});
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, VERDE2); g.addColorStop(1, '#0a3a1d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const ag = await carregarEscudo();
  if (ag) { const h = 150, w = h * ag.width / ag.height; ctx.drawImage(ag, 60, 34, w, h); } else escudo(ctx, 60, 30, 0.62);
  texto(ctx, 'ESCALAÇÃO', 250, 112, { tam: 72, alinhar: 'left', max: 600 });
  const adv = j.mandante !== false ? `x ${j.adversario}` : `${j.adversario} x Centenário`;
  texto(ctx, `${adv} · ${dataCurta(j.data)} · ${esquema}`.toUpperCase(), 252, 162, { tam: 32, cor: '#cfe6d6', peso: 700, fonte: '"DM Sans"', alinhar: 'left', max: 780 });

  // Campo
  const fx = 70, fy = 220, fw = W - 140, fh = 880;
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#1f8a45' : '#228f49'; ctx.fillRect(fx, fy + i * fh / 8, fw, fh / 8 + 1); }
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4;
  ctx.strokeRect(fx + 14, fy + 14, fw - 28, fh - 28);
  ctx.beginPath(); ctx.moveTo(fx + 14, fy + fh / 2); ctx.lineTo(fx + fw - 14, fy + fh / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(fx + fw / 2, fy + fh / 2, 90, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(fx + fw / 2 - 180, fy + 14, 360, 130);
  ctx.strokeRect(fx + fw / 2 - 180, fy + fh - 144, 360, 130);

  for (const p of titulares) {
    const x = fx + p.x / 100 * fw, y = fy + p.y / 100 * fh - 14;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(x + 3, y + 5, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.nome ? VERM : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(x, y, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
    texto(ctx, String(p.nome ? p.numero : p.pos), x, y + 15, { tam: p.nome ? 42 : 28 });
    const rot = p.nome || 'vaga';
    ctx.font = '700 28px "DM Sans", sans-serif';
    const larg = Math.min(230, ctx.measureText(rot).width + 26);
    ctx.fillStyle = 'rgba(8,40,20,.82)'; ctx.beginPath(); ctx.roundRect(x - larg / 2, y + 52, larg, 42, 21); ctx.fill();
    texto(ctx, rot, x, y + 83, { tam: 28, peso: 700, fonte: '"DM Sans"', max: 210 });
  }

  if (reservas.length) {
    texto(ctx, 'RESERVAS', W / 2, 1160, { tam: 30, cor: '#9fc3ab' });
    const linhas = [[]];
    ctx.font = '700 34px "DM Sans", sans-serif';
    for (const n of reservas) {
      const atual = linhas[linhas.length - 1];
      if (ctx.measureText([...atual, n].join(' · ')).width > W - 140 && atual.length) linhas.push([n]); else atual.push(n);
    }
    linhas.slice(0, 2).forEach((l, i) => texto(ctx, l.join(' · '), W / 2, 1206 + i * 46, { tam: 34, peso: 700, fonte: '"DM Sans"', max: W - 100 }));
  }
  texto(ctx, 'FAMÍLIA CENTENÁRIO', W / 2, H - 48, { tam: 30, cor: '#e3f1e7' });
  ctx.fillStyle = VERM; ctx.fillRect(0, H - 20, W / 3, 20);
  ctx.fillStyle = '#fff'; ctx.fillRect(W / 3, H - 20, W / 3, 20);
  ctx.fillStyle = VERDE; ctx.fillRect(2 * W / 3, H - 20, W / 3, 20);
  return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
}

/** Compartilha a imagem (WhatsApp etc.). Sem suporte, baixa o arquivo. */
export async function compartilharImagem(blob, nomeArquivo, legenda) {
  const arquivo = new File([blob], nomeArquivo, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo], text: legenda }); return 'compartilhado'; }
    catch (err) { if (err.name === 'AbortError') return 'cancelado'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nomeArquivo;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'baixado';
}

/** Baixa a imagem para a galeria / pasta de downloads. */
export function baixarImagem(blob, nomeArquivo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nomeArquivo;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Abre o WhatsApp com um texto pronto (para cobrar presença). */
export const linkWhatsApp = (txt) => `https://wa.me/?text=${encodeURIComponent(txt)}`;
