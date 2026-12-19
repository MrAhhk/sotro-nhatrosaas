import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateObject } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

const OcrSchema = z.object({
  reading: z.number().describe("Chỉ số số nguyên đọc được từ đồng hồ điện/nước"),
  meter_type: z.enum(["electric", "water"]).describe("Loại đồng hồ"),
  confidence: z.number().min(0).max(100).describe("Độ tin cậy từ 0 đến 100"),
  note: z.string().describe("Ghi chú ngắn về chất lượng ảnh hoặc lưu ý nếu có"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const imageBase64: string | undefined = body?.imageBase64;
    const meterType: "electric" | "water" = body?.meterType === "water" ? "water" : "electric";

    if (!imageBase64) {
      return NextResponse.json({ error: "Thiếu dữ liệu ảnh đồng hồ." }, { status: 400 });
    }

    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "").replace(/^\uFEFF/, "").trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error: "MISSING_GEMINI_KEY",
          message:
            "Chưa cấu hình GEMINI_API_KEY trong frontend/.env.local. Vui lòng thêm key để bật OCR AI Vision thực tế.",
        },
        { status: 503 }
      );
    }

    const google = createGoogleGenerativeAI({ apiKey });
    const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";

    const result = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      schema: OcrSchema,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Đây là ảnh chụp đồng hồ ${
                meterType === "electric" ? "điện (kWh)" : "nước (m3)"
              }. Hãy đọc chính xác dãy số chỉ số chính (bỏ qua số thập phân màu đỏ nếu có). Trả về JSON đúng schema.`,
            },
            {
              type: "image",
              image: Buffer.from(cleanBase64, "base64"),
              mimeType,
            },
          ],
        },
      ],
    });

    return NextResponse.json(result.object);
  } catch (err) {
    console.error("OCR error:", err);
    return NextResponse.json(
      { error: "OCR_FAILED", message: err instanceof Error ? err.message : "Lỗi đọc ảnh OCR" },
      { status: 500 }
    );
  }
}
