# PRD Aplikasi Warung Kelontong (Apps Script)

22 Desember 2026 · BimaTech

Aplikasi ini mencatat penjualan, stok, kasbon, dan laba warung dari HP. Datanya tersimpan di Google Sheets milik pemilik warung, tanpa biaya server.

## Tujuan

Masalah utama warung adalah stok di catatan sering tidak cocok dengan barang di rak. Versi 1 harus membuat setiap selisih terlihat, punya alasan, dan diketahui pemilik.

| Tujuan | Ukuran | Usulan target |
| --- | --- | --- |
| Stok akurat | Barang yang jumlahnya cocok saat dihitung | ≥ 95% setelah 3 bulan |
| Selisih bisa dijelaskan | Selisih yang punya alasan dan persetujuan pemilik | 100% |
| Kasir tidak melambat | Waktu dari scan pertama sampai tersimpan, 5 barang | ≤ 30 detik |
| Utang tidak terlupa | Kasbon yang tercatat dengan nama dan tanggal | 100% |
| Laba diketahui | Laporan harian siap setelah kas ditutup | Hari itu juga |

Angka awal diambil dari hitung stok pertama, sebelum aplikasi dipakai berjualan.

## Pengguna dan hak akses

Pemilik memegang semua data, sedangkan penjaga hanya bisa melayani dan mencatat. Penjaga tidak melihat harga modal dan laba, dan tidak diberi akses ke file Google Sheets.

| Kegiatan | Pemilik | Penjaga |
| --- | --- | --- |
| Jual barang dan catat kasbon | Ya | Ya |
| Terima cicilan kasbon | Ya | Ya |
| Catat barang masuk dari supplier | Ya | Jumlah saja, tanpa harga modal |
| Catat barang rusak atau dipakai sendiri | Ya | Ya, menunggu persetujuan |
| Hitung stok di rak | Ya | Ya, tanpa melihat angka sistem |
| Setujui selisih stok | Ya | Tidak |
| Batalkan transaksi | Ya | Mengajukan saja |
| Ubah barang dan harga | Ya | Tidak |
| Lihat harga modal, laba, dan laporan | Ya | Tidak |
| Kelola pengguna dan PIN | Ya | Tidak |

## Ruang lingkup

Versi 1 dibuat untuk satu warung dengan 200–1.000 jenis barang dan 50–200 transaksi per hari. Aplikasi dibuka lewat browser di HP Android dan laptop, dibantu scanner barcode.

**Masuk versi 1**

- Kasir dan data barang
- Kontrol stok: mutasi, hitung stok, persetujuan selisih
- Kasbon pelanggan
- Belanja ke supplier dan utang ke supplier
- Kas harian, laporan laba, dan laporan stok
- Barang ecer, token listrik, dan gas 3 kg dan 12 kg dengan tukar tabung
- Pembayaran QRIS dicatat manual: kasir memeriksa uang masuk, lalu memilih QRIS sebagai cara bayar
- Scan barcode dengan kamera HP, khusus untuk hitung stok

**Tidak masuk versi 1**

- Cetak struk
- Konfirmasi QRIS otomatis lewat payment gateway
- Pesan WhatsApp otomatis
- Mode tanpa internet
- Lebih dari satu cabang
- Pembelian token otomatis ke agen (token dibeli di aplikasi agen, lalu dicatat di kasir)
- Penjualan pulsa, direncanakan untuk versi 2. Sampai saat itu uangnya disimpan terpisah dari laci kasir agar tutup kas tetap cocok

## Cara kerja stok

Angka stok tidak pernah diketik langsung. Setiap perubahan ditambahkan sebagai satu baris mutasi, sehingga selisih bisa ditelusuri sampai ke kejadiannya.

```mermaid
flowchart TD
    A["Penjualan<br/>stok berkurang"] --> S
    B["Barang masuk<br/>stok bertambah"] --> S
    C["Rusak, dipakai<br/>stok berkurang"] --> S
    D["Hitung stok<br/>stok disesuaikan"] --> S
    E["Pembatalan<br/>stok dikembalikan"] --> S
    S["Apps Script memeriksa, lalu menulis<br/>hak akses, antrean tulis, persetujuan pemilik"] --> M
    M["Mutasi Stok<br/>barang, jumlah, alasan, pelaku, waktu"] --> H1
    M --> H2
    M --> H3
    H1["Stok saat ini<br/>angka untuk pemilik saja"]
    H2["Kartu stok<br/>riwayat lengkap tiap barang"]
    H3["Laporan selisih<br/>barang, alasan, nilai rupiah"]
```

