// Masuk dengan nama dan PIN, sesi, dan pengelolaan pengguna.

const SESI_DETIK_ = 21600; // batas terlama CacheService (6 jam); diperpanjang di setiap permintaan
const MAKS_SALAH_ = 5;
const KUNCI_MENIT_ = 15;
const SESI_HABIS_ = 'SESI_HABIS';

function hashPin_(salt, pin) {
  const d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pin, Utilities.Charset.UTF_8);
  return d.map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}

// Daftar nama untuk layar masuk. Tidak ada data lain sebelum PIN benar.
function daftarMasuk_() {
  return {
    warung: namaWarung_(),
    pengguna: baca_('Pengguna')
      .filter(u => u.aktif === true)
      .map(u => ({ id: u.id_pengguna, nama: String(u.nama) })),
  };
}

function masuk_(d) {
  const pin = String(d.pin || '');
  if (!/^\d{6}$/.test(pin)) throw new Error('PIN harus 6 angka.');
  return denganKunci_(() => {
    const u = baca_('Pengguna').find(x => x.id_pengguna === d.id && x.aktif === true);
    if (!u) throw new Error('Nama tidak ditemukan. Pilih nama dari daftar.');

    const props = PropertiesService.getScriptProperties();
    const kunci = 'gagal_' + u.id_pengguna;
    const sekarang = Date.now();
    let g = JSON.parse(props.getProperty(kunci) || '{"n":0,"sampai":0}');
    if (g.sampai > sekarang) {
      throw new Error('Terlalu banyak percobaan. Coba lagi dalam ' + Math.ceil((g.sampai - sekarang) / 60000) + ' menit.');
    }
    if (g.sampai) g = { n: 0, sampai: 0 }; // masa kunci sudah lewat

    if (hashPin_(u.salt, pin) !== u.pin_hash) {
      g.n++;
      if (g.n >= MAKS_SALAH_) g = { n: 0, sampai: sekarang + KUNCI_MENIT_ * 60000 };
      props.setProperty(kunci, JSON.stringify(g));
      throw new Error(g.sampai
        ? 'Terlalu banyak percobaan. Coba lagi dalam ' + KUNCI_MENIT_ + ' menit.'
        : 'PIN salah. Sisa ' + (MAKS_SALAH_ - g.n) + ' percobaan.');
    }

    props.deleteProperty(kunci);
    const token = Utilities.getUuid();
    const pengguna = { id: u.id_pengguna, nama: String(u.nama), peran: u.peran };
    // Waktu masuk selalu sesudah pencabutan terakhir, walaupun terjadi di milidetik yang sama.
    const masuk = Math.max(sekarang, Number(props.getProperty('cabut_' + u.id_pengguna) || 0) + 1);
    CacheService.getScriptCache().put('sesi_' + token, JSON.stringify(Object.assign({ masuk }, pengguna)), SESI_DETIK_);
    return { token, pengguna, warung: namaWarung_() };
  });
}

// Sesi berakhir jika kedaluwarsa, atau jika PIN, peran, atau status pengguna diubah sesudah ia masuk.
function sesi_(token) {
  const cache = CacheService.getScriptCache();
  const isi = token ? cache.get('sesi_' + token) : null;
  const s = isi ? JSON.parse(isi) : null;
  const dicabut = s ? Number(PropertiesService.getScriptProperties().getProperty('cabut_' + s.id) || 0) : 0;
  if (!s || dicabut >= s.masuk) throw new Error(SESI_HABIS_);
  cache.put('sesi_' + token, isi, SESI_DETIK_);
  return s;
}

function keluar_(d, pengguna, token) {
  CacheService.getScriptCache().remove('sesi_' + token);
  return true;
}

function penggunaList_() {
  const props = PropertiesService.getScriptProperties();
  const sekarang = Date.now();
  // Hash dan salt PIN tidak pernah dikirim ke browser.
  return baca_('Pengguna').map(u => ({
    id: u.id_pengguna,
    nama: String(u.nama),
    peran: u.peran,
    aktif: u.aktif === true,
    terkunci: JSON.parse(props.getProperty('gagal_' + u.id_pengguna) || '{"sampai":0}').sampai > sekarang,
  }));
}

function penggunaSimpan_(d) {
  const nama = teks_(d.nama);
  if (!nama) throw new Error('Nama wajib diisi.');
  if (['pemilik', 'penjaga'].indexOf(d.peran) < 0) throw new Error('Pilih peran: pemilik atau penjaga.');
  const pin = d.pin ? String(d.pin) : '';
  if (pin && !/^\d{6}$/.test(pin)) throw new Error('PIN harus 6 angka.');
  const aktif = d.aktif !== false;

  return denganKunci_(() => {
    const semua = baca_('Pengguna');
    const lama = d.id ? semua.find(u => u.id_pengguna === d.id) : null;
    if (d.id && !lama) throw new Error('Pengguna tidak ditemukan. Muat ulang halaman.');
    if (!lama && !pin) throw new Error('Isi PIN 6 angka untuk pengguna baru.');
    if (semua.some(u => u !== lama && String(u.nama).trim().toLowerCase() === nama.toLowerCase())) {
      throw new Error('Nama ' + nama + ' sudah dipakai. Pakai nama lain supaya tidak tertukar saat masuk.');
    }
    const pemilikLain = semua.some(u => u !== lama && u.peran === 'pemilik' && u.aktif === true);
    if (lama && lama.peran === 'pemilik' && lama.aktif === true && (d.peran !== 'pemilik' || !aktif) && !pemilikLain) {
      throw new Error('Harus ada satu pemilik aktif. Tambah pemilik lain dulu.');
    }

    const cabut = lama && (lama.peran !== d.peran || lama.aktif !== aktif || !!pin);
    const u = Object.assign(lama || { id_pengguna: idBerikut_(semua, 'id_pengguna', 'U') }, { nama, peran: d.peran, aktif });
    if (pin) {
      u.salt = Utilities.getUuid();
      u.pin_hash = hashPin_(u.salt, pin);
    }
    if (lama) ubah_('Pengguna', u);
    else tambah_('Pengguna', u);

    const props = PropertiesService.getScriptProperties();
    if (cabut) props.setProperty('cabut_' + u.id_pengguna, String(Date.now()));
    if (pin) props.deleteProperty('gagal_' + u.id_pengguna);
    return penggunaList_();
  });
}
