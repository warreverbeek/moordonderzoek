const fs = require("fs");
const path = require("path");

const db = require("../src/db");
const { hashCode } = require("../src/codes");

const adminDir = path.resolve("admin");
const masterFile = path.join(adminDir, "codes_master.csv");
const statusFile = path.join(adminDir, "codes_status.csv");

const SEP = ";";       // Excel (NL) gebruikt vaak ;
const NL = "\r\n";     // Netjes op Windows

function msToHuman(ms) {
  if (ms <= 0) return "0u";
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes - days * 24 * 60) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}u`;
  if (hours > 0) return `${hours}u ${minutes}m`;
  return `${minutes}m`;
}

if (!fs.existsSync(masterFile)) {
  console.log("Geen codes_master.csv gevonden. Genereer eerst codes.");
  process.exit(1);
}

// Lees bestand, support zowel \n als \r\n
const lines = fs.readFileSync(masterFile, "utf8").split(/\r?\n/).filter(Boolean);
const rows = lines.slice(1); // header overslaan

const now = new Date();

const out = [];
out.push(`code${SEP}created_at${SEP}activated_at${SEP}expires_at${SEP}status${SEP}remaining`);

const stmt = db.prepare(
  "SELECT activated_at, expires_at, revoked_at FROM codes WHERE code_hash = ?"
);

for (const line of rows) {
  const parts = line.split(SEP);
  const code = (parts[0] || "").trim();
  const created_at = (parts[1] || "").trim();

  if (!code) continue;

  const h = hashCode(code);
  const r = stmt.get(h);

  if (!r) {
    out.push(`${code}${SEP}${created_at}${SEP}${SEP}${SEP}NIET_IN_DB${SEP}-`);
    continue;
  }

  if (r.revoked_at) {
    out.push(`${code}${SEP}${created_at}${SEP}${r.activated_at || ""}${SEP}${r.expires_at || ""}${SEP}INGETROKKEN${SEP}-`);
    continue;
  }

  if (!r.activated_at) {
    out.push(`${code}${SEP}${created_at}${SEP}${SEP}${SEP}NIET_GEAActiveERD${SEP}14d (na activatie)`);
    continue;
  }

  const exp = r.expires_at ? new Date(r.expires_at) : null;
  if (!exp) {
    out.push(`${code}${SEP}${created_at}${SEP}${r.activated_at}${SEP}${SEP}ACTIEF${SEP}?`);
    continue;
  }

  const remainingMs = exp.getTime() - now.getTime();
  if (remainingMs <= 0) {
    out.push(`${code}${SEP}${created_at}${SEP}${r.activated_at}${SEP}${r.expires_at}${SEP}VERLOPEN${SEP}0u`);
  } else {
    out.push(`${code}${SEP}${created_at}${SEP}${r.activated_at}${SEP}${r.expires_at}${SEP}ACTIEF${SEP}${msToHuman(remainingMs)}`);
  }
}

fs.writeFileSync(statusFile, out.join(NL) + NL, "utf8");
console.log(`Status export gemaakt: ${statusFile}`);
