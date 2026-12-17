import http from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const PORT = Number(process.env.PORT || 8787);
const ENDPOINTS = {
  food: 'https://mcp.swiggy.com/food',
  dineout: 'https://mcp.swiggy.com/dineout',
};

async function callSwiggyMcp(serverKey, toolName, args, bearerToken) {
  const url = ENDPOINTS[serverKey];
  if (!url) throw new Error(`Unknown server: ${serverKey}`);

  const transport = new StreamableHTTPClientTransport(new URL(url), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${bearerToken}`,
      },
    },
  });

  const client = new Client({
    name: 'swiggy-sidequest-prototype',
    version: '1.0.0',
  });

  await client.connect(transport);
  try {
    const result = await client.callTool({
      name: toolName,
      arguments: args || {},
    });
    return result;
  } finally {
    await client.close();
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/api/mcp/status' && req.method === 'GET') {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        ok: true,
        bridge: 'Swiggy SideQuest MCP Bridge',
        endpoints: ENDPOINTS,
        hasEnvToken: Boolean(process.env.SWIGGY_MCP_TOKEN),
      }),
    );
    return;
  }

  if (req.url === '/api/mcp/call' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', async () => {
      try {
        const { server: serverKey, tool, arguments: toolArgs, token } = JSON.parse(body || '{}');
        const bearer = token || process.env.SWIGGY_MCP_TOKEN;
        if (!bearer) {
          res.writeHead(401);
          res.end(
            JSON.stringify({
              ok: false,
              error: 'Missing Swiggy MCP OAuth Bearer token. Use Demo Mode or pass a valid token.',
            }),
          );
          return;
        }
        const data = await callSwiggyMcp(serverKey, tool, toolArgs, bearer);
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, data }));
      } catch (err) {
        res.writeHead(502);
        res.end(JSON.stringify({ ok: false, error: err?.message || 'MCP call failed' }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ ok: false, error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`[Swiggy SideQuest MCP Bridge] listening on http://localhost:${PORT}`);
});
