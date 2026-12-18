import { defineConfig } from 'vite';

const SITE_TITLE = 'สำหรับมีโช';
const SITE_DESCRIPTION = 'พื้นที่ส่วนตัวสำหรับการรับชมบนมือถือ';

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

export default defineConfig({
  base: '/',
  plugins: [{
    name: 'site-metadata',
    transformIndexHtml(html) {
      return html
        .replaceAll('__SITE_TITLE__', escapeHtml(SITE_TITLE))
        .replaceAll('__SITE_DESCRIPTION__', escapeHtml(SITE_DESCRIPTION));
    },
  }],
});
