create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password text not null,
  status boolean not null default true,
  role text not null default 'user' check (role in ('admin', 'user'))
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  priority text not null default 'low' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in-progress', 'completed')),
  assigned_to uuid not null constraint tasks_assigned_to_fkey references public.users(id) on delete cascade,
  assigned_by uuid not null constraint tasks_assigned_by_fkey references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists tasks_assigned_to_idx on public.tasks(assigned_to);
create index if not exists tasks_created_at_idx on public.tasks(created_at desc);

alter table public.users enable row level security;
alter table public.tasks enable row level security;
