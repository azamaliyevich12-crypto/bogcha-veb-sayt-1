import { beforeEach, describe, expect, it, vi } from "vitest";

const createLead = vi.fn();
vi.mock("@/lib/leads", () => ({ createLead }));

const { POST } = await import("@/app/api/leads/route");

let ip = 0;
const request = (body: unknown) =>
  new Request("http://localhost/api/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": `10.0.0.${++ip}` },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const birthDate = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 4);
  return d.toISOString().slice(0, 10);
})();

const valid = {
  type: "TOUR",
  childFullName: "Karimov Amir",
  phone: "+998 90 123 45 67",
  address: "Yunusobod tumani, 4-mavze",
  parentName: "Dilnoza",
  childGender: "BOY",
  childBirthDate: birthDate,
  locale: "ru",
};

describe("POST /api/leads", () => {
  beforeEach(() => {
    createLead.mockReset();
    createLead.mockResolvedValue({ ticketNumber: "SK-1042" });
  });

  it("arizani saqlaydi va ariza raqamini qaytaradi", async () => {
    const res = await POST(request(valid));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ticketNumber: "SK-1042" });
    expect(createLead).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "TOUR",
        childFullName: "Karimov Amir",
        address: "Yunusobod tumani, 4-mavze",
        preferredLanguage: "RU",
        source: "WEBSITE_FORM",
        childGender: "BOY",
        parentName: "Dilnoza",
        childBirthDate: new Date(birthDate),
      }),
    );
  });

  it("noto'g'ri ma'lumotda 400 va maydon xatolarini qaytaradi", async () => {
    const res = await POST(request({ ...valid, phone: "123" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("validation");
    expect(body.fields.phone).toEqual(["phone"]);
    expect(createLead).not.toHaveBeenCalled();
  });

  it("JSON bo'lmagan so'rovni rad etadi", async () => {
    const res = await POST(request("not json"));
    expect(res.status).toBe(400);
  });

  it("bot-tuzoq to'ldirilgan so'rovni saqlamaydi", async () => {
    const res = await POST(request({ ...valid, website: "http://spam" }));
    expect(res.status).toBe(400);
    expect(createLead).not.toHaveBeenCalled();
  });

  it("baza xatosida 500 qaytaradi", async () => {
    createLead.mockRejectedValueOnce(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await POST(request(valid));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "generic" });
  });

  it("bir IP'dan 10 daqiqada 5 tadan ortiq ariza qabul qilmaydi", async () => {
    const same = () =>
      new Request("http://localhost/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "192.168.1.1" },
        body: JSON.stringify(valid),
      });
    for (let i = 0; i < 5; i++) expect((await POST(same())).status).toBe(201);
    const res = await POST(same());
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "rateLimit" });
  });
});
