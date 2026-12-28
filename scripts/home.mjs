import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'node:path';
import { article, datedEntries, escapeHtml } from './entries.mjs';
import { mediaType } from './media.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// "02-hopping-leg.jpg" is captioned "Hopping leg". The number only sets its place in the gallery.
function caption(file) {
  const name = parse(file).name.replace(/^\d+[-_ ]+(?=.)/, '').replace(/[-_]+/g, ' ').trim();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function galleryTiles(files) {
  return files
    .filter(file => !file.startsWith('.') && mediaType(file)?.startsWith('image/'))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map(file => `<button type="button"><img loading="lazy" src="/assets/gallery/${encodeURIComponent(file)}" alt="${escapeHtml(caption(file))}"></button>`);
}

function fillSection(home, id, content) {
  if (content) return home.replace(`<!-- ${id} -->`, () => content);
  return home.replace(new RegExp(`\\n\\s*<section [^>]*id="${id}"[\\s\\S]*?</section>`), '');
}

// Empty sections explain how to fill them in the local preview and are left out of the published site.
export function fillHome(home, { images, news }, preview = false) {
  const tiles = galleryTiles(images);
  const articles = datedEntries(news, 'sections/news.md');
  const gallery = tiles.length
    ? `<div class="tiles">\n        ${tiles.join('\n        ')}\n      </div>`
    : preview && `<p class="lede">Add images to public/assets/gallery, then refresh this page.</p>\n      <div class="tiles">${'<span></span>'.repeat(6)}</div>`;
  const updates = articles.length
    ? articles.join('\n      ')
    : preview && article('<span>Date</span>', 'Your headline', '<p>Add updates to sections/news.md, then refresh this page.</p>');
  return fillSection(fillSection(home, 'gallery', gallery), 'news', updates);
}

export function homePage({ preview = false } = {}) {
  return fillHome(read('public/index.html'), {
    images: readdirSync(new URL('../public/assets/gallery', import.meta.url)),
    news: read('sections/news.md'),
  }, preview);
}
