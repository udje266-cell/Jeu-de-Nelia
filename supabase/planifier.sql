-- À lancer après le déploiement de la fonction, en remplaçant REF par la référence du projet.
select cron.schedule('rappels', '* * * * *', $$
  select net.http_post(url := 'https://REF.supabase.co/functions/v1/rappels', body := '{"action":"tick"}'::jsonb, timeout_milliseconds := 20000)
$$);
-- évite que l'historique du planificateur grossisse sans fin
select cron.schedule('rappels-menage', '17 3 * * *', $$ delete from cron.job_run_details where end_time < now() - interval '3 days' $$);
