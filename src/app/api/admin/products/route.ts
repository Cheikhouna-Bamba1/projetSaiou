import { NextRequest, NextResponse } from "next/server";
import { authAdapter } from "@/lib/adapters/auth";
import {
  adjustVariantStock,
  exportProductsCsv,
  importProductsCsv,
  setProductPublished,
  upsertAdminProduct,
  type UpsertProductInput,
} from "@/lib/services/admin-service";

export async function GET(req: NextRequest) {
  try {
    await authAdapter.requireRole(["admin", "gestionnaire"]);
    if (req.nextUrl.searchParams.get("format") === "csv") {
      const csv = exportProductsCsv();
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="dakar-dress-produits.csv"',
        },
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Accès refusé";
    return NextResponse.json({ ok: false, error: message }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await authAdapter.requireRole(["admin", "gestionnaire"]);
    const body = (await req.json()) as UpsertProductInput;
    const product = upsertAdminProduct(body);
    return NextResponse.json({ ok: true, product });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur produit";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await authAdapter.requireRole(["admin", "gestionnaire"]);
    const body = (await req.json()) as {
      productId?: string;
      published?: boolean;
      variantId?: string;
      stock?: number;
      note?: string;
    };
    if (body.productId && typeof body.published === "boolean") {
      const product = setProductPublished(body.productId, body.published);
      return NextResponse.json({ ok: true, product });
    }
    if (!body.variantId || typeof body.stock !== "number") {
      return NextResponse.json({ ok: false, error: "variantId et stock requis" }, { status: 400 });
    }
    const variant = adjustVariantStock(body.variantId, body.stock, body.note);
    return NextResponse.json({ ok: true, variant });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur stock";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    await authAdapter.requireRole(["admin", "gestionnaire"]);
    const body = (await req.json()) as { csvText?: string };
    const result = importProductsCsv(body.csvText ?? "");
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur import CSV";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
