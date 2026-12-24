-- Accurate admin traffic stats (no PostgREST 1000-row cap on aggregates).
create or replace function public.admin_site_page_view_metrics(
  p_today_start timestamptz,
  p_week_start timestamptz,
  p_month_start timestamptz
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with
  today_rows as (
    select visitor_id from public.page_views where created_at >= p_today_start
  ),
  week_rows as (
    select visitor_id, path, locale from public.page_views where created_at >= p_week_start
  ),
  month_rows as (
    select visitor_id from public.page_views where created_at >= p_month_start
  ),
  top as (
    select path, count(*)::bigint as views
    from week_rows
    group by path
    order by views desc
    limit 8
  )
  select jsonb_build_object(
    'totalPageViews', (select count(*)::int from public.page_views),
    'pageViewsToday', (select count(*)::int from today_rows),
    'pageViewsThisWeek', (select count(*)::int from week_rows),
    'pageViewsThisMonth', (select count(*)::int from month_rows),
    'uniqueVisitorsToday', (select count(distinct visitor_id)::int from today_rows),
    'uniqueVisitorsThisWeek', (select count(distinct visitor_id)::int from week_rows),
    'uniqueVisitorsThisMonth', (select count(distinct visitor_id)::int from month_rows),
    'byLocale', jsonb_build_object(
      'mk', (select count(*)::int from week_rows where locale = 'mk'),
      'en', (select count(*)::int from week_rows where locale = 'en'),
      'other', (
        select count(*)::int from week_rows
        where locale is distinct from 'mk' and locale is distinct from 'en'
      )
    ),
    'topPages', coalesce(
      (
        select jsonb_agg(jsonb_build_object('path', path, 'views', views::int) order by views desc)
        from top
      ),
      '[]'::jsonb
    )
  );
$$;

revoke all on function public.admin_site_page_view_metrics(timestamptz, timestamptz, timestamptz) from public;
grant execute on function public.admin_site_page_view_metrics(timestamptz, timestamptz, timestamptz) to service_role;