// 从 apps/web/src 下的组件里抽取 w('中文', 'English') 静态文案，
// 生成 src/locales/zh-CN.json 与 en.json（中文原文作为 i18next 的 key）。
// 用法：node scripts/i18n-extract.mjs
// 也可以被测试 import：collectPairs() 返回源码里所有静态文案对，用于校验资源文件是否齐全。
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');
const outDir = join(srcDir, 'locales');

const skipSpace = (text, index) => {
  while (index < text.length && /\s/.test(text[index])) index += 1;
  return index;
};

// 从 text[index] 处的引号开始解析一个字符串字面量，返回 { value, end }
function readLiteral(text, index) {
  const quote = text[index];
  if (quote !== "'" && quote !== '"') return null;
  let value = '';
  index += 1;
  while (index < text.length) {
    const char = text[index];
    if (char === '\\') {
      value += text[index + 1];
      index += 2;
      continue;
    }
    if (char === quote) return { value, end: index + 1 };
    value += char;
    index += 1;
  }
  return null;
}

export function collectPairs() {
  const files = readdirSync(srcDir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.tsx') && !d.name.endsWith('.test.tsx'))
    .map((d) => join(srcDir, d.name));

  const pairs = [];
  const manual = [];

  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const call = /\bw\(/g;
    let match;
    while ((match = call.exec(text)) !== null) {
      const line = text.slice(0, match.index).split('\n').length;
      const where = `${relative(root, file)}:${line}`;
      let index = skipSpace(text, match.index + match[0].length);
      const first = readLiteral(text, index);
      if (!first) {
        manual.push({ where, reason: '第一个参数不是字符串字面量' });
        continue;
      }
      index = skipSpace(text, first.end);
      if (text[index] !== ',') {
        manual.push({ where, reason: '只有一个参数' });
        continue;
      }
      index = skipSpace(text, index + 1);
      const second = readLiteral(text, index);
      if (!second) {
        manual.push({ where, reason: '第二个参数不是字符串字面量' });
        continue;
      }
      index = skipSpace(text, second.end);
      // 第三个参数可选：显式 key，用于同一中文在不同语境需要不同英文的情况
      let id = first.value;
      if (text[index] === ',') {
        const next = skipSpace(text, index + 1);
        const third = readLiteral(text, next);
        if (third) {
          id = third.value;
          index = skipSpace(text, third.end);
        } else {
          index = skipSpace(text, index + 1);
        }
      }
      // 允许尾随逗号：w('中文', 'English', 'key',)
      if (text[index] === ',') index = skipSpace(text, index + 1);
      if (text[index] !== ')') {
        manual.push({ where, reason: '参数超过三个' });
        continue;
      }
      pairs.push({ where, id, zh: first.value, en: second.value });
    }
  }
  return { pairs, manual, files: files.length };
}

export function main() {
  const { pairs, manual, files } = collectPairs();
  const zh = {};
  const en = {};
  const conflicts = [];
  for (const { where, id, zh: source, en: target } of pairs) {
    if (en[id] !== undefined && en[id] !== target) {
      conflicts.push({ where, id, kept: en[id], ignored: target });
      continue;
    }
    zh[id] = source;
    en[id] = target;
  }

  const sortKeys = (object) =>
    Object.fromEntries(
      Object.keys(object)
        .sort((a, b) => a.localeCompare(b, 'zh-CN'))
        .map((key) => [key, object[key]]),
    );

  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'zh-CN.json'), `${JSON.stringify(sortKeys(zh), null, 2)}\n`, 'utf8');
  writeFileSync(join(outDir, 'en.json'), `${JSON.stringify(sortKeys(en), null, 2)}\n`, 'utf8');

  const byFile = pairs.reduce((acc, item) => {
    const name = item.where.split(':')[0];
    acc[name] = (acc[name] ?? 0) + 1;
    return acc;
  }, {});

  console.log(
    `扫描文件：${files}  抽取文案：${pairs.length}  唯一 key：${Object.keys(zh).length}`,
  );
  for (const [name, count] of Object.entries(byFile).sort()) console.log(`  ${name}: ${count}`);
  if (conflicts.length) {
    console.log(`\n同一 key 对应了不同英文（保留第一条，其余需人工确认）：${conflicts.length}`);
    for (const item of conflicts)
      console.log(`  ${item.where}  key="${item.id}" kept="${item.kept}" ignored="${item.ignored}"`);
  }
  if (manual.length) {
    console.log(`\n需要人工处理的调用：${manual.length}`);
    for (const item of manual) console.log(`  ${item.where}  ${item.reason}`);
  }
  return { pairs, manual, conflicts };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();