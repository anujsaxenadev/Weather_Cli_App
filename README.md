# Weather CLI

![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.18%2B-5FA04E?style=flat-square&logo=node.js&logoColor=white)
![Tests](https://img.shields.io/badge/tests-41%20passing-brightgreen?style=flat-square)

Current weather and a 5-day forecast in your terminal. No API key needed.

**Live demo:** https://anujsaxenadev.github.io/Weather_Cli_App/

![Weather CLI demo](Examples.png)

## Run

Needs Node.js 22.18+.

```bash
npm install
npm start -- london uk
npm start -- 90210
npm start -- tokyo --unit f
```

Options: `--unit c|f`, `--provider open-meteo|openweather`, `--help`, `--version`.

Open-Meteo works without a key. OpenWeatherMap is optional: set `OPENWEATHER_API_KEY` or put `{"key": "..."}` in `api.json`, then add `--provider openweather`.

## Test, typecheck and build

```bash
npm test
npm run typecheck
npm run build
node dist/main.js london uk
```
