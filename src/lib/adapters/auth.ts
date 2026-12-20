import type { AdminRole, AdminUser } from "@/lib/domain/types";

export interface AdminSession {
  user: AdminUser;
  mode: "standalone" | "better-auth";
}

export interface AuthAdapter {
  getCurrentAdminSession(): Promise<AdminSession | null>;
  requireRole(allowed: AdminRole[]): Promise<AdminSession>;
}

const standaloneAdmin: AdminUser = {
  id: "adm-standalone-1",
  email: "admin@dakardress.local",
  name: "Ahmadou Bamba Diop (Mode autonome)",
  role: "admin",
  active: true,
  twoFactorEnabled: true,
};

/**
 * Decoupled auth adapter: allows building #389 and admin screens (#369-#372, #395)
 * before Better Auth (#368) is wired in.
 */
export class StandaloneAuthAdapter implements AuthAdapter {
  async getCurrentAdminSession(): Promise<AdminSession | null> {
    return { user: standaloneAdmin, mode: "standalone" };
  }

  async requireRole(allowed: AdminRole[]): Promise<AdminSession> {
    const session = await this.getCurrentAdminSession();
    if (!session || !session.user.active || !allowed.includes(session.user.role)) {
      throw new Error("Accès administrateur refusé");
    }
    return session;
  }
}

export const authAdapter: AuthAdapter = new StandaloneAuthAdapter();
