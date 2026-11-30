// Camada de dados. Dois motores com a mesma interface:
//  - Firebase (Auth + Firestore), quando config.js tem a configuração;
//  - Demonstração em memória, para ver e testar o app sem configurar nada.
import { FIREBASE, FIREBASE_SDK } from './config.js';

export const modoDemo = !FIREBASE || !FIREBASE.apiKey;

let api;
export async function iniciar() {
  api = modoDemo ? await motorDemo() : await motorFirebase();
  return api;
}
export const db = new Proxy({}, { get: (_, k) => api[k] });

/* ---------------- Firebase ---------------- */
async function motorFirebase() {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK}`;
  const [A, U, F] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`)
  ]);
  const app = A.initializeApp(FIREBASE);
  const auth = U.getAuth(app);
  let fs;
  try {
    fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch {
    fs = F.getFirestore(app);
  }
  const ref = (p) => F.doc(fs, p);
  const comId = (s) => (s.exists() ? { id: s.id, ...s.data() } : null);
  const consulta = (p, o = {}) => {
    const partes = [];
    for (const w of o.where || []) partes.push(F.where(...w));
    if (o.order) partes.push(F.orderBy(o.order[0], o.order[1] || 'asc'));
    if (o.limit) partes.push(F.limit(o.limit));
    return F.query(F.collection(fs, p), ...partes);
  };

  let erroLogin = null;
  U.getRedirectResult(auth).catch((err) => { erroLogin = erroAuth(err) + ` (${err.code || 'erro'})`; });

  return {
    demo: false,
    onUser: (cb) => U.onAuthStateChanged(auth, (u) => cb(u && { uid: u.uid, nome: u.displayName || '', foto: u.photoURL || '', email: u.email || '' })),
    // Popup primeiro: o redirecionamento falha quando o app não está no Firebase Hosting
    // (o navegador bloqueia o retorno do login vindo de outro domínio).
    async entrar() {
      const prov = new U.GoogleAuthProvider();
      prov.setCustomParameters({ prompt: 'select_account' });
      try {
        await U.signInWithPopup(auth, prov);
      } catch (err) {
        if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') throw new Error('Login com Google cancelado.');
        if (err.code === 'auth/popup-blocked') throw new Error('O navegador bloqueou a janela do Google. Permita pop-ups para este site ou entre com e-mail e senha.');
        throw new Error(erroAuth(err) + ` (${err.code || 'erro'})`);
      }
    },
    erroLogin: () => erroLogin,
    async entrarEmail(email, senha) {
      try { await U.signInWithEmailAndPassword(auth, email, senha); }
      catch (err) { throw new Error(erroAuth(err)); }
    },
    async criarConta(email, senha, nome) {
      try {
        const c = await U.createUserWithEmailAndPassword(auth, email, senha);
        if (nome) await U.updateProfile(c.user, { displayName: nome });
      } catch (err) { throw new Error(erroAuth(err)); }
    },
    async esqueciSenha(email) {
      try { await U.sendPasswordResetEmail(auth, email, { url: location.origin + location.pathname }); }
      catch (err) { throw new Error(erroAuth(err)); }
    },
    sair: () => U.signOut(auth),
    token: () => auth.currentUser?.getIdToken(),
    agora: () => Date.now(),
    get: async (p) => comId(await F.getDoc(ref(p))),
    set: (p, d, merge = false) => F.setDoc(ref(p), d, { merge }),
    add: async (p, d) => (await F.addDoc(F.collection(fs, p), d)).id,
    upd: (p, d) => F.updateDoc(ref(p), d),
    del: (p) => F.deleteDoc(ref(p)),
    novoId: (p) => F.doc(F.collection(fs, p)).id,
    list: async (p, o) => (await F.getDocs(consulta(p, o))).docs.map(comId),
    watchDoc: (p, cb, erro) => F.onSnapshot(ref(p), (s) => cb(comId(s)), erro),
    watchCol: (p, o, cb, erro) => F.onSnapshot(consulta(p, o), (s) => cb(s.docs.map(comId)), erro)
  };
}

const ERROS_AUTH = {
  'auth/invalid-email': 'E-mail inválido.',
  'auth/invalid-credential': 'E-mail ou senha errados.',
  'auth/wrong-password': 'E-mail ou senha errados.',
  'auth/user-not-found': 'Não achamos conta com esse e-mail. Toque em "Criar conta".',
  'auth/email-already-in-use': 'Já existe conta com esse e-mail. Toque em "Já tenho conta".',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.',
  'auth/network-request-failed': 'Sem internet. Tente de novo.',
  'auth/missing-password': 'Digite a senha.',
  'auth/unauthorized-domain': 'Este endereço não está autorizado no Firebase (Authentication → Configurações → Domínios autorizados).',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'A apiKey do config.js está errada.',
  'auth/invalid-api-key': 'A apiKey do config.js está errada.',
  'auth/operation-not-allowed': 'Este jeito de entrar não está ativado no Firebase (Authentication → Método de login).',
  'auth/internal-error': 'Erro no login. Tente com e-mail e senha.'
};
const erroAuth = (err) => ERROS_AUTH[err?.code] || `Não deu para entrar (${err?.code || err?.message || 'erro'}).`;

