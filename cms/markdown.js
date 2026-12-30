import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table';
import { gfmTable } from 'micromark-extension-gfm-table';

export function parseMarkdown(markdown = '') {
  return fromMarkdown(markdown, { extensions: [gfmTable()], mdastExtensions: [gfmTableFromMarkdown()] });
}

export function markdownIssues(markdown = '') {
  const issues = [];
  function visit(node) {
    if (node.type === 'html' && node.value.replace(/<!--[\s\S]*?-->/g, '').trim()) {
      issues.push({ line: node.position.start.line, reason: '原始 HTML 不会在 Hugo 正文中显示，请改用 Markdown；表格内换行用 {{< br >}}。' });
    }
    if (node.type === 'text') {
      for (const match of node.value.matchAll(/\{\{[<%]\s*br\b[\s\S]*?[>%]\}\}/g)) {
        if (!/^\{\{<\s*br\s*>\}\}$/.test(match[0])) {
          issues.push({ line: node.position.start.line, reason: '换行短代码只能写成 {{< br >}}，不能带参数或使用百分号形式。' });
        }
      }
    }
    node.children?.forEach(visit);
  }
  visit(parseMarkdown(markdown));
  return issues.sort((first, second) => first.line - second.line);
}

export function validatePost({ data }) {
  const issues = markdownIssues(data.body);
  if (issues.length) {
    return { body: issues.slice(0, 3).map(issue => `正文第 ${issue.line} 行：${issue.reason}`) };
  }
}
