-- TodoPro Supabase Schema
-- Create tables for tasks, categories, reminders

-- Tasks Table
create table if not exists tasks (
  id text primary key,
  user_id uuid not null,
  text text,
  description text,
  priority text,
  category text,
  dueDate text,
  duration text,
  completed boolean,
  created text,
  updated text,
  tags jsonb,
  subtasks jsonb,
  estimatedMinutes integer
);

-- Categories Table
create table if not exists categories (
  id text primary key,
  user_id uuid not null,
  name text,
  icon text,
  color text
);

-- Reminders Table
create table if not exists reminders (
  id text primary key,
  user_id uuid not null,
  title text,
  message text,
  datetime text,
  type text,
  priority text,
  active boolean,
  created text,
  triggered boolean,
  snoozeCount integer
);

-- Enable Row Level Security
alter table tasks enable row level security;
alter table categories enable row level security;
alter table reminders enable row level security;

-- RLS Policies
create policy "Users can manage their own tasks"
  on tasks for all
  using (user_id = auth.uid());

create policy "Users can manage their own categories"
  on categories for all
  using (user_id = auth.uid());

create policy "Users can manage their own reminders"
  on reminders for all
  using (user_id = auth.uid());
