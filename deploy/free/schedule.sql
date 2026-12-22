-- Only on a dedicated Supabase project with Cron enabled, after simulations.sql.
SELECT cron.schedule('growthpilot-dry-run', '* * * * *',
  'SELECT growthpilot.run_due_simulations()');
