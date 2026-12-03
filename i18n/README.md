# Translations (pt-BR, en)

Translations are split by **namespace** (one folder each), with one JSON file per language inside:

```
i18n/
  common/   pt-BR.json  en.json   # app name, buttons, languages, meta, roles, categories, instruments, cookies
  auth/     ...                   # sign in, sign up, join an orchestra
  app/      ...                   # dashboard, orchestra, scores, collections, profile, settings, sources, plan
  errors/   ...                   # API error codes (errors.*)
  site/     ...                   # public site: landing, footer, about, contact, pricing, donate
  legal/    ...                   # terms and privacy
```

- `pt-BR.json` is the source language (default and fallback); `en.json` is English.
- Each file keeps its top-level section, so a key has the same full path it always had (`dashboard.myOrchestras`
  lives in `app/*.json` as `{ "dashboard": { "myOrchestras": ... } }`). Code calls `t("dashboard.myOrchestras")`
  without naming the namespace: Tolgee is set up with `fallbackNs` = every namespace, so it finds the key wherever
  it is.
- The web app (and the API error messages) loads every namespace. The mobile app only bundles `common`, `auth`,
  `app` and `errors`; the site pages (`site`, `legal`) stay out of the app bundle.
- Which top-level section goes to which namespace is listed in `NAMESPACES` (`web/src/i18n/config.ts` and
  `mobile/src/i18n/messages.ts`) and by the folders above. To add a namespace: create the folder with both files,
  import them in those two files (mobile only if the app uses it) and add it to `.tolgeerc.json`.

Values use ICU message format (`{count, plural, one {# score} other {# scores}}`). Values stored in the database stay
in English (roles, categories, instrument keys) and are translated in the UI through `role.*`, `category.*` and
`instrument.*`.

## Tolgee

**Enable namespaces**: in your Tolgee project, open *Project settings → Advanced* and turn on *Use namespaces*.
The languages are `pt-BR` (base) and `en`.

**Import from the Tolgee website**: go to *Import*, upload the 12 files (`i18n/<namespace>/pt-BR.json` and `en.json`,
format JSON with ICU). For each file, pick its language and type the namespace (the folder name: `common`, `auth`,
`app`, `errors`, `site`, `legal`) in the *Namespace* field before applying. Keys keep the `.` delimiter.

**Tolgee CLI** (recommended, uses `.tolgeerc.json` at the repo root, which already maps each file to its language
and namespace):

```bash
export TOLGEE_API_URL=...   # same values as NEXT_PUBLIC_TOLGEE_API_URL / KEY
export TOLGEE_API_KEY=...
npx @tolgee/cli push        # upload every namespace file to Tolgee
npx @tolgee/cli pull        # download back into i18n/<namespace>/<language>.json
```

**Moving an existing project (keys without namespace)**: before 2026-12-03 everything was one file per language
(`i18n/pt-BR.json`, `i18n/en.json`), so your Tolgee keys are in the default (empty) namespace. After turning on
namespaces and pushing the new files, the same keys exist in their namespace too. Delete the old keys that have
no namespace (filter by namespace in the *Translations* view, select all, delete), or start from a fresh project.

**In-context editing (web, development only)**: with `NEXT_PUBLIC_TOLGEE_API_URL` and `NEXT_PUBLIC_TOLGEE_API_KEY`
in `web/.env.local`, `npm run dev` loads translations from Tolgee (all namespaces) and lets you edit them with
Alt + click. Import the files first, otherwise missing keys show up as their key names. The key is only read when
`NODE_ENV=development`; production always uses the static JSON files in this folder.

## Adding a text

1. Add the key to both language files of the right namespace (same path), e.g. `app/pt-BR.json` and `app/en.json`.
   A new top-level section must go into one namespace only.
2. Web: `const { t } = useTranslate()` from `@tolgee/react`, then `t("section.key", { param })`.
   Server components and metadata: `getServerT()` from `web/src/i18n/server.ts`.
3. Mobile: same `useTranslate()` (provider in `mobile/src/i18n`).
4. API errors: `throw new HttpError(400, "someCode")` with `errors.someCode` in the JSON; clients translate the `code`.

## Language choice

- Web: picker in the header, profile and sign-in pages; saved in the `NEXT_LOCALE` cookie (server renders in that
  language; without the cookie, the browser's Accept-Language is used).
- Mobile: picker on the sign-in and profile screens; saved on the device (default: device language). The app sends
  `Accept-Language` to the API and `?lang=` to the score viewer.
