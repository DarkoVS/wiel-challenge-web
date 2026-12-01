# Frontend

The frontend uses Next.js App Router, TypeScript, Tailwind CSS, and next-intl.

## Run locally

Run these commands from the `frontend/` directory:

```bash
npm install
npm run dev
```

The root URL redirects to the default Spanish route at `/es`; English is available at `/en`.

## Checks

```bash
npm run lint
npm run build
```

## Structure

- `app/[locale]/layout.tsx` provides the localized document shell.
- `app/[locale]/page.tsx` renders the homepage.
- `components/LanguageSwitcher.tsx` switches locale while preserving the current route.
- `i18n/` configures locale routing, navigation, and message loading.
- `messages/es.json` and `messages/en.json` contain translated UI text.

The API, database, Docker Compose stack, and CI setup are tracked as separate pending Phase 3 tasks.
