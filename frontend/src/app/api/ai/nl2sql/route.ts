import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateObject } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { validateAndSanitizeSql } from "@/lib/server/engines";

const SqlPlanSchema = z.object({
  sql: z.string(),
  explanation: z.string(),
  chartType: z.enum(["bar", "line", "pie", "table"]),
  labelKey: z.string().optional(),
  valueKey: z.string().optional(),
});

const DB_SCHEMA = `
PostgreSQL 16 schema (KHÔNG truy vấn bảng users):
- properties(id, landlord_id, name, address, district, city, total_floors)
- floors(id, property_id, floor_number, name)
- rooms(id, property_id, floor_id, room_code, area_sqm, base_price, max_occupants, status['available'|'occupied'|'maintenance'|'reserved'])
- tenants(id, landlord_id, full_name, phone, email, cccd_number, hometown, occupation)
- contracts(id, landlord_id, room_id, tenant_id, contract_code, start_date, end_date, monthly_rent, deposit_amount, status['active'|'expiring_soon'|'expired'|'terminated'])
- meter_readings(id, landlord_id, room_id, meter_type['electric'|'water'], billing_month['YYYY-MM'], old_reading, new_reading, consumption, total_amount, is_anomaly, anomaly_reason)
- invoices(id, landlord_id, contract_id, room_id, tenant_id, invoice_code, billing_month['YYYY-MM'], room_fee, electric_fee, water_fee, total_amount, paid_amount, debt_amount, status['unpaid'|'partial'|'paid'|'overdue'], due_date)
- cashflow_transactions(id, landlord_id, property_id, tx_type['income'|'expense'], category, amount, description, transaction_date)
- maintenance_requests(id, landlord_id, room_id, title, priority, status['open'|'in_progress'|'resolved'|'closed'], estimated_cost, actual_cost)
- assets(id, landlord_id, room_id, name, category, purchase_price, condition, handover_status)
- viewing_bookings(id, room_id, visitor_name, visitor_phone, preferred_time, status)
`;

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;

  try {
    const { question } = await req.json();
    if (!question?.trim()) {
      return NextResponse.json({ error: "Vui lòng nhập câu hỏi." }, { status: 400 });
    }
    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "").replace(/^\uFEFF/, "").trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error: "MISSING_GEMINI_KEY",
          message: "Chưa cấu hình GEMINI_API_KEY trên Vercel Environment Variables để chạy Trợ lý AI NL2SQL.",
        },
        { status: 503 }
      );
    }

    const google = createGoogleGenerativeAI({ apiKey });
    const plan = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      schema: SqlPlanSchema,
      prompt: `Chuyển câu hỏi tiếng Việt thành đúng 1 câu lệnh PostgreSQL SELECT an toàn (chỉ đọc, không truy vấn bảng users).
QUY TẮC BẮT BUỘC cho trường "explanation":
- Viết 1 câu tóm tắt ngắn gọn, tự nhiên như trợ lý báo cáo cho chủ nhà trọ.
- TUYỆT ĐỐI KHÔNG nhắc tên bảng cơ sở dữ liệu (invoices, rooms, properties, contracts...), KHÔNG dùng từ kỹ thuật (truy vấn, SQL, SELECT, kết nối bảng, database).
- Ví dụ tốt: "Danh sách các phòng chưa thanh toán đủ tiền trong tháng này:" hoặc "Tổng hợp các phòng có mức điện tăng bất thường so với tháng trước:".
${DB_SCHEMA}
Câu hỏi: "${question}"`,
    });

    const sanitizedSql = validateAndSanitizeSql(plan.object.sql);
    const { rows } = await query(sanitizedSql);
    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

    return NextResponse.json({
      question,
      explanation: plan.object.explanation,
      chartType: plan.object.chartType,
      labelKey: plan.object.labelKey,
      valueKey: plan.object.valueKey,
      sanitizedSql,
      columns,
      rows,
      rowCount: rows.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "NL2SQL_FAILED", message: err instanceof Error ? err.message : "Lỗi NL2SQL" },
      { status: 500 }
    );
  }
}
