// FreeKit guides — structured articles (EN/FA). AR/ES fall back to EN in the UI.
// Server-safe data only.
export interface GuideBlock {
  h?: string;
  p?: string;
  list?: string[];
  tip?: string;
}

export type GuideTopic = "basics" | "seo" | "design" | "money";

export interface GuideArticle {
  slug: string;
  topic: GuideTopic;
  minutes: number;
  title: Record<"en" | "fa", string>;
  excerpt: Record<"en" | "fa", string>;
  body: Record<"en" | "fa", GuideBlock[]>;
}

export const GUIDES: readonly GuideArticle[] = Object.freeze([
  {
    slug: "compress-images-without-losing-quality",
    topic: "basics",
    minutes: 4,
    title: { en: "How to Compress Images Without Ruining Them", fa: "چگونه تصاویر را بدون افت کیفیت فشرده کنیم" },
    excerpt: {
      en: "Why images get heavy, what quality really means, and a three-step workflow with the FreeKit Image Compressor.",
      fa: "چرا تصاویر سنگین می‌شوند، کیفیت واقعاً یعنی چه، و یک روش سه‌مرحله‌ای با فشرده‌ساز تصویر FreeKit.",
    },
    body: {
      en: [
        { p: "A photo straight out of a camera or a screenshot from a retina display can easily weigh several megabytes. On a web page that means slower loads, higher data usage and worse search rankings. Compression fixes that — and it does not have to hurt." },
        { h: "What 'quality' actually changes" },
        { p: "JPEG and WebP compression throws away details your eye is least likely to notice. At 80–85% quality most photos look identical to the original while dropping 60–80% of the file size. Below about 60%, flat colors and text start to show blocky artifacts." },
        { h: "A simple three-step workflow" },
        { list: ["Open the Image Compressor and drop your file.", "Slide quality to 80 and compare the original and new sizes.", "If the preview still looks crisp, drop to 70 and repeat until the size fits your needs."] },
        { h: "Choosing the right format" },
        { p: "WebP gives the smallest files for both photos and graphics and is supported by every modern browser. JPEG remains the safe universal choice when you need to share with older software. PNG is best reserved for images that need transparency or pixel-perfect text." },
        { tip: "Resize before you compress: a 4000px photo scaled to 1600px loses most of its weight before compression even starts." },
      ],
      fa: [
        { p: "یک عکس مستقیم از دوربین یا اسکرین‌شات از نمایشگر رتینا به‌راحتی چند مگابایت حجم دارد. روی صفحه وب یعنی بارگذاری کندتر، مصرف دیتای بیشتر و رتبه جستجوی ضعیف‌تر. فشرده‌سازی این را حل می‌کند — و لازم نیست به قیمت افت کیفیت تمام شود." },
        { h: "«کیفیت» واقعاً چه چیزی را تغییر می‌دهد" },
        { p: "فشرده‌سازی JPEG و WebP جزئیاتی را حذف می‌کند که چشم کمترین احتمال دیدن آن‌ها را دارد. در کیفیت ۸۰ تا ۸۵ درصد بیشتر عکس‌ها از نظر بصری با اصل یکسان‌اند در حالی که ۶۰ تا ۸۰ درصد حجم کم می‌شود. زیر حدود ۶۰ درصد، رنگ‌های تخت و متن شروع به بلوکی‌شدن می‌کنند." },
        { h: "روش ساده سه‌مرحله‌ای" },
        { list: ["فشرده‌ساز تصویر را باز کنید و فایل را رها کنید.", "کیفیت را روی ۸۰ بگذارید و حجم اصلی و جدید را مقایسه کنید.", "اگر پیش‌نمایش شارپ است، به ۷۰ برسانید و تا رسیدن به حجم دلخواه تکرار کنید."] },
        { h: "انتخاب فرمت درست" },
        { p: "WebP برای عکس و گرافیک کمترین حجم را می‌دهد و همه مرورگرهای مدرن آن را پشتیبانی می‌کنند. JPEG همچنان گزینه امن و همگانی برای اشتراک با نرم‌افزارهای قدیمی‌تر است. PNG را برای تصاویری نگه دارید که شفافیت یا متن پیکسل‌به‌پیکسل لازم دارند." },
        { tip: "اول اندازه را کم کنید بعد فشرده کنید: عکس ۴۰۰۰ پیکسلی که به ۱۶۰۰ پیکسل رسیده باشد، پیش از شروع فشرده‌سازی بیشتر حجم خود را از دست می‌دهد." },
      ],
    },
  },
  {
    slug: "merge-and-split-pdf-like-a-pro",
    topic: "basics",
    minutes: 4,
    title: { en: "PDF Basics: Merge and Split Like a Pro", fa: "اصول PDF: ادغام و جداسازی حرفه‌ای" },
    excerpt: {
      en: "Combine invoices into one file, extract a single chapter, and keep everything private — all in the browser.",
      fa: "فاکتورها را در یک فایل جمع کنید، یک فصل را جدا کنید و حریم خصوصی را حفظ کنید — همه در مرورگر.",
    },
    body: {
      en: [
        { p: "Two PDF tasks cover most real-world needs: putting documents together and pulling pages out. FreeKit does both locally in your browser with pdf-lib — your files are never uploaded to any server." },
        { h: "Merging: order matters" },
        { p: "Add every file you want to combine, then arrange them before merging. The pages are appended exactly in the order of the list, so a mixed order is the most common mistake. A good habit: rename files with number prefixes like 01-invoice.pdf, 02-receipt.pdf before adding them." },
        { h: "Splitting: the page-range syntax" },
        { p: "The Split PDF tool accepts ranges separated by commas: 1-3, 5 means pages one to three plus page five. The result is a brand-new PDF containing just those pages — the original file stays untouched on your disk." },
        { h: "When images belong in a PDF" },
        { p: "Scans, photos and screenshots can be packed into one PDF with Images to PDF. Each image becomes a page sized exactly to the image, so nothing is cropped or letterboxed." },
        { tip: "Encrypted PDFs must be unlocked before splitting or merging — these tools work on readable documents only." },
      ],
      fa: [
        { p: "دو کار PDF بیشتر نیازهای واقعی را پوشش می‌دهد: جمع‌کردن اسناد و بیرون‌کشیدن صفحات. FreeKit هر دو را به‌صورت محلی در مرورگر و با pdf-lib انجام می‌دهد — فایل‌های شما هرگز به سروری آپلود نمی‌شوند." },
        { h: "ادغام: ترتیب مهم است" },
        { p: "همه فایل‌های موردنظر را اضافه و پیش از ادغام مرتب کنید. صفحات دقیقاً به ترتیب فهرست اضافه می‌شوند؛ پس ترتیب اشتباه رایج‌ترین خطاست. عادت خوب: قبل از افزودن، نام فایل‌ها را با پیشوند عددی مثل 01-invoice.pdf و 02-receipt.pdf مرتب کنید." },
        { h: "جداسازی: نحوه نوشتن بازه صفحات" },
        { p: "ابزار جداکردن PDF بازه‌های جداشده با کاما می‌پذیرد: 1-3, 5 یعنی صفحه‌های یک تا سه به‌علاوه صفحه پنج. خروجی یک PDF کاملاً جدید با همان صفحات است — فایل اصلی روی دیسک شما دست‌نخورده می‌ماند." },
        { h: "وقتی تصویر باید در PDF بیاید" },
        { p: "اسکن‌ها، عکس‌ها و اسکرین‌شات‌ها را می‌توان با ابزار تصاویر به PDF در یک فایل جمع کرد. هر تصویر صفحه‌ای هم‌اندازه خودش می‌شود؛ پس چیزی بریده یا نوار سیاه نمی‌گیرد." },
        { tip: "PDFهای رمزدار را پیش از ادغام یا جداسازی باز کنید — این ابزارها فقط با سند خوانا کار می‌کنند." },
      ],
    },
  },
  {
    slug: "url-slugs-and-seo",
    topic: "seo",
    minutes: 3,
    title: { en: "What Is a URL Slug and Why It Matters for SEO", fa: "اسلاگ URL چیست و چرا برای سئو مهم است" },
    excerpt: {
      en: "The small piece of the address that helps users and search engines understand the page.",
      fa: "قطعه کوچکی از نشانی که به کاربر و موتور جستجو کمک می‌کند صفحه را بفهمند.",
    },
    body: {
      en: [
        { p: "In the address /blog/my-first-post, the slug is my-first-post — the human-readable part that identifies a single page. Slugs show up in search results, get copied into chats, and act as a tiny promise about what the page contains." },
        { h: "What makes a good slug" },
        { list: ["Short: three to five meaningful words beat a whole sentence.", "Descriptive: use the main keyword naturally, without stuffing.", "Clean: lowercase letters, numbers and hyphens only — no accents, spaces or symbols."] },
        { h: "From title to slug" },
        { p: "A title like '10 Tips for Better Coffee at Home' becomes 10-tips-for-better-coffee-at-home. The Slug Generator strips accents and special characters, replaces spaces with hyphens and lowercases everything as you type, so you can copy a safe URL-ready string in one step." },
        { h: "Changing a slug later" },
        { p: "Renaming a slug changes the address, and any old link stops working unless a redirect is in place. Plan slugs before publishing on important pages; for new experiments, it is perfectly fine to iterate." },
        { tip: "Keep the same slug when you update a post — users and search engines have already memorized the address." },
      ],
      fa: [
        { p: "در نشانی /blog/my-first-post، اسلاگ همان my-first-post است — بخش خوانا از نشانی که یک صفحه مشخص را identifies می‌کند. اسلاگ در نتایج جستجو دیده می‌شود، در چت‌ها کپی می‌شود و یک وعده کوچک درباره محتوای صفحه است." },
        { h: "اسلاگ خوب چه ویژگی‌هایی دارد" },
        { list: ["کوتاه: سه تا پنج کلمه معنادار از یک جمله کامل بهتر است.", "توصیفی: کلیدواژه اصلی را طبیعی بیاورید، نه با انباشت بی‌معنا.", "تمیز: فقط حروف کوچک، عدد و خط تیره — بدون اعراب، فاصله و نماد."] },
        { h: "از عنوان تا اسلاگ" },
        { p: "عنوانی مثل «۱۰ نکته برای قهوه بهتر در خانه» به 10-tips-for-better-coffee-at-home تبدیل می‌شود. سازنده اسلاگ اعراب و نویسه‌های خاص را حذف می‌کند، فاصله‌ها را به خط تیره می‌بدل کند و همه‌چیز را همزمان با تایپ کوچک می‌کند تا یک رشته امن و آماده URL تحویل بگیرید." },
        { h: "اگر بعداً اسلاگ را عوض کنیم؟" },
        { p: "تغییر اسلاگ یعنی تغییر نشانی؛ هر لینک قدیمی بدون redirect از کار می‌افتد. برای صفحات مهم، اسلاگ را قبل از انتشار برنامه‌ریزی کنید؛ برای صفحات آزمایشی، تکرار و اصلاح کاملاً طبیعی است." },
        { tip: "هنگام به‌روزرسانی مطلب، اسلاگ را نگه دارید — کاربران و موتورهای جستجو نشانی را از قبل به خاطر سپرده‌اند." },
      ],
    },
  },
  {
    slug: "color-codes-hex-rgb-hsl",
    topic: "design",
    minutes: 3,
    title: { en: "Understanding Color Codes: HEX, RGB and HSL", fa: "شناخت کدهای رنگ: HEX، RGB و HSL" },
    excerpt: {
      en: "Three ways to write the same color — and when each one makes your work easier.",
      fa: "سه راه نوشتن یک رنگ واحد — و اینکه هر کدام کِی کارتان را ساده‌تر می‌کند.",
    },
    body: {
      en: [
        { p: "Every digital color can be written in several notations. #047A51, rgb(4, 122, 81) and hsl(152, 94%, 25%) all describe the same deep green. They are three languages for one idea, and each shines in a different situation." },
        { h: "HEX — the universal shorthand" },
        { p: "Six hexadecimal digits pack the red, green and blue channels: #RRGGBB. HEX is compact, universally supported in CSS and design tools, and ideal for copy-pasting a single exact value." },
        { h: "RGB — channels at a glance" },
        { p: "rgb(4, 122, 81) names each light channel from 0 to 255. It is the most transparent notation when you compare how much red versus green a color contains, and it is the format image APIs usually speak." },
        { h: "HSL — built for variation" },
        { p: "hsl(152, 94%, 25%) describes hue, saturation and lightness. Need a lighter version for hover states or a darker shade for shadows? Keep the hue, nudge the lightness. That is why design systems define palettes in HSL." },
        { tip: "The Color Converter keeps all three formats in sync as you type — paste any format, copy any other." },
      ],
      fa: [
        { p: "هر رنگ دیجیتال را می‌توان به چند شکل نوشت. ‎#047A51‎ و ‎rgb(4, 122, 81)‎ و ‎hsl(152, 94%, 25%)‎ همگی یک سبز تیره واحد را توصیف می‌کنند. سه زبان برای یک ایده، و هر کدام در موقعیتی خاص بهترین انتخاب است." },
        { h: "HEX — خلاصه‌نویسی همگانی" },
        { p: "شش رقم مبنای شانزده، کانال‌های قرمز، سبز و آبی را در خود جای می‌دهند: ‎#RRGGBB‎. HEX فشرده است، در CSS و ابزارهای طراحی همه‌جا پشتیبانی می‌شود و برای کپی‌کردن یک مقدار دقیق ایده‌آل است." },
        { h: "RGB — دیدن کانال‌ها" },
        { p: "‏rgb(4, 122, 81) میزان نور هر کانال را از ۰ تا ۲۵۵ اعلام می‌کند. وقتی می‌خواهید بدانید یک رنگ چقدر قرمز دارد و چقدر سبز، شفاف‌ترین نوشتار همین است و بیشتر APIهای تصویری هم همین را می‌فهمند." },
        { h: "HSL — ساخته‌شده برای تنوع" },
        { p: "‏hsl(152, 94%, 25%) سه چیز می‌گوید: فام، اشباع و روشنایی. برای حالت hover نسخه روشن‌تر یا برای سایه تیره‌تر می‌خواهید؟ فام را نگه دارید و فقط روشنایی را جابه‌جا کنید. به همین دلیل سیستم‌های طراحی پالت‌ها را در HSL تعریف می‌کنند." },
        { tip: "مبدل رنگ هر سه فرمت را همزمان با تایپ همگام نگه می‌دارد — هر فرمتی بچسبانید، هر فرمتی کپی کنید." },
      ],
    },
  },
  {
    slug: "compound-interest-explained",
    topic: "money",
    minutes: 5,
    title: { en: "Compound Interest Explained, With a Real Example", fa: "سود مرکب به زبان ساده، با یک مثال واقعی" },
    excerpt: {
      en: "Why time matters more than the rate, and how monthly contributions change the curve.",
      fa: "چرا زمان مهم‌تر از نرخ است و آورده ماهانه چگونه مسیر رشد را عوض می‌کند.",
    },
    body: {
      en: [
        { p: "Compound interest means your interest earns interest. A deposit that grows 10% a year is worth 1.1× after one year, 1.21× after two, and roughly 2.6× after ten — because each year's growth applies to a bigger base." },
        { h: "A concrete example" },
        { p: "Put 1,000 into an account at 10% compounded yearly with no extra deposits: after 10 years you hold about 2,594, of which 1,594 is earned interest. Add a steady 50 every month and the same account ends near 10,700 — the contributions plus compounding do the heavy lifting." },
        { h: "Frequency matters" },
        { p: "The same annual rate compounds differently when interest is added monthly rather than yearly: the base grows earlier, so slightly more interest is earned. The calculator supports monthly, quarterly and yearly compounding so you can compare honestly." },
        { h: "Reading the year-by-year table" },
        { p: "The calculator's table shows three numbers per year: the balance, the total you contributed, and the interest earned. The gap between the last two is exactly what compounding added on top of your own money." },
        { tip: "This is a mathematical projection, not financial advice — real accounts also involve fees, taxes and risk." },
      ],
      fa: [
        { p: "سود مرکب یعنی سودِ شما هم سود می‌گیرد. پس‌اندازی که سالی ۱۰٪ رشد کند پس از یک سال ۱٫۱ برابر، پس از دو سال ۱٫۲۱ برابر و پس از ده سال حدود ۲٫۶ برابر می‌شود — چون رشد هر سال روی پای بزرگ‌تری اعمال می‌شود." },
        { h: "یک مثال مشخص" },
        { p: "۱٬۰۰۰ را با نرخ سالانه ۱۰٪ و مرکب‌سازی سالانه و بدون آورده اضافه بگذارید: بعد از ۱۰ سال حدود ۲٬۵۹۴ دارید که ۱٬۵۹۴ آن سود کسب‌شده است. حالا ماهی ۵۰ هم به‌طور مستمر اضافه کنید؛ همان حساب به حدود ۱۰٬۷۰۰ می‌رسد — آورده‌ها و مرکب‌سازی کار اصلی را انجام می‌دهند." },
        { h: "دوره مرکب‌سازی مهم است" },
        { p: "یک نرخ سالانه واحد، وقتی سود ماهانه اضافه شود متفاوت رشد می‌کند: پایه زودتر بزرگ می‌شود و سود کمی بیشتر می‌شود. ماشین‌حساب از مرکب‌سازی ماهانه، سه‌ماهه و سالانه پشتیبانی می‌کند تا مقایسه صادقانه باشد." },
        { h: "خواندن جدول سال‌به‌سال" },
        { p: "جدول ماشین‌حساب هر سال سه عدد نشان می‌دهد: مانده حساب، مجموع آورده شما و سود کسب‌شده. فاصله دو عدد آخر دقیقاً همان چیزی است که مرکب‌سازی روی پول خودتان اضافه کرده است." },
        { tip: "این یک برآورد ریاضی است نه مشاوره مالی — حساب‌های واقعی هزینه، مالیات و ریسک هم دارند." },
      ],
    },
  },
]);

export const GUIDE_TOPICS: readonly GuideTopic[] = Object.freeze(["basics", "seo", "design", "money"]);

export function findGuide(slug: string): GuideArticle | null {
  return GUIDES.find((guide) => guide.slug === slug) ?? null;
}
