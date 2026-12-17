use reqwest::Client;
use serde_json::json;
use crate::errors::{AppError, AppResult};

/// Escape visitor-supplied text before it is placed into an HTML email.
fn esc(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

pub async fn send_email(
    api_key: &str,
    from: &str,
    to: &str,
    subject: &str,
    html: &str,
) -> AppResult<()> {
    send_email_with_reply_to(api_key, from, to, subject, html, None).await
}

pub async fn send_email_with_reply_to(
    api_key: &str,
    from: &str,
    to: &str,
    subject: &str,
    html: &str,
    reply_to: Option<&str>,
) -> AppResult<()> {
    if api_key.is_empty() {
        tracing::warn!("RESEND_API_KEY not set - skipping email to {}", to);
        return Ok(());
    }
    let mut payload = json!({
        "from": from,
        "to": [to],
        "subject": subject,
        "html": html
    });
    if let Some(r) = reply_to {
        let r = r.trim();
        if r.contains('@') && !r.contains(char::is_whitespace) {
            payload["reply_to"] = json!(r);
        }
    }
    let client = Client::new();
    let resp = client
        .post("https://api.resend.com/emails")
        .bearer_auth(api_key)
        .json(&payload)
        .send()
        .await
        .map_err(|e| AppError::Internal(anyhow::anyhow!("Email send failed: {}", e)))?;

    if !resp.status().is_success() {
        let txt = resp.text().await.unwrap_or_default();
        tracing::error!("Resend error: {}", txt);
    }
    Ok(())
}

pub fn inquiry_notification_html(name: &str, email: &str, subject: &str, message: &str) -> String {
    let name = esc(name);
    let email = esc(email);
    let subject = esc(subject);
    let message = esc(message).replace('\n', "<br>");
    format!(r#"<h2>New Inquiry from WillBry Website</h2>
        <p><strong>Name:</strong> {name}</p>
        <p><strong>Email:</strong> {email}</p>
        <p><strong>Subject:</strong> {subject}</p>
        <p><strong>Message:</strong><br>{message}</p>
        <p style="color:#666">Reply to this email to answer the sender directly.</p>"#)
}

pub fn welcome_email_html(name: &str) -> String {
    let name = esc(name);
    format!(r#"<h2>Welcome to WillBry Agro-Innovations, {name}!</h2>
        <p>Thank you for registering. Your account is now active.</p>
        <p>You can now access the farmer portal, chat with our AI advisor, and place orders.</p>
        <p><strong>Smart Farming, Smarter Foods</strong></p>
        <p>WillBry Team | +256 789 747881</p>"#)
}

pub fn password_reset_html(name: &str, reset_url: &str) -> String {
    let name = esc(name);
    format!(r#"<h2>Password Reset - WillBry</h2>
        <p>Hello {name},</p>
        <p>Click the link below to reset your password. This link expires in 1 hour.</p>
        <p><a href="{reset_url}">Reset My Password</a></p>
        <p>If you did not request this, ignore this email.</p>"#)
}