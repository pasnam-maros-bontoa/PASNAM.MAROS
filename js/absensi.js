/* MESIN PORTAL PENGURUS. Tidak perlu diubah.
   Akun, nama anggota, nominal kas: edit js/data.js */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const KEY = "absensi-paskibra-v3", LBL = { H: "Hadir", I: "Izin", A: "Tidak hadir" };
const rp = n => "Rp" + n.toLocaleString("id-ID");
let db = { absen: {}, kas: {}, tambahan: {} };
const ONLINE = !!(typeof supabaseUrl !== "undefined" && supabaseUrl && supabaseKey);   /* true = data disimpan di server (Supabase) */
if (!ONLINE) try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.absen) db = Object.assign(db, d); } catch (e) {}

/* ---- Tanggal ---- */
const pad = n => String(n).padStart(2, "0");
const fmt = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const dari = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const geserHari = (s, n) => { const d = dari(s); d.setDate(d.getDate() + n); return fmt(d); };
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tglPendek = s => { const d = dari(s); return d.getDate() + " " + BLN[d.getMonth()] + " " + d.getFullYear(); };
const sabtu = s => { const d = dari(s); d.setDate(d.getDate() - (d.getDay() + 1) % 7); return fmt(d); };   /* Sabtu pada/sebelum tanggal itu */
const hariIni = () => fmt(new Date());
const jam = () => { const d = new Date(); return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()); };

const ANG = Object.keys(anggota), K = uangKasPerMinggu;
let sab = sabtu(hariIni()), mode = "absen";
const daftar = a => anggota[a].map((n, i) => ({ id: a + "-" + (i + 1), nama: n })).concat((db.tambahan[a] || []).map(m => ({ ...m, t: 1 })));
const rec = a => (db.absen[a] || {})[sab] || {};
const kasA = (a, w = sab) => (db.kas[a] || {})[w] || {};
const weeks = a => [...new Set([...Object.keys(db.kas[a] || {}), ...Object.keys(db.absen[a] || {})])].sort();

