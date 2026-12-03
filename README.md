# Estante Musical: partituras de orquestra e louvor

Primeira versão (v1). Monorepo com:

- `web/`: Next.js 15 (App Router) + Tailwind CSS + React Query + ky. Também é a **API** usada pelo app.
- `mobile/`: Expo (React Native, Expo Router) + React Query + ky. Android e iOS.

Banco: **Neon (PostgreSQL)**. Arquivos: **Firebase Storage** (bucket privado; os PDFs passam pela API, que confere se o usuário é da orquestra).

## O que já funciona

- Login com Google, Apple ou e-mail e senha pelo **Firebase Authentication**, com recuperação de senha (e-mail do Firebase). Os dados dos usuários continuam no Neon (`users.firebase_uid`).
- Cadastrar orquestra, código de convite (copiar/compartilhar, gerar novo), entrar com código, lista de membros.
- Configurações da orquestra (aba ⚙︎ Configurações): renomear, adicionar membros por e-mail (convite pendente para quem ainda não tem conta), remover membros, trocar papéis, transferir posse e apagar a orquestra.
- Perfil com o instrumento que a pessoa toca (e parte, ex. violino 2ª). Na busca, a partitura do instrumento dela vem no topo como "Seu instrumento".
- Excluir a própria conta em Meu perfil → Excluir conta (web e app), exigida pela App Store (regra 5.1.1(v)).
- Enviar PDF (até 30 MB) ou cadastrar link de site / Google Drive.
- Busca (módulo `web/src/lib/search`): título, compositor, número do hino, instrumento e texto do PDF, sem acento e tolerante a erro de digitação. Fontes (site / pasta do Drive) com sincronização em `/api/sources`.
- Visualizador de PDF (pdf.js) com rolagem, zoom e tela cheia. No app, o mesmo leitor abre em uma WebView.
- Interface em português (pt-BR) e inglês (en), com seletor de idioma com bandeira na web e no app. Traduções em `i18n/<namespace>/<idioma>.json`, compatíveis com o Tolgee (namespaces; veja `i18n/README.md`).

## Rodar localmente

### 1. Web + API

```bash
cd web
cp .env.example .env.local   # preencha as variáveis (tabela abaixo)
npm install
npm run dev                  # http://localhost:3000 (escuta em 0.0.0.0, acessível na rede)
```

- As tabelas são criadas sozinhas na primeira requisição, e as migrações de dados (tabela `schema_migrations`) também rodam sozinhas.
- O login precisa do Firebase configurado (`NEXT_PUBLIC_FIREBASE_*` e `FIREBASE_SERVICE_ACCOUNT`, veja "Login (Firebase Authentication)").
- Sem `FIREBASE_STORAGE_BUCKET`, os PDFs ficam em `web/data/uploads` (só em desenvolvimento).

### 2. App (Expo)

```bash
cd mobile
cp .env.example .env
npm install                  # também aplica os patches de mobile/patches (patch-package)
npx expo start -c            # Expo Go: login com e-mail e senha
npx expo run:ios             # build nativo: necessário para o login com Google e Apple
npx expo run:android
```

**Endereço da API (`EXPO_PUBLIC_API_URL`)**

| Onde o app roda | Valor |
| --- | --- |
| Simulador iOS | `http://localhost:3000` |
| Emulador Android | `http://localhost:3000` (o app troca sozinho para `10.0.2.2`, que é o Mac visto do emulador) |
| Celular físico | IP do computador na mesma rede, ex. `http://192.168.0.10:3000` (`ipconfig getifaddr en0`) |

Depois de mudar o `.env`, reinicie com `npx expo start -c`. No celular físico, o firewall do Mac precisa deixar o "node" receber conexões.

### Logs

