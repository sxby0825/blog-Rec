import { markdownIssues, validatePost } from './markdown.js';

export function registerBlogEditor(CMS, style) {
  const createElement = CMS.React.createElement;
  CMS.registerEditorComponent({
    id: 'line-break',
    label: '表格内换行',
    type: 'inline',
    pattern: /\{\{<\s*br\s*>\}\}/,
    fromInline: () => ({}),
    toInline: () => '{{< br >}}',
    toPreview: () => createElement('br'),
  });
  CMS.registerValidator({ collection: 'posts', validate: validatePost });
  CMS.registerPreviewStyle(style, { raw: true, collection: 'posts' });
  CMS.registerPreviewTemplate('posts', function PostPreview({ entry, widgetFor }) {
    const field = name => entry.getIn(['data', name]);
    const issues = markdownIssues(field('body'));
    return createElement('article', { className: 'blog-preview' },
      createElement('aside', { className: 'preview-notice' },
        '未保存的编辑即时预览，不代表已发布。打开博客链接看到的是上次成功部署的版本。',
        createElement('small', null, 'Hugo 特有语法、代码高亮和最终排版以本地生产预览或成功部署后的页面为准。')),
      createElement('h1', null, field('title') || '未命名文章'),
      createElement('p', { className: 'preview-meta' },
        [field('date'), field('author')].filter(Boolean).join(' · ')),
      createElement('p', { className: 'preview-meta' }, field('draft')
        ? '草稿：不会进入生产站点；GitHub 保存仍会公开源码及附件。'
        : '非草稿：仍需满足发布时间、过期时间及成功部署条件。'),
      issues.length ? createElement('aside', { className: 'preview-warning', role: 'alert' },
        '保存前需处理：', ...issues.slice(0, 3).map((issue, index) =>
          createElement('p', { key: index }, `正文第 ${issue.line} 行：${issue.reason}`))) : null,
      createElement('div', { className: 'preview-body' }, widgetFor('body')));
  });
}
