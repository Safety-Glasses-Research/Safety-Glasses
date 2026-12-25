import { api } from './market.mjs';

const headers = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export async function respond(request, database, assets) {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith('/api/')) {
    try {
      return await api(request, database);
    } catch (error) {
      console.error('Storage request failed', error);
      return Response.json({ error: 'Storage is temporarily unavailable.' }, { status: 503 });
    }
  }

  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
  let path;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return new Response('Page not found', { status: 404 });
  }
  const asset = await assets(path === '/' ? '/index.html' : path);
  if (!asset) return new Response('Page not found', { status: 404 });
  return new Response(request.method === 'HEAD' ? null : asset.body, {
    headers: { ...headers, 'Content-Type': asset.type },
  });
}