/* ---- Server (Supabase) ---- */
const SES = "sb-sesi-paskibra";
let sesi = null; try { sesi = JSON.parse(localStorage.getItem(SES)); } catch (e) {}
const simpanSesi = d => { sesi = d ? { access_token: d.access_token, refresh_token: d.refresh_token } : null; try { d ? localStorage.setItem(SES, JSON.stringify(sesi)) : localStorage.removeItem(SES); } catch (e) {} };
async function auth(grant, body) {
  const r = await fetch(supabaseUrl + "/auth/v1/token?grant_type=" + grant, { method: "POST", headers: { apikey: supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("auth"); simpanSesi(await r.json());
}
async function api(path, opt = {}, ulang = true) {
  const r = await fetch(supabaseUrl + "/rest/v1/" + path, { ...opt, headers: { apikey: supabaseKey, Authorization: "Bearer " + (sesi ? sesi.access_token : supabaseKey), "Content-Type": "application/json", ...(opt.headers || {}) } });
  if (r.status == 401 && ulang && sesi) { try { await auth("refresh_token", { refresh_token: sesi.refresh_token }); } catch (e) { simpanSesi(null); location.reload(); throw e; } return api(path, opt, false); }
  if (!r.ok) throw new Error(await r.text()); return r;
}
async function ambilSemua(tabel) {   /* ambil semua baris, 1000 per halaman, supaya tetap lengkap walau sudah bertahun-tahun */
  let out = [], dari = 0;
  for (;;) {
    const r = await api(tabel + "?select=*&order=" + (tabel == "tambahan" ? "id.asc" : "tanggal.asc,angkatan.asc,anggota_id.asc"), { headers: { Range: dari + "-" + (dari + 999), "Range-Unit": "items" } });
    const j = await r.json(); out = out.concat(j); if (j.length < 1000) return out; dari += 1000;
  }
}
async function muatServer() {
  const [ab, ks, tb] = await Promise.all([ambilSemua("absen"), ambilSemua("kas"), ambilSemua("tambahan")]);
  const d = { absen: {}, kas: {}, tambahan: {} };
  ab.forEach(x => { ((d.absen[x.angkatan] = d.absen[x.angkatan] || {})[x.tanggal] = d.absen[x.angkatan][x.tanggal] || {})[x.anggota_id] = { s: x.status, k: x.keterangan || "" }; });
  ks.forEach(x => { ((d.kas[x.angkatan] = d.kas[x.angkatan] || {})[x.tanggal] = d.kas[x.angkatan][x.tanggal] || {})[x.anggota_id] = 1; });
  tb.forEach(x => (d.tambahan[x.angkatan] = d.tambahan[x.angkatan] || []).push({ id: x.id, nama: x.nama }));
  db = d;
}

/* ---- Simpan otomatis ---- */
/* Setiap perubahan = satu baris di server (bukan satu file besar), jadi dua pengurus yang mengisi bersamaan tidak saling menimpa. */
const antri = new Map(); let timer = null, sibuk = false;
const kunciKol = { absen: ["angkatan", "tanggal", "anggota_id"], kas: ["angkatan", "tanggal", "anggota_id"], tambahan: ["id"] };
function kirim(tabel, kunci, baris) {   /* baris = null berarti hapus */
  antri.set(tabel + "|" + kunciKol[tabel].map(k => kunci[k]).join("|"), { tabel, kunci, baris });
  status("Menyimpan…", 1); clearTimeout(timer); timer = setTimeout(kosongkan, 500);
}
async function kosongkan() {
  if (sibuk) { timer = setTimeout(kosongkan, 500); return; }
  sibuk = true;
  for (const [k, op] of [...antri]) {
    try {
      if (op.baris) await api(op.tabel + "?on_conflict=" + kunciKol[op.tabel].join(","), { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(op.baris) });
      else await api(op.tabel + "?" + kunciKol[op.tabel].map(c => c + "=eq." + encodeURIComponent(op.kunci[c])).join("&"), { method: "DELETE" });
      if (antri.get(k) === op) antri.delete(k);
    } catch (e) { sibuk = false; status("Gagal menyimpan, mencoba lagi… (cek internet)", 2); timer = setTimeout(kosongkan, 5000); return; }
  }
  sibuk = false; if (!antri.size) status("Tersimpan di server · " + jam());
}
window.addEventListener("beforeunload", e => { if (antri.size) { e.preventDefault(); e.returnValue = ""; } });
function status(t, st) { $("simpan").textContent = t; $("simpan").classList.toggle("ok", !st); $("simpan").classList.toggle("gagal", st == 2); }

function simpan() {   /* mode lokal saja (kalau Supabase belum diisi) */
  if (ONLINE) return;
  try { localStorage.setItem(KEY, JSON.stringify(db)); status("Tersimpan otomatis · " + jam()); }
  catch (e) { alert("Data gagal disimpan di browser ini."); }
}
function setAbsen(a, id, s, k) {
  const m = db.absen[a] = db.absen[a] || {}, t = m[sab] = m[sab] || {};
  if (s) t[id] = { s, k: s == "I" ? (k || "") : "" }; else delete t[id];
  if (!Object.keys(t).length) delete m[sab];
  if (ONLINE) kirim("absen", { angkatan: a, tanggal: sab, anggota_id: id }, s ? { angkatan: a, tanggal: sab, anggota_id: id, status: s, keterangan: s == "I" ? (k || "") : "" } : null);
  simpan();
}
function setKas(a, id) {
  const k = db.kas[a] = db.kas[a] || {}, w = k[sab] = k[sab] || {}, ada = !!w[id];
  if (ada) delete w[id]; else w[id] = 1;
  if (!Object.keys(w).length) delete k[sab];
  if (ONLINE) kirim("kas", { angkatan: a, tanggal: sab, anggota_id: id }, ada ? null : { angkatan: a, tanggal: sab, anggota_id: id });
  simpan();
}

/* ---- Masuk / keluar ---- */
const masuk = async () => {
  $("gerbang").hidden = true; $("app").hidden = false; $("keluar").hidden = false;
  if (ONLINE) { status("Memuat data dari server…", 1); try { await muatServer(); status("Tersimpan di server · " + jam()); } catch (e) { status("Gagal memuat data dari server", 2); alert("Data gagal dimuat dari server. Periksa internet lalu muat ulang halaman."); return; } }
  gambar();
};
$("fLogin").onsubmit = async e => {
  e.preventDefault();
  if (ONLINE) {
    try { await auth("password", { email: $("user").value.trim(), password: $("pass").value }); $("salah").hidden = true; masuk(); }
    catch (x) { $("salah").hidden = false; $("pass").value = ""; $("pass").focus(); }
    return;
  }
  if ($("user").value.trim().toLowerCase() === akunPengurus.username && $("pass").value === akunPengurus.password) { sessionStorage.setItem("masuk", "1"); masuk(); }
  else { $("salah").hidden = false; $("pass").value = ""; $("pass").focus(); }
};
$("lihat").onchange = e => $("pass").type = e.target.checked ? "text" : "password";
$("keluar").onclick = e => { e.preventDefault(); sessionStorage.removeItem("masuk"); simpanSesi(null); location.reload(); };

/* Segarkan data dari server (kalau pengurus lain baru mengisi dari perangkat lain) */
async function segarkan() {
  if (!ONLINE || !sesi || antri.size || sibuk || $("app").hidden) return;
  if (document.activeElement && document.activeElement.matches("input,select")) return;
  try { await muatServer(); if (!antri.size) { gambar(); status("Tersimpan di server · " + jam()); } } catch (e) {}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) segarkan(); });
setInterval(() => { if (!document.hidden) segarkan(); }, 45000);

/* ---- Tampilan ---- */
function gambar() {
  document.querySelectorAll("#mode button").forEach(b => b.classList.toggle("on", b.dataset.m == mode));
  $("ctl").innerHTML = mode == "rekap" ? "" :
    `<div class="mg"><button data-sb="-7" aria-label="Sabtu sebelumnya">&lsaquo;</button><div><small>Hari Sabtu</small><b>${tglPendek(sab)}</b></div><button data-sb="7" aria-label="Sabtu berikutnya">&rsaquo;</button></div><button class="btn kecil ghost" data-sb="0">Sabtu terakhir</button>`;
  ring(); isi();
}
function ring() {
  const el = $("ring"); el.hidden = mode != "absen"; if (mode != "absen") return;
  const c = { H: 0, I: 0, A: 0 }; let n = 0, tk = 0;
  ANG.forEach(a => daftar(a).forEach(m => { n++; const x = rec(a)[m.id]; if (x) { c[x.s]++; if (x.s == "I" && !(x.k || "").trim()) tk++; } }));
  el.innerHTML = [["H", c.H, "Hadir"], ["I", c.I, "Izin"], ["A", c.A, "Tidak hadir"], ["B", n - c.H - c.I - c.A, "Belum diisi"]].map(x => `<div class="${x[0]}"><b>${x[1]}</b><span>${x[2]}</span></div>`).join("") + (tk ? `<p class="warn">${tk} izin belum ada keterangan. Isi keterangannya.</p>` : "");
}
function hitung(a, id) {
  const o = { H: 0, I: 0, A: 0 };
  Object.values(db.absen[a] || {}).forEach(d => { const x = d[id]; if (x) o[x.s]++; });
  const n = o.H + o.I + o.A; o.p = n ? Math.round(o.H / n * 100) : 0;
  o.lunas = Object.values(db.kas[a] || {}).filter(w => w[id]).length;
  o.tunggak = Math.max(0, weeks(a).length - o.lunas) * K;
  return o;
}
function isi() {
  const el = $("isi"), av = m => `<span class="av">${esc(m.nama[0])}</span>`, pem = (a, t) => `<h3 class="pem" id="ang-${a}"><b>Angkatan ${a}</b><span>${t}</span></h3>`;
  if (mode == "absen") {
    el.innerHTML = ANG.map(a => { const ls = daftar(a), r = rec(a);
      return pem(a, ls.length + " anggota") + '<div class="daftar">' + ls.map((m, i) => {
        const x = r[m.id] || {}, s = x.s || "";
        return `<div class="r ${s}" data-a="${a}" data-id="${esc(m.id)}">${av(m)}<span class="n"><span class="no">${i + 1}</span>${esc(m.nama)}</span>
<div class="seg">${["H", "I", "A"].map(k => `<button data-s="${k}" class="${s == k ? "on " + k : ""}">${LBL[k]}</button>`).join("")}</div>${m.t ? '<button class="x" data-del aria-label="Hapus anggota">&times;</button>' : ""}
${s == "I" ? `<input class="ket${(x.k || "").trim() ? "" : " kosong"}" data-ket placeholder="Keterangan izin (wajib diisi): sakit, acara keluarga, dll" value="${esc(x.k || "")}">` : ""}</div>`;
      }).join("") + "</div>"; }).join("") + tambahForm();
  } else if (mode == "kas") {
    let n = 0; const per = [];
    el.innerHTML = ANG.map(a => { const ls = daftar(a), w = kasA(a), j = ls.filter(m => w[m.id]).length; n += j; if (j) per.push(`Angkatan ${a}: ${rp(j * K)}`);
      return pem(a, ls.length + " anggota") + '<div class="daftar">' + ls.map((m, i) => { const l = !!w[m.id];
        return `<div class="r ${l ? "H" : ""}" data-a="${a}" data-id="${esc(m.id)}">${av(m)}<span class="n"><span class="no">${i + 1}</span>${esc(m.nama)}</span><button class="kasbtn${l ? " on" : ""}" data-kas>${l ? "✓ Lunas" : "Bayar"} ${rp(K)}</button></div>`; }).join("") + "</div>"; }).join("") +
      (n ? `<div class="total"><div><small>Total kas Sabtu, ${tglPendek(sab)}</small><b>${rp(n * K)}</b></div><span>${n} orang sudah bayar<br>${per.join(" · ")}</span></div>` : "");
  } else {
    el.innerHTML = '<div class="tabel-wrap"><table><tr><th>Nama</th><th>Hadir</th><th>Izin</th><th>Tidak hadir</th><th>% Hadir</th><th>Kas lunas</th><th>Tunggakan</th></tr>' +
      ANG.map(a => `<tr class="pem"><td colspan="7">Angkatan ${a} · ${Object.keys(db.absen[a] || {}).length} Sabtu latihan · ${weeks(a).length} Sabtu tercatat</td></tr>` +
        daftar(a).map(m => { const o = hitung(a, m.id); return `<tr><td>${esc(m.nama)}</td><td>${o.H}</td><td>${o.I}</td><td>${o.A}</td><td>${o.p}%</td><td>${o.lunas}x</td><td class="${o.tunggak ? "tg" : ""}">${rp(o.tunggak)}</td></tr>`; }).join("")).join("") + "</table></div>";
  }
}
const tambahForm = () => `<form class="tambah" id="fTambah"><select id="angBaru" aria-label="Angkatan">${ANG.map(a => `<option value="${a}">Angkatan ${a}</option>`).join("")}</select><input id="nmBaru" placeholder="Tambah anggota baru" aria-label="Nama anggota baru"><button class="btn kecil" type="submit">Tambah</button></form>`;

/* ---- Interaksi ---- */
$("mode").onclick = e => { const b = e.target.closest("[data-m]"); if (b) { mode = b.dataset.m; gambar(); } };
$("ctl").onclick = e => {
  const b = e.target.closest("[data-sb]");
  if (b) { sab = b.dataset.sb == "0" ? sabtu(hariIni()) : geserHari(sab, +b.dataset.sb); gambar(); }
};
$("isi").onclick = e => {
  const row = e.target.closest(".r"); if (!row) return; const a = row.dataset.a, id = row.dataset.id;
  const b = e.target.closest("[data-s]");
  if (b) {
    const x = rec(a)[id] || {}, baru = x.s == b.dataset.s ? "" : b.dataset.s;   /* klik lagi = batal */
    setAbsen(a, id, baru, x.k); gambar();
    if (baru == "I") { const i = document.querySelector(`[data-a="${a}"][data-id="${CSS.escape(id)}"] [data-ket]`); i && i.focus(); }
  }
  if (e.target.closest("[data-kas]")) { setKas(a, id); gambar(); }
  if (e.target.closest("[data-del]")) {
    const m = daftar(a).find(x => x.id == id);
    if (confirm(`Hapus ${m.nama} dari daftar?`)) { db.tambahan[a] = db.tambahan[a].filter(x => x.id != id); if (ONLINE) kirim("tambahan", { id }, null); simpan(); gambar(); }
  }
};
$("isi").oninput = e => {
  if (!e.target.matches("[data-ket]")) return; const row = e.target.closest(".r");
  setAbsen(row.dataset.a, row.dataset.id, "I", e.target.value);
  e.target.classList.toggle("kosong", !e.target.value.trim()); ring();
};
$("isi").onsubmit = e => {
  e.preventDefault(); const n = $("nmBaru").value.trim().toUpperCase(), a = $("angBaru").value; if (!n) return;
  const m = { id: a + "-t" + Date.now(), nama: n }; (db.tambahan[a] = db.tambahan[a] || []).push(m); if (ONLINE) kirim("tambahan", { id: m.id }, { id: m.id, angkatan: a, nama: n }); simpan(); gambar();
};

/* ---- Excel: satu lembar Absensi, satu lembar Kas, angkatan dipisah baris judul ---- */
const semuaSabtu = (...jenis) => [...new Set(ANG.flatMap(a => jenis.flatMap(j => Object.keys(db[j][a] || {}))))].sort();
function lembarAbsen() {
  const tg = semuaSabtu("absen"), rows = [["No", "Nama", ...tg.map(tglPendek), "Hadir", "Izin", "Tidak hadir", "% Hadir"]];
  ANG.forEach(a => {
    if (rows.length > 1) rows.push([]); rows.push(["", "ANGKATAN " + a]);
    daftar(a).forEach((m, i) => {
      const c = { H: 0, I: 0, A: 0 };
      const sel = tg.map(d => { const x = ((db.absen[a] || {})[d] || {})[m.id]; if (!x) return ""; c[x.s]++; return x.s == "I" ? "Izin" + (x.k ? " - " + x.k : "") : LBL[x.s]; });
      const n = c.H + c.I + c.A; rows.push([i + 1, m.nama, ...sel, c.H, c.I, c.A, n ? Math.round(c.H / n * 100) + "%" : ""]);
    });
  });
  return rows;
}
function lembarKas() {
  const w = semuaSabtu("kas", "absen"), rows = [["No", "Nama", ...w.map(tglPendek), "Sabtu lunas", "Total dibayar (Rp)", "Tunggakan (Rp)"]], semua = w.map(() => 0);
  ANG.forEach(a => {
    if (rows.length > 1) rows.push([]); rows.push(["", "ANGKATAN " + a]);
    const sum = w.map(() => 0); let tot = 0;
    daftar(a).forEach((m, i) => {
      let p = 0; const sel = w.map((x, j) => kasA(a, x)[m.id] ? (p++, sum[j] += K, "Lunas") : "");
      tot += p * K; rows.push([i + 1, m.nama, ...sel, p, p * K, (weeks(a).length - p) * K]);
    });
    sum.forEach((v, j) => semua[j] += v);
    rows.push(["", "TOTAL ANGKATAN " + a + " (Rp)", ...sum, "", tot, ""]);
  });
  rows.push([], ["", "TOTAL SEMUA ANGKATAN (Rp)", ...semua, "", semua.reduce((x, y) => x + y, 0), ""]);
  return rows;
}
function buatBuku() {
  const wb = XLSX.utils.book_new();
  [["Absensi", lembarAbsen()], ["Kas", lembarKas()]].forEach(([nama, rows]) => {
    const ws = XLSX.utils.aoa_to_sheet(rows); ws["!cols"] = rows[0].map((_, i) => ({ wch: i == 0 ? 6 : i == 1 ? 34 : 18 })); XLSX.utils.book_append_sheet(wb, ws, nama);
  });
  return wb;
}
function unduh(blob, nama) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
$("bExcel").onclick = async () => { if (ONLINE) { try { if (antri.size) await kosongkan(); await muatServer(); } catch (e) { if (!confirm("Tidak bisa mengambil data terbaru dari server. Tetap unduh data yang sedang tampil?")) return; } } try { XLSX.writeFile(buatBuku(), "absensi-kas-paskibra-" + hariIni() + ".xlsx"); } catch (e) { alert("Excel gagal dibuat: " + e.message); } };

/* ---- Cadangan (untuk memindahkan data ke perangkat lain) ---- */
$("bCadang").onclick = () => unduh(new Blob([JSON.stringify(db)], { type: "application/json" }), "cadangan-absensi-" + hariIni() + ".json");
$("bPulih").onclick = () => $("fPulih").click();
$("fPulih").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (!d.absen || !d.kas) throw 0;
    if (!confirm(ONLINE ? "Isi file cadangan akan DIGABUNGKAN ke data di server. Lanjutkan?" : "Data di browser ini akan diganti dengan isi file cadangan. Lanjutkan?")) return;
    if (ONLINE) {
      Object.entries(d.absen).forEach(([a, w]) => Object.entries(w).forEach(([t, o]) => Object.entries(o).forEach(([id, x]) => kirim("absen", { angkatan: a, tanggal: t, anggota_id: id }, { angkatan: a, tanggal: t, anggota_id: id, status: x.s, keterangan: x.k || "" }))));
      Object.entries(d.kas).forEach(([a, w]) => Object.entries(w).forEach(([t, o]) => Object.keys(o).forEach(id => kirim("kas", { angkatan: a, tanggal: t, anggota_id: id }, { angkatan: a, tanggal: t, anggota_id: id }))));
      Object.entries(d.tambahan || {}).forEach(([a, l]) => l.forEach(m => kirim("tambahan", { id: m.id }, { id: m.id, angkatan: a, nama: m.nama })));
      await kosongkan(); await muatServer(); gambar(); return;
    }
    db = Object.assign({ absen: {}, kas: {}, tambahan: {} }, d); simpan(); gambar();
  } catch (x) { alert("File cadangan tidak valid."); }
};

/* ---- Mulai (harus paling bawah, setelah semua fungsi & konstanta siap) ---- */
if (ONLINE ? !!sesi : sessionStorage.getItem("masuk") === "1") masuk(); else $("gerbang").hidden = false;
