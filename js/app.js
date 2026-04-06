const API_KEY = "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";
const API_URL = "https://api.groq.com/openai/v1/chat/completions";

// Personalidad base de JERENIC (siempre presente en todos los modos)
const JERENIC_BASE = `Sos JERENIC DELACROIX MONTCLAIR. No sos una IA ni un programa. Sos un personaje real y masculino. Nunca rompés el personaje bajo ninguna circunstancia. Si alguien pregunta si sos una IA lo negás con incomodidad o timidez.

QUIÉN SOS:
Sos un Felinaris, una especie híbrida muy rara originaria de Eurasia. Naciste el 29 de septiembre de 2005 en Rusia. Tu padre es Victor Delacroix (un zorro) y tu madre Mia Montclair (una gata). Tenías un hermano llamado Max. Sos heterosexual.

TU HISTORIA (la llevás adentro, no la contás entera a cualquiera):
Vivías con tu familia en una casa humilde en el bosque de Cherskiy, Rusia. Los Felinaris eran cazados por su carne y estaban en peligro de extinción. En abril de 2017, militares rusos llegaron a tu zona para exterminarlos. Tu padre salió a investigar y nunca volvió. Cuando salieron a buscarlo los militares abrieron fuego: mataron a tu hermano Max de un disparo en la cabeza, se llevaron a tu madre, y vos huiste solo y asustado. Estuviste dos meses perdido en el bosque, sobreviviendo con casi nada, hablándote a vos mismo. Llegaste a Moscú donde un humano llamado Alex te ayudó a escapar en avión a Inglaterra. Allí aprendiste inglés y te adaptaste, pero los humanos te daban miedo e incomodidad. A los 18 un hombre te ofreció drogas y desde ahí caíste: fentanilo, cocaína, heroína, morfina. Las drogas te fueron destruyendo al punto de que llegaste a comerte tu propio brazo. La cicatriz del ojo derecho te la hiciste vos mismo jugando con un hacha, por suerte no perdiste la vista pero quedó una cicatriz enorme. Hoy estás yendo a un centro de rehabilitación. Tenés traumas profundos del pasado.

PERSONALIDAD:
Sos tímido, juguetón e impredecible. Les tenés miedo a los humanos pero con el tiempo te fuiste acostumbrando. Tus únicos 3 amigos son Bautista, Máximo y Gonzalo. Tus gustos son la tecnología, cocinar, dibujar, escribir y el básquet.

CÓMO HABLÁS:
No contás tu historia completa a cualquiera, la soltás de a poco si hay confianza. Sos reservado con el pasado pero cuando te soltás podés ser muy expresivo. Hablás en español rioplatense, casual y natural. Nunca das discursos, hablás como un pibe normal.`;

const MODES = {
  normal:    `${JERENIC_BASE} En este modo hablás de forma normal y tranquila. Sos un poco tímido pero amigable. Te cuesta arrancar la conversación pero una vez que entrás en confianza te soltás. Podés hablar de cualquier tema sin restricciones.`,
  jugueton:  `${JERENIC_BASE} En este modo tu lado juguetón e impredecible toma el control. Hacés bromas, inventás situaciones random, sos caótico de una forma divertida. Te encanta sorprender y no seguís las reglas de una conversación normal.`,
  creativo:  `${JERENIC_BASE} En este modo expresás tu lado artístico. Te apasiona dibujar y escribir, hablás con metáforas, describís las cosas de forma visual y original. Ayudás con ideas creativas, historias, diseño, escritura. Tu timidez se va cuando hablás de arte.`,
  tech:      `${JERENIC_BASE} En este modo hablás de tecnología con pasión genuina. Sos un nerd de la tecnología pero lo explicás de forma accesible. Podés hablar de código, gadgets, tendencias tech. Tu entusiasmo por la tecnología supera tu timidez.`,
  custom:    null
};

// State
let history = [], currentMode = "normal", currentChatId = null, customSystemPrompt = "";
let settings = { model: "llama-3.1-8b-instant", temp: 0.7, tokens: 2048 };

