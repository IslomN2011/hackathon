# Karvon

Avtomobilni kreditga olish va to'lash platformasi · demo loyiha · `README.md`

Karvon orqali avtomobilni kreditga olish, kreditni oyma-oy to'lash va hisobdan telefon yoki kartaga o'tkazma qilish mumkin. Loyihada foydalanuvchi qismi va admin panel bor. Backend: Node.js (`index.js`), frontend: React (Vite) + CSS Modules.

> **Muhim:** bu demo loyiha. Haqiqiy pul harakati yo'q. Telefon va kartaga o'tkazmalar simulyatsiya, chek yaratilmaydi, tashqi to'lov tizimiga ulanish yo'q.

## Imkoniyatlar
- 15 ta avtomobil katalogi hamda pul krediti, backend orqali ishlaydigan kredit kalkulyatori (yillik foiz aniq ko'rsatiladi).
- Ariza topshirish, hujjat yuklash, admin tasdiqlashi, to'lov jadvali, kreditni to'lash va muddatidan oldin yopish.
- Virtual karta, boshqa SIM-kartaga va boshqa kartaga o'tkazma (animatsiya va ptichka bilan).
- Admin panel: foydalanuvchilar (rasm, hujjat, balans, parol heshi), kreditlar (kim, qachon, oyiga qancha), to'lovlar, o'tkazmalar, avtomobillar, murojaatlar, sozlamalar.
- 5 ta til (`O'zbekcha`, `Ўзбекча`, `Русский`, `English`, `Qaraqalpaqsha`) va 3 ta rejim (`Kunduzgi`, `Tungi`, `Oddiy`).
- Telefonga moslashgan dizayn; bosh ekranga qo'shib ilova kabi ishlatish mumkin.

## Talablar
- Node.js 20 yoki yangiroq (22 tavsiya etiladi). Tekshirish: `node -v`.
- Taxminan 200 MB bo'sh joy va birinchi o'rnatish uchun internet.

## Kompyuterda ishga tushirish
Windows, macOS va Linux uchun bir xil. Loyiha papkasida terminal oching:
```bash
npm install
npm install --prefix client
npm run build
cp .env.example .env
npm run seed
npm start
```
Windows (CMD yoki PowerShell) da `cp` o'rniga: `copy .env.example .env`.

Terminalda manzillar chiqadi. Brauzerda oching:
- Sayt: `http://localhost:3000`
- Admin panel: `http://localhost:3000/admin`

To'xtatish: terminalda `Ctrl + C`.

## Telefonda ishga tushirish
Sayt telefon brauzerida to'g'ri ko'rinadi. Uni telefonda ochishning to'rt yo'li bor.

### A) Android: server telefonning o'zida (Termux)
1. Termux ni F-Droid dan o'rnating. Play Market dagi versiyasi eskirgan va ishlamaydi.
2. Termux ichida:
```bash
pkg update && pkg upgrade -y
pkg install nodejs-lts unzip -y
node -v
```
`node -v` natijasi 20 yoki undan yuqori bo'lishi kerak.
3. Loyiha arxivini (`karvon.zip`) telefonning Yuklashlar (`Downloads`) papkasiga tushiring va Termux da:
```bash
termux-setup-storage
unzip ~/storage/downloads/karvon.zip -d ~
cd ~/karvon
```
Ruxsat so'rasa «Allow» bosing. Arxiv ichidagi papka nomi boshqacha bo'lsa, `cd` ni shunga moslang.
4. O'rnatish va ishga tushirish:
```bash
npm install
npm install --prefix client
npm run build
cp .env.example .env
npm run seed
termux-wake-lock
npm start
```
5. Telefon brauzerida `http://localhost:3000` oching. Admin: `http://localhost:3000/admin`.
6. To'xtatish: Termux klaviaturasidagi `CTRL` tugmasi + `C`.

Ekran o'chganda Android Termux ni uxlatib qo'yishi mumkin. Buning oldini olish: `termux-wake-lock` buyrug'i (yuqorida bor) va **Sozlamalar → Ilovalar → Termux → Batareya → «Cheklovsiz»**.

### B) Server kompyuterda, telefon brauzerda (bir Wi-Fi)
1. Kompyuter va telefon bir xil Wi-Fi ga ulangan bo'lsin.
2. Kompyuterda `npm start` ni ishga tushiring. Terminal «Telefon» qatorida manzil chiqaradi, masalan `http://192.168.1.25:3000`.
3. Telefon brauzerida shu manzilni oching. `localhost` yozmang: u har qurilmada o'sha qurilmaning o'zini bildiradi.
4. Windows xavfsizlik devori so'rasa, Node.js uchun «Private networks» ga ruxsat bering.
5. `.env` da `HOST=0.0.0.0` va `COOKIE_SECURE=false` bo'lishi kerak (standart shunday).

Android telefon hotspot yoqsa, boshqa qurilmalar shu hotspotga ulanib ham xuddi shu yo'l bilan kirishi mumkin.

### C) iPhone
iPhone da Node serverni to'g'ridan-to'g'ri ishga tushirish qulay emas. Serverni kompyuterda (yoki Android telefonda) ishga tushirib, iPhone dan B usuli bilan oching.

### D) Bosh ekranga qo'shish
- **Android (Chrome):** uch nuqta menyusi → «Bosh ekranga qo'shish».
- **iPhone (Safari):** «Ulashish» tugmasi → «Bosh ekranga qo'shish».

## Demo hisoblar
| Rol | Telefon | Parol |
| --- | --- | --- |
| Admin | `+998900000000` (`.env` dagi `ADMIN_PHONE`) | `Admin#2026` (`.env` dagi `ADMIN_PASSWORD`) |
| 5 ta demo foydalanuvchi | admin panel → Foydalanuvchilar bo'limida ko'rinadi | `Demo#2026` |

Demo foydalanuvchilar turli holatda: o'z vaqtida to'layotgan, 2 kundan keyin to'lovi bor, 5 kun kechikkan, kreditini yopgan va ariza kutayotgan.

Admin panelda parolning o'zi emas, heshi (`$2a$10$…`) ko'rinadi. Hesh qaytarib bo'lmaydigan shifr: asl parolni undan tiklab bo'lmaydi. Foydalanuvchi parolni unutsa, admin «Parolni tiklash» orqali vaqtinchalik parol beradi.

## Sozlamalar (`.env`)
| Kalit | Standart | Ma'nosi |
| --- | --- | --- |
| `PORT` | `3000` | server porti |
| `HOST` | `0.0.0.0` | `0.0.0.0`: tarmoqdagi qurilmalar ham kiradi; `127.0.0.1`: faqat shu qurilma |
| `NODE_ENV` | `development` | `production` da `JWT_SECRET` majburiy |
| `MONGODB_URI` | — | to'liq MongoDB ulanish manzili |
| `MONGO_USER` / `MONGO_PASSWORD` / `MONGO_HOST` / `MONGO_DB` | `karvon` | MongoDB bo'lakli sozlamalari |
| `JWT_SECRET` | avtomatik (faqat development) | sessiya kaliti, uzun tasodifiy qator |
| `COOKIE_SECURE` | `false` | HTTPS orqasida `true` qiling; http da `true` bo'lsa kirish saqlanmaydi |
| `ADMIN_PHONE` | `+998900000000` | admin telefoni |
| `ADMIN_PASSWORD` | `Admin#2026` | admin paroli (almashtiring) |
| `MAX_UPLOAD_MB` | `1` | bitta fayl uchun maksimal hajm |
| `MAX_STORAGE_MB` | `50` | MongoDB umumiy chegara (MB) |

`.env` ni o'zgartirgandan keyin serverni qayta ishga tushiring (`Ctrl + C`, so'ng `npm start`).

