import CMS from '@sveltia/cms';
import { registerBlogEditor } from './preview.js';
import previewStyle from './preview.css?inline';

registerBlogEditor(CMS, previewStyle);
CMS.init();
