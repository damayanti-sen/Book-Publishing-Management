-- =====================================================================
-- Book Publishing Management System - foundation schema
-- =====================================================================

-- ---------------------- enums ----------------------
create type public.app_role as enum ('admin', 'editor', 'author', 'production');
create type public.book_status as enum ('draft', 'in_production', 'published', 'out_of_print');
create type public.manuscript_status as enum ('submitted', 'under_review', 'revision_requested', 'accepted', 'rejected');
create type public.review_status as enum ('pending', 'in_progress', 'revision_requested', 'approved', 'declined');
create type public.contract_status as enum ('draft', 'active', 'expired', 'terminated');
create type public.royalty_status as enum ('pending', 'paid');
create type public.sales_channel as enum ('direct', 'retailer', 'wholesale', 'online');
create type public.notification_type as enum ('system', 'review', 'contract', 'royalty', 'production');

grant usage on schema public to anon, authenticated, service_role;

-- ---------------------- user master ----------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

alter table public.profiles enable row level security;

-- ---------------------- application roles ----------------------
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create index user_roles_user_id_idx on public.user_roles (user_id);

grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

alter table public.user_roles enable row level security;

-- ---------------------- book master ----------------------
create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  isbn text unique,
  language text not null default 'English',
  category text,
  description text,
  status public.book_status not null default 'draft',
  published_date date,
  stock_quantity integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index books_status_idx on public.books (status);

grant select, insert, update, delete on public.books to authenticated;
grant all on public.books to service_role;

alter table public.books enable row level security;

-- ---------------------- manuscript data ----------------------
create table public.manuscripts (
  id uuid primary key default gen_random_uuid(),
  book_id uuid references public.books (id) on delete set null,
  title text not null,
  author_id uuid not null references public.profiles (id) on delete cascade,
  synopsis text,
  file_path text,
  word_count integer,
  status public.manuscript_status not null default 'submitted',
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index manuscripts_author_idx on public.manuscripts (author_id);
create index manuscripts_book_idx on public.manuscripts (book_id);

grant select, insert, update, delete on public.manuscripts to authenticated;
grant all on public.manuscripts to service_role;

alter table public.manuscripts enable row level security;

-- ---------------------- review status ----------------------
create table public.manuscript_reviews (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  status public.review_status not null default 'pending',
  comments text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index manuscript_reviews_manuscript_idx on public.manuscript_reviews (manuscript_id);
create index manuscript_reviews_reviewer_idx on public.manuscript_reviews (reviewer_id);

grant select, insert, update, delete on public.manuscript_reviews to authenticated;
grant all on public.manuscript_reviews to service_role;

alter table public.manuscript_reviews enable row level security;

-- ---------------------- contract records ----------------------
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete restrict,
  contract_number text not null unique,
  contract_type text not null default 'Publishing agreement',
  status public.contract_status not null default 'draft',
  start_date date,
  end_date date,
  advance_amount numeric(12, 2) not null default 0,
  royalty_rate numeric(5, 2) not null default 0,
  signed_date date,
  file_path text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index contracts_book_idx on public.contracts (book_id);

grant select, insert, update, delete on public.contracts to authenticated;
grant all on public.contracts to service_role;

alter table public.contracts enable row level security;

-- ---------------------- royalty data ----------------------
create table public.royalties (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  book_id uuid references public.books (id) on delete set null,
  period text not null,
  units_sold integer not null default 0,
  gross_amount numeric(12, 2) not null default 0,
  royalty_amount numeric(12, 2) not null default 0,
  status public.royalty_status not null default 'pending',
  paid_date date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index royalties_contract_idx on public.royalties (contract_id);

grant select, insert, update, delete on public.royalties to authenticated;
grant all on public.royalties to service_role;

alter table public.royalties enable row level security;

-- ---------------------- notification data ----------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  message text not null default '',
  type public.notification_type not null default 'system',
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, is_read);

grant select, insert, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;

alter table public.notifications enable row level security;

-- ---------------------- sales records ----------------------
create table public.sales_records (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete restrict,
  sale_date date not null default current_date,
  channel public.sales_channel not null default 'direct',
  quantity integer not null default 1,
  unit_price numeric(10, 2) not null default 0,
  gross_amount numeric(12, 2) not null default 0,
  region text,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index sales_records_book_idx on public.sales_records (book_id);
create index sales_records_date_idx on public.sales_records (sale_date);

grant select, insert, update, delete on public.sales_records to authenticated;
grant all on public.sales_records to service_role;

alter table public.sales_records enable row level security;

-- =====================================================================
-- helper functions
-- =====================================================================
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
  )
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role(auth.uid(), 'admin')
      or public.has_role(auth.uid(), 'editor')
      or public.has_role(auth.uid(), 'production')
$$;

create or replace function public.is_book_author(_book_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.manuscripts m
    where m.book_id = _book_id
      and m.author_id = auth.uid()
  )
$$;

create or replace function public.is_manuscript_author(_manuscript_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.manuscripts m
    where m.id = _manuscript_id
      and m.author_id = auth.uid()
  )
$$;

create or replace function public.is_contract_author(_contract_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.contracts c
    join public.manuscripts m on m.book_id = c.book_id
    where c.id = _contract_id
      and m.author_id = auth.uid()
  )
$$;

grant execute on function public.has_role (uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_staff () to authenticated, service_role;
grant execute on function public.is_book_author (uuid) to authenticated, service_role;
grant execute on function public.is_manuscript_author (uuid) to authenticated, service_role;
grant execute on function public.is_contract_author (uuid) to authenticated, service_role;

-- ---------------------- updated_at maintenance ----------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.books
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.manuscripts
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.manuscript_reviews
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.contracts
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.royalties
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.notifications
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.sales_records
  for each row execute function public.set_updated_at();

-- ---------------------- new account bootstrap ----------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'author')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- row level security policies
-- =====================================================================

-- profiles
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  );

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- user_roles
create policy "user_roles_select" on public.user_roles
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
  );

