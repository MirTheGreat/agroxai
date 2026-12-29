/* AgroXAI bilingual dictionary (Persian / English) + language switcher engine. */
(function () {
  'use strict';

  var STORAGE_KEY = 'agroxai_lang';

  var DICT = {
    fa: {
      meta: {
        suffix: 'AgroXAI — توصیه هوشمند محصول برای کشاورزان'
      },
      common: {
        brand: 'AgroXAI',
        tagline: 'توصیه هوشمند محصول',
        navHome: 'خانه',
        navEngine: 'موتور پیش‌بینی',
        navCities: 'شهرهای ایران',
        navResearch: 'پژوهش و نتایج مقاله',
        navCode: 'کد پایتون',
        navCrops: 'دانشنامه محصولات',
        navData: 'داده‌ها و دانلود',
        menu: 'منو',
        skipToContent: 'پرش به محتوای اصلی',
        language: 'زبان',
        navLabel: 'ناوبری اصلی',
        loading: 'در حال بارگذاری مدل‌های AgroXAI…',
        loadError: 'خطا در بارگذاری داده‌های مدل: {msg} — لطفاً صفحه را از طریق یک سرور محلی (python -m http.server) باز کنید.',
        footer1: 'AgroXAI — بازسازی تعاملی مقاله‌ی «AgroXAI: Explainable AI-Driven Crop Recommendation System for Agriculture 4.0» (Turgut، Kök، Özdemir — IEEE BigData 2024).',
        footer2: 'همه‌ی محاسبات روی دستگاه خودتان انجام می‌شود و هیچ داده‌ای به اینترنت فرستاده نمی‌شود · دیتاست: Kaggle Crop Recommendation · مجوز مقاله: CC BY 4.0'
      },
      home: {
        title: 'این برنامه برای شما و زمین شماست — AgroXAI',
        badge1: 'IEEE BigData 2024',
        badge2: 'arXiv:2412.16196',
        badge3: 'کشاورزی ۴.۰ · هوش مصنوعی توضیح‌پذیر',
        h1a: 'AgroXAI: توصیه‌ی هوشمند و ',
        h1b: 'توضیح‌پذیر',
        h1c: ' محصول برای کشاورزی ۴.۰',
        lead: 'این پلتفرم برای <strong>کشاورزان</strong> است: ۷ عدد از خاک و هوای زمین خود وارد کنید تا <strong>مناسب‌ترین محصول</strong>، دلیل پیشنهاد، محصولات جایگزین و یک <strong>تحلیل کلی ساده</strong> را ببینید. همه‌ی محاسبات با ۸ الگوریتم هوش مصنوعی روی دستگاه خودتان انجام می‌شود.',
        ctaPrimary: 'شروع پیش‌بینی تعاملی',
        ctaSecondary: 'راهنمای استفاده',
        stats: [
          { value: '۲٬۲۰۰', label: 'نمونه‌ی آموزشی' },
          { value: '۲۲', label: 'کلاس محصول' },
          { value: '۷', label: 'ویژگی خاک و اقلیم' },
          { value: '۸', label: 'الگوریتم یادگیری ماشین' },
          { value: '۴', label: 'روش توضیح‌پذیری' },
          { value: '—', label: 'بهترین دقت (بازآموزی زنده)', dynamic: 'bestAcc' }
        ],
        pagesTitle: 'بخش‌های پلتفرم',
        pagesSub: 'از این بخش‌ها می‌توانید به همه‌ی امکانات سایت بروید.',
        pages: [
          { href: 'engine.html', icon: '🌱', title: 'موتور پیش‌بینی', desc: 'داده‌های زمین خود را وارد کنید و محصول پیشنهادی، دلیل تصمیم، جایگزین‌ها و تحلیل کلی را ببینید.', cta: 'ورود به موتور' },
          { href: 'cities.html', icon: '🗺️', title: 'شهرهای ایران', desc: 'نمونه‌های اقلیمی چند شهر ایران و نتایج ارزیابی مقاله در یک نگاه؛ روی هر شهر کلیک کنید.', cta: 'دیدن شهرها' },
          { href: 'research.html', icon: '📊', title: 'پژوهش و نتایج مقاله', desc: 'خلاصه‌ی مقاله، دیتاست، نمودار دقت، محک‌زنی الگوریتم‌ها، ماتریس درهم‌ریختگی و جدول شفافیت.', cta: 'مشاهده‌ی پژوهش' },
          { href: 'code.html', icon: '💻', title: 'کد پایتون', desc: 'کد کامل پایتون الگوریتم انتخاب‌شده با ظاهر IDE، هم‌راستا با داده‌های زمین شما و قابل کپی.', cta: 'دیدن کد' },
          { href: 'crops.html', icon: '📖', title: 'دانشنامه محصولات', desc: 'محدوده‌ی مطلوب ۷ ویژگی برای هر ۲۲ محصول؛ میانگین هر محصول را با یک کلیک به موتور بفرستید.', cta: 'دانشنامه' },
          { href: 'data.html', icon: '⬇️', title: 'داده‌ها و دانلود', desc: 'دیتاست، متن مقاله، مدل‌های آموزش‌دیده، نوت‌بوک و پکیج کامل Jupyter برای دانلود آفلاین.', cta: 'دانلود فایل‌ها' }
        ],
        guide: {
          kicker: 'راهنما',
          h2: 'این برنامه برای شما و زمین شماست — چه چیزی را حساب می‌کند؟',
          sub: 'توضیح ساده و کوتاه برای کشاورزان: هدف این پلتفرم چیست، چه چیزی را محاسبه و نمایش می‌دهد و چطور از آن استفاده کنید.',
          purposeTitle: 'هدف این پلتفرم',
          purposeP1: 'هدف <strong>AgroXAI</strong> این است که به شما کمک کند برای زمین خودتان <strong>مناسب‌ترین محصول</strong> را انتخاب کنید و <strong>دلیلش را به زبان ساده</strong> بفهمید.',
          purposeP2: 'شما ۷ عدد درباره‌ی خاک و هوای زمینتان وارد می‌کنید؛ برنامه با ۸ روش هوش مصنوعی (که روی ۲٬۲۰۰ نمونه‌ی واقعی کشاورزی آموزش دیده‌اند) این اعداد را بررسی می‌کند و به شما می‌گوید:',
          outputs: [
            { icon: '🌾', title: 'محصول پیشنهادی', desc: 'کدام محصول برای این شرایط مناسب‌تر است و با چه میزان اطمینان' },
            { icon: '🧠', title: 'دلیل پیشنهاد', desc: 'کدام ویژگی‌ها (مثل بارش یا پتاسیم) در این تصمیم بیشترین نقش را داشتند' },
            { icon: '🔁', title: 'محصولات جایگزین', desc: 'اگر بخواهید تنوع کشت داشته باشید، با چه تغییر کوچکی محصول دیگری هم مناسب می‌شود' },
            { icon: '📋', title: 'تحلیل کلی', desc: 'خلاصه‌ی بدون اصطلاح تخصصی: چه کاری انجام دهید و به چه چیزی توجه کنید' }
          ],
          inputsTitle: '۷ عددی که باید وارد کنید',
          inputsNote: 'این اعداد را می‌توانید از <strong>آزمایش خاک</strong> (نیتروژن، فسفر، پتاسیم و pH) و <strong>ایستگاه هواشناسی یا تجربه‌ی محلی</strong> (دما، رطوبت و بارش) به دست آورید.',
          inputUse: {
            N: 'قدرت رشد برگ و ساقه', P: 'ریشه‌زایی و گل‌دهی', K: 'کیفیت میوه و مقاومت به تنش',
            temperature: 'سرعت رشد و زمان گل‌دهی', humidity: 'میزان رطوبت هوا',
            ph: 'اسیدی یا قلیایی بودن خاک', rainfall: 'آب مورد نیاز دوره کشت'
          },
          inputWhere: {
            N: 'آزمایش خاک', P: 'آزمایش خاک', K: 'آزمایش خاک',
            temperature: 'هواشناسی / تجربه محلی', humidity: 'هواشناسی',
            ph: 'آزمایش خاک', rainfall: 'هواشناسی / بارندگی سال'
          },
          usualRange: 'بازه معمول',
          stepsTitle: 'راهنمای استفاده در ۴ گام',
          steps: [
            { title: 'داده‌های زمین را آماده کنید', desc: 'از آزمایش خاک (نیتروژن، فسفر، پتاسیم و pH) و هواشناسی منطقه (دما، رطوبت و بارش) ۷ عدد به دست بیاورید؛ یا فایل آماده‌ی خود را داشته باشید.' },
            { title: 'به «موتور پیش‌بینی» بروید و اعداد را وارد کنید', desc: 'هر ۷ مقدار را با اسلایدر یا کادر عددی وارد کنید، یا فایل CSV، JSON، Markdown یا PDF را در کادر بارگذاری رها کنید.' },
            { title: 'الگوریتم را انتخاب کنید و تحلیل را اجرا کنید', desc: 'حالت پیشنهادی «همه مدل‌ها (Ensemble)» است؛ با زدن دکمه‌ی «اجرای تحلیل و توضیح XAI» نتیجه و دلیل آن نمایش داده می‌شود.' },
            { title: 'نتیجه و «تحلیل کلی» را بخوانید', desc: 'محصول پیشنهادی، دلیل آن، محصولات جایگزین و خلاصه‌ی ساده را ببینید؛ در پایان گزارش را ذخیره یا چاپ کنید.' }
          ],
          ctaEngine: 'رفتن به موتور پیش‌بینی و وارد کردن داده‌ها',
          ctaResearch: 'دیدن داده‌ها و نتایج مقاله‌ی پژوهشی',
          notes: [
            { icon: '✅', title: '«اطمینان» یعنی چه؟', text: 'درصد اطمینان نشان می‌دهد شرایط زمین شما چقدر به الگوی این محصول نزدیک است؛ هر چه بالاتر، پیشنهاد مطمئن‌تر است.' },
            { icon: '⚠️', title: 'به چه چیزی توجه کنید؟', text: 'این برنامه یک دستیار تصمیم است، نه جایگزین آزمایش خاک و نظر کارشناس. برای تصمیم نهایی با مروج کشاورزی یا کارشناس مشورت کنید.' },
            { icon: '🔒', title: 'داده‌های شما کجا محاسبه می‌شود؟', text: 'همه‌ی محاسبات روی همین دستگاه شما انجام می‌شود و هیچ داده‌ای به اینترنت فرستاده نمی‌شود.' }
          ],
          glossaryTitle: 'واژه‌نامه به زبان ساده (اختیاری)',
          glossary: [
            { term: 'هوش مصنوعی / الگوریتم', desc: 'برنامه‌ای که از ۲٬۲۰۰ نمونه‌ی قبلی الگو یاد گرفته است. ما ۸ الگوریتم مختلف داریم که با هم مشورت می‌کنند.' },
            { term: 'Ensemble (همه‌ی مدل‌ها)', desc: 'حالت پیشنهادی: هر ۸ الگوریتم نظر می‌دهند و میانگین نظرها به‌عنوان نتیجه‌ی نهایی نمایش داده می‌شود.' },
            { term: 'SHAP (دلیل پیشنهاد)', desc: 'روشی که نشان می‌دهد هر ویژگی (مثل بارش یا پتاسیم) چقدر در پیشنهاد نهایی اثر مثبت یا منفی داشته است.' },
            { term: 'Counterfactual (سناریوی جایگزین)', desc: 'اگر یک یا چند ویژگی را کمی تغییر دهیم، چه محصول دیگری مناسب می‌شود؛ برای تنوع کشت مفید است.' },
            { term: 'pH', desc: 'اسیدی یا قلیایی بودن خاک؛ عدد ۷ خنثی است، کمتر از ۷ اسیدی و بیشتر از ۷ قلیایی.' }
          ]
        }
      },
      engine: {
        title: 'موتور پیش‌بینی — AgroXAI',
        kicker: 'محاسبه',
        h2: 'موتور پیش‌بینی — داده‌های زمین خود را وارد کنید',
        sub: 'این بخش از ابتدا خالی است و هیچ داده‌ای از پیش تعیین نشده؛ ۷ مقدار خاک و اقلیم زمین خود را وارد کنید (یا فایل را بارگذاری کنید) و نتیجه‌ی محاسبه را ببینید.',
        inputsTitle: '۱. ورودی‌های محیطی',
        clearBtn: 'پاک کردن ورودی‌ها',
        uploadLine: 'فایل را اینجا رها کنید یا <span class="link-like">انتخاب کنید</span>',
        uploadFormats: 'CSV · PDF · MD · JSON — استخراج خودکار ۷ پارامتر',
        progressLabel: 'مقادیر واردشده',
        progressCount: '{filled} از ۷',
        modelTitle: '۲. الگوریتم پیش‌بینی',
        runBtn: 'اجرای تحلیل و توضیح XAI',
        usualRange: 'بازه معمول',
        from: 'تا',
        emptyTitle: 'هنوز داده‌ای وارد نشده است',
        emptyP: 'برای دیدن پیشنهاد محصول، ابتدا ۷ مقدار خاک و اقلیم زمین خود را وارد کنید (یا فایل CSV، JSON، Markdown یا PDF را در کادر روبه‌رو بارگذاری کنید) و سپس دکمه‌ی <strong>«اجرای تحلیل و توضیح XAI»</strong> را بزنید.',
        emptyTips: [
          '🧪 اعداد نیتروژن، فسفر، پتاسیم و pH را از <strong>آزمایش خاک</strong> بگیرید.',
          '🌦️ دما، رطوبت و بارش را از <strong>ایستگاه هواشناسی</strong> یا تجربه‌ی محلی منطقه.',
          '📁 یا فایل آماده‌ی خود را در کادر بارگذاری رها کنید.'
        ],
        resultLive: '{name} · پیش‌بینی زنده',
        confidence: 'اطمینان',
        recommended: 'پیشنهاد',
        votesTitle: 'نظرسنجی ۸ مدل برای همین ورودی',
        votesSub: 'کلیک روی هر کارت، همان مدل را انتخاب می‌کند',
        voteAgree: '✓ هم‌رأی',
        voteDisagree: '✗ اختلاف',
        shapTitle: 'تحلیل SHAP — سهم هر ویژگی در این تصمیم',
        legendPos: 'افزایش‌دهنده احتمال',
        legendNeg: 'کاهنده احتمال',
        shapClass: 'محصول مورد توضیح',
        shapAuto: 'پیشنهاد مدل (خودکار)',
        shapBaseline: 'خط پایه',
        shapBaseDataset: 'میانگین دیتاست',
        shapBaseCrop: 'میانگین محصول پیشنهادی',
        viewBar: 'میله‌ای',
        viewWaterfall: 'آبشاری',
        shapNote: 'کلاس توضیح‌داده‌شده: «{crop}» ({cropEn}) · خط پایه: {baseline} {base} → خروجی {out} · مجموع سهم‌ها: {sum} واحد درصد (برابری دقیق با اختلاف خروجی و خط پایه).',
        baselineLabel: 'میانگین دیتاست',
        baselineCropLabel: 'میانگین محصول پیشنهادی',
        baseWord: 'خط پایه',
        outputWord: 'خروجی مدل',
        shapUnit: 'واحد درصد',
        sensTitle: 'حساسیت محلی (منحنی احتمال)',
        sensSub: 'تغییر یک ویژگی با ثابت نگه‌داشتن بقیه',
        sensX: 'مقدار ویژگی',
        sensTooltip: '{feature}: مقدار {x} → احتمال {p}',
        sensRule: 'با تغییر «{feature}» از {from} به {to} {unit}، احتمال «{crop}» از {p1} به {p2} می‌رسد ({dir} {delta} واحد درصد).',
        sensDirUp: 'افزایش',
        sensDirDown: 'کاهش',
        sensEmpty: 'در این ورودی، تغییر تک‌ویژگی جهش معناداری در احتمال «{crop}» ایجاد نمی‌کند؛ تصمیم مدل به ترکیب چند ویژگی وابسته است.',
        importanceTitle: 'اهمیت جهانی ویژگی‌ها (Permutation Importance)',
        importanceTip: 'افت دقت: {v} واحد درصد',
        reasoningTitle: 'تفسیر زراعی',
        reasoningBadge: 'SHAP · Exact Shapley',
        exportCsv: 'خروجی CSV تحلیل',
        exportJson: 'خروجی JSON',
        copySummary: 'کپی خلاصه',
        copyLink: 'کپی لینک تحلیل',
        cfTitle: 'سناریوهای جایگزین (Counterfactual)',
        cfBadge: 'بازتولید Tables IV–V مقاله',
        cfIntro: 'کمترین تغییر لازم در ورودی‌ها تا محصول دیگری برای همین زمین بهترین گزینه شود (حداکثر ۳ ویژگی، با اولویت ویژگی‌های قابل مدیریت مانند N، P، K و pH).',
        cfLoading: 'در حال جست‌وجوی کمترین تغییر برای محصولات جایگزین…',
        cfConfidenceAfter: 'اطمینان پس از تغییر: {p}',
        cfSentence: 'برای کشت «{crop}» به‌جای «{current}» در همین زمین: {sentence}. ویژگی‌های بدون تغییر: {unchanged}.',
        cfSentencePart: '{feature} را از {from} به {to}{unit} {dir} دهید',
        cfIncrease: 'افزایش', cfDecrease: 'کاهش',
        cfNone: 'با حداکثر ۳ تغییر در محدوده‌ی مجاز دیتاست، محصول جایگزینی با اطمینان ≥ ۵۵٪ پیدا نشد — این ورودی در ناحیه‌ی کاملاً قطعیِ «{crop}» قرار دارد.',
        summaryKicker: 'تحلیل کلی',
        summaryH2: 'خلاصه‌ی ساده و عملی برای کشاورز',
        summarySub: 'بدون اصطلاحات پیچیده: نتیجه‌ی همه‌ی نمودارها و ماتریس‌ها به زبان ساده یعنی چه و گام بعدی چیست؟',
        summaryEmpty: 'پس از وارد کردن داده‌های زمین و اجرای تحلیل در موتور پیش‌بینی، توصیه‌ی نهایی و نکته‌های کاربردی اینجا نمایش داده می‌شود.',
        summaryGoEngine: 'رفتن به موتور پیش‌بینی',
        summaryFinalKicker: 'پیشنهاد نهایی برای زمین شما',
        summaryFinalCrop: 'کشت «{crop}»',
        summaryComputedWith: 'محاسبه با <strong>{model}</strong> · سطح اطمینان: <strong>{conf}</strong> ({word})',
        summaryConfWord: ['پایین', 'متوسط', 'بالا', 'بسیار بالا'],
        summaryMeter: 'اطمینان مدل',
        summaryPrint: '🖨 چاپ / ذخیره PDF',
        summaryWhy: '✅ چرا این محصول پیشنهاد شد؟',
        summaryWhyPos: 'مهم‌ترین ویژگی‌هایی که شرایط زمین شما را به «{crop}» نزدیک کرده‌اند: {list}. یعنی این ویژگی‌ها در تصمیم مدل اثر مثبت داشته‌اند.',
        summaryWhyNeg: 'در مقابل، {list} کمی شرایط را سخت‌تر کرده‌اند؛ اگر بتوانید آن‌ها را به محدوده‌ی مناسب‌تر برسانید، اطمینان پیشنهاد هم بیشتر می‌شود.',
        summaryWhyNeutral: 'اثر همه‌ی ویژگی‌ها تقریباً متعادل بوده است.',
        summaryLand: '🔎 وضعیت زمین شما در مقایسه با الگوی «{crop}»',
        summaryLandGood: 'هر ۷ ویژگی واردشده در محدوده‌ی معمول این محصول قرار دارند — شرایط زمین شما با نیازهای آن هم‌خوانی خوبی دارد. ✅',
        summaryLandBad: '<strong>{feature} ({sym}):</strong> مقدار شما {value}{unit}، {dir} از محدوده‌ی معمول «{crop}» ({min} تا {max}{unit}) است. {advice}.',
        summaryLow: 'کمی کمتر', summaryHigh: 'کمی بیشتر',
        summaryAlternatives: '🔁 تنوع کشت و محصولات جایگزین',
        summaryAltComputing: 'در حال جست‌وجوی سناریوهای جایگزین…',
        summaryAltNone: 'با حداکثر ۳ تغییر کوچک در ورودی‌ها، محصول جایگزین دیگری با اطمینان کافی پیدا نشد؛ یعنی این زمین در ناحیه‌ی کاملاً قطعیِ «{crop}» قرار دارد.',
        summaryAltList: 'با تغییر {changes}',
        summaryAltFoot: 'اگر امکان این تغییرها را دارید، این محصولات هم برای زمین شما گزینه‌ی خوبی هستند و باعث تنوع کشت می‌شوند.',
        summaryNext: '📌 گام‌های پیشنهادی بعدی',
        summaryNextItems: [
          'این نتیجه را با مشاهدات میدانی، آزمایش خاک و تجربه‌ی سال‌های قبل زمین خود مقایسه کنید.',
          'اگر اطمینان پایین یا متوسط است یا شرایط زمین با محدوده‌ی معمول محصول فاصله دارد، قبل از کشت با کارشناس یا مروج کشاورزی مشورت کنید.',
          'برای تصمیم مطمئن‌تر، داده‌های به‌روزتر (آزمایش خاک جدید و بارش سال جاری) وارد کنید.',
          'گزارش این تحلیل را با دکمه‌های «خروجی CSV / JSON» یا چاپ صفحه ذخیره کنید تا همراه خود داشته باشید.'
        ],
        summaryFoot: 'این تحلیل خودکار است و جای مشاوره‌ی کارشناسی را نمی‌گیرد · مدل: {model} · روش توضیح: SHAP · الگوریتم‌های پشت صحنه: ۸ مدل یادگیری ماشین + Ensemble',
        advice: {
          N: 'درباره‌ی مصرف کود نیتروژنی (مثل اوره) با کارشناس خاک مشورت کنید',
          P: 'درباره‌ی تأمین فسفر خاک (کود فسفاته) با کارشناس مشورت کنید',
          K: 'درباره‌ی تأمین پتاسیم خاک (کود پتاسه) با کارشناس مشورت کنید',
          ph: 'برای اصلاح اسیدیته‌ی خاک (آهک برای خاک اسیدی یا گوگرد برای خاک قلیایی) از کارشناس راهنمایی بگیرید',
          temperature: 'دما را نمی‌شود تغییر داد؛ زمان کشت و انتخاب رقم را با اقلیم منطقه هماهنگ کنید',
          humidity: 'رطوبت هوا را با زمان کشت و انتخاب رقم مناسب اقلیم در نظر بگیرید',
          rainfall: 'با توجه به بارش منطقه، برنامه‌ی آبیاری یا رقم مقاوم به خشکی را با کارشناس بررسی کنید'
        },
        hints: {
          ensemble: 'حالت پیش‌فرض: میانگین احتمال ۸ مدل ناهمگون (Soft Voting). هم‌زمان همه‌ی مدل‌ها محاسبه و مقایسه می‌شوند.',
          mlp: 'MLP (مدل شبکه‌ی عصبی مقاله): لایه‌های پنهان (10, 30, 50, 25)، ReLU، بهینه‌ساز Adam و alpha=0.5 — دقت زنده ۹۹.۰۹٪.',
          rf: 'جنگل تصادفی: ۸۹ درخت با معیار آنتروپی و عمق ۹ — بالاترین دقت در بازآموزی زنده.',
          xgb: 'XGBoost: تقویت گرادیانی با ۶۰ درخت، عمق ۶ و نرخ یادگیری ۰.۳.',
          lgbm: 'LightGBM: GBDT برگ‌محور با ۶۰ درخت و ۳۱ برگ.',
          dt: 'درخت تصمیم: قواعد «اگر–آنگاه» شفاف با معیار Gini و حداقل ۴ نمونه برای شکافت.',
          svm: 'SVM با کرنل RBF و استانداردسازی ویژگی‌ها؛ ۲۳۱ دسته‌بند دوتایی One-vs-One با کالیبراسیون Platt.',
          gnb: 'بیز ساده‌ی گاوسی: سریع‌ترین مدل با فرض استقلال شرطی ویژگی‌ها.',
          knn: 'KNN با ۵ همسایه‌ی نزدیک و وزن 1/distance روی ویژگی‌های استانداردشده.'
        },
        reasoning: {
          intro: 'مدل <strong>{model}</strong> برای شرایط فعلی خاک و اقلیم، کشت <strong>{icon} «{crop}» ({cropEn})</strong> را با اطمینان <span class="hl-pos">{conf}</span> پیشنهاد می‌دهد. {note}.',
          explainedOther: 'توجه: این توضیح برای کلاس انتخابی «{crop}» است، نه محصول پیشنهادی.',
          posLine: 'محرک‌های اصلی <span class="hl-pos">افزایش‌دهنده‌ی احتمال</span> این محصول: {list}.',
          negLine: 'عواملی که احتمال این محصول را <span class="hl-neg">کاهش</span> داده‌اند: {list}. این موارد محدودیت‌های اقلیمی برای رسیدن به پتانسیل کامل این کشت هستند.',
          noNeg: 'هیچ ویژگی‌ای اثر کاهنده‌ی معناداری بر این تصمیم نداشته است.',
          analysisTitle: 'تحلیل زراعی مهم‌ترین ویژگی‌ها:',
          fieldItem: '<strong>{feature} ({sym})</strong> = <span class="num">{value}</span> {unit} — میانگین مطلوب «{crop}»: <span class="num">{mean}</span> {unit}؛ مقدار فعلی {status}. اثر در تصمیم: <span class="{cls}">{pp}</span> واحد درصد — {role}.',
          statusIn: 'در <span class="hl-pos">محدوده‌ی معمول</span> این محصول قرار دارد',
          statusHigh: 'از بیشینه‌ی معمول این محصول ({max}) <span class="hl-neg">بیشتر</span> است',
          statusLow: 'از کمینه‌ی معمول این محصول ({min}) <span class="hl-neg">کمتر</span> است',
          alternatives: 'گزینه‌های جایگزین برای تنوع کشت: {list}. اگر احتمال محصول پیشنهادی کمتر از ۷۰٪ باشد، فاصله‌ی کم گزینه‌ها نشان می‌دهد شرایط اقلیمی نزدیک به مرز چند کشت است.',
          method: 'روش توضیح: SHAP دقیق مبتنی بر Coalition روی ۲<sup>۷</sup> = ۱۲۸ ترکیب از ۷ ویژگی؛ خط پایه = {baseline}؛ مقدار پایه {base} و خروجی مدل {out} · کلاس توضیح‌داده‌شده: «{crop}».'
        },
        toasts: {
          preset: 'نمونه‌ی «{name}» بارگذاری شد',
          cleared: 'ورودی‌ها پاک شد؛ آماده‌ی داده‌های جدید',
          analyzed: 'تحلیل انجام شد: {model}',
          missing: 'لطفاً ابتدا این {n} مقدار را وارد کنید: {list}',
          uploadOk: 'پارامترها از فایل «{name}» بارگذاری شد',
          uploadBad: 'فایل «{name}» معتبر است اما ۷ پارامتر لازم (N, P, K, temperature, humidity, ph, rainfall) پیدا نشد.',
          uploadExtract: '✓ استخراج از «{name}»: {list}',
          uploadOtherFixed: ' — {n} مقدار دیگر بدون تغییر ماند.',
          uploadFormat: 'فرمت «{ext}» پشتیبانی نمی‌شود. فرمت‌های مجاز: CSV، PDF، MD، JSON',
          reading: 'در حال پردازش «{name}» ...',
          readError: 'خطا در خواندن فایل: {msg}',
          pdfError: 'خطا در خواندن PDF: {msg} — می‌توانید فایل CSV/JSON/MD بدهید.',
          csvDone: 'فایل CSV تحلیل دانلود شد',
          jsonDone: 'خروجی JSON دانلود شد',
          summaryCopied: 'خلاصه‌ی تحلیل کپی شد',
          linkCopied: 'لینک تحلیل (همراه با ورودی‌ها و مدل) کپی شد',
          copyFailed: 'کپی ناموفق بود',
          zipDone: 'پکیج کامل (نوت‌بوک + دیتاست + کد) دانلود شد',
          zipMissing: 'داده‌ی پکیج بارگذاری نشده است',
          cropMean: 'میانگین ویژگی‌های «{crop}» وارد شد'
        }
      },
      cities: {
        title: 'شهرهای ایران و نتایج مقاله — AgroXAI',
        kicker: 'تحلیل منطقه‌ای',
        h2: 'شهرهای ایران و نتایج ارزیابی مقاله',
        sub: 'روی هر شهر کلیک کنید تا تحلیل نمونه‌ی اقلیمی آن شهر نمایش داده شود؛ در کنار آن، نتایجی که مقاله برای ارزیابی مدل‌ها روی دیتاست گزارش کرده نیز آمده است.',
        cardsTitle: 'نمونه‌های اقلیمی شهرهای ایران',
        cardsSub: 'این مقادیر نمونه‌ای و تقریبی برای آشنایی با اقلیم‌های مختلف ایران است (نرمال رسمی هواشناسی نیست)؛ محاسبه‌ی زمین واقعی خودتان را در «موتور پیش‌بینی» انجام دهید.',
        clickHint: 'برای دیدن تحلیل، کلیک کنید',
        placeholder: 'برای دیدن تحلیل، روی یکی از کارت‌های شهر در بالا کلیک کنید.',
        analysisTitle: 'تحلیل نمونه‌ی اقلیمی: {city}',
        analysisSub: 'پیش‌بینی با حالت Ensemble (میانگین ۷ الگوریتم) روی مقادیر نمونه‌ی این شهر',
        ensemblePrediction: 'محصول پیشنهادی برای این اقلیم',
        topCrops: 'سه محصول برتر',
        whyTitle: 'مهم‌ترین عوامل (SHAP)',
        altTitle: 'سناریوهای جایگزین (Counterfactual)',
        altNone: 'با حداکثر ۳ تغییر کوچک، محصول جایگزین دیگری با اطمینان کافی پیدا نشد.',
        altItem: 'با تغییر {changes} → «{crop}» با اطمینان {p}',
        loadInEngine: 'باز کردن این شهر در موتور پیش‌بینی و تغییر اعداد',
        paperTitle: 'نتایجی که مقاله روی دیتاست گزارش کرده',
        paperSub: 'مقاله (Table III) دقت ۶ مدل را پس از آموزش روی ۲٬۲۰۰ نمونه و ارزیابی روی مجموعه آزمون گزارش کرده است.',
        paperNote: 'در مقاله، Random Forest با دقت ۹۹.۲۴٪ بهترین مدل بود و Decision Tree با ۹۸.۴۸٪ در رتبه‌ی دوم قرار گرفت. نتایج کامل، ماتریس درهم‌ریختگی و مقایسه با بازآموزی زنده در صفحه‌ی پژوهش آمده است.',
        paperLink: 'مشاهده‌ی نتایج کامل مقاله ←',
        liveTitle: 'بازآموزی زنده در این پلتفرم',
        liveSub: 'دقت مدل‌ها روی همان دیتاست و همان تقسیم ۸۰/۲۰ (۴۴۰ نمونه آزمون):',
        tableModel: 'مدل', tableAccuracy: 'دقت', tableF1: 'F1', tablePaper: 'دقت مقاله', tableLive: 'دقت زنده'
      },
      research: {
        title: 'پژوهش و نتایج مقاله — AgroXAI',
        kicker: 'داده‌های پژوهش',
        h2: 'داده‌ها و نتایج مقاله AgroXAI (IEEE BigData 2024)',
        sub: 'همه‌ی داده‌های مقاله یک‌جا: خلاصه‌ی پژوهشی، دیتاست، نتایج، روش‌های توضیح‌پذیری و جدول شفافیت.',
        whyTitle: 'از Agriculture 4.0 تا مدل‌های جدولی شفاف',
        whyP1: '<strong>کشاورزی ۴.۰</strong> تصمیم‌گیری مزرعه را به سمت سامانه‌های متصل، داده‌محور و مستقر روی <em>لبه (Edge)</em> می‌برد. پردازش تصویر و شبکه‌های عمیق سنگین برای دستگاه‌های کم‌توان گران و «جعبه‌سیاه» هستند؛ اما داده‌های خاک و اقلیم <strong>جدولی و کم‌بُعد</strong> هستند.',
        whyP2: 'مدل‌های یادگیری نظارت‌شده‌ی جدولی روی همین ۷ ویژگی، در کسری از ثانیه و حتی روی گره‌ی لبه اجرا می‌شوند و دقت بالای ۹۵٪ می‌گیرند. مهم‌تر آن‌که می‌توان تصمیم‌شان را با <strong>SHAP، ELI5، LIME و Counterfactual</strong> برای کشاورز توضیح داد.',
        whyLi: ['اجرای سریع روی گره‌ی لبه، بدون نیاز به GPU', 'توضیح محلی (چرا این محصول؟) و جهانی (کدام ویژگی‌ها مهم‌اند؟)', 'پیشنهاد محصولات جایگزین برای <strong>تنوع کشت</strong> (Counterfactual)'],
        datasetTitle: 'مشخصات دیتاست',
        datasetBadge: '۲٬۲۰۰ ردیف · ۱۰۰ نمونه در هر محصول',
        cropsTitle: '۲۲ کلاس محصول',
        cropsHint: '(برای دیدن توضیح، هاور کنید)',
        paperChartTitle: 'نتایج مقاله (جدول III)',
        paperChartNote: 'دقت مدل‌های آموزش‌دیده روی همان دیتاست (٪)',
        paperText: 'در مقاله، <strong>Random Forest</strong> با دقت <strong>۹۹.۲۴٪</strong> بهترین مدل بود و Decision Tree با ۹۸.۴۸٪ در رتبه‌ی دوم. روش‌های XAI نشان دادند رطوبت، بارش، فسفر و پتاسیم تعیین‌کننده‌ترین ویژگی‌ها هستند.',
        xaiTitle: 'روش‌های توضیح‌پذیری مقاله',
        benchKicker: 'داده‌های پژوهش',
        benchH2: 'عملکرد الگوریتم‌ها روی دیتاست مقاله',
        benchSub: 'این اعداد از ارزیابی همه‌ی الگوریتم‌ها روی مجموعه‌ی آزمون ۴۴۰ نمونه‌ای دیتاست مقاله به‌دست آمده‌اند؛ نه داده‌های زمین شما.',
        benchChartTitle: 'نمودار مقایسه‌ی متریک‌ها',
        cmTitle: 'ماتریس درهم‌ریختگی — {model}',
        cmTitlePrefix: 'ماتریس درهم‌ریختگی —',
        cmSub: 'قطر اصلی = پیش‌بینی‌های صحیح',
        cmLegend: '۰ (کم) → بیشترین تعداد (تیره)',
        transTitle: 'انطباق با مقاله (شفافیت علمی)',
        transSub: 'پارامترها و دقت‌های گزارش‌شده در مقاله در برابر بازآموزی زنده',
        thModel: 'مدل', thPaperParams: 'پارامترهای مقاله (Table I)', thPaperAcc: 'دقت مقاله (Table III)', thLiveConfig: 'پیکربندی زنده', thLiveAcc: 'دقت زنده',
        thAccuracy: 'دقت (Accuracy)', thPrecision: 'دقت پیش‌بینی (Precision)', thRecall: 'بازخوانی (Recall)', thF1: 'امتیاز F1',
        colN: 'نیتروژن', colP: 'فسفر', colK: 'پتاسیم', colT: 'دما (°C)', colH: 'رطوبت (%)', colPH: 'pH', colR: 'بارش (mm)',
        statsTitle: 'میانگین ویژگی‌های هر محصول در دیتاست',
        statsSub: '۲۲ محصول × ۷ ویژگی',
        colCrop: 'محصول'
      },
      code: {
        title: 'کد پایتون الگوریتم‌ها — AgroXAI',
        kicker: 'کد پایتون',
        h2: 'کد الگوریتم‌ها — هم‌راستا با داده‌های جدید شما',
        sub: 'کد پایتون همان الگوریتمی که انتخاب می‌کنید؛ اگر در موتور پیش‌بینی داده‌ای وارد کرده باشید، همان مقادیر به‌صورت خودکار داخل کد قرار می‌گیرد.',
        nbPillLabel: 'الگوریتم انتخاب‌شده',
        withInputs: '✓ داده‌ی زمین شما از موتور پیش‌بینی برداشته شد و داخل کد قرار گرفت',
        withoutInputs: '— هنوز داده‌ای وارد نکرده‌اید؛ مقادیر خود را در موتور پیش‌بینی وارد کنید تا اینجا قرار بگیرد',
        ideStatusModel: 'مدل: {model}',
        ideExplorer: 'EXPLORER',
        ideInputs: 'ورودی‌های شما',
        ideInputEmpty: 'هنوز مقداری وارد نشده است؛ پس از وارد کردن داده‌های زمین در موتور پیش‌بینی، مقادیر شما اینجا و داخل کد قرار می‌گیرد.',
        idePending: '— منتظر داده‌ی شما',
        ideReady: '✓ داده‌ی زمین شما در کد قرار گرفت',
        copy: 'کپی', copied: '✓ کپی شد',
        copyAria: 'کپی کد این سلول',
        cellTab: 'سلول {n} · {title}',
        zipBtn: 'دانلود پکیج کامل (.zip): نوت‌بوک + دیتاست + کد',
        nbBtn: 'دانلود فقط نوت‌بوک (.ipynb)',
        userInputTitle: 'پیش‌بینی برای زمین شما (داده‌های جدید)',
        goEngine: 'ورود به موتور پیش‌بینی'
      },
      crops: {
        title: 'دانشنامه محصولات — AgroXAI',
        kicker: 'دانشنامه',
        h2: '۲۲ محصول و محدوده‌ی مطلوب ویژگی‌ها',
        sub: 'محدوده‌ی هر ویژگی از نمونه‌های واقعی همین محصول در دیتاست مقاله استخراج شده است؛ برای آشنایی با محصولات ببینید یا با یک کلیک میانگین آن را برای آزمایش در موتور پیش‌بینی بفرستید.',
        apply: 'اعمال میانگین و رفتن به موتور',
        applied: 'میانگین ویژگی‌های «{crop}» در موتور پیش‌بینی بارگذاری شد'
      },
      data: {
        title: 'داده‌ها و دانلود — AgroXAI',
        kicker: 'فایل‌های داده',
        h2: 'مقاله، دیتاست و خروجی‌های مدل',
        sub: 'همه‌ی فایل‌های لازم برای بازتولید نتایج، به‌صورت آفلاین در پوشه‌ی data/',
        files: [
          { tag: 'CSV', name: 'دیتاست Crop Recommendation', desc: '۲٬۲۰۰ نمونه × ۷ ویژگی × ۲۲ محصول', path: 'data/Crop_recommendation.csv' },
          { tag: 'MD', name: 'مقاله‌ی AgroXAI (متن کامل ساختاریافته)', desc: 'خلاصه، روش‌ها، جداول نتایج و منابع', path: 'data/AgroXAI_Article.md' },
          { tag: 'MD', name: 'متن کامل مقاله (Full text)', desc: 'متن کامل بخش‌ها و منابع مقاله arXiv:2412.16196', path: 'data/AgroXAI_FullText.md' },
          { tag: 'PDF', name: 'نسخه‌ی اصلی مقاله arXiv:2412.16196', desc: 'IEEE BigData 2024 · CC BY 4.0', path: 'source/arxiv_2412.16196.pdf' },
          { tag: 'JSON', name: 'پارامترهای آموزش‌دیده‌ی ۸ مدل + Ensemble', desc: 'درخت‌ها، SVM، KNN، NB، MLP، متریک‌ها و SHAP', path: 'data/models.json' },
          { tag: 'IPYNB', name: 'نوت‌بوک کامل Jupyter', desc: 'کد پایتون قابل اجرا برای بازتولید همه‌ی نتایج', path: 'data/AgroXAI_Notebook.ipynb' },
          { tag: 'JSON', name: 'فراداده‌ی ساختاریافته‌ی مقاله', desc: 'نویسندگان، چکیده، جداول و فایل‌ها', path: 'data/paper.json' },
          { tag: 'PY', name: 'اسکریپت آموزش و خروجی مدل‌ها', desc: '۸ مدل + پارامترها، خروجی models.json', path: 'python/train_and_export.py' },
          { tag: 'ZIP', name: 'پکیج کامل Jupyter (نوت‌بوک + دیتاست + کد)', desc: 'دانلود یکجا برای اجرای آفلاین در Jupyter', action: 'download-zip' }
        ],
        usageTitle: 'راهنمای استفاده از پکیج دانلودی',
        usageSteps: [
          'فایل AgroXAI_Jupyter_Package.zip را از همین صفحه دانلود و از حالت فشرده خارج کنید.',
          'در پوشه‌ی استخراج‌شده دستور pip install -r requirements.txt را اجرا کنید.',
          'دستور jupyter notebook AgroXAI_Notebook.ipynb را اجرا کنید و سلول‌ها را به ترتیب اجرا کنید.',
          'دیتاست در پوشه‌ی data کنار نوت‌بوک قرار دارد؛ نیازی به دانلود جداگانه نیست.'
        ]
      }
    },

    en: {
      meta: {
        suffix: 'AgroXAI — Smart crop recommendations for farmers'
      },
      common: {
        brand: 'AgroXAI',
        tagline: 'Explainable crop recommendation',
        navHome: 'Home',
        navEngine: 'Prediction Engine',
        navCities: 'Iran Cities',
        navResearch: 'Research & Results',
        navCode: 'Python Code',
        navCrops: 'Crop Encyclopedia',
        navData: 'Data & Downloads',
        menu: 'Menu',
        skipToContent: 'Skip to main content',
        language: 'Language',
        navLabel: 'Main navigation',
        loading: 'Loading AgroXAI models…',
        loadError: 'Failed to load model data: {msg} — please open the site via a local server (python -m http.server).',
        footer1: 'AgroXAI — interactive rebuild of "AgroXAI: Explainable AI-Driven Crop Recommendation System for Agriculture 4.0" (Turgut, Kök, Özdemir — IEEE BigData 2024).',
        footer2: 'Every calculation runs on your own device; no data leaves your machine · Dataset: Kaggle Crop Recommendation · Paper license: CC BY 4.0'
      },
      home: {
        title: 'This app is for you and your land — AgroXAI',
        badge1: 'IEEE BigData 2024',
        badge2: 'arXiv:2412.16196',
        badge3: 'Agriculture 4.0 · Explainable AI',
        h1a: 'AgroXAI: smart, ',
        h1b: 'explainable',
        h1c: ' crop recommendations for Agriculture 4.0',
        lead: 'This platform is built for <strong>farmers</strong>: enter 7 numbers about your soil and climate to see the <strong>best crop</strong>, the reason behind it, alternative crops and a <strong>simple overall summary</strong>. Everything is computed by 8 machine-learning algorithms right on your own device.',
        ctaPrimary: 'Start interactive prediction',
        ctaSecondary: 'How to use',
        stats: [
          { value: '2,200', label: 'training samples' },
          { value: '22', label: 'crop classes' },
          { value: '7', label: 'soil & climate features' },
          { value: '8', label: 'ML algorithms' },
          { value: '4', label: 'explainability methods' },
          { value: '—', label: 'best live accuracy', dynamic: 'bestAcc' }
        ],
        pagesTitle: 'Platform sections',
        pagesSub: 'Use these links to jump to any part of the site.',
        pages: [
          { href: 'engine.html', icon: '🌱', title: 'Prediction Engine', desc: 'Enter your field data and see the recommended crop, the reasoning, alternatives and a plain-language summary.', cta: 'Open engine' },
          { href: 'cities.html', icon: '🗺️', title: 'Iran Cities', desc: 'Climate samples for several Iranian cities and the paper’s evaluation results at a glance; click any city.', cta: 'View cities' },
          { href: 'research.html', icon: '📊', title: 'Research & Paper Results', desc: 'Paper summary, dataset, accuracy chart, model benchmarks, confusion matrix and transparency table.', cta: 'Open research' },
          { href: 'code.html', icon: '💻', title: 'Python Code', desc: 'The full Python code of the selected algorithm in an IDE-style view, aligned with your data and ready to copy.', cta: 'View code' },
          { href: 'crops.html', icon: '📖', title: 'Crop Encyclopedia', desc: 'Typical ranges of the 7 features for all 22 crops; send any crop’s average to the engine with one click.', cta: 'Open encyclopedia' },
          { href: 'data.html', icon: '⬇️', title: 'Data & Downloads', desc: 'Dataset, article, trained models, notebook and the full Jupyter package for offline use.', cta: 'Download files' }
        ],
        guide: {
          kicker: 'Guide',
          h2: 'This app is for you and your land — what does it compute?',
          sub: 'A short, plain-language guide for farmers: what the platform is for, what it calculates and shows, and how to use it.',
          purposeTitle: 'What this platform is for',
          purposeP1: '<strong>AgroXAI</strong> helps you choose the <strong>best crop</strong> for your land and understand <strong>why</strong> in simple words.',
          purposeP2: 'You enter 7 numbers about your soil and weather; the app checks them with 8 AI methods (trained on 2,200 real farming samples) and tells you:',
          outputs: [
            { icon: '🌾', title: 'Recommended crop', desc: 'Which crop fits these conditions best and with what confidence' },
            { icon: '🧠', title: 'Why this crop', desc: 'Which features (such as rainfall or potassium) mattered most in this decision' },
            { icon: '🔁', title: 'Alternative crops', desc: 'For crop diversity, which small changes would make another crop suitable' },
            { icon: '📋', title: 'Overall summary', desc: 'A jargon-free summary: what to do and what to watch out for' }
          ],
          inputsTitle: 'The 7 numbers to enter',
          inputsNote: 'Get these from a <strong>soil test</strong> (nitrogen, phosphorus, potassium and pH) and a <strong>weather station or local experience</strong> (temperature, humidity and rainfall).',
          inputUse: {
            N: 'leaf and stem growth', P: 'root growth and flowering', K: 'fruit quality and stress tolerance',
            temperature: 'growth speed and flowering time', humidity: 'air humidity',
            ph: 'how acidic or alkaline the soil is', rainfall: 'water needed during the season'
          },
          inputWhere: {
            N: 'soil test', P: 'soil test', K: 'soil test',
            temperature: 'weather service / local experience', humidity: 'weather service',
            ph: 'soil test', rainfall: 'weather service / annual rainfall'
          },
          usualRange: 'usual range',
          stepsTitle: 'How to use it in 4 steps',
          steps: [
            { title: 'Prepare your field data', desc: 'Collect 7 numbers from a soil test (N, P, K, pH) and local weather data (temperature, humidity, rainfall); or have your file ready.' },
            { title: 'Go to the Prediction Engine and enter them', desc: 'Use the sliders or number boxes for all 7 values, or drop a CSV, JSON, Markdown or PDF file into the upload box.' },
            { title: 'Pick an algorithm and run the analysis', desc: 'The default is “All Models Ensemble”; press “Run analysis & XAI explanation” to see the result and its reasons.' },
            { title: 'Read the result and the Overall Summary', desc: 'Review the recommended crop, the reasons, alternative crops and the simple summary; then save or print the report.' }
          ],
          ctaEngine: 'Go to the Prediction Engine and enter data',
          ctaResearch: 'See the research data and paper results',
          notes: [
            { icon: '✅', title: 'What does “confidence” mean?', text: 'Confidence shows how close your conditions are to this crop’s pattern; the higher it is, the stronger the suggestion.' },
            { icon: '⚠️', title: 'What to watch out for', text: 'This app is a decision aid, not a replacement for a soil test and an expert. Consult an extension agent or agronomist before the final decision.' },
            { icon: '🔒', title: 'Where is my data computed?', text: 'Everything runs on your own device; no data is ever sent to the internet.' }
          ],
          glossaryTitle: 'Simple glossary (optional)',
          glossary: [
            { term: 'AI / algorithm', desc: 'A program that learned patterns from 2,200 previous samples. We have 8 different algorithms that vote together.' },
            { term: 'Ensemble (All models)', desc: 'The recommended mode: all 8 algorithms give their opinion and the average is shown as the final result.' },
            { term: 'SHAP (why this crop)', desc: 'A method that shows how much each feature (e.g. rainfall or potassium) pushed the suggestion up or down.' },
            { term: 'Counterfactual (alternative scenario)', desc: 'If we change one or two features slightly, which other crop becomes suitable — useful for crop diversity.' },
            { term: 'pH', desc: 'How acidic or alkaline the soil is; 7 is neutral, lower is acidic and higher is alkaline.' }
          ]
        }
      },
      engine: {
        title: 'Prediction Engine — AgroXAI',
        kicker: 'Compute',
        h2: 'Prediction Engine — enter your field data',
        sub: 'This section starts empty — no pre-filled data. Enter the 7 soil and climate values of your own field (or upload a file) and see the result.',
        inputsTitle: '1. Environmental inputs',
        clearBtn: 'Clear inputs',
        uploadLine: 'Drop a file here or <span class="link-like">choose one</span>',
        uploadFormats: 'CSV · PDF · MD · JSON — extract the 7 parameters automatically',
        progressLabel: 'Values entered',
        progressCount: '{filled} of 7',
        modelTitle: '2. Prediction algorithm',
        runBtn: 'Run analysis & XAI explanation',
        usualRange: 'usual range',
        from: 'to',
        emptyTitle: 'No data entered yet',
        emptyP: 'To see the crop suggestion, first enter the 7 soil and climate values of your field (or upload a CSV, JSON, Markdown or PDF file) and then press <strong>“Run analysis & XAI explanation”</strong>.',
        emptyTips: [
          '🧪 Get nitrogen, phosphorus, potassium and pH from a <strong>soil test</strong>.',
          '🌦️ Get temperature, humidity and rainfall from a <strong>weather station</strong> or local experience.',
          '📁 Or drop your own ready file into the upload box.'
        ],
        resultLive: '{name} · live prediction',
        confidence: 'confidence',
        recommended: 'Best match',
        votesTitle: 'Live vote of the 8 models for this input',
        votesSub: 'Click a card to switch to that model',
        voteAgree: '✓ agrees',
        voteDisagree: '✗ differs',
        shapTitle: 'SHAP analysis — each feature’s share in this decision',
        legendPos: 'raises probability',
        legendNeg: 'lowers probability',
        shapClass: 'Explain crop',
        shapAuto: 'Model suggestion (auto)',
        shapBaseline: 'Baseline',
        shapBaseDataset: 'Dataset mean',
        shapBaseCrop: 'Crop mean',
        viewBar: 'Bars',
        viewWaterfall: 'Waterfall',
        shapNote: 'Explained class: “{crop}” ({cropEn}) · baseline: {baseline} {base} → output {out} · sum of shares: {sum} percentage points (exactly equals output − baseline).',
        baselineLabel: 'dataset mean',
        baselineCropLabel: 'recommended-crop mean',
        baseWord: 'baseline',
        outputWord: 'model output',
        shapUnit: 'pp',
        sensTitle: 'Local sensitivity (probability curve)',
        sensSub: 'Change one feature while the rest stay fixed',
        sensX: 'feature value',
        sensTooltip: '{feature}: value {x} → probability {p}',
        sensRule: 'Moving “{feature}” from {from} to {to} {unit} takes the probability of “{crop}” from {p1} to {p2} ({dir} {delta} pp).',
        sensDirUp: 'up', sensDirDown: 'down',
        sensEmpty: 'For this input, changing any single feature does not create a meaningful jump in the probability of “{crop}”; the decision depends on a combination of features.',
        importanceTitle: 'Global feature importance (permutation)',
        importanceTip: 'accuracy drop: {v} pp',
        reasoningTitle: 'Agronomic interpretation',
        reasoningBadge: 'SHAP · Exact Shapley',
        exportCsv: 'Export analysis CSV',
        exportJson: 'Export JSON',
        copySummary: 'Copy summary',
        copyLink: 'Copy analysis link',
        cfTitle: 'Alternative scenarios (Counterfactual)',
        cfBadge: 'Reproduces the paper’s Tables IV–V',
        cfIntro: 'The smallest change in the inputs that makes another crop the best choice for this same field (at most 3 features, prioritising manageable soil features such as N, P, K and pH).',
        cfLoading: 'Searching for the smallest change to reach alternative crops…',
        cfConfidenceAfter: 'Confidence after change: {p}',
        cfSentence: 'To grow “{crop}” instead of “{current}” on this same field: {sentence}. Unchanged features: {unchanged}.',
        cfSentencePart: '{dir} {feature} from {from} to {to}{unit}',
        cfIncrease: 'increase', cfDecrease: 'decrease',
        cfNone: 'With up to 3 changes inside the dataset bounds, no alternative crop reached ≥ 55% confidence — this input sits firmly in the “{crop}” region.',
        summaryKicker: 'Overall summary',
        summaryH2: 'A simple, practical summary for the farmer',
        summarySub: 'No jargon: what all the charts and matrices mean in plain words, and what to do next.',
        summaryEmpty: 'After you enter your field data and run the analysis in the Prediction Engine, the final recommendation and practical notes will appear here.',
        summaryGoEngine: 'Go to the Prediction Engine',
        summaryFinalKicker: 'Final suggestion for your field',
        summaryFinalCrop: 'Grow “{crop}”',
        summaryComputedWith: 'Computed with <strong>{model}</strong> · Confidence: <strong>{conf}</strong> ({word})',
        summaryConfWord: ['low', 'medium', 'high', 'very high'],
        summaryMeter: 'model confidence',
        summaryPrint: '🖨 Print / save PDF',
        summaryWhy: '✅ Why was this crop suggested?',
        summaryWhyPos: 'The main features bringing your field closest to “{crop}”: {list}. These features pushed the decision up.',
        summaryWhyNeg: 'On the other hand, {list} made conditions a bit harder; improving them would raise the confidence even further.',
        summaryWhyNeutral: 'All features had roughly balanced effects.',
        summaryLand: '🔎 Your field vs. the typical pattern of “{crop}”',
        summaryLandGood: 'All 7 entered values are inside the usual range of this crop — your field matches its needs well. ✅',
        summaryLandBad: '<strong>{feature} ({sym}):</strong> your value is {value}{unit}, {dir} the usual range of “{crop}” ({min} to {max}{unit}). {advice}.',
        summaryLow: 'a little below', summaryHigh: 'a little above',
        summaryAlternatives: '🔁 Crop diversity & alternatives',
        summaryAltComputing: 'Searching for alternative scenarios…',
        summaryAltNone: 'With up to 3 small input changes no other crop reached enough confidence; this field sits firmly in the “{crop}” region.',
        summaryAltList: 'By changing {changes}',
        summaryAltFoot: 'If you can make these changes, these crops are also good options for your field and add diversity.',
        summaryNext: '📌 Suggested next steps',
        summaryNextItems: [
          'Compare this result with your field observations, soil test and previous seasons.',
          'If confidence is low or medium, or the field is outside the crop’s usual range, consult an extension agent before planting.',
          'Enter fresher data (a new soil test and this year’s rainfall) for a more reliable decision.',
          'Save the report with the “Export CSV / JSON” buttons or print the page to take with you.'
        ],
        summaryFoot: 'This automatic analysis does not replace expert advice · Model: {model} · Explanation method: SHAP · Behind the scenes: 8 ML models + Ensemble',
        advice: {
          N: 'consult a soil expert about nitrogen fertiliser (e.g. urea)',
          P: 'consult an expert about supplying soil phosphorus (phosphate fertiliser)',
          K: 'consult an expert about supplying soil potassium (potash fertiliser)',
          ph: 'ask an expert about correcting soil acidity (lime for acidic soils, sulphur for alkaline soils)',
          temperature: 'temperature cannot be changed; align planting time and variety with your regional climate',
          humidity: 'consider air humidity when choosing planting time and a climate-appropriate variety',
          rainfall: 'review your irrigation plan or a drought-tolerant variety with an expert based on local rainfall'
        },
        hints: {
          ensemble: 'Default mode: average probability of 8 diverse models (soft voting). All models are evaluated and compared at once.',
          mlp: 'MLP (the paper’s neural-network model): hidden layers (10, 30, 50, 25), ReLU, Adam solver and alpha=0.5 — live accuracy 99.09%.',
          rf: 'Random Forest: 89 trees, entropy criterion, max depth 9 — highest accuracy in the live re-training.',
          xgb: 'XGBoost: gradient boosting with 60 trees, depth 6 and learning rate 0.3.',
          lgbm: 'LightGBM: leaf-wise GBDT with 60 trees and 31 leaves.',
          dt: 'Decision Tree: clear if–then rules with Gini criterion and min_samples_split=4.',
          svm: 'RBF-kernel SVM with feature scaling; 231 one-vs-one binary classifiers with Platt calibration.',
          gnb: 'Gaussian Naive Bayes: fastest model, assuming conditional independence of features.',
          knn: 'KNN with 5 nearest neighbours and 1/distance weights on scaled features.'
        },
        reasoning: {
          intro: 'The <strong>{model}</strong> model recommends growing <strong>{icon} “{crop}” ({cropEn})</strong> for the current soil and climate with <span class="hl-pos">{conf}</span> confidence. {note}.',
          explainedOther: 'Note: this explanation is for the selected class “{crop}”, not for the recommended crop.',
          posLine: 'The main drivers <span class="hl-pos">raising the probability</span> of this crop: {list}.',
          negLine: 'Factors that <span class="hl-neg">lowered</span> the probability: {list}. These are climatic limits to reaching this crop’s full potential.',
          noNeg: 'No feature had a significant lowering effect on this decision.',
          analysisTitle: 'Agronomic analysis of the top features:',
          fieldItem: '<strong>{feature} ({sym})</strong> = <span class="num">{value}</span> {unit} — typical mean for “{crop}”: <span class="num">{mean}</span> {unit}; the current value {status}. Effect on decision: <span class="{cls}">{pp}</span> pp — {role}.',
          statusIn: 'is <span class="hl-pos">within the usual range</span> of this crop',
          statusHigh: 'is <span class="hl-neg">above</span> the usual maximum of this crop ({max})',
          statusLow: 'is <span class="hl-neg">below</span> the usual minimum of this crop ({min})',
          alternatives: 'Alternative crops for diversity: {list}. When the recommended crop’s probability is below 70%, the small gap between options shows that conditions sit near the border of several crops.',
          method: 'Explanation method: exact coalition SHAP over 2<sup>7</sup> = 128 feature combinations; baseline = {baseline}; baseline value {base} and model output {out} · explained class: “{crop}”.'
        },
        toasts: {
          preset: 'Sample “{name}” loaded',
          cleared: 'Inputs cleared — ready for new data',
          analyzed: 'Analysis complete: {model}',
          missing: 'Please enter these {n} value(s) first: {list}',
          uploadOk: 'Parameters loaded from “{name}”',
          uploadBad: 'The file “{name}” is valid but the 7 required parameters (N, P, K, temperature, humidity, ph, rainfall) were not found.',
          uploadExtract: '✓ Extracted from “{name}”: {list}',
          uploadOtherFixed: ' — {n} other value(s) left unchanged.',
          uploadFormat: 'Format “{ext}” is not supported. Allowed: CSV, PDF, MD, JSON',
          reading: 'Processing “{name}”…',
          readError: 'Could not read the file: {msg}',
          pdfError: 'Could not read the PDF: {msg} — you can try a CSV/JSON/MD file.',
          csvDone: 'Analysis CSV downloaded',
          jsonDone: 'JSON export downloaded',
          summaryCopied: 'Analysis summary copied',
          linkCopied: 'Analysis link (with inputs and model) copied',
          copyFailed: 'Copy failed',
          zipDone: 'Full package (notebook + dataset + code) downloaded',
          zipMissing: 'Package data is not loaded',
          cropMean: 'Average features of “{crop}” loaded'
        }
      },
      cities: {
        title: 'Iran Cities & Paper Results — AgroXAI',
        kicker: 'Regional analysis',
        h2: 'Iranian cities & the paper’s evaluation results',
        sub: 'Click any city to see the analysis of its climate sample; next to it you will find the evaluation results the paper reported for the trained models on the dataset.',
        cardsTitle: 'Climate samples of Iranian cities',
        cardsSub: 'These are approximate illustrative values to introduce Iran’s different climates (not official meteorological normals); run your real field in the Prediction Engine.',
        clickHint: 'Click to view the analysis',
        placeholder: 'Click one of the city cards above to see its analysis.',
        analysisTitle: 'Climate sample analysis: {city}',
        analysisSub: 'Prediction with the Ensemble (average of 7 algorithms) on this city’s sample values',
        ensemblePrediction: 'Suggested crop for this climate',
        topCrops: 'Top three crops',
        whyTitle: 'Top factors (SHAP)',
        altTitle: 'Alternative scenarios (Counterfactual)',
        altNone: 'With up to 3 small changes, no other crop reached enough confidence.',
        altItem: 'By changing {changes} → “{crop}” at {p} confidence',
        loadInEngine: 'Open this city in the Prediction Engine and edit the values',
        paperTitle: 'Results reported by the paper on the dataset',
        paperSub: 'The paper (Table III) reports the accuracy of 6 models trained on the 2,200 samples and evaluated on the test set.',
        paperNote: 'In the paper, Random Forest was the best model with 99.24% accuracy, followed by Decision Tree at 98.48%. Full results, the confusion matrix and a comparison with live re-training are on the Research page.',
        paperLink: 'View full paper results →',
        liveTitle: 'Live re-training on this platform',
        liveSub: 'Accuracy of the models on the same dataset and the same 80/20 split (440 test samples):',
        tableModel: 'Model', tableAccuracy: 'Accuracy', tableF1: 'F1', tablePaper: 'Paper accuracy', tableLive: 'Live accuracy'
      },
      research: {
        title: 'Research & Paper Results — AgroXAI',
        kicker: 'Research data',
        h2: 'Data and results of the AgroXAI paper (IEEE BigData 2024)',
        sub: 'All paper data in one place: research summary, dataset, results, explainability methods and the transparency table.',
        whyTitle: 'From Agriculture 4.0 to transparent tabular models',
        whyP1: '<strong>Agriculture 4.0</strong> moves farm decisions toward connected, data-driven systems at the <em>edge</em>. Heavy deep learning and image processing are costly and black-box for low-power devices; soil and climate data are <strong>tabular and low-dimensional</strong>.',
        whyP2: 'Tabular supervised models on these 7 features run in milliseconds even on an edge node and reach above 95% accuracy. More importantly, their decisions can be explained to farmers with <strong>SHAP, ELI5, LIME and Counterfactual</strong> methods.',
        whyLi: ['Fast execution on edge nodes, no GPU required', 'Local explanations (why this crop?) and global ones (which features matter?)', 'Alternative crops for <strong>crop diversity</strong> (Counterfactual)'],
        datasetTitle: 'Dataset specification',
        datasetBadge: '2,200 rows · 100 samples per crop',
        cropsTitle: '22 crop classes',
        cropsHint: '(hover to see a description)',
        paperChartTitle: 'Paper results (Table III)',
        paperChartNote: 'Accuracy of the models trained on the same dataset (%)',
        paperText: 'In the paper, <strong>Random Forest</strong> was the best model with <strong>99.24%</strong> accuracy, followed by Decision Tree at 98.48%. The XAI methods showed that humidity, rainfall, phosphorus and potassium are the decisive features.',
        xaiTitle: 'Explainability methods in the paper',
        benchKicker: 'Research data',
        benchH2: 'Algorithm performance on the paper’s dataset',
        benchSub: 'These numbers come from evaluating every algorithm on the 440-sample test split of the paper’s dataset — not your field data.',
        benchChartTitle: 'Metric comparison chart',
        cmTitle: 'Confusion matrix — {model}',
        cmTitlePrefix: 'Confusion matrix —',
        cmSub: 'Main diagonal = correct predictions',
        cmLegend: '0 (low) → highest count (dark)',
        transTitle: 'Alignment with the paper (scientific transparency)',
        transSub: 'Parameters and accuracies reported in the paper vs. live re-training',
        thModel: 'Model', thPaperParams: 'Paper parameters (Table I)', thPaperAcc: 'Paper accuracy (Table III)', thLiveConfig: 'Live configuration', thLiveAcc: 'Live accuracy',
        thAccuracy: 'Accuracy', thPrecision: 'Precision', thRecall: 'Recall', thF1: 'F1-score',
        colN: 'Nitrogen', colP: 'Phosphorus', colK: 'Potassium', colT: 'Temperature (°C)', colH: 'Humidity (%)', colPH: 'pH', colR: 'Rainfall (mm)',
        statsTitle: 'Mean features per crop in the dataset',
        statsSub: '22 crops × 7 features',
        colCrop: 'Crop'
      },
      code: {
        title: 'Python Code of the Algorithms — AgroXAI',
        kicker: 'Python code',
        h2: 'Algorithm code — aligned with your new data',
        sub: 'The Python code of the algorithm you select; if you have entered data in the Prediction Engine, those values are placed inside the code automatically.',
        nbPillLabel: 'Selected algorithm',
        withInputs: '✓ Your field data was taken from the Prediction Engine and placed in the code',
        withoutInputs: '— No data entered yet; enter your values in the Prediction Engine and they will appear here',
        ideStatusModel: 'Model: {model}',
        ideExplorer: 'EXPLORER',
        ideInputs: 'Your inputs',
        ideInputEmpty: 'Nothing entered yet; once you enter field data in the Prediction Engine, your values will appear here and inside the code.',
        idePending: '— waiting for your data',
        ideReady: '✓ your field data is in the code',
        copy: 'Copy', copied: '✓ Copied',
        copyAria: 'Copy code of this cell',
        cellTab: 'Cell {n} · {title}',
        zipBtn: 'Download full package (.zip): notebook + dataset + code',
        nbBtn: 'Download notebook only (.ipynb)',
        userInputTitle: 'Prediction for your field (new data)',
        goEngine: 'Open the Prediction Engine'
      },
      crops: {
        title: 'Crop Encyclopedia — AgroXAI',
        kicker: 'Encyclopedia',
        h2: '22 crops and their suitable feature ranges',
        sub: 'Each range is extracted from real samples of that crop in the paper’s dataset; explore the crops or send any crop’s average to the Prediction Engine with one click.',
        apply: 'Apply average & open engine',
        applied: 'Average features of “{crop}” loaded into the Prediction Engine'
      },
      data: {
        title: 'Data & Downloads — AgroXAI',
        kicker: 'Data files',
        h2: 'Article, dataset and model outputs',
        sub: 'Everything needed to reproduce the results, stored offline in the data/ folder.',
        files: [
          { tag: 'CSV', name: 'Crop Recommendation dataset', desc: '2,200 rows × 7 features × 22 crops', path: 'data/Crop_recommendation.csv' },
          { tag: 'MD', name: 'AgroXAI article (structured full text)', desc: 'Abstract, methods, result tables and references', path: 'data/AgroXAI_Article.md' },
          { tag: 'MD', name: 'Full paper text', desc: 'Complete sections and references of arXiv:2412.16196', path: 'data/AgroXAI_FullText.md' },
          { tag: 'PDF', name: 'Original paper arXiv:2412.16196', desc: 'IEEE BigData 2024 · CC BY 4.0', path: 'source/arxiv_2412.16196.pdf' },
          { tag: 'JSON', name: 'Trained parameters of 8 models + Ensemble', desc: 'Trees, SVM, KNN, NB, MLP, metrics and SHAP', path: 'data/models.json' },
          { tag: 'IPYNB', name: 'Full Jupyter notebook', desc: 'Runnable Python code reproducing every result', path: 'data/AgroXAI_Notebook.ipynb' },
          { tag: 'JSON', name: 'Structured paper metadata', desc: 'Authors, abstract, tables and files', path: 'data/paper.json' },
          { tag: 'PY', name: 'Training & export script', desc: '8 models + parameters, exports models.json', path: 'python/train_and_export.py' },
          { tag: 'ZIP', name: 'Full Jupyter package (notebook + dataset + code)', desc: 'One download for offline use in Jupyter', action: 'download-zip' }
        ],
        usageTitle: 'How to use the downloaded package',
        usageSteps: [
          'Download AgroXAI_Jupyter_Package.zip from this page and extract it.',
          'In the extracted folder run: pip install -r requirements.txt',
          'Run: jupyter notebook AgroXAI_Notebook.ipynb and execute the cells in order.',
          'The dataset sits in the data/ folder next to the notebook — no separate download needed.'
        ]
      }
    }
  };

  function detectLang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q === 'en' || q === 'fa') { localStorage.setItem(STORAGE_KEY, q); return q; }
    } catch (e) { /* ignore */ }
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'fa') return saved;
    } catch (e) { /* ignore */ }
    return 'fa';
  }

  var current = detectLang();

  function resolve(path) {
    var parts = String(path).split('.');
    var node = DICT[current];
    for (var i = 0; i < parts.length; i++) {
      if (node === undefined || node === null) return undefined;
      node = node[parts[i]];
    }
    return node;
  }

  function t(path, vars) {
    var value = resolve(path);
    if (value === undefined) value = resolve(path); // fallback handled below
    if (value === undefined) {
      var alt = DICT[current === 'fa' ? 'en' : 'fa'];
      var parts = String(path).split('.');
      var node = alt;
      for (var i = 0; i < parts.length; i++) { if (node === undefined || node === null) break; node = node[parts[i]]; }
      value = node === undefined ? path : node;
    }
    if (typeof value === 'string' && vars) {
      value = value.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
    }
    return value;
  }

  function apply(root) {
    root = root || document;
    Array.prototype.forEach.call(root.querySelectorAll('[data-i18n]'), function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (typeof v === 'string') el.textContent = v;
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-i18n-html]'), function (el) {
      var v = t(el.getAttribute('data-i18n-html'));
      if (typeof v === 'string') el.innerHTML = v;
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-i18n-attr]'), function (el) {
      String(el.getAttribute('data-i18n-attr')).split(';').forEach(function (pair) {
        var idx = pair.indexOf(':');
        if (idx === -1) return;
        var attr = pair.slice(0, idx).trim();
        var key = pair.slice(idx + 1).trim();
        var v = t(key);
        if (typeof v === 'string') el.setAttribute(attr, v);
      });
    });
  }

  function setLang(lang) {
    if (lang === current) return;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    var url = new URL(location.href);
    url.searchParams.delete('lang');
    location.href = url.toString();
  }

  function getLang() { return current; }
  function isFa() { return current === 'fa'; }
  function applyDocument() {
    document.documentElement.lang = current;
    document.documentElement.dir = current === 'fa' ? 'rtl' : 'ltr';
    if (document.body) document.body.dir = current === 'fa' ? 'rtl' : 'ltr';
  }
  applyDocument();

  window.AgroI18n = { t: t, apply: apply, setLang: setLang, getLang: getLang, isFa: isFa, DICT: DICT, current: current };
})();