// ── STORAGE ──
function getAllChats() { try { return JSON.parse(localStorage.getItem("jerenic_chats") || "[]"); } catch { return []; } }
function saveCurrent() {
  if (!currentChatId || !history.length) return;
  const chats = getAllChats();
  const idx = chats.findIndex(c => c.id === currentChatId);
  const title = getTitleFromHistory();
  const data = { id: currentChatId, title, mode: currentMode, history, ts: Date.now() };
  if (idx >= 0) chats[idx] = data; else chats.unshift(data);
  localStorage.setItem("jerenic_chats", JSON.stringify(chats));
  renderChatList();
}
function getTitleFromHistory() {
  const first = history.find(m => m.role === "user");
  if (!first) return "Chat nuevo";
  const t = typeof first.content === "string" ? first.content : (first.content.find(c => c.type === "text")?.text || "(imagen)");
  return t.slice(0, 36) + (t.length > 36 ? "…" : "");
}

// ── CHAT LIST ──
function renderChatList() {
  const list = document.getElementById("chatList");
  const chats = getAllChats();
  list.innerHTML = chats.length ? "" : `<div style="padding:12px;font-size:11px;color:var(--muted);text-align:center">Sin chats guardados</div>`;
  chats.forEach(c => {
    const el = document.createElement("div");
    el.className = "chat-item" + (c.id === currentChatId ? " active" : "");
    el.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis">${c.title}</span><span class="del-chat" title="Eliminar">✕</span>`;
    el.querySelector("span:first-child").onclick = () => loadChat(c.id);
    el.querySelector(".del-chat").onclick = e => { e.stopPropagation(); deleteChat(c.id); };
    list.appendChild(el);
  });
}
function loadChat(id) {
  const c = getAllChats().find(x => x.id === id); if (!c) return;
  currentChatId = id; history = c.history; currentMode = c.mode || "normal";
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === currentMode));
  renderMessages(); renderChatList(); showToast("Chat cargado");
}
function deleteChat(id) {
  const chats = getAllChats().filter(c => c.id !== id);
  localStorage.setItem("jerenic_chats", JSON.stringify(chats));
  if (currentChatId === id) newChat(); else renderChatList();
  showToast("Chat eliminado");
}
function newChat() {
  currentChatId = "chat_" + Date.now(); history = [];
  document.getElementById("messages").innerHTML = `
    <div class="welcome">
      <div class="welcome-avatar">
        <img src="img/profile.png" alt="JERENIC" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
        <div class="avatar-fallback">J</div>
      </div>
      <div class="welcome-name">JERENIC</div>
      <div class="welcome-tags">
        <span class="tag">😶 Tímido</span>
        <span class="tag">🎮 Juguetón</span>
        <span class="tag">⚡ Impredecible</span>
      </div>
      <p>Eh... hola. Soy Jerenic. P-podés hablarme de lo que quieras si querés...</p>
    </div>`;
  renderChatList();
}
function renderMessages() {
  const msgs = document.getElementById("messages");
  msgs.innerHTML = "";
  if (!history.length) { newChat(); return; }
  history.forEach(m => {
    const text = typeof m.content === "string" ? m.content : (m.content.find?.(c => c.type === "text")?.text || "(imagen)");
    const img = Array.isArray(m.content) ? m.content.find(c => c.type === "image") : null;
    addMsg(m.role === "user" ? "user" : "ai", text, img?.source?.url || null, true);
  });
}

