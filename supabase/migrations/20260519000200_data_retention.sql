-- NutriApp data retention functions.
-- Per-user cleanup only. Does not touch auth.users, profile/settings, recipes,
-- recipe_ingredients, weight_logs, or foods_master.

create or replace function public.recompute_day_summary_for_user(
  p_user_id uuid,
  p_date date
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.day_summary (
    user_id,
    summary_date,
    total_kcal,
    total_protein_g,
    total_carbs_g,
    total_fat_g,
    total_fiber_g,
    total_sugar_g,
    total_sodium_mg,
    total_calcium_mg,
    total_iron_mg,
    total_potassium_mg,
    total_vitamin_c_mg,
    reliability,
    high_confidence_pct,
    log_count,
    computed_at
  )
  select
    p_user_id,
    p_date,
    coalesce(sum(kcal), 0),
    coalesce(sum(protein_g), 0),
    coalesce(sum(carbs_g), 0),
    coalesce(sum(fat_g), 0),
    coalesce(sum(fiber_g), 0),
    coalesce(sum(sugar_g), 0),
    coalesce(sum(sodium_mg), 0),
    null,
    null,
    null,
    null,
    case
      when count(*) = 0 then 'RELIABLE'::reliability_flag
      when coalesce(sum(kcal), 0) = 0 then 'RELIABLE'::reliability_flag
      when (
        coalesce(sum(case when confidence = 'HIGH' then kcal else 0 end), 0)
        / nullif(coalesce(sum(kcal), 0), 0)
      ) >= 0.80 then 'RELIABLE'::reliability_flag
      when (
        coalesce(sum(case when confidence = 'HIGH' then kcal else 0 end), 0)
        / nullif(coalesce(sum(kcal), 0), 0)
      ) >= 0.50 then 'PARTIAL'::reliability_flag
      else 'UNRELIABLE'::reliability_flag
    end,
    case
      when coalesce(sum(kcal), 0) = 0 then 100
      else round(
        (
          coalesce(sum(case when confidence = 'HIGH' then kcal else 0 end), 0)
          / nullif(coalesce(sum(kcal), 0), 0)
        ) * 100,
        2
      )
    end,
    count(*)::int,
    now()
  from public.meal_logs
  where user_id = p_user_id
    and meal_date = p_date
  on conflict (user_id, summary_date)
  do update set
    total_kcal = excluded.total_kcal,
    total_protein_g = excluded.total_protein_g,
    total_carbs_g = excluded.total_carbs_g,
    total_fat_g = excluded.total_fat_g,
    total_fiber_g = excluded.total_fiber_g,
    total_sugar_g = excluded.total_sugar_g,
    total_sodium_mg = excluded.total_sodium_mg,
    total_calcium_mg = excluded.total_calcium_mg,
    total_iron_mg = excluded.total_iron_mg,
    total_potassium_mg = excluded.total_potassium_mg,
    total_vitamin_c_mg = excluded.total_vitamin_c_mg,
    reliability = excluded.reliability,
    high_confidence_pct = excluded.high_confidence_pct,
    log_count = excluded.log_count,
    computed_at = excluded.computed_at;
end;
$$;

create or replace function public.cleanup_previous_week_meal_logs()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'America/Lima')::date;
  v_this_monday date;
  v_prev_monday date;
  v_prev_sunday date;
  r record;
begin
  v_this_monday := v_today - (extract(isodow from v_today)::int - 1);
  v_prev_monday := v_this_monday - 7;
  v_prev_sunday := v_this_monday - 1;

  for r in
    select distinct user_id, meal_date
    from public.meal_logs
    where meal_date between v_prev_monday and v_prev_sunday
  loop
    perform public.recompute_day_summary_for_user(r.user_id, r.meal_date);
    delete from public.meal_logs
    where user_id = r.user_id
      and meal_date = r.meal_date;
  end loop;
end;
$$;

create or replace function public.cleanup_old_day_summaries()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.day_summary
  where summary_date < ((now() at time zone 'America/Lima')::date - 90);
end;
$$;

create or replace function public.cleanup_old_habits()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.habits
  where user_id is not null
    and last_used_at is not null
    and last_used_at < now() - interval '45 days';
end;
$$;

create or replace function public.reset_operational_data_for_user(
  p_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.meal_logs
  where user_id = p_user_id;

  delete from public.day_summary
  where user_id = p_user_id;

  delete from public.habits
  where user_id = p_user_id;

  delete from public.push_subscriptions
  where user_id = p_user_id;
end;
$$;

-- Cron jobs to configure in Supabase Cron/pg_cron after verifying the extension
-- is enabled for the remote project:
--
-- select cron.schedule(
--   'nutriapp_cleanup_previous_week_meal_logs',
--   '10 5 * * 1',
--   $$select public.cleanup_previous_week_meal_logs();$$
-- );
--
-- select cron.schedule(
--   'nutriapp_cleanup_old_day_summaries',
--   '30 5 * * *',
--   $$select public.cleanup_old_day_summaries();$$
-- );
--
-- select cron.schedule(
--   'nutriapp_cleanup_old_habits',
--   '0 6 1 * *',
--   $$select public.cleanup_old_habits();$$
-- );
