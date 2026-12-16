[Demo spielen](https://codesoul.onrender.com/) · [Repository](https://github.com/jsnuwu/codesoul)

## Lokal starten

```sh
npm ci
npm run dev
```

Der Produktionsbuild liegt nach `npm run build` in `dist/`. Render verwendet `npm ci && npm run build` und veröffentlicht `dist/`. Die Einstellungen stehen auch in `render.yaml`.

```sh
npm test
npm run build
npm run smoke -- --no-sandbox
node scripts/playtest/run.mjs --no-sandbox --require-completion --fail-on-bug
```

Das [Balancing](BALANCING.md) enthält die Zielzeiten und die geplante Waffenstärke je Gebiet. Der Spieltest legt Messwerte und Screenshots unter `playtest-results/` ab.
