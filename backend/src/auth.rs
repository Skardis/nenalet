use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use axum::http::HeaderMap;
use rand::Rng;
use sha2::{Digest, Sha256};

pub fn hash_password(password: &str) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|e| format!("Password hashing failed: {}", e))
}

pub fn verify_password(password: &str, hash: &str) -> bool {
    let Ok(parsed) = PasswordHash::new(hash) else {
        return false;
    };
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .is_ok()
}

pub fn hash_token(raw: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(raw.as_bytes());
    format!("{:x}", hasher.finalize())
}

pub fn generate_session_token() -> (String, String) {
    let mut rng = rand::thread_rng();
    let bytes: [u8; 32] = rng.gen();
    let mut raw = String::with_capacity(64);
    for b in bytes {
        raw.push_str(&format!("{:02x}", b));
    }
    let hashed = hash_token(&raw);
    (raw, hashed)
}

pub fn generate_join_code() -> String {
    const ALPHABET: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let mut rng = rand::thread_rng();
    (0..6)
        .map(|_| {
            let idx = rng.gen_range(0..ALPHABET.len());
            ALPHABET[idx] as char
        })
        .collect()
}

pub fn email_matches_whitelist(email: &str, whitelist_text: &str) -> bool {
    let trimmed_list = whitelist_text.trim();
    if trimmed_list.is_empty() {
        return true;
    }
    let clean_email = email.trim().to_lowercase();
    if clean_email.is_empty() {
        return false;
    }

    for line in trimmed_list.lines() {
        let entry = line.trim().to_lowercase();
        if entry.is_empty() {
            continue;
        }
        if entry.starts_with('@') {
            if clean_email.ends_with(&entry) {
                return true;
            }
        } else if clean_email == entry {
            return true;
        }
    }
    false
}

pub fn extract_bearer_token(headers: &HeaderMap) -> Option<String> {
    let auth_val = headers.get("authorization")?.to_str().ok()?;
    let stripped = auth_val.strip_prefix("Bearer ").or_else(|| auth_val.strip_prefix("bearer "))?;
    let tok = stripped.trim();
    if tok.is_empty() {
        None
    } else {
        Some(tok.to_string())
    }
}
