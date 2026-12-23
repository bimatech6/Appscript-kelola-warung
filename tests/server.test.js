// Uji kode server tahap 1 di atas tiruan layanan Google. Jalankan: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const { siapkan, pinAcak } = require('../dev/gas');

const { ctx, pin } = siapkan();
// Lewat JSON, seperti jawaban yang sampai ke browser.
const panggil = (token, action, data) => JSON.parse(JSON.stringify(ctx.api({ token, action, data })));
const api = (token, action, data) => {
  const r = panggil(token, action, data);
  assert.ok(r.ok, action + ' gagal: ' + r.pesan);
  return r.data;
};
const gagal = (token, action, data, pola) => {
  const r = panggil(token, action, data);
  assert.equal(r.ok, false, action + ' seharusnya gagal');
  assert.match(r.pesan, pola);
  return r;
};

const daftar = api(null, 'daftarMasuk');
const id = nama => daftar.pengguna.find(u => u.nama === nama).id;
const masuk = (nama, p = pin[nama]) => api(null, 'masuk', { id: id(nama), pin: p }).token;
const pemilik = masuk('Bu Rina');
const penjaga = masuk('Sari');

test('layar masuk hanya menerima id dan nama', () => {
  assert.deepEqual(daftar.pengguna.map(u => u.nama), ['Bu Rina', 'Sari', 'Dodi']);
  daftar.pengguna.forEach(u => assert.deepEqual(Object.keys(u), ['id', 'nama']));
});

test('penjaga tidak menerima stok, modal, atau susut (ST-2)', () => {
  const lihat = api(penjaga, 'barangList');
  ['stok', 'stok_minimum', 'modal', 'modal_rata2', 'batas_susut', 'aktif'].forEach(k =>
    lihat.forEach(b => assert.ok(!(k in b), 'penjaga menerima ' + k)));
  assert.ok(!lihat.some(b => b.nama.startsWith('Sabun')), 'barang nonaktif tampil ke penjaga');
  assert.ok(api(pemilik, 'barangList').some(b => b.nama.startsWith('Sabun')));
  assert.equal(lihat.find(b => b.nama === 'Aqua 600 ml').status, 'menipis');
});

test('menu pemilik ditolak di server untuk penjaga', () => {
  ['beranda', 'barangSimpan', 'penggunaList', 'penggunaSimpan', 'alamatAplikasi'].forEach(a => gagal(penjaga, a, {}, /hanya untuk pemilik/));
  assert.equal(api(pemilik, 'alamatAplikasi'), 'http://localhost:5173/');
  assert.equal(gagal('token-palsu', 'barangList', {}, /Sesi berakhir/).sesiHabis, true);
  gagal(null, 'constructor', {}, /tidak dikenal/);
});

test('setup hanya berjalan dari editor', () => {
  assert.throws(() => ctx.setup(), /dari editor/);
});

test('hash dan salt PIN tidak pernah dikirim', () => {
  api(pemilik, 'penggunaList').forEach(u => assert.ok(!('pin_hash' in u) && !('salt' in u)));
});

test('barcode berawalan nol tetap utuh, barcode ganda ditolak', () => {
  const indomie = api(pemilik, 'barangList').find(b => b.nama === 'Indomie Goreng');
  assert.equal(indomie.satuan[0].barcode, '089686010947');
  gagal(pemilik, 'barangSimpan', {
    nama: 'Mi kembar', jenis: 'biasa', satuan_dasar: 'pcs', satuan: [{ nama: 'pcs', isi: 1, harga: 1000, barcode: '089686010947' }],
  }, /sudah dipakai barang lain/);
});

test('stok dari browser diabaikan, modal harus rupiah bulat', () => {
  const indomie = api(pemilik, 'barangList').find(b => b.nama === 'Indomie Goreng');
  const simpan = api(pemilik, 'barangSimpan', Object.assign({}, indomie, { stok: 9999 })).find(b => b.id === indomie.id);
  assert.equal(simpan.stok, indomie.stok);
  gagal(pemilik, 'barangSimpan', Object.assign({}, indomie, { modal: 2900.5 }), /tanpa koma/);
});

