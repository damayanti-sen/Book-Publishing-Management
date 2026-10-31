-- =====================================================================
-- Final security step: the signup trigger helper is no longer callable
-- through the general PUBLIC permission. It is handed only to the roles
-- that actually create accounts.
-- =====================================================================

-- keep the account-creating roles working first
grant execute on function public.handle_new_user () to supabase_auth_admin;
grant execute on function public.handle_new_user () to supabase_admin;
grant execute on function public.handle_new_user () to postgres;
grant execute on function public.handle_new_user () to service_role;

-- then withdraw the blanket permission
revoke execute on function public.handle_new_user () from public, anon, authenticated;