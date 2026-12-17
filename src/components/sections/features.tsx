import { useTranslations } from "next-intl";
import { Apple, GraduationCap, HeartHandshake, Laptop, ShieldCheck, Users } from "lucide-react";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";

const items = [
  { key: "safety", icon: ShieldCheck, tone: "bg-sky-100 text-sky-700" },
  { key: "food", icon: Apple, tone: "bg-teal-100 text-teal-700" },
  { key: "teachers", icon: GraduationCap, tone: "bg-sun-100 text-sun-700" },
  { key: "small", icon: Users, tone: "bg-berry-100 text-berry-700" },
  { key: "english", icon: Laptop, tone: "bg-sky-100 text-sky-700" },
  { key: "care", icon: HeartHandshake, tone: "bg-teal-100 text-teal-700" },
] as const;

/** `about` va `description` — admin paneldagi qisqa va to'liq tavsif; bo'sh bo'lsa standart matn */
export function Features({ about, description }: { about?: string | null; description?: string | null }) {
  const t = useTranslations("features");
  return (
    <section id="about" className="section-y">
      <div className="container-x">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} subtitle={about ?? t("subtitle")} />
        {description && (
          <Reveal className="mx-auto mt-6 max-w-3xl">
            <p className="text-center leading-relaxed whitespace-pre-line text-muted">{description}</p>
          </Reveal>
        )}
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ key, icon: Icon, tone }, i) => (
            <Reveal key={key} delay={(i % 3) * 0.08}>
              <article className="group h-full rounded-[var(--radius-card)] bg-white p-7 shadow-soft ring-1 ring-ink/5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift">
                <span
                  className={`grid size-14 place-items-center rounded-2xl ${tone} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6`}
                >
                  <Icon className="size-7" strokeWidth={2.2} />
                </span>
                <h3 className="mt-5 text-xl font-extrabold">{t(`${key}.title`)}</h3>
                <p className="mt-2 leading-relaxed text-muted">{t(`${key}.text`)}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
