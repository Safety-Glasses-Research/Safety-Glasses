import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'node:path';
import { mediaType } from './media.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const escapeHtml = text => text.replace(/[&<>"]/g, char => `&#${char.charCodeAt(0)};`);
const longDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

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

const article = (time, title, body) =>
  `<article>\n        ${time}\n        <div>\n          <h3>${title}</h3>\n          ${body}\n        </div>\n      </article>`;

export function newsArticles(text) {
  const [, ...entries] = ('\n' + text.replaceAll('\r\n', '\n').replace(/<!--[\s\S]*?-->/g, '')).split(/\n## +/);
  return entries.map(entry => {
    const [heading, ...lines] = entry.split('\n');
    const [, date, title] = heading.match(/^(\d{4}-\d{2}-\d{2})[\s:–—-]+(\S.*)$/) ?? [];
    const day = new Date(date);
    if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
      throw new Error(`Start each update in sections/news.md with a date and headline, like "## 2026-01-31 Your headline". Found "## ${heading}".`);
    }
    const body = lines.join('\n').split(/\n\s*\n/).map(paragraph => paragraph.trim()).filter(Boolean)
      .map(paragraph => `<p>${escapeHtml(paragraph).replace(/\[([^\]]+)\]\(((?:https?:\/)?\/[^\s)]*)\)/g, '<a href="$2">$1</a>')}</p>`);
    return {
      date,
      html: article(`<time datetime="${date}">${longDate.format(day)}</time>`, escapeHtml(title.trim()), body.join('\n          ')),
    };
  }).sort((a, b) => b.date.localeCompare(a.date)).map(({ html }) => html);
}

function fillSection(home, id, content) {
  if (content) return home.replace(`<!-- ${id} -->`, () => content);
  return home.replace(new RegExp(`\\n\\s*<section [^>]*id="${id}"[\\s\\S]*?</section>`), '');
}

// Empty sections explain how to fill them in the local preview and are left out of the published site.
export function fillHome(home, { images, news }, preview = false) {
  const tiles = galleryTiles(images);
  const articles = newsArticles(news);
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
