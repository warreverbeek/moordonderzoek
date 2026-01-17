const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");

const db = require("./db");
const { hashCode } = require("./codes");

const app = express();
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Basic brute-force bescherming op login endpoint
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(express.static("public"));

app.get("/", (req, res) => {
  res.redirect("/login.html");
});

app.get("/vault", requireAccess, (req, res) => {
  res.sendFile(require("path").resolve("public/vault.html"));
});



const SESSION_SECRET = process.env.SESSION_SECRET || "dev_secret_change_me";

// Heel simpele signed cookie token (HMAC) met expiry timestamp
const crypto = require("crypto");

function signSession(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifySession(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function requireAccess(req, res, next) {
  const token = req.cookies.access;
  const session = verifySession(token);
  if (!session) return res.status(401).end();

  if (Date.now() > session.expiresAtMs) {
    return res.status(401).end();
  }

  req.session = session;
  next();
}


app.post("/api/redeem", loginLimiter, (req, res) => {
  const codeInput = (req.body.code || "").trim().toUpperCase();
  if (!codeInput || codeInput.length < 8) {
    return res.status(400).json({ ok: false, error: "Ongeldige code." });
  }

  const codeHash = hashCode(codeInput);

  const row = db
    .prepare("SELECT * FROM codes WHERE code_hash = ?")
    .get(codeHash);

  if (!row) return res.status(401).json({ ok: false, error: "Code niet gevonden." });
  if (row.revoked_at) return res.status(401).json({ ok: false, error: "Code is ingetrokken." });

  const now = new Date();
  let activatedAt = row.activated_at ? new Date(row.activated_at) : null;
  let expiresAt = row.expires_at ? new Date(row.expires_at) : null;

  if (!activatedAt) {
    // Eerste keer: activeer + zet expiry op 14 dagen
    activatedAt = now;
    //expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    expiresAt = new Date(now.getTime() + 3 * 60 * 1000);  // 3 minuten


    db.prepare(
      "UPDATE codes SET activated_at = ?, expires_at = ? WHERE code_hash = ?"
    ).run(activatedAt.toISOString(), expiresAt.toISOString(), codeHash);
  } else {
    // Bestond al: check expiry
    if (!expiresAt) {
      // Safety fallback
      expiresAt = new Date(activatedAt.getTime() + 14 * 24 * 60 * 60 * 1000);
    }
    if (now > expiresAt) {
      return res.status(401).json({
        ok: false,
        error: "Deze code is verlopen (14 dagen voorbij).",
      });
    }
  }

  // Maak sessie cookie die verloopt op hetzelfde moment
  const sessionToken = signSession({
    codeHash,
    expiresAtMs: expiresAt.getTime(),
  });

  res.cookie("access", sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false, // op echte hosting: true (https)
    expires: new Date(expiresAt.getTime()),
  });

  return res.json({ ok: true });
});

// beveiligde pagina
app.get("/vault", requireAccess, (req, res) => {
  res.sendFile(require("path").resolve("public/vault.html"));
});

app.post("/api/logout", (req, res) => {
  res.clearCookie("access");
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server draait op http://localhost:${PORT}`));

app.get("/api/status", requireAccess, (req, res) => {
  res.json({ ok: true, expiresAtMs: req.session.expiresAtMs });

});
