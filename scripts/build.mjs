import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homePage } from './home.mjs';
import { mediaType } from './media.mjs';
import { feedXml, sectionPages } from './pages.mjs';

const assets = Object.fromEntries(
  readdirSync('public', { recursive: true }).filter(mediaType).map(file => [
    '/' + file,
    { base64: readFileSync(join('public', file)).toString('base64'), type: mediaType(file) },
  ])
);

const home = homePage();
for (const [route, html] of Object.entries({ '/index.html': home, ...sectionPages(home) })) {
  assets[route] = { base64: Buffer.from(html).toString('base64'), type: mediaType('index.html') };
}
assets['/feed.xml'] = { base64: Buffer.from(feedXml()).toString('base64'), type: mediaType('feed.xml') };

const market = readFileSync('server/market.mjs', 'utf8').replaceAll(/^export /gm, '');
const app = readFileSync('server/app.mjs', 'utf8').replace(/^import.*\n/, '').replaceAll(/^export /gm, '');

mkdirSync('dist/server', { recursive: true });
mkdirSync('dist/.openai', { recursive: true });
cpSync('.openai/hosting.json', 'dist/.openai/hosting.json');
cpSync('drizzle', 'dist/drizzle', { recursive: true });
writeFileSync('dist/server/index.js', `${market}\n${app}
const assets = ${JSON.stringify(assets)};
export default {
  fetch(request, env) {
    return respond(request, env.DB, pathname => {
      if (!Object.hasOwn(assets, pathname)) return null;
      const { base64, type } = assets[pathname];
      return { body: Uint8Array.from(atob(base64), char => char.charCodeAt(0)), type };
    });
  }
};
`);
console.log(`Packaged ${Object.keys(assets).length} assets in dist/server/index.js`);
