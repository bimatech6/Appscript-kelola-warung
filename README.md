# Aplikasi Warung Kelontong

Web app Google Apps Script untuk mencatat penjualan, stok, kasbon, dan laba warung dari HP. Datanya tersimpan di Google Sheets milik warung. Rancangannya ada di [PRD.md](PRD.md) dan [DESIGN.md](DESIGN.md).

## Status

Tahap 1 (Fondasi) sudah dibuat:

- 17 sheet sesuai PRD, dibuat oleh fungsi `setup`
- Masuk dengan nama dan PIN 6 angka. PIN disimpan sebagai hash dengan salt, dan akun terkunci 15 menit setelah 5 kali salah
- Hak akses diperiksa di server pada setiap permintaan. Penjaga tidak pernah menerima angka stok, modal, atau susut
- Data barang dan satuan jual (pemilik), dengan foto barcode untuk mengisi kode
- Kelola pengguna dan PIN (pemilik)
- Kasir: daftar barang dan scan barcode lewat scanner. Keranjang dan pembayaran dibuat di tahap 2
- Hitung Stok: uji foto barcode di HP. Menyimpan hitungan dibuat di tahap 2

Menu lain sudah tampil, dengan keterangan tahap kapan menu itu dibuat.

## Isi folder

| Folder | Isi |
| --- | --- |
| `src/` | Kode yang dikirim ke Apps Script. File `.js` menjadi `.gs`, file `.html` menjadi halaman |
| `dev/` | Pratinjau dan uji di laptop, tanpa akun Google. Tidak ikut dikirim |

## Pratinjau dan uji di laptop

Butuh Node.js 18 atau lebih baru.

```powershell
node dev/server.js
```

Buka http://localhost:5173. PIN contoh dibuat acak dan tampil di terminal saat server mulai. Data hilang setiap server dimatikan.

```powershell
node --test tests/
```

Uji ini memeriksa login, kunci PIN, sesi yang dicabut, dan bahwa penjaga tidak menerima angka stok atau modal.

## Kirim ke Apps Script dengan clasp

Lakukan sekali, dengan akun Gmail khusus warung:

1. Pasang clasp: `npm install -g @google/clasp`
2. Buka https://script.google.com/home/usersettings dengan akun warung, lalu nyalakan **Google Apps Script API**.
3. `clasp login`, lalu pilih akun warung di browser.
4. Dari folder ini: `clasp create-script --type standalone --title "Aplikasi Warung" --rootDir src`. File `.clasp.json` akan dibuat. Jika `src/appsscript.json` ikut tertimpa, kembalikan dengan `git checkout src/appsscript.json`, karena zona waktu dan pengaturan web app ada di file itu.
5. `clasp push`
6. `clasp open-script`. Di Setelan proyek, tambahkan properti skrip `PIN_AWAL` berisi 6 angka pilihan Anda. Lalu pilih fungsi `setup`, tekan Jalankan, dan izinkan akses. `setup` membuat file Data Warung, akun Pemilik dengan PIN itu, lalu menghapus `PIN_AWAL`. PIN tidak pernah ditulis ke log.
7. Di editor: Terapkan, Deployment baru, jenis Aplikasi web. Jalankan sebagai **Saya**, akses **Siapa saja**. Salin alamat web app.

Setelah itu, setiap perubahan cukup dikirim dengan `clasp push`. Supaya alamat web app tetap sama, perbarui deployment yang ada dengan `clasp update-deployment <deploymentId>`.

Jika PIN pemilik lupa, isi lagi properti `PIN_AWAL` lalu jalankan `setup`. Karena data sudah ada, `setup` hanya mengganti PIN pemilik aktif pertama.

## Catatan

- Nama warung untuk sementara diubah di sheet Pengaturan, baris `nama_warung`.
- Rail menu di layar 768–1.199 px dibuat 88 px, bukan 72 px seperti di DESIGN.md, karena label "Persetujuan" 12 px tidak muat.
- Modal disimpan dalam rupiah bulat per satuan dasar (aturan CLAUDE.md). Untuk barang ecer per gram, misalnya Rp12.500/kg, modal per gram menjadi Rp13 dan sedikit membulat.
- Chrome Android membaca barcode dengan pembaca bawaannya. Browser lain memuat pembaca cadangan dari cdn.jsdelivr.net saat pertama dipakai.
- Menu Pengaturan (pemilik) menampilkan QR alamat aplikasi untuk dibuka di HP penjaga. Pembuat QR juga dimuat dari cdn.jsdelivr.net; QR dibuat di browser.
