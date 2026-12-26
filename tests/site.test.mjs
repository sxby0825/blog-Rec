import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { parse } from 'yaml';
import { checkSite, siteURL } from '../scripts/site.mjs';
import { adminConfig, checkAdmin } from '../scripts/admin.mjs';

function fixture(t) {
  const root = mkdtempSync(resolve('.tools/site-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 3 }));
  const content = join(root, 'content');
  mkdirSync(content);
  for (const file of ['archives.md', 'search.md', 'tags', 'categories']) {
    cpSync(join('content', file), join(content, file), { recursive: true });
  }
  const hugo = (...args) => execFileSync(process.execPath, [
    'scripts/hugo.mjs', ...args, '--contentDir', content, '--noBuildLock',
  ], { stdio: 'pipe' });
  return { root, content, dest: join(root, 'public'), hugo };
}

test('发布地址保留子目录，拒绝本机地址、占位域名和携带凭据的地址', () => {
  // npm run release must also work without a local environment override.
  const { baseURL } = parse(readFileSync('hugo.yaml', 'utf8'));
  assert.doesNotThrow(() => siteURL(baseURL, true));
  for (const url of ['http://my.blog/', 'https://localhost/', 'https://127.0.0.1:1313/', 'https://[::1]/',
    'https://blog.example.com/', 'https://blog.invalid/', 'file:///tmp', 'https://name@my.blog/', 'https://my.blog/?test']) {
    assert.throws(() => siteURL(url, true), url);
  }
  assert.equal(siteURL('https://my.blog/notes', true).href, 'https://my.blog/notes/');
  assert.equal(siteURL('http://localhost:1313').pathname, '/');
});

test('发布地址拒绝空域名段，保留自定义域名和内网 HTTPS 地址', () => {
  for (const host of ['localhost..', 'example.org..', 'blog..host', '.my.blog']) {
    assert.throws(() => siteURL('https://' + host, true), /主机名/, host);
  }
  assert.equal(siteURL('https://笔记.my.blog/Notes', true).pathname, '/Notes/');
  assert.equal(siteURL('https://192.168.0.1:8443/', true).port, '8443');
});

test('Pages 正式构建沿用 hugo.yaml 的根地址，子路径仅用于试构建', () => {
  const workflow = parse(readFileSync('.github/workflows/site.yml', 'utf8'));
  const build = workflow.jobs.build;
  const release = build.steps.find(step => step.if === "steps.pages.outcome == 'success'");
  assert.equal(parse(readFileSync('hugo.yaml', 'utf8')).baseURL, 'https://blog.xlmy.net/');
  assert.equal(release.run, 'npm run release');
  for (const scope of [workflow, build, release]) assert.equal(scope.env?.HUGO_BASEURL, undefined);
  assert.ok(build.steps.some(step => step.if === "steps.pages.outcome == 'skipped'" &&
    step.run === 'npm run build -- --baseURL https://example.org/blog/'));
});

test('显式子路径、文章预览和令牌登录配置校验', () => {
  const source = readFileSync('static/admin/config.yml', 'utf8');
  const base = siteURL('https://sxby0825.github.io/blog-Rec', true);
  const config = parse(adminConfig(source, base));
  assert.equal(config.site_url, base.href);
  assert.equal(config.display_url, base.href);
  assert.equal(config.collections[0].preview_path, 'blog-Rec/posts/{{slug}}/');
  assert.equal(config.collections[0].public_folder, '');
  assert.equal(config.public_folder, '/uploads');
  for (const invalid of ['[oauth]', '[token, oauth]', '[]']) {
    assert.throws(() => adminConfig(source.replace('[token]', invalid), base), /config.yml/);
  }
  for (const invalid of ['branch: other', 'token: private-marker', 'open_authoring: true']) {
    assert.throws(() => adminConfig(source.replace('branch: main', invalid), base),
      error => /config.yml/.test(error.message) && !error.message.includes('private-marker'));
  }
});

test('后台只接收 Vite 清单中的完整资源，拒绝多余文件和被替换的脚本', t => {
  const { root } = fixture(t);
  const admin = join(root, 'admin');
  cpSync('static/admin', admin, { recursive: true });
  checkAdmin(root);
  for (const file of ['.env.local', 'config.yml.bak', 'cms/assets/other-12345678.js', 'cms/editor.js.map', 'id_rsa']) {
    const path = join(admin, file);
    writeFileSync(path, 'private-marker');
    assert.throws(() => checkAdmin(root), error => /admin/.test(error.message) && !error.message.includes('private-marker'));
    rmSync(path);
  }
  const editor = join(admin, 'cms/editor.js');
  writeFileSync(editor, 'private-marker');
  assert.throws(() => checkAdmin(root), /校验失败/);
  rmSync(editor);
  assert.throws(() => checkAdmin(root), /缺少后台文件/);
});

test('构建前检查静态文件，构建后检查嵌套附件，错误中不输出内容', t => {
  const { root, dest } = fixture(t);
  const base = siteURL('https://example.org/');
  cpSync('hugo.yaml', join(root, 'hugo.yaml'));
  mkdirSync(join(root, 'static/uploads'), { recursive: true });
  writeFileSync(join(root, 'static/uploads/.env.local'), 'private-marker');
  assert.throws(() => execFileSync(process.execPath, [resolve('scripts/build.mjs'), '--baseURL', base.href],
    { cwd: root, stdio: 'pipe' }), error => error.status === 1 &&
    /本地文件/.test(error.stderr) && !error.stderr.includes('private-marker'));
  assert.ok(!existsSync(dest));
  for (const [i, path] of ['.env', 'uploads/.env.local', 'posts/sample/.git/config',
    'uploads/.tools/report', 'uploads/.npmrc', 'uploads/Thumbs.db', 'posts/sample/.DS_Store'].entries()) {
    const dir = join(dest, String(i));
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), 'private-marker');
    assert.throws(() => checkSite(dir, base),
      error => /本地文件/.test(error.message) && !error.message.includes('private-marker'), path);
  }
});

