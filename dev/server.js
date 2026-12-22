// Pratinjau lokal: node dev/server.js, lalu buka http://localhost:5173
// Halaman dirakit seperti HtmlService, dan google.script.run diteruskan ke kode src/ yang berjalan di tiruan dev/gas.js.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { siapkan } = require('./gas');

const SRC = path.join(__dirname, '..', 'src');
const PORT = Number(process.env.PORT) || 5173;
const { ctx, pin } = siapkan();

const TIRUAN_RUN = `<script>
window.google = { script: { run: (function buat(ok, gagal) {
  return new Proxy({}, { get(_, fn) {
    if (fn === 'withSuccessHandler') return f => buat(f, gagal);
    if (fn === 'withFailureHandler') return f => buat(ok, f);
    return arg => fetch('/run/' + fn, { method: 'POST', body: JSON.stringify(arg === undefined ? null : arg) })
      .then(r => r.json())
      .then(j => (j.ok ? ok && ok(j.hasil) : gagal && gagal(new Error(j.pesan))), e => gagal && gagal(e));
  } });
})() } };
</script>`;

function halaman() {
  return fs.readFileSync(path.join(SRC, 'Index.html'), 'utf8')
    .replace(/<\?!=\s*include_\('(\w+)'\);?\s*\?>/g, (_, f) => fs.readFileSync(path.join(SRC, f + '.html'), 'utf8'))
    .replace(/<\?=\s*namaWarung\s*\?>/g, 'Warung Kelontong')
    .replace('<head>', '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1">' + TIRUAN_RUN);
}

// google.script.run menolak Date; tolak juga di sini supaya kesalahan itu ketahuan sebelum dikirim ke Apps Script.
function adaTanggal(x) {
  if (x && typeof x === 'object') return Object.prototype.toString.call(x) === '[object Date]' || Object.values(x).some(adaTanggal);
  return false;
}

http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(halaman());
  }
  const m = req.method === 'POST' && req.url.match(/^\/run\/(\w+)$/);
  if (!m) {
    res.writeHead(404);
    return res.end();
  }
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', () => {
    let out;
    try {
      // Seperti Apps Script: fungsi berakhiran _ tidak bisa dipanggil dari browser.
      if (m[1].endsWith('_') || typeof ctx[m[1]] !== 'function') throw new Error('Script function not found: ' + m[1]);
      const hasil = ctx[m[1]](JSON.parse(body || 'null'));
      if (adaTanggal(hasil)) throw new Error('Hasil ' + m[1] + ' berisi Date, yang tidak bisa dikirim lewat google.script.run.');
      out = { ok: true, hasil };
    } catch (e) {
      out = { ok: false, pesan: e.message };
    }
    // Jeda kecil supaya keadaan memuat ikut terlihat, seperti di Apps Script.
    setTimeout(() => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(out));
    }, 250);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log('Pratinjau: http://localhost:' + PORT);
  // PIN acak untuk data tiruan ini saja; berubah setiap server dijalankan.
  console.log('PIN contoh: ' + Object.entries(pin).map(([n, p]) => n + ' ' + p).join(', '));
});
