// FreeKit settings modal — theme, language and local data controls (all functional).
import { useFreeKit } from "../context";
import { clearLocalData } from "../storage";
import { FREEKIT_LOCALES, LOCALE_META, type FreeKitLocale } from "../locale";
import { IconClose, IconGear, IconMoon, IconSun } from "../Icons";

export function SettingsModal() {
  const { t, locale, setLocale, theme, setTheme, closeSettings, toast } = useFreeKit();

  function clearData() {
    clearLocalData();
    toast(t.toast.cleared);
  }

  function pickLocale(next: FreeKitLocale) {
    setLocale(next);
    toast(t.toast.language);
  }

  return (
    <div className="fk-modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) closeSettings(); }} role="presentation">
      <div className="fk-modal" role="dialog" aria-modal="true" aria-label={t.settings.title}>
        <div className="fk-modal-head">
          <h2><IconGear size={17} className="fk-inline-ico" /> {t.settings.title}</h2>
          <button type="button" className="fk-ico-btn fk-modal-close" onClick={closeSettings} aria-label={t.settings.close}>
            <IconClose size={17} />
          </button>
        </div>

        <h3>{t.settings.theme}</h3>
        <div className="fk-radio-row" role="radiogroup" aria-label={t.settings.theme}>
          <button type="button" role="radio" aria-checked={theme === "light"} className="fk-radio-pill" data-on={theme === "light" ? "true" : undefined} onClick={() => { setTheme("light"); toast(t.toast.theme); }}>
            <IconSun size={16} /> {t.settings.light}
          </button>
          <button type="button" role="radio" aria-checked={theme === "dark"} className="fk-radio-pill" data-on={theme === "dark" ? "true" : undefined} onClick={() => { setTheme("dark"); toast(t.toast.theme); }}>
            <IconMoon size={16} /> {t.settings.dark}
          </button>
        </div>

        <h3>{t.settings.language}</h3>
        <div className="fk-radio-row" role="radiogroup" aria-label={t.settings.language}>
          {FREEKIT_LOCALES.map((key) => (
            <button type="button" role="radio" aria-checked={key === locale} key={key}
              className="fk-radio-pill" data-on={key === locale ? "true" : undefined} onClick={() => pickLocale(key)}>
              {LOCALE_META[key].label}
            </button>
          ))}
        </div>

        <h3>{t.settings.data}</h3>
        <p className="tool-note">{t.settings.dataText}</p>
        <button type="button" className="fk-btn fk-btn-quiet fk-btn-sm fk-mt-sm" onClick={clearData}>
          {t.settings.clearData}
        </button>

        <p className="fk-modal-note">{t.settings.saved}</p>
      </div>
    </div>
  );
}
