// Per-tool usage steps + FAQ (EN/FA). AR/ES fall back to EN in the UI.
// Server-safe data only.
export interface ToolHelp {
  steps: Record<"en" | "fa", string[]>;
  faq: Record<"en" | "fa", Array<{ q: string; a: string }>>;
}

export const TOOL_HELP: Readonly<Record<string, ToolHelp>> = Object.freeze({
  "image-compressor": {
    steps: {
      en: ["Drop or pick one image (JPG, PNG or WebP).", "Adjust the quality slider until the size preview looks right.", "Download the optimized image — nothing was uploaded."],
      fa: ["یک تصویر انتخاب یا بکشید و رها کنید (JPG، PNG یا WebP).", "تنظیم کیفیت را جابه‌جا کنید تا حجم خروجی مناسب شود.", "تصویر بهینه‌شده را دانلود کنید — هیچ آپلودی انجام نشده است."],
    },
    faq: {
      en: [
        { q: "Are my images uploaded anywhere?", a: "No. Compression happens entirely in your browser with the Canvas API; the file never leaves your device." },
        { q: "Which format gives the smallest file?", a: "WebP usually wins at the same visual quality. JPEG is the safest universal choice for photos." },
        { q: "Is there a file size limit?", a: "Practical limits depend on your device memory. Images up to tens of megabytes typically work fine." },
      ],
      fa: [
        { q: "آیا تصاویر من به جایی آپلود می‌شود؟", a: "نه. فشرده‌سازی کاملاً در مرورگر شما و با Canvas انجام می‌شود؛ فایل هرگز از دستگاه شما خارج نمی‌شود." },
        { q: "کدام فرمت حجم کمتری می‌دهد؟", a: "در کیفیت بصری برابر معمولاً WebP کمترین حجم را می‌دهد؛ JPEG گزینه امن و همگانی برای عکس‌هاست." },
        { q: "محدودیت حجم فایل چقدر است؟", a: "محدودیت عملی به حافظه دستگاه شما بستگی دارد؛ تصاویر چند ده مگابایتی معمولاً بدون مشکل پردازش می‌شوند." },
      ],
    },
  },
  "image-converter": {
    steps: {
      en: ["Add one or more images.", "Choose the target format: PNG, JPG or WebP.", "Convert and download each result."],
      fa: ["یک یا چند تصویر اضافه کنید.", "فرمت مقصد را انتخاب کنید: PNG، JPG یا WebP.", "تبدیل کنید و هر خروجی را دانلود کنید."],
    },
    faq: {
      en: [
        { q: "Can I convert many images at once?", a: "Yes — drop several files and convert the whole batch in one go." },
        { q: "Does converting to JPG remove transparency?", a: "Yes, transparent areas are flattened onto a white background when the target format has no alpha channel." },
        { q: "Is quality lost during conversion?", a: "PNG and WebP are lossless at default settings; JPG always applies mild compression." },
      ],
      fa: [
        { q: "می‌توانم چند تصویر را همزمان تبدیل کنم؟", a: "بله — چند فایل را رها کنید و کل دسته را یک‌جا تبدیل کنید." },
        { q: "تبدیل به JPG شفافیت را حذف می‌کند؟", a: "بله، نواحی شفاف با پس‌زمینه سفید یکدست می‌شوند چون JPG کانال آلفا ندارد." },
        { q: "در تبدیل، کیفیت افت می‌کند؟", a: "PNG و WebP در تنظیمات پیش‌فرض بدون افت کیفیت‌اند؛ JPG همیشه فشرده‌سازی ملایم اعمال می‌کند." },
      ],
    },
  },
  "image-resizer": {
    steps: {
      en: ["Pick an image.", "Enter the target width or height — the aspect ratio stays locked unless you change it.", "Export the resized PNG."],
      fa: ["یک تصویر انتخاب کنید.", "عرض یا ارتفاع دلخواه را وارد کنید — نسبت ابعاد قفل است مگر آنکه آن را تغییر دهید.", "تصویر تغییر اندازه‌یافته را خروجی بگیرید."],
    },
    faq: {
      en: [
        { q: "Will the image get blurry when enlarged?", a: "Upscaling beyond the original size always adds some softness; downscaling stays sharp." },
        { q: "Can I set both width and height independently?", a: "Yes — unlock the aspect ratio and set each dimension freely." },
        { q: "Which output format is used?", a: "PNG, so the result is lossless at the chosen dimensions." },
      ],
      fa: [
        { q: "با بزرگ‌کردن، تصویر تار می‌شود؟", a: "بزرگ‌سازی بیش از اندازه اصلی همیشه کمی نرمی ایجاد می‌کند؛ کوچک‌سازی شارپ باقی می‌ماند." },
        { q: "می‌توانم عرض و ارتفاع را مستقل تعیین کنم؟", a: "بله — قفل نسبت ابعاد را بردارید و هر بعد را آزاد تنظیم کنید." },
        { q: "فرمت خروجی چیست؟", a: "PNG است تا خروجی در ابعاد انتخابی بدون افت کیفیت باشد." },
      ],
    },
  },
  "image-to-base64": {
    steps: {
      en: ["Choose an image file.", "Copy the full data URI or just the raw Base64 string.", "Paste it into your CSS, HTML or JSON."],
      fa: ["فایل تصویر را انتخاب کنید.", "Data URI کامل یا فقط رشته Base64 خام را کپی کنید.", "در CSS، HTML یا JSON خود بچسبانید."],
    },
    faq: {
      en: [
        { q: "What is a data URI?", a: "It embeds the file itself inside a text string, so the image loads without a separate network request." },
        { q: "Are there size limits?", a: "Small icons work best; very large files create huge strings that bloat your code." },
        { q: "Is it safe to publish Base64 images?", a: "Yes — the string only contains your image data." },
      ],
      fa: [
        { q: "Data URI چیست؟", a: "رشته‌ای که خود فایل را درون متن جاسازی می‌کند تا تصویر بدون درخواست شبکه جداگانه بارگذاری شود." },
        { q: "محدودیت حجم دارد؟", a: "برای آیکون‌های کوچک بهترین نتیجه را می‌دهد؛ فایل‌های خیلی بزرگ رشته‌های عظیمی می‌سازند." },
        { q: "انتشار تصویر Base64 امن است؟", a: "بله — این رشته فقط داده همان تصویر شما را حمل می‌کند." },
      ],
    },
  },
  "merge-pdf": {
    steps: {
      en: ["Add two or more PDF files.", "Arrange them in the order you want.", "Merge and download the combined PDF."],
      fa: ["دو یا چند فایل PDF اضافه کنید.", "ترتیب دلخواه را تنظیم کنید.", "ادغام کنید و PDF نهایی را دانلود کنید."],
    },
    faq: {
      en: [
        { q: "Is the page order preserved?", a: "Yes — pages are appended exactly in the order you arrange the files." },
        { q: "Do merged files keep their quality?", a: "Yes, merging copies pages as-is without re-rendering." },
        { q: "Are my documents uploaded?", a: "Never. Merging runs locally with pdf-lib inside your browser." },
      ],
      fa: [
        { q: "ترتیب صفحات حفظ می‌شود؟", a: "بله — صفحات دقیقاً به ترتیبی که فایل‌ها را می‌چینید اضافه می‌شوند." },
        { q: "کیفیت فایل‌های ادغام‌شده حفظ می‌شود؟", a: "بله، صفحات بدون رندر مجدد و به همان شکل کپی می‌شوند." },
        { q: "آیا اسنادم آپلود می‌شود؟", a: "هرگز. ادغام به‌صورت محلی با pdf-lib داخل مرورگر شما انجام می‌شود." },
      ],
    },
  },
  "split-pdf": {
    steps: {
      en: ["Choose a PDF file.", "Type the pages you need, like 1-3, 5.", "Split and download the extracted PDF."],
      fa: ["فایل PDF را انتخاب کنید.", "صفحات موردنیاز را بنویسید، مثلاً 1-3, 5.", "جدا کنید و PDF استخراج‌شده را دانلود کنید."],
    },
    faq: {
      en: [
        { q: "How do I write page ranges?", a: "Use commas and dashes: 1-3, 5 means pages one, two, three and five." },
        { q: "Is the original file modified?", a: "No — a new PDF is generated and your original stays untouched." },
        { q: "Can I split an encrypted PDF?", a: "No. Password-protected files must be unlocked first." },
      ],
      fa: [
        { q: "بازه صفحات را چگونه بنویسم؟", a: "با کاما و خط تیره: 1-3, 5 یعنی صفحه‌های یک، دو، سه و پنج." },
        { q: "فایل اصلی تغییر می‌کند؟", a: "نه — یک PDF جدید ساخته می‌شود و فایل اصلی دست‌نخورده می‌ماند." },
        { q: "PDF رمزدار را می‌توان جدا کرد؟", a: "نه. فایل‌های محافظت‌شده با رمز باید ابتدا باز شوند." },
      ],
    },
  },
  "images-to-pdf": {
    steps: {
      en: ["Add images in the desired page order.", "Review the list — each image becomes one page.", "Build and download the PDF."],
      fa: ["تصاویر را به ترتیب صفحات اضافه کنید.", "فهرست را بررسی کنید — هر تصویر یک صفحه می‌شود.", "PDF را بسازید و دانلود کنید."],
    },
    faq: {
      en: [
        { q: "What page size is used?", a: "Each PDF page matches its image dimensions, so nothing is cropped or stretched." },
        { q: "Which formats are supported?", a: "PNG and JPEG — the formats browsers can encode natively." },
        { q: "Is compression applied?", a: "No, images are embedded as-is." },
      ],
      fa: [
        { q: "اندازه صفحات چگونه است؟", a: "هر صفحه PDF هم‌اندازه همان تصویر است؛ چیزی بریده یا کشیده نمی‌شود." },
        { q: "کدام فرمت‌ها پشتیبانی می‌شوند؟", a: "PNG و JPEG — فرمت‌هایی که مرورگر به‌صورت بومی می‌سازد." },
        { q: "فشرده‌سازی انجام می‌شود؟", a: "نه، تصاویر همان‌طور که هستند جاسازی می‌شوند." },
      ],
    },
  },
  "word-counter": {
    steps: {
      en: ["Type or paste your text.", "Watch live counts for words, characters, sentences and paragraphs.", "Use the reading-time estimate to plan content length."],
      fa: ["متن را تایپ یا بچسبانید.", "شمارش زنده کلمه، نویسه، جمله و پاراگراف را ببینید.", "از زمان مطالعه تخمینی برای برنامه‌ریزی طول محتوا استفاده کنید."],
    },
    faq: {
      en: [
        { q: "How is reading time calculated?", a: "At roughly 200 words per minute, a common average for web content." },
        { q: "Does it work for RTL languages?", a: "Yes — counting is script-agnostic and works for Persian, Arabic and mixed text." },
        { q: "Is my text sent anywhere?", a: "No, counting happens locally as you type." },
      ],
      fa: [
        { q: "زمان مطالعه چگونه محاسبه می‌شود؟", a: "بر پایه حدود ۲۰۰ کلمه در دقیقه که میانگین رایج محتوای وب است." },
        { q: "برای زبان‌های راست‌به‌چپ کار می‌کند؟", a: "بله — شمارش مستقل از خط است و برای فارسی، عربی و متن ترکیبی درست کار می‌کند." },
        { q: "متن من به جایی ارسال می‌شود؟", a: "نه، شمارش هنگام تایپ به‌صورت محلی انجام می‌شود." },
      ],
    },
  },
  "case-converter": {
    steps: {
      en: ["Paste your text.", "Click the case style you need — UPPER, lower, Title, camelCase and more.", "Copy the converted result."],
      fa: ["متن را بچسبانید.", "حالت دلخواه را بزنید — UPPER، lower، Title، camelCase و بیشتر.", "نتیجه تبدیل‌شده را کپی کنید."],
    },
    faq: {
      en: [
        { q: "What is camelCase used for?", a: "It is the common naming style for variables in JavaScript, Java and similar languages." },
        { q: "Does it preserve my original text?", a: "Yes — the input stays in the editor; results are separate copies." },
        { q: "Does it handle non-English letters?", a: "Upper/lower and sentence cases work for Unicode letters including Persian and Arabic." },
      ],
      fa: [
        { q: "camelCase به چه دردی می‌خورد؟", a: "سبک رایج نام‌گذاری متغیرها در جاوااسکریپت، جاوا و زبان‌های مشابه است." },
        { q: "متن اصلی من حفظ می‌شود؟", a: "بله — ورودی در ویرایشگر می‌ماند؛ خروجی‌ها نسخه‌های جداگانه‌اند." },
        { q: "حروف غیرانگلیسی را پشتیبانی می‌کند؟", a: "حالت‌های بزرگ/کوچک و جمله‌ای با حروف یونیکد از جمله فارسی و عربی کار می‌کنند." },
      ],
    },
  },
  "slug-generator": {
    steps: {
      en: ["Type a title or phrase.", "The slug updates live: lowercase, hyphen-separated, accents removed.", "Copy the URL-safe slug."],
      fa: ["عنوان یا عبارت را بنویسید.", "اسلاگ به‌صورت زنده ساخته می‌شود: حروف کوچک، جدا با خط تیره، بدون اعراب.", "اسلاگ آماده URL را کپی کنید."],
    },
    faq: {
      en: [
        { q: "What is a slug?", a: "The URL-friendly part of an address, like my-first-post in /blog/my-first-post." },
        { q: "Are Persian and Arabic titles supported?", a: "Yes — they are transliterated or cleaned so links stay readable and safe." },
        { q: "Why do slugs matter for SEO?", a: "Readable, keyword-rich URLs are easier for users and search engines to understand." },
      ],
      fa: [
        { q: "اسلاگ چیست؟", a: "بخش سازگار با URL از نشانی صفحه، مثل my-first-post در /blog/my-first-post." },
        { q: "عنوان فارسی و عربی پشتیبانی می‌شود؟", a: "بله — عنوان‌ها پاک‌سازی می‌شوند تا لینک خوانا و امن بماند." },
        { q: "چرا اسلاگ برای سئو مهم است؟", a: "نشانی‌های خوانا با کلیدواژه، درک مطلب را برای کاربر و موتور جستجو آسان‌تر می‌کند." },
      ],
    },
  },
  "duplicate-line-remover": {
    steps: {
      en: ["Paste your list — one item per line.", "Choose options: ignore case and/or trim spaces.", "Remove duplicates and copy the clean list."],
      fa: ["لیست خود را بچسبانید — هر مورد در یک خط.", "گزینه‌ها را انتخاب کنید: نادیده‌گرفتن بزرگی حروف و/یا حذف فاصله‌های اضافه.", "تکراری‌ها را حذف و لیست تمیز را کپی کنید."],
    },
    faq: {
      en: [
        { q: "Does the order stay the same?", a: "Yes — the first occurrence of each line keeps its position." },
        { q: "What does trim do?", a: "It removes leading/trailing spaces so ' apple ' and 'apple' count as the same line." },
        { q: "Are empty lines removed?", a: "Empty lines are only removed when trimming collapses them into duplicates." },
      ],
      fa: [
        { q: "ترتیب خطوط حفظ می‌شود؟", a: "بله — نخستین occurrence هر خط در جای خود می‌ماند." },
        { q: "گزینه trim چه می‌کند؟", a: "فاصله‌های ابتدا و انتها را حذف می‌کند تا ' سیب ' و 'سیب' یکی شمرده شوند." },
        { q: "خطوط خالی حذف می‌شوند؟", a: "خطوط خالی فقط زمانی حذف می‌شوند که پس از trim به تکرار تبدیل شوند." },
      ],
    },
  },
  "percentage-calculator": {
    steps: {
      en: ["Pick one of the three modes.", "Enter your numbers.", "Read the result instantly — no button needed."],
      fa: ["یکی از سه حالت را انتخاب کنید.", "اعداد را وارد کنید.", "نتیجه فوری نمایش داده می‌شود — نیازی به دکمه نیست."],
    },
    faq: {
      en: [
        { q: "What is 'X is what percent of Y' for?", a: "It answers questions like '15 is what percent of 60?' — useful for scores and shares." },
        { q: "How is percentage change computed?", a: "(New − Old) ÷ Old × 100, so decreases come out negative." },
        { q: "Are decimals supported?", a: "Yes, every field accepts decimal numbers." },
      ],
      fa: [
        { q: "حالت «X چند درصد Y است» به چه کار می‌آید؟", a: "به پرسش‌هایی مثل «۱۵ چند درصد ۶۰ است؟» پاسخ می‌دهد — برای نمره‌ها و سهم‌ها." },
        { q: "درصد تغییرات چگونه محاسبه می‌شود؟", a: "(جدید − قدیم) ÷ قدیم × ۱۰۰؛ کاهش‌ها عدد منفی می‌گیرند." },
        { q: "اعداد اعشاری پشتیبانی می‌شود؟", a: "بله، همه فیلدها عدد اعشاری می‌پذیرند." },
      ],
    },
  },
  "compound-interest-calculator": {
    steps: {
      en: ["Enter the initial amount and annual rate.", "Add an optional monthly contribution and years.", "Review the final balance and the year-by-year table."],
      fa: ["مبلغ اولیه و نرخ سالانه را وارد کنید.", "آورده ماهانه اختیاری و تعداد سال را اضافه کنید.", "مانده نهایی و جدول سال‌به‌سال را بررسی کنید."],
    },
    faq: {
      en: [
        { q: "What compounding frequencies are supported?", a: "Monthly, quarterly and yearly compounding." },
        { q: "Does the table include contributions?", a: "Yes — each row shows the balance, total contributed and interest earned." },
        { q: "Is this financial advice?", a: "No — it is a mathematical projection to help you understand growth." },
      ],
      fa: [
        { q: "کدام دوره‌های مرکب‌سازی پشتیبانی می‌شود؟", a: "مرکب‌سازی ماهانه، سه‌ماهه و سالانه." },
        { q: "جدول شامل آورده‌ها هم هست؟", a: "بله — هر ردیف مانده، مجموع آورده و سود کسب‌شده را نشان می‌دهد." },
        { q: "آیا این مشاوره مالی است؟", a: "نه — یک برآورد ریاضی برای درک بهتر رشد سرمایه است." },
      ],
    },
  },
  "bmi-calculator": {
    steps: {
      en: ["Choose metric (kg/cm) or imperial (lb/in).", "Enter height and weight.", "Read your BMI and its WHO category."],
      fa: ["سیستم متریک (kg/cm) یا ایمپریال (lb/in) را انتخاب کنید.", "قد و وزن را وارد کنید.", "BMI و دسته‌بندی WHO آن را ببینید."],
    },
    faq: {
      en: [
        { q: "What are the WHO categories?", a: "Underweight below 18.5, normal 18.5–24.9, overweight 25–29.9, obese from 30." },
        { q: "Is BMI accurate for athletes?", a: "Not always — muscle mass can push BMI up, so athletes should use other measures too." },
        { q: "Is my data stored?", a: "No, the calculation happens locally and nothing is saved." },
      ],
      fa: [
        { q: "دسته‌بندی WHO چیست؟", a: "کم‌وزن زیر ۱۸٫۵، نرمال ۱۸٫۵ تا ۲۴٫۹، اضافه‌وزن ۲۵ تا ۲۹٫۹ و چاقی از ۳۰." },
        { q: "BMI برای ورزشکاران دقیق است؟", a: "همیشه نه — توده عضلانی BMI را بالا می‌برد؛ ورزشکاران بهتر است معیارهای دیگر را هم ببینند." },
        { q: "داده‌هایم ذخیره می‌شود؟", a: "نه، محاسبه محلی است و چیزی ذخیره نمی‌شود." },
      ],
    },
  },
  "unit-converter": {
    steps: {
      en: ["Pick a family: length, weight or temperature.", "Choose the source and target units.", "Type a value — the conversion updates live."],
      fa: ["خانواده واحد را انتخاب کنید: طول، وزن یا دما.", "واحد مبدأ و مقصد را انتخاب کنید.", "مقدار را بنویسید — تبدیل به‌صورت زنده انجام می‌شود."],
    },
    faq: {
      en: [
        { q: "Which units are included?", a: "Common everyday units: meters, feet, miles, kilograms, pounds, Celsius and Fahrenheit, among others." },
        { q: "Are conversions exact?", a: "Standard factors are used; results are rounded to a sensible number of digits." },
        { q: "Does temperature use offsets?", a: "Yes — Celsius/Fahrenheit/Kelvin conversions apply the correct offset formulas." },
      ],
      fa: [
        { q: "کدام واحدها موجودند؟", a: "واحدهای رایج روزمره: متر، فوت، مایل، کیلوگرم، پوند، سلسیوس و فارنهایت و بیشتر." },
        { q: "تبدیل‌ها دقیق‌اند؟", a: "از ضرایب استاندارد استفاده می‌شود و نتیجه با رقم معقول گرد می‌شود." },
        { q: "دما فرمول آفست دارد؟", a: "بله — تبدیل سلسیوس/فارنهایت/کلوین با فرمول‌های آفست درست انجام می‌شود." },
      ],
    },
  },
  "meta-tag-generator": {
    steps: {
      en: ["Fill in the page title, description and URL.", "Add the social image URL and site name.", "Copy the generated Open Graph and Twitter tags."],
      fa: ["عنوان، توضیحات و نشانی صفحه را وارد کنید.", "نشانی تصویر اشتراک‌گذاری و نام سایت را اضافه کنید.", "تگ‌های Open Graph و Twitter ساخته‌شده را کپی کنید."],
    },
    faq: {
      en: [
        { q: "Where do these tags go?", a: "Inside the <head> element of your HTML page." },
        { q: "What image size works best?", a: "1200×630 pixels is the standard OG image size for most platforms." },
        { q: "Why is this useful?", a: "Complete meta tags make shared links look professional and can improve click-through." },
      ],
      fa: [
        { q: "این تگ‌ها کجا قرار می‌گیرند؟", a: "درون عنصر <head> صفحه HTML شما." },
        { q: "بهترین ابعاد تصویر چیست؟", a: "۱۲۰۰×۶۳۰ پیکسل، اندازه استاندارد تصویر OG برای بیشتر پلتفرم‌ها." },
        { q: "چرا مفید است؟", a: "تگ‌های کامل لینک‌های اشتراکی را حرفه‌ای نشان می‌دهند و نرخ کلیک را بهتر می‌کنند." },
      ],
    },
  },
  "color-converter": {
    steps: {
      en: ["Pick a color or paste any HEX, RGB or HSL value.", "All formats update and stay in sync.", "Copy the format you need."],
      fa: ["رنگ را انتخاب کنید یا مقدار HEX، RGB یا HSL را بچسبانید.", "همه فرمت‌ها همگام به‌روزرسانی می‌شوند.", "فرمت موردنیاز را کپی کنید."],
    },
    faq: {
      en: [
        { q: "Which input formats are accepted?", a: "#hex, rgb(...) and hsl(...) — with or without alpha-less syntax." },
        { q: "Why do HSL values differ from Photoshop?", a: "Tools use slightly different rounding for HSL; the color itself is identical." },
        { q: "Can I use it for CSS variables?", a: "Yes — copy any value straight into your stylesheet." },
      ],
      fa: [
        { q: "کدام فرمت‌های ورودی پذیرفته می‌شوند؟", a: "#hex، rgb(...) و hsl(...) — همگی." },
        { q: "چرا مقادیر HSL با فتوشاپ فرق دارد؟", a: "ابزارها گردکردن کمی متفاوتی دارند؛ خود رنگ یکسان است." },
        { q: "برای متغیرهای CSS می‌شود استفاده کرد؟", a: "بله — هر مقدار را مستقیم در استایل‌شیت کپی کنید." },
      ],
    },
  },
  "palette-generator": {
    steps: {
      en: ["Click 'New palette' to generate colors.", "Switch schemes: Analogous, Complementary, Triadic or Monochrome.", "Click any swatch to copy its HEX code."],
      fa: ["روی «پالت جدید» بزنید تا رنگ‌ها ساخته شوند.", "الگو را عوض کنید: آنالوگ، مکمل، سه‌گانه یا تک‌رنگ.", "روی هر رنگ بزنید تا کد HEX آن کپی شود."],
    },
    faq: {
      en: [
        { q: "What is a palette scheme?", a: "A color-theory rule that keeps the five colors visually harmonious." },
        { q: "Can I lock one color?", a: "Regenerate as often as you like — click to copy the values you want to keep." },
        { q: "Do palettes include accessible contrast?", a: "They are harmonious but not guaranteed WCAG-contrast; check text/background pairs before shipping." },
      ],
      fa: [
        { q: "الگوی پالت چیست؟", a: "قاعده‌ای از تئوری رنگ که پنج رنگ را بصری هماهنگ نگه می‌دارد." },
        { q: "می‌توانم یک رنگ را قفل کنم؟", a: "هرچقدر خواستید دوباره بسازید — روی رنگ‌های دلخواه بزنید تا کدشان کپی شود." },
        { q: "پالت‌ها کنتراست استاندارد دارند؟", a: "هماهنگ‌اند اما تضمین کنتراست WCAG نیستند؛ پیش از انتشار جفت متن/پس‌زمینه را بررسی کنید." },
      ],
    },
  },
  "og-preview": {
    steps: {
      en: ["Enter title, description, site name and image URL.", "Check the Google-style and social-card previews.", "Refine the text until the card reads well."],
      fa: ["عنوان، توضیحات، نام سایت و نشانی تصویر را وارد کنید.", "پیش‌نمایش گوگل و کارت اجتماعی را بررسی کنید.", "متن را طوری اصلاح کنید که کارت خوانا شود."],
    },
    faq: {
      en: [
        { q: "Does this scrape the real page?", a: "No — it renders a faithful mock from your inputs, entirely offline." },
        { q: "How long is a good meta description?", a: "Around 150–160 characters fits Google results without truncation." },
        { q: "Which platforms show these cards?", a: "X, Facebook, LinkedIn, Telegram and most chat apps read Open Graph tags." },
      ],
      fa: [
        { q: "این ابزار صفحه واقعی را می‌خواند؟", a: "نه — بر پایه ورودی شما یک ماک واقع‌نما کاملاً آفلاین می‌سازد." },
        { q: "طول مناسب توضیحات متا چقدر است؟", a: "حدود ۱۵۰ تا ۱۶۰ نویسه تا در نتایج گوگل بریده نشود." },
        { q: "کدام پلتفرم‌ها این کارت‌ها را نشان می‌دهند؟", a: "ایکس، فیس‌بوک، لینکدین، تلگرام و بیشتر پیام‌رسان‌ها تگ‌های Open Graph را می‌خوانند." },
      ],
    },
  },
});
