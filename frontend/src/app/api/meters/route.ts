import { requireAuth, requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";
import { calculateEvnTieredElectric, detectMeterAnomaly } from "@/lib/server/engines";

export async function GET(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  const url = new URL(req.url);
  const month = url.searchParams.get("billing_month") || null;
  const mtype = url.searchParams.get("meter_type") || null;

  if (user.role === "tenant") {
    const { rows } = await query(
      `SELECT m.*, r.room_code FROM meter_readings m
       JOIN rooms r ON r.id = m.room_id
       JOIN contracts c ON c.room_id = r.id AND c.status IN ('active','expiring_soon')
       JOIN tenants t ON t.id = c.tenant_id
       WHERE t.user_id = $1 ORDER BY m.billing_month DESC, m.meter_type ASC`,
      [user.userId]
    );
    return Response.json(rows);
  }
  const { rows } = await query(
    `SELECT m.*, r.room_code FROM meter_readings m
     JOIN rooms r ON r.id = m.room_id
     WHERE ($1 OR m.landlord_id = $2)
       AND ($3::text IS NULL OR m.billing_month = $3)
       AND ($4::text IS NULL OR m.meter_type = $4)
     ORDER BY m.billing_month DESC, r.room_code ASC, m.meter_type ASC`,
    [user.role === "admin", user.userId, month, mtype]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();
  const oldVal = Number(b.old_reading);
  const newVal = Number(b.new_reading);
  if (newVal < oldVal) return jsonError("Chỉ số mới không được nhỏ hơn chỉ số cũ", 400);

  const consumption = newVal - oldVal;
  const unitPrice = Number(b.unit_price || 0);
  const totalAmount =
    b.meter_type === "electric" && b.use_tiered_evn
      ? calculateEvnTieredElectric(consumption)
      : Math.round(consumption * unitPrice);

  const hist = await query<{ consumption: string }>(
    `SELECT consumption FROM meter_readings
     WHERE room_id = $1 AND meter_type = $2 AND billing_month < $3
     ORDER BY billing_month ASC LIMIT 12`,
    [b.room_id, b.meter_type, b.billing_month]
  );
  const history = hist.rows.map((r) => Number(r.consumption));
  const anomaly = detectMeterAnomaly(history, consumption, b.meter_type === "electric" ? "kWh" : "m³");

  const { rows } = await query(
    `INSERT INTO meter_readings (landlord_id, room_id, meter_type, billing_month, old_reading, new_reading,
                                 consumption, unit_price, total_amount, ocr_raw_value, ocr_confidence, is_anomaly, anomaly_reason)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (room_id, meter_type, billing_month) DO UPDATE SET
       old_reading = EXCLUDED.old_reading,
       new_reading = EXCLUDED.new_reading,
       consumption = EXCLUDED.consumption,
       unit_price = EXCLUDED.unit_price,
       total_amount = EXCLUDED.total_amount,
       is_anomaly = EXCLUDED.is_anomaly,
       anomaly_reason = EXCLUDED.anomaly_reason,
       recorded_at = NOW()
     RETURNING *`,
    [
      user.userId, b.room_id, b.meter_type, b.billing_month, oldVal, newVal,
      consumption, unitPrice, totalAmount, b.ocr_raw_value || null, b.ocr_confidence || null,
      anomaly.is_anomaly, anomaly.reason,
    ]
  );
  if (anomaly.is_anomaly && anomaly.reason) {
    await query(
      `INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url)
       VALUES ($1, $1, 'anomaly', $2, $3, '/dashboard/reports')`,
      [user.userId, `Phát hiện ${b.meter_type === "electric" ? "điện" : "nước"} bất thường`, anomaly.reason]
    );
  }
  return Response.json(rows[0]);
}