/* ---------------- Demonstração ---------------- */
async function motorDemo() {
  const { semente, USUARIO_DEMO } = await import('./demo-data.js');
  const dados = new Map(); // caminho da coleção -> Map(id -> doc)
  const ouvintes = new Set();
  const col = (p) => { if (!dados.has(p)) dados.set(p, new Map()); return dados.get(p); };
  const separa = (p) => { const i = p.lastIndexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  for (const [p, docs] of Object.entries(semente())) for (const [id, d] of Object.entries(docs)) col(p).set(id, d);

  const avisar = () => queueMicrotask(() => ouvintes.forEach((f) => f()));
  const filtra = (p, o = {}) => {
    let xs = [...col(p).entries()].map(([id, d]) => ({ id, ...clone(d) }));
    for (const [f, op, v] of o.where || []) {
      xs = xs.filter((x) => op === '==' ? x[f] === v : op === '>=' ? x[f] >= v : op === '<=' ? x[f] <= v : op === '<' ? x[f] < v : op === '>' ? x[f] > v : op === 'in' ? v.includes(x[f]) : true);
    }
    if (o.order) { const [f, dir] = o.order; xs.sort((a, b) => (a[f] > b[f] ? 1 : a[f] < b[f] ? -1 : 0) * (dir === 'desc' ? -1 : 1)); }
    if (o.limit) xs = xs.slice(0, o.limit);
    return xs;
  };
  let usuario = null;
  const cbsUser = new Set();
  const espera = () => new Promise((r) => setTimeout(r, 120));

  return {
    demo: true,
    USUARIO_DEMO,
    onUser: (cb) => { cbsUser.add(cb); setTimeout(() => cb(usuario), 0); return () => cbsUser.delete(cb); },
    async entrar() { await espera(); usuario = { ...USUARIO_DEMO }; cbsUser.forEach((f) => f(usuario)); },
    async entrarEmail(email, senha) {
      await espera();
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('E-mail inválido.');
      if (!senha || senha.length < 6) throw new Error('E-mail ou senha errados.');
      usuario = { ...USUARIO_DEMO, email }; cbsUser.forEach((f) => f(usuario));
    },
    async criarConta(email, senha, nome) {
      await espera();
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('E-mail inválido.');
      if (!senha || senha.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
      usuario = { ...USUARIO_DEMO, email, nome: nome || USUARIO_DEMO.nome }; cbsUser.forEach((f) => f(usuario));
    },
    async esqueciSenha(email) {
      await espera();
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('E-mail inválido.');
    },
    async sair() { usuario = null; cbsUser.forEach((f) => f(null)); },
    erroLogin: () => null,
    token: async () => 'demo',
    agora: () => Date.now(),
    get: async (p) => { const [c, id] = separa(p); const d = col(c).get(id); return d ? { id, ...clone(d) } : null; },
    set: async (p, d, merge = false) => { const [c, id] = separa(p); col(c).set(id, merge ? { ...(col(c).get(id) || {}), ...clone(d) } : clone(d)); avisar(); },
    add: async (p, d) => { const id = Math.random().toString(36).slice(2, 12); col(p).set(id, clone(d)); avisar(); return id; },
    upd: async (p, d) => {
      const [c, id] = separa(p);
      if (!col(c).has(id)) throw new Error('não existe');
      const atual = clone(col(c).get(id));
      for (const [k, v] of Object.entries(clone(d))) {
        const partes = k.split('.'); let alvo = atual;
        partes.slice(0, -1).forEach((x) => { alvo[x] = alvo[x] && typeof alvo[x] === 'object' ? alvo[x] : {}; alvo = alvo[x]; });
        alvo[partes.at(-1)] = v;
      }
      col(c).set(id, atual); avisar();
    },
    del: async (p) => { const [c, id] = separa(p); col(c).delete(id); avisar(); },
    novoId: () => Math.random().toString(36).slice(2, 12),
    list: async (p, o) => filtra(p, o),
    watchDoc(p, cb) {
      const f = () => { const [c, id] = separa(p); const d = col(c).get(id); cb(d ? { id, ...clone(d) } : null); };
      ouvintes.add(f); setTimeout(f, 0); return () => ouvintes.delete(f);
    },
    watchCol(p, o, cb) {
      const f = () => cb(filtra(p, o));
      ouvintes.add(f); setTimeout(f, 0); return () => ouvintes.delete(f);
    }
  };
}
