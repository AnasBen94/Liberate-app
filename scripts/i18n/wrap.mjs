// Entoure les textes français de l'appli avec tr(), et liste les textes à traduire.
// Usage : node scripts/i18n/wrap.mjs [--write] [fichiers…]   (sans fichier : tout src/)
// Sortie : scripts/i18n/strings.json (textes uniques, triés).
import { parse } from '@babel/parser';
import traverseMod from '@babel/traverse';
import fs from 'node:fs';
import path from 'node:path';

const traverse = traverseMod.default ?? traverseMod;
const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const WRITE = process.argv.includes('--write');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));

const SKIP_FILES = [/__tests__/, /src\/theme\//, /supabase\.ts$/, /src\/i18n\//, /src\/lib\/osm\.ts$/, /src\/lib\/memoji\.ts$/, /\.web\.tsx?$/, /\.d\.ts$/];
function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return listFiles(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}
const files = (args.length ? args.map((a) => path.resolve(a)) : listFiles(path.join(ROOT, 'src'))).filter((f) => !SKIP_FILES.some((r) => r.test(f)));

/** Un texte à montrer à quelqu'un (pas un identifiant, une clé, une couleur…). */
export function isHuman(s) {
  const t = s.trim();
  if (!t || !/[A-Za-zÀ-ÿ]/.test(t)) return false;
  if (/^(https?:|mailto:|tel:|data:|#|\.|\/|@\/)/.test(t)) return false;
  if (/^[a-z0-9_.\-:/[\]#@*]+$/.test(t)) return false; // id, clé, chemin
  if (/^[A-Z0-9_]+$/.test(t) && t.length > 1) return false; // CONSTANTE
  if (/^[a-z]+[A-Z][A-Za-z0-9]*$/.test(t)) return false; // camelCase
  if (/^[A-Z][a-z0-9]+[A-Z_][A-Za-z0-9_]*$/.test(t)) return false; // PascalCase, Nom_De_Police
  if (/_/.test(t) && !/\s/.test(t)) return false;
  if (/sans-serif|system-ui|xMidYMid/.test(t)) return false;
  if (/^\$?\{.*\}$/.test(t)) return false;
  if (/[{}<>=;]|=>|\|\||&&/.test(t.replace(/\{\d+\}/g, ''))) return false; // code
  // une phrase, un mot accentué ou un mot qui commence par une majuscule
  return /\s/.test(t) || /[À-ÿ’]/.test(t) || /^[A-ZÀ-Ü][a-zà-ÿ]+/.test(t);
}

// Appels dont les arguments ne sont jamais des textes à l'écran.
const SKIP_CALLEE = /^(require|track|console\.\w+|router\.\w+|\w+\.navigate|\w+\.push|\w+\.replace|StyleSheet\.create|AsyncStorage\.\w+|\w+\.from|\w+\.select|\w+\.eq|\w+\.neq|\w+\.in|\w+\.order|\w+\.invoke|\w+\.channel|\w+\.on|\w+\.rpc|\w+\.storage|fetch|new RegExp|RegExp|t|translate|tr|\w+\.getItem|\w+\.setItem|\w+\.removeItem|\w+\.includes|\w+\.startsWith|\w+\.endsWith|\w+\.indexOf|\w+\.split|\w+\.join|\w+\.match|\w+\.test|\w+\.has|\w+\.get|\w+\.set|\w+\.delete|Symbol|Linking\.\w+|\w+\.addEventListener|\w+\.localeCompare|Intl\.\w+|\w+\.toLocale\w+|useLocalSearchParams|Notifications\.\w+|\w+\.setNotificationChannelAsync|Haptics\.\w+|\w+\.emit|\w+\.encode|encodeURIComponent|decodeURIComponent|JSON\.\w+|Object\.\w+|\w+\.getPermissionsAsync|log|warn)$/;
// Attributs JSX qui ne sont jamais du texte affiché.
const SKIP_ATTR = new Set(['style', 'testID', 'nativeID', 'accessibilityRole', 'role', 'name', 'icon', 'glyph', 'color', 'iconColor', 'v', 'variant', 'mode', 'type', 'keyboardType', 'autoComplete', 'textContentType', 'returnKeyType', 'autoCapitalize', 'pointerEvents', 'source', 'id', 'key', 'kind', 'href', 'pathname', 'tone', 'size', 'weight', 'align', 'edges', 'presentation', 'animation', 'resizeMode', 'contentFit', 'importantForAccessibility', 'inputMode', 'enterKeyHint', 'scene', 'mood', 'accessibilityLiveRegion', 'preserveAspectRatio', 'fontSize', 'strokeLinecap', 'strokeLinejoin', 'mapStyle', 'placement', 'dataDetectorType', 'ellipsizeMode', 'textBreakStrategy', 'lineBreakStrategyIOS', 'blurType', 'tint', 'barStyle', 'gestureDirection', 'anchor', 'fill', 'stroke', 'd', 'transform', 'viewBox', 'xmlns', 'fontFamily', 'fontWeight', 'textAnchor', 'clipPath', 'mask', 'gradient', 'hitSlop', 'feature', 'screen', 'place', 'domain', 'tab', 'sheet', 'route', 'event']);
// Clés d'objet dont la valeur n'est jamais du texte affiché.
const SKIP_KEY = new Set(['id', 'key', 'kind', 'type', 'icon', 'glyph', 'color', 'route', 'href', 'pathname', 'slug', 'template', 'event', 'tone', 'scene', 'mood', 'domain', 'variant', 'v', 'mode', 'status', 'unit', 'tag', 'tags', 'category', 'cat', 'fontFamily', 'fontWeight', 'textAlign', 'name_en', 'code', 'lang', 'locale', 'url', 'website', 'uri', 'image', 'avatar', 'ref', 'from', 'to', 'role', 'channelId', 'sound', 'screen', 'feature', 'source', 'provider', 'table', 'column', 'field', 'action', 'svg', 'emoji']);

function quote(s) {
  return `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
}

/** JSX : les retours à la ligne et l'indentation autour d'un texte disparaissent à l'affichage. */
function jsxClean(raw) {
  const lines = raw.split(/\r?\n/);
  let out = '';
  lines.forEach((line, i) => {
    let l = line.replace(/\t/g, ' ');
    if (i > 0) l = l.replace(/^\s+/, '');
    if (i < lines.length - 1) l = l.replace(/\s+$/, '');
    if (!l) return;
    out += (out && i > 0 ? ' ' : '') + l;
  });
  return out;
}

const all = new Map(); // texte -> fichiers
const report = [];

// Textes comparés, testés ou typés (dans tout le code) : ce sont des valeurs, pas de l'affichage.
const values = new Set();
for (const file of listFiles(path.join(ROOT, 'src'))) {
  let ast;
  try {
    ast = parse(fs.readFileSync(file, 'utf8'), { sourceType: 'module', plugins: ['typescript', 'jsx'] });
  } catch {
    continue;
  }
  traverse(ast, {
    TSLiteralType(p) {
      if (p.node.literal.type === 'StringLiteral') values.add(p.node.literal.value);
    },
    BinaryExpression(p) {
      for (const side of [p.node.left, p.node.right]) if (side.type === 'StringLiteral') values.add(side.value);
    },
    SwitchCase(p) {
      if (p.node.test?.type === 'StringLiteral') values.add(p.node.test.value);
    },
    ObjectProperty(p) {
      if (p.node.key.type === 'StringLiteral') values.add(p.node.key.value);
    },
    CallExpression(p) {
      const c = p.node.callee;
      if (c.type === 'MemberExpression' && !c.computed && /^(includes|indexOf|startsWith|endsWith|has)$/.test(c.property.name)) {
        for (const a of p.node.arguments) if (a.type === 'StringLiteral') values.add(a.value);
        // ['a', 'b'].includes(x) : les textes du tableau sont des valeurs
        if (c.object.type === 'ArrayExpression') for (const el of c.object.elements) if (el?.type === 'StringLiteral') values.add(el.value);
      }
    },
  });
}

for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  let ast;
  try {
    ast = parse(src, { sourceType: 'module', plugins: ['typescript', 'jsx'] });
  } catch (e) {
    console.error('parse', file, e.message);
    continue;
  }

  const edits = []; // { start, end, render(sub) }
  const add = (e) => {
    edits.push(e);
  };
  const note = (s) => {
    if (!all.has(s)) all.set(s, new Set());
    all.get(s).add(path.relative(ROOT, file));
  };

  const calleeName = (c) => {
    if (!c) return '';
    if (c.type === 'Identifier') return c.name;
    if (c.type === 'MemberExpression' && !c.computed) {
      const obj = c.object.type === 'Identifier' ? c.object.name : c.object.type === 'ThisExpression' ? 'this' : 'x';
      return `${obj}.${c.property.name}`;
    }
    return '';
  };

  function skipContext(p) {
    let child = p;
    let parent = p.parentPath;
    while (parent) {
      const n = parent.node;
      if (n.type === 'ImportDeclaration' || n.type === 'ExportNamedDeclaration' && child.key === 'source' || n.type === 'ExportAllDeclaration') return true;
      if (n.type === 'TSLiteralType' || n.type.startsWith('TS') && n.type !== 'TSAsExpression' && n.type !== 'TSSatisfiesExpression' && n.type !== 'TSNonNullExpression') return true;
      if (n.type === 'ObjectProperty' && child.key === 'key') return true;
      if (n.type === 'ObjectProperty' && child.key === 'value') {
        const k = n.key.type === 'Identifier' ? n.key.name : n.key.type === 'StringLiteral' ? n.key.value : '';
        if (SKIP_KEY.has(k) || /(Id|Key|Url|Path|Color|Icon|Route|Type|Kind)$/.test(k)) return true;
      }
      if (n.type === 'MemberExpression' && child.key === 'property') return true;
      if (n.type === 'BinaryExpression' || (n.type === 'SwitchCase' && child.key === 'test')) return true;
      if (n.type === 'CallExpression' || n.type === 'NewExpression') {
        const name = (n.type === 'NewExpression' ? 'new ' : '') + calleeName(n.callee);
        if (SKIP_CALLEE.test(name) || SKIP_CALLEE.test(calleeName(n.callee))) return true;
        if (n.type === 'NewExpression' && /Error$/.test(calleeName(n.callee))) return true;
        if (child.key === 'callee') return true;
      }
      if (n.type === 'JSXAttribute') {
        const k = n.name.type === 'JSXIdentifier' ? n.name.name : '';
        if (SKIP_ATTR.has(k) || /^(on[A-Z]|accessibilityState|contentContainer|.*Style$|.*Color$|.*Icon$|.*Id$)/.test(k)) return true;
        return false;
      }
      if (n.type === 'TaggedTemplateExpression') return true;
      if (n.type === 'AssignmentExpression' && child.key === 'right' && n.left.type === 'MemberExpression') {
        const k = n.left.property?.name ?? '';
        if (/^(href|src|style)$/.test(k)) return true;
      }
      if (n.type === 'VariableDeclarator' && child.key === 'init') {
        const k = n.id.type === 'Identifier' ? n.id.name : '';
        if (/^(KEY|STORAGE|TABLE|BUCKET|CHANNEL|URL|ENDPOINT|PREFIX|API)/i.test(k) || /(_KEY|Key|Url|URL|Path|Table|Bucket|Channel|Prefix|Id|ID|Regex|RE)$/.test(k)) return true;
      }
      if (n.type === 'Program' || n.type.endsWith('Function') || n.type === 'FunctionDeclaration' || n.type === 'ArrowFunctionExpression' || n.type === 'ClassMethod' || n.type === 'ObjectMethod') return false;
      child = parent;
      parent = parent.parentPath;
    }
    return false;
  }

  const handled = new WeakSet();

  // 1. Enfants JSX : texte + {valeurs} fusionnés en une seule phrase quand c'est possible.
  traverse(ast, {
    JSXElement(p) {
      const kids = p.node.children;
      if (!kids.some((k) => k.type === 'JSXText' && isHuman(jsxClean(k.value)))) return;
      const hasJsx = (n) => {
        let found = false;
        traverse(n, { enter(q) { if (q.node.type === 'JSXElement' || q.node.type === 'JSXFragment') { found = true; q.stop(); } } }, p.scope, null, p);
        return found;
      };
      const mergeable = kids.every((k) => k.type === 'JSXText' || (k.type === 'JSXExpressionContainer' && k.expression.type !== 'JSXEmptyExpression' && !['JSXElement', 'JSXFragment'].includes(k.expression.type) && !hasJsx(k.expression)));
      const tagName = p.node.openingElement.name;
      const tn = tagName.type === 'JSXIdentifier' ? tagName.name : tagName.type === 'JSXMemberExpression' ? tagName.property.name : '';
      if (/^(Svg|G|Path|TSpan|SvgText)$/.test(tn)) return;
      if (mergeable) {
        // phrase : texte et valeurs dans l'ordre
        let text = '';
        const exprs = [];
        kids.forEach((k, i) => {
          if (k.type === 'JSXText') {
            let v = k.value;
            if (/\n/.test(v)) {
              const lead = i > 0 && !/^\s*\n/.test(v) ? '' : '';
              v = jsxClean(v);
              // un espace subsiste entre deux morceaux sur la même ligne
              if (i > 0 && /^[ \t]+\S/.test(k.value)) v = ' ' + v;
              if (i < kids.length - 1 && /\S[ \t]+$/.test(k.value)) v = v + ' ';
              v = lead + v;
            }
            text += v;
          } else if (k.expression.type === 'StringLiteral') {
            text += k.expression.value;
            handled.add(k.expression);
          } else {
            text += `{${exprs.length}}`;
            exprs.push(k.expression);
          }
        });
        const t = text.trim();
        if (!isHuman(t.replace(/\{\d+\}/g, ''))) return;
        note(t);
        const first = kids[0];
        const last = kids[kids.length - 1];
        add({
          start: first.start,
          end: last.end,
          render: (sub) => `{tr(${quote(t)}${exprs.map((e) => `, ${sub(e.start, e.end)}`).join('')})}`,
        });
      } else {
        for (const k of kids) {
          if (k.type !== 'JSXText') continue;
          const t = jsxClean(k.value).trim();
          if (!isHuman(t)) continue;
          note(t);
          const m = k.value.match(/^(\s*)([\s\S]*?)(\s*)$/);
          // garde un espace visible avant/après si le texte en avait un sur la même ligne
          const before = /^[ \t]+\S/.test(k.value) ? "{' '}" : '';
          const after = /\S[ \t]+$/.test(k.value) ? "{' '}" : '';
          add({ start: k.start + m[1].length, end: k.end - m[3].length, render: () => `${before}{tr(${quote(t)})}${after}` });
        }
      }
    },
  });

  // 2. Chaînes et gabarits ailleurs.
  traverse(ast, {
    StringLiteral(p) {
      if (handled.has(p.node)) return;
      const s = p.node.value;
      if (!isHuman(s) || values.has(s)) return;
      if (p.parent.type === 'JSXAttribute') {
        const k = p.parent.name.name;
        if (SKIP_ATTR.has(k) || /^(on[A-Z]|.*Style$|.*Color$|.*Icon$|.*Id$)/.test(k)) return;
        note(s);
        add({ start: p.node.start, end: p.node.end, render: () => `{tr(${quote(s)})}` });
        return;
      }
      if (p.parent.type === 'Directive' || p.parent.type === 'DirectiveLiteral') return;
      if (skipContext(p)) return;
      note(s);
      add({ start: p.node.start, end: p.node.end, render: () => `tr(${quote(s)})` });
    },
    TemplateLiteral(p) {
      if (p.parent.type === 'TaggedTemplateExpression') return;
      const quasis = p.node.quasis.map((q) => q.value.cooked ?? q.value.raw);
      const joined = quasis.join(' ');
      if (!isHuman(joined.replace(/\s+/g, ' ')) || !/[A-Za-zÀ-ÿ]{2,}/.test(joined)) return;
      if (skipContext(p)) return;
      let text = '';
      p.node.quasis.forEach((q, i) => {
        text += q.value.cooked ?? q.value.raw;
        if (i < p.node.expressions.length) text += `{${i}}`;
      });
      if (!isHuman(text.replace(/\{\d+\}/g, ' ').trim())) return;
      // seulement des mots entre les valeurs : pas de « ${a} · ${b} »
      if (!/[A-Za-zÀ-ÿ]{2,}/.test(text.replace(/\{\d+\}/g, ''))) return;
      note(text);
      const exprs = p.node.expressions;
      const inAttr = p.parent.type === 'JSXExpressionContainer';
      add({
        start: p.node.start,
        end: p.node.end,
        render: (sub) => `tr(${quote(text)}${exprs.map((e) => `, ${sub(e.start, e.end)}`).join('')})`,
        inAttr,
      });
    },
  });

  if (!edits.length) continue;

  // Les modifications s'emboîtent (une valeur dans une phrase peut elle-même contenir du texte).
  edits.sort((a, b) => a.start - b.start || b.end - a.end);
  const tree = [];
  const stack = [];
  for (const e of edits) {
    e.children = [];
    while (stack.length && stack[stack.length - 1].end <= e.start) stack.pop();
    const parent = stack[stack.length - 1];
    if (parent && e.end > parent.end) continue; // chevauchement : ignoré
    if (parent && e.start === parent.start && e.end === parent.end) continue; // doublon
    (parent ? parent.children : tree).push(e);
    stack.push(e);
  }
  const render = (start, end, list) => {
    let out = '';
    let pos = start;
    for (const e of list) {
      if (e.start < start || e.end > end) continue;
      out += src.slice(pos, e.start);
      out += e.render((s, en) => render(s, en, e.children));
      pos = e.end;
    }
    return out + src.slice(pos, end);
  };
  let next = render(0, src.length, tree);
  if (!/from '@\/i18n\/tr'/.test(next)) {
    // import après les autres imports
    const imports = [...next.matchAll(/^import [\s\S]*?from '[^']+';\n/gm)];
    const at = imports.length ? imports[imports.length - 1].index + imports[imports.length - 1][0].length : 0;
    next = next.slice(0, at) + "import { tr } from '@/i18n/tr';\n" + next.slice(at);
  }
  report.push(`${edits.length}\t${path.relative(ROOT, file)}`);
  if (WRITE) fs.writeFileSync(file, next);
}

const out = [...all.keys()].sort((a, b) => a.localeCompare(b, 'fr'));
fs.writeFileSync(path.join(ROOT, 'scripts/i18n/strings.json'), JSON.stringify(out, null, 1));
console.log(report.sort((a, b) => parseInt(b) - parseInt(a)).join('\n'));
console.log('textes uniques :', out.length, '· caractères :', out.join('').length);
