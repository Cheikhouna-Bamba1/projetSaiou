import { NextRequest, NextResponse } from "next/server";
import { authAdapter } from "@/lib/adapters/auth";
import {
  addCustomerNote,
  inviteAdminUser,
  markContactMessageProcessed,
  processReturnRequest,
  updateAdminUser,
  updateStoreSettings,
  upsertCategory,
  upsertContentPage,
  upsertDeliveryZone,
  upsertHomeBanner,
  upsertPromoCode,
  upsertSizeGuideRow,
} from "@/lib/services/admin-service";
import type { AdminRole, SizeGuideRow, StoreSettings, Universe } from "@/lib/domain/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as
      | { action: "category"; id?: string; name: string; universe: Universe }
      | { action: "zone"; id?: string; name: string; feeFcfa: number; active?: boolean }
      | { action: "promo"; code: string; discountPercent: number; minSubtotalFcfa: number; active?: boolean }
      | { action: "inviteAdmin"; email: string; name: string; role: AdminRole }
      | { action: "updateAdmin"; userId: string; role?: AdminRole; active?: boolean; resetTwoFactor?: boolean }
      | { action: "processReturn"; returnId: string; status: "approuvee" | "refusee" | "terminee"; restock?: boolean }
      | { action: "contentPage"; slug: string; title: string; body: string }
      | { action: "processContact"; id: string; note?: string }
      | { action: "customerNote"; phone: string; note: string }
      | { action: "banner"; id?: string; title: string; subtitle: string; ctaLabel: string; ctaHref: string; active?: boolean }
      | { action: "settings"; patch: Partial<StoreSettings> }
      | { action: "sizeGuide"; universe: Universe; row: SizeGuideRow };

    if (body.action === "inviteAdmin" || body.action === "updateAdmin") {
      await authAdapter.requireRole(["admin"]);
    } else {
      await authAdapter.requireRole(["admin", "gestionnaire"]);
    }

    switch (body.action) {
      case "category":
        return NextResponse.json({ ok: true, category: upsertCategory(body) });
      case "zone":
        return NextResponse.json({ ok: true, zone: upsertDeliveryZone(body) });
      case "promo":
        return NextResponse.json({ ok: true, promo: upsertPromoCode(body) });
      case "inviteAdmin":
        return NextResponse.json({ ok: true, adminUser: inviteAdminUser(body) });
      case "updateAdmin":
        return NextResponse.json({
          ok: true,
          adminUser: updateAdminUser(body.userId, {
            role: body.role,
            active: body.active,
            resetTwoFactor: body.resetTwoFactor,
          }),
        });
      case "processReturn":
        return NextResponse.json({
          ok: true,
          returnRequest: processReturnRequest(body.returnId, body.status, body.restock),
        });
      case "contentPage":
        return NextResponse.json({ ok: true, contentPage: upsertContentPage(body) });
      case "processContact":
        return NextResponse.json({
          ok: true,
          contactMessage: markContactMessageProcessed(body.id, body.note),
        });
      case "customerNote":
        return NextResponse.json({ ok: true, notes: addCustomerNote(body.phone, body.note) });
      case "banner":
        return NextResponse.json({ ok: true, banner: upsertHomeBanner(body) });
      case "settings":
        return NextResponse.json({ ok: true, settings: updateStoreSettings(body.patch) });
      case "sizeGuide":
        return NextResponse.json({ ok: true, sizeGuide: upsertSizeGuideRow(body) });
      default:
        return NextResponse.json({ ok: false, error: "Action inconnue" }, { status: 400 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur back-office";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
