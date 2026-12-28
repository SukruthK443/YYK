import { handleInquiryPost } from './inquiry-handler.js';
import { handleApiRequest } from './announcements-handler.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/inquiry') {
      if (request.method === 'POST') {
        return handleInquiryPost(request, env);
      }
      return new Response('Method Not Allowed', { status: 405 });
    }

    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env, url);
    }

    // Secret admin page: block search engine indexing and caching
    if (url.pathname === '/kendra-desk' || url.pathname === '/kendra-desk.html') {
      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      headers.set('X-Robots-Tag', 'noindex, nofollow');
      headers.set('Cache-Control', 'no-store');
      headers.set('Referrer-Policy', 'no-referrer');
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers
      });
    }

    return env.ASSETS.fetch(request);
  }
};
