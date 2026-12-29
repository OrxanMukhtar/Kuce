# bazar.AZ

Azərbaycanın pulsuz rəqəmsal layihə bazarı və yaradıcılar icması.

## Lokal işə salmaq

İki terminal aç:

```bash
npm ci
npm run api
```

İkinci terminalda:

```bash
npm run dev
```

Vite ünvanını brauzerdə aç. API `127.0.0.1:4174` ünvanında işləyir. Lokal məlumatlar `data/` qovluğunda saxlanır və Git-ə daxil edilmir.

## Cari funksiyalar

- Ad-soyad, unikal username və e-poçtla hesab yaratmaq, daxil olmaq; parollar scrypt ilə hash olunur.
- Parametrlərdə ad və e-poçtu dəyişmək, cari parolla təsdiqləyərək parolu yeniləmək.
- Qeydiyyatdan keçmiş istifadəçilər üçün layihə əlavə etmək, ulduz vermək və şərh yazmaq.
- Layihə sahibinin öz layihəsini silməsi və parametrlərdə layihələrinin ayrıca siyahısını, baxış, keçid, ulduz və şərh statistikasını görməsi.
- Layihə linki, profil şəkli və istənilən fayl formatını qəbul edən fayl yükləmə. Hər fayl üçün cari hədd 100 MB, layihə başına 12 fayldır.
- Layihə baxış, keçid və ulduz sayları; göstəricilər ana səhifədə canlı yenilənir.
- Ən çox maraq görən layihə avtomatik hero sahəsində göstərilir.
- Mobil ekranlarda navbarın altında uyğunluq bildirişi.
- Demo layihələr üçün fotolar Unsplash şəkil URL-lərindən göstərilir; istifadəçi layihələrinin cover-ları API upload qovluğunda saxlanır.
- Qiymət və ödəniş funksiyası yoxdur.

## İstehsala çıxarmazdan əvvəl

Hazırkı API lokal prototip üçün JSON yaddaşından istifadə edir. Çox istifadəçinin eyni vaxtda işləməsi, etibarlı məlumat saxlanması və GitHub Pages-də backend işlətmək üçün uyğun deyil. Saytı ictimai istifadəyə açmazdan əvvəl API-ni verilənlər bazası olan backend hostuna yerləşdirmək, faylları obyekt yaddaşına köçürmək, e-poçt təsdiqi, parol bərpası, sorğu limitləri, moderasiya və şikayət mexanizmi əlavə etmək lazımdır. Upload API istənilən MIME növünü saxlayır; fayllar yükləmə kimi təqdim edilir. Fayl ölçüsü limiti və zərərli faylları yoxlama axını istehsal mühitinin tələblərinə uyğun seçilməlidir.
## Yerləşdirmə

Vercel statik frontend-i `dist/` qovluğundan build edir. Lokal prototip API-si Vercel-ə yerləşmir: qeydiyyat, şərhlər, ulduzlama və upload-lar üçün ayrıca daimi verilənlər bazası və API hostu lazımdır. GitHub Pages də yalnız statik frontend yayımlayır.
