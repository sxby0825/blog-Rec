import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: false,
  logLevel: 'warn',
  plugins: [{
    name: 'cms-bundle-checksums',
    writeBundle(_, bundle) {
      // 只记录打包器实际生成的文件，清单保留在发布目录外。
      const hashes = Object.entries(bundle).map(([file, output]) => {
        const data = output.type === 'chunk' ? output.code : output.source;
        return [file, createHash('sha256').update(data).digest('hex')];
      });
      mkdirSync('.tools', { recursive: true });
      writeFileSync('.tools/cms-bundle.json', JSON.stringify(Object.fromEntries(hashes)));
    },
  }],
  build: {
    outDir: '../static/admin/cms',
    emptyOutDir: true,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 4500,
    rolldownOptions: {
      input: 'main.js',
      output: { entryFileNames: 'editor.js' },
    },
  },
});
