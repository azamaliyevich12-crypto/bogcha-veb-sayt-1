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
  feeLabel: "3 600 000 sóm",
  capacity: 12,
  availableSpots: 3,
  features: [],
});

const groups = [group("junior", "Kiçik guruh", "3 – 4", 36, 47), group("middle", "Órta guruh", "4 – 5", 48, 59)];
const f = uz.form;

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
  const firstField = screen.getByLabelText(locale === "uz" ? uz.form.childFullName : ru.form.childFullName);
  await waitFor(() => expect(document.activeElement).toBe(firstField));
  return { onClose, user: userEvent.setup() };
}

describe("EnrollmentModal", () => {
  it("bo'sh forma yuborilsa, xatolarni tanlangan tilda ko'rsatadi", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const { user } = await renderModal("ru");
    await user.click(screen.getByRole("button", { name: ru.form.submit }));

    // Majburiy: bola ism-familiyasi, jinsi, tug'ilgan sana, manzil, ota-ona ismi (+ telefon)
    expect(await screen.findAllByText(ru.form.errors.required)).toHaveLength(5);
    expect(screen.getByText(ru.form.errors.phone)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("telefonni maska bilan formatlaydi", async () => {
    const { user } = await renderModal();
    const phone = screen.getByLabelText(f.phone) as HTMLInputElement;
    await user.type(phone, "901234567");
    expect(phone.value).toBe("+998 90 123 45 67");
  });

  it("tug'ilgan sanaga qarab guruhni avtomatik tanlaydi", async () => {
    const { user } = await renderModal();
    await user.type(screen.getByLabelText(f.childBirthDate), birthDateMonthsAgo(50));
    const select = screen.getByLabelText(f.group) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("middle"));
    expect(screen.getByText(f.groupSuggested)).toBeTruthy();
  });

  it("arizani yuboradi va ariza raqamini ko'rsatadi", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ticketNumber: "SK-1007" }), { status: 201 }));
    const { user } = await renderModal("uz", { initialType: "TOUR" });

    await user.type(screen.getByLabelText(f.childFullName), "Karimov Amir");
    await user.click(screen.getByRole("radio", { name: f.genderBoy }));
    await user.type(screen.getByLabelText(f.parentName), "Dilnoza");
    await user.type(screen.getByLabelText(f.phone), "901234567");
    await user.type(screen.getByLabelText(f.address), "Çilonzor tumani, 9-kvartal");
    await user.type(screen.getByLabelText(f.childBirthDate), birthDateMonthsAgo(40));
    await user.click(screen.getByRole("button", { name: f.submit }));

    expect(await screen.findByText("#SK-1007")).toBeTruthy();
    expect(screen.getByText(f.successText)).toBeTruthy();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/leads");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      type: "TOUR",
      childFullName: "Karimov Amir",
      childGender: "BOY",
      parentName: "Dilnoza",
      phone: "+998 90 123 45 67",
      address: "Çilonzor tumani, 9-kvartal",
      groupId: "junior",
      locale: "uz",
      website: "",
    });
  });

  it("server xatosida xabar ko'rsatadi", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 429 }));
    const { user } = await renderModal();
    await user.type(screen.getByLabelText(f.childFullName), "Karimov Amir");
    await user.click(screen.getByRole("radio", { name: f.genderBoy }));
    await user.type(screen.getByLabelText(f.parentName), "Dilnoza");
    await user.type(screen.getByLabelText(f.phone), "901234567");
    await user.type(screen.getByLabelText(f.address), "Çilonzor tumani, 9-kvartal");
    await user.type(screen.getByLabelText(f.childBirthDate), birthDateMonthsAgo(40));
    await user.click(screen.getByRole("button", { name: f.submit }));

    expect((await screen.findByRole("alert")).textContent).toBe(uz.form.errors.rateLimit);
  });

  it("Esc bosilganda yopiladi", async () => {
    const { user, onClose } = await renderModal();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
