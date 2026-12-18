// Contact & support — real project channels (GitHub) + feedback form that opens a
// pre-filled public GitHub issue. No server-side storage, fully honest flow.
import { useState } from "react";
import { FreeKitShell } from "../freekit/components/Shell";
import { useFreeKit } from "../freekit/context";
import { loaderLocale, staticToolItems, tFor, FREEKIT_BRAND } from "../freekit/server";
import { IconGithub, IconBook, IconExternal, IconSend, IconCheck, IconLifeBuoy } from "../freekit/Icons";

const REPO = "https://github.com/hamidkhobee1-crypto/NexaOS-CMS";
const ISSUES_URL = `${REPO}/issues/new`;

export async function loader({ request }: { request: Request }) {
  const locale = loaderLocale(request);
  const dict = tFor(locale);
  return {
    brand: FREEKIT_BRAND,
    locale,
    fkMeta: { title: dict.meta.contactTitle, description: dict.contactPage.lead },
  };
}

export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  return [
    { title: data?.fkMeta.title ?? "Contact — FreeKit" },
    { name: "description", content: data?.fkMeta.description ?? "Contact FreeKit." },
  ];
}

export default function ContactPage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return (
    <FreeKitShell brand={loaderData.brand} tools={staticToolItems()}>
      <ContactContent />
    </FreeKitShell>
  );
}

function ContactContent() {
  const { t } = useFreeKit();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<{ name?: string; message?: string }>({});
  const [done, setDone] = useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (name.trim().length < 2) nextErrors.name = t.contactPage.nameError;
    if (message.trim().length < 10) nextErrors.message = t.contactPage.messageError;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const title = subject.trim() || `Feedback from ${name.trim()}`;
    const body = `${message.trim()}\n\n---\n${name.trim()} · FreeKit feedback form`;
    const url = `${ISSUES_URL}?title=${encodeURIComponent(title.slice(0, 120))}&body=${encodeURIComponent(body.slice(0, 3000))}`;
    setDone(true);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="fk-container">
        <div className="fk-page-head">
          <div>
            <span className="fk-eyebrow"><IconLifeBuoy size={13} /> {t.sidebar.help}</span>
            <h1>{t.contactPage.title}</h1>
            <p className="fk-lead">{t.contactPage.lead}</p>
          </div>
        </div>

        <section className="fk-section">
          <div className="fk-contact-grid">
            <div className="fk-contact-card">
              <span className="fk-trust-ico" aria-hidden="true"><IconGithub size={18} /></span>
              <div>
                <strong>{t.contactPage.githubTitle}</strong>
                <small>{t.contactPage.githubText}</small>
                <a href={REPO} target="_blank" rel="noopener noreferrer">github.com/hamidkhobee1-crypto <IconExternal size={12} /></a>
              </div>
            </div>
            <div className="fk-contact-card">
              <span className="fk-trust-ico" aria-hidden="true"><IconSend size={18} /></span>
              <div>
                <strong>{t.contactPage.issuesTitle}</strong>
                <small>{t.contactPage.issuesText}</small>
                <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">{t.contactPage.issuesTitle} <IconExternal size={12} /></a>
              </div>
            </div>
            <div className="fk-contact-card">
              <span className="fk-trust-ico" aria-hidden="true"><IconBook size={18} /></span>
              <div>
                <strong>{t.contactPage.guidesTitle}</strong>
                <small>{t.contactPage.guidesText}</small>
                <a href="/guides">{t.nav.guides}</a>
              </div>
            </div>
          </div>
        </section>

        <section className="fk-panel fk-section" aria-label={t.contactPage.formTitle}>
          <h2 className="fk-tight-title">{t.contactPage.formTitle}</h2>
          {done ? (
            <div className="tool-result-box tone-ok" role="status">
              <p className="fk-inline-ico-row"><IconCheck size={16} className="fk-inline-ico" /> {t.contactPage.formSuccess}</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="fk-form-grid">
                <div className="fk-field">
                  <label htmlFor="fk-contact-name">{t.contactPage.nameField}</label>
                  <input id="fk-contact-name" className="fk-input" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
                  {errors.name ? <span className="fk-field-error">{errors.name}</span> : null}
                </div>
                <div className="fk-field">
                  <label htmlFor="fk-contact-subject">{t.contactPage.subjectField}</label>
                  <input id="fk-contact-subject" className="fk-input" value={subject} onChange={(event) => setSubject(event.target.value)} />
                </div>
                <div className="fk-field fk-field-full">
                  <label htmlFor="fk-contact-message">{t.contactPage.messageField}</label>
                  <textarea id="fk-contact-message" className="fk-input fk-textarea" value={message} onChange={(event) => setMessage(event.target.value)} />
                  {errors.message ? <span className="fk-field-error">{errors.message}</span> : null}
                </div>
              </div>
              <div className="fk-actions-row">
                <button type="submit" className="fk-btn fk-btn-primary"><IconSend size={15} /> {t.contactPage.submit}</button>
                <small className="fk-note">{t.contactPage.formNote}</small>
              </div>
            </form>
          )}
        </section>
      </div>
  );
}
