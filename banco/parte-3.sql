-- PARTE 3: permite que cada leitor apague a propria conta pelo site.
-- Cole no SQL Editor do Supabase e execute uma vez.
create function public.apagar_minha_conta() returns void
language sql security definer set search_path = '' as
$$ delete from auth.users where id = (select auth.uid()) $$;
revoke execute on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;
