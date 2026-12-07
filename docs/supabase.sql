-- Web Şampiyonlar Ligi: genel sıralama tablosu.
-- Supabase > SQL Editor'e yapıştırıp bir kez "Run" de. Tekrar çalıştırmak zararsızdır.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.oyuncular (
  id          uuid primary key default gen_random_uuid(),
  gizli_ozet  text not null unique,                 -- tarayıcıdaki gizli kimliğin SHA-256 özeti
  ad          text not null check (char_length(ad) between 1 and 20),
  kupa        integer not null default 0 check (kupa between 0 and 1000000),
  galibiyet   integer not null default 0 check (galibiyet >= 0),
  maglubiyet  integer not null default 0 check (maglubiyet >= 0),
  guncellendi timestamptz not null default now()
);

-- Tabloya doğrudan erişim kapalı: politika yok, yalnızca aşağıdaki iki fonksiyon kullanılabilir.
alter table public.oyuncular enable row level security;
revoke all on public.oyuncular from anon, authenticated;

-- Oyuncu kendi satırını yazar; satır gizli kimliğin özetiyle bulunur.
create or replace function public.skor_kaydet(
  p_gizli text, p_ad text, p_kupa integer, p_galibiyet integer, p_maglubiyet integer
) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_gizli is null or char_length(p_gizli) not between 20 and 200 then
    raise exception 'gecersiz kimlik';
  end if;
  insert into oyuncular (gizli_ozet, ad, kupa, galibiyet, maglubiyet)
  values (encode(digest(p_gizli, 'sha256'), 'hex'), left(btrim(p_ad), 20), p_kupa, p_galibiyet, p_maglubiyet)
  on conflict (gizli_ozet) do update
    set ad = excluded.ad, kupa = excluded.kupa, galibiyet = excluded.galibiyet,
        maglubiyet = excluded.maglubiyet, guncellendi = now();
end $$;

-- İlk 100 oyuncu; "ben" isteyen oyuncunun kendi satırını işaretler.
create or replace function public.siralama_getir(p_gizli text default null)
returns table (ad text, kupa integer, galibiyet integer, maglubiyet integer, ben boolean)
language sql stable security definer set search_path = public, extensions as $$
  select o.ad, o.kupa, o.galibiyet, o.maglubiyet,
         coalesce(o.gizli_ozet = encode(digest(p_gizli, 'sha256'), 'hex'), false)
  from oyuncular o
  order by o.kupa desc, o.guncellendi asc
  limit 100
$$;

revoke all on function public.skor_kaydet(text, text, integer, integer, integer) from public;
revoke all on function public.siralama_getir(text) from public;
grant execute on function public.skor_kaydet(text, text, integer, integer, integer) to anon, authenticated;
grant execute on function public.siralama_getir(text) to anon, authenticated;
