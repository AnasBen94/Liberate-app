// Construit src/i18n/catalog/<langue>.ts à partir de scripts/i18n/<langue>.json, et signale
// les textes tr('…') du code qui n'ont pas encore de traduction.
// Usage : node scripts/i18n/build.mjs
import { parse } from '@babel/parser';
import traverseMod from '@babel/traverse';
import fs from 'node:fs';
import path from 'node:path';

const traverse = traverseMod.default ?? traverseMod;
const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const HERE = path.join(ROOT, 'scripts/i18n');

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : listFiles(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

// Tous les textes passés à tr() avec un texte écrit en dur.
const used = new Map();
for (const file of listFiles(path.join(ROOT, 'src'))) {
  const src = fs.readFileSync(file, 'utf8');
  if (!src.includes('tr(')) continue;
  const ast = parse(src, { sourceType: 'module', plugins: ['typescript', 'jsx'] });
  traverse(ast, {
    CallExpression(p) {
      if (p.node.callee.type !== 'Identifier' || p.node.callee.name !== 'tr') return;
      const a = p.node.arguments[0];
      if (a?.type === 'StringLiteral') used.set(a.value, path.relative(ROOT, file));
    },
  });
}

const langs = fs.readdirSync(HERE).filter((f) => /^[a-z]{2}\.json$/.test(f)).map((f) => f.slice(0, 2));
let missingTotal = 0;
for (const lang of langs) {
  const dict = JSON.parse(fs.readFileSync(path.join(HERE, `${lang}.json`), 'utf8'));
  const missing = [...used.keys()].filter((k) => !(k in dict));
  missingTotal += missing.length;
  if (missing.length) console.log(`${lang} : ${missing.length} sans traduction`, missing.slice(0, 40));
  const keys = Object.keys(dict).sort();
  const body = keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(dict[k])},`).join('\n');
  fs.writeFileSync(
    path.join(ROOT, `src/i18n/catalog/${lang}.ts`),
    `// Généré par scripts/i18n/build.mjs à partir de scripts/i18n/${lang}.json : ne pas modifier à la main.\nexport const ${lang}: Record<string, string> = {\n${body}\n};\n`,
  );
  console.log(`${lang} : ${keys.length} textes`);
}
console.log(`${used.size} textes dans le code`);
process.exitCode = missingTotal ? 1 : 0;
