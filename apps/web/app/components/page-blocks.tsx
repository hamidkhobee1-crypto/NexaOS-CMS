import type { PageBlock, PageDocument } from "../../../../packages/platform/src/page-builder/schema";
import { safeHref } from "../../../../packages/platform/src/page-builder/schema";
import type { ExtensionBlockSchema } from "../../../../packages/platform/src/extensions/block-schema";

function Block({ block, extensionSchemas }: { block: PageBlock; extensionSchemas: ExtensionBlockSchema[] }) {
  const props = block.props;
  switch (block.type) {
    case "hero": { const href = safeHref(String(props.buttonHref ?? "")); return <section className="builder-hero"><h1>{String(props.title ?? "")}</h1><p>{String(props.subtitle ?? "")}</p>{href && <a className="button button-primary" href={href}>{String(props.buttonLabel ?? "مشاهده")}</a>}</section>; }
    case "heading": { const level = Number(props.level ?? 2); if (level === 3) return <h3 className="builder-heading">{String(props.text ?? "")}</h3>; if (level === 4) return <h4 className="builder-heading">{String(props.text ?? "")}</h4>; return <h2 className="builder-heading">{String(props.text ?? "")}</h2>; }
    case "paragraph": return <p className="builder-paragraph">{String(props.text ?? "")}</p>;
    case "quote": return <blockquote className="builder-quote">{String(props.text ?? "")}</blockquote>;
    case "button": { const href = safeHref(String(props.href ?? "")); return href ? <div className="builder-button-row"><a className="button button-primary" href={href}>{String(props.label ?? "مشاهده")}</a></div> : null; }
    case "image": return <figure className="builder-image"><img src={`/media/${encodeURIComponent(String(props.assetId ?? ""))}`} alt={String(props.alt ?? "")} loading="lazy"/><figcaption>{String(props.alt ?? "")}</figcaption></figure>;
    case "columns": return <div className="builder-columns"><section><h3>{String(props.leftTitle ?? "")}</h3><p>{String(props.leftText ?? "")}</p></section><section><h3>{String(props.rightTitle ?? "")}</h3><p>{String(props.rightText ?? "")}</p></section></div>;
    case "divider": return <hr className="builder-divider"/>;
    case "spacer": {
      const requestedHeight = Number(props.height ?? 32);
      const height = Math.min(240, Math.max(8, Math.round(requestedHeight / 8) * 8));
      return <div aria-hidden="true" className={`builder-spacer builder-spacer-${height}`}/>;
    }
    case "list": return <ul className="builder-list-block">{String(props.items ?? "").split("\n").filter((item) => item.trim()).map((item, index) => <li key={index}>{item.trim()}</li>)}</ul>;
    case "card": { const href = safeHref(String(props.href ?? "")); return <article className="builder-card">{props.assetId && <img src={`/media/${encodeURIComponent(String(props.assetId))}`} alt={String(props.imageAlt ?? "")} loading="lazy"/>}<div><h3>{String(props.title ?? "")}</h3><p>{String(props.text ?? "")}</p>{href && <a href={href}>{String(props.linkLabel ?? "بیشتر بدانید")}</a>}</div></article>; }
    case "cta": { const href = safeHref(String(props.buttonHref ?? "")); return <section className="builder-cta"><h2>{String(props.title ?? "")}</h2><p>{String(props.text ?? "")}</p>{href && <a className="button button-primary" href={href}>{String(props.buttonLabel ?? "شروع کنید")}</a>}</section>; }
    case "testimonial": return <figure className="builder-testimonial"><blockquote>{String(props.quote ?? "")}</blockquote><figcaption><strong>{String(props.person ?? "")}</strong><span>{String(props.role ?? "")}</span></figcaption></figure>;
    default: {
      const schema = extensionSchemas.find((item) => item.type === block.type);
      if (!schema) return <div className="extension-block-disabled" aria-label="بلوک افزونه غیرفعال">این بخش به افزونه‌ای نیاز دارد که اکنون فعال نیست.</div>;
      return <section className="extension-block"><h3>{schema.title}</h3>{schema.fields.map((field) => {
        const value = String(props[field.name] ?? "");
        if (!value) return null;
        if (field.type === "image") return <figure key={field.name} className="builder-image"><img src={`/media/${encodeURIComponent(value)}`} alt={field.label} loading="lazy"/><figcaption>{field.label}</figcaption></figure>;
        if (field.type === "url") { const href = safeHref(value); return href ? <p key={field.name}><a href={href} rel="nofollow">{field.label}</a></p> : null; }
        if (field.type === "textarea") return <p key={field.name} className="extension-block-field">{value.split("\n").map((line, index) => <span key={index}>{line}{index < value.split("\n").length - 1 ? <br/> : null}</span>)}</p>;
        return <p key={field.name} className="extension-block-field">{value}</p>;
      })}</section>;
    }
  }
}
export function PageBlocks({ document, extensionSchemas = [] }: { document: PageDocument; extensionSchemas?: ExtensionBlockSchema[] }) {
  return <div className="page-blocks">{document.blocks.map((block) => <Block key={block.id} block={block} extensionSchemas={extensionSchemas}/>)}</div>;
}
