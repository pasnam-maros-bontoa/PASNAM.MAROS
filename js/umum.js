/* =====================================================
   FILE INI = MESIN WEBSITE (dipakai semua halaman).
   Tidak perlu diubah. Untuk mengganti isi, edit js/data.js
   ===================================================== */
const $ = id => document.getElementById(id);
const warna = [["#1F3FE0","#0A1A4A"],["#C8102E","#5a0a1b"],["#E8B923","#7a5a05"],["#2a4fd6","#050C26"]];
const rasio = ["4/5","1/1","4/3","3/4","1/1","4/5"];
const bulanNama = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------- Penyimpanan foto upload (di server Supabase, terlihat semua pengunjung) ---------- */
const SES_FOTO = "sb-sesi-paskibra";
const sesiFoto = () => { try { return JSON.parse(localStorage.getItem(SES_FOTO)); } catch (e) { return null; } };
const pengurus = () => !!(sesiFoto() && sesiFoto().access_token);
async function sb(path, opt = {}, ulang = true) {
  const s = sesiFoto();
  const r = await fetch(supabaseUrl + path, { ...opt, headers: { apikey: supabaseKey, Authorization: "Bearer " + (s ? s.access_token : supabaseKey), ...(opt.headers || {}) } });
  if (r.status == 401 && s && ulang) {   /* sesi pengurus kedaluwarsa: perbarui, kalau gagal lanjut sebagai pengunjung biasa */
    try {
      const t = await fetch(supabaseUrl + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (!t.ok) throw 0; const d = await t.json();
      localStorage.setItem(SES_FOTO, JSON.stringify({ access_token: d.access_token, refresh_token: d.refresh_token }));
    } catch (e) { try { localStorage.removeItem(SES_FOTO); } catch (x) {} }
    return sb(path, opt, false);
  }
  if (!r.ok) throw new Error(await r.text());
  return r;
}
const DB = {
  ok: !!(typeof supabaseUrl !== "undefined" && supabaseUrl && supabaseKey),
  async peta() {
    if (!this.ok) return {};
    try {
      const rows = await (await sb("/rest/v1/foto_publik?select=id,grup,path,status&order=id.asc")).json();
      const m = {};
      rows.forEach(r => (m[r.grup] = m[r.grup] || []).push({ id: r.id, path: r.path, status: r.status, url: supabaseUrl + "/storage/v1/object/public/foto/" + r.path }));
      return m;
    } catch (e) { return {}; }
  },
  async tambah(grup, blob) {
    const path = grup.replace(/[^a-z0-9]+/gi, "-").slice(0, 40) + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";
    await sb("/storage/v1/object/foto/" + path, { method: "POST", headers: { "Content-Type": blob.type || "image/jpeg" }, body: blob });
    await sb("/rest/v1/foto_publik", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ grup, path, status: pengurus() ? "tampil" : "menunggu" }) });
  },
  async setujui(id) { await sb("/rest/v1/foto_publik?id=eq." + id, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ status: "tampil" }) }); },
  async hapus(id, path) {
    await sb("/storage/v1/object/foto/" + path, { method: "DELETE" }).catch(() => {});
    await sb("/rest/v1/foto_publik?id=eq." + id, { method: "DELETE" });
  },
  async hapusGrup(grup) { for (const r of (await this.peta())[grup] || []) await this.hapus(r.id, r.path); }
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
    let ok = false; try { await simpanFoto(fs, grup, false); ok = true; } catch (e) { alert("Foto gagal dikirim. Coba lagi, atau pakai foto yang lebih kecil."); }
    tombol.disabled = false; tombol.textContent = teks; if (ok && !pengurus()) alert("Terima kasih! Foto sudah terkirim dan akan tampil setelah disetujui pengurus."); sesudah();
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

/* Susunan foto polaroid. items = [{src, id?, path?, status?}]. Hanya pengurus (login) melihat tombol Setujui / Hapus. */
function tampilFoto(el, items, sesudah) {
  const adm = pengurus();
  el.innerHTML = items.map((it, i) => {
    const mn = it.status == "menunggu";
    const aksi = it.id && adm ? (mn ? `<button class="hapus setuju" style="left:18px;right:auto" data-i="${i}" aria-label="Setujui foto ${i + 1}">Setujui</button>` : "") + `<button class="hapus" data-i="${i}" aria-label="Hapus foto ${i + 1}">Hapus</button>` : "";
    const tag = mn && adm ? '<small style="display:block;margin-top:6px;color:#9a6b00;font-weight:600">Menunggu persetujuan</small>' : "";
    return `<div class="pol"><button class="buka" data-i="${i}" aria-label="Buka foto ${i + 1}">${bingkai(it.src, i)}</button>${aksi}${tag}</div>`;
  }).join("");
  el.onclick = async e => {
    const h = e.target.closest(".hapus"), b = e.target.closest(".buka");
    try {
      if (h && h.classList.contains("setuju")) { await DB.setujui(items[+h.dataset.i].id); sesudah && sesudah(); return; }
      if (h) { if (confirm("Hapus foto ini?")) { const it = items[+h.dataset.i]; await DB.hapus(it.id, it.path); sesudah && sesudah(); } return; }
    } catch (x) { alert("Gagal. Coba login ulang sebagai pengurus lalu ulangi."); return; }
    if (b) bukaFoto(items.map(x => x.src), +b.dataset.i);
  };
}

/* Gabungkan foto dari data.js dan foto upload */
const gabung = (daftarFile, ups) => [...daftarFile.map(s => ({ src: s })), ...(ups || []).map(u => ({ src: u.url, id: u.id, path: u.path, status: u.status }))];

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

/* Teks keterangan di dekat tombol "Tambah foto" */
document.querySelectorAll("#aksi .catatan").forEach(e => e.textContent = "Siapa saja boleh mengirim foto. Setelah disetujui pengurus, foto tampil untuk semua pengunjung.");
