# انتشار روی GitHub Pages (راهنمای گام‌به‌گام)

این پروژه یک سایت **کاملاً استاتیک** است (HTML + CSS + JS، بدون بک‌اند) و برای GitHub Pages آماده است.
فایل‌های `.nojekyll` و `.gitignore` از قبل در پروژه قرار داده شده‌اند.

> ⚠️ پوشه‌ی `.venv` (حدود ۴۰۰ مگابایت، فقط برای آموزش مدل‌ها) هرگز نباید آپلود شود؛ در `.gitignore` قرار دارد.
> فایل `start.bat` هم فقط برای اجرای محلی است و در GitHub Pages استفاده نمی‌شود.

---

## روش ۱ — بدون Git، از طریق سایت GitHub (ساده‌ترین)

1. در GitHub یک حساب بسازید و وارد شوید.
2. روی **+ → New repository** بزنید. نام پیشنهادی: `agroxai` (عمومی/Public). گزینه‌ی «Add a README file» را **نزنید**.
3. در صفحه‌ی مخزن خالی روی **uploading an existing file** بزنید.
4. **محتویات پوشه‌ی `C:\Games\MyProject\AgroXAI` را بکشید و رها کنید** — یعنی همه‌ی فایل‌ها و پوشه‌های زیر را:
   `index.html`, `engine.html`, `cities.html`, `research.html`, `code.html`, `crops.html`, `data.html`, `404.html`,
   `css/`, `js/`, `vendor/`, `assets/`, `data/`, `source/`, `python/`, `scripts/`, `tests/`, `packaging/`,
   `manifest.webmanifest`, `sw.js`, `.nojekyll`, `README.md`, `DEPLOY.md`, `requirements.txt`, `package.json`, `start.bat`, `.gitignore`
   > پوشه‌های `.venv` و هر فایل موقت را آپلود **نکنید**.
5. پایین صفحه **Commit changes** را بزنید.
6. در مخزن به **Settings → Pages** بروید.
7. زیر **Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **main** (یا master) و پوشه: **/ (root)**
   - **Save** را بزنید.
8. چند دقیقه صبر کنید؛ آدرس سایت در همان صفحه ظاهر می‌شود:
   `https://<username>.github.io/agroxai/`

نکته: اگر نام مخزن را دقیقاً `<username>.github.io` بگذارید، آدرس سایت `https://<username>.github.io/` (بدون نام مخزن) خواهد بود.

---

## روش ۲ — با Git از خط فرمان

در پوشه‌ی پروژه (PowerShell یا Git Bash):

```bash
cd C:\Games\MyProject\AgroXAI
git init
git add .
git commit -m "AgroXAI: explainable crop recommendation platform"
git branch -M main
git remote add origin https://github.com/<username>/agroxai.git
git push -u origin main
```

سپس در GitHub: **Settings → Pages → Deploy from a branch → main → / (root) → Save**.

برای به‌روزرسانی بعدی:

```bash
git add .
git commit -m "update"
git push
```

---

## روش ۳ — خودکار با اسکریپت PowerShell (GitHub API)

اگر یک **Personal Access Token** با دسترسی `repo` دارید (GitHub → Settings → Developer settings →
Personal access tokens → Fine-grained tokens، دسترسی *Contents: Read and write* و *Pages: Read and write*):

```powershell
$env:GITHUB_TOKEN = "ghp_..."      # توکن شما (فقط در همین پنجره ذخیره می‌شود)
powershell -ExecutionPolicy Bypass -File .\publish-to-github.ps1 -RepoName agroxai
```

اسکریپت این کارها را انجام می‌دهد: ساخت مخزن، commit و push پروژه (بدون `.venv`)، فعال‌سازی GitHub Pages
و چاپ آدرس نهایی سایت. (نیاز به `git` نصب‌شده و هویت git تنظیم‌شده دارد.)

---

## بعد از انتشار چه چیزهایی را بررسی کنید

- باز شدن `https://<username>.github.io/agroxai/` (صفحه‌ی خانه)
- باز شدن صفحه‌ی موتور پیش‌بینی و وارد کردن ۷ مقدار (مثلاً رشت: N=90, P=45, K=40, T=21, H=85, pH=5.8, R=230 → برنج)
- تغییر زبان FA / EN و رفتن به صفحه‌ی دیگر (زبان باید حفظ شود)
- صفحه‌ی «شهرهای ایران» و کلیک روی یک شهر
- دانلود پکیج ZIP از صفحه‌ی «کد پایتون» یا «داده‌ها و دانلود»
- کار کردن بدون اینترنت (Service Worker بعد از اولین بازدید فعال می‌شود)

## نکات مهم

- **HTTPS:** GitHub Pages خودش HTTPS دارد و Service Worker (حالت آفلاین/PWA) فقط روی HTTPS یا localhost کار می‌کند.
- **مسیر زیرپوشه:** همه‌ی مسیرها در پروژه نسبی هستند، پس سایت هم در ریشه (`username.github.io`) و هم در زیرپوشه (`username.github.io/agroxai/`) درست کار می‌کند.
- **فایل‌های حجیم:** `source/arxiv_2412.16196.pdf` (۳ مگابایت) و `data/models.json` (۱.۷ مگابایت) زیر حد مجاز ۱۰۰ مگابایت GitHub هستند.
- **مدل‌های بزرگ‌تر از ۵۰ مگابایت:** اگر روزی مدل‌ها بزرگ‌تر شدند، باید از Git LFS یا هاست فایل استفاده کنید.
- **کش مرورگر:** فایل `sw.js` صفحات و JSONها را شبکه-اول کش می‌کند؛ پس بعد از هر به‌روزرسانی، کاربران نسخه‌ی جدید را می‌گیرند. اگر فایل‌های استاتیک (CSS/JS) را عوض کردید، مقدار `CACHE_NAME` در `sw.js` را یک نسخه بالا ببرید (مثلاً `agroxai-v5.0.1`).
- **دامنه‌ی اختصاصی (اختیاری):** در Settings → Pages → Custom domain می‌توانید دامنه‌ی خودتان را وصل کنید.
