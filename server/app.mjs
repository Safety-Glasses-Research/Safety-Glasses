import { market } from './market.mjs';

const headers = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export async function respond(request, database, assets) {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith('/api/')) {
    try {
      return await market(request, database);
    } catch (error) {
      console.error('Project storage request failed', error);
      return Response.json({ error: 'Project storage is temporarily unavailable.' }, { status: 503 });
    }
  }

  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
  const asset = await assets(pathname === '/' ? '/index.html' : pathname);
  if (!asset) return new Response('Page not found', { status: 404 });
  return new Response(request.method === 'HEAD' ? null : asset.body, {
    headers: { ...headers, 'Content-Type': asset.type },
  });
}
