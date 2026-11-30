// Configuração do app.
// Enquanto FIREBASE estiver vazio, o app abre em MODO DEMONSTRAÇÃO (dados de exemplo, nada é salvo).
//
// 1. Firebase: Console do Firebase → Configurações do projeto → Seus apps → App da Web → copie o objeto firebaseConfig.
// 2. APPS_SCRIPT_URL: o endereço que termina em /exec, gerado ao implantar o script do Drive (pasta apps-script/).

export const FIREBASE = {
  apiKey: "AIzaSyCp1Z5W6YlU4jNfjcNTS3T4ZOee1Cf8RQU",
  authDomain: "centenario-fc.firebaseapp.com",
  projectId: "centenario-fc",
  appId: "1:776670780501:web:3f8b4c11377cd1bd3048dc"
};

export const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzt7k9u3bW_1xBARLxwE-3DPxIbfkOuFffnKOAFcFXxOhM0fgybtZ98VnI79CUiNtRATg/exec';

// Versão do app (aparece em Meu perfil) — tools/versao.py atualiza.
export const VERSAO_APP = '14';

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
