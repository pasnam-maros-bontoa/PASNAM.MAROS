/* =====================================================
   FILE INI = MESIN WEBSITE (dipakai semua halaman).
   Tidak perlu diubah. Untuk mengganti isi, edit js/data.js
   ===================================================== */
const $ = id => document.getElementById(id);
const warna = [["#1F3FE0","#0A1A4A"],["#C8102E","#5a0a1b"],["#E8B923","#7a5a05"],["#2a4fd6","#050C26"]];
const rasio = ["4/5","1/1","4/3","3/4","1/1","4/5"];
const bulanNama = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------- Penyimpanan foto upload (di browser) ---------- */
const DB = {
  ok: "indexedDB" in window, _db: null, _urls: [],
  buka() {
    if (!this._db) this._db = new Promise((ok, no) => {
      const r = indexedDB.open("memories-paskibra", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("foto", { keyPath: "id", autoIncrement: true });
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
    return this._db;
  },
  async tx(mode, fn) {
    const db = await this.buka();
    return new Promise((ok, no) => {
      const t = db.transaction("foto", mode), req = fn(t.objectStore("foto"));
      t.oncomplete = () => ok(req && req.result); t.onerror = t.onabort = () => no(t.error);
    });
  },
  tambah(grup, blob) { return this.tx("readwrite", s => s.add({ grup, blob })); },
  hapus(id) { return this.tx("readwrite", s => s.delete(id)); },
  async hapusGrup(grup) { for (const r of (await this.tx("readonly", s => s.getAll())).filter(x => x.grup == grup)) await this.hapus(r.id); },
  async peta() {
    try {
      this._urls.forEach(u => URL.revokeObjectURL(u)); this._urls = [];
      const m = {};
      (await this.tx("readonly", s => s.getAll())).sort((a, b) => a.id - b.id).forEach(r => {
        const url = URL.createObjectURL(r.blob); this._urls.push(url);
        (m[r.grup] = m[r.grup] || []).push({ id: r.id, url });
      });
      return m;
    } catch (e) { this.ok = false; return {}; }
  }
};
const bisaUpload = () => izinkanUpload && DB.ok;

/* Perkecil foto (maks 1600 px) supaya hemat tempat */
async function perkecil(file) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), "image/jpeg", .86));
  } catch (e) { return file; }
}
async function simpanFoto(files, grup, tunggal) {
  let pertama = true;
  for (const f of files) {
    if (!f.type.startsWith("image/")) continue;
    const b = await perkecil(f);
    if (tunggal && pertama) await DB.hapusGrup(grup);
    pertama = false;
    await DB.tambah(grup, b);
  }
}
/* Hubungkan tombol "Tambah foto" dengan pemilih file */
function pasangUpload(tombol, input, grup, sesudah) {
  tombol.onclick = () => input.click();
  input.onchange = async () => {
    const fs = [...input.files]; input.value = ""; if (!fs.length) return;
    const teks = tombol.textContent; tombol.disabled = true; tombol.textContent = "Menyimpan...";
    try { await simpanFoto(fs, grup, false); } catch (e) { alert("Foto gagal disimpan di browser ini."); }
    tombol.disabled = false; tombol.textContent = teks; sesudah();
  };
}

/* ---------- Tampilan foto ---------- */
/* Kotak foto: gambar asli kalau ada, kotak warna polos kalau tidak. */
function bingkai(src, i, r) {
  const c = warna[i % 4];
  const gaya = `--c1:${c[0]};--c2:${c[1]}` + ((r || !src) ? `;aspect-ratio:${r || rasio[i % 6]}` : "");
  if (!src) return `<div class="ph" style="${gaya}"></div>`;
  const salah = `this.replaceWith(Object.assign(document.createElement('span'),{textContent:'Foto tidak ditemukan: '+this.getAttribute('src')}))`;
  return `<div class="ph${r ? "" : " real"}" style="${gaya}"><img src="${esc(src)}" alt="Foto kenangan ${i + 1}" loading="lazy" draggable="false" onerror="${salah}"></div>`;
}

/* Susunan foto polaroid. items = [{src, id?}]. Foto upload punya tombol Hapus. */
function tampilFoto(el, items, sesudah) {
  el.innerHTML = items.map((it, i) =>
    `<div class="pol"><button class="buka" data-i="${i}" aria-label="Buka foto ${i + 1}">${bingkai(it.src, i)}</button>${it.id && bisaUpload() ? `<button class="hapus" data-id="${it.id}" aria-label="Hapus foto ${i + 1}">Hapus</button>` : ""}</div>`).join("");
  el.onclick = async e => {
    const h = e.target.closest(".hapus");
    if (h) { if (confirm("Hapus foto ini?")) { await DB.hapus(+h.dataset.id); sesudah && sesudah(); } return; }
    const b = e.target.closest(".buka");
    if (b) bukaFoto(items.map(x => x.src), +b.dataset.i);
  };
}
/* Gabungkan foto dari data.js dan foto upload */
const gabung = (daftarFile, ups) => [...daftarFile.map(s => ({ src: s })), ...(ups || []).map(u => ({ src: u.url, id: u.id }))];

/* Foto besar */
let lbDaftar = [], lbNo = 0;
function bukaFoto(daftar, i) {
  lbDaftar = daftar; lbNo = (i + daftar.length) % daftar.length;
  $("lb").innerHTML = bingkai(daftar[lbNo], lbNo) + `<small>${lbNo + 1} dari ${daftar.length}</small>`;
  if (!$("dlg").open) $("dlg").showModal();
}
$("prev").onclick = () => bukaFoto(lbDaftar, lbNo - 1);
$("next").onclick = () => bukaFoto(lbDaftar, lbNo + 1);
$("close").onclick = () => $("dlg").close();
$("dlg").onclick = e => { if (e.target == $("dlg")) $("dlg").close(); };
addEventListener("keydown", e => {
  if (!$("dlg").open) return;
  if (e.key == "ArrowLeft") bukaFoto(lbDaftar, lbNo - 1);
  if (e.key == "ArrowRight") bukaFoto(lbDaftar, lbNo + 1);
});

/* ---------- Tanggal berdiri + umur ---------- */
function tglBerdiri() { return `${berdiri.hari} ${bulanNama[berdiri.bulan - 1]} ${berdiri.tahun}`; }
function umurPaskibra() {
  const n = new Date();
  let y = n.getFullYear() - berdiri.tahun, m = n.getMonth() + 1 - berdiri.bulan, d = n.getDate() - berdiri.hari;
  if (d < 0) { m--; d += new Date(n.getFullYear(), n.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return `${y} tahun ${m} bulan ${d} hari berjalan`;
}
document.querySelectorAll(".js-berdiri").forEach(e => e.textContent = tglBerdiri());
document.querySelectorAll(".js-umur").forEach(e => e.textContent = umurPaskibra());
