-- =====================================================================
-- Profiles gain the account email so the User and Account Management
-- module can show who each person is.
-- =====================================================================

alter table public.profiles add column if not exists email text;

-- fill in accounts that already exist
update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id
  and p.email is null;

-- keep the signup helper writing the email too
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'author')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

-- the account-creating roles need this helper; nobody else does
revoke execute on function public.handle_new_user () from public, anon, authenticated;
grant execute on function public.handle_new_user () to supabase_auth_admin;
grant execute on function public.handle_new_user () to supabase_admin;
grant execute on function public.handle_new_user () to postgres;
grant execute on function public.handle_new_user () to service_role;