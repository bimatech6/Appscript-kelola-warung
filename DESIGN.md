# DESIGN.md: Aplikasi Warung Kelontong

Panduan tampilan untuk web app Apps Script versi 1. Gayanya mengikuti gambar referensi dashboard "Sales Report". Isi dan perilakunya mengikuti PRD Aplikasi Warung Kelontong.

Jika dokumen ini berbeda dengan PRD, PRD yang berlaku.

## 1. Arah desain

Tampilan terang, kartu putih membulat di atas latar ungu muda, dan satu warna biru kuat untuk hal terpenting di setiap layar.

Tiga prinsip:

1. **Kasir harus cepat.** Penjualan 5 barang selesai dalam 30 detik atau kurang.
2. **Selisih harus terlihat.** Hal yang menunggu tindakan pemilik tampil paling atas di beranda.
3. **Satu fokus per layar.** Hanya satu kartu atau tombol yang memakai biru penuh.

### Yang diambil dari referensi

| Unsur referensi | Pemakaian di aplikasi warung |
| --- | --- |
| Sidebar putih dengan menu aktif berwarna biru | Menu laptop. Di HP menjadi menu bawah |
| Satu kartu biru di antara kartu putih | Penjualan hari ini |
| Angka besar dengan keterangan kecil | Semua kartu ringkasan |
| Label hijau dan merah berbentuk pil | Perbandingan angka dan status |
| Grafik batang berpasangan | Penjualan dan laba 7 hari |
| Daftar kategori dengan angka di kanan | Barang terlaris |
| Kartu hitam di bawah sidebar | Status kas: buka atau tutup kas |

### Yang tidak dipakai

- Grafik cincin dan gelembung, karena sulit dibaca untuk membandingkan jumlah. Gantinya daftar dengan batang mendatar.
- Kartu Visitor, peta negara, Feedback, dan Upgrade Pro, karena tidak ada di PRD.
- Nama, logo, dan foto pada referensi. Gunakan nama dan logo warung klien.
- Teks abu-abu sangat muda, karena sulit dibaca di warung yang terang.

## 2. Token warna

Warna dasar diambil dari gambar referensi. Merah digelapkan dan ditambah warna kuning supaya status terbaca jelas.

```css
:root {
  /* Permukaan */
  --bg: #EDEDF7;             /* latar aplikasi */
  --surface: #FFFFFF;        /* kartu, sidebar, menu bawah */
  --surface-muted: #F6F6FB;  /* ikon, kolom isian, baris selang */
  --border: #E1E2EC;         /* garis pemisah */
  --border-input: #858896;   /* garis tepi kolom isian */

  /* Teks */
  --text: #17181C;
  --text-muted: #5F6270;
  --text-on-primary: #FFFFFF;

  /* Utama */
  --primary: #4553F0;
  --primary-dark: #3340C9;   /* saat ditekan, teks di atas primary-soft */
  --primary-soft: #E6E8FE;

  /* Panel gelap */
  --ink: #1B1B1B;

  /* Status */
  --success: #73EE7C;        /* pil hijau terang, teks success-text */
  --success-soft: #D6F7DA;
  --success-text: #0F5A24;
  --warning-soft: #FFEDC2;
  --warning-text: #7A4A00;
  --danger: #D02A2A;         /* tombol berbahaya, teks putih */
  --danger-soft: #FDE0DF;
  --danger-text: #A81616;

  /* Grafik */
  --chart-main: #4553F0;
  --chart-compare: #B9BCCB;
}
```

### Arti warna

| Warna | Arti | Contoh |
| --- | --- | --- |
| Biru | Tindakan utama atau menu aktif | Bayar, Simpan, menu Kasir |
| Hijau | Cocok, lunas, atau naik | Stok cocok, kasbon lunas |
| Kuning | Perlu diperhatikan | Stok menipis, menunggu harga, menunggu persetujuan |
| Merah | Masalah atau tindakan yang sulit dikembalikan | Selisih kurang, stok habis, batalkan transaksi |

Status selalu memakai warna **dan** tulisan. Jangan mengandalkan warna saja.

Rasio kontras teks minimal 4,5:1. Pasangan warna teks pada token di atas sudah memenuhinya.

## 3. Huruf

