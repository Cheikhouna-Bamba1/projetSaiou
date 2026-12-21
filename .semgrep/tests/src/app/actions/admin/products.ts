// Cas de test de dakar-admin-action-requires-admin (semgrep --test).
"use server";
import { requireAdmin } from "@/lib/auth";

// ruleid: dakar-admin-action-requires-admin
export async function deleteProduct(id: string) {
  return id;
}

// ok: dakar-admin-action-requires-admin
export async function publishProduct(id: string) {
  await requireAdmin();
  return id;
}

// ok: dakar-admin-action-requires-admin
export async function updateStock(id: string, qty: number) {
  const session = await requireAdmin("stock");
  return { id, qty, session };
}

// ruleid: dakar-admin-action-requires-admin
export const archiveProduct = async (id: string) => {
  return id;
};
