import { NextRequest, NextResponse } from "next/server";
import { authAdapter } from "@/lib/adapters/auth";
import { mediaAdapter } from "@/lib/adapters/media";

export async function POST(req: NextRequest) {
  try {
    await authAdapter.requireRole(["admin", "gestionnaire"]);
    const signed = await mediaAdapter.createSignedUpload("dakar-dress/products");
    const body = (await req.json().catch(() => ({}))) as { universe?: string };
    const imageUrl =
      body.universe === "femme"
        ? "/images/placeholder-femme-1.svg"
        : "/images/placeholder-homme-1.svg";

    return NextResponse.json({
      ok: true,
      signed,
      imageUrl,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur upload média";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
