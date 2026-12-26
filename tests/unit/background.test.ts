import { beforeEach, describe, expect, it, vi } from "vitest";

const after = vi.fn();
vi.mock("next/server", () => ({ after }));
const { runInBackground } = await import("@/lib/background");

describe("runInBackground", () => {
  beforeEach(() => void after.mockReset());

  it("serverless'da ish tugashini kutish uchun uni after() ga beradi", async () => {
    let done = false;
    runInBackground("ish", new Promise<void>((r) => setTimeout(r, 5)).then(() => void (done = true)));
    await after.mock.calls[0][0];
    expect(done).toBe(true);
  });

  it("so'rovdan tashqarida ham ishlaydi, xato jarayonni to'xtatmaydi", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    after.mockImplementation(() => {
      throw new Error("outside a request scope");
    });
    expect(() => runInBackground("ish", Promise.reject(new Error("x")))).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
    expect(log).toHaveBeenCalledWith("ish:", expect.any(Error));
  });
});
