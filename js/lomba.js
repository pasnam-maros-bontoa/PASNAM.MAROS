/* =====================================================
   FILE INI = MESIN HALAMAN LOMBA. Tidak perlu diubah.
   Untuk mengganti isi, edit js/data.js
   ===================================================== */
const idLomba = new URLSearchParams(location.search).get("id");
const no = lomba.findIndex(l => l.id === idLomba);
if (no < 0) {
  $("isi").innerHTML = '<section class="lhead"><a class="back" href="index.html#lomba">Kembali ke daftar lomba</a><h1>Lomba tidak ditemukan</h1><p class="lead">Link ini tidak cocok dengan lomba mana pun. Pilih lomba dari daftar di beranda.</p></section>';
} else {
  const l = lomba[no], grup = "lomba:" + l.id;
  document.title = l.nama + " · Memories Paskibra";
  $("nama").textContent = l.nama;
  $("cerita").textContent = l.cerita;
  const lain = (j, arah) => j < 0 || j >= lomba.length ? "<span></span>" :
    `<a class="${arah}" href="lomba.html?id=${encodeURIComponent(lomba[j].id)}"><small>${arah == "prev" ? "Lomba sebelumnya" : "Lomba berikutnya"}</small><b>${esc(lomba[j].nama)}</b></a>`;
  $("pager").innerHTML = lain(no - 1, "prev") + lain(no + 1, "next");

  async function muat() {
    const items = gabung(l.foto, (await DB.peta())[grup]);
    $("meta").textContent = `${l.tempat}, ${l.tanggal}. ${items.length} foto.`;
    tampilFoto($("wall"), items, muat);
    $("kosong").hidden = items.length > 0;
    $("aksi").hidden = !bisaUpload();
  }
  pasangUpload($("btnTambah"), $("fTambah"), grup, muat);
  muat();
}
