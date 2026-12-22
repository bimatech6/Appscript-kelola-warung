// Pintu masuk web app.

function doGet() {
  let nama;
  try {
    nama = namaWarung_();
  } catch (e) {
    return HtmlService.createHtmlOutput('<p style="font-family:sans-serif">' + e.message + '</p>');
  }
  const t = HtmlService.createTemplateFromFile('Index');
  t.namaWarung = nama;
  return t.evaluate()
    .setTitle(nama)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Dipakai oleh scriptlet di Index.html, yang berjalan di server.
function include_(nama) {
  return HtmlService.createHtmlOutputFromFile(nama).getContent();
}