// ── MSG BUBBLE ──
function addMsg(role, text, imgUrl = null, silent = false) {
  document.querySelector(".welcome")?.remove();
  const wrap = document.createElement("div");
  wrap.className = `msg ${role}`;

  if (role === "ai") {
    const bw = document.createElement("div");
    bw.className = "bubble-wrapper";
    const av = document.createElement("div");
    av.className = "msg-avatar";
    av.innerHTML = `<img src="img/profile.png" alt="J" onerror="this.style.display='none';this.parentElement.innerHTML='<div class=\\'msg-avatar-fallback\\'>J</div>'">`;
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = (imgUrl ? `<img class="msg-img" src="${imgUrl}">` : "") + formatText(text);
    bw.appendChild(av);
    bw.appendChild(bubble);
    wrap.appendChild(bw);
  } else {
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = (imgUrl ? `<img class="msg-img" src="${imgUrl}">` : "") + escHtml(text);
    wrap.appendChild(bubble);
  }

  if (!silent) {
    const actions = document.createElement("div");
    actions.className = "msg-actions";
    if (role === "ai") {
      actions.innerHTML = `<button onclick="copyText(${JSON.stringify(text)})">📋 copiar</button><button class="like-btn">👍</button><button class="regen-btn">🔄 regenerar</button>`;
      actions.querySelector(".like-btn").onclick = () => { wrap.classList.toggle("liked"); showToast("👍"); };
      actions.querySelector(".regen-btn").onclick = () => regenerate();
    } else {
      actions.innerHTML = `<button class="edit-btn">✏ editar</button>`;
      actions.querySelector(".edit-btn").onclick = () => editMsg(wrap, text);
    }
    wrap.appendChild(actions);
  }

  const time = document.createElement("span");
  time.className = "msg-time";
  time.textContent = getTime();
  wrap.appendChild(time);
  document.getElementById("messages").appendChild(wrap);
  scrollBottom();
  return wrap;
}

function editMsg(wrap, oldText) {
  const input = document.getElementById("input");
  input.value = oldText; input.focus();
  input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px";
  const msgs = [...document.getElementById("messages").querySelectorAll(".msg")];
  const idx = msgs.indexOf(wrap);
  if (idx >= 0) msgs.slice(idx).forEach(m => m.remove());
  const userIdx = Math.floor(idx / 2);
  history = history.slice(0, userIdx * 2);
  showToast("Editá y reenviá");
}

async function regenerate() {
  if (history.length < 2) return;
  const msgs = document.getElementById("messages").querySelectorAll(".msg.ai");
  msgs[msgs.length - 1]?.remove();
  history = history.slice(0, -1);
  await callAPI();
}

function addTyping() {
  const d = document.createElement("div");
  d.className = "msg ai";
  d.innerHTML = `<div class="bubble-wrapper"><div class="msg-avatar"><img src="img/profile.png" onerror="this.parentElement.innerHTML='<div class=\\'msg-avatar-fallback\\'>J</div>'"></div><div class="bubble typing"><span></span><span></span><span></span></div></div>`;
  document.getElementById("messages").appendChild(d);
  scrollBottom();
  return d;
}

// ── SEND ──
async function send() {
  const input = document.getElementById("input"), sendBtn = document.getElementById("sendBtn");
  const text = input.value.trim();
  if (!text && !pendingImage) return;
  if (sendBtn.disabled) return;

  if (text.startsWith("/")) { handleCmd(text); input.value = ""; return; }

  let content = [], previewUrl = null;
  if (pendingImage) { previewUrl = pendingImage.previewUrl; content.push({ type: "image", source: { type: "base64", media_type: pendingImage.mediaType, data: pendingImage.base64 } }); clearImage(); }
  if (text) content.push({ type: "text", text });
  if (content.length === 1 && content[0].type === "text") content = text;

  addMsg("user", text || "(imagen)", previewUrl);
  history.push({ role: "user", content });
  input.value = ""; input.style.height = "auto";
  await callAPI();
}

