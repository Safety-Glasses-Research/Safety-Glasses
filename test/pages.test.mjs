import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = 'https://safety-glasses-research.github.io/Safety-Glasses/';
const output = 'dist/pages';

test('GitHub Pages links and assets resolve under the repository path', () => {
  for (const route of ['', 'research/', 'products/']) {
    const html = readFileSync(join(output, route, 'index.html'), 'utf8');
    for (const [, link] of html.matchAll(/(?:href|src|data-catalog)="([^"]+)"/g)) {
      if (/^(https:|mailto:)/.test(link)) continue;
      const url = new URL(link, root + route);
      assert.ok(url.href.startsWith(root), url.href);
      const file = url.pathname.slice(new URL(root).pathname.length);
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
