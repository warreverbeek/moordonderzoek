const input = document.getElementById("code");
const form = document.getElementById("f");
const msg = document.getElementById("msg");
const btn = document.getElementById("btn");

function setMsg(text, ok = false) {
  msg.style.color = ok ? "green" : "#c0392b";
  msg.textContent = text;
}

// Live formattering: 12-AB-34-CD-56
input.addEventListener("input", () => {
  let v = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  v = v.slice(0, 10);

  const parts = [];
  if (v.length > 0) parts.push(v.slice(0, 2));
  if (v.length > 2) parts.push(v.slice(2, 4));
  if (v.length > 4) parts.push(v.slice(4, 6));
  if (v.length > 6) parts.push(v.slice(6, 8));
  if (v.length > 8) parts.push(v.slice(8, 10));

  input.value = parts.join("-");
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const code = input.value.trim().toUpperCase();

  if (!/^\d{2}-[A-Z]{2}-\d{2}-[A-Z]{2}-\d{2}$/.test(code)) {
    setMsg("Ongeldig formaat.\nGebruik: 12-AB-34-CD-56");
    return;
  }

  btn.disabled = true;
  setMsg("Code controleren...");

  try {
    const r = await fetch("/api/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code })
    });

    const ct = r.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      const text = await r.text();
      throw new Error("Server antwoordde niet met JSON: " + text.slice(0, 120));
    }

    const data = await r.json();

    if (data.ok) {
      setMsg("Code ok! Doorsturen...", true);
      window.location.href = "/vault";
    } else {
      setMsg(data.error || "Ongeldige code.");
      btn.disabled = false;
    }
  } catch (err) {
    console.error(err);
    setMsg("Kan server niet bereiken of er is een fout.\nProbeer Ctrl+F5.");
    btn.disabled = false;
  }
});