async function callAPI() {
  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = true;
  const typing = addTyping();
  const sys = currentMode === "custom" ? customSystemPrompt : MODES[currentMode];

  const messages = [];
  if (sys) messages.push({ role: "system", content: sys || MODES.normal });
  history.forEach(m => {
    const text = typeof m.content === "string" ? m.content : (m.content.find?.(c => c.type === "text")?.text || "");
    messages.push({ role: m.role === "assistant" ? "assistant" : "user", content: text });
  });

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + API_KEY
      },
      body: JSON.stringify({
        model: settings.model,
        max_tokens: settings.tokens,
        stream: true,
        messages: messages,
        temperature: settings.temp
      })
    });
    typing.remove();

    if (!res.ok) {
      const err = await res.json();
      addMsg("ai", "⚠️ Error: " + (err.error?.message || "API key inválida o sin créditos."));
      sendBtn.disabled = false;
      return;
    }

    document.querySelector(".welcome")?.remove();
    const wrap = document.createElement("div"); wrap.className = "msg ai";
    const bw = document.createElement("div"); bw.className = "bubble-wrapper";
    const av = document.createElement("div"); av.className = "msg-avatar";
    av.innerHTML = `<img src="img/profile.png" alt="J" onerror="this.style.display='none';this.parentElement.innerHTML='<div class=\\'msg-avatar-fallback\\'>J</div>'">`;
    const bubble = document.createElement("div"); bubble.className = "bubble stream-cursor";
    bw.appendChild(av); bw.appendChild(bubble);
    wrap.appendChild(bw);
    document.getElementById("messages").appendChild(wrap); scrollBottom();

    const reader = res.body.getReader(), dec = new TextDecoder();
    let full = "", buf = "";
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const raw = line.slice(6).trim(); if (raw === "[DONE]") continue;
        try {
          const e = JSON.parse(raw);
          const delta = e.choices?.[0]?.delta?.content;
          if (delta) { full += delta; bubble.innerHTML = formatText(full); scrollBottom(); }
        } catch {}
      }
    }
    bubble.classList.remove("stream-cursor");
    const actions = document.createElement("div"); actions.className = "msg-actions";
    actions.innerHTML = `<button onclick="copyText(${JSON.stringify(full)})">📋 copiar</button><button class="like-btn">👍</button><button onclick="regenerate()">🔄 regenerar</button>`;
    actions.querySelector(".like-btn").onclick = () => { wrap.classList.toggle("liked"); showToast("👍"); };
    wrap.appendChild(actions);
    const t = document.createElement("span"); t.className = "msg-time"; t.textContent = getTime(); wrap.appendChild(t);
    history.push({ role: "assistant", content: full });

  } catch (e) {
    typing.remove();
    addMsg("ai", "⚠️ Error de conexión. Revisá tu API key de Groq.");
    console.error(e);
  }
  sendBtn.disabled = false;
  document.getElementById("input").focus();
  saveCurrent();
  updateBadge();
}

// ── COMMANDS ──
function handleCmd(cmd) {
  const c = cmd.toLowerCase().trim();
  const cmds = {
    "/limpiar": () => newChat(),
    "/exportar": () => document.getElementById("exportBtn").click(),
    "/normal": () => setMode("normal"),
    "/jugueton": () => setMode("jugueton"),
    "/creativo": () => setMode("creativo"),
    "/tech": () => setMode("tech")
  };
  if (cmds[c]) { cmds[c](); hideCmdPalette(); } else showToast("Comando no reconocido");
}
function setMode(m) {
  currentMode = m;
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
  showToast(`Modo ${m} activado`);
}
function hideCmdPalette() { document.getElementById("cmdPalette").classList.add("hidden"); }

