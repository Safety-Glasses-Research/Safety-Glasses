import { readFileSync } from 'node:fs';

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
};

export function sectionPages(home) {
  const pages = {};
  for (const [slug, { title, description, topic = title }] of Object.entries(sections)) {
    const section = readFileSync(new URL(`../sections/${slug}.html`, import.meta.url), 'utf8')
      .trim().replaceAll('\n', '\n    ');

    pages['/' + slug] = home
      .replace(/<title>.*?<\/title>/, `<title>${title} — Safety Glasses</title>`)
      .replace(/<meta name="description" [^>]*>/, `<meta name="description" content="${description}">`)
      .replace(/<main [\s\S]*?<\/main>/, `<main id="main" class="standalone">\n    ${section}\n  </main>`)
      .replace(`href="/${slug}"`, `href="/${slug}" aria-current="page"`)
      .replaceAll('data-contact="General"', `data-contact="${topic}"`);
  }
  return pages;
}
