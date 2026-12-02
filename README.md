# Estante Musical: partituras de orquestra e louvor

Primeira versão (v1). Monorepo com:

- `web/`: Next.js 15 (App Router) + Tailwind CSS + React Query + ky. Também é a **API** usada pelo app.
- `mobile/`: Expo (React Native, Expo Router) + React Query + ky. Android e iOS.

Banco: **Neon (PostgreSQL)**. Arquivos: **Firebase Storage** (bucket privado; os PDFs passam pela API, que confere se o usuário é da orquestra).

## O que já funciona

- Login com Google ou com e-mail e senha, com recuperação de senha (web: NextAuth; app: troca o login por um token da API).
- Cadastrar orquestra, código de convite (copiar/compartilhar, gerar novo), entrar com código, lista de membros.
- Configurações da orquestra (aba ⚙︎ Configurações): renomear, adicionar membros por e-mail (convite pendente para quem ainda não tem conta), remover membros, trocar papéis, transferir posse e apagar a orquestra.
- Perfil com o instrumento que a pessoa toca (e parte, ex. violino 2ª). Na busca, a partitura do instrumento dela vem no topo como "Seu instrumento".
- Enviar PDF (até 30 MB) ou cadastrar link de site / Google Drive.
- Busca (módulo `web/src/lib/search`): título, compositor, número do hino, instrumento e texto do PDF, sem acento e tolerante a erro de digitação. Fontes (site / pasta do Drive) com sincronização em `/api/sources`.
- Visualizador de PDF (pdf.js) com rolagem, zoom e tela cheia. No app, o mesmo leitor abre em uma WebView.
- Planos **Gratuito** e **Pro** por orquestra, com uso (membros e armazenamento) nas configurações, páginas públicas `/pricing` e `/donate` (veja "Planos e doações").
- Interface em português (pt-BR) e inglês (en), com seletor de idioma com bandeira na web e no app. Traduções em `i18n/`, compatíveis com o Tolgee (veja "Idiomas e Tolgee").

## Rodar localmente

### 1. Web + API

```bash
cd web
cp .env.example .env.local   # preencha as variáveis (tabela abaixo)
npm install
npm run dev                  # http://localhost:3000 (escuta em 0.0.0.0, acessível na rede)
```

- As tabelas são criadas sozinhas na primeira requisição, e as migrações de dados (tabela `schema_migrations`) também rodam sozinhas.
- Para testar sem Google, use `DEV_LOGIN=true` no `.env.local` (só em desenvolvimento).
- Sem as variáveis do Firebase, os PDFs ficam em `web/data/uploads` (só em desenvolvimento).
- Sem `RESEND_API_KEY`, o link de recuperação de senha aparece no terminal.

### 2. App (Expo)

```bash
cd mobile
cp .env.example .env
npm install                  # também aplica os patches de mobile/patches (patch-package)
npx expo start -c            # Expo Go: login com e-mail e senha
npx expo run:ios             # build nativo: necessário para o login com Google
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
- **Servidor** (terminal do `npm run dev`): `[api] POST /api/auth/mobile 200 120ms`, uma linha por chamada (aviso se passar de 3 s ou der erro 500). No login Google do app, também `[auth/mobile] ...` com o tempo do Google e o motivo de uma recusa.
- Os logs nunca mostram token, senha nem corpo da requisição.

## Variáveis de ambiente

**web/.env.local**

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Neon (connection string *pooled*) |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | Sessão do NextAuth e token do app |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login Google no web |
| `GOOGLE_MOBILE_CLIENT_IDS` | IDs dos clientes iOS e Android do app, separados por vírgula |
| `FIREBASE_STORAGE_BUCKET`, `FIREBASE_SERVICE_ACCOUNT` | Storage dos PDFs |
| `DEV_LOGIN` | `true` só em desenvolvimento (login de teste) |
| `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` | E-mail de recuperação de senha |
| `NEXT_PUBLIC_TOLGEE_API_URL`, `NEXT_PUBLIC_TOLGEE_API_KEY` | Opcional: editar traduções no Tolgee (ver `i18n/README.md`) |
| `NEXT_PUBLIC_SITE_URL` | Endereço público do site para canonical, Open Graph, `robots.txt` e `sitemap.xml` (padrão `https://estantemusical.com`) |
| `NEXT_PUBLIC_PRICING_ENABLED` | Feature flag dos planos (`true` liga; padrão desligado). Veja "Planos e doações" |
| `PLAN_FREE_MAX_OWNED_ORCHESTRAS`, `PLAN_FREE_MAX_MEMBERS`, `PLAN_FREE_STORAGE_MB`, `PLAN_PRO_MAX_MEMBERS`, `PLAN_PRO_STORAGE_MB` | Limites dos planos (padrão 1, 30, 1024, 0, 20480; `0` = ilimitado). Veja "Planos e doações" |
| `STRIPE_SECRET_KEY`, `STRIPE_PRO_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` | Opcional: assinatura Pro pelo Stripe. Sem elas, o Pro é ativado à mão |
| `NEXT_PUBLIC_PRO_PRICE`, `NEXT_PUBLIC_DONATION_URL`, `NEXT_PUBLIC_PIX_KEY` | Opcional: preço do Pro em `/pricing`, link de doação e chave Pix em `/donate` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | E-mail de contato do rodapé, da página `/contact` e do JSON-LD (padrão `carlos.cfcortez@gmail.com`) |

