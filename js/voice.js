// ── VOICE ──
function initVoice() {
  const voiceBtn = document.getElementById("voiceBtn");
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    voiceBtn.style.display = "none"; return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const rec = new SR();
  rec.lang = "es-AR"; rec.continuous = false; rec.interimResults = false;
  let listening = false;
  voiceBtn.addEventListener("click", () => {
    if (listening) { rec.stop(); return; }
    rec.start(); listening = true; voiceBtn.textContent = "🔴";
  });
  rec.onresult = e => {
    const t = e.results[0][0].transcript;
    document.getElementById("input").value = t;
    showToast("🎤 " + t);
  };
  rec.onend = () => { listening = false; voiceBtn.textContent = "🎤"; };
  rec.onerror = () => { listening = false; voiceBtn.textContent = "🎤"; showToast("Error de voz"); };
}
