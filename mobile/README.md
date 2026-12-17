# تطبيق أسماك أبو عمار (React Native / Expo)

تطبيق الموبايل الرسمي لمحل ومطعم **أسماك أبو عمار** (Android & iOS)، يضم واجهة العملاء (المنيو، العروض، السلة، الطلب عبر واتساب، الموقع والأسئلة الشائعة) بالإضافة إلى **لوحة تحكم الإدارة** الكاملة (تعديل الأسعار، الاستيراد الذكي بالصورة، توليد الصور بالذكاء الاصطناعي، وإعدادات المحل).

---

## 1. التشغيل المحلي للتطوير (Expo Go)

1. الدخول إلى مجلد التطبيق:
   ```bash
   cd mobile
   ```
2. (اختياري) إذا كنت تريد الربط مع سيرفر محلي بدلاً من سيرفر الإنتاج (`https://asmak-abuammar.vercel.app`)، انسخ `.env.example` إلى `.env` وضع عنوان الـ IP المحلي:
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.X:3000
   ```
3. تشغيل Expo:
   ```bash
   npm start
   ```
4. امسح رمز الـ QR باستخدام تطبيق **Expo Go** على Android أو iOS.

---

## 2. استخراج ملف APK مباشر للأندرويد (EAS Build)

```bash
npm install -g eas-cli
eas login
cd mobile
eas build -p android --profile preview
```

---

## 3. النشر على Google Play و Apple App Store

- **Android (App Bundle `.aab`):**
  ```bash
  cd mobile
  eas build -p android --profile production
  ```
- **iOS (`.ipa` لـ App Store):**
  ```bash
  cd mobile
  eas build -p ios --profile production
  ```
