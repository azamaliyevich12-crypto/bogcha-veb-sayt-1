import { afterEach } from "vitest";

afterEach(async () => {
  // Komponent testlarida DOM'ni tozalash (node muhitida bu modul ishlatilmaydi)
  if (typeof document !== "undefined") {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
});