**mobile/.env**

| Variável | Para quê |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Endereço da API (tabela acima) |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Login Google no app |
| `EXPO_PUBLIC_DEV_LOGIN` | `true` mostra o login de teste (o servidor também precisa de `DEV_LOGIN=true`) |

## Configuração das contas

- **Google OAuth** (Google Cloud Console > APIs e serviços > Credenciais):
  - Web: cliente "Aplicativo da Web" com redirect `http://localhost:3000/api/auth/callback/google`.
  - iOS: cliente "iOS" com bundle ID `com.connectblue.estantemusical`.
  - Android: cliente "Android" com pacote `com.connectblue.estantemusical` e o SHA-1 de debug (`cd mobile/android && ./gradlew signingReport`). Em configurações avançadas, ative "Esquema de URI personalizado".
  - Coloque os IDs iOS e Android em `GOOGLE_MOBILE_CLIENT_IDS` (web) e nos `EXPO_PUBLIC_GOOGLE_*` (mobile).
- **Neon**: crie o projeto e copie a connection string *pooled* para `DATABASE_URL`.
- **Firebase**: ative o Storage, gere uma chave de conta de serviço e cole o JSON em `FIREBASE_SERVICE_ACCOUNT`; `FIREBASE_STORAGE_BUCKET` = nome do bucket. Deixe as regras do Storage bloqueando acesso direto (`allow read, write: if false;`).

### Login com Google em produção (TestFlight / App Store / Play)

O app manda o `id_token` do Google para `POST /api/auth/mobile`, e o servidor confere o token no Google. O campo `aud` do token, que é o client ID que gerou o login, precisa estar na lista do servidor. Se o login falhar, a tela do app mostra o motivo:

| Mensagem no app | O que conferir |
| --- | --- |
| "Este app (client ID …xxxxxx) não está liberado no servidor" | No **servidor de produção**, `GOOGLE_MOBILE_CLIENT_IDS` precisa ter o client ID **iOS** (e o Android), separados por vírgula. Reinicie ou faça redeploy depois de mudar. O final mostrado (`…xxxxxx`) é o do client ID que o build usou. |
| "token de login é inválido ou expirou" | O relógio do aparelho, ou um login antigo. Tente de novo. |
| "não conseguiu falar com o Google" | Rede do servidor (saída para `oauth2.googleapis.com`). |

O que precisa bater entre os lugares:
1. **Google Cloud**: cliente **iOS** com bundle ID `com.connectblue.estantemusical` (o App Store ID e o Team ID são opcionais).
2. **Build do app (expo.dev)**: `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` = esse client ID, e `EXPO_PUBLIC_API_URL` = URL de produção. No EAS, o `.env` local não vai junto com o build: cadastre as variáveis em expo.dev › projeto › Environment variables (ambiente `production`) e gere um build novo. As variáveis `EXPO_PUBLIC_*` entram no build e não mudam depois.
3. **Servidor de produção**: o mesmo client ID em `GOOGLE_MOBILE_CLIENT_IDS`.

Os logs do servidor mostram `[auth/mobile] client ID ... não está em GOOGLE_CLIENT_ID / GOOGLE_MOBILE_CLIENT_IDS` quando o problema é esse.

