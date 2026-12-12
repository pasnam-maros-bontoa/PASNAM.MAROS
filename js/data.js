/* =====================================================
   FILE INI = TEMPAT MENGGANTI ISI WEBSITE
   Semua yang perlu kamu ubah ada di sini.
   Tidak perlu menyentuh file lain.
   Aturan: tulis di antara tanda kutip "...", dan beri koma (,) di antara item.
   ===================================================== */


/* ---------- 0. TOMBOL UPLOAD FOTO ----------
   true  = muncul tombol "Tambah foto" (foto dipilih dari HP/laptop, disimpan di browser yang dipakai)
   false = tombol upload disembunyikan (cocok kalau website sudah dipublikasikan untuk umum) */
const izinkanUpload = true;


/* ---------- 0b. PORTAL PENGURUS (absensi.html) ----------
   akunPengurus   : username & password untuk masuk portal. Ganti di sini kapan saja.
   uangKasPerMinggu : nominal kas per anggota per minggu (rupiah).
   anggota        : daftar nama tiap angkatan. Nama BARU tambahkan di AKHIR daftar
                    (jangan mengubah urutan, karena riwayat absen mengikuti urutan). */
/* SERVER DATA (Supabase). Isi dua baris ini supaya data absensi & kas tersimpan di server
   dan sama di semua perangkat. Cara mendapatkannya: lihat file PANDUAN-HOSTING.txt.
   Kalau dikosongkan, data hanya disimpan di browser masing-masing (mode lama). */
const supabaseUrl = "https://padpgjgxchsjyjtqkudi.supabase.co";   // contoh: "https://abcdxyz.supabase.co"
const supabaseKey = "sb_publishable_EJPFA_jLqeL_8IMV7kOVJw_zhfr-rRS";   // "anon public key" dari Supabase (aman dipublikasikan)

/* Akun di bawah HANYA dipakai kalau Supabase di atas dikosongkan. Kalau Supabase aktif, login pakai akun yang dibuat di Supabase. */
const akunPengurus = { username: "pasnam", password: "pasnamjaya" };
const uangKasPerMinggu = 5000;
const anggota = {
  "13": ["MULIATI","RINI ASTRIANI","WARDA","FIRDAUS","RASYID ABDUL FATTAH","MUH RIFKI","WAHYU ALAMSYAH ZULFAKAR","MUH RISAL APRILLA","JUMAING","NUR WANA","RAHMAWATI PUTRY","A AMIRA FAIZAH IMRAN","YUSNIATI","ANITA","KIRANA AL QUR'ANI","NURUL HUDAYANI RAHMATULLAH"],
  "14": ["SALSABILLAH","ISMAUL HUSNA","ZAHRA RAMADANI","NUR ALFI PADILAH","NUR RIZKA RAMADHANI","NUR SAKINA","PURWANTI","PUSPITA","MAYA SARI","WILDA M","SUNARTI","ABDUL HAYYIB","INDRA SAPUTRA S","NUR ALAMSYAH","FAJAR"],
  "15": ["AQIKAH ADELIA B","SATRIANA","A. HANISAH","MUFTI KHATUR RESKI","SAYYIDAH KHADIJAH","ANISA PAKANAN","FIRA RAMADHANI","PUTRI ANNISA SAKILA","MUH. ADE FARHAN","NUR FADILAH","SRI ASMIRA RAMADHANI","SATRIANI","JUMRIANI","MUH KHAIRUL AZHAR","TSABITA FITRAH MAULINA B","MUH ARHAM","SALMAH","AQILAH ARMAYANTI","MUH FADHIL BURJA","M FARHAN DWIPAYANA KHUSRY","MUH MALIKUL IKHZAN HUAIDIT","YUSRIL IQZAL","HIJRIANA","SARAH ANDRIANI","ST. AISYAH NURHIDAYA","SINAR ADELIA","IFTINAH FAFIFAH BILQIS","MUH AQIL RAMADHAN","NASRUL","DAVIUL MUSLIMIN"]
};


/* ---------- 1. TANGGAL BERDIRI ----------
   Dipakai untuk tulisan "Berdiri ..." dan hitungan umur Paskibra. */
const berdiri = { tahun: 2012, bulan: 10, hari: 9 };   // 9 Oktober 2012


/* ---------- 2. DAFTAR LOMBA ----------
   Satu blok { ... } = satu lomba. Klik lomba di website = pindah ke halaman lomba itu.
   - id      : nama singkat untuk link (huruf kecil dan tanda minus saja, tidak boleh sama)
   - nama    : nama lomba yang tampil
   - tempat  : lokasi lomba
   - tanggal : tanggal / tahun lomba
   - cerita  : cerita singkat tentang lomba
   - foto    : foto yang ikut tersimpan permanen di website. Cukup tulis nama file-nya.
               Contoh: foto: ["foto/selaras-1.jpg", "foto/selaras-2.jpg"]
               Boleh dikosongkan [] kalau fotonya mau di-upload lewat tombol "Tambah foto"
               di halaman lomba itu.
   Foto pertama otomatis jadi sampul kartu lomba.
   MENAMBAH lomba: salin satu blok { ... } lalu beri koma di antara blok. */