- **App** (terminal do `npx expo start`): `[api] servidor: ...` ao abrir, `[api] → POST /api/...` em cada chamada, `[api] ← 200 ... (120 ms)` na resposta e `[api] ✕` em timeout ou erro de rede. Timeout de 20 s (envio de PDF: 120 s).
- **Servidor** (terminal do `npm run dev`): `[api] POST /api/auth/session 200 120ms`, uma linha por chamada (aviso se passar de 3 s ou der erro 500). Token do Firebase recusado aparece como `[auth] invalid Firebase ID token: <código>`.
- Os logs nunca mostram token, senha nem corpo da requisição.

## Variáveis de ambiente

**web/.env.local**

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Neon (connection string *pooled*) |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | Login no navegador (Firebase Authentication, app da Web). Valores públicos |
| `NEXT_PUBLIC_FIREBASE_APPLE_ENABLED` | `true` mostra "Entrar com Apple" no site (precisa do Services ID da Apple) |
| `FIREBASE_SERVICE_ACCOUNT` | Conta de serviço do Firebase: verifica o login (web e app) e acessa o Storage. Obrigatória |
| `FIREBASE_STORAGE_BUCKET` | Storage dos PDFs |
| `APP_URL` | Opcional: endereço público usado no retorno do Stripe |
| `NEXT_PUBLIC_TOLGEE_API_URL`, `NEXT_PUBLIC_TOLGEE_API_KEY` | Opcional: editar traduções no Tolgee (ver `i18n/README.md`) |
| `NEXT_PUBLIC_SITE_URL` | Endereço público do site para canonical, Open Graph, `robots.txt` e `sitemap.xml` (padrão `https://estantemusical.com`) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | E-mail de contato do rodapé, da página `/contact` e do JSON-LD (padrão `carlos.cfcortez@gmail.com`) |

**mobile/.env**

| Variável | Para quê |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Endereço da API (tabela acima) |
| `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID` | Firebase Authentication no app (os mesmos valores do app da Web) |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Login Google no app (o `id_token` do Google entra no Firebase) |

## Configuração das contas

- **Neon**: crie o projeto e copie a connection string *pooled* para `DATABASE_URL`.
- **Firebase**: Storage e Authentication no mesmo projeto. Gere uma chave de conta de serviço e cole o JSON em `FIREBASE_SERVICE_ACCOUNT`; `FIREBASE_STORAGE_BUCKET` = nome do bucket. Deixe as regras do Storage bloqueando acesso direto (`allow read, write: if false;`).

### Login (Firebase Authentication)

Como funciona:
- **Web:** o navegador entra pelo SDK do Firebase (Google e Apple em pop-up, ou e-mail e senha) e troca o ID token por um cookie de sessão httpOnly (`POST /api/auth/session`, cookie `__session`, 14 dias). Sair = `DELETE /api/auth/session`.
- **App:** entra pelo SDK JS do Firebase (sessão guardada no AsyncStorage). Google usa o `id_token` do `expo-auth-session`; Apple usa `expo-apple-authentication` (só iOS). Toda chamada da API leva o ID token do Firebase como `Authorization: Bearer`.
- **Servidor:** confere o token com o Firebase Admin (`FIREBASE_SERVICE_ACCOUNT`) e acha o usuário por `users.firebase_uid`. Na primeira vez, liga a conta antiga pelo e-mail, mas só se o Firebase garantir o e-mail (Google, Apple ou e-mail verificado). Um cadastro com senha usando o e-mail de uma conta antiga recebe `emailAlreadyRegistered`.

