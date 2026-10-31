-- =====================================================================
-- Security remediation: no SECURITY DEFINER function remains callable
-- from anon or authenticated. Role checks move inline into policies.
-- =====================================================================

-- ---------------------- drop policies that called the helpers ----------------------
drop policy if exists "profiles_select" on public.profiles;

drop policy if exists "user_roles_select" on public.user_roles;
drop policy if exists "user_roles_insert_admin" on public.user_roles;
drop policy if exists "user_roles_update_admin" on public.user_roles;
drop policy if exists "user_roles_delete_admin" on public.user_roles;

drop policy if exists "books_insert_staff" on public.books;
drop policy if exists "books_update_staff" on public.books;
drop policy if exists "books_delete_admin" on public.books;

drop policy if exists "manuscripts_select" on public.manuscripts;
drop policy if exists "manuscripts_update" on public.manuscripts;
drop policy if exists "manuscripts_delete" on public.manuscripts;

drop policy if exists "manuscript_reviews_select" on public.manuscript_reviews;
drop policy if exists "manuscript_reviews_insert_editor" on public.manuscript_reviews;
drop policy if exists "manuscript_reviews_update" on public.manuscript_reviews;
drop policy if exists "manuscript_reviews_delete_admin" on public.manuscript_reviews;

drop policy if exists "contracts_select" on public.contracts;
drop policy if exists "contracts_insert_editor" on public.contracts;
drop policy if exists "contracts_update_editor" on public.contracts;
drop policy if exists "contracts_delete_admin" on public.contracts;

drop policy if exists "royalties_select" on public.royalties;
drop policy if exists "royalties_insert_editor" on public.royalties;
drop policy if exists "royalties_update_editor" on public.royalties;
drop policy if exists "royalties_delete_admin" on public.royalties;

drop policy if exists "notifications_insert" on public.notifications;

drop policy if exists "sales_records_select_staff" on public.sales_records;
drop policy if exists "sales_records_insert_staff" on public.sales_records;
drop policy if exists "sales_records_update_staff" on public.sales_records;
drop policy if exists "sales_records_delete_admin" on public.sales_records;

-- ---------------------- roles table becomes view-own-rows-only ----------------------
revoke insert, update, delete on public.user_roles from authenticated;

create policy "user_roles_select_own" on public.user_roles
  for select to authenticated
  using (user_id = auth.uid());

-- ---------------------- profiles ----------------------
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

-- ---------------------- books ----------------------
create policy "books_insert_staff" on public.books
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor', 'production')
    )
  );

create policy "books_update_staff" on public.books
  for update to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor', 'production')
    )
  )
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor', 'production')
    )
  );

create policy "books_delete_admin" on public.books
  for delete to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role = 'admin'
    )
  );

-- ---------------------- manuscripts ----------------------
create policy "manuscripts_select" on public.manuscripts
  for select to authenticated
  using (
    author_id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

create policy "manuscripts_update" on public.manuscripts
  for update to authenticated
  using (
    author_id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  )
  with check (
    author_id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

create policy "manuscripts_delete" on public.manuscripts
  for delete to authenticated
  using (
    author_id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role = 'admin'
    )
  );

-- ---------------------- manuscript reviews ----------------------
create policy "manuscript_reviews_select" on public.manuscript_reviews
  for select to authenticated
  using (
    reviewer_id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
    or exists (
      select 1
      from public.manuscripts m
      where m.id = manuscript_reviews.manuscript_id
        and m.author_id = auth.uid()
    )
  );

create policy "manuscript_reviews_insert_editor" on public.manuscript_reviews
  for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

create policy "manuscript_reviews_update" on public.manuscript_reviews
  for update to authenticated
  using (
    reviewer_id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  )
  with check (
    reviewer_id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

create policy "manuscript_reviews_delete_admin" on public.manuscript_reviews
  for delete to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role = 'admin'
    )
  );

-- ---------------------- contracts ----------------------
create policy "contracts_select" on public.contracts
  for select to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
    or exists (
      select 1
      from public.manuscripts m
      where m.book_id = contracts.book_id
        and m.author_id = auth.uid()
    )
  );

create policy "contracts_insert_editor" on public.contracts
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

create policy "contracts_update_editor" on public.contracts
  for update to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  )
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

create policy "contracts_delete_admin" on public.contracts
  for delete to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role = 'admin'
    )
  );

-- ---------------------- royalties ----------------------
create policy "royalties_select" on public.royalties
  for select to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
    or exists (
      select 1
      from public.contracts c
      join public.manuscripts m on m.book_id = c.book_id
      where c.id = royalties.contract_id
        and m.author_id = auth.uid()
    )
  );

create policy "royalties_insert_editor" on public.royalties
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

create policy "royalties_update_editor" on public.royalties
  for update to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  )
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor')
    )
  );

create policy "royalties_delete_admin" on public.royalties
  for delete to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role = 'admin'
    )
  );

-- ---------------------- notifications ----------------------
create policy "notifications_insert" on public.notifications
  for insert to authenticated
  with check (
    user_id = auth.uid()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor', 'production')
    )
  );

-- ---------------------- sales records ----------------------
create policy "sales_records_select_staff" on public.sales_records
  for select to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor', 'production')
    )
  );

create policy "sales_records_insert_staff" on public.sales_records
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor', 'production')
    )
  );

create policy "sales_records_update_staff" on public.sales_records
  for update to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor', 'production')
    )
  )
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('admin', 'editor', 'production')
    )
  );

create policy "sales_records_delete_admin" on public.sales_records
  for delete to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role = 'admin'
    )
  );

-- ---------------------- remove the helper functions ----------------------
drop function if exists public.has_role (uuid, public.app_role);
drop function if exists public.is_staff ();
drop function if exists public.is_book_author (uuid);
drop function if exists public.is_manuscript_author (uuid);
drop function if exists public.is_contract_author (uuid);

-- ---------------------- signup helper: no external calls ----------------------
revoke execute on function public.handle_new_user () from anon, authenticated;

-- ---------------------- keep signup working for the auth service ----------------------
grant execute on function public.handle_new_user () to supabase_auth_admin;