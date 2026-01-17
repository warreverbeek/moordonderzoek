const crypto = require("crypto");

const DIGITS = "0123456789";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function randomFrom(set) {
  const byte = crypto.randomBytes(1)[0];
  return set[byte % set.length];
}

function generateShortCode() {
  const parts = [];

  // NN
  parts.push(
    randomFrom(DIGITS),
    randomFrom(DIGITS)
  );

  // AA
  parts.push(
    randomFrom(LETTERS),
    randomFrom(LETTERS)
  );

  // NN
  parts.push(
    randomFrom(DIGITS),
    randomFrom(DIGITS)
  );

  // AA
  parts.push(
    randomFrom(LETTERS),
    randomFrom(LETTERS)
  );

  // NN
  parts.push(
    randomFrom(DIGITS),
    randomFrom(DIGITS)
  );

  // Voeg streepjes toe → 12-AB-34-CD-56
  return (
    parts.slice(0, 2).join("") + "-" +
    parts.slice(2, 4).join("") + "-" +
    parts.slice(4, 6).join("") + "-" +
    parts.slice(6, 8).join("") + "-" +
    parts.slice(8, 10).join("")
  );
}

function hashCode(code) {
  return crypto
    .createHash("sha256")
    .update(code.trim().toUpperCase())
    .digest("hex");
}

module.exports = {
  generateCode: generateShortCode,
  hashCode
};
