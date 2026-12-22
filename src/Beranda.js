// Ringkasan untuk beranda pemilik.
// Status yang dihitung di sini akan ditulis oleh fitur tahap 2 dan 3:
// Hitung_Stok & Barang_Keluar 'menunggu', Penjualan 'minta_batal', Belanja 'menunggu_harga'.

function beranda_() {
  const hari = w => Utilities.formatDate(new Date(w), 'Asia/Jakarta', 'yyyy-MM-dd');
  const hariIni = hari(new Date());
  const jumlahStatus = (rows, status) => rows.filter(r => r.status === status).length;

  const penjualan = baca_('Penjualan');
  const hariIniJual = penjualan.filter(p => p.status !== 'dibatalkan' && p.waktu && hari(p.waktu) === hariIni);
  const urutan = { habis: 0, menipis: 1 };

  return {
    penjualan: hariIniJual.reduce((t, p) => t + (Number(p.total) || 0), 0),
    transaksi: hariIniJual.length,
    tindakan: {
      selisih: jumlahStatus(baca_('Hitung_Stok'), 'menunggu'),
      keluar: jumlahStatus(baca_('Barang_Keluar'), 'menunggu'),
      batal: jumlahStatus(penjualan, 'minta_batal'),
      harga: jumlahStatus(baca_('Belanja'), 'menunggu_harga'),
    },
    menipis: baca_('Barang')
      .filter(b => b.aktif === true && statusStok_(b) !== 'tersedia')
      .map(b => ({
        nama: String(b.nama),
        stok: Number(b.stok) || 0,
        stok_minimum: Number(b.stok_minimum) || 0,
        satuan_dasar: b.satuan_dasar,
        status: statusStok_(b),
      }))
      .sort((a, b) => urutan[a.status] - urutan[b.status] || a.nama.localeCompare(b.nama))
      .slice(0, 8),
  };
}
