// Planche d'aperçu des avatars : node scripts/memoji/preview.mjs [sortie.html]
// Node 22.18 ou plus récent (il lit directement le fichier .ts).
// Puis ouvrir le fichier dans un navigateur (ou le capturer avec Playwright).
import { writeFileSync } from 'node:fs';

import { BEARDS, DEFAULT_MEMOJI, EYES, GLASSES, HAIRS, HEADWEAR, MOUTHS, BROWS, memojiSvg, randomMemoji } from '../../src/lib/memoji.ts';

const BG = ['#C9C2F2', '#BFE3D0', '#FFD3B6', '#BFD7F5'];
const cell = (m, label, i) =>
  `<figure><div class="c">${memojiSvg(m, 120, BG[i % BG.length])}</div><figcaption>${label}</figcaption></figure>`;
const row = (title, items) =>
  `<h2>${title}</h2><div class="r">${items.map(([p, l], i) => cell({ ...DEFAULT_MEMOJI, ...p }, l, i)).join('')}</div>`;

const html = `<!doctype html><meta charset="utf-8"><style>
body{font:13px system-ui;background:#F4F3F0;margin:16px}h2{font-size:14px;margin:14px 0 6px}
.r{display:flex;flex-wrap:wrap;gap:10px}figure{margin:0;text-align:center}.c{width:120px;height:120px;border-radius:50%;overflow:hidden}
</style>
${row('Coiffures', HAIRS.map((h, i) => [{ hair: h, hairColor: i % 6, skin: i % 6 }, h]))}
${row('Yeux', EYES.map((e) => [{ eyes: e }, e]))}
${row('Sourcils', BROWS.map((b) => [{ brows: b, hairColor: 0 }, b]))}
${row('Bouches', MOUTHS.map((m) => [{ mouth: m }, m]))}
${row('Barbes', BEARDS.map((b, i) => [{ beard: b, skin: (i + 2) % 6, hairColor: 0 }, b]))}
${row('Lunettes', GLASSES.map((g) => [{ glasses: g }, g]))}
${row('Couvre-chefs', HEADWEAR.map((h, i) => [{ headwear: h, hair: i === 2 ? 'long' : 'short', top: i + 3 }, h]))}
${row('Peaux', [0, 1, 2, 3, 4, 5].map((s) => [{ skin: s, freckles: s === 1 }, 'peau ' + s]))}
<h2>Au hasard</h2><div class="r">${Array.from({ length: 16 }, (_, i) => cell(randomMemoji(i * 7919 + 3), '#' + i, i)).join('')}</div>`;
writeFileSync(process.argv[2] ?? 'memoji-preview.html', html);
