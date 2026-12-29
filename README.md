# bazar.AZ

Azərbaycanın rəqəmsal bazarı — AI ilə hazırlanmış oyunlar, tətbiqlər, AI alətləri və digər virtual məhsulların təqdimatı üçün interaktiv frontend prototipi.

## Development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## GitHub Pages

The Vite build is configured for the repository path `/Kuce/`. Every push to `main` runs the GitHub Actions workflow in `.github/workflows/pages.yml` and deploys the generated `dist/` directory.

## Current scope

This repository contains the actual React page and CSS source retrieved from the Floot project, plus the Vite entry point and GitHub Pages build configuration. The current product is a frontend prototype: sample listings, search, category filters, favorites, detail dialogs and a demo submission form run in the browser. User accounts, persistent submissions, a database, real product destinations and payments are not connected yet.
