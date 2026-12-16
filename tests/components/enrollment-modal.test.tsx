// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import uz from "@/messages/uz.json";
import ru from "@/messages/ru.json";
import { EnrollmentModal } from "@/components/enrollment-modal";
import type { GroupView } from "@/lib/data";

const group = (id: string, name: string, ageRange: string, min: number, max: number): GroupView => ({
  id,
  slug: id,
  name,
  ageRange,
  minAgeMonths: min,
  maxAgeMonths: max,
  description: "",
  monthlyFee: 3_600_000,
  feeLabel: "3 600 000 so‘m",
  capacity: 12,
  availableSpots: 3,
  features: [],
});

const groups = [group("junior", "Kichik guruh", "3 – 4", 36, 47), group("middle", "O‘rta guruh", "4 – 5", 48, 59)];

const birthDateMonthsAgo = (months: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().slice(0, 10);
};

async function renderModal(locale: "uz" | "ru" = "uz", props: Partial<Parameters<typeof EnrollmentModal>[0]> = {}) {
  const onClose = vi.fn();
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "uz" ? uz : ru}>
      <EnrollmentModal open groups={groups} onClose={onClose} {...props} />
    </NextIntlClientProvider>,
  );
  // Modal ochilgach fokus birinchi maydonga o'tadi — yozishdan oldin shuni kutamiz
  const firstField = screen.getByLabelText(locale === "uz" ? uz.form.parentName : ru.form.parentName);
  await waitFor(() => expect(document.activeElement).toBe(firstField));
  return { onClose, user: userEvent.setup() };
}

describe("EnrollmentModal", () => {
  it("bo'sh forma yuborilsa, xatolarni tanlangan tilda ko'rsatadi", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const { user } = await renderModal("ru");
    await user.click(screen.getByRole("button", { name: "Отправить заявку" }));

    expect(await screen.findAllByText("Заполните это поле")).toHaveLength(3);
    expect(screen.getByText("Введите номер в формате +998 XX XXX XX XX")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("telefonni maska bilan formatlaydi", async () => {
    const { user } = await renderModal();
    const phone = screen.getByLabelText("Telefon raqami") as HTMLInputElement;
    await user.type(phone, "901234567");
    expect(phone.value).toBe("+998 90 123 45 67");
  });

  it("tug'ilgan sanaga qarab guruhni avtomatik tanlaydi", async () => {
    const { user } = await renderModal();
    await user.type(screen.getByLabelText("Tug‘ilgan sanasi"), birthDateMonthsAgo(50));
    const select = screen.getByLabelText("Guruh") as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("middle"));
    expect(screen.getByText("Yoshiga mos guruh avtomatik tanlandi")).toBeTruthy();
  });

  it("arizani yuboradi va ariza raqamini ko'rsatadi", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ticketNumber: "SK-1007" }), { status: 201 }));
    const { user } = await renderModal("uz", { initialType: "TOUR" });

    await user.type(screen.getByLabelText("Ota-onaning F.I.Sh"), "Karimova Dilnoza");
    await user.type(screen.getByLabelText("Telefon raqami"), "901234567");
    await user.type(screen.getByLabelText("Farzandingiz ismi"), "Amir");
    await user.type(screen.getByLabelText("Tug‘ilgan sanasi"), birthDateMonthsAgo(40));
    await user.click(screen.getByRole("button", { name: "Arizani yuborish" }));

    expect(await screen.findByText("#SK-1007")).toBeTruthy();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/leads");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      type: "TOUR",
      parentName: "Karimova Dilnoza",
      phone: "+998 90 123 45 67",
      childName: "Amir",
      groupId: "junior",
      locale: "uz",
      website: "",
    });
  });

  it("server xatosida xabar ko'rsatadi", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 429 }));
    const { user } = await renderModal();
    await user.type(screen.getByLabelText("Ota-onaning F.I.Sh"), "Karimova Dilnoza");
    await user.type(screen.getByLabelText("Telefon raqami"), "901234567");
    await user.type(screen.getByLabelText("Farzandingiz ismi"), "Amir");
    await user.type(screen.getByLabelText("Tug‘ilgan sanasi"), birthDateMonthsAgo(40));
    await user.click(screen.getByRole("button", { name: "Arizani yuborish" }));

    expect((await screen.findByRole("alert")).textContent).toBe(uz.form.errors.rateLimit);
  });

  it("Esc bosilganda yopiladi", async () => {
    const { user, onClose } = await renderModal();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
