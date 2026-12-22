// Akses ke Google Sheets. Hanya file ini yang membaca dan menulis sheet secara langsung.

// 17 sheet sesuai PRD. Urutan kolom di sini harus sama dengan baris judul di setiap sheet.
const KOLOM_ = {
  Barang: ['id_barang', 'nama', 'jenis', 'kategori', 'id_pasangan', 'batas_susut', 'satuan_dasar', 'stok', 'stok_minimum', 'modal_rata2', 'id_supplier', 'aktif'],
  Satuan_Jual: ['id_satuan', 'id_barang', 'nama_satuan', 'isi', 'harga_jual', 'barcode'],
  Mutasi_Stok: ['id_mutasi', 'waktu', 'id_barang', 'jenis', 'jumlah', 'saldo', 'modal', 'id_sumber', 'alasan', 'id_pengguna'],
  Hitung_Stok: ['id_hitung', 'waktu', 'id_barang', 'stok_sistem', 'stok_fisik', 'selisih', 'alasan', 'status', 'dihitung_oleh', 'disetujui_oleh'],
  Barang_Keluar: ['id_keluar', 'waktu', 'id_barang', 'jumlah', 'alasan', 'status', 'dicatat_oleh', 'disetujui_oleh'],
  Penjualan: ['id_jual', 'waktu', 'id_pengguna', 'id_pelanggan', 'total', 'tunai', 'nontunai', 'kasbon', 'status'],
  Rincian_Jual: ['id_jual', 'id_barang', 'id_satuan', 'jumlah', 'isi', 'harga_jual', 'modal', 'subtotal', 'nomor_tujuan'],
  Pelanggan: ['id_pelanggan', 'nama', 'no_hp', 'batas_kasbon', 'sisa_kasbon', 'aktif'],
  Mutasi_Kasbon: ['id_mutasi', 'waktu', 'id_pelanggan', 'jenis', 'jumlah', 'id_sumber', 'id_pengguna'],
  Supplier: ['id_supplier', 'nama', 'no_hp', 'sisa_utang', 'aktif'],
  Belanja: ['id_belanja', 'waktu', 'id_supplier', 'no_nota', 'total', 'dibayar', 'jatuh_tempo', 'status'],
  Rincian_Belanja: ['id_belanja', 'id_barang', 'jumlah_nota', 'jumlah_diterima', 'isi', 'harga_beli', 'subtotal'],
  Kas: ['id_kas', 'waktu', 'jenis', 'kategori', 'masuk', 'keluar', 'id_sumber', 'id_pengguna'],
  Tutup_Kas: ['tanggal', 'id_pengguna', 'kas_awal', 'kas_sistem', 'kas_fisik', 'selisih', 'qris_sistem', 'qris_diterima', 'catatan'],
  Pengguna: ['id_pengguna', 'nama', 'peran', 'pin_hash', 'salt', 'aktif'],
  Pengaturan: ['kunci', 'nilai'],
  Ringkasan_Harian: ['tanggal', 'penjualan', 'modal', 'pengeluaran', 'stok_hilang', 'laba', 'kasbon_baru', 'kasbon_dibayar'],
};

let ss__ = null;
function ss_() {
  if (!ss__) {
    const id = PropertiesService.getScriptProperties().getProperty('SS_ID');
    if (!id) throw new Error('Aplikasi belum disiapkan. Jalankan fungsi setup di editor Apps Script.');
    ss__ = SpreadsheetApp.openById(id);
  }
  return ss__;
}

function sheet_(nama) {
  return ss_().getSheetByName(nama);
}

// Setiap baris menjadi objek berkunci nama kolom, ditambah _baris (nomor baris di sheet).
function baca_(nama) {
  const v = sheet_(nama).getDataRange().getValues();
  const judul = v[0];
  return v.slice(1).map((r, i) => {
    const o = { _baris: i + 2 };
    judul.forEach((k, j) => { o[k] = r[j]; });
    return o;
  });
}

// Urutan kolom diambil dari baris judul di sheet, bukan dari nomor urut di kode.
const judul__ = {};
function judul_(nama) {
  if (!judul__[nama]) {
    const sh = sheet_(nama);
    judul__[nama] = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  }
  return judul__[nama];
}

// Teks diberi awalan ' supaya Sheets menyimpannya apa adanya: barcode 0896… tetap berawalan nol,
// "1/2" tidak jadi tanggal, dan teks berawalan = + - @ tidak menjadi rumus.
function keBaris_(nama, o) {
  return judul_(nama).map(k => {
    const x = o[k] === undefined || o[k] === null ? '' : o[k];
    return typeof x === 'string' && x !== '' ? "'" + x : x;
  });
}

function tambah_(nama, o) {
  sheet_(nama).appendRow(keBaris_(nama, o));
}

function ubah_(nama, o) {
  sheet_(nama).getRange(o._baris, 1, 1, judul_(nama).length).setValues([keBaris_(nama, o)]);
}

// Mengganti semua baris data sebuah sheet dengan satu setValues. Baris sisa di bawahnya dikosongkan.
function tulisUlang_(nama, daftar) {
  const sh = sheet_(nama);
  const lebar = judul_(nama).length;
  const lama = sh.getLastRow() - 1;
  if (daftar.length) sh.getRange(2, 1, daftar.length, lebar).setValues(daftar.map(o => keBaris_(nama, o)));
  if (lama > daftar.length) sh.getRange(daftar.length + 2, 1, lama - daftar.length, lebar).clearContent();
}

// ID berikutnya dari angka terbesar yang sudah ada, misalnya B0012 -> B0013.
function idBerikut_(baris, kolom, awalan) {
  const maks = baris.reduce((m, r) => Math.max(m, parseInt(String(r[kolom]).slice(awalan.length), 10) || 0), 0);
  return awalan + String(maks + 1).padStart(4, '0');
}

// Semua penulisan lewat sini, supaya dua perangkat tidak mengubah data yang sama bersamaan.
// Data dibaca ulang di dalam fn, lalu flush memastikan tulisan sampai sebelum kunci dilepas.
function denganKunci_(fn) {
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(10000)) throw new Error('Aplikasi sedang sibuk. Coba lagi sebentar.');
  try {
    const hasil = fn();
    SpreadsheetApp.flush();
    return hasil;
  } finally {
    kunci.releaseLock();
  }
}

function pengaturan_(kunci) {
  const r = baca_('Pengaturan').find(x => x.kunci === kunci);
  return r ? r.nilai : '';
}

function namaWarung_() {
  return String(pengaturan_('nama_warung') || 'Warung Kelontong');
}

function teks_(x) {
  return String(x === undefined || x === null ? '' : x).trim();
}
