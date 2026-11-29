# Midnight Persona · Ops Notes

- **Slug**: `midnight-persona`
- **Type**: Static Web App / H5 (Vite + React 19 + TypeScript)
- **Live Hosting**: GitHub Pages (`https://zjc-owo.github.io/midnight-persona/`) via `.github/workflows/deploy-pages.yml`
- **Runtime / State**: Pure client-side SPA. Persists last report and unlocked Easter-egg IDs in browser `localStorage`; optional user-entered AI endpoint credentials stay strictly in `sessionStorage`.
- **Local Dev**: `npm run dev` (`http://127.0.0.1:4173/`)
- **Verification**:
  - `npm test` (Vitest psychometric invariants, adaptive probes, share-code roundtrip, compatibility engine)
  - `npm run build` (`tsc --noEmit && vite build` -> static `dist/`)
