const $ = id => document.getElementById(id);
const FOCUS = 25 * 60 * 1000;

function load() {
  try { return JSON.parse(localStorage.getItem("tasks")) || []; }
  catch { return []; }
}
let tasks = load();
let endTime = null;
let left = FOCUS;

function save() {
  try { localStorage.setItem("tasks", JSON.stringify(tasks)); } catch {}
}

function timeLeft(due) {
  const ms = new Date(due) - Date.now();
  if (ms <= 0) return "Time over";
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 86400)}d ${Math.floor(s / 3600) % 24}h ${Math.floor(s / 60) % 60}m ${s % 60}s`;
}

function render() {
  tasks.sort((a, b) => new Date(a.due) - new Date(b.due));
  $("list").replaceChildren(...tasks.map((t, i) => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    const del = document.createElement("button");
    text.dataset.due = t.due;
    text.dataset.title = t.title;
    del.textContent = "Done";
    del.onclick = () => { tasks.splice(i, 1); save(); render(); };
    li.append(text, del);
    return li;
  }));
  tick();
}

function tick() {
  $("clock").textContent = new Date().toLocaleString();
  document.querySelectorAll("[data-due]").forEach(el => {
    el.textContent = `${el.dataset.title}: ${timeLeft(el.dataset.due)}`;
    el.className = new Date(el.dataset.due) - Date.now() < 3 * 86400000 ? "urgent" : "";
  });
  const next = tasks.find(t => new Date(t.due) > Date.now());
  $("next").textContent = next
    ? `Study next: ${next.title} (${timeLeft(next.due)} left)`
    : "Add an exam or assignment to see what to study next.";
  if (endTime) {
    left = Math.max(0, endTime - Date.now());
    if (left === 0) {
      endTime = null;
      left = FOCUS;
      $("start").textContent = "Start focus";
      alert("Focus session complete. Take a 5 minute break.");
    }
  }
  const s = Math.ceil(left / 1000);
  $("timer").style.setProperty("--p", `${left / FOCUS * 100}%`);
  $("timer").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

$("form").onsubmit = e => {
  e.preventDefault();
  tasks.push({ title: $("title").value.trim(), due: $("due").value });
  save();
  e.target.reset();
  render();
};

$("start").onclick = () => {
  if (endTime) { left = endTime - Date.now(); endTime = null; }
  else endTime = Date.now() + left;
  $("start").textContent = endTime ? "Pause" : "Start focus";
  tick();
};

$("reset").onclick = () => {
  endTime = null;
  left = FOCUS;
  $("start").textContent = "Start focus";
  tick();
};

window.addEventListener("storage", () => { tasks = load(); render(); });
render();
setInterval(tick, 1000);

function readSpends() {
  try { return JSON.parse(localStorage.getItem("spends")) || []; }
  catch { return []; }
}
let spends = readSpends();
function showSpends() {
  const now = new Date();
  const month = now.toDateString().slice(4, 7) + now.getFullYear();
  const mine = spends.filter(s => s.month === month);
  $("total").textContent = `Total: ₹${mine.reduce((a, s) => a + s.amt, 0)}`;
  $("spends").replaceChildren(...mine.map(s => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    const del = document.createElement("button");
    text.textContent = `${s.what}: ₹${s.amt}`;
    del.textContent = "Remove";
    del.onclick = () => { spends.splice(spends.indexOf(s), 1); saveSpends(); };
    li.append(text, del);
    return li;
  }));
}
function saveSpends() {
  try { localStorage.setItem("spends", JSON.stringify(spends)); } catch {}
  showSpends();
}
$("money").onsubmit = e => {
  e.preventDefault();
  const now = new Date();
  const month = now.toDateString().slice(4, 7) + now.getFullYear();
  spends.push({ what: $("what").value, amt: Number($("amt").value), month });
  saveSpends();
  e.target.reset();
};
window.addEventListener("storage", () => { spends = readSpends(); showSpends(); });
showSpends();

const MODELS = ["gemini-flash-latest", "gemini-3.5-flash-lite"];
const history = [];

async function askAI(prompt, image) {
  if (window.claude) {
    const sample = await window.claude.use("sample");
    if (!sample) throw new Error("AI is not available in this view.");
    return (await sample(prompt, image ? { cache: false, images: [image] } : { cache: false })).text;
  }
  let key = "";
  try { key = localStorage.getItem("geminiKey") || ""; } catch {}
  if (!key) {
    key = (prompt_ => prompt_ && prompt_.trim())(window.prompt("Paste your Gemini API key (from aistudio.google.com)"));
    if (!key) throw new Error("A Gemini API key is needed to chat.");
  }
  const parts = [{ text: prompt }];
  if (image) {
    const url = await new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(image); });
    parts.push({ inline_data: { mime_type: "image/jpeg", data: url.split(",")[1] } });
  }
  for (const model of MODELS) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts }] })
    });
    if (res.ok) {
      try { localStorage.setItem("geminiKey", key); } catch {}
      const data = await res.json();
      return data.candidates[0].content.parts.map(p => p.text || "").join("");
    }
    if (res.status === 400 || res.status === 403) {
      try { localStorage.removeItem("geminiKey"); } catch {}
      throw new Error("Request refused. Check your API key and try again.");
    }
  }
  throw new Error("The AI is busy. Try again in a minute.");
}

function bubble(text) {
  const p = document.createElement("p");
  p.textContent = text;
  $("chat").append(p);
  return p;
}

async function chat(question) {
  if ($("send").disabled) return;
  $("send").disabled = true;
  bubble("You: " + question);
  const reply = bubble("Thinking...");
  const prompt = `You are a helpful assistant for a college student in India. Answer simply, with an example. For earning ideas, suggest only legal ones and warn about scams that ask for fees.
Deadlines: ${JSON.stringify(tasks)}
Expenses in rupees: ${JSON.stringify(spends)}
Earlier chat: ${JSON.stringify(history.slice(-6))}
Question: ${question}`;
  try {
    const answer = await askAI(prompt);
    reply.textContent = answer;
    history.push({ question, answer });
  } catch (err) {
    reply.textContent = err.message || "Could not get an answer. Try again.";
  }
  $("send").disabled = false;
}

$("ask").onsubmit = e => {
  e.preventDefault();
  chat($("q").value);
  $("q").value = "";
};
document.querySelectorAll("[data-q]").forEach(b => b.onclick = () => chat(b.dataset.q));

async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise(done => canvas.toBlob(done, "image/jpeg", 0.85));
}

$("photos").onchange = async e => {
  const files = [...e.target.files];
  e.target.value = "";
  $("photos").disabled = true;
  for (const [i, file] of files.entries()) {
    const reply = bubble(`Solving photo ${i + 1} of ${files.length}...`);
    try {
      const answer = await askAI("You are a B.Tech tutor. Solve every question in this photo step by step, with a short example where useful. If any part is unreadable, say so.", await shrink(file));
      reply.textContent = `Photo ${i + 1}\n${answer}`;
    } catch (err) {
      reply.textContent = `Photo ${i + 1}: ${err.message || "could not be solved. Try again."}`;
    }
  }
  $("photos").disabled = false;
};