Gunakan **Plus Jakarta Sans** dari Google Fonts, dengan cadangan `system-ui, sans-serif`. Cukup muat ketebalan 400, 500, 600, dan 700.

| Peran | HP | Laptop | Tebal |
| --- | --- | --- | --- |
| Total bayar di kasir | 32 px | 40 px | 700 |
| Angka kartu ringkasan | 24 px | 28 px | 700 |
| Judul halaman | 20 px | 24 px | 700 |
| Judul kartu | 16 px | 18 px | 600 |
| Isi dan nama barang | 16 px | 15 px | 500 |
| Keterangan | 14 px | 13 px | 400 |
| Label pil | 12 px | 12 px | 600 |

- Ukuran terkecil 12 px.
- Kolom isian minimal 16 px di HP.
- Angka dalam tabel rata kanan dengan `font-variant-numeric: tabular-nums`.

## 4. Jarak, sudut, dan bayangan

```css
:root {
  --space-1: 4px;   --space-2: 8px;   --space-3: 12px;
  --space-4: 16px;  --space-5: 24px;  --space-6: 32px;

  --radius-sm: 10px;    /* ikon, kolom isian */
  --radius-md: 14px;    /* tombol, menu aktif */
  --radius-lg: 20px;    /* kartu */
  --radius-pill: 999px; /* label status */

  --shadow-primary: 0 8px 20px rgba(69, 83, 240, .22); /* hanya kartu biru */
  --shadow-sheet: 0 -8px 24px rgba(23, 24, 28, .12);   /* panel bawah di HP */
}
```

- Kartu putih tidak memakai bayangan. Bedanya dengan latar sudah cukup.
- Isi kartu berjarak 16 px di HP dan 24 px di laptop.
- Jarak antarkartu 12 px di HP dan 16 px di laptop.

## 5. Susunan halaman

| Lebar layar | Menu | Susunan isi |
| --- | --- | --- |
| Di bawah 768 px | Menu bawah | 1 kolom, kartu ringkasan 2 kolom |
| 768 sampai 1.199 px | Sidebar ikon, 72 px | 2 kolom |
| 1.200 px ke atas | Sidebar penuh, 220 px | 3 kolom seperti referensi |

Rancang untuk HP lebar 360 px lebih dulu.

### Menu pemilik

| Kelompok | Menu |
| --- | --- |
| Harian | Beranda, Kasir, Kasbon, Kas |
| Barang | Data Barang, Hitung Stok, Barang Keluar, Belanja |
| Pemilik | Persetujuan, Laporan, Pengguna, Pengaturan |

Menu bawah di HP: **Beranda, Kasir, Stok, Persetujuan, Lainnya**. Menu Persetujuan menampilkan jumlah yang menunggu.

### Menu penjaga

Menu bawah di HP: **Kasir, Hitung Stok, Barang Masuk, Kasbon, Lainnya**. Lainnya berisi Barang Keluar, Buka/Tutup Kas, dan Keluar.

Setelah masuk, penjaga langsung dibawa ke Kasir. Menu pemilik tidak ditampilkan sama sekali, bukan dibuat abu-abu.

## 6. Komponen

### Tombol

| Jenis | Tampilan | Dipakai untuk |
| --- | --- | --- |
| Utama | Biru, teks putih, tinggi 52 px | Satu tindakan utama per layar |
| Kedua | Biru muda, teks biru tua, tinggi 48 px | Tambah barang, simpan sementara |
| Netral | Putih, garis tepi, tinggi 48 px | Batal, kembali |
| Bahaya | Merah, teks putih, tinggi 48 px | Batalkan transaksi, tolak |

- Area sentuh minimal 48 × 48 px, dengan jarak minimal 8 px.
- Tombol memakai kata kerja: "Bayar", "Simpan Hitungan", "Setujui".
- Saat menyimpan, tombol terkunci dan bertuliskan "Menyimpan…".
- Fokus keyboard tampil sebagai garis biru 2 px dengan jarak 2 px.

### Kartu ringkasan

Urutannya: ikon di kotak kecil dan label pil di atas, nama angka, lalu angka besar dengan pembandingnya.

- Hanya **Penjualan hari ini** yang memakai kartu biru.
- Pembanding ditulis jelas: "dibanding kemarin".
- Jika belum ada pembanding, label pil tidak ditampilkan.
- Warna mengikuti dampaknya. Kenaikan nilai stok hilang berwarna merah, bukan hijau.

