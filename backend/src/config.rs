use std::env;

#[derive(Clone, Debug)]
pub struct Config {
    pub database_url: String,
    pub jwt_secret: String,
    pub port: u16,
    pub frontend_origin: String,
}

impl Config {
    pub fn from_env() -> Self {
        let database_url = env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://postgres:postgres@localhost:5432/nhatrosaas".into());
        let jwt_secret = env::var("JWT_SECRET")
            .unwrap_or_else(|_| "dev-only-nhatrosaas-jwt-secret-key-change-me".into());
        let port = env::var("PORT")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(8080);
        let frontend_origin =
            env::var("FRONTEND_ORIGIN").unwrap_or_else(|_| "http://localhost:3000".into());

        Self {
            database_url,
            jwt_secret,
            port,
            frontend_origin,
        }
    }
}