test('satuan yang dihapus ikut hilang, satuan lain tidak terganggu', () => {
  const semua = api(pemilik, 'barangList');
  const indomie = semua.find(b => b.nama === 'Indomie Goreng');
  const jumlahLain = semua.filter(b => b.id !== indomie.id).reduce((n, b) => n + b.satuan.length, 0);
  const hasil = api(pemilik, 'barangSimpan', Object.assign({}, indomie, {
    satuan: [indomie.satuan[0], { nama: 'renteng', isi: 5, harga: 17000 }],
  }));
  const baru = hasil.find(b => b.id === indomie.id);
  assert.deepEqual(baru.satuan.map(s => s.nama), ['pcs', 'renteng']);
  assert.equal(baru.satuan[0].id, indomie.satuan[0].id);
  assert.ok(!baru.satuan.some(s => s.id === indomie.satuan[1].id));
  assert.equal(hasil.filter(b => b.id !== indomie.id).reduce((n, b) => n + b.satuan.length, 0), jumlahLain);
});

test('teks berawalan = disimpan sebagai teks, bukan rumus', () => {
  const b = api(pemilik, 'barangSimpan', { nama: '=1+1 Mi', jenis: 'biasa', satuan_dasar: 'pcs', satuan: [{ nama: 'pcs', isi: 1, harga: 1000 }] });
  assert.ok(b.some(x => x.nama === '=1+1 Mi'));
});

test('lima kali PIN salah mengunci 15 menit, ganti PIN membuka kunci', () => {
  const salah = pin.Dodi === '000000' ? '111111' : '000000';
  for (let i = 4; i >= 1; i--) gagal(null, 'masuk', { id: id('Dodi'), pin: salah }, new RegExp('Sisa ' + i + ' percobaan'));
  gagal(null, 'masuk', { id: id('Dodi'), pin: salah }, /dalam 15 menit/);
  gagal(null, 'masuk', { id: id('Dodi'), pin: pin.Dodi }, /Terlalu banyak percobaan/);
  assert.ok(api(pemilik, 'penggunaList').find(u => u.nama === 'Dodi').terkunci);
  const baru = pinAcak();
  api(pemilik, 'penggunaSimpan', { id: id('Dodi'), nama: 'Dodi', peran: 'penjaga', pin: baru });
  assert.ok(masuk('Dodi', baru));
});

test('menonaktifkan penjaga langsung mengakhiri sesinya', () => {
  api(pemilik, 'penggunaSimpan', { id: id('Sari'), nama: 'Sari', peran: 'penjaga', aktif: false });
  gagal(penjaga, 'barangList', {}, /Sesi berakhir/);
  gagal(null, 'masuk', { id: id('Sari'), pin: pin.Sari }, /tidak ditemukan/);
});

test('pemilik aktif terakhir tidak bisa diturunkan, nama tidak boleh kembar', () => {
  gagal(pemilik, 'penggunaSimpan', { id: id('Bu Rina'), nama: 'Bu Rina', peran: 'penjaga' }, /satu pemilik aktif/);
  gagal(pemilik, 'penggunaSimpan', { nama: 'bu rina', peran: 'penjaga', pin: pinAcak() }, /sudah dipakai/);
});

test('setup ulang dengan PIN_AWAL mengganti PIN pemilik dan mencabut sesinya', () => {
  const baru = pinAcak();
  ctx.PropertiesService.getScriptProperties().setProperty('PIN_AWAL', baru);
  ctx.__editor = true;
  ctx.setup();
  ctx.__editor = false;
  assert.equal(ctx.PropertiesService.getScriptProperties().getProperty('PIN_AWAL'), null, 'PIN_AWAL harus dihapus');
  gagal(pemilik, 'beranda', {}, /Sesi berakhir/);
  pin['Bu Rina'] = baru;
  assert.ok(masuk('Bu Rina'));
});

test('beranda menghitung penjualan hari ini dan yang menunggu', () => {
  const b = api(masuk('Bu Rina'), 'beranda');
  assert.equal(b.penjualan, 48500 + 22000 + 130500);
  assert.equal(b.transaksi, 3);
  assert.equal(b.tindakan.selisih, 1);
  assert.equal(b.menipis[0].status, 'habis');
});
