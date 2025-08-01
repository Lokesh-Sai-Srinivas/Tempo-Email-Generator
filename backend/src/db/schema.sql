CREATE TABLE IF NOT EXISTS saved_emails (
    id TEXT PRIMARY KEY,
    address TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    api_token TEXT,
    token_expires_at DATETIME
);