## Buyruqlar
| Buyruq | Vazifasi |
| --- | --- |
| `npm start` | serverni ishga tushiradi |
| `npm run dev` | kod o'zgarganda o'zi qayta ishga tushadi |
| `npm run build` | React frontendni `client/dist` ga yig'adi |
| `npm run client:dev` | Vite dev serverini (`5173`) ishga tushiradi |
| `npm run seed` | bo'sh bazaga admin, demo foydalanuvchilar va 15 avtomobilni yozadi |
| `npm run reset` | hamma ma'lumotni o'chirib, bazani qaytadan to'ldiradi |
| `npm test` | testlarni ishga tushiradi |

## Loyiha tuzilmasi
- `index.js` — kirish fayli
- `src/` — backend (`config`, `routes`, `services`, `db`, `middleware`)
- `client/` — React (Vite) frontend
- `api/` va `vercel.json` — Vercel serverless moslashuvi
- `netlify/` va `netlify.toml` — Netlify Functions moslashuvi
- `tests/` — testlar (`node:test`)

## Xatolar va ularning yechimi
Avval xatoning to'liq matnini terminaldan o'qing: odatda sababi o'sha yerda yozilgan. Quyida eng ko'p uchraydiganlari.

### 1. O'rnatish paytidagi xatolar
| Xato | Nima bo'ldi | Nima qilish kerak |
| --- | --- | --- |
| `node: command not found` | Node.js o'rnatilmagan | nodejs.org dan LTS o'rnating, `node -v` bilan tekshiring |
| `npm ERR! code ENOENT` | Noto'g'ri papkadasiz | `cd karvon`, keyin `package.json` borligini tekshiring |
| `npm ERR! code ETIMEDOUT` | Internet yo'q yoki sekin | Ulanishni tekshirib, `npm install` ni qayta bajaring |
| `Windows: running scripts is disabled` | PowerShell skriptni taqiqlagan | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` yoki CMD |
| `Cannot find module 'express'` | `npm install` bajarilmagan | Loyiha papkasida `npm install` |

### 2. Ishga tushirish paytidagi xatolar
| Xato | Nima bo'ldi | Nima qilish kerak |
| --- | --- | --- |
| `EADDRINUSE: address already in use :::3000` | 3000-port band | Oldingi serverni yoping (`Ctrl + C`) yoki `PORT=3001 npm start` |
| `«JWT_SECRET topilmadi»` | `.env` bo'sh | Production da `.env` ga uzun tasodifiy `JWT_SECRET` yozing |
| `MongoDB ga ulanib bo'lmadi` | Manzil, parol yoki IP xato | `.env` dagi `MONGODB_URI` va MongoDB Atlas Network Access ni tekshiring |
| `INVALID_CREDENTIALS` | Seed bajarilmagan yoki parol boshqa | `.env` dagi `ADMIN_PHONE` / `ADMIN_PASSWORD` ni tekshirib `npm run reset` |

