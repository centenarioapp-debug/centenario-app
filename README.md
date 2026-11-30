# App Centenário F.C.

App dos jogadores do Centenário F.C. (desde 16/02/1964). Funciona no celular como app instalado (PWA), sem loja e de graça.

**O que tem:** login com Google ou e-mail e senha, próximo jogo com confirmação de presença, jogos e resultados, detalhe de cada jogo, galeria por jogo (fotos e vídeos no Google Drive do time, com compressão no celular), elenco com estatísticas, escalação no campinho, craque do jogo com votação, ranking da temporada, card de fim de jogo para Instagram e WhatsApp (post e Stories), e papéis de acesso (jogador, técnico, diretoria).

**Onde fica cada coisa:**

| Parte | Serviço | Custo |
|---|---|---|
| Site do app | Firebase Hosting (plano Spark) | grátis |
| Login com Google | Firebase Authentication | grátis |
| Jogos, presença, votos, elenco | Cloud Firestore (plano Spark) | grátis dentro da cota diária |
| Fotos e vídeos | Google Drive da conta do time (15 GB) | grátis |
| Envio para o Drive | Google Apps Script | grátis |

Sem nada configurado, o app abre em **modo demonstração** (dados de exemplo, nada é salvo). Dá para testar tudo assim antes de começar.

---

## Passo a passo para colocar no ar

Faça tudo logado na **conta Google do time**, não na sua pessoal. Guarde a senha com mais alguém da diretoria.

### 1. Firebase (10 min)

1. Acesse https://console.firebase.google.com → **Criar projeto** → nome `centenario-fc` (o ID pode ganhar um número no final; anote o ID). Pode desligar o Google Analytics.
2. Fique no plano **Spark** (gratuito). Não precisa de cartão.
3. Menu **Authentication** → **Começar** → aba **Método de login**:
   - ative **Google** → escolha o e-mail de suporte (o do time) → salvar;
   - clique em **Adicionar novo provedor** → **E-mail/senha** → ative só a primeira chave (**E-mail/senha**). Deixe "Link do e-mail (login sem senha)" **desligado** → salvar.
   - Aba **Configurações** → **Domínios autorizados**: confira se `SEU-ID.web.app` está na lista (o Firebase costuma adicionar sozinho).
   - Opcional: aba **Modelos** → **Redefinição de senha** → idioma **Português (Brasil)**, para o e-mail de "esqueci a senha" chegar em português.
4. Menu **Firestore Database** → **Criar banco de dados** → local **southamerica-east1 (São Paulo)** → **modo de produção**.
5. Engrenagem → **Configurações do projeto** → em "Seus apps" clique no ícone **</>** (Web) → apelido `app` → **Registrar**. Copie o objeto `firebaseConfig`.
6. Abra `docs/js/config.js` e cole os valores em `FIREBASE`:
   ```js
   export const FIREBASE = {
     apiKey: "...",
     authDomain: "SEU-ID.web.app",   // troque firebaseapp.com por web.app (login funciona melhor no iPhone)
     projectId: "SEU-ID",
     appId: "..."
   };
   ```

### 2. Primeiros códigos de convite (3 min)

No Firestore, crie a coleção **`convites`** com estes documentos (o ID do documento é o código):

| ID do documento | campo `papel` (string) | campo `ativo` (boolean) |
|---|---|---|
| `CENT-TEC1` | `tecnico` | `true` |
| `CENT-JOGA` | `jogador` | `true` |

Depois que o técnico entrar, ele cria e desativa códigos pelo próprio app (Início → Convites e elenco).

### 3. Pasta no Drive e script de envio (10 min)

1. No Google Drive do time, crie a pasta **Centenário - Galeria**. Abra a pasta e copie o ID do endereço (o trecho depois de `/folders/`).
2. Acesse https://script.google.com → **Novo projeto** → nome `Centenário Drive`.
3. Apague o conteúdo e cole o arquivo `apps-script/Code.gs`.
4. **Configurações do projeto** (engrenagem) → marque "Mostrar arquivo de manifesto appsscript.json". Volte ao editor, abra `appsscript.json` e cole o conteúdo de `apps-script/appsscript.json`.
5. Ainda em Configurações → **Propriedades do script** → adicione:
   - `PASTA_ID` = ID da pasta
   - `FIREBASE_API_KEY` = a `apiKey` do passo 1
   - `FIREBASE_PROJECT_ID` = o ID do projeto
6. No editor, escolha a função **autorizar** e clique **Executar**. Aceite as permissões (o Google vai avisar que o app não foi verificado: clique em Avançado → Acessar). Deve aparecer "Tudo certo: pasta encontrada".
7. **Implantar** → **Nova implantação** → tipo **App da Web** → Executar como: **Eu** → Quem pode acessar: **Qualquer pessoa** → Implantar. Copie o endereço que termina em `/exec`.
8. Cole em `docs/js/config.js`: `export const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/.../exec';`

> Se mudar o `Code.gs` depois, use **Implantar → Gerenciar implantações → editar → Nova versão** para manter o mesmo endereço.

### 4. Publicar no GitHub Pages (5 min, sem terminal)

