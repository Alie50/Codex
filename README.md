# Telegram Google Drive Audio Bot

بوت تليجرام متكامل يقوم بسحب وإرسال الملفات الصوتية من Google Drive.

## 📋 المتطلبات

- Node.js (الإصدار 16 أو أحدث)
- حساب Google Cloud مع تفعيل Google Drive API
- Service Account من Google Cloud
- Bot Token من BotFather على تليجرام

## ⚙️ الإعداد

### 1. استنساخ المشروع وتثبيت المكتبات

```bash
npm install
```

### 2. إنشاء بوت تليجرام

1. افتح تليجرام وابحث عن [@BotFather](https://t.me/BotFather)
2. أرسل الأمر `/newbot`
3. اتبع التعليمات لإنشاء البوت
4. احصل على **Bot Token** (يبدأ بـ `123456789:ABCdef...`)

### 3. إعداد Google Drive API

#### الخطوة 1: إنشاء مشروع في Google Cloud
1. اذهب إلى [Google Cloud Console](https://console.cloud.google.com/)
2. أنشئ مشروعاً جديداً أو اختر مشروعاً موجوداً

#### الخطوة 2: تفعيل Google Drive API
1. اذهب إلى **APIs & Services** > **Library**
2. ابحث عن "Google Drive API"
3. اضغط على **Enable**

#### الخطوة 3: إنشاء Service Account
1. اذهب إلى **APIs & Services** > **Credentials**
2. اضغط على **Create Credentials** > **Service Account**
3. املأ بيانات Service Account:
   - Name: `telegram-bot`
   - Service Account ID: `telegram-bot` (سيتم إنشاؤه تلقائياً)
4. اضغط **Done**

#### الخطوة 4: إنشاء مفتاح JSON
1. في صفحة Credentials، ابحث عن Service Account الذي أنشأته
2. اضغط عليه ثم **Keys** > **Add Key** > **Create New Key**
3. اختر **JSON** واضغط **Create**
4. سيتم تحميل ملف JSON - احفظه في مجلد المشروع باسم `service-account.json`

#### الخطوة 5: مشاركة مجلد Google Drive
1. افتح [Google Drive](https://drive.google.com)
2. أنشئ مجلداً جديداً للملفات الصوتية
3. انسخ **معرف المجلد** من الرابط:
   - الرابط يبدو هكذا: `https://drive.google.com/drive/folders/1aBcD2EfGhIjKlMnOpQrStUvWxYz`
   - معرف المجلد هو الجزء بعد `/folders/`: `1aBcD2EfGhIjKlMnOpQrStUvWxYz`
4. اضغط بالزر الأيمن على المجلد > **Share**
5. أضف بريد Service Account (يوجد في ملف JSON في حقل `client_email`)
6. امنح صلاحية **Editor** أو **Viewer**

### 4. إعداد متغيرات البيئة

انسخ ملف `.env.example` إلى `.env` واملأ البيانات:

```env
TELEGRAM_BOT_TOKEN=YOUR_BOT_TOKEN_FROM_BOTFATHER
GOOGLE_DRIVE_FOLDER_ID=YOUR_GOOGLE_DRIVE_FOLDER_ID
GOOGLE_SERVICE_ACCOUNT_PATH=./service-account.json
PORT=3000
```

### 5. تشغيل البوت

```bash
# للتطوير مع إعادة تشغيل تلقائي
npm run dev

# أو للتشغيل العادي
npm start
```

## 📱 الأوامر المتاحة

| الأمر | الوصف |
|-------|-------|
| `/start` | بدء البوت وعرض الرسالة الترحيبية |
| `/help` | عرض دليل الاستخدام |
| `/list` | عرض جميع الملفات الصوتية المتاحة |
| `/search [اسم]` | البحث عن ملف صوتي معين |

## 🔧 الميزات

- ✅ سحب الملفات الصوتية من Google Drive
- ✅ دعم صيغ صوتية متعددة (MP3, WAV, OGG, FLAC, AAC, M4A, etc.)
- ✅ بحث بالاسم عن الملفات
- ✅ عرض قائمة بجميع الملفات
- ✅ إرسال الملفات الصوتية مباشرة إلى تليجرام
- ✅ معالجة الأخطاء بشكل صحيح
- ✅ تنظيف الملفات المؤقتة تلقائياً

## 📁 هيكل المشروع

```
telegram-drive-audio-bot/
├── index.js                 # الملف الرئيسي للبوت
├── package.json             # المكتبات والتبعيات
├── .env                     # متغيرات البيئة (لا ترفعها على Git)
├── service-account.json     # بيانات Service Account (لا ترفعها على Git)
├── .gitignore               # ملفات يتم تجاهلها
└── temp/                    # مجلد الملفات المؤقتة (يتم إنشاؤه تلقائياً)
```

## ⚠️ ملاحظات أمنية

1. **لا ترفع** ملف `service-account.json` أو `.env` على GitHub أو أي مستودع عام
2. احتفظ بمفتاح Service Account في مكان آمن
3. استخدم متغيرات البيئة في بيئات الإنتاج

## 🐛 استكشاف الأخطاء

### خطأ في الاتصال بـ Google Drive
تأكد من:
- تفعيل Google Drive API في مشروع Google Cloud
- صحة بيانات Service Account في `service-account.json`
- منح صلاحية الوصول للمجلد

### خطأ في إرسال الملفات
تأكد من:
- أن الملفات في المجلد المحدد هي ملفات صوتية صالحة
- أن Service Account لديه صلاحية قراءة المجلد

## 📄 الرخصة

MIT License