create policy "user_roles_insert_admin" on public.user_roles
  for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));

create policy "user_roles_update_admin" on public.user_roles
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create policy "user_roles_delete_admin" on public.user_roles
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- books
create policy "books_select" on public.books
  for select to authenticated
  using (true);

create policy "books_insert_staff" on public.books
  for insert to authenticated
  with check (public.is_staff());

create policy "books_update_staff" on public.books
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "books_delete_admin" on public.books
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- manuscripts
create policy "manuscripts_select" on public.manuscripts
  for select to authenticated
  using (
    author_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  );

create policy "manuscripts_insert_own" on public.manuscripts
  for insert to authenticated
  with check (author_id = auth.uid());

create policy "manuscripts_update" on public.manuscripts
  for update to authenticated
  using (
    author_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  )
  with check (
    author_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  );

create policy "manuscripts_delete" on public.manuscripts
  for delete to authenticated
  using (
    author_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
  );

-- manuscript_reviews
create policy "manuscript_reviews_select" on public.manuscript_reviews
  for select to authenticated
  using (
    reviewer_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
    or public.is_manuscript_author(manuscript_id)
  );

create policy "manuscript_reviews_insert_editor" on public.manuscript_reviews
  for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and (
      public.has_role(auth.uid(), 'admin')
      or public.has_role(auth.uid(), 'editor')
    )
  );

create policy "manuscript_reviews_update" on public.manuscript_reviews
  for update to authenticated
  using (
    reviewer_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  )
  with check (
    reviewer_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  );

create policy "manuscript_reviews_delete_admin" on public.manuscript_reviews
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- contracts
create policy "contracts_select" on public.contracts
  for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
    or public.is_book_author(book_id)
  );

create policy "contracts_insert_editor" on public.contracts
  for insert to authenticated
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  );

create policy "contracts_update_editor" on public.contracts
  for update to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  )
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  );

create policy "contracts_delete_admin" on public.contracts
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- royalties
create policy "royalties_select" on public.royalties
  for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
    or public.is_contract_author(contract_id)
  );

create policy "royalties_insert_editor" on public.royalties
  for insert to authenticated
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  );

create policy "royalties_update_editor" on public.royalties
  for update to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  )
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  );

create policy "royalties_delete_admin" on public.royalties
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- notifications
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "notifications_insert" on public.notifications
  for insert to authenticated
  with check (
    user_id = auth.uid()
    or public.is_staff()
  );

create policy "notifications_delete_own" on public.notifications
  for delete to authenticated
  using (user_id = auth.uid());

-- sales_records
create policy "sales_records_select_staff" on public.sales_records
  for select to authenticated
  using (public.is_staff());

create policy "sales_records_insert_staff" on public.sales_records
  for insert to authenticated
  with check (public.is_staff());

create policy "sales_records_update_staff" on public.sales_records
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "sales_records_delete_admin" on public.sales_records
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));