1. No GitHub, crie o repositório `centenario-app` como **Public** e envie todos os arquivos deste projeto (as pastas `docs`, `apps-script`, `tools` e os arquivos soltos).
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch** → Branch **main**, pasta **/docs** → **Save**.
3. Em cerca de 1 minuto o app fica em `https://SEU-USUARIO.github.io/centenario-app/`.
4. Firestore → aba **Regras** → cole o conteúdo de `firestore.rules` → **Publicar** (obrigatório).
5. Authentication → Configurações → **Domínios autorizados** → adicione `SEU-USUARIO.github.io`. No `config.js`, deixe `authDomain` como `SEU-ID.firebaseapp.com`.
6. Para mudar algo, edite o arquivo no próprio GitHub (lápis) e faça o Commit: o Pages atualiza sozinho.

### 4b. Alternativa: publicar no Firebase Hosting (5 min)

Precisa do Node.js instalado (https://nodejs.org).

```bash
npm install -g firebase-tools
firebase login                      # entre com a conta do time
```

1. Em `.firebaserc`, troque `COLOQUE-O-ID-DO-PROJETO` pelo ID do projeto.
2. Em `docs/index.html`, troque as duas ocorrências de `SEU-PROJETO` pelo ID (é o que faz a imagem aparecer no link do WhatsApp).
3. Publique:
   ```bash
   firebase deploy
   ```

O app fica em `https://SEU-ID.web.app`. Esse comando publica o site e as regras de segurança do banco (`firestore.rules`).

### 5. Como funciona o login

- **Primeira vez:** o jogador digita o **código de convite** e escolhe como entrar: **Google** ou **e-mail e senha**. O código só serve para entrar no time e definir o papel; depois não é pedido de novo.
- **Depois:** o celular fica logado. Em celular novo, é só tocar em "Já sou do time · entrar" e usar o mesmo jeito de antes.
- **Google e e-mail são contas diferentes.** Quem entrou com Google deve sempre usar Google (e vice-versa). Se alguém entrar pelo jeito errado, o app pede o código de novo; nesse caso é só sair e entrar pelo jeito certo.
- **Esqueci a senha:** o app manda um e-mail para criar senha nova (o plano grátis permite 150 por dia).
- Não usamos login por link no e-mail porque o plano grátis do Firebase só envia 5 desses e-mails por dia.

### 6. Primeiro acesso

1. O técnico abre o link, digita `CENT-TEC1`, entra com o Google e completa o perfil.
2. Em **Convites e elenco**, ele manda o código de jogador no grupo do WhatsApp.
3. Cada jogador entra, coloca número e posição.
4. Teste com 2 ou 3 jogadores durante uma semana antes de liberar para todos.

**Instalar no celular:** Android → menu ⋮ → "Adicionar à tela inicial". iPhone (Safari) → Compartilhar → "Adicionar à Tela de Início".

---

## Como funciona por dentro

```
docs/
  index.html            casca do app + prévia do link (og-image.jpg)
  css/app.css           visual
  js/config.js          configuração (Firebase, script do Drive, limites)
  js/store.js           Firebase ou modo demonstração (mesma interface)
  js/state.js           estado e contas (presença, ranking, campanha)
  js/views-*.js         telas
  js/media.js           compressão e envio em partes para o Drive
  js/share.js           card de fim de jogo (post 1080x1350 e Stories 1080x1920)
  sw.js, manifest       instalação como app
apps-script/            script do Drive (roda na conta do time)
firestore.rules         regras de segurança
tools/                  geradores de ícones e da imagem de prévia, teste automático
                        (python3 tools/icons.py tools/fonts/Oswald.ttf docs/icons)
```

**Regras de segurança (`firestore.rules`):**
- Só entra quem tem código de convite ativo, e o papel vem do código.
- Só técnico e diretoria marcam jogos, lançam resultado, publicam escalação e gerenciam convites.
- Cada um confirma a própria presença.
- Craque do jogo: só vota quem jogou, ninguém vota em si mesmo, um voto por pessoa, e os votos só ficam visíveis depois que a votação fecha.
- Fotos e vídeos: qualquer membro envia; apaga quem enviou ou a diretoria.

**Fotos e vídeos:**
- Fotos são reduzidas para no máximo 1600 px (de ~5 MB para ~1 MB).
- Vídeos são recodificados no celular para no máximo 960 px, por volta de 10 MB por minuto. A compressão leva o tempo do próprio vídeo, e o app precisa ficar aberto. Limite: 3 minutos por vídeo (dá para mudar em `config.js`).
- Os arquivos ficam no Drive como "qualquer pessoa com o link pode ver". Só quem está no app vê a galeria, mas um link repassado abre o arquivo.
- Apagar no app manda o arquivo para a lixeira do Drive (recupera em 30 dias).

**Atualizar o app:** edite os arquivos e rode `firebase deploy` de novo. Se mudar arquivos da casca, aumente a `VERSAO` em `docs/sw.js` para os celulares pegarem a versão nova.

**Testar sem configurar:** `python3 -m http.server -d docs 8000` e abra http://localhost:8000.

**Card de fim de jogo:** quando o técnico salva o resultado, o app já abre o card. Qualquer jogador também acha em Jogo → "Card do fim de jogo". Tem dois formatos: **Post** (1080x1350, feed do Instagram e WhatsApp) e **Stories** (1080x1920, Stories e Status, com espaço livre em cima e embaixo). "Compartilhar" abre a lista do celular (Instagram, WhatsApp…); "Salvar no celular" guarda a imagem na galeria. Quando a votação fecha, o card inclui o craque do jogo.
