import { Pool, PoolClient } from 'pg';
import { Activity, ActivityKind, NewActivity, Trip } from './trip.types';
import { TripsRepository } from './trips.repository';

interface TripRow {
  id: string;
  name: string;
  date_range: string;
  travellers: string[];
  budget_eur: number;
}

interface DayRow {
  day_index: number;
  label: string;
  date_label: string;
}

interface ActivityRow {
  id: string;
  day_index: number;
  time: string;
  title: string;
  kind: ActivityKind;
  cost_eur: string;
  done: boolean;
}

const ACTIVITY_COLUMNS = 'id, day_index, time, title, kind, cost_eur, done';

function toActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    dayIndex: row.day_index,
    time: row.time,
    title: row.title,
    kind: row.kind,
    costEur: Number(row.cost_eur),
    done: row.done,
  };
}

export class PostgresTripsRepository implements TripsRepository {
  constructor(private readonly pool: Pool) {}

  /** Runs `work` in a transaction with the tenant set for row-level security (ADR-0015). */
  private async inTenant<T>(tenantId: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  findTrip(tenantId: string, id: string): Promise<Trip | null> {
    return this.inTenant(tenantId, async (client) => {
      const trips = await client.query<TripRow>(
        'SELECT id, name, date_range, travellers, budget_eur FROM trips WHERE id = $1',
        [id],
      );
      if (trips.rows.length === 0) return null;
      const days = await client.query<DayRow>(
        'SELECT day_index, label, date_label FROM trip_days WHERE trip_id = $1 ORDER BY day_index',
        [id],
      );
      const activities = await client.query<ActivityRow>(
        `SELECT ${ACTIVITY_COLUMNS} FROM trip_activities WHERE trip_id = $1 ORDER BY time, created_at, id`,
        [id],
      );
      const row = trips.rows[0];
      return {
        id: row.id,
        name: row.name,
        dates: row.date_range,
        travellers: row.travellers,
        budget: row.budget_eur,
        days: days.rows.map((day) => ({
          index: day.day_index,
          label: day.label,
          date: day.date_label,
          activities: activities.rows.filter((a) => a.day_index === day.day_index).map(toActivity),
        })),
      };
    });
  }

  addActivity(tenantId: string, tripId: string, input: NewActivity): Promise<Activity | null> {
    return this.inTenant(tenantId, async (client) => {
      const day = await client.query('SELECT 1 FROM trip_days WHERE trip_id = $1 AND day_index = $2', [
        tripId,
        input.dayIndex,
      ]);
      if (day.rows.length === 0) return null;
      const { rows } = await client.query<ActivityRow>(
        `INSERT INTO trip_activities (id, tenant_id, trip_id, day_index, time, title, kind)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)
         RETURNING ${ACTIVITY_COLUMNS}`,
        [tenantId, tripId, input.dayIndex, input.time, input.title, input.kind],
      );
      return toActivity(rows[0]);
    });
  }

  setDone(tenantId: string, tripId: string, activityId: string, done: boolean): Promise<Activity | null> {
    return this.inTenant(tenantId, async (client) => {
      const { rows } = await client.query<ActivityRow>(
        `UPDATE trip_activities SET done = $3 WHERE trip_id = $1 AND id = $2 RETURNING ${ACTIVITY_COLUMNS}`,
        [tripId, activityId, done],
      );
      return rows.length ? toActivity(rows[0]) : null;
    });
  }
}
