use crate::error::AppError;
use printpdf::{BuiltinFont, Mm, PdfDocument};
use rust_xlsxwriter::{Color, Format, Workbook};
use serde::{Deserialize, Serialize};
use std::io::BufWriter;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExportReportRow {
    pub month: String,
    pub income: f64,
    pub expense: f64,
    pub profit: f64,
    pub debt: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExportInvoiceData {
    pub invoice_code: String,
    pub billing_month: String,
    pub room_code: String,
    pub tenant_name: String,
    pub room_fee: f64,
    pub electric_fee: f64,
    pub water_fee: f64,
    pub service_total: f64,
    pub total_amount: f64,
    pub paid_amount: f64,
    pub debt_amount: f64,
    pub status: String,
    pub due_date: String,
}

pub fn build_revenue_excel(rows: &[ExportReportRow], title: &str) -> Result<Vec<u8>, AppError> {
    let mut wb = Workbook::new();
    let ws = wb.add_worksheet();
    ws.set_name("Bao cao tai chinh")
        .map_err(|e| AppError::internal(format!("Excel name error: {}", e)))?;

    let title_fmt = Format::new()
        .set_bold()
        .set_font_size(14)
        .set_font_color(Color::RGB(0x0F172A));
    let header_fmt = Format::new()
        .set_bold()
        .set_background_color(Color::RGB(0x1E293B))
        .set_font_color(Color::White);
    let money_fmt = Format::new().set_num_format("#,##0 \"VND\"");

    ws.write_string_with_format(0, 0, title, &title_fmt)
        .map_err(|e| AppError::internal(e.to_string()))?;

    let headers = ["Tháng", "Tổng thu", "Tổng chi", "Lợi nhuận", "Công nợ"];
    for (col, h) in headers.iter().enumerate() {
        ws.write_string_with_format(2, col as u16, *h, &header_fmt)
            .map_err(|e| AppError::internal(e.to_string()))?;
    }

    for (idx, r) in rows.iter().enumerate() {
        let row_idx = (idx + 3) as u32;
        ws.write_string(row_idx, 0, &r.month)
            .map_err(|e| AppError::internal(e.to_string()))?;
        ws.write_number_with_format(row_idx, 1, r.income, &money_fmt)
            .map_err(|e| AppError::internal(e.to_string()))?;
        ws.write_number_with_format(row_idx, 2, r.expense, &money_fmt)
            .map_err(|e| AppError::internal(e.to_string()))?;
        ws.write_number_with_format(row_idx, 3, r.profit, &money_fmt)
            .map_err(|e| AppError::internal(e.to_string()))?;
        ws.write_number_with_format(row_idx, 4, r.debt, &money_fmt)
            .map_err(|e| AppError::internal(e.to_string()))?;
    }

    for col in 0..5 {
        ws.set_column_width(col, 20.0)
            .map_err(|e| AppError::internal(e.to_string()))?;
    }

    wb.save_to_buffer()
        .map_err(|e| AppError::internal(format!("Excel save error: {}", e)))
}

/// Generates a clean invoice PDF using `printpdf` (ASCII-safe transliterated labels so BuiltinFont Helvetica always renders crisply without missing glyphs).
pub fn build_invoice_pdf(inv: &ExportInvoiceData) -> Result<Vec<u8>, AppError> {
    let (doc, page1, layer1) = PdfDocument::new(
        format!("Invoice {}", inv.invoice_code),
        Mm(210.0),
        Mm(297.0),
        "Layer 1",
    );
    let layer = doc.get_page(page1).get_layer(layer1);
    let font_bold = doc
        .add_builtin_font(BuiltinFont::HelveticaBold)
        .map_err(|e| AppError::internal(e.to_string()))?;
    let font_reg = doc
        .add_builtin_font(BuiltinFont::Helvetica)
        .map_err(|e| AppError::internal(e.to_string()))?;

    layer.use_text("NHATROSAAS - HOA DON TIEN PHONG", 18.0, Mm(20.0), Mm(270.0), &font_bold);
    layer.use_text(
        format!("Ma hoa don: {}  |  Ky thanh toan: {}", inv.invoice_code, inv.billing_month),
        11.0,
        Mm(20.0),
        Mm(258.0),
        &font_reg,
    );
    layer.use_text(
        format!("Phong: {}  |  Han thanh toan: {}", inv.room_code, inv.due_date),
        11.0,
        Mm(20.0),
        Mm(248.0),
        &font_reg,
    );
    layer.use_text(
        format!("Khach thue: {}", strip_vn_diacritics(&inv.tenant_name)),
        11.0,
        Mm(20.0),
        Mm(240.0),
        &font_reg,
    );

    let lines = [
        ("1. Tien phong co ban", inv.room_fee),
        ("2. Tien dien sinh hoat", inv.electric_fee),
        ("3. Tien nuoc", inv.water_fee),
        ("4. Phi dich vu khac (Wifi, xe, rac)", inv.service_total),
        ("TONG CONG", inv.total_amount),
        ("Da thanh toan", inv.paid_amount),
        ("Con no lai", inv.debt_amount),
    ];

    let mut y = 220.0;
    for (idx, (label, val)) in lines.iter().enumerate() {
        let f = if idx >= 4 { &font_bold } else { &font_reg };
        layer.use_text(*label, 12.0, Mm(20.0), Mm(y), f);
        layer.use_text(format!("{:.0} VND", val), 12.0, Mm(140.0), Mm(y), f);
        y -= 10.0;
    }

    layer.use_text(
        format!("Trang thai: {}", inv.status.to_uppercase()),
        12.0,
        Mm(20.0),
        Mm(y - 10.0),
        &font_bold,
    );
    layer.use_text(
        "Cam on quy khach da su dung dich vu tai NhaTroSaaS.",
        10.0,
        Mm(20.0),
        Mm(40.0),
        &font_reg,
    );

    let mut buf = BufWriter::new(Vec::new());
    doc.save(&mut buf)
        .map_err(|e| AppError::internal(format!("PDF save error: {}", e)))?;
    buf.into_inner()
        .map_err(|e| AppError::internal(format!("PDF buffer error: {}", e)))
}

pub fn build_revenue_pdf(rows: &[ExportReportRow], title: &str) -> Result<Vec<u8>, AppError> {
    let (doc, page1, layer1) = PdfDocument::new(
        "Bao cao tai chinh NhaTroSaaS",
        Mm(210.0),
        Mm(297.0),
        "Layer 1",
    );
    let layer = doc.get_page(page1).get_layer(layer1);
    let font_bold = doc
        .add_builtin_font(BuiltinFont::HelveticaBold)
        .map_err(|e| AppError::internal(e.to_string()))?;
    let font_reg = doc
        .add_builtin_font(BuiltinFont::Helvetica)
        .map_err(|e| AppError::internal(e.to_string()))?;

    layer.use_text(strip_vn_diacritics(title), 16.0, Mm(20.0), Mm(270.0), &font_bold);
    layer.use_text("Thang        Thu (VND)        Chi (VND)        Loi nhuan        Cong no", 10.0, Mm(20.0), Mm(255.0), &font_bold);

    let mut y = 245.0;
    for r in rows.iter().take(20) {
        let line = format!(
            "{:<10} {:>12.0} {:>14.0} {:>14.0} {:>12.0}",
            r.month, r.income, r.expense, r.profit, r.debt
        );
        layer.use_text(line, 10.0, Mm(20.0), Mm(y), &font_reg);
        y -= 8.0;
    }

    let mut buf = BufWriter::new(Vec::new());
    doc.save(&mut buf)
        .map_err(|e| AppError::internal(format!("PDF save error: {}", e)))?;
    buf.into_inner()
        .map_err(|e| AppError::internal(format!("PDF buffer error: {}", e)))
}

fn strip_vn_diacritics(s: &str) -> String {
    s.chars()
        .map(|c| match c {
            'à' | 'á' | 'ạ' | 'ả' | 'ã' | 'â' | 'ầ' | 'ấ' | 'ậ' | 'ẩ' | 'ẫ' | 'ă' | 'ằ' | 'ắ' | 'ặ' | 'ẳ' | 'ẵ' => 'a',
            'À' | 'Á' | 'Ạ' | 'Ả' | 'Ã' | 'Â' | 'Ầ' | 'Ấ' | 'Ậ' | 'Ẩ' | 'Ẫ' | 'Ă' | 'Ằ' | 'Ắ' | 'Ặ' | 'Ẳ' | 'Ẵ' => 'A',
            'è' | 'é' | 'ẹ' | 'ẻ' | 'ẽ' | 'ê' | 'ề' | 'ế' | 'ệ' | 'ể' | 'ễ' => 'e',
            'È' | 'É' | 'Ẹ' | 'Ẻ' | 'Ẽ' | 'Ê' | 'Ề' | 'Ế' | 'Ệ' | 'Ể' | 'Ễ' => 'E',
            'ì' | 'í' | 'ị' | 'ỉ' | 'ĩ' => 'i',
            'Ì' | 'Í' | 'Ị' | 'Ỉ' | 'Ĩ' => 'I',
            'ò' | 'ó' | 'ọ' | 'ỏ' | 'õ' | 'ô' | 'ồ' | 'ố' | 'ộ' | 'ổ' | 'ỗ' | 'ơ' | 'ờ' | 'ớ' | 'ợ' | 'ở' | 'ỡ' => 'o',
            'Ò' | 'Ó' | 'Ọ' | 'Ỏ' | 'Õ' | 'Ô' | 'Ồ' | 'Ố' | 'Ộ' | 'Ổ' | 'Ỗ' | 'Ơ' | 'Ờ' | 'Ớ' | 'Ợ' | 'Ở' | 'Ỡ' => 'O',
            'ù' | 'ú' | 'ụ' | 'ủ' | 'ũ' | 'ư' | 'ừ' | 'ứ' | 'ự' | 'ử' | 'ữ' => 'u',
            'Ù' | 'Ú' | 'Ụ' | 'Ủ' | 'Ũ' | 'Ư' | 'Ừ' | 'Ứ' | 'Ự' | 'Ử' | 'Ữ' => 'U',
            'ỳ' | 'ý' | 'ỵ' | 'ỷ' | 'ỹ' => 'y',
            'Ỳ' | 'Ý' | 'Ỵ' | 'Ỷ' | 'Ỹ' => 'Y',
            'đ' => 'd',
            'Đ' => 'D',
            other => other,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_excel_and_pdf_generation() {
        let rows = vec![ExportReportRow {
            month: "2026-12".into(),
            income: 50_000_000.0,
            expense: 12_000_000.0,
            profit: 38_000_000.0,
            debt: 5_000_000.0,
        }];
        let xlsx = build_revenue_excel(&rows, "Bao cao thang 12").expect("excel ok");
        assert!(xlsx.len() > 100);

        let pdf = build_invoice_pdf(&ExportInvoiceData {
            invoice_code: "INV-2026-12-A102".into(),
            billing_month: "2026-12".into(),
            room_code: "A102".into(),
            tenant_name: "Phạm Thị Mai".into(),
            room_fee: 4_200_000.0,
            electric_fee: 722_000.0,
            water_fee: 120_000.0,
            service_total: 350_000.0,
            total_amount: 5_392_000.0,
            paid_amount: 0.0,
            debt_amount: 5_392_000.0,
            status: "unpaid".into(),
            due_date: "2026-12-05".into(),
        })
        .expect("pdf ok");
        assert!(pdf.starts_with(b"%PDF"));
    }
}