Barang rusak dan hasil hitung stok baru mengubah angka setelah pemilik menyetujuinya.

## Kebutuhan fitur

Semua kebutuhan di bawah wajib ada di versi 1. Kode di kolom pertama dipakai sebagai acuan saat pengujian.

### Kontrol stok

| Kode | Kebutuhan | Dinyatakan selesai jika |
| --- | --- | --- |
| ST-1 | Hitung stok harian per rak atau kategori | Aplikasi memilih 10–20 barang per hari. Barang terlaris dan yang pernah selisih didahulukan |
| ST-2 | Hitung tanpa contekan | Penjaga hanya mengisi jumlah fisik. Angka sistem tidak tampil di layar mana pun milik penjaga, termasuk kasir yang hanya menampilkan status tersedia, menipis, atau habis |
| ST-3 | Selisih wajib beralasan | Pilihan alasan: salah input, rusak, kedaluwarsa, dipakai sendiri, hilang, salah hitung |
| ST-4 | Persetujuan pemilik | Stok berubah hanya setelah disetujui. Pemilik bisa meminta hitung ulang |
| ST-5 | Kartu stok | Saldo akhir kartu sama dengan stok di daftar barang |
| ST-6 | Barang rusak atau dipakai sendiri | Tercatat dengan jumlah, alasan, dan nama pencatat |
| ST-7 | Peringatan stok menipis | Barang di bawah stok minimum muncul di beranda |
| ST-8 | Pemeriksaan otomatis tiap malam | Stok tersimpan dibandingkan dengan jumlah mutasi. Perbedaan dilaporkan ke pemilik |
| ST-9 | Scan barcode dengan kamera HP saat hitung stok | Foto barcode membuka barang yang benar, lalu penjaga mengetik jumlahnya. Barang tanpa barcode dicari lewat nama |

### Kasir

| Kode | Kebutuhan | Dinyatakan selesai jika |
| --- | --- | --- |
| KS-1 | Tambah barang lewat scan, pencarian nama, atau tombol barang favorit | Scan barcode menambah barang tanpa menyentuh layar |
| KS-2 | Pilih satuan jual | Satu barang bisa dijual per pcs, renteng, dus, atau kg dengan harga berbeda |
| KS-3 | Cara bayar tunai, QRIS manual, transfer, atau kasbon | Pembayaran bisa dibagi, misalnya sebagian tunai dan sisanya kasbon |
| KS-4 | Hitung kembalian | Kembalian tampil saat uang diterima diisi |
| KS-5 | Transaksi tidak ganda | Menekan Simpan dua kali tetap menghasilkan satu transaksi |
| KS-6 | Pembatalan | Transaksi asli tetap tersimpan. Stok, kas, dan kasbon dikembalikan |

### Kasbon pelanggan

| Kode | Kebutuhan | Dinyatakan selesai jika |
| --- | --- | --- |
| KB-1 | Data pelanggan dan batas kasbon | Kasir memberi peringatan saat batas terlampaui. Hanya pemilik yang bisa mengizinkan |
| KB-2 | Cicilan | Pembayaran sebagian mengurangi utang tertua lebih dulu |
| KB-3 | Daftar penagihan | Terurut dari utang paling lama, lengkap dengan umur utang |

### Belanja ke supplier

| Kode | Kebutuhan | Dinyatakan selesai jika |
| --- | --- | --- |
| BL-1 | Catat barang masuk | Jumlah dihitung ulang saat barang datang, bukan disalin dari nota |
| BL-2 | Bayar tunai atau tempo | Utang ke supplier dan tanggal jatuh temponya tampil di beranda |
| BL-3 | Saran belanja | Daftar barang di bawah stok minimum, dikelompokkan per supplier |
| BL-4 | Harga modal berubah | Pemilik diberi tahu jika margin turun di bawah batas yang ditentukan |

### Barang ecer, token listrik, dan gas

