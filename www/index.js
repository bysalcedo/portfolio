// 301 de www.bysalcedo.com al apex, con la misma ruta y query.
export default {
  async fetch(request) {
    const url = new URL(request.url);
    return new Response(null, {
      status: 301,
      headers: {
        Location: `https://bysalcedo.com${url.pathname}${url.search}`,
        'Strict-Transport-Security': 'max-age=31536000',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  },
};
