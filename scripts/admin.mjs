import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { parse, stringify } from 'yaml';

const backend = { name: 'github', repo: 'sxby0825/blog-Rec', branch: 'main', auth_methods: ['token'] };
const asset = /^assets\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2|wasm)$/;
const privateData = /github_pat_|gh[pousr]_[\w-]{20,}|-----BEGIN [^-\n]*PRIVATE KEY-----|(?:^|\s)(?:token|access_token|client_secret|password|api_key)\s*[:=]/im;

// Sveltia 5.22 对文章链接只取 site_url 的 origin，preview_path 需包含项目目录。
export function adminConfig(source, base) {
  const config = parse(source, { prettyErrors: false });
  const posts = config?.collections?.[0];
  if (privateData.test(source) || !isDeepStrictEqual(config?.backend, backend) ||
      Object.keys(config).some(key => !['app_title', 'backend', 'media_folder', 'public_folder', 'slug', 'collections'].includes(key)) ||
      config.media_folder !== 'static/uploads' || config.public_folder !== '/uploads' ||
      config.collections?.length !== 1 || posts?.name !== 'posts' || posts.folder !== 'content/posts' ||
      posts.path !== '{{slug}}/index' || posts.extension !== 'md' || posts.preview_path !== 'posts/{{slug}}/' ||
      posts.media_folder !== '' || posts.public_folder !== '' ||
      posts.fields?.find(field => field.name === 'draft')?.default !== true) {
    throw new Error('请检查 admin/config.yml 的 GitHub 后端、登录方式、文章和媒体路径。');
  }
  if (!base) return source;
  config.site_url = config.display_url = base.href;
  posts.preview_path = base.pathname.slice(1) + posts.preview_path;
  return stringify(config, { lineWidth: 0 });
}

// 静态输入和 Hugo 输出都要核验。仅允许入口、配置和 Vite 实际生成的文件。
export function checkAdmin(dir, { base, prepare = false } = {}) {
  const root = join(dir, 'admin');
  const manifest = '.tools/cms-bundle.json';
  if (!existsSync(manifest)) throw new Error('缺少 CMS 打包清单，请运行 npm run setup。');
  const hashes = JSON.parse(readFileSync(manifest, 'utf8'));
  const files = new Set(['index.html', 'config.yml']);
  for (const name of Object.keys(hashes)) {
    if (name !== 'editor.js' && !asset.test(name)) throw new Error('CMS 打包清单中有非发布文件。');
    files.add('cms/' + name);
  }
  if (!hashes['editor.js'] || !Object.keys(hashes).some(name => name.startsWith('assets/') && name.endsWith('.js'))) {
    throw new Error('CMS 打包清单不完整，请重新运行 npm run cms。');
  }
  function walk(folder) {
    const path = join(root, folder);
    if (!lstatSync(path, { throwIfNoEntry: false })?.isDirectory()) throw new Error('缺少后台目录或存在链接 ' + path);
    for (const name of readdirSync(path)) {
      const file = folder + name;
      if (file === 'cms' || file === 'cms/assets') {
        walk(file + '/');
        continue;
      }
      const stat = lstatSync(join(root, file));
      if (!files.delete(file) || !stat.isFile() || stat.nlink !== 1 || !stat.size) {
        throw new Error('后台包含额外文件、链接或空文件 admin/' + file);
      }
      if (file.startsWith('cms/')) {
        const hash = createHash('sha256').update(readFileSync(join(root, file))).digest('hex');
        if (hash !== hashes[file.slice(4)]) throw new Error('CMS 资源校验失败 admin/' + file);
      }
    }
  }
  walk('');
  if (files.size) throw new Error('缺少后台文件 admin/' + files.values().next().value);

  const html = readFileSync(join(root, 'index.html'), 'utf8');
  if (privateData.test(html) || !html.includes('href="./config.yml"') ||
      !html.includes('<script type="module" src="./cms/editor.js"></script>') ||
      html.match(/<script\b/gi)?.length !== 1 || html !== readFileSync('static/admin/index.html', 'utf8')) {
    throw new Error('请检查 admin/index.html 的相对路径和脚本。');
  }
  const source = readFileSync('static/admin/config.yml', 'utf8');
  const expected = adminConfig(source, base);
  const path = join(root, 'config.yml');
  if (readFileSync(path, 'utf8') !== (prepare ? source : expected)) throw new Error('admin/config.yml 与站点配置不符。');
  if (prepare) writeFileSync(path, expected);
}
