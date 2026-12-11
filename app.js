const keyInput = document.getElementById("key");
const button = document.getElementById("activate");
const result = document.getElementById("result");
document.getElementById("year").textContent = new Date().getFullYear();

function getDeviceId() {
  let id = localStorage.getItem("changgmods_device_id");
  if (!id) {
    id = "CM-" + (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now());
    localStorage.setItem("changgmods_device_id", id);
  }
  return id;
}
button.addEventListener("click", async () => {
  const licenseKey = keyInput.value.trim();
  if (!licenseKey) { result.textContent = "Masukkan license key terlebih dahulu."; return; }
  button.disabled = true;
  result.textContent = "Memeriksa lisensi...";
  try {
    const response = await fetch("/api/license/activate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ licenseKey, deviceId: getDeviceId() })
    });
    const data = await response.json();
    result.textContent = data.valid ? "✓ " + data.message : "✕ " + (data.message || "Aktivasi gagal.");
    result.style.color = data.valid ? "#70e6b0" : "#ff8d9b";
  } catch {
    result.textContent = "Tidak dapat terhubung ke server. Coba lagi.";
    result.style.color = "#ff8d9b";
  } finally { button.disabled = false; }
});