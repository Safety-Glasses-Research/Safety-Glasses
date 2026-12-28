import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { datedEntries } from '../scripts/entries.mjs';
import { fillHome } from '../scripts/home.mjs';
import { blogPosts } from '../scripts/pages.mjs';

const root = 'https://safety-glasses-research.github.io/Safety-Glasses/';
const output = 'dist/pages';

test('GitHub Pages links and assets resolve under the repository path', () => {
  for (const route of ['', 'research/', 'projects/', 'consulting/', 'blog/']) {
    const html = readFileSync(join(output, route, 'index.html'), 'utf8');
    for (const [, link] of html.matchAll(/(?:href|src|data-catalog)="([^"]+)"/g)) {
      if (/^(https:|mailto:)/.test(link)) continue;
      const url = new URL(link, root + route);
      assert.ok(url.href.startsWith(root), url.href);
      const file = decodeURIComponent(url.pathname.slice(new URL(root).pathname.length));
      assert.ok(existsSync(join(output, file, url.pathname.endsWith('/') ? 'index.html' : '')), url.href);
    }
    assert.match(html, /action="mailto:safetyglasses\.research@gmail\.com"/);
    assert.match(html, /Open email draft/);
    assert.doesNotMatch(html, /\/api\//);
    if (route) assert.ok(html.includes(`href="../${route}" aria-current="page"`));
  }
  const catalog = JSON.parse(readFileSync(join(output, 'projects.json'), 'utf8'));
  assert.ok(catalog.some(project => project.id === 'example-split'));
});

const source = readFileSync('public/index.html', 'utf8');

test('the gallery shows every image in its folder in file name order', () => {
  const images = ['10-arm.png', '.gitkeep', 'notes.txt', '2-Lab & "bench" $& 1.JPG', 'phone.heic'];
  const page = fillHome(source, { images, news: '' });
  const tiles = page.match(/<img [^>]*src="\/assets\/gallery\/[^>]*>/g);
  assert.equal(tiles.length, 2);
  assert.ok(tiles[0].includes('src="/assets/gallery/2-Lab%20%26%20%22bench%22%20%24%26%201.JPG" alt="Lab &#38; &#34;bench&#34; $&#38; 1"'));
  assert.ok(tiles[1].includes('alt="Arm"'));
});

test('news shows the newest update first with escaped text and links', () => {
  const news = `<!-- ## 2020-01-01 Example -->
## 2026-01-31 First <hop>
One paragraph.

See [the paper](https://example.com/a?b=1&c=2) or [our research](/research).

## 2026-02-01: Second
`;
  const [latest, earlier, ...others] = datedEntries(news, 'sections/news.md');
  assert.equal(others.length, 0);
  assert.ok(latest.includes('<time datetime="2026-02-01">February 1, 2026</time>') && latest.includes('<h3>Second</h3>'));
  assert.ok(earlier.includes('<h3>First &#60;hop&#62;</h3>') && earlier.includes('<p>One paragraph.</p>'));
  assert.ok(earlier.includes('<a href="https://example.com/a?b=1&#38;c=2">the paper</a> or <a href="/research">our research</a>.'));
  for (const heading of ['No date', '2026-02-30 Impossible', '2026-01-31']) {
    assert.throws(() => datedEntries(`## ${heading}\n`, 'sections/news.md'), /sections\/news\.md/);
  }
});

test('gallery and news follow About, and appear empty only in the local preview', () => {
  const empty = { images: ['.gitkeep'], news: '' };
  const published = fillHome(source, empty);
  assert.doesNotMatch(published, /id="gallery"|id="news"/);
  assert.match(published, /id="about"/);
  const preview = fillHome(source, empty, true);
  assert.match(preview, /id="about"[\s\S]*id="gallery"[\s\S]*public\/assets\/gallery[\s\S]*id="news"[\s\S]*sections\/news\.md/);
});

test('the blog lists posts under page-level headings and has a message while empty', () => {
  assert.match(blogPosts('<!-- instructions -->'), /^<p class="lede">/);
  const posts = blogPosts('## 2026-01-31 Older\nText.\n\n## 2026-02-01 Newer\nText.\n');
  assert.match(posts, /<h2>Newer<\/h2>[\s\S]*<h2>Older<\/h2>/);
  assert.throws(() => blogPosts('## Undated\n'), /sections\/blog\.md/);
});
