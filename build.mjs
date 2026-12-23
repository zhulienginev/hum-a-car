import { build } from 'esbuild'; import { rmSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
rmSync('assets', { recursive: true, force: true }); mkdirSync('assets/fonts', { recursive: true });
await build({ entryPoints: { main: 'src/main.js' }, bundle: true, splitting: true, format: 'esm', minify: true, outdir: 'assets', chunkNames: '[name]-[hash]', target: 'es2021', legalComments: 'none', logLevel: 'info' });
for (const w of [400, 600, 800]) copyFileSync(`node_modules/@fontsource/overpass/files/overpass-latin-${w}-normal.woff2`, `assets/fonts/overpass-${w}.woff2`);
for (const w of [600, 800]) copyFileSync(`node_modules/@fontsource/overpass/files/overpass-latin-ext-${w}-normal.woff2`, `assets/fonts/overpass-ext-${w}.woff2`);
for (const w of [400, 600]) copyFileSync(`node_modules/@fontsource/overpass-mono/files/overpass-mono-latin-${w}-normal.woff2`, `assets/fonts/overpass-mono-${w}.woff2`);
writeFileSync('.nojekyll', '');
