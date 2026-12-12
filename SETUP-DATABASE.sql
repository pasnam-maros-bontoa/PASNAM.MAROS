-- Jalankan sekali di Supabase: menu SQL Editor > New query > tempel semua > Run

create table if not exists absen (
  angkatan text not null, tanggal date not null, anggota_id text not null,
  status text not null check (status in ('H','I','A')), keterangan text default '',
  primary key (angkatan, tanggal, anggota_id)
);
create table if not exists kas (
  angkatan text not null, tanggal date not null, anggota_id text not null,
  primary key (angkatan, tanggal, anggota_id)
);
create table if not exists tambahan (
  id text primary key, angkatan text not null, nama text not null
);

-- Hanya pengurus yang sudah login yang boleh membaca/menulis. Pengunjung biasa tidak bisa apa-apa.
alter table absen enable row level security;
alter table kas enable row level security;
alter table tambahan enable row level security;
create policy "pengurus absen" on absen for all to authenticated using (true) with check (true);
create policy "pengurus kas" on kas for all to authenticated using (true) with check (true);
create policy "pengurus tambahan" on tambahan for all to authenticated using (true) with check (true);
