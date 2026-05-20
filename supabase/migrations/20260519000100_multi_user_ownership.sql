-- NutriApp multi-user ownership migration.
-- Deletes existing app data before adding per-user ownership.
-- Does not delete auth.users and keeps foods_master as a global food cache.

begin;

delete from public.meal_logs;
delete from public.day_summary;
delete from public.habits;
delete from public.weight_logs;
delete from public.push_subscriptions;
delete from public.recipe_ingredients;
delete from public.recipes;
delete from public.user_settings;
delete from public.user_profile;

alter table public.user_profile
  alter column id set default gen_random_uuid(),
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.user_settings
  alter column id set default gen_random_uuid(),
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.recipes
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.meal_logs
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.day_summary
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.habits
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.weight_logs
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.push_subscriptions
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.user_profile alter column user_id set not null;
alter table public.user_settings alter column user_id set not null;
alter table public.recipes alter column user_id set not null;
alter table public.meal_logs alter column user_id set not null;
alter table public.day_summary alter column user_id set not null;
alter table public.habits alter column user_id set not null;
alter table public.weight_logs alter column user_id set not null;
alter table public.push_subscriptions alter column user_id set not null;

alter table public.day_summary drop constraint if exists day_summary_summary_date_key;
alter table public.weight_logs drop constraint if exists weight_logs_logged_at_key;

drop policy if exists "allow_authenticated_all" on public.user_profile;
drop policy if exists "allow_authenticated_all" on public.user_settings;

create unique index if not exists user_profile_user_id_unique
  on public.user_profile(user_id);

create unique index if not exists user_settings_user_id_unique
  on public.user_settings(user_id);

create index if not exists recipes_user_id_idx
  on public.recipes(user_id);

create index if not exists meal_logs_user_date_idx
  on public.meal_logs(user_id, meal_date);

create index if not exists day_summary_user_date_idx
  on public.day_summary(user_id, summary_date);

create unique index if not exists day_summary_user_date_unique
  on public.day_summary(user_id, summary_date);

create index if not exists habits_user_meal_idx
  on public.habits(user_id, meal_type);

create unique index if not exists habits_user_label_unique
  on public.habits(user_id, label);

create index if not exists weight_logs_user_date_idx
  on public.weight_logs(user_id, logged_at);

create unique index if not exists weight_logs_user_date_unique
  on public.weight_logs(user_id, logged_at);

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions(user_id);

alter table public.user_profile enable row level security;
alter table public.user_settings enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.meal_logs enable row level security;
alter table public.day_summary enable row level security;
alter table public.habits enable row level security;
alter table public.weight_logs enable row level security;
alter table public.push_subscriptions enable row level security;

drop policy if exists "user_profile_select_own" on public.user_profile;
create policy "user_profile_select_own" on public.user_profile
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "user_profile_insert_own" on public.user_profile;
create policy "user_profile_insert_own" on public.user_profile
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "user_profile_update_own" on public.user_profile;
create policy "user_profile_update_own" on public.user_profile
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "user_profile_delete_own" on public.user_profile;
create policy "user_profile_delete_own" on public.user_profile
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "user_settings_select_own" on public.user_settings;
create policy "user_settings_select_own" on public.user_settings
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "user_settings_insert_own" on public.user_settings;
create policy "user_settings_insert_own" on public.user_settings
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "user_settings_update_own" on public.user_settings;
create policy "user_settings_update_own" on public.user_settings
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "user_settings_delete_own" on public.user_settings;
create policy "user_settings_delete_own" on public.user_settings
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "recipes_select_own" on public.recipes;
create policy "recipes_select_own" on public.recipes
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "recipes_insert_own" on public.recipes;
create policy "recipes_insert_own" on public.recipes
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "recipes_update_own" on public.recipes;
create policy "recipes_update_own" on public.recipes
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "recipes_delete_own" on public.recipes;
create policy "recipes_delete_own" on public.recipes
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "recipe_ingredients_select_own" on public.recipe_ingredients;
create policy "recipe_ingredients_select_own" on public.recipe_ingredients
  for select to authenticated using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );
drop policy if exists "recipe_ingredients_insert_own" on public.recipe_ingredients;
create policy "recipe_ingredients_insert_own" on public.recipe_ingredients
  for insert to authenticated with check (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );
drop policy if exists "recipe_ingredients_update_own" on public.recipe_ingredients;
create policy "recipe_ingredients_update_own" on public.recipe_ingredients
  for update to authenticated using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );
drop policy if exists "recipe_ingredients_delete_own" on public.recipe_ingredients;
create policy "recipe_ingredients_delete_own" on public.recipe_ingredients
  for delete to authenticated using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "meal_logs_select_own" on public.meal_logs;
create policy "meal_logs_select_own" on public.meal_logs
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "meal_logs_insert_own" on public.meal_logs;
create policy "meal_logs_insert_own" on public.meal_logs
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "meal_logs_update_own" on public.meal_logs;
create policy "meal_logs_update_own" on public.meal_logs
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "meal_logs_delete_own" on public.meal_logs;
create policy "meal_logs_delete_own" on public.meal_logs
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "day_summary_select_own" on public.day_summary;
create policy "day_summary_select_own" on public.day_summary
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "day_summary_insert_own" on public.day_summary;
create policy "day_summary_insert_own" on public.day_summary
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "day_summary_update_own" on public.day_summary;
create policy "day_summary_update_own" on public.day_summary
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "day_summary_delete_own" on public.day_summary;
create policy "day_summary_delete_own" on public.day_summary
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "habits_select_own" on public.habits;
create policy "habits_select_own" on public.habits
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "habits_insert_own" on public.habits;
create policy "habits_insert_own" on public.habits
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "habits_update_own" on public.habits;
create policy "habits_update_own" on public.habits
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "habits_delete_own" on public.habits;
create policy "habits_delete_own" on public.habits
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "weight_logs_select_own" on public.weight_logs;
create policy "weight_logs_select_own" on public.weight_logs
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "weight_logs_insert_own" on public.weight_logs;
create policy "weight_logs_insert_own" on public.weight_logs
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "weight_logs_update_own" on public.weight_logs;
create policy "weight_logs_update_own" on public.weight_logs
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "weight_logs_delete_own" on public.weight_logs;
create policy "weight_logs_delete_own" on public.weight_logs
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "push_subscriptions_select_own" on public.push_subscriptions;
create policy "push_subscriptions_select_own" on public.push_subscriptions
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "push_subscriptions_insert_own" on public.push_subscriptions;
create policy "push_subscriptions_insert_own" on public.push_subscriptions
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "push_subscriptions_update_own" on public.push_subscriptions;
create policy "push_subscriptions_update_own" on public.push_subscriptions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "push_subscriptions_delete_own" on public.push_subscriptions;
create policy "push_subscriptions_delete_own" on public.push_subscriptions
  for delete to authenticated using (auth.uid() = user_id);

commit;
