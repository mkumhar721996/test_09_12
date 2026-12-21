-- Up
CREATE TABLE trips (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  date_range text NOT NULL,
  travellers jsonb NOT NULL DEFAULT '[]',
  budget_eur integer NOT NULL CHECK (budget_eur >= 0)
);

CREATE TABLE trip_days (
  trip_id uuid NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  day_index integer NOT NULL CHECK (day_index >= 0),
  label text NOT NULL,
  date_label text NOT NULL,
  PRIMARY KEY (trip_id, day_index)
);

CREATE TABLE trip_activities (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL,
  trip_id uuid NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
  day_index integer NOT NULL,
  time text NOT NULL CHECK (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  title text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('Sight', 'Food', 'Transport', 'Stay', 'Flight')),
  cost_eur numeric NOT NULL DEFAULT 0 CHECK (cost_eur >= 0),
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (trip_id, day_index) REFERENCES trip_days (trip_id, day_index)
);

CREATE INDEX trip_activities_tenant_trip_idx ON trip_activities (tenant_id, trip_id);

-- Row-level security: a request sees only the tenant it set (ADR-0015).
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips FORCE ROW LEVEL SECURITY;
CREATE POLICY trips_tenant ON trips
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

ALTER TABLE trip_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_days FORCE ROW LEVEL SECURITY;
CREATE POLICY trip_days_tenant ON trip_days
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

ALTER TABLE trip_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_activities FORCE ROW LEVEL SECURITY;
CREATE POLICY trip_activities_tenant ON trip_activities
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Down
-- DROP TABLE trip_activities;
-- DROP TABLE trip_days;
-- DROP TABLE trips;
