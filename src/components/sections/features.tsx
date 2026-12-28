import { useTranslations } from "next-intl";
import { Apple, BookOpenCheck, GraduationCap, HeartHandshake, ShieldCheck, Users } from "lucide-react";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";

const items = [
  { key: "safety", icon: ShieldCheck },
  { key: "small", icon: Users },
  { key: "teachers", icon: GraduationCap },
  { key: "food", icon: Apple },
  { key: "english", icon: BookOpenCheck },
  { key: "care", icon: HeartHandshake },
] as const;

/** `about` va `description` — admin paneldagi qisqa va to'liq tavsif; bo'sh bo'lsa standart matn */
export function Features({ about, description }: { about?: string | null; description?: string | null }) {
  const t = useTranslations("features");
  return (
    <section id="about" className="section-y bg-white">
      <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:gap-16">
        <div>
          <SectionHeading title={t("title")} subtitle={about ?? t("subtitle")} />
          {description && <p className="mt-5 leading-relaxed whitespace-pre-line text-muted">{description}</p>}
        </div>
        <Reveal>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {items.map(({ key, icon: Icon }) => (
              <li key={key} className="border-t border-ink/15 py-6">
                <Icon className="size-6 text-teal-700" aria-hidden />
                <h3 className="mt-3 text-xl font-extrabold">{t(`${key}.title`)}</h3>
                <p className="mt-1.5 leading-relaxed text-muted">{t(`${key}.text`)}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
