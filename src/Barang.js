// Data barang dan satuan jual.
// Angka stok tidak pernah diterima dari browser: stok hanya berubah lewat mutasi (tahap 2 dan 3).

const JENIS_ = ['biasa', 'ecer', 'token', 'gas'];
const SATUAN_DASAR_ = ['pcs', 'gram', 'ml', 'rupiah'];

function statusStok_(b) {
  const stok = Number(b.stok) || 0;
  if (stok <= 0) return 'habis';
  return stok < (Number(b.stok_minimum) || 0) ? 'menipis' : 'tersedia';
}

function barangList_(d, pengguna) {
  const pemilik = pengguna.peran === 'pemilik';
  const satuan = {};
  baca_('Satuan_Jual').forEach(s => {
    (satuan[s.id_barang] = satuan[s.id_barang] || []).push({
      id: s.id_satuan,
      nama: String(s.nama_satuan),
      isi: Number(s.isi),
      harga: Number(s.harga_jual),
      barcode: String(s.barcode),
    });
  });
  return baca_('Barang')
    .filter(b => pemilik || b.aktif === true)
    .map(b => {
      // Penjaga hanya menerima kolom di bawah ini: tanpa stok, modal, dan susut (PRD ST-2).
      const o = {
        id: b.id_barang,
        nama: String(b.nama),
        jenis: b.jenis,
        kategori: String(b.kategori),
        satuan_dasar: b.satuan_dasar,
        id_pasangan: String(b.id_pasangan),
        satuan: satuan[b.id_barang] || [],
        status: statusStok_(b),
      };
      if (pemilik) {
        Object.assign(o, {
          stok: Number(b.stok) || 0,
          stok_minimum: Number(b.stok_minimum) || 0,
          modal: Number(b.modal_rata2) || 0,
          batas_susut: Number(b.batas_susut) || 0,
          aktif: b.aktif === true,
        });
      }
      return o;
    });
}

function angkaSah_(x, label, bulat) {
  const n = Number(x === '' || x === undefined || x === null ? 0 : x);
  if (!isFinite(n) || n < 0 || (bulat && n % 1)) {
    throw new Error(label + ' harus angka 0 atau lebih' + (bulat ? ', tanpa koma' : '') + '.');
  }
  return n;
}

function barangSimpan_(d) {
  const nama = teks_(d.nama);
  if (!nama) throw new Error('Nama barang wajib diisi.');
  if (JENIS_.indexOf(d.jenis) < 0) throw new Error('Pilih jenis barang.');
  if (SATUAN_DASAR_.indexOf(d.satuan_dasar) < 0) throw new Error('Pilih satuan dasar.');
  const stokMin = angkaSah_(d.stok_minimum, 'Stok minimum', true);
  const modal = angkaSah_(d.modal, 'Harga modal', true); // CLAUDE.md: uang disimpan sebagai rupiah bulat
  const susut = d.jenis === 'ecer' ? angkaSah_(d.batas_susut, 'Batas susut', true) : '';

  const satuan = (Array.isArray(d.satuan) ? d.satuan : []).map(s => ({
    id: teks_(s.id),
    nama: teks_(s.nama),
    isi: Number(s.isi),
    harga: Number(s.harga),
    barcode: teks_(s.barcode),
  }));
  if (!satuan.length) throw new Error('Tambahkan minimal satu satuan jual.');
  satuan.forEach(s => {
    if (!s.nama) throw new Error('Nama satuan jual wajib diisi, misalnya pcs atau dus.');
    if (!(s.isi > 0) || s.isi % 1) throw new Error('Isi satuan ' + s.nama + ' harus angka bulat lebih dari 0.');
    if (!(s.harga > 0) || s.harga % 1) throw new Error('Isi harga jual ' + s.nama + ' dalam rupiah, tanpa koma.');
  });

  return denganKunci_(() => {
    const semua = baca_('Barang');
    const lama = d.id ? semua.find(b => b.id_barang === d.id) : null;
    if (d.id && !lama) throw new Error('Barang tidak ditemukan. Muat ulang halaman.');
    if (lama && lama.satuan_dasar !== d.satuan_dasar && Number(lama.stok) !== 0) {
      throw new Error('Satuan dasar tidak bisa diubah karena barang sudah punya stok.');
    }
    const id = lama ? lama.id_barang : idBerikut_(semua, 'id_barang', 'B');

    let pasangan = '';
    if (d.jenis === 'gas' && d.id_pasangan) {
      const p = semua.find(b => b.id_barang === d.id_pasangan && b.jenis === 'gas' && b.id_barang !== id);
      if (!p) throw new Error('Pasangan tabung harus barang gas yang lain.');
      pasangan = p.id_barang;
    }

    const sj = baca_('Satuan_Jual');
    const pemilikKode = {};
    sj.filter(s => s.id_barang !== id && String(s.barcode)).forEach(s => { pemilikKode[String(s.barcode)] = s.id_barang; });
    satuan.forEach(s => {
      if (!s.barcode) return;
      if (pemilikKode[s.barcode]) {
        throw new Error(pemilikKode[s.barcode] === id
          ? 'Barcode ' + s.barcode + ' dipakai dua kali.'
          : 'Barcode ' + s.barcode + ' sudah dipakai barang lain.');
      }
      pemilikKode[s.barcode] = id;
    });

    const b = Object.assign(lama || { id_barang: id, stok: 0, id_supplier: '' }, {
      nama,
      jenis: d.jenis,
      kategori: teks_(d.kategori),
      id_pasangan: pasangan,
      batas_susut: susut,
      satuan_dasar: d.satuan_dasar,
      stok_minimum: stokMin,
      modal_rata2: modal,
      aktif: lama ? d.aktif !== false : true,
    });
    if (lama) ubah_('Barang', b);
    else tambah_('Barang', b);

    // Satuan barang ini diganti seluruhnya dalam satu tulisan: yang ada tetap memakai ID-nya,
    // yang baru mendapat ID baru, yang dihapus di layar tidak ikut ditulis.
    // Penjualan lama tidak terganggu karena isi dan harga sudah disalin ke Rincian_Jual.
    const milik = {};
    sj.filter(s => s.id_barang === id).forEach(s => { milik[s.id_satuan] = true; });
    let nomor = parseInt(idBerikut_(sj, 'id_satuan', 'S').slice(1), 10);
    const baru = satuan.map(s => ({
      id_satuan: milik[s.id] && delete milik[s.id] ? s.id : 'S' + String(nomor++).padStart(4, '0'), // ID ganda dari layar dipakai sekali saja
      id_barang: id,
      nama_satuan: s.nama,
      isi: s.isi,
      harga_jual: s.harga,
      barcode: s.barcode,
    }));
    tulisUlang_('Satuan_Jual', sj.filter(s => s.id_barang !== id).concat(baru));

    return barangList_({}, { peran: 'pemilik' });
  });
}
