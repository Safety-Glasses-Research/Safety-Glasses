import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { examples } from '../server/market.mjs';
import { homePage } from './home.mjs';
import { feedXml, sectionPages } from './pages.mjs';

const output = 'dist/pages';
const email = 'safetyglasses.research@gmail.com';
const home = homePage();
const sections = sectionPages(home);

// Keep the Worker, database and hosting configuration out of the Pages artifact.
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const file of ['assets', 'styles.css', 'app.js', 'shared-project.js']) {
  cpSync(join('public', file), join(output, file), { recursive: true });
}
writeFileSync(join(output, 'projects.json'), JSON.stringify(examples));
writeFileSync(join(output, 'feed.xml'), feedXml());

for (const [route, page] of Object.entries({ '/': home, ...sections })) {
  const root = route === '/' ? './' : '../'.repeat(route.split('/').length - 1);
  const html = page
    .replace('action="/api/inquiries"', `action="mailto:${email}"`)
    .replace('<p class="status" role="status"></p>',
      `<p class="status">Send your draft in your email app, or email <a href="mailto:${email}">${email}</a> directly.</p>`)
    .replace('Send inquiry</button>', 'Open email draft</button>')
    .replace('id="project-dialog"', 'id="project-dialog" data-catalog="/projects.json"')
    .replace(/(href|src|data-catalog)="\/(?!\/)([^"#]*)/g, (_, attribute, path) =>
      `${attribute}="${root}${path}${Object.hasOwn(sections, '/' + path) ? '/' : ''}`);

  const directory = join(output, route);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'index.html'), html);
}
