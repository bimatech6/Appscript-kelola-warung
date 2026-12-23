// Satu-satunya fungsi yang dipanggil dari browser.
// Browser bisa memanggil semua fungsi global yang namanya tidak berakhiran _, jadi fungsi lain wajib berakhiran _.
// Sesi dan peran diperiksa di sini sebelum fungsi apa pun dijalankan.

function api(req) {
  try {
    req = req || {};
    const P = ['pemilik'];
    const S = ['pemilik', 'penjaga'];
    // [peran yang boleh, fungsi]. Peran null hanya untuk layar masuk.
    const daftar = {
      daftarMasuk: [null, daftarMasuk_],
      masuk: [null, masuk_],
      keluar: [S, keluar_],
      beranda: [P, beranda_],
      barangList: [S, barangList_],
      barangSimpan: [P, barangSimpan_],
      penggunaList: [P, penggunaList_],
      penggunaSimpan: [P, penggunaSimpan_],
      // Alamat /exec deployment yang sedang dibuka, untuk QR di layar Pengaturan.
      alamatAplikasi: [P, () => ScriptApp.getService().getUrl()],
    };
    if (!Object.prototype.hasOwnProperty.call(daftar, req.action)) throw new Error('Permintaan tidak dikenal.');
    const [peran, fn] = daftar[req.action];
    let pengguna = null;
    if (peran) {
      pengguna = sesi_(req.token);
      if (peran.indexOf(pengguna.peran) < 0) throw new Error('Menu ini hanya untuk pemilik.');
    }
    return { ok: true, data: fn(req.data || {}, pengguna, req.token) };
  } catch (e) {
    if (e.message === SESI_HABIS_) return { ok: false, pesan: 'Sesi berakhir. Masuk lagi dengan PIN.', sesiHabis: true };
    console.error(e);
    return { ok: false, pesan: e.message };
  }
}
