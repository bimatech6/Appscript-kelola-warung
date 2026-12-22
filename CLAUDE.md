# Aplikasi Warung Kelontong

Web app Google Apps Script + Google Sheets untuk satu warung klien: kasir, stok, kasbon, belanja, kas, dan laporan. Masalah utama yang diselesaikan adalah stok yang tidak cocok dengan catatan.

## Baca dulu

- `PRD.md`: fitur, aturan bisnis, dan struktur data. Baca bagian terkait sebelum membuat atau mengubah fitur.
- `DESIGN.md`: warna, komponen, dan rancangan layar. Baca sebelum membuat atau mengubah tampilan.

Jika keduanya berbeda, `PRD.md` yang berlaku. Jika permintaan bertentangan dengan PRD, tanyakan dulu. Jangan mengubah PRD tanpa diminta.

## Tahap sekarang

**Tahap 1: Fondasi.** Struktur Sheets, login PIN, hak akses, data barang, dan uji foto barcode.

Kerjakan hanya tahap ini. Tahap berikutnya ada di PRD bagian "Tahapan pengerjaan". Pulsa, cetak struk, dan QRIS otomatis tidak masuk versi 1.

## Aturan yang tidak boleh dilanggar

1. **Stok hanya berubah lewat Mutasi_Stok.** Kolom `Barang.stok` diperbarui dalam proses yang sama dengan penambahan baris mutasi, tidak pernah sendirian.
2. **Semua penulisan transaksi memakai LockService.** Baca ulang data di dalam lock, tulis, panggil `SpreadsheetApp.flush()`, lalu lepas lock di `finally`.
3. **Hak akses diperiksa di server.** Setiap fungsi yang dipanggil dari browser memeriksa sesi dan peran di baris pertama. Hanya fungsi login yang dikecualikan.
4. **Data penjaga disaring di server.** Jangan kirim modal, laba, angka stok, atau selisih ke perangkat penjaga. Kirim status "tersedia", "menipis", atau "habis".
5. **Transaksi tidak dihapus.** Pembatalan dibuat sebagai catatan pembalik.
6. **Transaksi tidak boleh ganda.** ID dibuat di browser. Jika ID sudah ada, kembalikan hasil yang lama.
7. **PIN disimpan sebagai hash dengan salt.** Jangan menulis PIN ke log, kode, atau pesan galat.

## Susunan file

```
PRD.md  DESIGN.md  CLAUDE.md  README.md
.clasp.json          rootDir: "src" (dibuat oleh clasp create-script)
src/
  appsscript.json    zona waktu Asia/Jakarta, runtime V8, pengaturan web app
  Main.js            doGet dan include_
  Api.js             api(): satu-satunya fungsi untuk browser; memeriksa sesi dan peran
  Auth.js            PIN, sesi, peran, pengguna
  Db.js              baca dan tulis Sheets, denganKunci_
  Setup.js           setup(): membuat sheet dan pemilik pertama dari properti PIN_AWAL
  Barang.js          satu file untuk tiap modul
  Beranda.js
  Hitung.js          perhitungan murni tanpa layanan Google (belum ada, dibuat saat dibutuhkan)
  Index.html         kerangka satu halaman
  Style.html         token CSS dari DESIGN.md
  App.html           JavaScript browser; teks pengguna disisipkan lewat html`` sebagai node teks
dev/                 tiruan layanan Google dan server pratinjau, tidak ikut diunggah
tests/               uji server di atas tiruan dev/, tidak ikut diunggah
```

Perbarui bagian ini jika strukturnya berubah.

## Aturan kode Apps Script

- Fungsi global bisa dipanggil siapa pun lewat `google.script.run`. Fungsi internal **wajib berakhiran garis bawah**, misalnya `simpanMutasi_()`. Fungsi publik hanya ada di `Api.js`, kecuali `doGet`, fungsi trigger, dan `setup`.
- Fungsi trigger dan `setup` harus menolak dijalankan dari web app.
- Fungsi publik mengembalikan `{ ok: true, data }` atau `{ ok: false, pesan }`. Pesan memakai bahasa Indonesia yang bisa dipahami penjaga.
- Jangan mengembalikan objek `Date` ke browser. Ubah menjadi teks ISO.
- Baca dan tulis Sheets sekaligus dengan `getValues` dan `setValues`. Jangan memanggilnya di dalam perulangan baris.
- Cari kolom lewat judulnya, bukan nomor urut.
- Uang disimpan sebagai rupiah bulat. Stok disimpan dalam satuan terkecil: pcs, gram, ml, atau rupiah untuk saldo agen.
- Barcode, nomor HP, dan nomor meter disimpan sebagai teks supaya angka nol di depan tidak hilang.
- Teks dari pengguna ditampilkan dengan `textContent`, bukan `innerHTML`. Teks yang diawali `=`, `+`, `-`, atau `@` tidak boleh tersimpan sebagai rumus.
- Kamera langsung diblokir Apps Script. Gunakan input foto sesuai DESIGN.md.
- Nama fungsi, variabel, dan kolom memakai bahasa Indonesia, sama dengan PRD.

## Perintah

Memakai clasp 3.

```bash
clasp login                             # masuk dengan akun Google warung
clasp status                            # lihat file yang akan diunggah
clasp push                              # unggah kode
clasp deployments                       # lihat ID deployment
clasp redeploy <deploymentId> -d "..."  # rilis versi baru, alamat tetap sama
node --test tests/                      # uji server di atas tiruan
node dev/server.js                      # pratinjau di http://localhost:5173, PIN tiruan tampil di terminal
```

- Tanyakan dulu sebelum `push` atau `redeploy` ke aplikasi yang dipakai klien.
- Rilis berikutnya selalu memakai `redeploy`. `clasp deploy` membuat alamat baru.
- Uji di salinan Sheets, bukan di data warung yang asli.

## Sebelum menyatakan selesai

- Cocokkan hasil dengan kolom "Dinyatakan selesai jika" di PRD, dan sebutkan kodenya, misalnya ST-4.
- Uji sebagai pemilik dan sebagai penjaga. Periksa isi jawaban server, bukan hanya layarnya.
- Periksa tampilan di lebar 360 px.
- Sebutkan apa yang belum diuji.

## Rahasia

Jangan menyimpan kata sandi, PIN, ID Sheets klien, atau `.clasprc.json` di repo. ID Sheets disimpan di Script Properties.

Percakapan dan penjelasan memakai bahasa Indonesia.
