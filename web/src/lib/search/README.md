# Busca e indexação de partituras (v1)

Módulo do app web (Next.js) em `web/src/lib/search/`, com as rotas em `web/src/app/api/`.
O app do celular (Expo) usa as mesmas rotas pela API.

## Como funciona

- **Fontes** (`sources`): cada orquestra cadastra as suas.
  - `website`: uma página (ex.: Google Sites dos Hinos da Harpa). Segue links para **pastas do Drive**
    (cada pasta = um hino, cada PDF = uma parte), arquivos do Drive e PDFs diretos.
  - `gdrive`: link de uma pasta do Drive (subpastas viram obras).
  - `upload`: PDFs enviados pelo app (Firebase Storage), indexados por `indexUploadedPdf()`.
- **Indexação**: título da obra, número do hino, título alternativo (inglês), compositor,
  instrumento (detectado do nome do arquivo, em pt e en) e texto do PDF.
- **Busca** (Postgres/Neon): `tsvector` com pesos (título > compositor > instrumento > texto),
  sem acento (`unaccent`), por prefixo, por número do hino, e tolerante a erro de digitação (`pg_trgm`).
- **Recomendação**: resultados agrupados por obra; a parte do instrumento do perfil
  (`users.instrument`, ex. `trompete` ou `violino:2`) vem no topo, com `recommended: true`.

## Auto indexador

Aba **Fontes** da orquestra (admin): cole o link de um site ou de uma pasta do Drive, escolha a frequência e as páginas.

- **Rastreamento:** abre a página, segue os links para pastas e arquivos do Drive (também em iframes) e PDFs.
  Com "subpáginas" (`crawl_depth` 1 ou 2), também abre os links para páginas do mesmo site que ficam abaixo da URL informada.
- **Agenda:** `sources.auto_sync_hours` (padrão 24 h, 0 = só manual). A próxima execução fica em `next_sync_at`.
- **Quem dispara:**
  - Servidor Node (`next start` ou `next dev`): `src/instrumentation.ts` liga um agendador que verifica a cada 10 min
    (`AUTO_INDEX_INTERVAL_MIN`). Para desligar, use `AUTO_INDEX=off`.
  - Vercel ou outro ambiente serverless: um cron chama `GET /api/cron/sync` com `Authorization: Bearer $CRON_SECRET`.
    Cada chamada reindexa uma fonte.
- **Reindexação:** é incremental. Entram arquivos novos e saem os que sumiram. Se alguma pasta ou página não abrir (privada ou fora do ar),
  o resto é indexado, nada é removido e o aviso aparece na aba Fontes.
- **Trava no banco:** `sync_lock_until` impede duas sincronizações da mesma fonte ao mesmo tempo. Se der erro, tenta de novo em 1 hora.

## Integração

```ts
import { indexUploadedPdf, searchScores, INSTRUMENTS } from "@/lib/search";

await indexUploadedPdf(scoreId, buffer);           // depois do putPdf()
const scores = await searchScores({ orchestraId, q, userInstrument: user.instrument });
```

Rotas:

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/search?orchestraId=&q=&category=&source=&instrument=&limit=&offset=` | `{ total, works, facets, fuzzy }` (ou `Score[]` com `&flat=1`) |
| GET | `/api/sources?orchestraId=` | fontes, contagem e progresso |
| POST | `/api/sources` `{ orchestraId, kind, name, location, category?, autoSyncHours?, crawlDepth? }` | cadastra e indexa (admin) |
| POST/GET | `/api/sources/:id/sync` | reindexa / progresso |
| PATCH | `/api/sources/:id` `{ name?, category?, autoSyncHours?, crawlDepth? }` | muda agenda/profundidade (admin) |
| DELETE | `/api/sources/:id` | remove a fonte e suas partituras (admin) |
| GET | `/api/cron/sync` (Bearer `CRON_SECRET`) | auto indexador para serverless |

Hook para web e Expo: `useScoreSearch(api, { orchestraId, q })` em `client.ts` (React Query + ky).

## Suposições (v1)

1. Pastas do Drive precisam ser **públicas** ("qualquer pessoa com o link"). Elas são lidas sem login pela
   visão embutida do Drive. Pastas privadas ficam para depois (exigem o consentimento do usuário no login Google, escopo `drive.readonly`).
2. Na sincronização de site/Drive, só **grade, cifra e voz** são baixados para extrair a letra.
   As demais partes são indexadas pelo nome (a fonte de exemplo tem cerca de 7.700 PDFs). Use `textMode: "all"` para baixar tudo.
3. PDFs escaneados (imagem) não têm texto. O OCR fica para depois; eles ainda são achados por título e instrumento.
4. A sincronização roda em segundo plano no próprio processo Node (`jobs.ts`). Em ambiente serverless, use `/api/cron/sync`.
   A primeira indexação de uma fonte grande pode passar do tempo limite da função. Nesse caso, faça a primeira pelo servidor local.
5. A reindexação adiciona arquivos novos e remove os que sumiram. Um arquivo trocado com o mesmo id no Drive não é reprocessado.
6. A lista de instrumentos (`instruments.ts`) foi montada a partir das pastas dos Hinos da Harpa e pode ser ampliada.

## Testes

```bash
TEST_DATABASE_URL=postgres://... npx vitest run src/lib/search
```
São 32 testes: instrumentos, site → pastas do Drive, subpáginas, agenda e trava do auto indexador, busca, recomendação e upload.
Os testes usam um Postgres real, porque `DROP`/`CREATE` recriam as tabelas `scores` e `sources`.
Use um banco **de teste** (um branch do Neon ou um Postgres local), nunca o de produção.
