import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { after, test } from 'node:test';
import worker from '../dist/server/index.js';

const database = new DatabaseSync(':memory:');
database.exec(readFileSync(new URL('../drizzle/0000_projects.sql', import.meta.url), 'utf8'));
database.exec(readFileSync(new URL('../drizzle/0001_inquiries.sql', import.meta.url), 'utf8'));
after(() => database.close());
const env = {
  DB: {
    prepare(sql) {
      const statement = database.prepare(sql);
      return {
        bind(...values) {
          return {
            all: () => ({ results: statement.all(...values) }),
            first: () => statement.get(...values),
            run: () => statement.run(...values),
          };
        },
      };
    },
  },
};
const origin = 'https://safety-glasses.example';
const fetchSite = (route, options) => worker.fetch(new Request(origin + route, options), env);
const submit = (project, from = origin) => fetchSite('/api/projects', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: from },
  body: JSON.stringify(project),
});
const listing = {
  title: 'Clever Clamp',
  maker: 'Ada',
  category: '3D printing',
  license: 'CERN-OHL-S-2.0',
  description: 'A printable desktop clamp for holding parts.',
  source: 'https://example.com/open-files',
  price: '25.50',
  checkout: 'https://example.com/buy',
  confirmed: 'on',
};

test('serves the launch page, brand mark, and script from the Worker', async () => {
  const page = await (await fetchSite('/')).text();
  assert.match(page, /<title>Safety Glasses/);
  assert.match(page, /Physical Intelligence Research Lab/);
  assert.doesNotMatch(page, /Post a project/);
  assert.ok(page.includes('href="/#about"') && page.includes('id="about"'));
  for (const [, path] of page.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)) {
    assert.equal((await fetchSite(path)).status, 200, path);
  }
  const mark = '/assets/safety-glasses-mark.svg';
  const icon = page.match(/rel="icon" href="([^"]+)"/)[1];
  assert.ok(page.includes(`<img src="${mark}"`));
  const logo = await fetchSite(mark);
  assert.equal(logo.headers.get('Content-Type'), 'image/svg+xml');
  const favicon = await (await fetchSite(icon)).text();
  assert.match(favicon, /<rect [^>]*fill="#fff"/);
  assert.deepEqual(favicon.match(/<path [^>]*>/g), (await logo.text()).match(/<path [^>]*>/g));
  assert.equal((await fetchSite('/app.js')).headers.get('Content-Type'), 'text/javascript; charset=utf-8');
});

test('research, projects, consulting and blog appear only on their own pages', async () => {
  const home = await (await fetchSite('/')).text();
  for (const [title, linkCount, topic = title] of [['Research', 2], ['Projects', 2, 'Products'], ['Consulting', 1], ['Blog', 1, 'General']]) {
    const slug = title.toLowerCase();
    const links = home.match(new RegExp(`<a [^>]*href="/${slug}"[^>]*>`, 'g'));
    assert.ok(links.length >= linkCount);
    for (const link of links) assert.doesNotMatch(link, /target=/);
    assert.ok(!home.includes(`#${slug}"`) && !home.includes(`id="${slug}"`));
    const response = await fetchSite('/' + slug);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('Content-Type'), /^text\/html/);
    const page = await response.text();
    assert.ok(page.includes(`<title>${title} — Safety Glasses</title>`));
    assert.ok(page.includes(`<h1 id="${slug}-title">${title}.</h1>`));
    assert.ok(page.includes(`href="/${slug}" aria-current="page"`));
    assert.ok(page.includes(`<button class="button button-small button-outline" type="button" data-contact="${topic}">`));
    assert.doesNotMatch(page, /id="hero-title"|id="about"/);
    for (const other of ['research', 'projects', 'consulting', 'blog']) {
      assert.equal(page.includes(` id="${other}"`), other === slug);
    }
    for (const [, path] of page.matchAll(/src="(\/assets\/[^"]+)"/g)) {
      assert.equal((await fetchSite(path)).status, 200, path);
    }
    assert.equal((await fetchSite('/' + slug, { method: 'HEAD' })).body, null);
  }
  assert.match(await (await fetchSite('/projects')).text(), /id="open-source"/);
  const research = await (await fetchSite('/research')).text();
  for (const topic of ['Physical intelligence', 'Robotics', 'Hardware', 'Artificial intelligence']) {
    assert.ok(research.includes(`<summary>${topic}</summary>`));
  }
});

const inquire = (input, from = origin) => fetchSite('/api/inquiries', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: from },
  body: JSON.stringify(input),
});
const inquiry = { name: ' Ada ', email: 'ada@example.com', topic: 'Products', message: 'Request for a quote' };

test('stores inquiries privately and never lists them as projects', async () => {
  for (const topic of ['General', 'Research', 'Products', 'Consulting']) {
    const result = await inquire({ ...inquiry, topic });
    assert.equal(result.status, 201);
    assert.deepEqual(await result.json(), { received: true });
    const saved = database.prepare('SELECT name, email, message FROM inquiries WHERE topic = ?').get(topic);
    assert.deepEqual({ ...saved }, { name: 'Ada', email: inquiry.email, message: inquiry.message });
  }
  assert.equal((await fetchSite('/api/inquiries')).status, 405);
  assert.equal((await fetchSite('/api/inquiries/1')).status, 404);
  const search = await (await fetchSite('/api/projects?q=quote')).json();
  assert.deepEqual(search.projects, []);
});

test('rejects invalid, oversized and cross-origin inquiries', async () => {
  for (const fields of [{ name: '' }, { email: 'invalid' }, { topic: 'Admin' },
    { message: ' ' }, { message: 'x'.repeat(2001) }, { extra: 'x'.repeat(17000) }]) {
    assert.equal((await inquire({ ...inquiry, ...fields })).status, 400);
  }
  assert.equal((await inquire(inquiry, 'https://other.example')).status, 403);
  assert.equal((await fetchSite('/api/inquiries', { method: 'POST', body: '{}' })).status, 415);
});

test('stores a paid listing, supports search and category filters, and resolves its share link', async () => {
  const reply = await submit(listing);
  assert.equal(reply.status, 201);
  const created = await reply.json();
  assert.equal(created.price, 2550);
  assert.equal(created.source, listing.source);
  assert.equal(created.checkout, listing.checkout);

  const matches = await (await fetchSite('/api/projects?category=3D+printing&q=CLAMP')).json();
  assert.deepEqual(matches.projects.map(project => project.id), [created.id]);
  const filtered = await (await fetchSite('/api/projects?category=Electronics&q=clamp')).json();
  assert.deepEqual(filtered.projects, []);
  const shared = await (await fetchSite(`/api/projects/${created.id}`)).json();
  assert.deepEqual(shared, created);
});

test('supports a free listing and requires a public source URL, license and paired paid checkout', async () => {
  const free = { ...listing, title: 'Free Clamp', price: '', checkout: '' };
  const reply = await submit(free);
  assert.equal(reply.status, 201);
  assert.equal((await reply.json()).price, null);
  assert.equal((await submit({ ...free, source: '' })).status, 400);
  assert.equal((await submit({ ...free, source: 'http://example.com/' })).status, 400);
  assert.equal((await submit({ ...free, license: 'proprietary' })).status, 400);
  assert.equal((await submit({ ...listing, checkout: '' })).status, 400);
  assert.equal((await submit(listing, 'https://other.example')).status, 403);
});
