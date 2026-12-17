import React, { useState } from 'react';
import { Plug, Terminal, X } from 'lucide-react';
import { McpTraceEntry } from '../types';

interface McpDrawerProps {
  open: boolean;
  onClose: () => void;
  traces: McpTraceEntry[];
  mcpToken: string;
  onSaveToken: (token: string) => void;
}

export const McpDrawer: React.FC<McpDrawerProps> = ({
  open,
  onClose,
  traces,
  mcpToken,
  onSaveToken,
}) => {
  const [draftToken, setDraftToken] = useState(mcpToken);
  const [pingResult, setPingResult] = useState<string | null>(null);

  if (!open) return null;

  async function testBridge() {
    setPingResult('Checking local MCP bridge on http://localhost:8787...');
    try {
      const resp = await fetch('/api/mcp/status');
      const data = await resp.json();
      setPingResult(
        data.ok
          ? `Bridge online! Endpoints: ${Object.values(data.endpoints).join(', ')}`
          : 'Bridge responded with error.',
      );
    } catch {
      setPingResult(
        'Local bridge not running (normal in standalone Demo Mode). Run `npm run mcp-bridge` to proxy live Swiggy MCP calls.',
      );
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-[#121316] p-6 text-neutral-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-neutral-800 pb-4">
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-[#FC8019]" />
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Swiggy MCP Live Protocol Inspector
              </h3>
              <p className="text-xs text-neutral-400">
                Streamable HTTP · mcp.swiggy.com/food & /dineout
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Optional Live Token Box */}
        <div className="mb-4 rounded-xl border border-neutral-800 bg-neutral-900/90 p-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-neutral-200">
              <Plug className="h-3.5 w-3.5 text-emerald-400" />
              Optional Live Swiggy OAuth 2.1 Bearer Token
            </span>
            <button
              type="button"
              onClick={testBridge}
              className="text-[11px] font-bold text-[#FC8019] hover:underline"
            >
              Ping local bridge
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={draftToken}
              onChange={(e) => setDraftToken(e.target.value)}
              placeholder="Paste Swiggy Builders Club OAuth token (optional)"
              className="flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-white placeholder:text-neutral-500 focus:border-[#FC8019] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onSaveToken(draftToken)}
              className="rounded-lg bg-[#FC8019] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#E8700E]"
            >
              Save
            </button>
          </div>
          {pingResult && <p className="mt-2 text-[11px] text-neutral-400">{pingResult}</p>}
        </div>

        {/* Tool Call Trace List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
            Recent MCP JSON-RPC Calls ({traces.length})
          </div>
          {traces.map((t) => (
            <div
              key={t.id}
              className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 font-mono text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#FC8019]">{t.tool}</span>
                <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-emerald-400">
                  {t.status} · {t.latencyMs}ms
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-violet-300">{t.server}</div>
              <div className="mt-1.5 break-all rounded bg-neutral-950 p-2 text-[11px] text-neutral-400">
                {t.args}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
