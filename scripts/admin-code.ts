/**
 * Admin panelga kirish kodlarini boshqarish (Boshliq paneli 3-bosqichda bo'ladi).
 *
 *   npm run admin:code -- create "Menejer Dilnoza"            → yangi tasodifiy kod (MANAGER)
 *   npm run admin:code -- create "Direktor" --role SUPER_ADMIN
 *   npm run admin:code -- create "Menejer" --code MyCode2026  → kodni o'zingiz berasiz
 *   npm run admin:code -- list                                → barcha kodlar (kodning o'zi ko'rinmaydi)
 *   npm run admin:code -- disable <id>                        → kodni o'chirish (sessiyalar ham bekor bo'ladi)
 *   npm run admin:code -- enable <id>
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { generateAccessCode, hashAccessCode, isValidAccessCodeFormat } from "../src/lib/admin/codes";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

function option(args: string[], name: string) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main() {
  const [command, ...args] = process.argv.slice(2);

  if (command === "create") {
    const label = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
    if (!label) throw new Error('Kimga berilayotganini yozing, masalan: create "Menejer Dilnoza"');
    const role = option(args, "--role") === "SUPER_ADMIN" ? "SUPER_ADMIN" : "MANAGER";
    const code = option(args, "--code") ?? generateAccessCode();
    if (!isValidAccessCodeFormat(code)) throw new Error("Kod kamida 6 ta belgi, faqat lotin harflari va raqamlardan iborat bo'lishi kerak");
    const created = await prisma.adminAccessCode.create({ data: { label, role, codeHash: hashAccessCode(code) } });
    console.log(`\n✅ Kod yaratildi: ${label} (${role})\n   ID:  ${created.id}\n   Kod: ${code}\n\n   Kodni faqat egasiga bering — u boshqa hech qayerda ko'rsatilmaydi.\n`);
    return;
  }

  if (command === "list") {
    const codes = await prisma.adminAccessCode.findMany({ orderBy: { createdAt: "asc" } });
    console.table(
      codes.map((c) => ({ id: c.id, label: c.label, role: c.role, active: c.isActive, lastUsedAt: c.lastUsedAt?.toISOString() ?? "-" })),
    );
    return;
  }

  if (command === "disable" || command === "enable") {
    const id = args[0];
    if (!id) throw new Error("Kod ID sini yozing (list buyrug'i bilan ko'rish mumkin)");
    await prisma.adminAccessCode.update({ where: { id }, data: { isActive: command === "enable" } });
    console.log(command === "disable" ? "⛔ Kod o'chirildi, uning sessiyalari ham bekor bo'ldi." : "✅ Kod qayta yoqildi.");
    return;
  }

  console.log("Buyruqlar: create <nom> [--role SUPER_ADMIN] [--code KOD] | list | disable <id> | enable <id>");
}

main()
  .catch((err) => {
    console.error("❌", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
