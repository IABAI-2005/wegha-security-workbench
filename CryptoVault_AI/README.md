# CryptoVault AI — Classical & Modern Cryptography Suite

مشروع ويب متكامل لمادة **Computer Security & Cryptography** (جامعة الدلتا للعلوم والتكنولوجيا — إشراف أ.د. عصام عبد المجيد هجرس و د. ياسمين محمود السكر).

## طريقة التشغيل الفوري (بدون أي سيرفر أو تثبيت)
1. فك ضغط الملف `CryptoVault_AI_Web_Project.zip`.
2. افتح ملف **`index.html`** مباشرة في أي متصفح (Chrome / Edge / Firefox).
3. كل الخوارزميات (بما فيها DES و 3DES و AES-128/256 و RSA و SHA-256/512/1 و AI Cryptanalyst) مكتوبة بـ **Pure JavaScript** وتعمل **100% Offline** بدون الحاجة لإنترنت أو سيرفر محلي!

## هيكل الملفات (Modular Architecture)
- `index.html` — الهيكل الرئيسي لكل الصفحات الـ 7.
- `css/style.css` — تصميم Dark Cyberpunk Glassmorphism متجاوب بالكامل.
- `js/classical.js` — كل خوارزميات التشفير الكلاسيك (Caesar, Additive, Multiplicative, Affine, Playfair 5×5, Hill 2×2 & 3×3, Vigenère, Autokey, OTP, Kasiski, All 6 Transposition Ciphers, Enigma 3-Rotor, Steganography).
- `js/modern.js` — مكونات التشفير الحديث (P-Box, S-Box, XOR, Circular Shift, Swap, Split) + DES 16-Round Feistel + Double DES + Triple DES + AES-128/256 + RSA + SHA-256/512/1 + Avalanche Analyzer.
- `js/ai-engine.js` — محرك الذكاء الاصطناعي (AI Cipher Classifier, Automated Cracker, Key Strength Auditor, Course-Trained AI Tutor + دعم اختياري لـ Gemini API).
- `js/tests.js` — منظومة الاختبارات التلقائية (24 Test Case مطابقة لكل أمثلة المحاضرات وملف الـ Study Guide ومعايير NIST).
- `js/team.js` — ملف أسماء وبيانات فريق العمل المكون من **8 أعضاء** (جاهز للتعديل السريع!).
- `js/app.js` — وحدة التحكم والربط التفاعلي بين الواجهة وكل المحركات.

## كيفية تعديل أسماء الفريق (8 أعضاء)
- **الطريقة 1 (من الكود):** افتح ملف `js/team.js` وعدّل مصفوفة `DEFAULT_TEAM_MEMBERS` بالأسماء والأرقام الجامعية والأدوار.
- **الطريقة 2 (من داخل الموقع مباشرة):** افتح صفحة **Project Team (8 Members)** واضغط على زر **Quick-Edit 8 Members** ثم احفظ أو اضغط **Export js/team.js**.
