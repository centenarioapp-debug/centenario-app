// Configuração do app.
// Enquanto FIREBASE estiver vazio, o app abre em MODO DEMONSTRAÇÃO (dados de exemplo, nada é salvo).
//
// 1. Firebase: Console do Firebase → Configurações do projeto → Seus apps → App da Web → copie o objeto firebaseConfig.
// 2. APPS_SCRIPT_URL: o endereço que termina em /exec, gerado ao implantar o script do Drive (pasta apps-script/).

export const FIREBASE = {
  // apiKey: "...",
  // authDomain: "seu-projeto.firebaseapp.com",
  // projectId: "seu-projeto",
  // appId: "..."
};

export const APPS_SCRIPT_URL = '';

// Versão do SDK do Firebase carregada do CDN oficial (gstatic.com).
export const FIREBASE_SDK = '13.2.0';

// Limites da galeria
export const LIMITES = {
  fotoLadoMax: 1600,       // px do lado maior depois de comprimir
  fotoQualidade: 0.82,
  videoLadoMax: 960,       // px do lado maior do vídeo comprimido
  videoBitrate: 1_400_000, // bits por segundo (~10 MB por minuto)
  videoDuracaoMax: 180,    // segundos
  originalMaxMB: 60        // se não der para comprimir, envia o original só até esse tamanho
};
