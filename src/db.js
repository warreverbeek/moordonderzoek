const Database = require("better-sqlite3");

const db = new Database("codes.sqlite");

// Codes worden gehashed opgeslagen (veilig), niet plain text.
db.exec(`
CREATE TABLE IF NOT EXISTS codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  activated_at TEXT,
  expires_at TEXT,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_codes_hash ON codes(code_hash);
`);

module.exports = db;
