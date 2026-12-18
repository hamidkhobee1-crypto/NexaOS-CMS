# NexaOS CMS 1.2.6

**سازنده: Dr.Hamid**  
سیستم‌عامل مستقل و ماژولار مدیریت وب‌سایت — با امکان استقرار و مالکیت مستقل برای هر مشتری.

[فارسی](#فارسی) | [English](#english) | [Releases](https://github.com/hamidkhobee1-crypto/NexaOS-CMS/releases)

---

## فارسی

NexaOS یک سیستم مدیریت محتوای ماژولار است که هر نصب آن به‌صورت مستقل اجرا می‌شود: مخزن GitHub، سرویس Cloudflare Worker، پایگاه داده Turso، متغیرهای محرمانه و دامنه مخصوص همان نصب. نسخه فعلی در هر نصب یک وب‌سایت اصلی را مدیریت می‌کند؛ مدیریت چندسایته در این نسخه ارائه نشده است.

### امکانات پیاده‌سازی‌شده

- **هسته و نصب:** نصب‌کننده مرورگری، کلید یک‌بارمصرف نصب، حساب مالک، ورود و خروج، نشست سمت سرور، اعتبارسنجی CSRF، کنترل نقش و مجوز، تشخیص سایت و رویدادهای ممیزی غیرقابل‌ویرایش از طریق برنامه.
- **مدیریت محتوا:** صفحات و نوشته‌ها، پیش‌نویس و انتشار، اطلاعات SEO و نمایش عمومی.
- **صفحه‌ساز:** ۱۳ نوع بلوک اعتبارسنجی‌شده، افزودن، ویرایش، مرتب‌سازی، حذف، ذخیره و پیش‌نمایش احراز هویت‌شده. ویرایشگر فعلی فرم‌محور است و بوم کشیدن‌و‌رهاکردن نیست.
- **قالب‌ها:** سه قالب داخلی با نصب و فعال‌سازی برای هر سایت.
- **بازار افزونه‌ها:** فهرست ماژول‌های رسمی و افزونه‌های ZIP با ساختار Declarative و امضای معتبر. بسته‌های شخص ثالث فقط Schemaهای بلوک JSON دارند و کد اجرایی دلخواهِ بارگذاری‌شده اجرا نمی‌شود.
- **رسانه:** ذخیره‌سازی بایت‌های تصاویر و فایل‌های PDF/TXT/CSV در پایگاه داده Turso (جدول `media_object_bytes`)، مالکیت مجزای هر سایت، اعتبارسنجی محتوا، فراداده SHA-256 و تحویل محافظت‌شده.
- **فروشگاه:** کاتالوگ محصول، موجودی، سبد خرید امضاشده، تسویه چندمحصولی، snapshot سفارش و پرداخت دستی/پرداخت در محل. درگاه آنلاین، بازپرداخت خودکار، محاسبه مالیات و حمل‌ونقل در این نسخه وجود ندارد.
- **ممیزی:** تاریخچه فقط‌خواندنی و مخصوص مدیر، همراه فیلتر، صفحه‌بندی و جزئیات بازشونده JSON.
- **پشتیبان‌گیری:** خروجی ZIP مخصوص مدیر شامل Manifest و بایت‌های رسانه تأییدشده از Turso. محدودیت‌ها: حداکثر ۵۰۰ رسانه، ۱۲ مگابایت برای هر فایل، ۳۲ مگابایت مجموع رسانه‌ها، ۱۶ مگابایت Manifest و ۴۸ مگابایت کل آرشیو.
- **اعتبارسنجی بازیابی:** بررسی ساختار ZIP، CRC، شناسه سایت، نسخه Manifest، مسیرهای امن رسانه، اندازه‌ها و SHA-256. این مرحله فقط پیش‌نمایش غیرتغییردهنده است و داده‌ای را به Turso بازنمی‌گرداند.

### معماری

- **هسته:** هویت، نشست، مجوزها، وضعیت نصب، تشخیص سایت، پیکربندی، ممیزی و سیاست دسترسی داده.
- **موتور پلتفرم:** نصب‌کننده، ثبت ماژول‌ها، مدیریت افزونه Declarative، موتور قالب، موتور بلوک، مدیریت رسانه و مهاجرت پایگاه داده.
- **ماژول‌های کاربردی:** محتوا، صفحه‌ساز، رسانه، SEO و فروشگاه.
- **Runtime:** رندر سمت سرور React Router 8.5.4 روی Cloudflare Workers؛ نسخه پایه Node.js برابر 22.22.0 یا بالاتر.
- **پایگاه داده:** Turso از طریق کلاینت سازگار با محیط Serverless.
- **ذخیره‌سازی فایل:** پایگاه داده Turso (ستون BLOB در جدول `media_object_bytes`).
- **استقرار:** GitHub Actions و Wrangler.

### پیش‌نیازها

- Node.js نسخه 22.22.0 یا بالاتر.
- Python 3 برای شبیه‌سازی مهاجرت‌های SQLite.
- حساب Cloudflare با Worker.
- پایگاه داده Turso با اعتبارنامه جداگانه برای مهاجرت و اجرای برنامه.
- GitHub Actions Secrets برای استقرار.

### راه‌اندازی محلی

۱. فایل‌های پروژه را در یک مخزن خصوصی GitHub قرار دهید.  
۲. وابستگی‌ها را نصب و محیط محلی را مقداردهی اولیه کنید.  
۳. تنظیمات Turso و Cloudflare را در فایل محلی `.env` وارد کنید؛ این فایل را Commit نکنید.  
۴. پیش از اجرای دستی گردش‌کار استقرار، GitHub Actions Secrets را تنظیم کنید.  
۵. استقرار را انجام دهید، مسیر `/setup` را باز کنید، حساب مالک بسازید و کلید نصب یک‌بارمصرف را قفل کنید.

```bash
npm install
npm run cli -- init
npm run cli -- deploy
```

### پیکربندی محرمانه

| متغیر | کاربرد |
|---|---|
| `TURSO_DATABASE_URL` | آدرس پایگاه داده Turso |
| `TURSO_MIGRATION_AUTH_TOKEN` | اعتبارنامه سطح مهاجرت؛ فقط CI |
| `TURSO_RUNTIME_AUTH_TOKEN` | اعتبارنامه زمان اجرای برنامه |
| `CLOUDFLARE_API_TOKEN` | توکن استقرار Wrangler |
| `CLOUDFLARE_ACCOUNT_ID` | شناسه حساب Cloudflare |
| `SESSION_SECRET` | کلید HMAC نشست و CSRF |
| `RATE_LIMIT_SECRET` | کلید HMAC محدودسازی نرخ سبد و دسترسی سفارش |
| `INSTALLATION_KEY` | کلید یک‌بارمصرف نصب مرورگری |

از فایل‌های `.env.example` و `.dev.vars.example` به‌عنوان الگوی تنظیمات استفاده کنید. هیچ Secret واقعی نباید در کد منبع یا Commit قرار گیرد.

### وضعیت آزمون و راستی‌آزمایی

اجرای GitHub Actions روی شاخه اصلی با شناسه `48665564035` موفق شده است: بررسی و تولید TypeScript، تعداد ۶۴ آزمون Node.js، بررسی ایستای امنیت، چهار سناریوی مهاجرت و یکپارچگی SQLite و Build تولیدی React Router/Vite.

این آزمون‌ها کامپایل منبع و شبیه‌سازی محلی مهاجرت‌ها را بررسی می‌کنند. اتصال زنده Turso، بارگذاری و دریافت واقعی رسانه‌ها، استقرار Worker و دامنه سفارشی، آزمون End-to-End مرورگر، دسترس‌پذیری، بار و آزمون نفوذ مستقل هنوز تأیید نشده‌اند.

### محدودیت‌های مهم نسخه

- تولید Backup به‌صورت هم‌زمان و در حافظه با محدودیت اندازه مشخص انجام می‌شود.
- اجرای واقعی Restore، Rollback تراکنشی، پشتیبان‌گیری زمان‌بندی‌شده، سیاست نگهداری نسخه‌ها، تکثیر خارج از حساب و مانور بازیابی عملیاتی پیاده‌سازی نشده‌اند.
- گردش‌کار استقرار GitHub دستی است و به Secrets ذکرشده نیاز دارد.
- مالک استقرار که کنترل کامل کد Worker را دارد از نظر فنی می‌تواند هویت محصول را در کد مستقرشده تغییر دهد؛ انتساب Dr.Hamid در تنظیمات معمول CMS و رابط افزونه‌ها محافظت می‌شود، نه در برابر جایگزینی کامل کد منبع.
- پیش از استقرار عملیاتی، فایل‌های `BUILD_STATUS.md`، `INSTALLATION.md`، `SECURITY.md`، `THREAT_MODEL.md`، `OPERATIONS.md` و `EXTENSION_SDK.md` را مطالعه کنید.

---

## English

**Created by Dr.Hamid**  
An independent, modular website operating system designed for customer-owned deployments.

NexaOS runs as an independent installation for each customer: one GitHub deployment repository, Cloudflare Worker, Turso database, secrets and domain. This release manages one primary website per installation; multi-site administration is not included.

### Implemented modules

- **Core and installation:** browser installer, one-time installation key, owner account, login/logout, server-side sessions, CSRF validation, role checks, site resolution and append-only audit events.
- **Content:** pages and posts, draft/publish workflow, SEO metadata and public rendering.
- **Page Builder:** 13 validated block types with add, edit, reorder, remove, save and authenticated preview. The editor is form-based, not a drag-and-drop canvas.
- **Themes:** three bundled themes with per-site installation and activation.
- **Marketplace:** first-party module catalog and signed Declarative ZIP extensions. Third-party packages contain JSON block schemas only; arbitrary uploaded executable code is never run.
- **Media:** Turso BLOB storage for raster images and PDF/TXT/CSV files, with site-scoped ownership, content validation, SHA-256 metadata and protected delivery.
- **Commerce:** product catalog, stock tracking, signed cart, multi-product checkout, order snapshots and manual/COD payment handling. Online gateways, automated refunds, tax and shipping calculations are not included.
- **Audit:** administrator-only read-only event history with filters, pagination and expandable JSON details.
- **Backup:** administrator-only site export ZIP containing a manifest and verified media bytes read from Turso. Limits: 500 media objects, 12 MiB per object, 32 MiB total media, 16 MiB manifest and 48 MiB archive.
- **Restore validation:** uploaded ZIP files are checked for supported ZIP structure, CRC, site identity, manifest version, safe media paths, media sizes and SHA-256. This is a non-mutating preview only; it does not restore Turso.

### Architecture

- **Core:** identity, sessions, authorization, installation state, site resolution, configuration, audit and data-access policy.
- **Platform Engine:** installer, module registry, declarative extension manager, theme engine, block engine, media manager and migrations.
- **Application modules:** content, page builder, media, SEO and commerce.
- **Runtime:** React Router 8.5.4 SSR on Cloudflare Workers, with Node.js 22.22.0+.
- **Database:** Turso through the serverless compatibility client.
- **Object storage:** Turso database (`media_object_bytes` BLOB table) — no R2 bucket required.
- **Delivery:** GitHub Actions and Wrangler.

### Requirements

- Node.js 22.22.0 or newer.
- Python 3 for SQLite migration simulation.
- Cloudflare account with a Worker.
- Turso database with separate migration/runtime credentials.
- GitHub repository secrets for deployment.

### Local setup

1. Push the project files to a private GitHub repository.
2. Install dependencies and initialize the local environment.
3. Configure Turso and Cloudflare values in local `.env`; never commit it.
4. Configure GitHub Actions secrets before manually starting deployment.
5. Deploy, open `/setup`, create the owner account and lock the one-time installation key.

```bash
npm install
npm run cli -- init
npm run cli -- deploy
```

### Configuration

| Variable | Purpose |
|---|---|
| `TURSO_DATABASE_URL` | Turso database URL |
| `TURSO_MIGRATION_AUTH_TOKEN` | Privileged migration credential; CI only |
| `TURSO_RUNTIME_AUTH_TOKEN` | Runtime database credential |
| `CLOUDFLARE_API_TOKEN` | Wrangler deployment token |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `SESSION_SECRET` | Session and CSRF HMAC secret |
| `RATE_LIMIT_SECRET` | Cart/order-access HMAC secret |
| `INSTALLATION_KEY` | One-time browser installer key |

Use `.env.example` and `.dev.vars.example` as configuration references. Keep all real secrets in local environment files or GitHub Actions Secrets, never in source control.

### Verification status

GitHub Actions on the merged main branch completed successfully (run `48665564035`): TypeScript type generation/check, 64 Node tests, static security checks, four SQLite migration/integrity scenarios and React Router/Vite production build all passed.

These checks verify source compilation and local migration simulations. Live Turso connectivity, real media upload/download, deployed Worker and custom-domain routing, browser end-to-end, accessibility/load testing and an independent penetration test remain unverified.

### Important boundaries

- Backup generation is synchronous and in-memory with explicit size limits.
- Restore execution, transactional rollback, scheduled backups, retention, off-account replication and a production restore drill are not implemented.
- The GitHub deployment workflow is manual and requires the deployment secrets listed above.
- A customer who controls their own Worker source can technically modify deployed product identity; Dr.Hamid is protected from ordinary CMS settings and extension interfaces, not complete source replacement.
- Read `BUILD_STATUS.md`, `INSTALLATION.md`, `SECURITY.md`, `THREAT_MODEL.md`, `OPERATIONS.md` and `EXTENSION_SDK.md` before production deployment.

---

## قالب رابط FreeKit (ویژهٔ این شاخه)

شاخهٔ `feature/freekit-ui` یک قالب بصری حرفه‌ای برای بخش عمومی سایت اضافه می‌کند — «FreeKit، مرجع ابزارهای آنلاین رایگان» — بدون تغییر هیچ قابلیت CMS:

- **هویت بصری:** سبز زمردی تیره + طلایی، پوسته روشن/تیره با کوکی و بدون فلش، فونت‌های Self-hosted (Vazirmatn و Inter با مجوز OFL)، بدون وابستگی جدید npm.
- **۴ زبان:** انگلیسی (پیش‌فرض)، فارسی، عربی و اسپانیایی؛ جهت RTL/LTR خودکار از سطح `<html>` تا فاصله‌ها و آیکون‌های جهت‌دار.
- **صفحات:** خانه (بنر هیرو + جستجوی لحظه‌ای + دسته‌بندی‌ها + محبوب‌ترین ابزارها بر اساس شمارنده واقعی + نوار اعتماد + CTA)، همه ابزارها (فیلتر، مرتب‌سازی، علاقه‌مندی، Load More)، صفحه هر ابزار (ابزار زنده + راهنمای گام‌به‌گام + پرسش‌های متداول + ابزارهای مرتبط)، دسته‌بندی‌ها، راهنماها، درباره و تماس.
- **تعاملات:** جستجوی سریع Ctrl+K، کشوی موبایل، سایدبار جمع‌شونده، Toast، مودال تنظیمات (پوسته/زبان/پاک‌کردن داده محلی)، ابزارهای اخیر و علاقه‌مندی فقط در localStorage.
- **CMS دست‌نخورده:** پنل مدیریت، ورود، فروشگاه، صفحه‌ساز، رسانه و افزونه‌ها دقیقاً مثل قبل و بدون جاوااسکریپت اجرا می‌شوند؛ Hydration فقط روی صفحات عمومی FreeKit فعال است و CSP همان خط پایه سخت‌گیرانه را حفظ می‌کند.
- **حالت دموی محلی:** با `FREEKIT_DEMO=1` در `apps/web/.dev.vars` رابط بدون دیتابیس و با داده رجیستری اجرا می‌شود؛ در استقرار واقعی این متغیر وجود ندارد.

اجرای محلی: `npm install` و سپس `npm run dev` (پورت ۳۰۰۰). تست‌ها: `npm test`. ساخت تولید: `npm run build`.

---

## FreeKit UI theme (this branch)

The `feature/freekit-ui` branch adds a premium public-facing theme — "FreeKit, Free Online Tools Hub" — without changing any CMS capability:

- **Visual identity:** dark emerald + gold, light/dark themes via cookie (no flash), self-hosted OFL fonts (Vazirmatn + Inter), zero new npm dependencies.
- **4 languages:** English (default), Persian, Arabic and Spanish; automatic RTL/LTR from `<html>` down to spacing and directional icons.
- **Pages:** home (hero + instant search + categories + most-popular tools from real usage counters + trust bar + CTA), All Tools (filters, sorting, favorites, load more), tool detail (live tool island + step-by-step guide + FAQ + related tools), categories, guides, about and contact.
- **Interactions:** Ctrl+K quick search, mobile drawer, collapsible sidebar, toasts, a settings modal (theme/language/clear local data), recent tools and favorites in localStorage only.
- **Untouched CMS:** admin, login, shop, page builder, media and extensions run exactly as before and stay zero-JavaScript; hydration is enabled only on public FreeKit pages while keeping the strict CSP baseline.
- **Local demo mode:** with `FREEKIT_DEMO=1` in `apps/web/.dev.vars` the UI runs against static registry data without a database; the variable never exists in production deployments.

Local run: `npm install` then `npm run dev` (port 3000). Tests: `npm test`. Production build: `npm run build`.

---

## Project links

- [GitHub repository](https://github.com/hamidkhobee1-crypto/NexaOS-CMS)
- [Published Releases](https://github.com/hamidkhobee1-crypto/NexaOS-CMS/releases)
- [Build and verification status](BUILD_STATUS.md)
- [Release notes](RELEASE_NOTES.md)
