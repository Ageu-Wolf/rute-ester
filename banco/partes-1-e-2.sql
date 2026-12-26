-- Banco de dados do site Pastora Rute Ester (Supabase)
-- PARTE 1: cole tudo ate a linha "FIM DA PARTE 1" no SQL Editor e execute uma vez.

-- 1. Tabelas
create table public.devocionais (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  tema text not null,
  versiculo text,
  referencia text,
  reflexao text not null,
  imagem_url text,
  audio_url text,
  video_url text check (video_url is null or video_url ~* '^https://((www|m)\.)?(youtube\.com|youtu\.be)/'),
  publica_em date not null,
  criado_em timestamptz not null default now()
);
create index on public.devocionais (publica_em desc, criado_em desc);

create table public.autoras (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.leitores (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  aceita_email boolean not null default false,
  criado_em timestamptz not null default now()
);

-- 2. Funcoes usadas pelas regras
create function public.hoje_br() returns date
language sql stable set search_path = '' as
$$ select (now() at time zone 'America/Sao_Paulo')::date $$;

create function public.eh_autora() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.autoras where user_id = (select auth.uid())) $$;

create function public.id_do_dia() returns uuid
language sql stable security definer set search_path = '' as
$$ select id from public.devocionais where publica_em <= public.hoje_br()
   order by publica_em desc, criado_em desc limit 1 $$;

-- Lista so titulo, tema e data, para o visitante ver o que existe
create function public.lista_titulos()
returns table (id uuid, titulo text, tema text, publica_em date)
language sql stable security definer set search_path = '' as
$$ select d.id, d.titulo, d.tema, d.publica_em from public.devocionais d
   where d.publica_em <= public.hoje_br()
   order by d.publica_em desc, d.criado_em desc $$;

-- 3. Protecao: sem regra que permita, ninguem acessa
alter table public.devocionais enable row level security;
alter table public.autoras enable row level security;
alter table public.leitores enable row level security;

revoke all on public.devocionais, public.autoras, public.leitores from anon, authenticated;
grant select on public.devocionais to anon, authenticated;
grant insert, update, delete on public.devocionais to authenticated;
grant select, insert, update, delete on public.leitores to authenticated;
grant execute on function public.hoje_br(), public.eh_autora(), public.id_do_dia(), public.lista_titulos() to anon, authenticated;

-- 4. Regras
create policy "visitante le o do dia" on public.devocionais
  for select to anon using (id = (select public.id_do_dia()));
create policy "cadastrado le os publicados" on public.devocionais
  for select to authenticated using (publica_em <= (select public.hoje_br()) or (select public.eh_autora()));
create policy "autora cria" on public.devocionais
  for insert to authenticated with check ((select public.eh_autora()));
create policy "autora edita" on public.devocionais
  for update to authenticated using ((select public.eh_autora())) with check ((select public.eh_autora()));
create policy "autora apaga" on public.devocionais
  for delete to authenticated using ((select public.eh_autora()));
create policy "cada leitor cuida do proprio cadastro" on public.leitores
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 5. Pasta para fotos e audios: quem tem o link abre, so a autora envia
insert into storage.buckets (id, name, public) values ('midia', 'midia', true);
create policy "autora gerencia midia" on storage.objects
  for all to authenticated
  using (bucket_id = 'midia' and (select public.eh_autora()))
  with check (bucket_id = 'midia' and (select public.eh_autora()));
-- FIM DA PARTE 1

-- PARTE 2: execute so depois que a pastora criar a conta dela.
-- Troque o e-mail abaixo pelo e-mail do cadastro. O resultado deve mostrar 1 linha.
insert into public.autoras (user_id)
select id from auth.users where email = 'EMAIL_DA_PASTORA'
returning user_id;
