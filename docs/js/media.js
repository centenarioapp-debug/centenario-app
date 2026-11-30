// Fotos e vídeos: compressão no celular, envio em partes para o Drive (via Apps Script) e endereços para exibir.
import { APPS_SCRIPT_URL, LIMITES } from './config.js?v=14';
import { db, modoDemo } from './store.js?v=14';

/* ---------- Endereços ---------- */
const ehDemo = (id) => String(id).startsWith('demo:');
// lh3.googleusercontent.com entrega a imagem de arquivos "qualquer pessoa com o link" sem depender de cookies
// (o drive.google.com/thumbnail falha no Safari do iPhone). O outro fica como reserva.
export const miniatura = (m, lado = 600) => ehDemo(m.driveId) ? m.driveId.slice(5) : `https://lh3.googleusercontent.com/d/${encodeURIComponent(m.driveId)}=w${lado}`;
export const miniaturaReserva = (m, lado = 600) => ehDemo(m.driveId) ? m.driveId.slice(5) : `https://drive.google.com/thumbnail?id=${encodeURIComponent(m.driveId)}&sz=w${lado}`;
export const imagemGrande = (m) => miniatura(m, 1600);
export const videoEmbutido = (m) => ehDemo(m.driveId) ? m.driveId.slice(5) : `https://drive.google.com/file/d/${encodeURIComponent(m.driveId)}/preview`;
export const linkBaixar = (m) => ehDemo(m.driveId) ? m.driveId.slice(5) : `https://drive.google.com/uc?export=download&id=${encodeURIComponent(m.driveId)}`;
export const ehVideoDemo = (m) => ehDemo(m.driveId);

/* ---------- Compressão ---------- */
async function abrirImagem(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* segue */ }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode(); return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

export async function comprimirFoto(file) {
  const img = await abrirImagem(file);
  const w0 = img.width, h0 = img.height;
  const k = Math.min(1, LIMITES.fotoLadoMax / Math.max(w0, h0));
  const w = Math.round(w0 * k), h = Math.round(h0 * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', LIMITES.fotoQualidade));
  if (!blob || blob.size >= file.size) return file; // já estava pequena
  return blob;
}

function formatoVideo() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null;
  const opcoes = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return opcoes.find((t) => MediaRecorder.isTypeSupported(t)) || null;
}

/** Recodifica o vídeo em resolução e bitrate menores. Leva o tempo do próprio vídeo (toca "por dentro"). */
export async function comprimirVideo(file, aoAvancar = () => {}) {
  const mime = formatoVideo();
  const url = URL.createObjectURL(file);
  const v = document.createElement('video');
  v.src = url; v.playsInline = true; v.preload = 'auto';
  await new Promise((ok, falha) => { v.onloadedmetadata = ok; v.onerror = () => falha(new Error('Não consegui abrir este vídeo.')); });
  if (v.duration > LIMITES.videoDuracaoMax) {
    URL.revokeObjectURL(url);
    throw new Error(`Vídeo muito longo (máximo ${Math.round(LIMITES.videoDuracaoMax / 60)} min). Corte no celular antes de enviar.`);
  }
  if (!mime) { URL.revokeObjectURL(url); return null; }

  const k = Math.min(1, LIMITES.videoLadoMax / Math.max(v.videoWidth, v.videoHeight));
  const w = Math.round(v.videoWidth * k / 2) * 2, h = Math.round(v.videoHeight * k / 2) * 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const stream = c.captureStream(30);

  let audio = null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    audio = new AC();
    const fonte = audio.createMediaElementSource(v);
    const destino = audio.createMediaStreamDestination();
    fonte.connect(destino); // não liga nas caixas de som: comprime em silêncio
    destino.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  } catch { v.muted = true; }

  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: LIMITES.videoBitrate, audioBitsPerSecond: 96000 });
  const partes = [];
  rec.ondataavailable = (ev) => ev.data.size && partes.push(ev.data);
  const fim = new Promise((ok) => (rec.onstop = ok));

  let ativo = true;
  const quadro = () => {
    if (!ativo) return;
    ctx.drawImage(v, 0, 0, w, h);
    aoAvancar(Math.min(1, v.currentTime / v.duration));
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(quadro); else requestAnimationFrame(quadro);
  };
  rec.start(1000);
  try { await audio?.resume(); await v.play(); } catch { v.muted = true; await v.play(); }
  quadro();
  await new Promise((ok) => (v.onended = ok));
  ativo = false;
  rec.stop(); await fim;
  stream.getTracks().forEach((t) => t.stop());
  audio?.close?.();
  URL.revokeObjectURL(url);
  const blob = new Blob(partes, { type: mime.split(';')[0] });
  return blob.size && blob.size < file.size * 0.9 ? blob : null;
}

