import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { streamText } from "ai";
import { query } from "@/lib/server/db";

export async function POST(req: Request) {
  const { messages } = await req.json();
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "").replace(/^\uFEFF/, "").trim();

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: "MISSING_GEMINI_KEY",
        message: "Chưa cấu hình GEMINI_API_KEY trên Vercel Environment Variables.",
      }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const google = createGoogleGenerativeAI({ apiKey });

  let liveContext = "Không tải được dữ liệu trực tiếp.";
  try {
    const [props, avail, services] = await Promise.all([
      query("SELECT name, address, rules_text AS rules FROM properties ORDER BY name ASC"),
      query(
        `SELECT p.name AS property, r.room_code, r.area_sqm, r.base_price AS price, r.listing_title AS title
         FROM rooms r JOIN properties p ON p.id = r.property_id
         WHERE r.status = 'available' AND r.is_listed_public = TRUE ORDER BY r.base_price ASC`
      ),
      query("SELECT DISTINCT name, unit_price AS price, unit_label AS unit FROM services WHERE is_active = TRUE LIMIT 12"),
    ]);
    liveContext = JSON.stringify({
      properties: props.rows,
      available_rooms: avail.rows,
      services: services.rows,
    });
  } catch {
    // fallback message
  }

  const result = streamText({
    model: google("gemini-3.5-flash-lite"),
    system: `Bạn là trợ lý AI tư vấn nhà trọ của hệ thống NhaTroSaaS.
Hãy trả lời ngắn gọn, thân thiện, chính xác bằng tiếng Việt dựa trên dữ liệu thực tế sau:
${liveContext}
Nếu khách hỏi đặt lịch xem phòng, hướng dẫn họ vào mục "Phòng trống" (/listings) và bấm "Đặt lịch xem phòng".`,
    messages,
  });

  return result.toDataStreamResponse();
}
