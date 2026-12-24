export const categories = ['Electronics', '3D printing', 'Software', 'Woodworking', 'Other'];
export const licenses = ['MIT', 'Apache-2.0', 'GPL-3.0-or-later', 'CERN-OHL-S-2.0', 'CERN-OHL-W-2.0', 'CERN-OHL-P-2.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'CC0-1.0'];

export const examples = [
  { id: 'example-split', title: 'The Split Board', category: 'Electronics', description: 'A split mechanical keyboard built around replaceable parts.', example: true },
  { id: 'example-soil', title: 'Little Field Sensor', category: 'Electronics', description: 'A pocket-sized meter for checking soil moisture on the windowsill.', example: true },
  { id: 'example-jig', title: 'Modular Bench Jig', category: '3D printing', description: 'A printable fixture for lining up the pieces of a small assembly.', example: true },
];

const projectFields = 'id, title, maker, category, license, description, source, image, price, checkout';
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

function boundedText(value, label, limit) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed || trimmed.length > limit) throw new Error(`${label} must be between 1 and ${limit} characters.`);
  return trimmed;
}

function httpsUrl(value, label, required = false) {
  if (!value && !required) return null;
  const url = URL.parse(boundedText(value, label, 500));
  if (!url || url.protocol !== 'https:' || url.username || url.password) {
    throw new Error(`${label} must be a public HTTPS link.`);
  }
  return url.href;
}

function validate(input) {
  if (!input || typeof input !== 'object') throw new Error('Enter your project details.');
  if (!categories.includes(input.category)) throw new Error('Choose a project category.');
  if (!licenses.includes(input.license)) throw new Error('Choose an open license.');
  if (input.confirmed !== 'on') throw new Error('Confirm that you have permission to share the project.');

  const priceText = input.price?.toString().trim() ?? '';
  const price = priceText ? Math.round(Number(priceText) * 100) : null;
  if (priceText && (!/^\d+(?:\.\d{1,2})?$/.test(priceText) || price < 1 || price > 10_000_000)) {
    throw new Error('Enter a USD price between $0.01 and $100,000.');
  }
  const checkout = httpsUrl(input.checkout, 'Checkout URL', price !== null);
  if (checkout && price === null) throw new Error('Enter a price for the checkout link.');

  return {
    id: crypto.randomUUID(),
    title: boundedText(input.title, 'Project name', 80),
    maker: boundedText(input.maker, 'Maker name', 60),
    category: input.category,
    license: input.license,
    description: boundedText(input.description, 'Description', 600),
    source: httpsUrl(input.source, 'Source URL', true),
    image: httpsUrl(input.image, 'Cover image URL'),
    price,
    checkout,
  };
}

async function readSubmission(request, maxBytes = 8192) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Enter your details.');
  const decoder = new TextDecoder();
  let body = '';
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new Error('The submission is too large.');
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

function validateInquiry(input) {
  const name = boundedText(input?.name, 'Name', 100);
  const email = boundedText(input.email, 'Email', 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  if (!['General', 'Research', 'Products', 'Consulting'].includes(input.topic)) {
    throw new Error('Choose an inquiry topic.');
  }
  return { name, email, topic: input.topic, message: boundedText(input.message, 'Message', 2000) };
}

export async function api(request, database) {
  const url = new URL(request.url);
  if (url.pathname === '/api/options' && request.method === 'GET') {
    return json({ categories, licenses, examples });
  }
  if (!database) return json({ error: 'Storage is temporarily unavailable.' }, 503);
  if (url.pathname.startsWith('/api/projects/') && request.method === 'GET') {
    const id = url.pathname.slice('/api/projects/'.length);
    const project = examples.find(example => example.id === id) ??
      await database.prepare(`SELECT ${projectFields} FROM projects WHERE id = ?`).bind(id).first();
    return project ? json(project) : json({ error: 'Project not found.' }, 404);
  }
  const inquiry = url.pathname === '/api/inquiries';
  if (!inquiry && url.pathname !== '/api/projects') return json({ error: 'Page not found.' }, 404);

  if (!inquiry && request.method === 'GET') {
    const category = url.searchParams.get('category') ?? '';
    const search = (url.searchParams.get('q') ?? '').trim().slice(0, 100).toLowerCase();
    const offset = Number(url.searchParams.get('offset') ?? 0);
    if (category && !categories.includes(category)) return json({ error: 'Unknown category.' }, 400);
    if (!Number.isSafeInteger(offset) || offset < 0) return json({ error: 'Invalid page.' }, 400);

    const pageSize = 24;
    const { results } = await database.prepare(`
      SELECT ${projectFields} FROM projects
      WHERE (? = '' OR category = ?)
        AND (? = '' OR instr(lower(title || ' ' || maker || ' ' || description || ' ' || category), ?) > 0)
      ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
    `).bind(category, category, search, search, pageSize + 1, offset).all();

    return json({ projects: results.slice(0, pageSize), more: results.length > pageSize });
  }

  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) {
    return json({ error: 'Please use the form on Safety Glasses.' }, 403);
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') {
    return json({ error: 'Expected a JSON submission.' }, 415);
  }

  let submission;
  try {
    submission = inquiry
      ? validateInquiry(await readSubmission(request, 16384))
      : validate(await readSubmission(request));
  } catch (error) {
    return json({ error: error instanceof SyntaxError ? 'Enter valid details.' : error.message }, 400);
  }

  if (inquiry) {
    const { name, email, topic, message } = submission;
    await database.prepare(`
      INSERT INTO inquiries (id, name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?)
    `).bind(crypto.randomUUID(), name, email, topic, message, Date.now()).run();
    return json({ received: true }, 201);
  }

  const project = submission;
  await database.prepare(`
    INSERT INTO projects (${projectFields}, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    project.id, project.title, project.maker, project.category, project.license,
    project.description, project.source, project.image, project.price, project.checkout, Date.now()
  ).run();
  return json(project, 201);
}
