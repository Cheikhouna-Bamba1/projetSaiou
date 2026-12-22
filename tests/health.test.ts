import { afterEach, describe, expect, it, vi } from "vitest";

const execute = vi.fn();
vi.mock("@/db", () => ({ db: { execute } }));
vi.mock("next/server", () => ({ connection: async () => {} }));

const { GET } = await import("@/app/api/health/route");

afterEach(() => {
  execute.mockReset();
  vi.useRealTimers();
});

describe("/api/health (#382)", () => {
  it("HEALTH-1 répond 200 { ok: true } quand la base répond", async () => {
    execute.mockResolvedValue({ rows: [{ "?column?": 1 }] });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("HEALTH-2 répond 503 { ok: false } sans détail interne si la base échoue", async () => {
    execute.mockRejectedValue(
      new Error("password authentication failed for user app_rw"),
    );
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.text()).toBe('{"ok":false}');
  });

  it("HEALTH-3 répond 503 après 2 s si la base ne répond pas", async () => {
    vi.useFakeTimers();
    execute.mockReturnValue(new Promise(() => {}));
    const pending = GET();
    await vi.advanceTimersByTimeAsync(1999);
    let settled = false;
    void pending.then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).status).toBe(503);
  });
});