test('新建文章使用合法的 YAML 标题和草稿默认值', t => {
  const { content, hugo } = fixture(t);
  const name = "中文O'Brien笔记";
  hugo('new', 'content', 'posts/' + name);
  const source = readFileSync(join(content, 'posts', name, 'index.md'), 'utf8');
  const fields = parse(source.split(/^---\s*$/m)[1]);
  assert.equal(fields.title, name);
  assert.equal(fields.draft, true);
  assert.ok(Number.isFinite(Date.parse(fields.date)));
});

test('文章配图预留实际尺寸，SVG 不借用子图形宽高，保留链接和图注信息', t => {
  const { content, dest, hugo } = fixture(t);
  const post = join(content, 'posts', 'diagrams');
  mkdirSync(post, { recursive: true });
  writeFileSync(join(post, 'index.md'), [
    '---', 'title: 配图', 'date: 2020-01-02', '---',
    '[![蓝图](./map.svg?v=2#first "示意图")](map.svg)', '',
    '![按比例](fluid.svg)', '', '![图标](icon.png)', '', '![外链](https://example.org/photo.png)',
  ].join('\n'));
  const svg = size => '<svg xmlns="http://www.w3.org/2000/svg" ' + size +
    ' viewBox="0 0 720 410"><rect id="first" width="99" height="20"/></svg>';
  writeFileSync(join(post, 'map.svg'), svg("height='410px' width='720'"));
  writeFileSync(join(post, 'fluid.svg'), svg('width="100%"'));
  cpSync('static/favicon-16x16.png', join(post, 'icon.png'));
  hugo('--destination', dest, '--baseURL', 'https://example.org/blog/', '--panicOnWarning');
  const html = readFileSync(join(dest, 'posts/diagrams/index.html'), 'utf8');
  const image = name => html.match(new RegExp('<img [^>]*alt="' + name + '"[^>]*>'))?.[0] ?? '';
  assert.match(image('蓝图'), /src="\/blog\/posts\/diagrams\/map\.svg\?v=2#first"/);
  assert.match(image('蓝图'), /title="示意图"/);
  assert.match(image('蓝图'), /width="720" height="410"/);
  assert.match(image('按比例'), /src="\/blog\/posts\/diagrams\/fluid\.svg"/);
  assert.doesNotMatch(image('按比例'), /(?:width|height)=/);
  assert.match(image('图标'), /width="16" height="16"/);
  assert.match(image('外链'), /src="https:\/\/example.org\/photo\.png"/);
});

