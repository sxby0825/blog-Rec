import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { importNotes } from './notes.mjs';

const args = process.argv.slice(2);
const write = args.includes('--write');
const files = args.filter(arg => arg !== '--write');
try {
  if (files.length > 1 || files.some(f => !/\.md$/i.test(f))) throw new Error('可选参数为 blogmd 中的一个 .md 文件名');
  if (!existsSync('blogmd')) throw new Error('请先在项目根目录创建 blogmd 并放入原稿。');
  const report = importNotes({ notesDir: 'blogmd', postsDir: 'content/posts', write, only: files[0] });
  mkdirSync('.tools', { recursive: true });
  writeFileSync('.tools/import-report.json', JSON.stringify(report, null, 2) + '\n');
  const skipped = report.filter(row => row.status === 'skipped').length;
  console.log('扫描 %d 篇，%s %d 篇，跳过已有目录或同名文章 %d 篇。', report.length, write ? '写入草稿' : '预计新增', report.length - skipped, skipped);
  console.log('其中 %d 篇有本地图片引用，%d 篇可能含 HTML，%d 篇采用文件修改时间。',
    report.filter(r => r.localImages.length).length, report.filter(r => r.htmlToCheck).length, report.filter(r => r.usedFileDate).length);
  console.log('请查看 .tools/import-report.json 核对目标路径和图片。');
} catch (error) {
  console.error('导入失败：' + error.message);
  process.exitCode = 1;
}
