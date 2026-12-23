// Tiruan layanan Google (Sheets, Cache, Properties, Lock, Utilities) di memori,
// supaya kode di src/ bisa dijalankan dan diuji di Node tanpa akun Google.
// Hanya untuk pengembangan. Tidak ikut dikirim ke Apps Script.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const SRC = path.join(__dirname, '..', 'src');

// Seperti Sheets: awalan ' menandai teks dan tidak ikut tersimpan.
const bersih = x => (typeof x === 'string' && x[0] === "'" ? x.slice(1) : x);

function buatSheet(nama) {
  const rows = [];
  // Baris kosong di bawah tidak dihitung, seperti getLastRow di Sheets.
  const rapikan = () => { while (rows.length && rows[rows.length - 1].every(x => x === '')) rows.pop(); };
  return {
    _rows: rows,
    getName: () => nama,
    appendRow(r) { rows.push(r.map(bersih)); return this; },
    getDataRange: () => ({ getValues: () => rows.map(r => r.slice()) }),
    getLastRow: () => rows.length,
    getLastColumn: () => (rows[0] || []).length,
    getRange: (baris, kolom, nb = 1, nk = 1) => ({
      setValues(v) {
        v.forEach((r, i) => {
          const t = rows[baris - 1 + i] || (rows[baris - 1 + i] = new Array(rows[0].length).fill(''));
          r.forEach((x, j) => { t[kolom - 1 + j] = bersih(x); });
        });
        return this;
      },
      getValues: () => rows.slice(baris - 1, baris - 1 + nb).map(r => r.slice(kolom - 1, kolom - 1 + nk)),
      clearContent() {
        for (let i = 0; i < nb; i++) { const t = rows[baris - 1 + i]; if (t) for (let j = 0; j < nk; j++) t[kolom - 1 + j] = ''; }
        rapikan();
        return this;
      },
    }),
    setFrozenRows() {},
    protect() { const p = { setDescription: () => p, setWarningOnly: () => p }; return p; },
  };
}

function buatSpreadsheetApp() {
  const file = {};
  return {
    create() {
      const id = 'ss' + (Object.keys(file).length + 1);
      const sheets = [buatSheet('Sheet1')];
      file[id] = {
        getId: () => id,
        getUrl: () => 'https://docs.google.com/spreadsheets/d/' + id,
        getSheets: () => sheets.slice(),
        insertSheet(n) { const s = buatSheet(n); sheets.push(s); return s; },
        getSheetByName: n => sheets.find(s => s.getName() === n) || null,
        deleteSheet(s) { sheets.splice(sheets.indexOf(s), 1); },
      };
      return file[id];
    },
    openById: id => file[id],
    flush() {},
  };
}

function muat() {
  const cache = new Map();
  const props = new Map();
  const ctx = { console: { error() {}, log: console.log }, __editor: false };
  Object.assign(ctx, {
    SpreadsheetApp: buatSpreadsheetApp(),
    CacheService: {
      getScriptCache: () => ({
        get: k => { const v = cache.get(k); return v && v.sampai > Date.now() ? v.isi : null; },
        put: (k, isi, detik) => { cache.set(k, { isi, sampai: Date.now() + detik * 1000 }); },
        remove: k => { cache.delete(k); },
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: k => (props.has(k) ? props.get(k) : null),
        setProperty: (k, v) => { props.set(k, String(v)); },
        deleteProperty: k => { props.delete(k); },
      }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'utf8' },
      // Apps Script mengembalikan byte bertanda (-128..127).
      computeDigest: (alg, s) => [...crypto.createHash(alg).update(s, 'utf8').digest()].map(b => (b > 127 ? b - 256 : b)),
      // shortcut: hanya zona Asia/Jakarta (UTC+7) dan pola yyyy MM dd HH mm, cukup untuk kode saat ini.
      formatDate(d, tz, pola) {
        const t = new Date(d.getTime() + 7 * 3600e3);
        const p = n => String(n).padStart(2, '0');
        return pola.replace('yyyy', t.getUTCFullYear()).replace('MM', p(t.getUTCMonth() + 1)).replace('dd', p(t.getUTCDate()))
          .replace('HH', p(t.getUTCHours())).replace('mm', p(t.getUTCMinutes()));
      },
    },
    Session: { getActiveUser: () => ({ getEmail: () => (ctx.__editor ? 'pemilik@contoh.test' : '') }) },
    ScriptApp: { getService: () => ({ getUrl: () => 'http://localhost:5173/' }) },
    Logger: { log: () => {} },
  });
  vm.createContext(ctx);
  fs.readdirSync(SRC).filter(f => f.endsWith('.js')).sort()
    .forEach(f => vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), ctx, { filename: 'src/' + f }));
  return ctx;
}

// PIN acak setiap kali dijalankan, supaya tidak ada PIN yang tertulis di kode.
const pinAcak = () => String(crypto.randomInt(0, 1e6)).padStart(6, '0');

