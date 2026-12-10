# NexaOS CMS
### Modular Website Management System

**Creator & Product Attribution: Dr.Hamid**

[English](#english) | [فارسی](#فارسی)

---

<a name="english"></a>
## English

### Overview

NexaOS CMS is a modular website management platform designed to provide an extensible foundation for building and managing websites.

The platform is designed around a modular core, independent customer installations, and a guided installation experience inspired by familiar CMS installers.

NexaOS is an independent project and is not a WordPress clone.

### Project Goals

- Modular and extensible architecture
- Independent installation for each customer
- Centralized core with isolated customer deployments
- Professional administration dashboard
- Secure authentication and authorization
- Content and page management
- Theme and extension management
- Media management
- E-commerce foundation
- Multi-language support architecture
- Cloudflare Workers and Turso deployment model

### Technology Stack

| Component | Technology |
|---|---|
| Source Control | GitHub |
| Runtime | Cloudflare Workers |
| Database | Turso / LibSQL |
| Object Storage | Cloudflare R2 |
| Application | Node.js ecosystem |
| Deployment | Cloudflare |

### Architecture

NexaOS follows a modular architecture:

- **Core:** Shared application foundation
- **Modules:** Functional components that can be enabled or disabled
- **Themes:** Presentation layer
- **Extensions:** Declarative extensions with signature verification
- **Installer:** Guided installation workflow
- **Administration:** Management dashboard
- **Database:** Customer-specific database configuration

Each customer installation is intended to operate independently.

### Current Features — Version 1.2.0

- Modular CMS foundation
- Administration and identity management
- Page Builder with predefined content blocks
- SEO configuration
- Theme Engine with official themes
- Media Manager with Cloudflare R2 integration foundation
- Extension management foundation
- Product and inventory management
- Shopping cart and order management foundation
- Database migrations
- Security controls and audit-related functionality

### Security

Security is a core design requirement.

The project aims to incorporate:

- Secure authentication and session management
- Role-based access control
- Input validation
- SQL injection prevention
- Cross-site scripting (XSS) mitigation
- CSRF protection
- Secure extension validation
- Signed release and extension verification
- Secrets management through environment variables
- Security-focused testing and review

No software can be guaranteed completely free of vulnerabilities. NexaOS requires continuous security testing and maintenance.

### Installation

The project is intended to be installed and deployed through its source repository.

Prerequisites:

- Node.js compatible with the project configuration
- npm
- Git
- Cloudflare account
- Turso database
- Required environment variables

### Configuration

Sensitive configuration values must be stored in environment variables or the deployment platform's secret-management system.

Never commit API tokens, database credentials, private keys, or other secrets to GitHub.

### Deployment

The intended deployment architecture is:

1. Source code hosted in GitHub.
2. Application deployed to Cloudflare Workers.
3. Database hosted on Turso.
4. Media storage integrated with Cloudflare R2 where configured.

Production deployment must follow successful dependency installation, build verification, security review, and environment validation.

### Project Status

**Version:** 1.2.0  
**Status:** Development / Initial Foundation

The current codebase is an initial modular foundation. A verified production build and live deployment are not yet confirmed.

Some advanced capabilities, including payment gateway integration and a fully operational public extension marketplace, are outside the verified scope of this version.

### License

License terms are not yet finalized. All rights reserved by the project creator unless a license is explicitly published.

---

<a name="فارسی"></a>
## فارسی

### معرفی

NexaOS CMS یک سامانه مدیریت وب‌سایت ماژولار است که با هدف ایجاد بستری توسعه‌پذیر، حرفه‌ای و قابل گسترش برای ساخت و مدیریت وب‌سایت‌ها طراحی شده است.

معماری پروژه بر پایه هسته ماژولار، نصب مستقل برای هر مشتری و فرایند نصب مرحله‌ای شکل گرفته است.

NexaOS یک پروژه مستقل است و نسخه کپی‌شده وردپرس نیست.

### اهداف پروژه

- معماری ماژولار و توسعه‌پذیر
- نصب مستقل برای هر مشتری
- هسته مرکزی با استقرارهای مجزای مشتریان
- داشبورد مدیریت حرفه‌ای
- احراز هویت و کنترل دسترسی امن
- مدیریت محتوا و صفحات
- مدیریت قالب‌ها و افزونه‌ها
- مدیریت رسانه‌ها
- زیرساخت اولیه تجارت الکترونیک
- معماری پشتیبانی از چند زبان
- استقرار مبتنی بر Cloudflare Workers و Turso

### فناوری‌های مورد استفاده

| بخش | فناوری |
|---|---|
| مدیریت سورس | GitHub |
| محیط اجرا | Cloudflare Workers |
| پایگاه داده | Turso / LibSQL |
| ذخیره‌سازی فایل | Cloudflare R2 |
| فناوری برنامه | اکوسیستم Node.js |
| استقرار | Cloudflare |

### معماری

NexaOS از معماری ماژولار استفاده می‌کند:

- **Core:** هسته مشترک برنامه
- **Modules:** بخش‌های کاربردی قابل فعال‌سازی و غیرفعال‌سازی
- **Themes:** لایه نمایش و طراحی
- **Extensions:** افزونه‌های مبتنی بر ساختار Declarative و بررسی امضا
- **Installer:** فرایند نصب مرحله‌ای
- **Administration:** داشبورد مدیریت
- **Database:** تنظیمات پایگاه داده اختصاصی هر مشتری

هر نصب مشتری به‌صورت مستقل فعالیت خواهد کرد.

### امکانات فعلی نسخه 1.2.0

- زیرساخت اولیه CMS ماژولار
- مدیریت هویت و داشبورد
- صفحه‌ساز با بلوک‌های محتوایی از پیش تعریف‌شده
- تنظیمات SEO
- موتور قالب با قالب‌های رسمی
- زیرساخت مدیریت رسانه و اتصال به Cloudflare R2
- زیرساخت مدیریت افزونه‌ها
- مدیریت محصولات و موجودی
- زیرساخت سبد خرید و سفارش‌ها
- Migrationهای پایگاه داده
- کنترل‌های امنیتی و قابلیت‌های مرتبط با ثبت رویداد

### امنیت

امنیت یکی از اصول اصلی طراحی پروژه است.

موارد مورد توجه:

- احراز هویت و مدیریت نشست امن
- کنترل دسترسی مبتنی بر نقش
- اعتبارسنجی ورودی‌ها
- مقابله با SQL Injection
- کاهش خطر XSS
- محافظت در برابر CSRF
- اعتبارسنجی افزونه‌ها
- بررسی امضای نسخه‌ها و افزونه‌ها
- نگهداری اطلاعات محرمانه در متغیرهای محیطی
- آزمون و بازبینی امنیتی

هیچ نرم‌افزاری را نمی‌توان کاملاً عاری از آسیب‌پذیری تضمین کرد. NexaOS نیازمند آزمون و نگهداری امنیتی مستمر است.

### نصب

پروژه برای نصب و استقرار از طریق مخزن سورس طراحی شده است.

پیش‌نیازها:

- Node.js سازگار با تنظیمات پروژه
- npm
- Git
- حساب Cloudflare
- پایگاه داده Turso
- متغیرهای محیطی موردنیاز

### پیکربندی

اطلاعات محرمانه باید در متغیرهای محیطی یا سامانه مدیریت Secret پلتفرم استقرار ذخیره شوند.

از ثبت توکن‌های API، اطلاعات اتصال پایگاه داده، کلیدهای خصوصی و سایر اطلاعات محرمانه در GitHub خودداری کنید.

### استقرار

معماری موردنظر برای استقرار:

1. نگهداری سورس در GitHub
2. اجرای برنامه روی Cloudflare Workers
3. میزبانی پایگاه داده روی Turso
4. اتصال ذخیره‌سازی رسانه به Cloudflare R2 در صورت پیکربندی

استقرار Production باید پس از نصب موفق وابستگی‌ها، تأیید Build، بررسی امنیتی و اعتبارسنجی تنظیمات انجام شود.

### وضعیت پروژه

**نسخه:** 1.2.0  
**وضعیت:** توسعه / زیرساخت اولیه

نسخه فعلی، پایه اولیه یک سامانه ماژولار است. Build نهایی تأییدشده و استقرار زنده هنوز تأیید نشده‌اند.

برخی قابلیت‌های پیشرفته، از جمله اتصال درگاه پرداخت و بازار عمومی کاملاً عملیاتی افزونه‌ها، در محدوده تأییدشده این نسخه قرار ندارند.

### مجوز

شرایط مجوز هنوز نهایی نشده است. تمام حقوق پروژه متعلق به سازنده است، مگر آنکه مجوز مشخصی به‌صورت رسمی منتشر شود.

---

**Creator & Product Attribution: Dr.Hamid**

NexaOS CMS — Modular Website Management System