## Site público e SEO

- Páginas públicas: `/` (landing), `/about`, `/contact`, `/terms`, `/privacy`, `/login`, `/signup`. Textos nas chaves `about`, `contact`, `terms`, `privacy` e `site` de `i18n/*.json`.
- **`LEGAL_IS_DRAFT`** em `web/src/lib/site.ts`: enquanto for `true`, Termos e Privacidade mostram o aviso de rascunho. Depois da revisão jurídica, mude para `false` e atualize `LEGAL_UPDATED_AT`.
- Versão em inglês para buscadores: `?lang=en` (`web/src/middleware.ts`; só vale se o visitante ainda não escolheu idioma).
- Áreas logadas têm `noindex` e ficam bloqueadas no `robots.txt`. Página pública nova: adicione em `PUBLIC_PAGES` (`web/src/lib/site.ts`) para entrar no sitemap.
- Imagem de compartilhamento: `web/src/app/opengraph-image.tsx`. Não use emoji nela: o gerador baixa a fonte de emoji da internet e o build falha sem rede.

## Planos e doações

**Feature flag:** os planos ficam **desligados por padrão**. Com `NEXT_PUBLIC_PRICING_ENABLED` diferente de `true`, nenhum limite é aplicado, `/pricing` dá 404 e sai do sitemap, o link "Preços" some do header e do rodapé, o card "Plano e uso" não aparece (web e app, porque a API não manda `plan`) e o checkout/webhook do Stripe ficam desligados. A página `/donate` e o botão "Apoie o projeto" continuam visíveis.

Para ligar: `NEXT_PUBLIC_PRICING_ENABLED=true` no `web/.env.local` (ou nas variáveis da hospedagem) e reinicie o `npm run dev` ou faça um novo build/deploy (variável `NEXT_PUBLIC_*` entra no build). O app mobile não precisa de build novo: ele mostra o card quando a API manda os dados do plano. Na primeira requisição com a flag ligada, as migrações `003`/`004` marcam como Pro fundadora todas as orquestras criadas até ali, então ninguém é bloqueado ao ligar.

- **Gratuito** (padrão de toda orquestra nova): todas as funcionalidades; cada pessoa cria até 1 orquestra gratuita; até 30 membros por orquestra (convites pendentes contam); até 1 GB de PDFs enviados por orquestra. Links do Google Drive e de sites são ilimitados e não contam.
- **Pro** (por orquestra): membros e orquestras ilimitados, 20 GB de PDFs. Orquestras Pro não contam no limite de orquestras de quem criou.
- Limites em `web/src/lib/plans.ts`, ajustáveis pelas variáveis `PLAN_*` (tabela acima). A página `/pricing` mostra os mesmos valores que a API aplica.
- A API recusa com `403` e os códigos `planOrchestraLimit`, `planMemberLimit` e `planStorageLimit` (mensagens traduzidas em `errors.*`). Ao passar do limite nada é apagado: só bloqueia criar orquestra, adicionar membro/convite e enviar PDF.
- **Orquestras que já existiam** viram Pro "fundadora" (`plan_source = 'grandfathered'`) pela migração `003_plans_grandfather` e não perdem nada.
- **Ativar Pro à mão** (sem pagamento):

  ```bash
  cd web
  npm run plan:set -- --list              # orquestras com plano, membros e MB usados
  npm run plan:set -- <id ou código> pro  # ou "free" para voltar
  ```

  Usa o `DATABASE_URL` do `web/.env.local` (no Neon de produção, rode com o `DATABASE_URL` de produção). Só altera as colunas de plano daquela orquestra.
