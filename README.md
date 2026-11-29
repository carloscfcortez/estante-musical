# Partituras: orquestra e louvores

Primeira versão (v1). Monorepo com:

- `web/`: Next.js 15 (App Router) + Tailwind CSS + React Query + ky. Também é a **API** usada pelo app.
- `mobile/`: Expo (React Native, Expo Router) + React Query + ky. Android e iOS.

Banco: **Neon (PostgreSQL)**. Arquivos: **Firebase Storage** (bucket privado; os PDFs passam pela API, que confere se o usuário é da orquestra).

## O que já funciona

- Login com Google (web: NextAuth; app: expo-auth-session, trocando o id_token por um token da API).
- Cadastrar orquestra, código de convite (copiar/compartilhar, gerar novo), entrar com código, lista de membros.
- Perfil com o instrumento que a pessoa toca (e parte, ex. violino 2ª). Na busca, a partitura do instrumento dela vem no topo como "Seu instrumento".
- Enviar PDF (até 30 MB) ou cadastrar link de site / Google Drive.
- Busca (módulo `web/src/lib/search`): título, compositor, número do hino, instrumento e texto do PDF, sem acento e tolerante a erro de digitação. Fontes (site / pasta do Drive) com sincronização em `/api/sources`.
- Visualizador de PDF (pdf.js) com rolagem, zoom e tela cheia. No app, o mesmo leitor abre em uma WebView.

## Rodar localmente

### 1. Web + API

```bash
cd web
cp .env.example .env.local   # preencha DATABASE_URL, NEXTAUTH_SECRET, Google e Firebase
npm install
npm run dev                  # http://localhost:3000
```

As tabelas são criadas sozinhas na primeira requisição.
Para testar sem Google, use `DEV_LOGIN=true` no `.env.local` (só em desenvolvimento).
Sem as variáveis do Firebase, os PDFs ficam em `web/data/uploads` (só em desenvolvimento).

### 2. App (Expo)

```bash
cd mobile
cp .env.example .env         # EXPO_PUBLIC_API_URL = IP do seu computador, ex. http://192.168.0.10:3000
npm install
npx expo start
```

O login Google no app precisa de um *development build* (`npx expo run:ios` / `run:android` ou `eas build --profile development`), porque o Expo Go não aceita o redirecionamento do Google.

## Configuração das contas

- **Google OAuth** (Google Cloud Console > Credenciais): um cliente "Aplicativo da Web" (redirect `http://localhost:3000/api/auth/callback/google`) e, para o app, clientes iOS e Android. Coloque os IDs do app em `GOOGLE_MOBILE_CLIENT_IDS` no web.
- **Neon**: crie o projeto e copie a connection string *pooled* para `DATABASE_URL`.
- **Firebase**: ative o Storage, gere uma chave de conta de serviço e cole o JSON em `FIREBASE_SERVICE_ACCOUNT`; `FIREBASE_STORAGE_BUCKET` = nome do bucket. Deixe as regras do Storage bloqueando acesso direto (`allow read, write: if false;`).

## Suposições da v1

1. Um app web responsivo + um app Expo que consome a mesma API do Next.js.
2. Quem cria a orquestra é admin; quem entra por código é membro. Qualquer membro pode enviar partituras; só admin ou quem enviou pode excluir.
3. O código de convite é de 6 caracteres e não expira (o admin pode gerar outro).
4. Links do Google Drive precisam estar compartilhados como "qualquer pessoa com o link".
5. Nada foi publicado nem hospedado. A escolha de hospedagem (ex.: Vercel) fica para depois.
