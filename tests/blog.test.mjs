import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parse } from 'yaml';
import { markdownIssues, parseMarkdown } from '../cms/markdown.js';
import { importNotes } from '../scripts/notes.mjs';
import { checkAdmin } from '../scripts/admin.mjs';

function sandbox(t) {
  mkdirSync('.tools', { recursive: true });
  const tmp = mkdtempSync('.tools/verify-');
  t.after(() => rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }));
  return tmp;
}

function build(content, dest, ...flags) {
  execFileSync(process.execPath, ['scripts/hugo.mjs', '--contentDir', content, '--destination', dest,
    '--baseURL', 'http://localhost:1313/', '--noBuildLock', '--minify', ...flags], { stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(readFileSync(join(dest, 'index.json'), 'utf8'));
}

test('旧稿的中文元数据、时区、换行和正文保留，导入总是生成草稿', t => {
  const notesDir = sandbox(t);
  const postsDir = join(notesDir, 'posts');
  const body = '\r\n# 示例\r\n\r\n![图](1.png)\r\n---\r\n![外链](https://example.org/2.jpg)\r\n';
  const original = '\uFEFFlayout: old\r\ntitle: 示例\r\nauthor: 作者\r\ntags: [中文, Hugo]\r\ncategories: []\r\ndate: 2022-09-09 20:16:01\r\ndraft: false\r\n---\r\n' + body;
  const input = join(notesDir, '中文 Note.md');
  writeFileSync(input, original);
  const [plan] = importNotes({ notesDir, postsDir });
  assert.equal(plan.status, 'planned');
  assert.deepEqual(plan.localImages, ['1.png']);
  assert.ok(!existsSync(postsDir));
  const [result] = importNotes({ notesDir, postsDir, write: true });
  assert.equal(result.status, 'created');
  const file = join(postsDir, '中文-note', 'index.md');
  const text = readFileSync(file, 'utf8');
  assert.ok(text.endsWith('---\n' + body));
  assert.deepEqual(parse(text.split('---\n')[1]), {
    title: '示例', date: '2022-09-09T20:16:01+08:00', draft: true, author: '作者', tags: ['中文', 'Hugo'], categories: [],
  });
  writeFileSync(file, '已在后台修改');
  assert.equal(importNotes({ notesDir, postsDir, write: true })[0].status, 'skipped');
  assert.equal(readFileSync(file, 'utf8'), '已在后台修改');
  assert.equal(readFileSync(input, 'utf8'), original);
});

test('标准 YAML 和无头部 Markdown 可单篇导入，命名冲突在写入前报告', t => {
  const notesDir = sandbox(t);
  const postsDir = join(notesDir, 'posts');
  writeFileSync(join(notesDir, 'A B.md'), '---\ntitle: 例子\ndate: 2020-01-01\n---\n正文');
  writeFileSync(join(notesDir, 'a-b.md'), '# 第二篇\n\n---\n正文');
  assert.throws(() => importNotes({ notesDir, postsDir, write: true }), /重复/);
  assert.equal(existsSync(postsDir), false);
  assert.equal(importNotes({ notesDir, postsDir, only: 'a-b.md' })[0].usedFileDate, true);
  assert.equal(importNotes({ notesDir, postsDir, only: 'A B.md', write: true })[0].status, 'created');
  assert.match(readFileSync(join(postsDir, 'a-b/index.md'), 'utf8'), /2020-01-01T00:00:00\+08:00/);
});

test('导入按原时区核对日历，错误日期在批量写入前报错', t => {
  const notesDir = sandbox(t);
  const postsDir = join(notesDir, 'posts');
  const note = date => '---\ntitle: 样本\ndate: ' + date + '\n---\n正文';
  writeFileSync(join(notesDir, 'a.md'), note('2024-02-29 00:05'));
  const last = join(notesDir, 'z.md');
  for (const date of ['2026-02-29', '2024-04-31 10:00:00', '2025-02-30T00:01:00+08:00', '2026-01-01T24:00:00Z']) {
    writeFileSync(last, note(date));
    for (const write of [false, true]) {
      assert.throws(() => importNotes({ notesDir, postsDir, write }), /z\.md.*日期/, date);
      assert.ok(!existsSync(postsDir));
    }
  }
  writeFileSync(last, note('2024-02-29T00:01:02.123+08:00'));
  assert.equal(importNotes({ notesDir, postsDir, write: true }).length, 2);
  assert.match(readFileSync(join(postsDir, 'a/index.md'), 'utf8'), /2024-02-29T00:05:00\+08:00/);
  assert.match(readFileSync(join(postsDir, 'z/index.md'), 'utf8'), /2024-02-29T00:01:02\.123\+08:00/);
});

test('CMS 文章路径、媒体目录、默认草稿与 Hugo 一致', () => {
  const config = parse(readFileSync('static/admin/config.yml', 'utf8'));
  assert.deepEqual(config.backend, {
    name: 'github', repo: 'sxby0825/blog-Rec', branch: 'main', auth_methods: ['token'],
  });
  const schema = JSON.parse(readFileSync('node_modules/@sveltia/cms/schema/sveltia-cms.json', 'utf8'));
  assert.equal(schema.definitions.GitHubBackend.properties.auth_methods.type, 'array');
  assert.ok(schema.definitions.AuthMethodName.enum.includes('token'));
  assert.equal(config.media_folder, 'static/uploads');
  assert.equal(config.public_folder, '/uploads');
  const posts = config.collections.find(c => c.name === 'posts');
  assert.equal(posts.folder, 'content/posts');
  assert.equal(posts.path, '{{slug}}/index');
  assert.equal(posts.media_folder, '');
  assert.equal(posts.public_folder, '');
  assert.equal(config.slug.encoding, 'unicode');
  assert.equal(posts.fields.find(field => field.name === 'date').input_timezone, 'Asia/Shanghai');
  assert.equal(posts.fields.find(field => field.name === 'date').default, '{{now}}');
  assert.equal(posts.fields.find(f => f.name === 'draft').default, true);
  const body = posts.fields.find(f => f.name === 'body');
  assert.equal(body.widget, 'markdown');
  assert.equal(body.modes[0], 'raw');
  assert.ok(!body.image_fields.includes('caption'));
  checkAdmin('static');
});

test('迁移核对区分已存在的目录、有效文章、节选和基线缺漏，保留编辑内容', t => {
  const root = sandbox(t);
  const notes = join(root, 'blogmd');
  const posts = join(root, 'content/posts');
  mkdirSync(join(notes, '子目录'), { recursive: true });
  mkdirSync(join(posts, '空目录'), { recursive: true });
  for (const name of ['空目录', '旧稿', '空白', '重复', '完整', '子目录/未收录']) {
    writeFileSync(join(notes, name + '.MD'), '# 标题\n\n原稿私有标记\n');
  }
  const complete = '---\r\ntitle: 文章\r\ndraft: true\r\n---\r\n正文私有标记\r\n';
  const file = join(posts, '完整.md');
  writeFileSync(file, complete);
  writeFileSync(join(posts, '旧稿.md'), complete.replace('文章', '旧文（已停更，节选）'));
  writeFileSync(join(posts, '空白.md'), complete.replace('正文私有标记', '<!--more-->'));
  mkdirSync(join(posts, '重复'));
  writeFileSync(join(posts, '重复.md'), complete);
  writeFileSync(join(posts, '重复/index.md'), complete);
  mkdirSync(join(root, '.tools'));
  const baseline = JSON.stringify([{ file: '原文件.md' }, { file: '完整.MD', article: 'old' }]);
  writeFileSync(join(root, '.tools/notes-baseline.json'), baseline);
  const run = () => execFileSync(process.execPath, [resolve('scripts/audit-notes.mjs')], { cwd: root, stdio: 'pipe' });
  assert.throws(run, error => error.status === 1 && !error.stderr.includes('私有标记'));
  const raw = readFileSync(join(root, '.tools/notes-audit.json'), 'utf8');
  assert.doesNotMatch(raw, /私有标记/);
  const rows = new Map(JSON.parse(raw).map(r => [r.file, r]));
  for (const [name, issue] of [['空目录.MD', /缺少文章/], ['旧稿.MD', /节选/], ['空白.MD', /正文/],
    ['重复.MD', /两份/], ['原文件.md', /缺失/], ['子目录/未收录.MD', /子目录/]]) {
    assert.match(rows.get(name).issues.join(' '), issue);
  }
  assert.deepEqual(rows.get('完整.MD').issues, []);
  assert.deepEqual(rows.get('完整.MD').changes, ['站内稿有改动']);
  assert.equal(readFileSync(file, 'utf8'), complete);
  assert.equal(readFileSync(join(root, '.tools/notes-baseline.json'), 'utf8'), baseline);
});

function checkCodeBlocks(body, article, source) {
  const expected = [];
  function collectCode(node) {
    if (node.type === 'code') {
      expected.push(node.value
        .replace(/\{\{<\/\*(\s*br\b[^{}]*?)\*\/>\}\}/g, '{{<$1>}}')
        .replace(/\{\{%\/\*(\s*br\b[^{}]*?)\*\/%\}\}/g, '{{%$1%}}'));
    }
    node.children?.forEach(collectCode);
  }
  collectCode(parseMarkdown(body));
  const entities = { lt: '<', gt: '>', amp: '&', quot: '"', '#39': "'", '#34': '"' };
  const actual = [...article.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/g)].map(match => match[1]
    .replace(/<[^>]*>/g, '').replace(/&(lt|gt|amp|quot|#39|#34);/g, (_, key) => entities[key]));
  assert.equal(actual.length, expected.length, source + ' 代码块数量不符');
  expected.forEach((value, index) => assert.ok(actual[index] === value.replace(/\n*$/, '\n'),
    source + ' 第 ' + (index + 1) + ' 个代码块渲染后有差异'));
  return actual.length;
}

test('实际代码块比对只还原 Hugo 转义的换行短代码，保留 HTML 和其余字符', context => {
  const root = sandbox(context);
  const content = join(root, 'content');
  const post = join(content, 'posts/shortcode-example');
  const dest = join(root, 'preview');
  mkdirSync(post, { recursive: true });
  const source = join(post, 'index.md');
  const body = [
    '~~~text', '前文  {{</* br */>}}  后文', '{{</* br "extra" */>}}', '{{%/* br */%}}',
    '<br>', '~~~', '', '```html', '<div>普通 HTML 示例</div>', '```', '',
    '行内 `{{</* br */>}}` 和 `<br>`',
  ].join('\n');
  assert.deepEqual(markdownIssues(body), []);
  writeFileSync(source, '---\ntitle: 短代码示例\ndate: 2024-01-02\n---\n' + body);
  build(content, dest, '--printPathWarnings', '--panicOnWarning');
  const page = readFileSync(join(dest, 'posts/shortcode-example/index.html'), 'utf8');
  assert.equal(checkCodeBlocks(body, page, source), 2);
  assert.match(page, /<code>\{\{&lt; br (?:&gt;|>)\}\}<\/code>/);
  assert.throws(() => checkCodeBlocks(body, page.replaceAll('前文', '改动'), source), /第 1 个代码块渲染后有差异/);
  assert.throws(() => checkCodeBlocks(body.replace('  后文', ' 后文'), page, source), /第 1 个代码块渲染后有差异/);
  assert.throws(() => checkCodeBlocks(body.replace('普通 HTML', '改动 HTML'), page, source), /第 2 个代码块渲染后有差异/);
});

test('核验实际文章的搜索索引、目录锚点、图片和代码块', t => {
  const preview = join(sandbox(t), 'preview');
  execFileSync(process.execPath, ['scripts/hugo.mjs', '--destination', preview,
    '--baseURL', 'http://localhost:1313/', '--noBuildLock', '--buildDrafts', '--buildFuture', '--buildExpired',
    '--printPathWarnings', '--panicOnWarning'], { stdio: 'pipe' });
  const entries = JSON.parse(readFileSync(join(preview, 'index.json'), 'utf8'));
  const indexed = new Map(entries.map(({ permalink, title }) => [decodeURIComponent(new URL(permalink, 'http://localhost/').pathname), title]));
  assert.equal(indexed.size, entries.length, '搜索索引中的文章地址重复');
  const posts = readdirSync('content/posts').filter(name => existsSync(join('content/posts', name, 'index.md')));
  assert.ok(posts.length);
  let blocks = 0;
  for (const slug of posts) {
    const source = join('content/posts', slug, 'index.md');
    const text = readFileSync(source, 'utf8').replaceAll('\r\n', '\n');
    const [, header, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text) ?? [];
    assert.ok(header && body.trim(), source + ' 缺少文章头部或正文');
    const meta = parse(header);
    assert.ok(meta.title?.trim() && !Number.isNaN(Date.parse(meta.date)), source + ' 标题或日期异常');
    // Hugo normalizes punctuation in URLs. Resolve those cases by an unambiguous indexed title.
    let path = '/posts/' + (meta.slug ?? slug).toLowerCase() + '/';
    if (!indexed.has(path)) {
      const matches = [...indexed].filter(([, title]) => title === meta.title);
      if (matches.length === 1) path = matches[0][0];
    }
    assert.equal(indexed.get(path), meta.title, source + ' 未出现在草稿预览索引');
    indexed.delete(path);
    const file = join(preview, path, 'index.html');
    const page = readFileSync(file, 'utf8');
    const article = page.match(/<div class="post-content[^>]*>([\s\S]*?)<footer class="post-footer"/)?.[1];
    assert.ok(article && !/raw HTML omitted|ZgotmplZ/i.test(article), file + ' 正文渲染异常');
    const ids = new Set([...article.matchAll(/<h[1-6] id="([^"]+)"/g)].map(m => m[1]));
    const toc = page.match(/<details class="toc"[^>]*>([\s\S]*?)<\/details>/)?.[1] ?? '';
    for (const [, ref] of toc.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(ids.has(decodeURIComponent(ref)), file + ' 目录链接无目标 #' + ref);
    }
    for (const [, src] of article.matchAll(/<img\b[^>]*\bsrc="([^"]*)"/g)) {
      const relative = decodeURIComponent(src.split(/[?#]/)[0]);
      if (/^(?:[a-z]+:|\/\/)/i.test(relative)) continue;
      assert.ok(relative && existsSync(join(relative.startsWith('/') ? preview : dirname(file), relative)), file + ' 缺少本地图片');
    }
    assert.deepEqual(markdownIssues(body), [], source + ' 与后台正文兼容校验不一致');
    blocks += checkCodeBlocks(body, article, source);
  }
  t.diagnostic('已验证 ' + posts.length + ' 篇文章和 ' + blocks + ' 个代码块');
});

test('完整构建隔离的原稿副本，校验页面数量、重复导入与正式构建排除草稿', t => {
  const tmp = sandbox(t);
  const content = join(tmp, 'content');
  const postsDir = join(content, 'posts');
  const fallback = join(tmp, 'fixtures');
  mkdirSync(fallback);
  writeFileSync(join(fallback, 'draft.md'), 'title: 本地草稿\ndate: 2024-02-29 10:05:00\n---\n正文');
  const originals = existsSync('blogmd') && readdirSync('blogmd').some(name => /\.md$/i.test(name));
  const notesDir = originals ? 'blogmd' : fallback;
  const report = importNotes({ notesDir, postsDir, write: true });
  assert.ok(report.length > 0 && report.every(r => r.status === 'created'));
  assert.ok(importNotes({ notesDir, postsDir, write: true }).every(r => r.status === 'skipped'));
  const preview = join(tmp, 'preview');
  const entries = build(content, preview, '--environment', 'development', '--buildDrafts', '--buildFuture');
  assert.ok(existsSync(join(preview, 'admin/index.html')));
  assert.ok(existsSync(join(preview, 'admin/cms/editor.js')));
  assert.equal(entries.length, report.length);
  assert.equal(new Set(entries.map(entry => entry.permalink)).size, report.length);
  const paths = [];
  for (const post of entries) {
    assert.ok(post.title.trim());
    const path = join(preview, decodeURIComponent(post.permalink), 'index.html');
    assert.ok(existsSync(path), '缺失文章页 ' + path);
    paths.push(path);
  }
  assert.deepEqual(build(content, preview, '--environment', 'production'), []);
  assert.ok(paths.every(path => !existsSync(path)), '正式构建残留草稿页');
  checkAdmin(preview);
  t.diagnostic('临时生成文章 ' + entries.length + ' 篇，正式索引包含草稿 0 篇');
});
