-- Allow users to remove saved recipes without breaking historical meal_logs.
-- Recipes referenced by meal_logs are soft-deleted; unused recipes can still be
-- physically deleted by the application and cascade recipe_ingredients.

alter table public.recipes
  add column if not exists deleted_at timestamptz;

create index if not exists recipes_user_active_idx
  on public.recipes(user_id, deleted_at);
