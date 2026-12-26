import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import { checkPublicFiles, checkSite, siteURL } from './site.mjs';

try {
  const { values } = parseArgs({ options: {
    baseURL: { type: 'string', short: 'b' },
    release: { type: 'boolean' },
  } });
  const config = parse(readFileSync('hugo.yaml', 'utf8'));
  const base = siteURL(values.baseURL ?? process.env.HUGO_BASEURL ?? config.baseURL, values.release);
  checkPublicFiles('static');
  const dest = lstatSync('public', { throwIfNoEntry: false });
  if (dest && !dest.isDirectory()) throw new Error('发布目录不能是链接。');
  const result = spawnSync(process.execPath, [
    'scripts/hugo.mjs', '--environment', 'production', '--destination', 'public',
    '--baseURL', base.href, '--minify', '--printPathWarnings',
    '--buildDrafts=false', '--buildFuture=false', '--buildExpired=false',
  ], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Hugo 未完成构建。');
  const count = checkSite('public', base, { fixPagination: true, prepareAdmin: true });
  console.log('已检查 public/，站点 %s，搜索索引 %d 篇。', base.href, count);
  console.log('已检查文章后台 %s', new URL('admin/', base).href);
  if (!values.release) console.log('本次为试构建。正式发布请运行 npm run release，并核对输出的站点地址。');
} catch (error) {
  console.error('构建失败：' + error.message);
  process.exitCode = 1;
}
