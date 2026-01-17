const timerEl = document.getElementById("timer");
const footerEl = document.getElementById("remaining-footer");
const logoutBtn = document.getElementById("logout");

logoutBtn.addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  window.location.href = "/login.html";
});

function msToHuman(ms) {
  if (ms <= 0) return "0 uur";
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes - days * 24 * 60) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days} dagen ${hours} uur`;
  if (hours > 0) return `${hours} uur ${minutes} min`;
  return `${minutes} min`;
}

async function refreshRemaining() {
  try {
    const r = await fetch("/api/status");

    // Als server zegt: geen toegang meer
    if (r.status === 401) {
      showExpiredPopup();
      return;
    }

    const data = await r.json();
    if (!data.ok) return;

    const remainingMs = data.expiresAtMs - Date.now();

    if (remainingMs <= 0) {
      showExpiredPopup();
      return;
    }

    const human = msToHuman(remainingMs);
    timerEl.textContent = `Nog ${human} toegang`;
    footerEl.textContent = `Resterende tijd: ${human}`;

    setTimeout(refreshRemaining, 60000);
  } catch (e) {
    console.error(e);
  }
}


refreshRemaining();

function showExpiredPopup() {
  alert(
    "❌ Toegang verlopen\n\n" +
    "Sorry, je toegangscode is vervallen.\n\n" +
    "Je kan altijd een nieuwe code kopen via:\n" +
    "www.jouwwebsite.be"
  );

  // Uitloggen & terug naar login
  fetch("/api/logout", { method: "POST" }).finally(() => {
    window.location.href = "/login.html";
  });
}

