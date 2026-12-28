import { article, escapeHtml, readBlocks, readEntries, renderBlocks, summarize, timeTag } from './entries.mjs';

// Citations and the feed need full addresses, so they point at the published site.
export const siteUrl = 'https://safety-glasses-research.github.io/Safety-Glasses/';

const file = 'sections/blog.md';
const resources = ['Paper', 'Code', 'Data'];

const slugify = title => title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// A post can open with "By:", "Paper:", "Code:" and "Data:" lines directly below its heading.
function readDetails(text) {
  const details = {};
  const lines = text.split('\n');
  for (let match; (match = lines[0]?.match(/^(By|Paper|Code|Data):\s*(.*)$/i)); lines.shift()) {
    const name = match[1][0].toUpperCase() + match[1].slice(1).toLowerCase();
    const value = match[2].trim();
    if (resources.includes(name) && !/^(https?:\/)?\/\S+$/.test(value)) {
      throw new Error(`Give "${name}:" in ${file} a link, like "${name}: https://example.com". Found "${lines[0]}".`);
    }
    if (value) details[name] = value;
  }
  return { details, body: lines.join('\n') };
}

export function readPosts(text) {
  const posts = readEntries(text, file).map(entry => {
    const { details, body } = readDetails(entry.text);
    const blocks = readBlocks(body, file);
    return {
      ...entry,
      path: ['/blog/' + entry.date, slugify(entry.title)].filter(Boolean).join('-'),
      authors: (details.By ?? '').split(/,|\band\b/).map(name => name.trim()).filter(Boolean),
      resources: resources.filter(name => details[name]).map(name => ({ name, url: details[name] })),
      blocks,
      summary: summarize(blocks),
      image: blocks.find(({ type }) => type === 'figure')?.src,
    };
  });
  const repeated = posts.find((post, index) => posts.findIndex(({ path }) => path === post.path) !== index);
  if (repeated) throw new Error(`Two posts in ${file} share the date and title "${repeated.date} ${repeated.title}". Change one of them.`);
  return posts;
}

export const postList = posts => posts.map(post => article(
  timeTag(post),
  `<a href="${post.path}">${escapeHtml(post.title)}</a>`,
  post.summary && `<p>${escapeHtml(post.summary)}</p>`,
  'h2',
)).join('\n      ') || '<p class="lede">No posts yet. Check back soon.</p>';

export const postCards = posts => posts.map(post => `<a class="card" href="${post.path}">
          ${post.image ? `<img loading="lazy" src="${escapeHtml(post.image)}" alt="">` : ''}
          ${timeTag(post)}
          <h3>${escapeHtml(post.title)}</h3>
          <p>${escapeHtml(post.summary)}</p>
        </a>`).join('\n        ');

export function bibtex({ date, day, title, authors, path }) {
  const escape = text => text.replace(/[\\{}]/g, '').replace(/[&%$#_]/g, '\\$&');
  const month = day.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toLowerCase();
  return `@misc{safetyglasses${date.replaceAll('-', '')},
  title = {{${escape(title)}}},
  author = {${authors.map(escape).join(' and ') || '{Safety Glasses}'}},
  year = {${date.slice(0, 4)}},
  month = ${month},
  url = {${siteUrl}${path.slice(1)}/}
}`;
}

export function postSection(post) {
  const links = post.resources.map(({ name, url }) =>
    `<a class="button button-small button-dark" href="${escapeHtml(url)}">${name}</a>`);
  return `<article class="post wrap" aria-labelledby="post-title">
      <a class="back" href="/blog">All posts</a>
      <h1 id="post-title">${escapeHtml(post.title)}</h1>
      <p class="byline">${timeTag(post)}${post.authors.length ? ` · ${escapeHtml(post.authors.join(', '))}` : ''}</p>
      <div class="actions">
        ${[...links,
          '<button class="button button-small button-outline" type="button" data-copy>Copy link</button>',
          '<a class="button button-small button-outline" href="#cite">Cite</a>'].join('\n        ')}
      </div>
      <div class="prose">
          ${renderBlocks(post.blocks, 'h2')}
      </div>
      <section class="cite" id="cite" aria-labelledby="cite-title">
        <h2 id="cite-title">Cite this post</h2>
        <pre id="bibtex">${escapeHtml(bibtex(post))}</pre>
        <button class="button button-small button-outline" type="button" data-copy="#bibtex">Copy BibTeX</button>
      </section>
    </article>`;
}

export function feed({ posts, news }) {
  const updates = readEntries(news, 'sections/news.md').map(entry => ({
    ...entry,
    summary: summarize(readBlocks(entry.text, 'sections/news.md')),
    url: `${siteUrl}#news`,
  }));
  const items = [...posts.map(post => ({ ...post, url: `${siteUrl}${post.path.slice(1)}/` })), ...updates]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(({ date, day, title, summary, url }) => `    <item>
      <title>${escapeHtml(title)}</title>
      <link>${url}</link>
      <guid isPermaLink="false">${date} ${escapeHtml(title)}</guid>
      <pubDate>${day.toUTCString()}</pubDate>
      <description>${escapeHtml(summary)}</description>
    </item>\n`);
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Safety Glasses</title>
    <link>${siteUrl}</link>
    <description>News and posts from Safety Glasses, a research lab for physical intelligence, robotics, hardware, and AI.</description>
    <atom:link href="${siteUrl}feed.xml" rel="self" type="application/rss+xml"/>
${items.join('')}  </channel>
</rss>
`;
}