### Label status

| Label | Warna |
| --- | --- |
| Tersedia, Cocok, Lunas, Disetujui | Hijau muda |
| Menipis, Menunggu persetujuan, Menunggu harga, Hitung ulang | Kuning |
| Habis, Selisih, Jatuh tempo, Dibatalkan | Merah muda |
| Nonaktif | Abu-abu |

### Baris barang

Nama barang di kiri, satuan di bawahnya, harga di kanan. Nama panjang boleh dua baris dan tidak dipotong.

- Pemilik melihat angka stok, misalnya "24 pcs".
- Penjaga hanya melihat Tersedia, Menipis, atau Habis.

### Kolom isian

- Label selalu tampil di atas kolom, tidak hanya di dalamnya.
- Jumlah dan uang membuka papan angka lewat `inputmode="numeric"`. Untuk kg gunakan `inputmode="decimal"`.
- Pesan salah tampil di bawah kolom dan menyebut cara memperbaikinya.

### Panel bawah dan dialog

Di HP, pilihan satuan, pembayaran, dan alasan selisih muncul sebagai panel dari bawah. Di laptop menjadi dialog di tengah, lebar maksimal 480 px.

### Tabel

Di laptop memakai tabel dengan tinggi baris 52 px. Di HP setiap baris menjadi kartu, bukan tabel yang digeser ke samping.

### Grafik

- Batang membulat di atas, biru untuk angka utama dan abu-abu untuk pembanding.
- Sumbu dimulai dari nol.
- Di laptop, angka muncul saat batang disorot. Di HP, saat batang disentuh.
- Buat dengan SVG atau CSS sederhana supaya halaman cepat dibuka.

### Ikon

Ikon garis setebal 1,75 px, ukuran 20 px, atau 24 px di menu bawah. Pakai SVG langsung di HTML dari satu keluarga ikon, misalnya Lucide. Ikon menu selalu disertai tulisan.

## 7. Layar utama

### Masuk

Logo dan nama warung, pilihan nama pengguna, lalu papan PIN 6 angka dengan tombol minimal 64 px.

- PIN salah: "PIN salah. Sisa 3 percobaan."
- Terkunci: "Terlalu banyak percobaan. Coba lagi dalam 15 menit."

### Beranda pemilik

Urutan di HP dari atas ke bawah:

1. **Perlu tindakan:** selisih stok, barang keluar, permintaan pembatalan, dan belanja yang menunggu harga
2. **Kartu ringkasan:** penjualan hari ini, laba, jumlah transaksi, nilai selisih stok
3. **Penjualan dan laba 7 hari**
4. **Stok menipis**
5. **Utang supplier yang mendekati jatuh tempo**
6. **Barang terlaris**

Di laptop, nomor 2 dan 3 berada di dua kolom kiri. Nomor 1, 4, 5, dan 6 berada di kolom kanan.

Kartu hitam di sidebar menampilkan status kas, misalnya "Kas dibuka 07.00", dengan tombol "Tutup Kas".

### Kasir (KS-1 sampai KS-6)

**HP:** pencarian di atas, barang favorit dalam 2 kolom, dan ringkasan keranjang yang menempel di bawah: "5 barang · Rp48.500 · Bayar".

**Laptop:** daftar barang di kiri dan keranjang 380 px di kanan yang selalu terlihat.

- Kolom scan selalu siap menerima scanner. Setelah barang masuk, kolom kembali aktif.
- Barang yang baru ditambah disorot sebentar dengan biru muda.
- Barang tidak ditemukan: tampilkan kodenya dan tombol "Cari dengan nama".
- Cara bayar: Tunai, QRIS, Transfer, Kasbon. Pembayaran bisa dibagi.
- Tunai menyediakan tombol Uang Pas, Rp20.000, Rp50.000, dan Rp100.000. Kembalian tampil besar.
- QRIS menampilkan centang "Uang sudah masuk" sebelum bisa disimpan.
- Kasbon wajib memilih pelanggan. Sisa utang dan batasnya tampil di situ.

### Barang khusus (BK-1 sampai BK-7)

