import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { handleMcpRpc, type JsonRpcRequest } from "@/lib/services/mcp-service";

function isMcpAuthorized(req: NextRequest): boolean {
  const expected = process.env.MCP_API_TOKEN?.trim();
  if (!expected) {
    return true;
  }
  const authHeader = req.headers.get("authorization") ?? "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) {
    return false;
  }
  const providedBuf = Buffer.from(match[1].trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export async function POST(req: NextRequest) {
  if (!isMcpAuthorized(req)) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Accès MCP non autorisé" } },
      { status: 401 },
    );
  }

  try {
    const body = (await req.json()) as JsonRpcRequest;
    return NextResponse.json(handleMcpRpc(body));
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON invalide" } },
      { status: 400 },
    );
  }
}
