import { existsSync, lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { checkAdmin } from './admin.mjs';

// Both custom domains and project sites (e.g. /blog/) need a trailing slash.
export function siteURL(value, release = false) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || /[?#]/.test(url.href)) {
    throw new Error('站点地址应为不含账号、查询参数或锚点的 HTTP(S) 地址。');
  }
  const host = url.hostname.replace(/\.$/, '');
  if (host.split('.').includes('')) throw new Error('站点地址的主机名不能含空段。');
  if (release && (url.protocol !== 'https:' || !host.includes('.') ||
      /(?:^|\.)(?:localhost|local|test|invalid|example|example\.(?:com|net|org))$/.test(host) ||
      /^(?:127\.|0\.0\.0\.0$)/.test(host))) {
    throw new Error('发布需要实际的 HTTPS 站点地址。请设置 HUGO_BASEURL 或传入 --baseURL，包含部署子目录。');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

// Git ignores do not affect Hugo's static files or page attachments.
export function checkPublicFiles(dir, adminOptions) {
  if (!lstatSync(dir).isDirectory()) throw new Error('发布目录不能是链接。');
  const pages = [];
  function walk(folder) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const name = entry.name;
      if (folder === dir && name === 'admin' && entry.isDirectory()) continue;
      const path = join(folder, name);
      if (entry.isSymbolicLink() || (folder === dir && /^(admin|blogmd)$/i.test(name)) ||
          /^(?:id_(?:rsa|ed25519)|.*\.(?:pem|key|p12|pfx))$/i.test(name) ||
          /^(\.env(?:\..*)?|\.git|\.github|\.tools|\.npmrc|\.netrc|node_modules|\.DS_Store|Thumbs\.db)$/i.test(name)) {
        throw new Error('发布范围含本地文件 ' + path);
      }
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile() && name === 'index.html') pages.push(path);
    }
  }
  walk(dir);
  checkAdmin(dir, adminOptions);
  return pages;
}

// Only touch PaperMod's minified list pages. Never derive a file path from HTML.
function fixPageCanonical(dir, file, base) {
  const parts = relative(dir, file).split(sep);
  const number = parts.at(-2);
  if (parts.at(-3) !== 'page' || !/^(?:[2-9]|[1-9]\d+)$/.test(number)) return;
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1) return;
  const html = readFileSync(file, 'utf8');
  const [head, body] = html.split('</head><body class=list ', 2);
  if (!body?.includes('<footer class=page-footer><nav class=pagination><a class=prev ')) return;
  const list = base.href + parts.slice(0, -3).map(part => encodeURIComponent(part) + '/').join('');
  const links = head.match(/<link\b[^>]*\brel=["']?canonical\b[^>]*>/gi);
  if (links?.length !== 1 || links[0] !== '<link rel=canonical href=' + list + '>') return;
  writeFileSync(file, html.replace(links[0], () => '<link rel=canonical href=' + list + 'page/' + number + '/>'));
}

export function checkSite(dir, base, { fixPagination = false, prepareAdmin = false } = {}) {
  const read = path => readFileSync(join(dir, path), 'utf8');
  const pages = checkPublicFiles(dir, { base, prepare: prepareAdmin });
  for (const path of ['index.html', 'archives/index.html', 'tags/index.html', 'categories/index.html', 'search/index.html', '404.html']) {
    if (!/<html\b[^>]*\blang="?zh\b/.test(read(path))) throw new Error('中文页面检查失败 ' + path);
  }
  const canonical = read('index.html').match(/<link rel="?canonical"? href="?([^"\s>]+)/)?.[1];
  if (canonical !== base.href ||
      !read('index.xml').includes('<link>' + base.href + '</link>') ||
      !read('sitemap.xml').includes('<loc>' + base.href + '</loc>') ||
      !read('robots.txt').includes('Sitemap: ' + base.href + 'sitemap.xml')) {
    throw new Error('首页、RSS、站点地图或 robots.txt 地址与 baseURL 不一致。');
  }
  const index = JSON.parse(read('index.json'));
  if (!Array.isArray(index)) throw new Error('搜索索引格式错误。');
  const seen = new Set();
  for (const { permalink } of index) {
    if (!permalink?.startsWith('/')) throw new Error('搜索索引缺少站内链接');
    const url = new URL(permalink, base);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) || seen.has(url.href)) {
      throw new Error('搜索索引链接越出站点或重复 ' + permalink);
    }
    seen.add(url.href);
    const path = decodeURIComponent(url.pathname.slice(base.pathname.length));
    if (!existsSync(join(dir, path, 'index.html'))) throw new Error('缺少搜索结果对应的页面 ' + permalink);
  }
  if (fixPagination) for (const page of pages) fixPageCanonical(dir, page, base);
  return index.length;
}
