// Pie de la pagina: quien la ha servido. En el cluster lo contesta nginx con el pod y el nodo;
// aqui, "cloudflare" y el centro de datos del edge (request.cf.colo, p. ej. MAD).
// _headers no se aplica a las respuestas del Worker: las cabeceras van aqui.
const headers = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/served-by.json') {
      const node = request.cf?.colo ?? 'edge';
      return new Response(JSON.stringify({ pod: 'cloudflare', node }), { headers });
    }
    return env.ASSETS.fetch(request);
  },
};
