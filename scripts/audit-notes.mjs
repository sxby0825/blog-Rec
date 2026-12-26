// Compare private source files with the actual articles. The importer skips even
// empty directories to avoid overwriting local work, so "skipped" is not proof.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { parse } from 'yaml';
import { importNotes } from './notes.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const isFile = path => statSync(path, { throwIfNoEntry: false })?.isFile();
const baselinePath = '.tools/notes-baseline.json';
const output = '.tools/notes-audit.json';

function check() {
  if (!existsSync('blogmd')) throw new Error('找不到本地原稿目录 blogmd。');
  const mapped = importNotes({ notesDir: 'blogmd', postsDir: 'content/posts' });
  const notes = new Map(mapped.map(({ file, target }) => [file, target]));
  // Nested originals and removed files should be visible, even if the importer
  // does not currently produce a slug for them.
  for (const entry of readdirSync('blogmd', { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !/\.md$/i.test(entry.name)) continue;
    const key = relative('blogmd', join(entry.parentPath, entry.name)).split(sep).join('/');
    if (!notes.has(key)) notes.set(key, null);
  }
  const before = new Map(existsSync(baselinePath)
    ? JSON.parse(readFileSync(baselinePath, 'utf8')).map(record => [record.file, record]) : []);
  const rows = [];
  for (const [file, path] of notes) {
    const row = { file, source: sha(readFileSync(join('blogmd', file))), issues: [], changes: [] };
    rows.push(row);
    if (!path) {
      row.issues.push('原稿位于子目录，尚未建立导入映射');
      continue;
    }
    const single = dirname(path) + '.md';
    const paths = [path, single].filter(isFile);
    if (paths.length !== 1) {
      row.issues.push(paths.length ? '存在两份同路径文章' : '缺少文章文件');
      continue;
    }
    row.target = paths[0];
    const data = readFileSync(row.target);
    row.article = sha(data);
    const text = new TextDecoder('utf-8', { fatal: true }).decode(data).replaceAll('\r\n', '\n');
    const [, header, body] = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/.exec(text) ?? [];
    if (!header || !body?.replace(/<!--[\s\S]*?-->/g, '').trim()) row.issues.push('缺少头部或正文');
    if (header) {
      try {
        const meta = parse(header);
        if (!meta?.title?.trim()) row.issues.push('缺少标题');
        else if (/[（(][^（）()]*节选[）)]\s*$/.test(meta.title)) row.issues.push('标题仍标记为节选');
      } catch {
        row.issues.push('头部格式异常');
      }
    }
    const original = before.get(file);
    if (original?.source && original.source !== row.source) row.changes.push('原稿有改动');
    if (original?.article && original.article !== row.article) row.changes.push('站内稿有改动');
  }
  for (const file of before.keys()) {
    if (!notes.has(file)) rows.push({ file, issues: ['基线中的原稿已缺失或改名'], changes: [] });
  }
  const issues = rows.filter(r => r.issues.length);
  const changes = rows.filter(r => r.changes.length);
  mkdirSync('.tools', { recursive: true });
  writeFileSync(output, JSON.stringify(rows, null, 2) + '\n');
  console.log('原稿 %d 篇，已匹配 %d 篇，需核对 %d 篇。', notes.size, rows.length - issues.length, issues.length);
  if (before.size) console.log('与本地基线相比，%d 组内容有改动。', changes.length);
  for (const row of issues) console.error('%s — %s', row.file, row.issues.join('，'));
  console.log('逐篇路径和文件摘要保存在 %s。', output);
  if (!rows.length) throw new Error('原稿目录中没有 Markdown 文件。');
  if (issues.length) process.exitCode = 1;
}

try {
  check();
} catch (error) {
  console.error('迁移核对失败：' + error.message);
  process.exitCode = 1;
}
