import http from 'node:http';

/**
 * Prototype Reference Status Server (Non-Production)
 *
 * Security & Credibility Note:
 * This prototype intentionally does NOT accept, store, or proxy raw OAuth bearer
 * tokens from an unauthenticated browser client, nor does it connect to private
 * Swiggy production APIs. Any live integration requires a proper server-side
 * OAuth 2.1 authorization flow and authenticated backend session management.
 */

const PORT = Number(process.env.PORT || 8787);

const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/api/mcp/status' && req.method === 'GET') {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        ok: true,
        mode: 'simulated-prototype',
        liveIntegrationEnabled: false,
        message:
          'Swiggy SideQuest runs on local illustrative prototype data. Live Swiggy API calls are disabled without a proper server-side OAuth implementation.',
      }),
    );
    return;
  }

  res.writeHead(501);
  res.end(
    JSON.stringify({
      ok: false,
      mode: 'simulated-prototype',
      error:
        'Live upstream API forwarding is disabled in this competition prototype.',
    }),
  );
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(
    `[Swiggy SideQuest Prototype Status Stub] listening on http://127.0.0.1:${PORT} (simulated mode)`,
  );
});
