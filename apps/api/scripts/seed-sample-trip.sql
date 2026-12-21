-- Seeds the sample trip "Lisbon and Porto" for one tenant. Safe to re-run.
-- Usage: psql "$DATABASE_URL" -v tenant_id=<tenant uuid> -f apps/api/scripts/seed-sample-trip.sql
-- Row-level security needs the tenant set for the session first.
SELECT set_config('app.tenant_id', :'tenant_id', false);

INSERT INTO trips (id, tenant_id, name, date_range, travellers, budget_eur)
VALUES ('5d1f0c1e-0000-4000-8000-000000000001', :'tenant_id', 'Lisbon and Porto', '12–16 May',
        '["Amara Okafor", "Tomás Ribeiro"]', 1850)
ON CONFLICT DO NOTHING;

INSERT INTO trip_days (trip_id, tenant_id, day_index, label, date_label) VALUES
  ('5d1f0c1e-0000-4000-8000-000000000001', :'tenant_id', 0, 'Day 1', 'Tue 12 May'),
  ('5d1f0c1e-0000-4000-8000-000000000001', :'tenant_id', 1, 'Day 2', 'Wed 13 May'),
  ('5d1f0c1e-0000-4000-8000-000000000001', :'tenant_id', 2, 'Day 3', 'Thu 14 May'),
  ('5d1f0c1e-0000-4000-8000-000000000001', :'tenant_id', 3, 'Day 4', 'Fri 15 May')
ON CONFLICT DO NOTHING;

INSERT INTO trip_activities (id, tenant_id, trip_id, day_index, time, title, kind, cost_eur, done) VALUES
  ('5d1f0c1e-0000-4000-8000-000000000101', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 0, '09:40', 'Land at Humberto Delgado airport', 'Flight', 0, true),
  ('5d1f0c1e-0000-4000-8000-000000000102', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 0, '12:00', 'Check in at Casa do Alfama', 'Stay', 0, true),
  ('5d1f0c1e-0000-4000-8000-000000000103', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 0, '16:00', 'Walk through Alfama to the Miradouro', 'Sight', 0, false),
  ('5d1f0c1e-0000-4000-8000-000000000104', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 1, '10:00', 'Belém Tower and pastéis de Belém', 'Sight', 22, false),
  ('5d1f0c1e-0000-4000-8000-000000000105', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 1, '20:00', 'Dinner at Time Out Market', 'Food', 48, false),
  ('5d1f0c1e-0000-4000-8000-000000000106', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 2, '08:15', 'Train to Porto from Santa Apolónia', 'Transport', 31, false),
  ('5d1f0c1e-0000-4000-8000-000000000107', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 2, '15:30', 'Port tasting at Graham''s', 'Food', 35, false),
  ('5d1f0c1e-0000-4000-8000-000000000108', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 3, '10:00', 'Tram 28 through Graça and Estrela', 'Transport', 0, false),
  ('5d1f0c1e-0000-4000-8000-000000000109', :'tenant_id', '5d1f0c1e-0000-4000-8000-000000000001', 3, '20:30', 'Fado dinner in Alfama', 'Food', 0, false)
ON CONFLICT DO NOTHING;