Passo a passo no [Console do Firebase](https://console.firebase.google.com) (projeto do Storage):
1. **Authentication › Primeiros passos**, depois **Sign-in method**, e ative:
   - **E-mail/senha**.
   - **Google**. Em "Lista de permissões de IDs do cliente de projetos externos", adicione os client IDs **iOS**, **Android** e **Web** que estão nos `EXPO_PUBLIC_GOOGLE_*` se eles foram criados em outro projeto do Google Cloud. Se forem do mesmo projeto, não precisa.
   - **Apple**. Para o app iOS basta ativar (o bundle `com.connectblue.estantemusical` precisa da capability "Sign in with Apple" no Apple Developer; o EAS liga sozinho com `ios.usesAppleSignIn`). Para o site, preencha Services ID, Team ID, Key ID e a chave privada da Apple, cadastre na Apple o domínio e o retorno `https://<projeto>.firebaseapp.com/__/auth/handler`, e ligue `NEXT_PUBLIC_FIREBASE_APPLE_ENABLED=true`.
2. **Authentication › Configurações › Domínios autorizados:** adicione `estantemusical.com` (e `www.estantemusical.com`, se usar). `localhost` já vem na lista.
3. **Authentication › Configurações › Contas de usuário:** deixe "Vincular contas que usam o mesmo e-mail" (uma conta por e-mail), que é o padrão.
4. **Configurações do projeto › Seus apps › Adicionar app › Web:** copie `apiKey`, `authDomain`, `projectId` e `appId` para `NEXT_PUBLIC_FIREBASE_*` (web) e `EXPO_PUBLIC_FIREBASE_*` (mobile e expo.dev › Environment variables). Não é preciso `GoogleService-Info.plist` nem `google-services.json`: o app usa o SDK JS.
5. **Authentication › Modelos › Redefinição de senha:** opcional, troque o nome do remetente e o idioma (pt-BR). O link do e-mail abre a página do Firebase para criar a senha.
6. **Google Cloud › Credenciais:** os clientes OAuth atuais continuam (iOS e Android para o app; o cliente Web do NextAuth não é mais usado pelo site, pode ficar).

**Senhas das contas antigas.** As senhas que já existiam (scrypt em `users.password_hash`) passam para o Firebase sozinhas no primeiro login: o Firebase recusa, o cliente chama `POST /api/auth/password/legacy`, o servidor confere a senha antiga, cria a conta no Firebase com a mesma senha e apaga o hash. Quem não lembrar a senha usa "Esqueci minha senha" (o servidor cria a conta no Firebase sem senha e o Firebase manda o e-mail).

## Site público e SEO

- Páginas públicas: `/` (landing), `/about`, `/contact`, `/terms`, `/privacy`, `/login`, `/signup`. Textos nas chaves `landing`, `site`, `about` e `contact` de `i18n/site/*.json` e `terms`, `privacy` de `i18n/legal/*.json`. O menu do topo das páginas públicas fica em `web/src/components/site/SiteHeader.tsx` e o carrossel da landing em `HeroCarousel.tsx`.
- **`LEGAL_IS_DRAFT`** em `web/src/lib/site.ts`: enquanto for `true`, Termos e Privacidade mostram o aviso de rascunho. Depois da revisão jurídica, mude para `false` e atualize `LEGAL_UPDATED_AT`.
- Versão em inglês para buscadores: `?lang=en` (`web/src/middleware.ts`; só vale se o visitante ainda não escolheu idioma).
- Áreas logadas têm `noindex` e ficam bloqueadas no `robots.txt`. Página pública nova: adicione em `PUBLIC_PAGES` (`web/src/lib/site.ts`) para entrar no sitemap.
- Imagem de compartilhamento: `web/src/app/opengraph-image.tsx`. Não use emoji nela: o gerador baixa a fonte de emoji da internet e o build falha sem rede.

## Suposições da v1

1. Um app web responsivo + um app Expo que consome a mesma API do Next.js.
2. Papéis da orquestra (`web/src/lib/roles.ts`): **owner** (Dono: tudo, inclusive apagar e transferir posse), **admin** (nome, membros, papéis, fontes), **librarian** (Arquivista: envia/remove partituras e fontes), **musician** (Músico: vê, busca e baixa). Quem cria é owner; quem entra por código ou convite é musician.
3. O código de convite é de 6 caracteres e não expira (o admin pode gerar outro).
4. Links do Google Drive precisam estar compartilhados como "qualquer pessoa com o link".
5. Nada foi publicado nem hospedado. A escolha de hospedagem (ex.: Vercel) fica para depois.

## Mudanças que exigem atenção

### Sempre (app mobile)

- **Login Google e Apple só funcionam no build nativo.** O Google recusa o redirect `exp://` do Expo Go (erro 400 `invalid_request`). No Expo Go, entre com e-mail e senha.
- **Mudou `bundleIdentifier`, `package` ou `scheme` no `app.json`?** Rode `npx expo prebuild --clean` antes do `npx expo run:ios` / `run:android`. O `scheme` inclui `com.connectblue.estantemusical`, que é para onde o Google devolve o login.
- **Patch `expo-modules-jsi` (Xcode 26).** O Expo SDK 58 é feito para o Xcode 27. No Xcode 26 o build falha com `sending 'slot' risks causing data races` (xcodebuild exit 65). O arquivo `mobile/patches/expo-modules-jsi+58.0.24.patch` corrige isso e é aplicado sozinho no `npm install` (`postinstall: patch-package`). Ao atualizar o Expo ou o Xcode 27, confira se o patch ainda é necessário. Se a versão do pacote mudar, o `patch-package` avisa e o patch precisa ser refeito ou apagado.
- **Logo / ícone do app.** Fonte única: `web/public/icon.svg` (cópia em `mobile/assets/logo.svg`). Os PNGs (`mobile/assets/icon.png`, ícones Android, splash, `web/public/icon-*.png`) são gerados a partir dele. Depois de trocar o ícone, rode `npx expo prebuild --clean` e `npx expo run:ios` / `run:android`. No Expo Go o ícone não muda.

### 2026-11-29: nomes em inglês (migração `001_english_values`)

- Rotas, parâmetros e valores do banco foram renomeados (ex. `/orchestras/[id]`, `category=worship`, `instrument=trumpet`). A migração `001_english_values` converte os dados existentes na primeira vez que o servidor sobe. Links antigos (`/o/...`) não funcionam mais.

### 2026-11-29: papéis da orquestra (migração `002_roles`)

- **Banco:** na primeira requisição depois de atualizar, a migração `002_roles` converte os papéis: quem criou cada orquestra vira `owner`, `member` vira `musician`, e quem já era `admin` continua `admin`. Não precisa rodar nada à mão, mas faça backup do Neon (branch) antes se houver dados reais.
- **API:** `DELETE /api/orchestras/:id` agora **apaga a orquestra** (só owner). Para sair, use `POST /api/orchestras/:id/leave`. Cuidado: uma versão antiga do app que use "Sair" chamava esse `DELETE`; se quem tocar for o dono, a orquestra é apagada. Não use builds antigos do app com o servidor novo.
- **Permissões:** músicos não podem mais enviar partituras (`POST /api/orchestras/:id/scores` exige librarian ou acima).
- **Novas rotas:** `PATCH /api/orchestras/:id/members/:userId` `{ role }`, `POST /api/orchestras/:id/transfer` `{ userId }`.
- Atualize web e app juntos.

### 2026-11-30: favoritos, coleções e edição de partitura

- **Banco:** novas tabelas `score_favorites`, `collections` e `collection_scores`. São criadas sozinhas quando o servidor sobe (`CREATE TABLE IF NOT EXISTS`); não há migração de dados.
- **Novas rotas:**
  - `PUT|DELETE /api/scores/:id/favorite`
  - `PATCH /api/scores/:id` (editar título, compositor, categoria, instrumento, tags, número do hino e link)
  - `GET|POST /api/orchestras/:id/collections` (`{ name, shared }`; `shared` exige librarian ou acima)
  - `PATCH|DELETE /api/collections/:id`
  - `GET /api/collections/:id/scores` (`{ score_ids }`) e `POST /api/collections/:id/scores` `{ scoreIds }` (até 500 de uma vez, devolve `{ added }`)
  - `PUT|DELETE /api/collections/:id/scores/:scoreId`
  - `GET /api/orchestras/:id/scores` aceita `favorites=1` e `collection=<id>`.
- **Aba Coleções** (web e app): criar, renomear, excluir e escolher várias partituras para uma coleção. Na web, `?tab=collections` abre direto nela.
- **Tela inicial:** nova tabela `score_views` (criada sozinha) guarda a última vez que cada usuário abriu cada partitura. Rota nova `GET /api/me/home` devolve `{ recent, favorites, collections }`.
- Atualize web e app juntos (o app novo chama rotas que o servidor antigo não tem).

### 2026-11-30: Google Tag Manager (web)

- Nova variável `NEXT_PUBLIC_GTM_ID` (ex.: `GTM-5BFPL9MD`). Defina também na hospedagem (ex.: Vercel) antes do build, porque `NEXT_PUBLIC_*` entra no build. O GTM só carrega em produção (`next build` + `next start`), não no `npm run dev`. Deixe vazia para desligar.
- O GA4 é configurado dentro do GTM (tag "Google Analytics: GA4 Configuration" com o ID `G-...`), não no código.

### 2026-12-02: Consentimento de cookies (Consent Mode v2)

- O site mostra um aviso de cookies (Aceitar / Recusar) quando `NEXT_PUBLIC_GTM_ID` está definida. A escolha fica no `localStorage` (`cookie-consent`) e pode ser mudada em "Preferências de cookies" no rodapé ou na seção Cookies de `/privacy`.
- Antes do GTM carregar, o código define o padrão do Google Consent Mode v2 com tudo `denied` (`analytics_storage`, `ad_storage`, `ad_user_data`, `ad_personalization`). Ao aceitar, envia `gtag('consent','update',{analytics_storage:'granted'})` e o evento `cookie_consent_update` no `dataLayer`. Ao recusar, apaga os cookies `_ga*`.
- **No GTM:** a tag do GA4 já respeita o Consent Mode (consentimento integrado do Google). Em *Admin > Configurações do contêiner*, ative "Ativar visão geral do consentimento" e confira que a tag GA4 não tem "consentimento adicional" exigindo algo além de `analytics_storage`. Não precisa de gatilho novo; publique uma nova versão do contêiner se mudar algo.
- A política de privacidade (pt-BR e en) agora cita o Google Analytics, os cookies `_ga`/`_ga_<ID>` e a base legal (consentimento). As novas chaves `cookies.*` e os textos de `privacy.s1`–`s5` precisam ser importados no Tolgee de novo.
- O aviso só aparece no `npm run dev` se `NEXT_PUBLIC_GTM_ID` estiver no `.env.local`; o GTM continua carregando só em produção.

### 2026-12-02: Excluir conta (App Store 5.1.1(v))

- Novo endpoint `DELETE /api/account` (sessão da web ou token `Bearer` do app), com a lógica em `web/src/lib/account.ts`. Se a pessoa é dona de uma orquestra que ainda tem outros membros, a API responde 409 `accountOwnsOrchestras`: é preciso transferir a posse ou apagar a orquestra antes. Orquestras em que ela é a única pessoa são apagadas com partituras, fontes e PDFs do Storage. Partituras que ela criou em outras orquestras continuam lá, no nome do dono da orquestra. Convites, membros, favoritos, coleções pessoais, histórico e links de senha saem junto com o usuário.
- Assinatura Stripe de uma orquestra apagada não é cancelada automaticamente (o mesmo vale para "Apagar orquestra"). Com `NEXT_PUBLIC_PRICING_ENABLED=true`, confira no painel do Stripe.
- Web: seção "Excluir conta" em `/profile`. App: mesma seção na tela de perfil. Nos dois é preciso digitar DELETE (ou EXCLUIR em pt-BR) e confirmar.
- Novas chaves `profile.delete*` e `errors.accountOwnsOrchestras`, e textos novos em `terms.s*` e `privacy.s*` (exclusão pelo app). Importe no Tolgee de novo.
- **App Store:** o build que está no App Store Connect não tem essa tela. Depois do merge, gere um build novo (`eas build -p ios` ou Xcode → Archive) e troque o build da versão antes de mandar para revisão.
- Teste: `web/src/lib/__tests__/account.test.ts` roda num Postgres descartável (`TEST_DATABASE_URL`, as tabelas são recriadas) e é pulado sem essa variável.
### 2026-12-02: ajustes para a revisão da App Store

- **Aviso de cookies fora do app:** as páginas `/embed/*` (visualizador dentro do app) não mostram mais o aviso de cookies. Ali o consentimento fica no padrão `denied`.
- **Instrumento traduzido:** partituras com instrumento detectado (ex.: "Trompete (Sib) 1") agora aparecem no idioma do usuário na tela inicial, nos detalhes e na edição. `GET /api/me/home` e `GET /api/scores/:id` passaram a devolver `instrument_key` e `part`. O valor salvo no banco não muda.
- **Contagem de partituras:** depois de enviar uma partitura no app, a contagem na lista de orquestras e a tela inicial se atualizam sozinhas.
- As mudanças do app só chegam aos usuários num **novo build iOS/Android**. Publique o web primeiro, porque o app novo usa os campos novos da API (o app antigo continua funcionando).

### 2026-12-02: partituras em imagem e em texto formatado

- **Novos tipos de partitura** (`scores.source_type`): `image` (uma ou mais imagens, uma por página) e `text` (letra/cifra com formatação). Colunas novas `scores.page_keys TEXT[]` e `scores.content_html TEXT`, criadas sozinhas no boot (`ALTER TABLE … ADD COLUMN IF NOT EXISTS`). Nada a migrar.
- **Upload** (`POST /api/orchestras/:id/scores`): o campo `file` agora aceita um PDF **ou** até 30 imagens (JPG, PNG, WEBP, GIF, HEIC/HEIF; 30 MB no total). O formato é conferido pelo conteúdo do arquivo. HEIC (fotos do iPhone) vira JPEG no servidor (`heic-convert`, em `serverExternalPackages`). Novo campo `content` (HTML do editor) cria uma partitura de texto; o HTML é sanitizado no servidor (`web/src/lib/richText.ts`, lista fechada de tags/estilos) ao salvar e ao ler.
- **Storage:** imagens ficam em `orchestras/<orquestra>/<partitura>/page-N.<ext>` e `file_key` aponta para a página 1. Apagar esse `file_key` (`deleteFile`/`deletePdf`) apaga a pasta inteira, então excluir partitura, orquestra ou conta continua limpando tudo sem mudança nesses fluxos.
- **API:** `GET /api/scores/:id/file?page=N` devolve a página N das imagens. `GET /api/scores/:id` devolve também `page_count` e `content_html`. `PATCH /api/scores/:id` aceita `content` em partituras de texto (reindexa a busca).
- **Busca:** o texto puro das partituras de texto vai para `text_content` (mesmo índice dos PDFs). Imagens não têm OCR: a busca usa título, compositor, instrumento e tags.
- **Editor:** web usa Tiptap (`web/src/components/RichTextEditor.tsx`). O app usa o mesmo editor numa WebView, pela página nova `/embed/editor` (sem login; o app injeta o conteúdo e recebe cada mudança por `postMessage`). Rode `npm install` em `web/`.
- **App:** o seletor de arquivo aceita PDF e imagens (vários de uma vez) com o `expo-document-picker` que já existia, então **não precisa de novo build nativo**. No iPhone ele abre o app Arquivos; escolher direto da galeria de Fotos ou tirar foto precisaria do `expo-image-picker` (novo build).
- Atualize web e app juntos. Traduções novas: `addScore.*`, `editor.*`, `score.imageError|textSmaller|textBigger`, `source.image|text`, `editScore.content` e `errors.*` (importar no Tolgee).

### 2026-12-02: login pelo Firebase Authentication (sai o NextAuth)

- **Configure o Firebase antes do deploy** (seção "Login (Firebase Authentication)"): provedores Google, E-mail/senha e Apple, domínio `estantemusical.com` autorizado e o app da Web.
- **Variáveis novas:** web `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_APP_ID` (e `NEXT_PUBLIC_FIREBASE_APPLE_ENABLED`); app `EXPO_PUBLIC_FIREBASE_*` (no `.env` e em expo.dev › Environment variables). `FIREBASE_SERVICE_ACCOUNT` agora é obrigatória.
- **Variáveis que saem:** `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_MOBILE_CLIENT_IDS`, `DEV_LOGIN`, `RESEND_API_KEY`, `EMAIL_FROM` (web) e `EXPO_PUBLIC_DEV_LOGIN` (app). O login de teste acabou; para testar sem Google, crie uma conta com e-mail e senha.
- **Banco:** coluna nova `users.firebase_uid` (índice único), criada sozinha no boot. Nada a migrar à mão: cada conta é ligada no primeiro login (pelo e-mail). `users.password_hash` e `password_resets` ficam só para as contas antigas.
- **Rotas:** novas `POST/DELETE /api/auth/session` e `POST /api/auth/password/legacy`; `POST /api/auth/password/forgot` só prepara contas antigas (o e-mail sai pelo Firebase). Saíram `/api/auth/[...nextauth]`, `/api/auth/mobile`, `/api/auth/signup`, `/api/auth/password/reset` e a página `/reset-password`.
- **Todo mundo entra de novo uma vez** (web e app): as sessões do NextAuth e os tokens antigos do app deixam de valer.
- **App:** precisa de **build nativo novo** (pacotes `firebase`, `@react-native-async-storage/async-storage`, `expo-apple-authentication` e a capability Sign in with Apple). Rode `npm install` e `npx expo prebuild --clean` antes de `npx expo run:ios` / `run:android`. O app antigo da loja para de entrar quando o servidor novo for publicado.
- **Excluir conta** também apaga o usuário no Firebase Authentication.
- **Node:** o `firebase-admin` pede Node 22+. O `jwks-rsa` (usado para conferir o token) depende do `jose` 6, que é só ESM e quebra com `ERR_REQUIRE_ESM` em Node abaixo de 22.12. Por isso o `web/package.json` tem um `overrides` que usa o `jose` 5 (CommonJS) dentro do `jwks-rsa`. Depois de atualizar, rode `npm install` no `web`.
- **i18n:** chaves novas `errors.emailAlreadyRegistered`, `accountExistsOtherProvider`, `popupBlocked`, `authNotConfigured`, `loginFailed`, `auth.login.withApple`, `auth.signup.withApple`; saíram `auth.reset.*`, `email.*`, `auth.login.dev*` e os erros `google*` do login antigo. Importe no Tolgee de novo.

### 2026-12-03: traduções por namespace, menu do site e carrossel

- **Traduções divididas por namespace:** `i18n/pt-BR.json` e `i18n/en.json` saíram. Agora são `i18n/<namespace>/<idioma>.json` com os namespaces `common`, `auth`, `app`, `errors`, `site` e `legal`. As chaves continuam iguais (`t("dashboard.title")` funciona sem mudar nada). O app só empacota `common`, `auth`, `app` e `errors`.
- **Tolgee:** ligue *Use namespaces* nas configurações do projeto e importe de novo (`npx @tolgee/cli push` já manda cada arquivo para o namespace certo). Depois apague as chaves antigas sem namespace. Passo a passo em `i18n/README.md`.
- **Se você tem outro branch** que mexe em `i18n/pt-BR.json`/`en.json`, mova as chaves novas para o arquivo do namespace certo ao fazer o merge.
- **App:** só muda JavaScript (não precisa de build nativo). Reinicie o Metro com `npx expo start -c` para ele ver as pastas novas.
- **Site:** textos de login ficaram genéricos (Google, Apple ou e-mail e senha), menu do topo com Sobre e Contato (e menu no celular), coração no "Apoie o projeto" e carrossel de 3 slides no topo da landing. Os botões de começar da landing agora levam para `/signup`. Chaves novas: `landing.nav.about|contact|menu|openMenu|closeMenu`, `landing.carousel.*`, `landing.features.access.*` (sai `landing.features.google.*`).