function checkLegacyRedirect(html) {
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .find(match => match[1].includes('sxby0825.github.io'))?.[1];
  assert.ok(script, '缺少旧 Pages 入口跳转');
  const old = 'https://sxby0825.github.io/blog-Rec/';
  const root = 'https://blog.xlmy.net/';
  function redirects(href) {
    const calls = [];
    const location = Object.assign(new URL(href), { replace: url => calls.push(url) });
    runInNewContext(script, { location, URL });
    return calls;
  }
  for (const suffix of ['', 'posts/%E6%96%87%E7%AB%A01/?q=a%2Bb#part', 'blog-Rec/posts/', '/example.org/a']) {
    assert.deepEqual(redirects(old + suffix), [root + suffix]);
  }
  for (const href of [root, root + 'blog-Rec/', 'http://localhost:1313/blog-Rec/', old + 'admin',
    old + 'admin/', old + 'admin/cms/editor.js', old.replace('https:', 'http:'),
    old.replace('blog-Rec/', 'blog-Rec-other/'), old.replace('.io/', '.io.example.org/')]) {
    assert.deepEqual(redirects(href), [], href);
  }
}

test('根域名和子目录的中文导航、搜索、RSS、分页、文章附件和下架清理', t => {
  const { root, content, dest, hugo } = fixture(t);
  for (const file of ['hugo.yaml', 'config', 'layouts', 'assets', 'static/landscape.svg', 'static/mark.svg', 'static/admin']) {
    cpSync(file, join(root, file), { recursive: true });
  }
  const extras = ['config.yml.bak', '.env.local', 'cms/main.js', 'cms/assets/editor.js.map', 'cms/assets/notes.txt'];
  for (const file of extras) writeFileSync(join(root, 'static/admin', file), 'private-marker');
  mkdirSync(join(root, 'static/uploads'));
  cpSync('static/favicon-16x16.png', join(root, 'static/uploads/demo.png'));
  const base = siteURL('https://example.org/blog/');
  const read = file => readFileSync(join(dest, file), 'utf8');
  function article(slug, options = '') {
    const dir = join(content, 'posts', slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.md'), [
      '---', 'title: ' + slug, 'date: 2024-01-02T09:00:00+08:00', 'tags: [中文]', 'categories: [随笔]',
      options, '---', '## 小节一', '中文检索内容', '![插图](mark.svg)', '## 小节二', '![共享图](/uploads/demo.png)',
    ].join('\n'));
    cpSync('static/mark.svg', join(dir, 'mark.svg'));
  }
  for (let i = 1; i <= 9; i++) article('文章' + i);
  article('draft-only', 'draft: true');
  article('future-only', 'publishDate: 2025-01-01T12:01:00+08:00');
  article('expired-only', 'expiryDate: 2025-01-01T11:59:00+08:00');
  mkdirSync(join(content, 'categories/随笔'));
  writeFileSync(join(content, 'categories/随笔/_index.md'), '---\ncanonicalURL: https://example.org/custom/\n---\n');
  const build = (url, ...args) => hugo('--source', root, '--themesDir', resolve('themes'),
    '--environment', 'production', '--destination', dest, '--minify',
    '--baseURL', url.href, '--clock', '2025-01-01T04:00:00Z', '--printPathWarnings', '--panicOnWarning', ...args);
  build(base, '--buildDrafts', '--buildFuture', '--buildExpired');
  assert.equal(JSON.parse(read('index.json')).length, 12);
  const canonical = file => read(file).match(/<link rel=canonical href=([^>]+)>/)?.[1];
  for (const url of [siteURL('https://blog.xlmy.net/'), base]) {
    build(url);
    const keep = ['index.html', 'page/1/index.html', 'posts/文章1/index.html', 'categories/随笔/page/2/index.html'];
    const before = keep.map(read);
    for (const file of extras) assert.ok(!existsSync(join(dest, 'admin', file)), file);
    assert.equal(checkSite(dest, url, { fixPagination: true, prepareAdmin: true }), 9);
    assert.equal(checkSite(dest, url), 9);
    const config = parse(read('admin/config.yml'));
    assert.equal(config.site_url, url.href);
    assert.equal(config.display_url, url.href);
    assert.equal(config.collections[0].preview_path, url.pathname.slice(1) + 'posts/{{slug}}/');
    assert.ok(read('admin/index.html').includes('src="./cms/editor.js"'));
    assert.ok(read('admin/index.html').includes('href="./config.yml"'));
    assert.doesNotMatch(read('admin/index.html'), /sxby0825\.github\.io/);
    if (url.pathname === '/') {
      checkLegacyRedirect(read('index.html'));
      assert.match(read('posts/文章1/index.html'), /sxby0825\.github\.io/);
      assert.match(read('index.html'), /src=\/landscape\.svg/);
      assert.match(read('search/index.html'), /src=\/assets\/js\/search\./);
      assert.ok(JSON.parse(read('index.json')).every(entry => entry.permalink.startsWith('/posts/')));
    } else {
      assert.doesNotMatch(read('index.html'), /sxby0825\.github\.io/);
    }
    for (const list of ['', 'posts/', 'tags/中文/']) {
      const path = list + 'page/2/';
      assert.equal(canonical(path + 'index.html'), new URL(path, url).href);
    }
    assert.equal(canonical('categories/随笔/page/2/index.html'), 'https://example.org/custom/');
    assert.deepEqual(keep.map(read), before);
    assert.match(read('404.html'), /<meta name=robots content="noindex, nofollow">/);
    for (const file of ['index.html', 'posts/文章1/index.html']) {
      assert.match(read(file), /<meta name=robots content="index, follow">/);
    }
  }
  assert.match(read('index.html'), /下一页/);
  assert.match(read('page/2/index.html'), /上一页/);
  assert.match(read('index.html'), /\/blog\/landscape\.svg/);
  assert.match(read('archives/index.html'), /一月/);
  assert.match(read('index.xml'), /<language>zh-Hans-CN<\/language>/);
  assert.match(read('search/index.html'), /\/blog\/assets\/js\/search\./);
  assert.match(read('posts/文章1/index.html'), /目录/);
  assert.match(read('posts/文章1/index.html'), /2024 年 1 月 2 日/);
  assert.ok(existsSync(join(dest, 'posts/文章1/mark.svg')));
  assert.ok(existsSync(join(dest, 'uploads/demo.png')));
  assert.ok(read('posts/文章1/index.html').includes('/blog/uploads/demo.png'));
  assert.ok(existsSync(join(dest, 'tags/中文/index.html')));
  assert.ok(existsSync(join(dest, 'categories/随笔/index.html')));
  assert.ok(existsSync(join(dest, 'admin/cms/editor.js')));
  for (const file of ['index.html', 'archives/index.html', 'index.json', 'index.xml', 'sitemap.xml']) {
    assert.doesNotMatch(read(file), /localhost|draft-only|future-only|expired-only/, file);
  }
  for (const slug of ['draft-only', 'future-only', 'expired-only']) {
    for (const file of ['index.html', 'mark.svg']) assert.ok(!existsSync(join(dest, 'posts', slug, file)));
  }
  writeFileSync(join(dest, 'admin/config.yml'), '');
  assert.throws(() => checkSite(dest, base), /admin/);
});
