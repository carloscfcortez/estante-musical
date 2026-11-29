# Translations (pt-BR, en)

One JSON file per language, shared by the web app (`web/`), the API error messages and the mobile app (`mobile/`):

- `pt-BR.json`: source language (default and fallback).
- `en.json`: English.

Keys are stable English paths (`dashboard.myOrchestras`, `errors.orchestraNotFound`...). Values use ICU message format
(`{count, plural, one {# score} other {# scores}}`). Values stored in the database stay in English (roles, categories,
instrument keys) and are translated in the UI through `role.*`, `category.*` and `instrument.*`.

## Tolgee

**First import**: in your Tolgee project, add the languages `pt-BR` (base) and `en`, then go to *Import* and upload
`pt-BR.json` and `en.json` (format: JSON, ICU; nested keys use the `.` delimiter).

**Tolgee CLI** (optional, uses `.tolgeerc.json` at the repo root):

```bash
export TOLGEE_API_URL=...   # same values as NEXT_PUBLIC_TOLGEE_API_URL / KEY
export TOLGEE_API_KEY=...
npx @tolgee/cli push        # upload these files to Tolgee
npx @tolgee/cli pull        # download the translations back into i18n/
```

**In-context editing (web, development only)**: with `NEXT_PUBLIC_TOLGEE_API_URL` and `NEXT_PUBLIC_TOLGEE_API_KEY`
in `web/.env.local`, `npm run dev` loads translations from Tolgee and lets you edit them with Alt + click. Import the
files first, otherwise missing keys show up as their key names. The key is only read when `NODE_ENV=development`;
production always uses the static JSON files in this folder.

## Adding a text

1. Add the key to both files (same path).
2. Web: `const { t } = useTranslate()` from `@tolgee/react`, then `t("section.key", { param })`.
   Server components and metadata: `getServerT()` from `web/src/i18n/server.ts`.
3. Mobile: same `useTranslate()` (provider in `mobile/src/i18n`).
4. API errors: `throw new HttpError(400, "someCode")` with `errors.someCode` in the JSON; clients translate the `code`.

## Language choice

- Web: picker in the header, profile and sign-in pages; saved in the `NEXT_LOCALE` cookie (server renders in that
  language; without the cookie, the browser's Accept-Language is used).
- Mobile: picker on the sign-in and profile screens; saved on the device (default: device language). The app sends
  `Accept-Language` to the API and `?lang=` to the score viewer.
