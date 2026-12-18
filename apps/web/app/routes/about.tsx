// About FreeKit — mission, privacy principles (anchor: #privacy), values, tech, terms (#terms).
import { FreeKitShell } from "../freekit/components/Shell";
import { useFreeKit } from "../freekit/context";
import { loaderLocale, staticToolItems, tFor, FREEKIT_BRAND } from "../freekit/server";
import { IconCheck, IconShield, IconLock, IconZap, IconHeart } from "../freekit/Icons";

const TERMS = {
  en: {
    title: "Terms of Service",
    body: [
      "FreeKit is provided free of charge, as-is, with the goal of being useful. Tools process your data locally in your browser; you stay responsible for the files and text you choose to process.",
      "The service is offered without warranty of any kind. Availability depends on the underlying hosting platform. Usage counters are anonymous and contain no personal data.",
    ],
  },
  fa: {
    title: "شرایط استفاده",
    body: [
      "FreeKit به‌صورت رایگان و «همان‌گونه که هست» ارائه می‌شود با هدف سودمندی. ابزارها داده شما را محلی و داخل مرورگر پردازش می‌کنند؛ مسئولیت فایل‌ها و متنی که پردازش می‌کنید با خود شماست.",
      "این سرویس بدون هیچ‌گونه ضمانت عرضه می‌شود. پایداری سرویس به زیرساخت میزبانی وابسته است. شمارنده‌های استفاده ناشناس هستند و هیچ داده شخصی ندارند.",
    ],
  },
};

const VALUES_ICONS = [IconHeart, IconLock, IconZap, IconCheck];

export async function loader({ request }: { request: Request }) {
  const locale = loaderLocale(request);
  const dict = tFor(locale);
  return {
    brand: FREEKIT_BRAND,
    locale,
    fkMeta: { title: dict.meta.aboutTitle, description: dict.aboutPage.lead },
  };
}

export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  return [
    { title: data?.fkMeta.title ?? "About — FreeKit" },
    { name: "description", content: data?.fkMeta.description ?? "About FreeKit." },
  ];
}

export default function AboutPage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return (
    <FreeKitShell brand={loaderData.brand} tools={staticToolItems()}>
      <AboutContent />
    </FreeKitShell>
  );
}

function AboutContent() {
  const { t, locale } = useFreeKit();
  const lang = locale === "fa" ? "fa" : "en";
  const terms = TERMS[lang];

  return (
    <div className="fk-container">
        <div className="fk-page-head">
          <div>
            <span className="fk-eyebrow"><IconShield size={13} /> {t.nav.about}</span>
            <h1>{t.aboutPage.title}</h1>
            <p className="fk-lead">{t.aboutPage.lead}</p>
          </div>
        </div>

        <section className="fk-panel fk-section">
          <h2 className="fk-tight-title">{t.aboutPage.missionTitle}</h2>
          <p className="fk-article-lead">{t.aboutPage.missionBody}</p>
        </section>

        <section className="fk-panel fk-section" id="privacy">
          <h2 className="fk-tight-title"><IconLock size={17} className="fk-inline-ico" /> {t.aboutPage.privacyTitle}</h2>
          <ul className="fk-check-list">
            {t.aboutPage.privacyItems.map((item) => (
              <li key={item}><IconCheck size={16} /> <span>{item}</span></li>
            ))}
          </ul>
        </section>

        <section className="fk-section" aria-label={t.aboutPage.valuesTitle}>
          <h2 className="fk-section-title-mark">{t.aboutPage.valuesTitle}</h2>
          <div className="fk-value-grid fk-tools-grid-mt">
            {t.aboutPage.values.map((value, index) => {
              const Icon = VALUES_ICONS[index % VALUES_ICONS.length];
              return (
                <div className="fk-value-card" key={value.title}>
                  <span className="fk-trust-ico" aria-hidden="true"><Icon size={18} /></span>
                  <strong>{value.title}</strong>
                  <small>{value.desc}</small>
                </div>
              );
            })}
          </div>
        </section>

        <section className="fk-panel fk-section" id="terms">
          <h2 className="fk-tight-title">{terms.title}</h2>
          {terms.body.map((paragraph) => <p className="fk-article-lead" key={paragraph.slice(0, 24)}>{paragraph}</p>)}
        </section>

        <section className="fk-panel fk-section">
          <h2 className="fk-tight-title">{t.aboutPage.techTitle}</h2>
          <p className="fk-article-lead">{t.aboutPage.techBody}</p>
        </section>
      </div>
  );
}
