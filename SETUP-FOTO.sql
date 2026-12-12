-- Jalankan sekali di Supabase: SQL Editor > New query > hapus isi lama > tempel semua > Run

-- 1. Tempat penyimpanan foto (publik untuk dilihat, maks 3 MB per foto, hanya JPG/PNG/WEBP)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foto', 'foto', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Siapa saja boleh mengirim file ke bucket foto; hanya pengurus (login) yang boleh menghapus
create policy "foto kirim semua" on storage.objects for insert to anon, authenticated with check (bucket_id = 'foto');
create policy "foto hapus pengurus" on storage.objects for delete to authenticated using (bucket_id = 'foto');

-- 2. Daftar foto (status: menunggu = belum disetujui, tampil = terlihat semua orang)
create table if not exists foto_publik (
  id bigint generated always as identity primary key,
  grup text not null,
  path text not null,
  status text not null default 'menunggu' check (status in ('menunggu','tampil')),
  dibuat timestamptz not null default now()
);
alter table foto_publik enable row level security;

create policy "semua lihat yang disetujui" on foto_publik for select to anon, authenticated using (status = 'tampil');
create policy "semua boleh kirim (menunggu)" on foto_publik for insert to anon, authenticated
  with check (status = 'menunggu' and grup not like 'ketua:%');
create policy "pengurus kelola semua" on foto_publik for all to authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert on public.foto_publik to anon;
grant select, insert, update, delete on public.foto_publik to authenticated;
