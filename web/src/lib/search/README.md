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
| POST | `/api/sources` `{ orchestraId, kind, name, location, category? }` | cadastra e sincroniza (admin) |
| POST/GET | `/api/sources/:id/sync` | reindexa / progresso |
| DELETE | `/api/sources/:id` | remove a fonte e suas partituras (admin) |

Hook para web e Expo: `useScoreSearch(api, { orchestraId, q })` em `client.ts` (React Query + ky).

## Suposições (v1)

1. Pastas do Drive precisam ser **públicas** ("qualquer pessoa com o link"). Elas são lidas sem login pela
   visão embutida do Drive. Pastas privadas ficam para depois (exigem o consentimento do usuário no login Google, escopo `drive.readonly`).
2. Na sincronização de site/Drive, só **grade, cifra e voz** são baixados para extrair a letra.
   As demais partes são indexadas pelo nome (a fonte de exemplo tem cerca de 7.700 PDFs). Use `textMode: "all"` para baixar tudo.
3. PDFs escaneados (imagem) não têm texto. O OCR fica para depois; eles ainda são achados por título e instrumento.
4. A sincronização roda em segundo plano no próprio processo Node (`jobs.ts`). Em ambiente serverless (ex.: Vercel),
   trocar por uma fila ou cron.
5. A reindexação adiciona arquivos novos e remove os que sumiram. Um arquivo trocado com o mesmo id no Drive não é reprocessado.
6. A lista de instrumentos (`instruments.ts`) foi montada a partir das pastas dos Hinos da Harpa e pode ser ampliada.

## Testes

```bash
TEST_DATABASE_URL=postgres://... npx vitest run src/lib/search
```
São 23 testes (instrumentos, site → pastas do Drive, sincronização incremental, busca, recomendação, upload).
Os testes usam um Postgres real, porque `DROP`/`CREATE` recriam as tabelas `scores` e `sources`.
Use um banco **de teste** (um branch do Neon ou um Postgres local), nunca o de produção.