| Kode | Kebutuhan | Dinyatakan selesai jika |
| --- | --- | --- |
| BK-1 | Jual ecer | 1 karung 50 kg tercatat 50.000 gram. Pembeli bisa menyebut berat atau nominal rupiah |
| BK-2 | Susut timbangan | Tiap barang ecer punya batas susut. Selisih di dalam batas otomatis beralasan “susut”, tetap menunggu persetujuan pemilik |
| BK-3 | Jual token listrik | Nominal, nomor meter, dan harga jual tercatat. Saldo agen berkurang sebesar harga dari agen |
| BK-4 | Cocokkan saldo agen | Saldo di tiap aplikasi agen dibandingkan dengan catatan setiap tutup kas |
| BK-5 | Gas tukar tabung | Tabung isi berkurang 1 dan tabung kosong dengan ukuran yang sama bertambah 1 dalam satu transaksi. Stok 3 kg dan 12 kg terpisah |
| BK-6 | Gas dijual bersama tabung | Tabung isi berkurang 1, tabung kosong tetap, dan harga tabung ikut ditagih |
| BK-7 | Isi ulang gas ke agen | Tabung kosong berkurang dan tabung isi bertambah dengan jumlah yang sama |

### Kas dan laporan

| Kode | Kebutuhan | Dinyatakan selesai jika |
| --- | --- | --- |
| LP-1 | Buka dan tutup kas | Uang fisik dan total QRIS dibandingkan dengan catatan, dan selisihnya tersimpan |
| LP-2 | Catat pengeluaran | Listrik, plastik, dan uang yang diambil pemilik tercatat terpisah |
| LP-3 | Laporan laba harian dan bulanan | Penjualan dikurangi modal, pengeluaran, dan nilai stok hilang |
| LP-4 | Laporan selisih stok | Terlihat per barang, alasan, penjaga, dan nilai rupiah |
| LP-5 | Barang terlaris dan tidak laku | Bisa disaring per periode. Tidak laku berarti tanpa penjualan 30 hari |

## Aturan bisnis

- **Satuan terkecil.** Stok selalu disimpan dalam pcs, gram, ml, atau rupiah untuk saldo agen. Menjual 1 dus isi 40 mengurangi 40 pcs.
- **Harga modal rata-rata.** Dihitung ulang setiap barang masuk. Contoh: sisa 10 pcs seharga Rp2.500 ditambah 20 pcs seharga Rp2.800 menjadi rata-rata Rp2.700.
- **Harga saat transaksi dikunci.** Harga jual dan modal disalin ke rincian penjualan, jadi laporan lama tidak berubah saat harga naik.
- **Stok minus boleh, tetapi ditandai.** Penjualan tetap jalan karena barangnya memang ada di tangan pembeli. Barang itu langsung masuk daftar hitung stok berikutnya.
- **Hitungan disimpan per barang.** Selisih dibandingkan dengan stok sistem pada detik hitungan disimpan, supaya penjualan sesudahnya tidak mengacaukan hasil.
- **Tidak ada penghapusan.** Transaksi yang salah dibatalkan dengan catatan pembalik. Barang yang tidak dijual lagi dinonaktifkan.
- **Kasbon diakui sebagai penjualan pada hari barang dibawa.** Cicilannya menambah kas, bukan laba.
- **Uang yang diambil pemilik mengurangi kas, bukan laba.**
- **Saldo token dihitung seperti stok.** Satuannya rupiah, satu catatan saldo untuk tiap aplikasi agen. Isi saldo dicatat sebagai belanja, jadi baru menjadi biaya saat token terjual.
- **Tabung isi dan tabung kosong adalah dua barang berpasangan.** Modal tukar tabung hanya harga isi ulang. Harga tabungnya dihitung terpisah.
- **Tabung gas tidak dipinjamkan.** Pelanggan menukar tabung kosong berukuran sama atau membeli tabungnya. Kasir tidak menyediakan pilihan lain.

Saat penjaga mencatat barang masuk, stok langsung bertambah dengan harga modal terakhir. Belanja itu berstatus “menunggu harga” sampai pemilik mengisi harga dari nota, lalu modal rata-rata dihitung ulang.

## Struktur data

Satu file Google Sheets berisi 17 sheet. Hanya Apps Script yang menulis ke sheet transaksi. Sheet itu dikunci agar tidak terubah tanpa sengaja.

