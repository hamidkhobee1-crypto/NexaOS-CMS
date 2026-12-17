// FreeKit footer — brand, quick links, categories, support + real social/link row.
import { Link } from "react-router";
import { useFreeKit } from "../context";
import { categoriesWithTools } from "../catalog";
import { IconGithub } from "../Icons";

const GITHUB_URL = "https://github.com/hamidkhobee1-crypto/NexaOS-CMS";

export function FreeKitFooter({ brand }: { brand: string }) {
  const { t } = useFreeKit();
  const year = new Date().getFullYear();

  const quickLinks = [
    { to: "/", label: t.nav.home },
    { to: "/tools", label: t.nav.toolsAll },
    { to: "/guides", label: t.nav.guides },
    { to: "/about", label: t.nav.about },
    { to: "/contact", label: t.nav.contact },
  ];
  const supportLinks = [
    { to: "/guides", label: t.footer.faq },
    { to: "/about#privacy", label: t.footer.privacy },
    { to: "/about#terms", label: t.footer.terms },
    { to: "/contact", label: t.footer.contact },
  ];

  return (
    <footer className="fk-footer">
      <div className="fk-container">
        <div className="fk-footer-grid">
          <div className="fk-footer-col">
            <div className="fk-footer-about">
              <div>
                <div className="fk-footer-brand">{brand}</div>
                <p className="fk-footer-desc">{t.footer.aboutText}</p>
              </div>
            </div>
            <div className="fk-social">
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <IconGithub size={17} />
              </a>
            </div>
          </div>
          <div className="fk-footer-col">
            <h3>{t.footer.quickLinks}</h3>
            <ul>
              {quickLinks.map((link) => <li key={link.to}><Link to={link.to}>{link.label}</Link></li>)}
            </ul>
          </div>
          <div className="fk-footer-col">
            <h3>{t.footer.categoriesTitle}</h3>
            <ul>
              {categoriesWithTools().map((key) => (
                <li key={key}><Link to={`/categories/${key}`}>{t.categories.items[key].name}</Link></li>
              ))}
            </ul>
          </div>
          <div className="fk-footer-col">
            <h3>{t.footer.support}</h3>
            <ul>
              {supportLinks.map((link) => <li key={link.label}><Link to={link.to}>{link.label}</Link></li>)}
              <li><a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">{t.contactPage.githubTitle}</a></li>
            </ul>
          </div>
        </div>
        <div className="fk-footer-bottom">
          <span>Copyright © {year} {brand} · {t.footer.rights}</span>
          <span className="fk-footer-note">{t.footer.poweredBy}</span>
          <Link to="/login">{t.footer.admin}</Link>
        </div>
      </div>
    </footer>
  );
}
