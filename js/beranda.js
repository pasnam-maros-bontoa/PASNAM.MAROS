/* =====================================================
   FILE INI = MESIN HALAMAN BERANDA. Tidak perlu diubah.
   Untuk mengganti isi, edit js/data.js
   ===================================================== */
let UP = {};
const siluet = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="36" r="17" fill="currentColor"/><path d="M12 100c0-24 17-40 38-40s38 16 38 40z" fill="currentColor"/></svg>`;

function gambar() {
  const bebas = gabung(fotoBebas, UP.bebas);
  const perLomba = lomba.map(l => gabung(l.foto, UP["lomba:" + l.id]));

  /* Strip film: hanya muncul kalau sudah ada foto */
  const semua = [...bebas, ...perLomba.flat()].map(x => x.src);
  $("strip").hidden = !semua.length;
  if (semua.length) {
    let dasar = [...semua]; while (dasar.length < 10) dasar = dasar.concat(semua);
    $("track").innerHTML = [...dasar, ...dasar].map((s, i) =>
      `<div class="frame" style="--c1:${warna[i % 4][0]};--c2:${warna[i % 4][1]}"><img src="${esc(s)}" alt="" loading="lazy"></div>`).join("");
  }

  /* Daftar lomba */
  $("rail").innerHTML = lomba.map((l, i) =>
    `<a class="ev" href="lomba.html?id=${encodeURIComponent(l.id)}" draggable="false">${bingkai(perLomba[i][0] ? perLomba[i][0].src : "", i, "16/11")}<h3>${esc(l.nama)}</h3><p>${esc(l.tempat)}, ${esc(l.tanggal)}</p><div class="go"><span>${perLomba[i].length} foto</span><span>Buka halaman</span></div></a>`).join("");

  /* Foto kenangan bebas */
  tampilFoto($("wall"), bebas, muat);
  $("kosong").hidden = bebas.length > 0;
  $("aksi").hidden = !bisaUpload();

  /* Ketua Paskibra */
  $("ketua-daftar").innerHTML = ketua.map((k, i) => {
    const g = "ketua:" + k.angkatan, up = (UP[g] || [])[0], src = up ? up.url : k.foto;
    const aksi = bisaUpload() && pengurus() ? `<div class="aksi-kt"><button data-pilih="${esc(g)}">${src ? "Ganti foto" : "Tambah foto"}</button>${up ? `<button data-lepas="${esc(g)}">Hapus</button>` : ""}</div>` : "";
    return `<article class="kt"><div class="arch">${src ? `<img src="${esc(src)}" alt="Foto ${esc(k.nama)}" loading="lazy">` : `<div class="sil">${siluet}</div>`}</div><small>${esc(k.angkatan)}</small><h3>${esc(k.nama)}</h3><p>${esc(k.masa)}</p>${i == ketua.length - 1 ? '<span class="now">Ketua sekarang</span>' : ""}${aksi}</article>`;
  }).join("");
}
async function muat() { UP = await DB.peta(); gambar(); }

/* Upload di bagian foto kenangan */
pasangUpload($("btnTambah"), $("fTambah"), "bebas", muat);

/* Upload foto ketua (satu foto per ketua) */
let ketuaAktif = "";
$("ketua-daftar").addEventListener("click", async e => {
  const p = e.target.closest("[data-pilih]"), h = e.target.closest("[data-lepas]");
  if (p) { ketuaAktif = p.dataset.pilih; $("fKetua").click(); }
  if (h) { await DB.hapusGrup(h.dataset.lepas); muat(); }
});
$("fKetua").onchange = async e => {
  const fs = [...e.target.files]; e.target.value = ""; if (!fs.length || !ketuaAktif) return;
  try { await simpanFoto([fs[0]], ketuaAktif, true); } catch (x) { alert("Foto gagal dikirim. Coba lagi."); }
  muat();
};

/* Daftar lomba: geser / seret / tombol panah */
const rail = $("rail");
const geser = arah => rail.scrollBy({ left: arah * rail.clientWidth * .8, behavior: "smooth" });
$("rPrev").onclick = () => geser(-1);
$("rNext").onclick = () => geser(1);
let tahan = false, awalX = 0, awalL = 0, bergeser = false;
rail.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; tahan = true; bergeser = false; awalX = e.clientX; awalL = rail.scrollLeft; });
addEventListener("pointermove", e => {
  if (!tahan) return;
  const dx = e.clientX - awalX;
  if (Math.abs(dx) > 5) { bergeser = true; rail.classList.add("drag"); }
  rail.scrollLeft = awalL - dx;
});
addEventListener("pointerup", () => { tahan = false; rail.classList.remove("drag"); });
rail.addEventListener("click", e => { if (bergeser) { e.preventDefault(); bergeser = false; } }, true);

/* Motto */
$("motto-isi").innerHTML = '<h2 class="sr">Motto Paskibra</h2>' + motto.map((b, i) =>
  `<div class="st${i == 0 ? " judul" : ""}${i == motto.length - 1 && i > 0 ? " akhir" : ""}">${b.map(t => `<p>${esc(t)}</p>`).join("")}</div>`).join("");
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
  const baris = document.querySelectorAll(".st");
  baris.forEach(s => s.classList.add("hid"));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove("hid"); io.unobserve(e.target); } }), { threshold: .3 });
  baris.forEach(s => io.observe(s));
}

muat();


/* Angka ringkas */
{
  const t = [[(new Date().getFullYear() - berdiri.tahun) + " tahun", "Berdiri sejak " + berdiri.tahun], [lomba.length, "Lomba tercatat"], [ketua.length, "Ketua dari masa ke masa"], [Object.values(anggota).reduce((n, l) => n + l.length, 0), "Anggota aktif, Angkatan 13–15"]];
  $("stat").innerHTML = t.map(x => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("");
}
