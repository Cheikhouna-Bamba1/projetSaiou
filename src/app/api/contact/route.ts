import { NextRequest, NextResponse } from "next/server";
import { createContactMessage } from "@/lib/services/admin-service";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      subject?: string;
      message?: string;
    };

    const entry = createContactMessage({
      name: body.name ?? "",
      phone: body.phone ?? "",
      email: body.email,
      subject: body.subject ?? "Contact boutique",
      message: body.message ?? "",
    });

    return NextResponse.json({ ok: true, contactMessage: entry });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur formulaire contact";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