const lomba = [
  {
    id: "selaras-chapter-i",
    nama: "SELARAS CHAPTER I",
    tempat: "-",
    tanggal: "2025",
    cerita: "Mendapatkan Juara Umum 1 dan Mendapatkan Piala Bergilir",
    foto: []
  },
  {
    id: "piala-panglima-tni",
    nama: "PIALA PANGLIMA TNI",
    tempat: "Sarang Petarung Jala Durga Jaya",
    tanggal: "2026",
    cerita: "Memperoleh Juara Umum 1 dan Mendapatkan Danton Terbaik",
    foto: []
  },
  {
    id: "glkk-2025",
    nama: "GLKK",
    tempat: "-",
    tanggal: "2025",
    cerita: "Mendapatkan Juara 2",
    foto: []
  },
  {
    id: "glkk-2026",
    nama: "GLKK",
    tempat: "-",
    tanggal: "2026",
    cerita: "Mendapatkan Juara 3",
    foto: []
  },
  {
    id: "lgji",
    nama: "LGJI",
    tempat: "-",
    tanggal: "-",
    cerita: "Cerita lomba ini belum diisi.",
    foto: []
  },
  {
    id: "kibar",
    nama: "KIBAR",
    tempat: "-",
    tanggal: "Juni 2026",
    cerita: "Mendapatkan Juara 2",
    foto: []
  }
];


/* ---------- 3. FOTO KENANGAN BEBAS ----------
   Foto apa saja, tidak perlu judul atau keterangan. Cukup tulis nama file-nya.
   Contoh: ["foto/latihan-1.jpg", "foto/tawa.jpg", "foto/upacara.jpg"]
   Boleh dikosongkan [] kalau mau upload lewat tombol "Tambah foto". */
const fotoBebas = [];


/* ---------- 4. KETUA PASKIBRA (Angkatan I sampai XV) ----------
   Urutkan dari angkatan pertama sampai sekarang. Ketua paling akhir otomatis diberi tanda "Ketua sekarang".
   - angkatan : contoh "Angkatan I"  (jangan diubah-ubah kalau foto sudah di-upload, karena dipakai sebagai penanda)
   - nama     : nama ketua
   - masa     : masa jabatan, contoh "2012–2013"
   - foto     : foto permanen, contoh "foto/ketua-1.jpg" (boleh "" kalau fotonya mau di-upload lewat tombol di kartu) */
const ketua = [
  { angkatan: "Angkatan I", nama: "Yanti", masa: "2012–2013", foto: "fotoketua-1.jpeg" },
  { angkatan: "Angkatan II", nama: "Sayyed Muh Arya Salvalera", masa: "2013–2014", foto: "fotoketua-2.jpeg" },
  { angkatan: "Angkatan III", nama: "Sayyed Abdul Karim", masa: "2014–2015", foto: "fotoketua-3.jpeg" },
  { angkatan: "Angkatan IV", nama: "Muh. Rizal Muchtar", masa: "2015–2016", foto: "fotoketua-4.jpeg" },
  { angkatan: "Angkatan V", nama: "Saenal Hamidin", masa: "2016–2017", foto: "fotoketua-5.jpeg" },
  { angkatan: "Angkatan VI", nama: "Nurdyna Rianti", masa: "2017–2018", foto: "fotoketua-6.jpeg" },
  { angkatan: "Angkatan VII", nama: "Fajrul Islam Anwar", masa: "2018–2019", foto: "fotoketua-7.jpeg" },
  { angkatan: "Angkatan VIII", nama: "Putri Amelya Syarifuddin", masa: "2019–2020", foto: "fotoketua-8.jpeg" },
  { angkatan: "Angkatan IX", nama: "Hasriandi", masa: "2020–2021", foto: "fotoketua-9.jpeg" },
  { angkatan: "Angkatan X", nama: "Haikal", masa: "2021–2022", foto: "fotoketua-10.jpeg" },
  { angkatan: "Angkatan XI", nama: "Warda Yusria Rahma", masa: "2022–2024", foto: "fotoketua-11.jpeg" },
  { angkatan: "Angkatan XII", nama: "Adriansyah Akbar", masa: "2024–2025", foto: "fotoketua-12.jpeg" },
  { angkatan: "Angkatan XIII", nama: "Muliati", masa: "2025–2026", foto: "fotoketua-13.jpeg" },
  { angkatan: "Angkatan XIV", nama: "Indra Saputra S", masa: "2026–2027", foto: "fotoketua-14.jpeg" }
];


/* ---------- 5. MOTTO ----------
   Tiap kelompok [ ... ] muncul sebagai satu bait. Kelompok pertama tampil paling besar,
   kelompok terakhir tampil dengan angka "1" besar di belakangnya. */
const motto = [
  ["MOTTO PASKIBRA"],
  ["DISIPLIN ADALAH NAFASKU", "TIDAK ADA PASUKAN YANG TERLATIH", "HANYA PASUKAN YANG TERUS BERLATIH"],
  ["PASKIBRA TIDAK TAKUT SALAH", "PASKIBRA TIDAK TAKUT KALAH", "PASKIBRA TIDAK TAKUT JATUH", "PASKIBRA TIDAK TAKUT MATI"],
  ["TAKUT MATI JANGAN HIDUP", "TAKUT HIDUP MATI SEKALIAN"],
  ["KALAU ADA 1000 KAMI ADA 1", "JIKA ADA 100 KAMI TETAP 1", "JIKA ADA 10 KAMI YAKIN TETAP 1", "JIKA ADA 1 ITULAH KAMI PASKIBRA", "PASNAM JAYA JAYA JAYA"]
];
