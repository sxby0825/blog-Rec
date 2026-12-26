import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, parse as parsePath } from 'node:path';
import { parse, stringify } from 'yaml';

function splitNote(text) {
  const fenced = /^---[ \t]*\r?\n/.exec(text);
  const rest = text.slice(fenced?.[0].length ?? 0);
  const end = /^---[ \t]*(?:\r?\n|$)/m.exec(rest);
  const header = rest.slice(0, end?.index);
  // The old export starts directly with title: (sometimes layout:).
  if (!fenced && (!end || !/^title:[ \t]/m.test(header))) return [{}, text];
  if (!end) throw new Error('缺少 YAML 结束分隔线');
  const fields = parse(header, { prettyErrors: false }) ?? {};
  if (typeof fields !== 'object' || Array.isArray(fields)) throw new Error('文章头部应为 YAML 对象');
  return [fields, rest.slice(end.index + end[0].length)];
}

function list(value) {
  return [value ?? []].flat().map(item => String(item).trim()).filter(Boolean);
}

function timestamp(value) {
  const date = String(value).trim().replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T');
  const local = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}(?::\d{2})?))?$/.exec(date);
  const result = local ? local[1] + 'T' + (local[2] ?? '00:00:00').padEnd(8, ':00') + '+08:00' : date;
  // Date.parse may roll invalid dates into the next month. Compare the original
  // calendar fields without applying the offset, which can change the day.
  const localTime = result.slice(0, 19);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(result) ||
      Number.isNaN(Date.parse(result)) || new Date(localTime + 'Z').toISOString().slice(0, 19) !== localTime) {
    throw new Error('日期格式有误，请使用 YYYY-MM-DD HH:mm:ss 或 RFC 3339');
  }
  return result;
}

function imagePaths(body) {
  // Collect references for review. Never fetch external URLs or read arbitrary file paths from prose.
  const links = [...body.matchAll(/!\[[^\]\n]*\]\(\s*<?([^\n)>]+)>?\)/g)].map(m => m[1].trim().replace(/\s+["'][^"']*["']$/, ''));
  return [...new Set(links.filter(path => !/^(?:[a-z]+:|\/\/|#)/i.test(path)))];
}

function prepare(file, notesDir) {
  const source = join(notesDir, file);
  const name = parsePath(file).name;
  const slug = name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  if (!slug || /^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(slug)) throw new Error('文件名无法用作文章目录，请重命名');
  const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(source));
  const [old, body] = splitNote(text);
  const fields = {
    title: String(old.title ?? '').trim() || /^#\s+(.+)$/m.exec(body)?.[1].trim() || name,
    date: timestamp(old.date || statSync(source).mtime.toISOString()),
    draft: true,
    ...(old.author && { author: String(old.author) }),
    ...(old.description && { description: String(old.description) }),
    tags: list(old.tags),
    categories: list(old.categories),
  };
  const localImages = imagePaths(body);
  return {
    file, slug, localImages, usedFileDate: !old.date,
    htmlToCheck: /<\/?[a-z][\w-]*(?:\s[^>]*?)?\/?>/i.test(body),
    markdown: '---\n' + stringify(fields, { lineWidth: 0 }) + '---\n' + body,
  };
}

export function importNotes({ notesDir, postsDir, write = false, only }) {
  const files = readdirSync(notesDir, { withFileTypes: true })
    .filter(f => f.isFile() && /\.md$/i.test(f.name) && (!only || only === f.name))
    .map(f => f.name).sort();
  if (only && !files.length) throw new Error('blogmd 中找不到指定的 Markdown 文件');
  const slugs = new Map();
  // Detect malformed metadata and name conflicts before creating any article.
  const notes = files.map(file => {
    try {
      const note = prepare(file, notesDir);
      if (slugs.has(note.slug)) throw new Error('与 ' + slugs.get(note.slug) + ' 的目录名重复');
      slugs.set(note.slug, file);
      return note;
    } catch (error) {
      throw new Error(file + ' — ' + error.message);
    }
  });
  if (write) mkdirSync(postsDir, { recursive: true });
  return notes.map(({ markdown, slug, ...details }) => {
    const dir = join(postsDir, slug);
    let status = 'planned';
    if (existsSync(dir) || existsSync(dir + '.md')) {
      status = 'skipped';
    } else if (write) {
      mkdirSync(dir);
      writeFileSync(join(dir, 'index.md'), markdown, { flag: 'wx' });
      status = 'created';
    }
    return { ...details, target: 'content/posts/' + slug + '/index.md', status };
  });
}
