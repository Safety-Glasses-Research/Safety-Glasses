import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { respond } from '../server/app.mjs';
import { homePage } from './home.mjs';
import { mediaType } from './media.mjs';
import { feedXml, sectionPages, sections } from './pages.mjs';

const root = resolve(import.meta.dirname, '../public');
const databasePath = process.env.OPENBENCH_DB ?? resolve(import.meta.dirname, '../data/openbench.sqlite');
mkdirSync(resolve(databasePath, '..'), { recursive: true });
const sqlite = new DatabaseSync(databasePath);
sqlite.exec(readFileSync(new URL('../drizzle/0000_projects.sql', import.meta.url), 'utf8'));
sqlite.exec(readFileSync(new URL('../drizzle/0001_inquiries.sql', import.meta.url), 'utf8'));
const database = {
  prepare(sql) {
    const statement = sqlite.prepare(sql);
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
};

const port = Number(process.env.PORT ?? '4173');
const server = createServer(async (incoming, outgoing) => {
  try {
    const origin = `http://${incoming.headers.host ?? `127.0.0.1:${port}`}`;
    const body = ['GET', 'HEAD'].includes(incoming.method) ? undefined : Readable.toWeb(incoming);
    const request = new Request(new URL(incoming.url, origin), {
      method: incoming.method, headers: incoming.headers, body, duplex: 'half',
    });
    const response = await respond(request, database, (pathname) => {
      const isHome = pathname === '/index.html';
      if (isHome || Object.hasOwn(sections, pathname.slice(1)) || pathname.startsWith('/blog/')) {
        const home = homePage({ preview: true });
        const body = isHome ? home : sectionPages(home)[pathname];
        return body ? { body, type: mediaType('index.html') } : null;
      }
      if (pathname === '/feed.xml') return { body: feedXml(), type: mediaType(pathname) };
      const path = resolve(root, `.${pathname}`);
      const type = mediaType(path);
      if (!path.startsWith(root + sep) || !type) return null;
      try {
        return { body: readFileSync(path), type };
      } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
      }
    });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) {
      Readable.fromWeb(response.body).pipe(outgoing);
    } else {
      outgoing.end();
    }
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(error.message);
  }
});
server.listen(port, '127.0.0.1', () => console.log(`Safety Glasses is running at http://127.0.0.1:${server.address().port}`));