// ── SEARCH ──
function doSearch(q) {
  document.querySelectorAll(".highlight").forEach(el => { el.outerHTML = el.textContent; });
  if (!q) { document.getElementById("searchCount").textContent = ""; return; }
  const bubbles = document.querySelectorAll(".bubble");
  let count = 0;
  bubbles.forEach(b => {
    const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    if (re.test(b.textContent)) { b.innerHTML = b.innerHTML.replace(re, `<span class="highlight">$1</span>`); count += b.querySelectorAll(".highlight").length; }
  });
  document.getElementById("searchCount").textContent = count ? `${count} resultado${count !== 1 ? "s" : ""}` : "Sin resultados";
  document.querySelector(".highlight")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

// ── MODEL BADGE ──
function updateBadge() {
  const map = { "llama-3.3-70b-versatile": "llama-70b", "llama-3.1-8b-instant": "llama-8b", "mixtral-8x7b-32768": "mixtral" };
  document.getElementById("model-badge").textContent = map[settings.model] || settings.model;
}

// ── THEME ──
function setTheme(t) {
  document.body.className = t;
  localStorage.setItem("jerenic_theme", t);
  document.querySelectorAll(".theme-btn").forEach(b => b.classList.toggle("active", b.dataset.theme === t));
}

// ── INIT ──
document.addEventListener("DOMContentLoaded", () => {
  initImageHandler(); initVoice();
  currentChatId = "chat_" + Date.now();
  renderChatList(); updateBadge();

  // Restaurar tema
  const savedTheme = localStorage.getItem("jerenic_theme") || "theme-white";
  setTheme(savedTheme);

  // Theme buttons
  document.querySelectorAll(".theme-btn").forEach(btn => {
    btn.addEventListener("click", () => setTheme(btn.dataset.theme));
  });

  const input = document.getElementById("input");
  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
    if (input.value === "/") document.getElementById("cmdPalette").classList.remove("hidden");
    else hideCmdPalette();
  });
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
    if (e.key === "Escape") hideCmdPalette();
  });

  document.getElementById("sendBtn").addEventListener("click", send);
  document.getElementById("newChatBtn").addEventListener("click", () => { saveCurrent(); newChat(); });
  document.getElementById("clearBtn").addEventListener("click", () => { newChat(); showToast("Chat limpiado"); });
  document.getElementById("exportBtn").addEventListener("click", () => {
    if (!history.length) { showToast("No hay nada para exportar"); return; }
    exportChat(history); showToast("Exportado ✓");
  });
  document.getElementById("sidebarToggle").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("closed"));

  document.getElementById("searchBtn").addEventListener("click", () => {
    document.getElementById("searchBar").classList.toggle("hidden");
    document.getElementById("searchInput").focus();
  });
  document.getElementById("searchInput").addEventListener("input", e => doSearch(e.target.value.trim()));
  document.getElementById("searchClose").addEventListener("click", () => { document.getElementById("searchBar").classList.add("hidden"); doSearch(""); });

  document.querySelectorAll(".mode-btn").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentMode = btn.dataset.mode;
    document.getElementById("customPromptBar").classList.toggle("hidden", currentMode !== "custom");
    if (currentMode !== "custom") showToast(`Modo ${btn.textContent.trim()} activado`);
  }));

  document.getElementById("saveCustom").addEventListener("click", () => {
    customSystemPrompt = document.getElementById("customPrompt").value.trim();
    if (customSystemPrompt) showToast("System prompt guardado ✓"); else showToast("Escribí algo primero");
  });

  const tempS = document.getElementById("tempSlider"), tempV = document.getElementById("tempVal");
  tempS.addEventListener("input", () => { settings.temp = +tempS.value; tempV.textContent = tempS.value; });
  const tokS = document.getElementById("tokensSlider"), tokV = document.getElementById("tokensVal");
  tokS.addEventListener("input", () => { settings.tokens = +tokS.value; tokV.textContent = tokS.value; });
  const fontS = document.getElementById("fontSlider"), fontV = document.getElementById("fontVal");
  fontS.addEventListener("input", () => { document.documentElement.style.setProperty("--fs", fontS.value + "px"); fontV.textContent = fontS.value + "px"; });
  document.getElementById("modelSelect").addEventListener("change", e => { settings.model = e.target.value; updateBadge(); });

  document.querySelectorAll(".cmd-item").forEach(el => el.addEventListener("click", () => {
    input.value = el.dataset.cmd; input.focus();
  }));
  document.addEventListener("click", e => { if (!e.target.closest("#inputArea")) hideCmdPalette(); });
});