// Menyiapkan data seperti setelah setup(), lalu mengisi pengguna dan barang contoh lewat api() yang asli.
function siapkan() {
  const ctx = muat();
  const pin = { 'Bu Rina': pinAcak(), Sari: pinAcak(), Dodi: pinAcak() };
  const props = ctx.PropertiesService.getScriptProperties();
  props.setProperty('PIN_AWAL', pin['Bu Rina']);
  ctx.__editor = true;
  ctx.setup();
  ctx.__editor = false;

  const api = (token, action, data) => {
    const r = ctx.api({ token, action, data });
    if (!r.ok) throw new Error(action + ': ' + r.pesan);
    return r.data;
  };
  const t = api(null, 'masuk', { id: 'U0001', pin: pin['Bu Rina'] }).token;
  api(t, 'penggunaSimpan', { id: 'U0001', nama: 'Bu Rina', peran: 'pemilik' });
  api(t, 'penggunaSimpan', { nama: 'Sari', peran: 'penjaga', pin: pin.Sari });
  api(t, 'penggunaSimpan', { nama: 'Dodi', peran: 'penjaga', pin: pin.Dodi });

  const barang = (nama, jenis, kategori, satuan_dasar, stok_minimum, modal, satuan, lain = {}) =>
    api(t, 'barangSimpan', Object.assign({ nama, jenis, kategori, satuan_dasar, stok_minimum, modal, satuan }, lain));
  const s = (nama, isi, harga, barcode = '') => ({ nama, isi, harga, barcode });

  barang('Indomie Goreng', 'biasa', 'Mi instan', 'pcs', 20, 2900, [s('pcs', 1, 3500, '089686010947'), s('dus', 40, 120000)]);
  barang('Aqua 600 ml', 'biasa', 'Minuman', 'pcs', 12, 2800, [s('botol', 1, 3500, '8886008101053'), s('dus', 24, 75000)]);
  barang('Kopi Kapal Api Special Mix', 'biasa', 'Minuman', 'pcs', 20, 1250, [s('sachet', 1, 1500, '8991002105461'), s('renteng', 10, 14000)]);
  barang('Sampoerna Mild 16', 'biasa', 'Rokok', 'pcs', 10, 30500, [s('bungkus', 1, 33000, '8999909096004')]);
  barang('Telur ayam', 'biasa', 'Sembako', 'pcs', 30, 1800, [s('butir', 1, 2200), s('rak', 30, 63000)]);
  barang('Beras Pandan Wangi', 'ecer', 'Sembako', 'gram', 10000, 13, [s('kg', 1000, 15000), s('1/2 kg', 500, 7500)], { batas_susut: 200 });
  barang('Gula pasir', 'ecer', 'Sembako', 'gram', 5000, 16, [s('kg', 1000, 18000), s('1/4 kg', 250, 4500)], { batas_susut: 100 });
  barang('Minyak goreng curah', 'ecer', 'Sembako', 'ml', 3000, 16, [s('liter', 1000, 19000)], { batas_susut: 100 });
  barang('Tabung gas 3 kg kosong', 'gas', 'Gas', 'pcs', 0, 150000, [s('tabung', 1, 165000)]);
  barang('Gas LPG 3 kg', 'gas', 'Gas', 'pcs', 5, 18000, [s('tabung', 1, 22000)], { id_pasangan: 'B0009' });
  barang('Tabung gas 12 kg kosong', 'gas', 'Gas', 'pcs', 0, 450000, [s('tabung', 1, 480000)]);
  barang('Gas LPG 12 kg', 'gas', 'Gas', 'pcs', 2, 185000, [s('tabung', 1, 205000)], { id_pasangan: 'B0011' });
  barang('Token listrik', 'token', 'Token', 'rupiah', 200000, 1, [s('20 ribu', 20000, 22000), s('50 ribu', 50000, 52500), s('100 ribu', 100000, 102500)]);
  barang('Sabun Lifebuoy 75 g', 'biasa', 'Perlengkapan', 'pcs', 6, 3200, [s('pcs', 1, 4000, '8999999045321')]);
  api(t, 'barangSimpan', Object.assign(api(t, 'barangList').find(b => b.nama.startsWith('Sabun')), { aktif: false }));

  // Stok contoh ditulis langsung ke sheet tiruan, karena mutasi stok baru dibuat di tahap 2.
  const ss = ctx.SpreadsheetApp.openById(props.getProperty('SS_ID'));
  const rowsBarang = ss.getSheetByName('Barang')._rows;
  const kolomStok = rowsBarang[0].indexOf('stok');
  [64, 8, 0, 23, 45, 18500, 3200, 2500, 4, 6, 1, 3, 850000, 0].forEach((n, i) => { rowsBarang[i + 1][kolomStok] = n; });

  // Penjualan dan hitungan contoh agar beranda tidak kosong.
  const jual = ss.getSheetByName('Penjualan');
  [48500, 22000, 130500].forEach((total, i) => jual.appendRow(['J' + i, new Date(), 'U0002', '', total, total, 0, 0, 'selesai']));
  ss.getSheetByName('Hitung_Stok').appendRow(['H1', new Date(), 'B0002', 8, 7, -1, '', 'menunggu', 'U0002', '']);
  return { ctx, ss, pin };
}

module.exports = { muat, siapkan, pinAcak };
