import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table';
import { gfmTable } from 'micromark-extension-gfm-table';

export function parseMarkdown(markdown = '') {
  return fromMarkdown(markdown, { extensions: [gfmTable()], mdastExtensions: [gfmTableFromMarkdown()] });
}

export function markdownIssues(markdown = '') {
  const issues = [];
  const codeRanges = [];
  function report(offset, reason) {
    const line = markdown.slice(0, offset).split(/\r\n?|\n/).length;
    issues.push({ line, reason });
  }
  function visit(node, base = 0) {
    const start = base + node.position.start.offset;
    const end = base + node.position.end.offset;
    if (node.type === 'code' || node.type === 'inlineCode') {
      codeRanges.push({ start, end });
    }
    if (node.type === 'html') {
      const comment = /^<!--[\s\S]*?-->/.exec(node.value);
      if (comment) {
        const tail = node.value.slice(comment[0].length);
        if (tail.trim()) visit(parseMarkdown(tail), start + comment[0].length);
        return;
      }
      if (start >= 2 && /^\{\{<br\s*>\}\}$/.test(markdown.slice(start - 2, end + 2))) return;
      report(start, '原始 HTML 不会在 Hugo 正文中显示，请改用 Markdown。表格内换行用 {{< br >}}。');
    }
    node.children?.forEach(child => visit(child, base));
  }
  visit(parseMarkdown(markdown));
  for (const match of markdown.matchAll(/\{\{[<%]\s*\/?br\b(?:\s*[>%]\}\})?/g)) {
    if (codeRanges.some(range => range.start <= match.index && match.index < range.end)) {
      report(match.index, 'Hugo 也会执行代码示例中的换行短代码。要展示 {{< br >}}，请写成 {{</* br */>}}。');
    } else if (!/^\{\{<\s*br\s*>\}\}$/.test(match[0])) {
      report(match.index, '换行短代码只能写成 {{< br >}}，不能带参数或使用百分号形式。');
    }
  }
  return issues.sort((first, second) => first.line - second.line);
}

export function validatePost({ data }) {
  const issues = markdownIssues(data.body);
  if (issues.length) {
    return { body: issues.slice(0, 3).map(issue => `正文第 ${issue.line} 行：${issue.reason}`) };
  }
}
