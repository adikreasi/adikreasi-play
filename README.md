# ADIKREASI PLAY

Aplikasi pemutar musik modern **dark mode ungu–pink** berbasis **HTML, CSS, JavaScript + Capacitor Android**.

## Fitur Utama
- **Header & Brand**: Menggunakan logo putih resmi `logo-adikreasi-play.png` (`D:\Logo Adikreasi Play02.png`).
- **Search Bar & Kategori**: `All`, `Songs`, `Playlists`, `Artists`, `Albums`, `Podcasts`.
- **Top Picks**: `Daily Mix`, `Chill Vibes`, `Top Hits` dengan artwork neon ungu–pink.
- **Popular Songs**: Highlight lagu aktif dengan equalizer animasi pink.
- **Floating Bottom Player**: `Love`, `Shuffle`, `Prev`, `Play/Pause`, `Next`, `Repeat` (Off / All / One).
- **Bottom Navigation**: `Home`, `Search`, `Library`, `Profile`.
- **iTunes Search API**: Pencarian lagu, artis, album, dan podcast secara live.
- **YouTube Embed Full Player**:
  - 5 lagu default sudah tertaut ke video YouTube resmi.
  - Untuk lagu baru hasil pencarian iTunes: putar preview audio instan, tempel link/ID YouTube langsung di player, atau isi YouTube Data API v3 key (opsional) di menu **Profile** agar pencarian video penuh berjalan otomatis.

## Cara Build APK Android
### Opsi 1 — Otomatis via GitHub Actions (Tanpa Android Studio)
1. Upload folder `adikreasi-play` ini ke repository GitHub.
2. Push ke branch `main`.
3. Buka tab **Actions** → workflow **`Build ADIKREASI PLAY (Android APK)`**.
4. Unduh artifact **`ADIKREASI-PLAY-APK`**.

### Opsi 2 — Lokal (dengan Android Studio / JDK 17 / Android SDK)
```bash
npm install
npm run build
npx cap sync android
npx cap open android
```
