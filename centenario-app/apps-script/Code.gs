/**
 * Centenário F.C. — envio de fotos e vídeos para o Google Drive do time.
 *
 * Roda na conta Google DO TIME. O app manda o arquivo em partes de 4 MB;
 * o script confere se quem envia é membro do time (pelo login do Firebase)
 * e grava na pasta configurada, numa subpasta por jogo.
 *
 * Propriedades do script (Configurações do projeto → Propriedades do script):
 *   PASTA_ID            id da pasta "Centenário - Galeria" no Drive do time
 *   FIREBASE_API_KEY    apiKey do config do Firebase
 *   FIREBASE_PROJECT_ID projectId do config do Firebase
 */

const PROPS = PropertiesService.getScriptProperties();
const cfg = (k) => {
  const v = PROPS.getProperty(k);
  if (!v) throw new Error('Falta a propriedade ' + k + ' no script.');
  return v;
};

function doPost(e) {
  try {
    const corpo = JSON.parse(e.postData.contents);
    if (corpo.acao === 'iniciar') return json(iniciar(corpo));
    if (corpo.acao === 'parte') return json(parte(corpo));
    if (corpo.acao === 'apagar') return json(apagar(corpo));
    return json({ ok: false, erro: 'Ação desconhecida.' });
  } catch (err) {
    return json({ ok: false, erro: String(err && err.message || err) });
  }
}

function doGet() {
  return json({ ok: true, app: 'Centenário F.C. — Drive', hora: new Date().toISOString() });
}

/* ---------- Quem está enviando ---------- */

/** Confere o login do Firebase e devolve { uid, papel }. Só membros ativos passam. */
function conferirMembro(token) {
  if (!token) throw new Error('Faça login de novo.');
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + cfg('FIREBASE_API_KEY'), {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: token }), muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('Login expirado. Feche e abra o app.');
  const uid = JSON.parse(r.getContentText()).users[0].localId;
  const m = lerDoc('membros/' + uid, token);
  if (!m || m.ativo !== true) throw new Error('Você não está no elenco do app.');
  return { uid: uid, papel: m.papel };
}

/** Lê um documento do Firestore com o login de quem pediu (as regras de segurança valem). */
function lerDoc(caminho, token) {
  const url = 'https://firestore.googleapis.com/v1/projects/' + cfg('FIREBASE_PROJECT_ID') + '/databases/(default)/documents/' + caminho;
  const r = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const campos = JSON.parse(r.getContentText()).fields || {};
  const saida = {};
  Object.keys(campos).forEach(function (k) {
    const v = campos[k];
    saida[k] = v.stringValue !== undefined ? v.stringValue
      : v.booleanValue !== undefined ? v.booleanValue
      : v.integerValue !== undefined ? Number(v.integerValue)
      : v.doubleValue !== undefined ? v.doubleValue : null;
  });
  return saida;
}

/* ---------- Envio em partes ---------- */

function iniciar(c) {
  const quem = conferirMembro(c.token);
  if (!c.tamanho || c.tamanho > 200 * 1024 * 1024) throw new Error('Arquivo grande demais.');
  if (!/^(image|video)\//.test(c.mime)) throw new Error('Só fotos e vídeos.');

  const pasta = subpasta(c.pasta);
  const nome = new Date().toISOString().slice(0, 10) + '_' + String(c.nome || 'arquivo').replace(/[^\w.\-]+/g, '_').slice(0, 60);
  const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
    method: 'post',
    contentType: 'application/json; charset=UTF-8',
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      'X-Upload-Content-Type': c.mime,
      'X-Upload-Content-Length': String(c.tamanho)
    },
    payload: JSON.stringify({ name: nome, parents: [pasta.getId()], description: 'Enviado pelo app por ' + quem.uid }),
    muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('O Drive recusou o envio (' + r.getResponseCode() + ').');
  const local = r.getHeaders()['Location'] || r.getHeaders()['location'];
  const sessao = Utilities.getUuid();
  CacheService.getScriptCache().put('up_' + sessao, JSON.stringify({ url: local, mime: c.mime }), 6 * 3600);
  return { ok: true, sessao: sessao };
}

function parte(c) {
  const s = CacheService.getScriptCache().get('up_' + c.sessao);
  if (!s) throw new Error('Envio expirado. Tente de novo.');
  const info = JSON.parse(s);
  const bytes = Utilities.base64Decode(c.dados);
  const fim = c.inicio + bytes.length - 1;
  const r = UrlFetchApp.fetch(info.url, {
    method: 'put',
    contentType: info.mime,
    headers: { 'Content-Range': 'bytes ' + c.inicio + '-' + fim + '/' + c.total },
    payload: bytes,
    muteHttpExceptions: true
  });
  const cod = r.getResponseCode();
  if (cod === 308) return { ok: true };
  if (cod === 200 || cod === 201) {
    const id = JSON.parse(r.getContentText()).id;
    DriveApp.getFileById(id).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    CacheService.getScriptCache().remove('up_' + c.sessao);
    return { ok: true, driveId: id };
  }
  throw new Error('Falha ao gravar parte do arquivo (' + cod + ').');
}

/* ---------- Apagar ---------- */

function apagar(c) {
  const quem = conferirMembro(c.token);
  const m = lerDoc('midias/' + c.midiaId, c.token);
  if (!m) throw new Error('Mídia não encontrada.');
  const admin = quem.papel === 'tecnico' || quem.papel === 'diretoria';
  if (!admin && m.autor !== quem.uid) throw new Error('Só quem enviou ou a diretoria pode apagar.');
  DriveApp.getFileById(m.driveId).setTrashed(true); // vai para a lixeira do Drive (30 dias para recuperar)
  return { ok: true };
}

/* ---------- Apoio ---------- */

function subpasta(nome) {
  const raiz = DriveApp.getFolderById(cfg('PASTA_ID'));
  const limpo = String(nome || 'Sem jogo').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80);
  const it = raiz.getFoldersByName(limpo);
  return it.hasNext() ? it.next() : raiz.createFolder(limpo);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Rode uma vez pelo editor para autorizar o acesso ao Drive. */
function autorizar() {
  DriveApp.getFolderById(cfg('PASTA_ID')).getName();
  Logger.log('Tudo certo: pasta encontrada.');
}