| Barang | Tampilan saat dipilih |
| --- | --- |
| Ecer | Pilihan "Berat" atau "Nominal Rp". Tombol cepat 250 g, 500 g, dan 1 kg |
| Token listrik | Pilih nominal, lalu isi nomor meter. Nomor tampil berkelompok 4 angka agar mudah diperiksa |
| Gas 3 kg dan 12 kg | Dua pilihan besar: "Tukar tabung" dan "Beli dengan tabung" |

### Hitung Stok penjaga (ST-1, ST-2, ST-9)

Satu barang per layar, dengan kemajuan "Barang 4 dari 15".

- Tombol utama "Foto Barcode", lalu pilihan "Cari dengan nama".
- Setelah barang terbuka: nama, satuan, dan satu kolom angka besar.
- **Angka sistem dan besar selisih tidak pernah tampil di layar penjaga.**
- Setelah disimpan cukup tulis "Hitungan tersimpan", tanpa memberi tahu cocok atau tidak.
- Foto tidak terbaca: "Barcode belum terbaca. Dekatkan HP dan pastikan tidak silau."

### Persetujuan pemilik (ST-3, ST-4)

Setiap kartu berisi nama barang, stok sistem, hasil hitung, selisih dalam jumlah dan rupiah, nama penghitung, serta waktunya.

- Alasan wajib dipilih sebelum tombol "Setujui" aktif.
- Tombol kedua: "Minta Hitung Ulang".
- Selisih dalam batas susut sudah terisi alasan "Susut".

### Laporan (LP-1 sampai LP-5)

Pilihan waktu di atas: Hari ini, 7 hari, Bulan ini, dan Pilih tanggal. Laba ditampilkan bertahap: penjualan, dikurangi modal, pengeluaran, dan stok hilang, hingga laba.

## 8. Keadaan layar

| Keadaan | Tampilan |
| --- | --- |
| Memuat | Kerangka kartu abu-abu, bukan layar kosong |
| Kosong | Satu kalimat dan satu tombol, misalnya "Belum ada barang. Tambah Barang" |
| Berhasil | Pesan singkat 3 detik di bawah layar |
| Gagal menyimpan | Pesan tetap tampil: "Belum tersimpan. Keranjang masih aman." dengan tombol "Coba Lagi" |
| Batas kasbon terlampaui | Panel kuning dengan sisa batas. Hanya pemilik yang bisa mengizinkan lewat PIN |

Animasi paling lama 200 ms dan dimatikan jika perangkat meminta `prefers-reduced-motion`.

## 9. Bahasa dan format

- Bahasa Indonesia sehari-hari: "Barang Keluar", bukan "Stock Adjustment".
- Uang: `Rp12.500`, tanpa desimal. Di grafik boleh disingkat: `Rp1,2 jt`.
- Berat: `250 g`, `1,5 kg`. Data tetap disimpan dalam gram.
- Tanggal: `Sel, 22 Des 2026`. Jam: `15.30`.
- Selisih selalu memakai tanda: `−3 pcs` atau `+2 pcs`.

## 10. Aturan untuk Apps Script

- Token CSS disimpan di satu file `Style.html` dan disisipkan ke semua halaman. Jangan menulis kode warna langsung di komponen.
- Aplikasi dibuat sebagai satu halaman. Pindah menu tidak memuat ulang halaman.
- Tambahkan meta viewport lewat `addMetaTag('viewport', 'width=device-width, initial-scale=1')` di `doGet`.
- Foto barcode memakai `<input type="file" accept="image/*" capture="environment">`, karena kamera langsung diblokir Apps Script.
- Harga modal, laba, angka stok, dan selisih disaring di server untuk penjaga. Menyembunyikannya dengan CSS tidak cukup.

## 11. Daftar periksa

- [ ] Nyaman dipakai di layar 360 px tanpa geser ke samping
- [ ] Hanya satu unsur biru penuh yang menonjol di area isi
- [ ] Semua tombol minimal 48 px
- [ ] Status punya tulisan, tidak hanya warna
- [ ] Layar penjaga bebas dari angka stok, selisih, modal, dan laba
- [ ] Keadaan memuat, kosong, dan gagal sudah dibuat
- [ ] Kasir bisa dipakai dari scan sampai bayar tanpa mouse di laptop

## 12. Yang masih menunggu klien

- Nama dan logo warung
- Warna khas warung, jika ingin mengganti biru
- Daftar barang favorit untuk layar kasir
