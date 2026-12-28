import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { datedEntries } from '../scripts/entries.mjs';
import { fillHome } from '../scripts/home.mjs';
import { postPages } from '../scripts/pages.mjs';
import { bibtex, feed, postList, readPosts } from '../scripts/posts.mjs';

const root = 'https://safety-glasses-research.github.io/Safety-Glasses/';
const output = 'dist/pages';

test('GitHub Pages links and assets resolve under the repository path', () => {
  const routes = readdirSync(output, { recursive: true }).filter(file => file.endsWith('index.html'))
    .map(file => file === 'index.html' ? '' : dirname(file) + '/');
  for (const route of ['', 'research/', 'projects/', 'consulting/', 'blog/']) assert.ok(routes.includes(route), route);
  for (const route of routes) {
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
    if (route && !route.startsWith('blog/2')) assert.ok(html.includes(`href="../${route}" aria-current="page"`));
  }
  assert.match(readFileSync(join(output, 'index.html'), 'utf8'), /href="\.\/research\/#robotics"/);
  assert.match(readFileSync(join(output, 'research/index.html'), 'utf8'), /<details id="robotics"/);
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

const blog = `## 2026-01-31 Older
Text.

## 2026-02-01 A robot’s "50% $& <grip>"
By: Ada One, Grace Two and Alan Three
Paper: https://example.com/p?a=1&b=2
Code: /projects

Opening with [a link](https://example.com).

### What we did
Steps:
- First
- Second

![A gripper](/assets/photos/gripper.jpg)
`;

test('the blog lists linked summaries and has a message while empty', () => {
  assert.match(postList(readPosts('<!-- instructions -->')), /^<p class="lede">/);
  const list = postList(readPosts(blog));
  assert.match(list, /<h2><a href="\/blog\/2026-02-01-a-robots-50-grip">[\s\S]*<p>Opening with a link\.<\/p>[\s\S]*2026-01-31-older/);
  assert.doesNotMatch(list, /What we did/);
  for (const text of ['## Undated\n', '## 2026-01-31 Bad link\nPaper: soon\n', '## 2026-01-31 Bad image\n![Photo](photo.jpg)\n', '## 2026-01-31 Same\n## 2026-01-31 Same\n']) {
    assert.throws(() => readPosts(text), /sections\/blog\.md/);
  }
});

test('each post has its own page with authors, resources and a citation', () => {
  const posts = readPosts(blog);
  const pages = postPages(source, posts);
  assert.deepEqual(Object.keys(pages), ['/blog/2026-02-01-a-robots-50-grip', '/blog/2026-01-31-older']);
  const page = pages['/blog/2026-02-01-a-robots-50-grip'];
  assert.ok(page.includes('<title>A robot’s &#34;50% $&#38; &#60;grip&#62;&#34; — Safety Glasses</title>'));
  assert.ok(page.includes('<meta name="description" content="Opening with a link.">'));
  assert.ok(page.includes('Ada One, Grace Two, Alan Three</p>'));
  assert.ok(page.includes('href="https://example.com/p?a=1&#38;b=2">Paper</a>') && page.includes('href="/projects">Code</a>'));
  assert.ok(page.includes('<h2>What we did</h2>') && page.includes('<p>Steps:</p>') && page.includes('<ul><li>First</li><li>Second</li></ul>'));
  assert.ok(page.includes('<figcaption>A gripper</figcaption>'));
  assert.match(page, /href="\/blog" aria-current="true"/);

  const citation = bibtex(posts[0]);
  assert.ok(citation.includes('title = {{A robot’s "50\\% \\$\\& <grip>"}}'));
  assert.ok(citation.includes('author = {Ada One and Grace Two and Alan Three}') && citation.includes('month = feb'));
  assert.ok(citation.includes(`url = {${root}blog/2026-02-01-a-robots-50-grip/}`));
  assert.ok(bibtex(posts[1]).includes('author = {{Safety Glasses}}'));
});

test('the homepage previews the three latest posts and leaves the section out while empty', () => {
  const posts = [1, 2, 3, 4].map(day => `## 2026-01-0${day} Post ${day}\nText.\n`).join('\n');
  const page = fillHome(source, { images: [], news: '', posts });
  assert.match(page, /id="posts"[\s\S]*Post 4[\s\S]*Post 3[\s\S]*Post 2/);
  assert.doesNotMatch(page, /Post 1/);
  assert.doesNotMatch(fillHome(source, { images: [], news: '' }), /id="posts"/);
});

test('the feed combines posts and news with full addresses, newest first', () => {
  const xml = feed({ posts: readPosts(blog), news: '## 2026-02-02 Launch & more\nHello.\n' });
  assert.match(xml, /Launch &#38; more[\s\S]*50%[\s\S]*Older/);
  assert.ok(xml.includes(`<link>${root}blog/2026-01-31-older/</link>`) && xml.includes(`<link>${root}#news</link>`));
  assert.ok(xml.includes('<pubDate>Mon, 02 Feb 2026 00:00:00 GMT</pubDate>'));
});
