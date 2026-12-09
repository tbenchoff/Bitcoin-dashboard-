const origin = 'https://tbenchoff.github.io';
const api = 'https://external-api.kalshi.com/trade-api/v2/markets?series_ticker=KXBTC15M&status=open&limit=100';

export default {
  async fetch(request) {
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Cache-Control': 'no-store',
    };
    const reply = (data, status = 200) => Response.json(data, { status, headers });
    if (new URL(request.url).pathname !== '/') return reply({ error: 'Not found' }, 404);
    if (request.method !== 'GET') return reply({ error: 'GET only' }, 405);
    try {
      const upstream = await fetch(api, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (!upstream.ok) return reply({ error: 'Kalshi HTTP ' + upstream.status }, 502);
      const { markets } = await upstream.json();
      if (!Array.isArray(markets)) throw new Error('Invalid market list');
      const now = Date.now();
      const market = markets
        .filter(m => Date.parse(m.open_time) <= now && Date.parse(m.close_time) > now)
        .sort((a, b) => Date.parse(a.close_time) - Date.parse(b.close_time))[0];
      return reply({ market: market ? {
        ticker: market.ticker,
        title: market.title,
        close_time: market.close_time,
        yes_ask_dollars: market.yes_ask_dollars,
        no_ask_dollars: market.no_ask_dollars,
        floor_strike: market.floor_strike,
      } : null });
    } catch {
      return reply({ error: 'Kalshi market data unavailable' }, 502);
    }
  },
};
