// Dijalankan pengembang atau pemilik dari editor Apps Script, tidak pernah dari web app.

// Di web app yang bisa dibuka siapa saja, email pemakai kosong. Di editor, email pemilik skrip terisi.
function editorSaja_() {
  if (!Session.getActiveUser().getEmail()) throw new Error('Jalankan fungsi ini dari editor Apps Script.');
}

// PIN tidak pernah ditulis di kode atau log: diisi sendiri di Setelan proyek > Properti skrip,
// lalu langsung dihapus setelah dibaca.
function ambilPinAwal_() {
  const props = PropertiesService.getScriptProperties();
  const pin = String(props.getProperty('PIN_AWAL') || '').trim();
  props.deleteProperty('PIN_AWAL');
  if (!/^\d{6}$/.test(pin)) {
    throw new Error('Isi properti skrip PIN_AWAL dengan 6 angka di Setelan proyek, lalu jalankan setup lagi.');
  }
  return pin;
}

// Jalankan pertama kali untuk membuat file "Data Warung" berisi 17 sheet dan akun Pemilik dengan PIN_AWAL.
// Jika sudah disiapkan, menjalankannya lagi dengan PIN_AWAL baru mengganti PIN pemilik aktif pertama (saat PIN lupa).
function setup() {
  editorSaja_();
  const props = PropertiesService.getScriptProperties();
  const pin = ambilPinAwal_();
  const salt = Utilities.getUuid();

  if (props.getProperty('SS_ID')) {
    denganKunci_(() => {
      const u = baca_('Pengguna').find(x => x.peran === 'pemilik' && x.aktif === true);
      if (!u) throw new Error('Tidak ada pemilik aktif di sheet Pengguna.');
      Object.assign(u, { salt, pin_hash: hashPin_(salt, pin) });
      ubah_('Pengguna', u);
      props.setProperty('cabut_' + u.id_pengguna, String(Date.now()));
      props.deleteProperty('gagal_' + u.id_pengguna);
      Logger.log('PIN ' + u.nama + ' sudah diganti dengan PIN_AWAL.');
    });
    return;
  }

  const ss = SpreadsheetApp.create('Data Warung');
  const awal = ss.getSheets()[0];
  Object.keys(KOLOM_).forEach(nama => {
    const sh = ss.insertSheet(nama);
    sh.appendRow(KOLOM_[nama]);
    sh.setFrozenRows(1);
    // Hanya peringatan: aplikasi berjalan atas nama akun pemilik, jadi kunci penuh juga akan mengunci aplikasi.
    if (nama !== 'Pengaturan') sh.protect().setDescription('Diisi oleh aplikasi warung').setWarningOnly(true);
  });
  ss.deleteSheet(awal);
  props.setProperty('SS_ID', ss.getId());

  tambah_('Pengaturan', { kunci: 'nama_warung', nilai: 'Warung Kelontong' });
  tambah_('Pengguna', { id_pengguna: 'U0001', nama: 'Pemilik', peran: 'pemilik', pin_hash: hashPin_(salt, pin), salt, aktif: true });
  SpreadsheetApp.flush();
  Logger.log('File data dibuat: ' + ss.getUrl());
  Logger.log('Masuk sebagai "Pemilik" dengan PIN_AWAL, lalu ganti nama dan PIN di menu Pengguna.');
}
