// Gera src/logica/leaflet-embutido.ts com o Leaflet (mapa) dentro do app,
// para o mapa não depender de site externo. Rodar: node scripts/embutir-leaflet.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const js = readFileSync(new URL('../node_modules/leaflet/dist/leaflet.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../node_modules/leaflet/dist/leaflet.css', import.meta.url), 'utf8');
const versao = JSON.parse(readFileSync(new URL('../node_modules/leaflet/package.json', import.meta.url), 'utf8')).version;
writeFileSync(new URL('../src/logica/leaflet-embutido.ts', import.meta.url),
  `// Gerado por scripts/embutir-leaflet.mjs (Leaflet ${versao}, licença BSD-2-Clause). Não editar.\n` +
  `export const LEAFLET_JS = ${JSON.stringify(js)};\nexport const LEAFLET_CSS = ${JSON.stringify(css)};\n`);
console.log('ok', versao, js.length + css.length, 'bytes');
