import { NextRequest, NextResponse } from "next/server";
import { handleMcpRpc, type JsonRpcRequest } from "@/lib/services/mcp-service";

export async function POST(req: NextRequest) {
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
