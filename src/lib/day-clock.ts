/** Toshkent vaqti: hafta kuni (Dushanba = 1) va yarim tundan o'tgan daqiqalar, "1:570" ko'rinishida */
export function tashkentClock(date = new Date()): string {
  const local = new Date(date.getTime() + 5 * 60 * 60_000);
  return `${((local.getUTCDay() + 6) % 7) + 1}:${local.getUTCHours() * 60 + local.getUTCMinutes()}`;
}

/** "09:30" yoki "09:30 – 10:30" dan boshlanish daqiqasi */
export function startMinute(time: string): number | null {
  const m = time.match(/(\d{1,2})[:.](\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Hozir bog'chada qaysi mashg'ulot ketyapti; bog'cha yopiq bo'lsa — null (Dushanba–Juma) */
export function currentActivity(times: string[], clock: string | null): number | null {
  if (!clock) return null;
  const [day, now] = clock.split(":").map(Number);
  if (day > 5 || times.length === 0) return null;
  const starts = times.map(startMinute);
  const last = starts.at(-1);
  // Oxirgi band — uyga qaytish: undan keyin bog'cha yopiladi
  if (last == null || now >= last) return null;
  let index: number | null = null;
  starts.forEach((start, i) => {
    if (start !== null && start <= now) index = i;
  });
  return index;
}
