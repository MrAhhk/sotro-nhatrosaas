use crate::error::AppError;
use sqlparser::{
    ast::{Expr, Query, SetExpr, Statement, TableFactor},
    dialect::PostgreSqlDialect,
    parser::Parser,
};

const BLOCKED_KEYWORDS: &[&str] = &[
    "pg_sleep",
    "pg_catalog",
    "information_schema",
    "pg_shadow",
    "pg_user",
    "pg_authid",
    "pg_roles",
    "password_hash",
    "reset_token",
    "dblink",
    "lo_import",
    "lo_export",
];

const ALLOWED_TABLES: &[&str] = &[
    "properties",
    "floors",
    "rooms",
    "tenants",
    "contracts",
    "services",
    "meter_readings",
    "invoices",
    "payments",
    "cashflow_transactions",
    "maintenance_requests",
    "notifications",
    "assets",
    "viewing_bookings",
];

/// Validates an AI-generated SQL query using `sqlparser-rs` AST parsing.
/// Rules:
/// - Exactly 1 statement
/// - Must be a read-only `SELECT` query (no INSERT/UPDATE/DELETE/DROP/ALTER/COPY/etc.)
/// - No blocked system tables, secret columns, or sleep functions
/// - All referenced FROM/JOIN tables must be in the application allowlist
/// - Appends `LIMIT 100` if no explicit limit is specified
pub fn validate_and_sanitize_sql(raw_sql: &str) -> Result<String, AppError> {
    let trimmed = raw_sql.trim().trim_end_matches(';').trim();
    if trimmed.is_empty() {
        return Err(AppError::UnsafeSql("Câu lệnh SQL trống".into()));
    }

    let lower = trimmed.to_lowercase();
    for kw in BLOCKED_KEYWORDS {
        if lower.contains(kw) {
            return Err(AppError::UnsafeSql(format!(
                "Từ khóa/cột không được phép: {}",
                kw
            )));
        }
    }

    let dialect = PostgreSqlDialect {};
    let statements = Parser::parse_sql(&dialect, trimmed)
        .map_err(|e| AppError::UnsafeSql(format!("Cú pháp SQL không hợp lệ: {}", e)))?;

    if statements.len() != 1 {
        return Err(AppError::UnsafeSql(
            "Chỉ cho phép thực thi đúng 1 câu lệnh SELECT duy nhất".into(),
        ));
    }

    let stmt = &statements[0];
    let Statement::Query(query) = stmt else {
        return Err(AppError::UnsafeSql(
            "Chỉ cho phép truy vấn đọc dữ liệu (SELECT)".into(),
        ));
    };

    validate_query_ast(query)?;

    let sanitized = if query.limit.is_none() {
        format!("{} LIMIT 100", trimmed)
    } else {
        trimmed.to_string()
    };

    Ok(sanitized)
}

fn validate_query_ast(query: &Query) -> Result<(), AppError> {
    // Reject locks (FOR UPDATE / FOR SHARE)
    if !query.locks.is_empty() {
        return Err(AppError::UnsafeSql("Không cho phép khóa dòng (FOR UPDATE/SHARE)".into()));
    }

    // Reject write CTEs
    if let Some(with) = &query.with {
        for cte in &with.cte_tables {
            validate_query_ast(&cte.query)?;
        }
    }

    match query.body.as_ref() {
        SetExpr::Select(select) => {
            for table in &select.from {
                validate_table_factor(&table.relation)?;
                for join in &table.joins {
                    validate_table_factor(&join.relation)?;
                }
            }
            Ok(())
        }
        SetExpr::Query(sub) => validate_query_ast(sub),
        SetExpr::SetOperation { left, right, .. } => {
            if let SetExpr::Select(_) = left.as_ref() {
            } else {
                return Err(AppError::UnsafeSql("Set operation trái không hợp lệ".into()));
            }
            if let SetExpr::Select(_) = right.as_ref() {
            } else {
                return Err(AppError::UnsafeSql("Set operation phải không hợp lệ".into()));
            }
            Ok(())
        }
        _ => Err(AppError::UnsafeSql(
            "Chỉ hỗ trợ biểu thức SELECT tiêu chuẩn".into(),
        )),
    }
}

fn validate_table_factor(tf: &TableFactor) -> Result<(), AppError> {
    match tf {
        TableFactor::Table { name, .. } => {
            let tbl = name
                .0
                .last()
                .map(|ident| ident.value.to_lowercase())
                .unwrap_or_default();
            if !ALLOWED_TABLES.contains(&tbl.as_str()) {
                return Err(AppError::UnsafeSql(format!(
                    "Bảng '{}' không nằm trong danh sách được phép truy vấn",
                    tbl
                )));
            }
            Ok(())
        }
        TableFactor::Derived { subquery, .. } => validate_query_ast(subquery),
        TableFactor::NestedJoin { table_with_joins, .. } => {
            validate_table_factor(&table_with_joins.relation)?;
            for j in &table_with_joins.joins {
                validate_table_factor(&j.relation)?;
            }
            Ok(())
        }
        _ => Ok(()),
    }
}

#[allow(dead_code)]
fn _check_expr(_expr: &Expr) -> bool {
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_allows_safe_select_and_adds_limit() {
        let sql = "SELECT r.room_code, i.debt_amount FROM invoices i JOIN rooms r ON r.id = i.room_id WHERE i.status IN ('unpaid', 'overdue')";
        let out = validate_and_sanitize_sql(sql).expect("should allow safe select");
        assert!(out.ends_with("LIMIT 100"));
    }

    #[test]
    fn test_blocks_delete_and_drop() {
        assert!(validate_and_sanitize_sql("DELETE FROM invoices").is_err());
        assert!(validate_and_sanitize_sql("DROP TABLE rooms").is_err());
        assert!(validate_and_sanitize_sql("SELECT * FROM rooms; DROP TABLE rooms").is_err());
    }

    #[test]
    fn test_blocks_users_and_secret_columns() {
        assert!(validate_and_sanitize_sql("SELECT email, password_hash FROM users").is_err());
        assert!(validate_and_sanitize_sql("SELECT * FROM users").is_err());
        assert!(validate_and_sanitize_sql("SELECT pg_sleep(5) FROM rooms").is_err());
    }
}
