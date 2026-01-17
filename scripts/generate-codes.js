const fs = require("fs");
const path = require("path");

const db = require("../src/db");
const { generateCode, hashCode } = require("../src/codes");

const amount = Number(process.argv[2] || 10);

const adminDir = path.resolve("admin");
const masterFile = path.join(adminDir, "codes_master.csv");

if (!fs.existsSync(adminDir)) fs.mkdirSync(adminDir, { recursive: true });

// Gebruik Windows nieuwe regels: \r\n
const NL = "\r\n";

// Header zetten als bestand nog niet bestaat
if (!fs.existsSync(masterFile)) {
  fs.writeFileSync(masterFile, `code;created_at${NL}`, "utf8");
}

const insert = db.prepare(
  "INSERT INTO codes (code_hash, created_at) VALUES (?, ?)"
);

const nowIso = new Date().toISOString();
const created = [];

for (let i = 0; i < amount; i++) {
  while (true) {
    const code = generateCode(); // 12-AB-34-CD-56
    const h = hashCode(code);

    try {
      insert.run(h, nowIso);
      created.push(code);
      break;
    } catch {
      // collision (zeldzaam) -> opnieuw proberen
    }
  }
}

// Append naar notitieboek (master)
const lines = created.map(c => `${c};${nowIso}`).join(NL) + NL;
fs.appendFileSync(masterFile, lines, "utf8");

console.log(created.join("\n"));
console.log(`\nGegenereerd: ${created.length} codes`);
console.log(`Opgeslagen in: ${masterFile}`);
