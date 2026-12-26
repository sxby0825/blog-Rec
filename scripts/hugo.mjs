import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const hugo = '.tools/hugo/' + (process.platform === 'win32' ? 'hugo.exe' : 'hugo');
const args = process.argv.slice(2);
const needsEditor = args[0] === 'preview-notes' || args[0] === 'server';
if (!existsSync(hugo) || !existsSync('themes/PaperMod/theme.toml') ||
    (needsEditor && !existsSync('static/admin/cms/editor.js'))) {
  console.error('依赖不完整。请先运行 npm ci 和 npm run setup。');
  process.exit(1);
}

async function runHugo(args) {
  const child = spawn(hugo, args, { stdio: 'inherit' });
  const stop = () => child.kill('SIGINT');
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  const [code] = await once(child, 'exit');
  process.exitCode = code ?? 1;
}

if (args[0] === 'preview-notes') {
  const { importNotes } = await import('./notes.mjs');
  const snapshot = mkdtempSync(resolve('.tools/preview-'));
  try {
    const content = join(snapshot, 'content');
    cpSync('content', content, { recursive: true });
    const report = importNotes({ notesDir: 'blogmd', postsDir: join(content, 'posts'), write: true });
    const added = report.filter(row => row.status === 'created').length;
    console.log('临时预览新增 %d 篇草稿，保留 %d 篇已有文章。修改后请重启预览。', added, report.length - added);
    await runHugo(['server', '--bind', '127.0.0.1', '--port', '1314', '--baseURL', 'http://localhost:1314/', '--contentDir', content,
      '--buildDrafts', '--buildFuture', '--renderToMemory', '--watch=false', '--noBuildLock']);
  } finally {
    rmSync(snapshot, { recursive: true, force: true, maxRetries: 3 });
  }
} else {
  await runHugo(args);
}
