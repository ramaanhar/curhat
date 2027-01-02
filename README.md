# Curhat - diary online (PWA)

Node.js + Express + Sequelize (PostgreSQL / SQLite) + frontend PWA tanpa build step.

## Menjalankan
    npm install
    cp .env.example .env    # lalu isi ENCRYPTION_KEY
    npm start

Buka http://localhost:3000, login **admin / admin123**.

Tanpa `DATABASE_URL`, data disimpan di `curhat.sqlite`. Untuk PostgreSQL, buat database lalu isi `DATABASE_URL`.

## Install sebagai PWA
PWA butuh HTTPS (kecuali `localhost`). Untuk diakses dari HP, deploy ke server ber-HTTPS atau pakai tunnel.
- Android (Chrome): menu ⋮ > Install app / Tambahkan ke layar utama
- iPhone (Safari): Bagikan > Tambahkan ke Layar Utama
- Desktop (Chrome/Edge): ikon install di address bar

Offline: hanya tampilan aplikasi yang tersedia. Membaca dan menyimpan catatan butuh koneksi.

## Sebelum dipakai sungguhan
- Set `NODE_ENV=production` dan `JWT_SECRET`
- Ganti password admin (akun dummy dibuat otomatis jika belum ada)
- Ganti `sequelize.sync()` dengan migration
- Simpan cadangan `ENCRYPTION_KEY` terpisah dari database
- Setiap mengubah file di `public/`, naikkan versi `CACHE` di `sw.js`

## Enkripsi
Judul dan isi catatan dienkripsi AES-256-GCM sebelum disimpan. Tanggal tidak dienkripsi (dipakai untuk urutan).
Ini melindungi dari kebocoran database/backup, bukan dari orang yang menguasai server (kunci ada di server).

Upgrade dari versi lama: backup database, isi `ENCRYPTION_KEY`, matikan aplikasi, lalu `npm run migrate:encrypt`.

## Health check
- `GET /api/health/live`: server hidup (tanpa database). Pakai ini untuk Health Check Path di Render.
- `GET /api/health`: server dan database siap (200) atau database belum siap (503).

Jangan arahkan monitor berkala ke `/api/health`: Neon jadi tidak pernah tidur dan jatah compute gratis cepat habis.

## Struktur
    src/  config, models, repositories, controllers, validations, routes, middlewares, utils
    scripts/  migrasi enkripsi
    public/  index.html, app.js, styles.css, sw.js, manifest.webmanifest, icons
