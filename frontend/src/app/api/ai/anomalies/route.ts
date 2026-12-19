import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { detectMeterAnomaly } from "@/lib/server/engines";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const rooms = await query<{ id: string; room_code: string }>(
    `SELECT r.id, r.room_code FROM rooms r JOIN properties p ON p.id = r.property_id
     WHERE ($1 OR p.landlord_id = $2) ORDER BY r.room_code ASC`,
    [user.role === "admin", user.userId]
  );

  const results = [];
  for (const room of rooms.rows) {
    for (const mtype of ["electric", "water"]) {
      const readings = await query<{ billing_month: string; consumption: string }>(
        `SELECT billing_month, consumption FROM meter_readings
         WHERE room_id = $1 AND meter_type = $2 ORDER BY billing_month ASC LIMIT 12`,
        [room.id, mtype]
      );
      if (readings.rows.length < 2) continue;
      const vals = readings.rows.map((r) => Number(r.consumption));
      const latest = vals[vals.length - 1];
      const history = vals.slice(0, -1);
      const det = detectMeterAnomaly(history, latest, mtype === "electric" ? "kWh" : "m³");
      if (det.is_anomaly) {
        results.push({
          room_code: room.room_code,
          meter_type: mtype,
          billing_month: readings.rows[readings.rows.length - 1].billing_month,
          consumption: latest,
          mom_change_percent: det.mom_change_percent,
          detector: det.detector,
          reason: det.reason,
        });
      }
    }
  }
  return Response.json(results);
}
