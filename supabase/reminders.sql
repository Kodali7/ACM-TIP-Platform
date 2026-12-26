-- Optional. Enable pg_cron, pg_net and Vault first. In Vault, set
-- tip_function_url to the deployed /functions/v1/tip URL and
-- tip_cron_secret to the same random value as the CRON_SECRET function secret.
select cron.schedule('tip-homework-reminders', '* * * * *', $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'tip_function_url'),
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'x-tip-cron',(select decrypted_secret from vault.decrypted_secrets where name = 'tip_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  )
  -- Keep the minute check local. Only call the function when a due date matches.
  where exists (
    select 1 from public.tip_state t
    cross join lateral (
      select value as week from jsonb_array_elements(t.body->'weeks')
      union all
      select value->'week' from jsonb_array_elements(t.body->'progress')
    ) as schedule
    where (schedule.week->>'due')::bigint / 60000 =
          floor(extract(epoch from now()) / 60)::bigint + 1440
  );
$job$);
