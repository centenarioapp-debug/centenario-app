// Card de imagem para compartilhar no WhatsApp (resultado do jogo e craque).
// Gerado no próprio celular: não precisa de servidor, então continua de graça.
import { dataCurta } from './util.js?v=11';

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
