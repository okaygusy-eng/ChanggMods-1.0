# ChanggMods

Starter web license portal dengan backend Node.js + SQLite. Dapat dikembangkan dan dideploy dari HP melalui layanan hosting yang mendukung Node.js.

## Fitur
- Portal aktivasi license key.
- Key terikat ke ID perangkat yang dibuat browser.
- Admin API untuk membuat, melihat, mencabut, mengaktifkan, dan reset perangkat.
- Masa berlaku lisensi.

## Menjalankan
1. Install Node.js 20 atau lebih baru.
2. Jalankan `npm install`.
3. Salin `.env.example` menjadi `.env`.
4. Ganti `ADMIN_TOKEN` dengan rahasia panjang dan acak.
5. Jalankan `npm start`.
6. Buka alamat hosting yang diberikan.

## API admin
Semua endpoint admin membutuhkan header `x-admin-token`.

- `GET /api/admin/licenses`
- `POST /api/admin/licenses` dengan JSON `{"days":30}`
- `PATCH /api/admin/licenses/:id` dengan JSON `{"action":"revoke"}`, `{"action":"activate"}`, atau `{"action":"reset-device"}`.

## Catatan keamanan
- Jangan membagikan `ADMIN_TOKEN`.
- Gunakan HTTPS pada hosting produksi.
- ID perangkat browser bukan identitas perangkat yang tidak bisa dipalsukan; pengguna dapat menghapus data browser atau mengganti browser. Untuk aplikasi Android native, gunakan identitas instalasi yang dibuat dan disimpan secara aman.
- Ini adalah starter project. Sebelum dipakai secara komersial, tambahkan rate limiting, audit log, backup database, dan proteksi brute force.
- Portal ini hanya menangani lisensi dan akses fitur aplikasi yang sah; bukan sistem cheat atau injeksi ke game pihak ketiga.