| Sheet | Kolom utama |
| --- | --- |
| Barang | id_barang, nama, jenis (biasa, ecer, token, gas), kategori, id_pasangan, batas_susut, satuan_dasar, stok, stok_minimum, modal_rata2, id_supplier, aktif |
| Satuan_Jual | id_satuan, id_barang, nama_satuan, isi, harga_jual, barcode |
| Mutasi_Stok | id_mutasi, waktu, id_barang, jenis, jumlah (+/−), saldo, modal, id_sumber, alasan, id_pengguna |
| Hitung_Stok | id_hitung, waktu, id_barang, stok_sistem, stok_fisik, selisih, alasan, status, dihitung_oleh, disetujui_oleh |
| Barang_Keluar | id_keluar, waktu, id_barang, jumlah, alasan, status, dicatat_oleh, disetujui_oleh |
| Penjualan | id_jual, waktu, id_pengguna, id_pelanggan, total, tunai, nontunai, kasbon, status |
| Rincian_Jual | id_jual, id_barang, id_satuan, jumlah, isi, harga_jual, modal, subtotal, nomor_tujuan |
| Pelanggan | id_pelanggan, nama, no_hp, batas_kasbon, sisa_kasbon, aktif |
| Mutasi_Kasbon | id_mutasi, waktu, id_pelanggan, jenis, jumlah, id_sumber, id_pengguna |
| Supplier | id_supplier, nama, no_hp, sisa_utang, aktif |
| Belanja | id_belanja, waktu, id_supplier, no_nota, total, dibayar, jatuh_tempo, status |
| Rincian_Belanja | id_belanja, id_barang, jumlah_nota, jumlah_diterima, isi, harga_beli, subtotal |
| Kas | id_kas, waktu, jenis, kategori, masuk, keluar, id_sumber, id_pengguna |
| Tutup_Kas | tanggal, id_pengguna, kas_awal, kas_sistem, kas_fisik, selisih, qris_sistem, qris_diterima, catatan |
| Pengguna | id_pengguna, nama, peran, pin_hash, salt, aktif |
| Pengaturan | kunci, nilai |

Sheet ke-17, Ringkasan_Harian, diisi otomatis setiap malam: tanggal, penjualan, modal, pengeluaran, stok_hilang, laba, kasbon_baru, kasbon_dibayar.

Kolom stok, sisa_kasbon, dan sisa_utang hanya ringkasan supaya layar cepat terbuka. Sumber kebenarannya tetap catatan mutasi, belanja, dan kas.

## Kebutuhan teknis

Aplikasi berupa web app Apps Script (HtmlService) yang berjalan atas nama akun Google khusus warung. Volume 50–200 transaksi per hari masih masuk dalam batas akun Gmail biasa.

### Masuk dan keamanan