/** Prepara um arquivo escolhido: comprime e diz o que aconteceu. */
export async function preparar(file, aoAvancar) {
  const video = file.type.startsWith('video/');
  if (!video && !file.type.startsWith('image/')) throw new Error('Só fotos e vídeos.');
  let blob = null;
  if (video) blob = await comprimirVideo(file, aoAvancar);
  else blob = await comprimirFoto(file);
  if (!blob) {
    if (file.size > LIMITES.originalMaxMB * 1048576) throw new Error(`Este celular não conseguiu comprimir e o vídeo passa de ${LIMITES.originalMaxMB} MB.`);
    blob = file;
  }
  const ext = blob.type.includes('mp4') ? 'mp4' : blob.type.includes('webm') ? 'webm' : blob.type.includes('png') ? 'png' : 'jpg';
  const base = (file.name || 'arquivo').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_').slice(0, 40);
  return { blob, tipo: video ? 'video' : 'foto', nome: `${base}.${ext}`, tamOriginal: file.size, tam: blob.size };
}

/* ---------- Envio para o Drive ---------- */
const PARTE = 4 * 1024 * 1024; // múltiplo de 256 KB, exigido pelo Drive

async function chamar(corpo) {
  if (!APPS_SCRIPT_URL) throw new Error('Falta configurar o endereço do script do Drive (config.js).');
  // text/plain evita a checagem CORS prévia, que o Apps Script não responde.
  const r = await fetch(APPS_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({ ok: false, erro: 'Resposta inválida do script do Drive.' }));
  if (!j.ok) throw new Error(j.erro || 'Falha no envio.');
  return j;
}

const paraBase64 = (blob) => new Promise((ok, falha) => {
  const fr = new FileReader();
  fr.onload = () => ok(String(fr.result).split(',')[1]);
  fr.onerror = () => falha(fr.error);
  fr.readAsDataURL(blob);
});

export async function enviar({ blob, nome }, pasta, aoAvancar = () => {}) {
  if (modoDemo) {
    for (let p = 0; p <= 1; p += 0.25) { aoAvancar(p); await new Promise((r) => setTimeout(r, 180)); }
    return 'demo:' + URL.createObjectURL(blob);
  }
  const token = await db.token();
  const { sessao } = await chamar({ acao: 'iniciar', token, nome, mime: blob.type || 'application/octet-stream', tamanho: blob.size, pasta });
  for (let inicio = 0; inicio < blob.size; inicio += PARTE) {
    const fatia = blob.slice(inicio, Math.min(blob.size, inicio + PARTE));
    let r, tentativa = 0;
    while (true) {
      try { r = await chamar({ acao: 'parte', sessao, inicio, total: blob.size, dados: await paraBase64(fatia) }); break; }
      catch (err) { if (++tentativa >= 3) throw err; await new Promise((ok) => setTimeout(ok, 1500 * tentativa)); }
    }
    aoAvancar(Math.min(1, (inicio + fatia.size) / blob.size));
    if (r.driveId) return r.driveId;
  }
  throw new Error('O Drive não confirmou o arquivo.');
}

export async function apagarNoDrive(midiaId) {
  if (modoDemo) return;
  const token = await db.token();
  await chamar({ acao: 'apagar', token, midiaId });
}

/* ---------- Baixar o arquivo de verdade (para salvar ou mandar no WhatsApp) ---------- */
const arquivos = new Map(); // midiaId -> File (não baixa duas vezes)

function deBase64(b64, mime) {
  const bin = atob(b64); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type: mime });
}

export async function obterArquivo(m) {
  if (arquivos.has(m.id)) return arquivos.get(m.id);
  const ext = m.tipo === 'video' ? 'mp4' : 'jpg';
  const nomeBase = `centenario-${(m.legenda || m.tipo).replace(/[^\w-]+/g, '_').slice(0, 30)}`;
  let blob = null;
  if (ehDemo(m.driveId)) blob = await (await fetch(m.driveId.slice(5))).blob();
  // Foto: tenta direto do Google (rápido). Vídeo, ou se a foto falhar: pelo script do Drive.
  if (!blob && m.tipo === 'foto') {
    try { const r = await fetch(miniatura(m, 2400), { mode: 'cors' }); if (r.ok) blob = await r.blob(); } catch { /* segue */ }
  }
  if (!blob) {
    const token = await db.token();
    const j = await chamar({ acao: 'baixar', token, midiaId: m.id });
    blob = deBase64(j.dados, j.mime);
  }
  const tipo = blob.type || (m.tipo === 'video' ? 'video/mp4' : 'image/jpeg');
  const extReal = tipo.includes('webm') ? 'webm' : tipo.includes('png') ? 'png' : ext;
  const f = new File([blob], `${nomeBase}.${extReal}`, { type: tipo });
  arquivos.set(m.id, f);
  return f;
}

/** Abre a lista do celular (Salvar imagem/vídeo, WhatsApp, Instagram…). Sem suporte: baixa o arquivo. */
export async function compartilharArquivo(f, texto) {
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], text: texto }); return 'ok'; }
    catch (err) { if (err.name === 'AbortError') return 'cancelado'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f); a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return 'baixado';
}