- **Stripe (opcional)**: crie um produto "Estante Musical Pro" com preço mensal recorrente e copie o ID do preço (`price_...`) para `STRIPE_PRO_PRICE_ID`; a chave secreta vai em `STRIPE_SECRET_KEY`. Em Developers › Webhooks, crie o endpoint `https://<site>/api/billing/webhook` com os eventos `checkout.session.completed`, `customer.subscription.updated` e `customer.subscription.deleted`, e copie o segredo (`whsec_...`) para `STRIPE_WEBHOOK_SECRET`. Ative o *Customer portal* em Settings › Billing. Com isso, "Tornar Pro" nas configurações abre o checkout; sem isso, o botão vira "Falar sobre o Pro" (e-mail). Pix recorrente não é suportado pelo checkout do Stripe; para Pix use cartão no Stripe ou ative à mão.
- **Doações**: `/donate` mostra a chave Pix (`NEXT_PUBLIC_PIX_KEY`) e um link de pagamento (`NEXT_PUBLIC_DONATION_URL`, ex.: Stripe Payment Link, Mercado Pago, PayPal). Sem nenhuma das duas, mostra o e-mail de contato. O botão "♥ Apoie o projeto" fica no topo da área logada, no rodapé do site e nas configurações da orquestra.
- **App (iOS/Android)**: só mostra o plano e o uso. Mudar de plano e doar ficam no site, porque as lojas exigem compra dentro do app para assinaturas digitais.

## Suposições da v1

1. Um app web responsivo + um app Expo que consome a mesma API do Next.js.
2. Papéis da orquestra (`web/src/lib/roles.ts`): **owner** (Dono: tudo, inclusive apagar e transferir posse), **admin** (nome, membros, papéis, fontes), **librarian** (Arquivista: envia/remove partituras e fontes), **musician** (Músico: vê, busca e baixa). Quem cria é owner; quem entra por código ou convite é musician.
3. O código de convite é de 6 caracteres e não expira (o admin pode gerar outro).
4. Links do Google Drive precisam estar compartilhados como "qualquer pessoa com o link".
5. Nada foi publicado nem hospedado. A escolha de hospedagem (ex.: Vercel) fica para depois.

## Mudanças que exigem atenção

### Sempre (app mobile)

- **Login Google só funciona no build nativo.** O Google recusa o redirect `exp://` do Expo Go (erro 400 `invalid_request`). No Expo Go, entre com e-mail e senha.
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
  - `DELETE /api/collections/:id/scores` `{ scoreIds }` (tira várias de uma vez, ex.: todas as partes de um hino; devolve `{ removed }`)
  - `PUT|DELETE /api/collections/:id/scores/:scoreId`
  - `GET /api/orchestras/:id/scores` aceita `favorites=1` e `collection=<id>`.
- **Aba Coleções** (web e app): criar, renomear, excluir e escolher várias partituras para uma coleção. Na web, `?tab=collections` abre direto nela.
- Atualize web e app juntos (o app novo chama rotas que o servidor antigo não tem).

### 2026-11-30: planos Gratuito/Pro (migração `003_plans_grandfather`)

- **Feature flag:** tudo isto só vale com `NEXT_PUBLIC_PRICING_ENABLED=true` (atualizado em 2026-12-02; padrão desligado).
- **Banco (só adiciona):** colunas `orchestras.plan`, `plan_source`, `plan_updated_at`, `stripe_customer_id`, `stripe_subscription_id` e `scores.file_size`, criadas com `ADD COLUMN IF NOT EXISTS` quando o servidor sobe. As migrações `003_plans_grandfather` e `004_plans_grandfather_on_enable` (só rodam com a flag ligada) marcam como Pro fundadora as orquestras que existiam até ligar a flag. Nada é apagado; mesmo assim, crie um branch de backup no Neon antes se houver dados reais.
- `scores.file_size` dos PDFs antigos é preenchido aos poucos (lendo o tamanho no Firebase Storage) quando alguém abre as configurações da orquestra.
- **Novas rotas:** `POST /api/orchestras/:id/billing` `{ action: "checkout" | "portal" }` (devolve `{ url }`; `501 billingNotConfigured` sem Stripe) e `POST /api/billing/webhook` (Stripe). `GET /api/orchestras/:id` agora traz `plan` (plano, limites e uso) e `billing`.
- **Novas páginas públicas:** `/pricing` e `/donate` (no sitemap).
- Atualize web e app juntos para o app mostrar o card de plano (o app antigo continua funcionando; só não mostra o card).

### 2026-11-30: splash do app

- Novo pacote `expo-splash-screen` (já no `mobile/package.json`) e plugin no `app.json`: fundo branco com o logo (`assets/splash-icon.png`) no centro. Rode `cd mobile && npx expo install expo-splash-screen` (ou `npm install`), depois `npx expo prebuild --clean` e `npx expo run:ios` / `run:android`. No Expo Go a splash nativa não muda.
