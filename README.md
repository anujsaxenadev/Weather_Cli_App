# Weather CLI

Current weather and a 5-day forecast in your terminal. No API key needed.

![Weather CLI demo](Examples.png)

**Live demo:** https://anujsaxenadev.github.io/Weather_Cli_App/

## Run

Needs Node.js 22.18+.

```bash
npm install
npm start -- london uk
npm start -- 90210
npm start -- tokyo --unit f
```

Options: `--unit c|f`, `--provider open-meteo|openweather`, `--help`, `--version`.

Open-Meteo works without a key. OpenWeatherMap is optional: set
`OPENWEATHER_API_KEY` or put `{"key": "..."}` in `api.json`, then add
`--provider openweather`.

## Test, typecheck and build

```bash
npm test
npm run typecheck
npm run build
node dist/main.js london uk
```

## Project layout

- `src/domain` — weather models, condition codes and errors
- `src/application` — `GetWeather` use case and weather gateway port
- `src/infrastructure` — Open-Meteo and OpenWeatherMap adapters, config
- `src/presentation` — argument parser, chalk renderer and CLI
- `docs/` — static web demo (GitHub Pages)
