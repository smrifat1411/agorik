# Agorik

Agorik helps people in Bangladesh find a service, get it on time, and follow up when they do not: government offices, banks, hospitals, utilities and emergency hotlines in one place.

Built for Aethermind 2026 (BRAC University Computer Club).

## Status

Round 1. This repository holds only the static frontend mockup. Under the Aethermind 2026 rules, backend, database, API and AI code starts on 11 December 2026 at 12:00 PM.

## AI and outside tools used

Listed as the Aethermind 2026 rules (section 7.2) require. Each tool, outside API and open-source library is added here when it is first used.

| Tool | Used for |
|---|---|
| Claude (Anthropic) | Research, documentation, design and code |
| Gemini (Google) | Idea discussion |

### Open-source libraries

| Library | License |
|---|---|
| React | MIT |
| Vite, @vitejs/plugin-react | MIT |
| Tailwind CSS | MIT |
| TypeScript | Apache-2.0 |
| Anek Bangla and Noto Sans Bengali, packaged by Fontsource | OFL-1.1 |
| Material Symbols (icons) | Apache-2.0 |
| Bangladesh GeoCode by Nuhil Mehdy (Bangla names of districts and upazilas in the place list) | MIT |
| Open Peeps by Pablo Stanley (figures in the pitch deck, not in this repository) | CC0 |

## Run it

```
npm install
npm run dev      # local server
npm run build    # static files in dist/
npm test         # checks the search list, the place list, the waiting line, the case, the ambulance case, the passport case, the board, the answers, the services and the working days
```

## License

MIT. See [LICENSE](LICENSE).