- Pengguna masuk dengan nama dan PIN 6 angka. Login Google tidak dipakai untuk mengenali penjaga, karena [email pengguna kosong](https://developers.google.com/apps-script/reference/base/session) saat web app berjalan atas nama akun warung.
- PIN disimpan dalam bentuk hash dengan salt. Akun terkunci 15 menit setelah 5 kali salah.
- Hak akses diperiksa di server pada setiap permintaan. Harga modal dan laba tidak pernah dikirim ke perangkat penjaga.
- Alamat web app bisa dibuka siapa pun yang memilikinya, jadi tidak ada data yang tampil sebelum PIN benar.

### Kecepatan dan ketepatan

- Daftar barang dimuat sekali saat kasir dibuka. Pencarian dan keranjang berjalan di browser.
- Setiap penjualan disimpan dengan satu panggilan ke server. Targetnya paling lama 3 detik untuk 95% transaksi.
- Penulisan memakai LockService, supaya dua kasir tidak mengubah stok yang sama secara bersamaan.
- ID transaksi dibuat di browser. Permintaan dengan ID yang sama tidak diproses dua kali.
- Jika penyimpanan gagal, keranjang tetap ada di layar dan bisa dikirim ulang.

### Akun Google dan serah terima

Pengembang membuat satu akun Gmail khusus warung, terpisah dari akun pribadinya. File Sheets, Apps Script, dan cadangan dibuat di akun itu, lalu seluruh akun diserahkan ke klien. Dengan begitu alamat aplikasi dan tugas otomatis tidak perlu dibuat ulang.

Saat serah terima:

1. Klien mengganti kata sandi akun.
2. Nomor HP dan email pemulihan diganti ke milik klien, lalu verifikasi 2 langkah diaktifkan di HP klien.
3. Pengembang keluar dari semua perangkat, dan PIN pemilik diganti.
4. Penjualan, tugas malam, dan cadangan diuji sekali lagi dari akun klien.

Setelah itu, akses pengembang untuk perawatan hanya diberikan atas izin klien.

### Batas Google dan dampaknya

| Batas akun Gmail | Nilai | Dampak pada rancangan |
| --- | --- | --- |
| [Lama satu proses](https://developers.google.com/apps-script/guides/services/quotas) | 6 menit | Laporan bulanan dibaca dari ringkasan harian |
| [Total waktu trigger](https://developers.google.com/apps-script/guides/services/quotas) | 90 menit per hari | Cukup untuk pemeriksaan stok dan cadangan malam |
| [Penerima email](https://developers.google.com/apps-script/guides/services/quotas) | 100 per hari | Cukup untuk ringkasan harian ke pemilik |
| [Isi satu file Sheets](https://support.google.com/drive/answer/37603) | 20 juta sel atau 100 MB | Transaksi lama dipindah ke file arsip setiap tahun |

Pada 200 transaksi per hari dan perkiraan 5 barang per transaksi, data bertambah sekitar 8 juta sel per tahun. Batas dicek pada 22 Desember 2026.

### Perangkat dan cadangan

- Tampilan dirancang untuk layar HP lebih dulu, lalu menyesuaikan ke laptop.
- Scanner barcode USB atau Bluetooth harus mendukung mode keyboard dan mengirim Enter setelah scan.
- Scan dengan kamera HP memakai foto: penjaga memotret barcode, lalu browser membaca kodenya. Kamera langsung tidak dipakai karena [diblokir oleh Apps Script](https://developers.google.com/apps-script/guides/support/troubleshooting#permissions_policy_violation).
- Jika foto terlalu lambat atau sulit terbaca, scanner Bluetooth dipasangkan ke HP. Cara lain adalah halaman scan terpisah di luar Apps Script.
- File Sheets disalin otomatis setiap malam ke folder cadangan. Salinan 30 hari terakhir disimpan.
- Zona waktu Asia/Jakarta dan format Rupiah tanpa desimal.

## Tahapan pengerjaan

Kontrol stok dikerjakan bersama kasir, karena stok hanya akurat jika penjualan ikut tercatat.

1. **Fondasi.** Struktur Sheets, login PIN, hak akses, data barang, dan uji foto barcode di HP klien. Lanjut jika penjaga terbukti tidak bisa melihat harga modal dan barcode terbaca.
2. **Kasir dan kontrol stok.** KS-1 sampai KS-6 dan ST-1 sampai ST-9. Lanjut jika dua perangkat bisa berjualan bersamaan tanpa selisih.
3. **Belanja, kasbon, dan barang khusus.** BL-1 sampai BL-4, KB-1 sampai KB-3, dan BK-1 sampai BK-7. Lanjut jika sisa kasbon dan utang supplier cocok dengan buku warung.
4. **Kas dan laporan.** LP-1 sampai LP-5. Lanjut jika laba satu hari sama dengan hitungan manual.
5. **Hitung stok awal dan uji coba.** Semua barang dihitung saat warung tutup, lalu aplikasi dipakai berdampingan dengan buku selama 2 minggu. Buku berhenti dipakai jika hasil keduanya cocok.
6. **Serah terima akun.** Empat langkah di bagian Akun Google dan serah terima. Selesai jika klien bisa masuk dan pengembang tidak lagi punya akses.

## Pertanyaan untuk klien

- [ ] Selama ini stok dicatat di mana, dan kapan terakhir dihitung semua?
- [x] Apakah warung menjual barang timbangan atau eceran, seperti beras, gula, dan telur?

  Jawaban: ya, ada barang ecer.
- [x] Apakah warung menjual pulsa, token listrik, atau gas dengan tukar tabung? Ketiganya butuh cara catat stok yang berbeda.

  Jawaban: ya, ketiganya. Gas dijual dalam ukuran 3 kg dan 12 kg. Pulsa dikerjakan di versi 2.
- [ ] Berapa penjaga yang bertugas, dan apakah ada pergantian shift?
- [ ] Apakah kasbon perlu dibatasi, dan berapa batas umumnya?
- [x] Akun Google siapa yang akan menjadi pemilik file dan aplikasi?

  Jawaban: akun dibuat pengembang, lalu diserahkan ke klien.
- [ ] Apakah scanner barcode sudah ada, dan apa mereknya?
- [ ] Apakah usulan target akurasi stok 95% dalam 3 bulan disetujui?
- [x] Apakah pelanggan boleh meminjam tabung gas?

  Jawaban: tidak boleh.
- [ ] Aplikasi agen apa yang dipakai untuk token listrik, dan apakah saldonya juga dipakai untuk pulsa?
