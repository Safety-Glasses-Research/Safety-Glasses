const longDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const links = /\[([^\]]+)\]\(((?:https?:\/)?\/[^\s)]*)\)/g;

export const escapeHtml = text => text.replace(/[&<>"]/g, char => `&#${char.charCodeAt(0)};`);

export const timeTag = ({ date, day }) => `<time datetime="${date}">${longDate.format(day)}</time>`;

export const article = (time, title, body, heading = 'h3') =>
  `<article>\n        ${time}\n        <div>\n          <${heading}>${title}</${heading}>\n          ${body}\n        </div>\n      </article>`;

// Read entries written as "## 2026-01-31 Headline" followed by paragraphs, newest first.
export function readEntries(text, file) {
  const [, ...entries] = ('\n' + text.replaceAll('\r\n', '\n').replace(/<!--[\s\S]*?-->/g, '')).split(/\n## +/);
  return entries.map(entry => {
    const [heading, ...lines] = entry.split('\n');
    const [, date, title] = heading.match(/^(\d{4}-\d{2}-\d{2})[\s:–—-]+(\S.*)$/) ?? [];
    const day = new Date(date);
    if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
      throw new Error(`Start each entry in ${file} with a date and headline, like "## 2026-01-31 Your headline". Found "## ${heading}".`);
    }
    return { date, day, title: title.trim(), text: lines.join('\n').trim() };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

// Split text into paragraphs, "### Subheadings", "- lists" and "![Caption](/assets/image.jpg)" figures.
export function readBlocks(text, file) {
  return text
    .replace(/^###.*$/gm, '\n$&\n')
    .replace(/^(?!- )(.+)\n(?=- )/gm, '$1\n\n')
    .split(/\n\s*\n/).map(block => block.trim()).filter(Boolean)
    .map(block => {
      if (block.startsWith('### ')) return { type: 'heading', text: block.slice(4).trim() };
      if (block.startsWith('- ')) return { type: 'list', items: block.slice(2).split(/\n- /) };
      if (block.startsWith('![')) {
        const [, caption, src] = block.match(/^!\[([^\]]+)\]\((\/[^\s)]+)\)$/) ?? [];
        if (!src) throw new Error(`Write each image in ${file} on its own line, like "![Caption](/assets/blog/photo.jpg)". Found "${block}".`);
        return { type: 'figure', caption, src };
      }
      return { type: 'paragraph', text: block };
    });
}

const inline = text => escapeHtml(text).replace(links, '<a href="$2">$1</a>');

export const renderBlocks = (blocks, heading) => blocks.map(block => {
  if (block.type === 'heading') return `<${heading}>${inline(block.text)}</${heading}>`;
  if (block.type === 'list') return `<ul>${block.items.map(item => `<li>${inline(item)}</li>`).join('')}</ul>`;
  if (block.type === 'figure') {
    return `<figure><img loading="lazy" src="${escapeHtml(block.src)}" alt=""><figcaption>${escapeHtml(block.caption)}</figcaption></figure>`;
  }
  return `<p>${inline(block.text)}</p>`;
}).join('\n          ');

// The opening paragraph as plain text, for listings, page descriptions and the feed.
export const summarize = blocks =>
  (blocks.find(({ type }) => type === 'paragraph')?.text ?? '').replace(links, '$1').replace(/\s+/g, ' ');

export const datedEntries = (text, file) => readEntries(text, file).map(entry =>
  article(timeTag(entry), escapeHtml(entry.title), renderBlocks(readBlocks(entry.text, file), 'h4')));
