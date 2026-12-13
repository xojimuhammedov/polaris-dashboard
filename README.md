# Polaris — admin panel

Polaris API (`api-reference.md`) uchun boshqaruv paneli. Hozircha tayyor qismlar: **auth**, **kurslar**, **modullar**, **darslar**.

## Ishga tushirish

```bash
npm install
cp .env.example .env   # kerak bo'lsa VITE_API_URL ni o'zgartiring
npm run dev            # http://localhost:5173
```

`VITE_API_URL` — backend manzili, oxirida `/api/v1` bilan (lokal: `http://localhost:3000/api/v1`).

Panelga faqat `ADMIN` va `SUPER_ADMIN` kira oladi.

## Sahifalar

| Manzil | Nima qiladi |
| ------ | ----------- |
| `/login`, `/forgot-password` | Kirish, parolni SMS kod bilan tiklash |
| `/` | Bosh sahifa: ko'rsatkichlar (`/reports/dashboard`), so'nggi kurslar |
| `/courses` | Kurslar ro'yxati: qidirish, saralash, o'chirish |
| `/courses/new`, `/courses/:id/edit` | Kurs formasi (narx, bo'lib to'lash, baholash, chop etish) |
| `/courses/:id` | Kurs tuzilmasi: modullar va darslar, sudrab tartiblash |
| `/courses/:id/modules/:moduleId/lessons/new` | Yangi dars: video, Markdown matn, rasm va fayllar |
| `/lessons/:id` | Darsni tahrirlash: ma'lumot, video, materiallar alohida saqlanadi |
| `/modules` | Barcha modullar ro'yxati |

## Tuzilma

```
src/
  app/router.tsx            marshrutlar
  layouts/                  AdminLayout (sidebar), AuthLayout
  shared/
    api/                    axios klient (token + refresh), tiplar, xato matnlari
    lib/                    formatlash, slugify, debounce
    ui/                     Button, Form maydonlari, Modal, Confirm, SortableList...
  features/
    auth/                   store (zustand), login, parol tiklash, RequireAuth
    courses/ modules/ lessons/   api.ts (react-query hook'lar) + sahifalar
    uploads/                POST /uploads, presigned video yuklash, Dropzone
```

## API bilan ishlashdagi muhim qoidalar

- **Token:** 401 kelsa bitta `/auth/refresh` so'rovi yuboriladi, yangi refresh token saqlanadi. Refresh ham ishlamasa — login sahifasi.
- **Fayllar:** avval `/uploads` ga yuklanadi, so'ng `*_upload_id` yuboriladi. Videolar `/uploads/presigned` orqali to'g'ridan-to'g'ri MinIO'ga yuklanadi (MinIO CORS'i brauzer domeniga ruxsat berishi kerak).
- **PATCH ehtiyotkorligi:** `file_upload_ids` / `image_upload_ids` joriy ro'yxatni to'liq almashtiradi, `video: null` videoni o'chiradi. Shuning uchun formalar faqat o'zgargan maydonlarni yuboradi.
- **Kurs muqovasi** (`cover_url`) — upload emas, oddiy URL (API shunday talab qiladi).
- **Tartib:** modul/dars tartibi `position` ni PATCH qilish orqali, materiallar — `PUT /lessons/:id/materials/order`.

## Skriptlar

`npm run build` · `npm run typecheck` · `npm run lint` · `npm run format`

## Deploy (GitHub Pages)

`main` ga har push qilinganda `.github/workflows/deploy.yml` loyihani build qilib GitHub Pages'ga chiqaradi:
https://xojimuhammedov.github.io/polaris-dashboard/

> Backend CORS ro'yxatida `https://xojimuhammedov.github.io` bo'lishi kerak, aks holda brauzer API so'rovlarini bloklaydi.
