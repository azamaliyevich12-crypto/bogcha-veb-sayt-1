// @vitest-environment jsdom
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import adminUz from "@/messages/admin/uz.json";
import ru from "@/messages/ru.json";
import uz from "@/messages/uz.json";
import { PanelGuide } from "@/components/admin/panel-guide";
import { SiteGuide } from "@/components/site-guide";

const site = (locale: "uz" | "ru" = "uz") =>
  render(
    <StrictMode>
      <NextIntlClientProvider locale={locale} messages={locale === "uz" ? uz : ru}>
        <SiteGuide />
      </NextIntlClientProvider>
    </StrictMode>,
  );
const panel = (area: "admin" | "director", adminId: string) =>
  render(
    <NextIntlClientProvider locale="uz" messages={adminUz}>
      <PanelGuide area={area} adminId={adminId} />
    </NextIntlClientProvider>,
  );
const isOpen = () => document.querySelector("dialog")!.open;

beforeEach(() => {
  cleanup();
  localStorage.clear();
  // jsdom'da <dialog> metodlari yo'q
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

describe("bir martalik qo'llanma", () => {
  it("birinchi kirishda chiqadi, keyingi safar chiqmaydi", () => {
    site();
    expect(isOpen()).toBe(true);
    cleanup();
    site();
    expect(isOpen()).toBe(false);
  });

  it("til almashsa ham qayta chiqmaydi", () => {
    site("uz");
    cleanup();
    site("ru");
    expect(isOpen()).toBe(false);
  });

  it("qadamlar ketma-ket ochiladi va oxirida yopiladi", async () => {
    const user = userEvent.setup();
    site();
    const titles = Object.values(uz.guide.site).map((s) => s.title);
    for (const [i, title] of titles.entries()) {
      expect(screen.getByRole("heading", { name: title })).toBeTruthy();
      await user.click(screen.getByRole("button", { name: i < titles.length - 1 ? uz.guide.next : uz.guide.done }));
    }
    expect(isOpen()).toBe(false);
  });

  it("orqaga qaytish va darhol yopish mumkin", async () => {
    const user = userEvent.setup();
    site();
    expect(screen.queryByRole("button", { name: uz.guide.back })).toBeNull();
    await user.click(screen.getByRole("button", { name: uz.guide.next }));
    await user.click(screen.getByRole("button", { name: uz.guide.back }));
    expect(screen.getByRole("heading", { name: uz.guide.site.explore.title })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: uz.guide.close }));
    expect(isOpen()).toBe(false);
  });

  it("har bir panel va har bir xodim uchun alohida bir martadan", () => {
    const opened = (area: "admin" | "director", id: string) => {
      panel(area, id);
      const open = isOpen();
      cleanup();
      return open;
    };
    expect(opened("admin", "a")).toBe(true);
    expect(opened("director", "a")).toBe(true);
    expect(opened("admin", "b")).toBe(true);
    expect(opened("admin", "a")).toBe(false);
  });

  it("brauzer xotirasi yopiq bo'lsa, har safar bezovta qilmaydi", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    site();
    expect(isOpen()).toBe(false);
  });
});
