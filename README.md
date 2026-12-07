# Arbor — AI Governance Tower

Arbor is an interactive demonstration of an AI Governance Tower. It models a
portfolio of agents, airworthiness controls, clearance decisions, ground stops,
and a tower tape through a persona-based dashboard.

> **Demonstration only:** the included organization and records are sample data.
> In its default configuration, Arbor runs in the browser, saves changes to that
> browser's `localStorage`, and does not connect to real agents, business
> systems, or a shared database. Its controls and tower tape are not production
> safeguards or evidence of real approvals.

## What you can explore

- Field status, agent passports, and the aerodrome manual
- Decision review with approval, condition, and denial flows
- Airworthiness checks, ground stops, and tower-tape evidence
- Demo persona switching to explore different governance permissions
- Persistent browser-local changes, with an option to restore the opening data

## Run locally

Requirements: Git, Node.js 22.12 or newer, and npm.

```sh
git clone https://github.com/sarahnanci578-byte/arbor-ai-governance-tower.git
cd arbor-ai-governance-tower
npm ci
npm run dev
```

Open the address printed by Vite. The default local configuration keeps
the app browser-only; no database or API credentials are required.

## Quality checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## Deployment

The project includes Vercel configuration. The app has no authentication or
shared persistence; deployments remain demonstrations. Do not use the sample
records as real governance or compliance evidence.

The npm package is intentionally marked private to prevent accidental npm
publication. This does not prevent making the GitHub repository public.

## Data and privacy

The default UI state is stored in the browser's `localStorage` under
`arbor-governance-v1`. Existing `aegis-alder-v1` data is migrated automatically
the first time the Arbor version opens. Data remains local to that browser
profile and is not synchronized between users or devices. Clear that browser
storage or use **Restore opening estate** to remove local edits.

## Security

Do not commit credentials or production data. See [SECURITY.md](SECURITY.md) for
responsible vulnerability reporting.

## License

Licensed under the MIT License. See [LICENSE](LICENSE).
