/**
 * TeleGames — Micro-Proxy Privado en Cloudflare Workers
 * -----------------------------------------------------
 * Resuelve definitivamente el bloqueo CORS de SteamGridDB (reenviando la cabecera
 * Authorization: Bearer) y permite consultar tiempos estimados de HowLongToBeat.
 *
 * Plan Gratuito de Cloudflare: Hasta 100.000 peticiones/día sin coste.
 */

const ALLOWED_HOSTS = new Set([
  'www.steamgriddb.com',
  'steamgriddb.com',
  'howlongtobeat.com',
  'www.howlongtobeat.com'
]);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
  'Access-Control-Max-Age': '86400'
};

export default {
  async fetch(request) {
    // 1. Responder preflight CORS del navegador
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const reqUrl = new URL(request.url);

    // Endpoint de salud para el botón "Probar Conexión" en TeleGames
    if (reqUrl.searchParams.get('ping') === '1') {
      return jsonResponse({
        ok: true,
        service: 'TeleGames Cloudflare Micro-Proxy',
        timestamp: new Date().toISOString()
      });
    }

    // Ruta especial opcional: Consulta rápida a HowLongToBeat (?hltb=Nombre+del+Juego)
    const hltbQuery = reqUrl.searchParams.get('hltb');
    if (hltbQuery) {
      return handleHltbSearch(hltbQuery);
    }

    // Ruta principal: Proxy seguro hacia SteamGridDB (?url=https://www.steamgriddb.com/api/v2/...)
    const targetParam = reqUrl.searchParams.get('url');
    if (!targetParam) {
      return jsonResponse({ ok: false, error: 'Falta parámetro ?url= o ?ping=1' }, 400);
    }

    let targetUrl;
    try {
      targetUrl = new URL(targetParam);
    } catch {
      return jsonResponse({ ok: false, error: 'URL de destino inválida' }, 400);
    }

    if (!ALLOWED_HOSTS.has(targetUrl.hostname)) {
      return jsonResponse({ ok: false, error: 'Dominio no permitido por seguridad' }, 403);
    }

    const forwardHeaders = new Headers();
    const authHeader = request.headers.get('Authorization');
    if (authHeader) {
      forwardHeaders.set('Authorization', authHeader);
    }
    forwardHeaders.set('Accept', 'application/json');
    forwardHeaders.set('User-Agent', 'TeleGames-ClientProxy/2.0');

    try {
      const upstream = await fetch(targetUrl.toString(), {
        method: request.method,
        headers: forwardHeaders
      });

      const responseHeaders = new Headers(CORS_HEADERS);
      responseHeaders.set(
        'Content-Type',
        upstream.headers.get('Content-Type') || 'application/json; charset=utf-8'
      );

      return new Response(upstream.body, {
        status: upstream.status,
        headers: responseHeaders
      });
    } catch (err) {
      return jsonResponse({ ok: false, error: String(err) }, 502);
    }
  }
};

async function handleHltbSearch(gameTitle) {
  try {
    const searchTerms = gameTitle
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const payload = {
      searchType: 'games',
      searchTerms,
      searchPage: 1,
      size: 1,
      searchOptions: {
        games: {
          userId: 0,
          platform: '',
          sortCategory: 'popular',
          rangeCategory: 'main',
          rangeTime: { min: null, max: null },
          gameplay: { perspective: '', flow: '', genre: '', difficulty: '' },
          rangeYear: { min: '', max: '' },
          modifier: ''
        },
        users: { sortCategory: 'postcount' },
        lists: { sortCategory: 'follows' },
        filter: '',
        sort: 0,
        randomizer: 0
      },
      useCache: true
    };

    // Intentar descubrir endpoint dinámico de búsqueda en HLTB o usar /api/search
    let apiPath = '/api/search';
    try {
      const homeResp = await fetch('https://howlongtobeat.com/', {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
      });
      const html = await homeResp.text();
      const scriptMatch = html.match(/src="(\/_next\/static\/chunks\/pages\/_app-[^"]+\.js)"/);
      if (scriptMatch) {
        const jsResp = await fetch(`https://howlongtobeat.com${scriptMatch[1]}`);
        const jsText = await jsResp.text();
        const endpointMatch = jsText.match(/fetch\s*\(\s*["'](\/api\/[a-zA-Z0-9_/]+)["']/);
        if (endpointMatch && endpointMatch[1]) {
          apiPath = endpointMatch[1];
        }
      }
    } catch {
      // Fallback silencioso a /api/search
    }

    const resp = await fetch(`https://howlongtobeat.com${apiPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://howlongtobeat.com',
        'Referer': 'https://howlongtobeat.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      return jsonResponse({ ok: false, status: resp.status }, 200);
    }

    const data = await resp.json();
    const hit = data && Array.isArray(data.data) && data.data[0];
    if (!hit) {
      return jsonResponse({ ok: false, notFound: true }, 200);
    }

    const toHours = (sec) => (sec && sec > 0 ? Math.round((sec / 3600) * 10) / 10 : null);

    return jsonResponse({
      ok: true,
      hltbId: hit.game_id,
      name: hit.game_name,
      main: toHours(hit.comp_main),
      extra: toHours(hit.comp_plus),
      completionist: toHours(hit.comp_100)
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) }, 200);
  }
}

function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8'
    }
  });
}
