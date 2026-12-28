import { readFileSync } from 'node:fs';
import { escapeHtml } from './entries.mjs';
import { feed, postList, postSection, readPosts } from './posts.mjs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// Each tab's content lives in sections/<slug>.html and shares the homepage's header, footer and dialogs.
export const sections = {
  research: {
    title: 'Research',
    description: 'Explore how we study physical intelligence, robotics, hardware, and artificial intelligence at Safety Glasses.',
  },
  projects: {
    title: 'Projects',
    topic: 'Products',
    description: 'Request pricing and availability for robotics research and prototyping hardware from Safety Glasses.',
  },
  consulting: {
    title: 'Consulting',
    description: 'Get help choosing sensors, prototyping robotic systems, and running AI models on devices from Safety Glasses.',
  },
  blog: {
    title: 'Blog',
    topic: 'General',
    description: 'Read posts from Safety Glasses, a research lab for physical intelligence, robotics, hardware, and artificial intelligence.',
  },
};

// Put a page's own content, title and description into the homepage's shell.
const fillShell = (home, { title, description, content }) => home
  .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(title)} — Safety Glasses</title>`)
  .replace(/<meta name="description" [^>]*>/, () => `<meta name="description" content="${escapeHtml(description)}">`)
  .replace(/<main [\s\S]*?<\/main>/, () => `<main id="main" class="standalone">\n    ${content}\n  </main>`);

export function postPages(home, posts) {
  return Object.fromEntries(posts.map(post => [post.path, fillShell(home, {
    title: post.title,
    description: post.summary || sections.blog.description,
    content: postSection(post),
  }).replace('href="/blog"', 'href="/blog" aria-current="true"')]));
}

export const feedXml = () => feed({ posts: readPosts(read('sections/blog.md')), news: read('sections/news.md') });

export function sectionPages(home) {
  const posts = readPosts(read('sections/blog.md'));
  const pages = postPages(home, posts);
  for (const [slug, { title, description, topic = title }] of Object.entries(sections)) {
    const section = read(`sections/${slug}.html`).trim().replaceAll('\n', '\n    ')
      .replace('<!-- posts -->', () => postList(posts));

    pages['/' + slug] = fillShell(home, { title, description, content: section })
      .replace(`href="/${slug}"`, `href="/${slug}" aria-current="page"`)
      .replaceAll('data-contact="General"', `data-contact="${topic}"`);
  }
  return pages;
}