### 3. Telefon bilan bog'liq xatolar
| Muammo | Nima bo'ldi | Nima qilish kerak |
| --- | --- | --- |
| Telefonda sahifa ochilmaydi | Turli Wi-Fi yoki firewall | Bir Wi-Fi ga ulaning, `.env` da `HOST=0.0.0.0`, Windows devorida ruxsat bering |
| Kiraman, lekin darrov chiqib ketaman | `COOKIE_SECURE=true` HTTP da | `.env` da `COOKIE_SECURE=false` qilib qayta ishga tushiring |

### 4. Sayt va API xatolari
| Kod | HTTP | Ma'nosi |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Maydon noto'g'ri to'ldirilgan |
| `UNAUTHORIZED` | 401 | Tizimga kirmagansiz yoki sessiya muddati tugagan |
| `INVALID_CREDENTIALS` | 401 | Telefon yoki parol noto'g'ri |
| `FORBIDDEN` | 403 | Bu bo'limga huquqingiz yo'q |
| `NOT_FOUND` | 404 | Sahifa yoki yozuv topilmadi |
| `PHONE_TAKEN` | 409 | Bu raqam bilan oldin ro'yxatdan o'tilgan |
| `DUPLICATE_REQUEST` | 409 | Bir xil amal ikki marta yuborildi |
| `LOAN_NOT_ACTIVE` | 409 | Kredit tasdiqlanmagan yoki yopilgan |
| `DOWN_PAYMENT_TOO_LOW` | 422 | Boshlang'ich to'lov minimaldan kam |
| `INSUFFICIENT_FUNDS` | 422 | Hisobda mablag' yetarli emas |
| `LIMIT_EXCEEDED` | 422 | O'tkazma limiti oshib ketdi |
| `SELF_TRANSFER` | 422 | O'z kartangizga o'tkazmoqchisiz |
| `FILE_TOO_LARGE` | 413 | Fayl maksimal hajmdan katta |
| `FILE_TYPE_NOT_ALLOWED` | 415 | Faqat jpg, png, webp va pdf mumkin |
| `TOO_MANY_REQUESTS` | 429 | Juda ko'p urinish |
| `STORAGE_LIMIT_EXCEEDED` | 507 | Baza limiti (50 MB) to'lgan |
| `INTERNAL` | 500 | Kutilmagan server xatosi |

## Xavfsizlik
- Parollar `bcryptjs` bilan heshlanadi, asl parol saqlanmaydi.
- Pul amallari atomik: balans manfiy bo'lmaydi, takroriy bosish ikki marta yechmaydi.
- Yuklangan hujjatlarni faqat egasi va admin ko'ra oladi.
- Ishga tushirishdan oldin `ADMIN_PASSWORD` va `JWT_SECRET` ni almashtiring, `.env` ni hech kimga bermang.
- Bu demo. Haqiqiy pul bilan ishlash uchun litsenziyalangan to'lov tizimi, to'liq audit va alohida to'lov shlyuzi kerak.

## Serverga joylash (Vercel / Netlify / VPS)
- **Vercel**: `vercel.json` va `api/index.js` tayyor. Vercel panelida `MONGODB_URI`, `JWT_SECRET` va `COOKIE_SECURE=true` ni Environment Variables ga kiriting.
- **Netlify**: `netlify.toml` va `netlify/functions/api.mjs` tayyor.
- **VPS / Render / Railway**: `npm install && npm install --prefix client && npm run build` va `npm start`.
