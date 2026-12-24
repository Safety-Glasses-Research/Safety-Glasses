// Render the same sections for direct visits and homepage previews.
const sections = {
  research: {
    title: 'Research',
    description: 'Explore how we study physical intelligence, robotics, hardware, and artificial intelligence at Safety Glasses.',
  },
  products: {
    title: 'Products',
    description: 'Request pricing and availability for robotics research and prototyping hardware from Safety Glasses.',
  },
};

export function sectionPages(home) {
  const pages = {};
  for (const [slug, { title, description }] of Object.entries(sections)) {
    const pattern = new RegExp(`<section [^>]*id="${slug}"[^>]*>[\\s\\S]*?</section>`);
    const [section] = home.match(pattern) ?? [];
    if (!section) throw new Error(`Missing homepage section: ${slug}`);

    const content = section
      .replace('<h2 ', '<h1 ').replace('</h2>', '</h1>')
      .replace('loading="lazy"', 'fetchpriority="high"')
      .replace('<details>', '<details open>');

    pages['/' + slug] = home
      .replace(/<title>.*?<\/title>/, `<title>${title} — Safety Glasses</title>`)
      .replace(/<meta name="description" [^>]*>/, `<meta name="description" content="${description}">`)
      .replace(/<main [\s\S]*?<\/main>/, `<main id="main" class="standalone">\n    ${content}\n  </main>`)
      .replace(`href="/${slug}"`, `href="/${slug}" aria-current="page"`)
      .replaceAll('data-contact="General"', `data-contact="${title}"`);
  }
  return pages;
}
