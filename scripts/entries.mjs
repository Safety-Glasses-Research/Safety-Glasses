const longDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

export const escapeHtml = text => text.replace(/[&<>"]/g, char => `&#${char.charCodeAt(0)};`);

export const article = (time, title, body, heading = 'h3') =>
  `<article>\n        ${time}\n        <div>\n          <${heading}>${title}</${heading}>\n          ${body}\n        </div>\n      </article>`;

// Read entries written as "## 2026-01-31 Headline" followed by paragraphs, newest first.
export function datedEntries(text, file, headingTag) {
  const [, ...entries] = ('\n' + text.replaceAll('\r\n', '\n').replace(/<!--[\s\S]*?-->/g, '')).split(/\n## +/);
  return entries.map(entry => {
    const [heading, ...lines] = entry.split('\n');
    const [, date, title] = heading.match(/^(\d{4}-\d{2}-\d{2})[\s:–—-]+(\S.*)$/) ?? [];
    const day = new Date(date);
    if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
      throw new Error(`Start each entry in ${file} with a date and headline, like "## 2026-01-31 Your headline". Found "## ${heading}".`);
    }
    const body = lines.join('\n').split(/\n\s*\n/).map(paragraph => paragraph.trim()).filter(Boolean)
      .map(paragraph => `<p>${escapeHtml(paragraph).replace(/\[([^\]]+)\]\(((?:https?:\/)?\/[^\s)]*)\)/g, '<a href="$2">$1</a>')}</p>`);
    return {
      date,
      html: article(`<time datetime="${date}">${longDate.format(day)}</time>`, escapeHtml(title.trim()), body.join('\n          '), headingTag),
    };
  }).sort((a, b) => b.date.localeCompare(a.date)).map(({ html }) => html);
}
