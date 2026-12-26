import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Pinned upstream archives, installed only inside this repository.
const version = '0.173.1';
const revision = '2ede2cdb9cdbfffdf2419a40d238bc80dd87c227';
const windows = process.platform === 'win32';
const platform = (windows ? 'windows' : process.platform) + '-' + (process.arch === 'x64' ? 'amd64' : process.arch);
const checksums = {
  'windows-amd64': '27186436f9db67605bb156ff4de040152adc33baf2e524ba444e3f2933019121',
  'windows-arm64': '0b0d070efacede8f1e6e4e2de0dc124855023b7ef2e0d6ab1bc55e0f3147cb8f',
  'linux-amd64': '0cc7262712d5e0da6a391c2d50d5aad54c49a7a42cb5e26c34a0ff7621eb3ab7',
  'linux-arm64': '30b7e9a83042e2696227d90fffd86068b51eab69f3de10c77eaae4556f554e5b',
};

function install({ dir, entry, id, url, sha, strip = false }) {
  const marker = join(dir, '.version');
  if (existsSync(dir)) {
    if (existsSync(join(dir, entry)) && existsSync(marker) && readFileSync(marker, 'utf8') === id) return;
    throw new Error('请先备份并移走版本不匹配或不完整的目录 ' + dir + '，然后重新运行 npm run setup');
  }
  const tmp = mkdtempSync('.tools/setup-');
  try {
    const archive = join(tmp, 'download');
    const unpacked = join(tmp, 'unpacked');
    console.log('下载 ' + url);
    execFileSync(windows ? 'curl.exe' : 'curl', ['-fsSL', '--retry', '3', '--connect-timeout', '20', '-o', archive, url], { stdio: 'inherit' });
    const actual = createHash('sha256').update(readFileSync(archive)).digest('hex');
    if (actual !== sha) throw new Error('下载文件 SHA-256 校验失败，未安装 ' + dir);
    mkdirSync(unpacked);
    execFileSync('tar', ['-xf', archive, '-C', unpacked, ...(strip ? ['--strip-components=1'] : [])]);
    if (!existsSync(join(unpacked, entry))) throw new Error('压缩包中缺少 ' + entry);
    writeFileSync(join(unpacked, '.version'), id);
    renameSync(unpacked, dir);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

if (!checksums[platform]) throw new Error('目前自动安装支持 Windows / Linux 的 x64 和 arm64。');
mkdirSync('.tools', { recursive: true });
mkdirSync('themes', { recursive: true });
const binary = windows ? 'hugo.exe' : 'hugo';
install({
  dir: '.tools/hugo', entry: binary, id: version + '-' + platform,
  url: 'https://github.com/gohugoio/hugo/releases/download/v' + version + '/hugo_' + version + '_' + platform + (windows ? '.zip' : '.tar.gz'),
  sha: checksums[platform],
});
install({
  dir: 'themes/PaperMod', entry: 'theme.toml', id: revision, strip: true,
  url: 'https://codeload.github.com/adityatelange/hugo-PaperMod/tar.gz/' + revision,
  sha: 'a795d4cc11d35fc644cb42e84373e96bc1ef95072f06cc0919a32bd5e5d27e5c',
});
execFileSync(join('.tools/hugo', binary), ['version'], { stdio: 'inherit' });
console.log('PaperMod ' + revision.slice(0, 12));
