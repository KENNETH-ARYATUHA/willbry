use axum::{
    extract::Request,
    http::{Method, StatusCode},
    middleware::Next,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use std::{
    collections::HashMap,
    sync::{Mutex, OnceLock},
    time::{Duration, Instant},
};

// (path, max requests per window, window in seconds) - shared by ALL visitors
const RULES: &[(&str, u32, u64)] = &[
    ("/api/inquiries", 60, 3600),
    ("/api/chat/preview", 300, 3600),
    ("/api/auth/register", 60, 3600),
    ("/api/auth/forgot-password", 30, 3600),
];

static COUNTERS: OnceLock<Mutex<HashMap<&'static str, (u32, Instant)>>> = OnceLock::new();

pub async fn limit(req: Request, next: Next) -> Response {
    if *req.method() == Method::POST {
        let path = req.uri().path();
        if let Some((rule_path, max, secs)) = RULES.iter().find(|(p, _, _)| *p == path) {
            let counters = COUNTERS.get_or_init(|| Mutex::new(HashMap::new()));
            let blocked = {
                let mut map = counters.lock().unwrap();
                let entry = map.entry(*rule_path).or_insert((0, Instant::now()));
                if entry.1.elapsed() > Duration::from_secs(*secs) {
                    *entry = (0, Instant::now());
                }
                entry.0 += 1;
                entry.0 > *max
            };
            if blocked {
                return (
                    StatusCode::TOO_MANY_REQUESTS,
                    Json(json!({
                        "success": false,
                        "error": "TOO_MANY_REQUESTS",
                        "message": "Too many requests right now. Please try again later."
                    })),
                )
                    .into_response();
            }
        }
    }
    next.run(req).await
}