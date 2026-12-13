// Only the initial login GET changes. The provider handshake, callback, session and data APIs stay in the existing worker.
import studio from './index.js';
export * from './index.js';
import confirmation from './confirm.html';

export default {
  ...studio,
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/api/login') {
      if (url.searchParams.get('continue') !== 'google') {
        return new Response(confirmation, {headers: {
          'Content-Type':'text/html; charset=utf-8',
          'Cache-Control':'no-store',
          'Referrer-Policy':'same-origin',
          'X-Content-Type-Options':'nosniff',
          'X-Robots-Tag':'noindex, nofollow',
          'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'BACK_HASH'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://accounts.google.com"
        }});
      }
      url.searchParams.delete('continue');
      request = new Request(url, request);
    }
    return studio.fetch(request, env, ctx);
  }
};
