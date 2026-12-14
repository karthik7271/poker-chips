// Chip Table client — vanilla JS, polls the server for table state.
// The same engine runs here so your own taps show instantly (the server confirms).
import { handle, owedBy, owedTo, position } from "/game.js";
import { installChipSprites, pilesFor, layoutFor, tableCanvas, paintRoom, flyChips, flyCard, burst, ripple, shake, center, clearFx } from "/scene.js";
const $app = document.getElementById("app");
const $toast = document.getElementById("toast");

const S = {
  incoming: new Set(),
  me: localStorage.getItem("pid") || (() => {
    const id = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^a-zA-Z0-9-]/g, "");
    localStorage.setItem("pid", id);
    return id;
  })(),
  name: localStorage.getItem("name") || "",
  code: null,
  room: null,
  homeTab: new URLSearchParams(location.search).get("t") ? "join" : "create",
  sheet: null, // 'menu' | 'invite' | {editStack:id}
  raiseTo: null,
  raiseOpen: false,
  picks: null, // showdown winner picks [[ids]]
  offline: false,
  busy: false,
};

// ---------- utils ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => Number(n).toLocaleString("en-US");
const short = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + "M" : n >= 1e4 ? (n / 1e3).toFixed(n % 1e3 ? 1 : 0) + "K" : fmt(n));
function hue(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) % 360; }
const avColor = (p) => `hsl(${hue(p.id)} 30% 36%)`;
const initial = (n) => (n.trim()[0] || "?").toUpperCase();

let toastT;
function toast(msg, err = false) {
  $toast.textContent = msg;
  $toast.className = "toast show" + (err ? " err" : "");
  clearTimeout(toastT);
  toastT = setTimeout(() => ($toast.className = "toast" + (err ? " err" : "")), 2600);
}

// Reminder to turn the community cards, shown on every phone for a few seconds
const FLIPS = {
  flop: ["Flip the flop", "Turn over 3 cards", 3],
  turn: ["Flip the turn", "Turn over the 4th card", 1],
  river: ["Flip the river", "Turn over the 5th card", 1],
};
let flipT;
function flipCue(street, prevStreet) {
  let cue = FLIPS[street];
  if (street === "showdown" && ["preflop", "flop", "turn"].includes(prevStreet)) {
    const left = { preflop: 5, flop: 2, turn: 1 }[prevStreet];
    cue = ["Run out the board", left === 1 ? "Turn over the last card" : `Turn over the remaining ${left} cards`, left];
  }
  if (!cue) return;
  let el = document.getElementById("flip");
  if (!el) {
    el = document.createElement("div");
    el.id = "flip"; el.className = "flip"; el.setAttribute("role", "status");
    el.onclick = () => el.classList.remove("show");
    document.body.appendChild(el);
  }
  const [title, sub, n] = cue;
  el.innerHTML = `<div class="flip-card"><div class="flip-backs">${'<span class="fb"></span>'.repeat(n)}</div><b>${title}</b><span>${sub}</span></div>`;
  el.classList.remove("show");
  clearTimeout(flipT);
  // wait for the chips to be swept in and the cards to land first
  flipT = setTimeout(() => {
    el.classList.add("show");
    navigator.vibrate?.(40);
    flipT = setTimeout(() => el.classList.remove("show"), 2800);
  }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1500);
}

// tiny chip "clack" sound
let actx;
function clack(n = 2) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < n; i++) {
      const t = actx.currentTime + i * 0.06;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(2400 + Math.random() * 800, t);
      o.frequency.exponentialRampToValueAtTime(900, t + 0.05);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.08);
    }
  } catch {}
}

// side-on chip stacks that grow with the amount; `from` marks where newly added chips start (they drop in)
const chipCount = (amount) => pilesFor(amount, S.room?.settings.bb || 10).reduce((a, p) => a + p.k, 0);
function chipsHTML(amount, maxPiles = 3, maxPer = 6, large = false, from = Infinity) {
  let n = 0;
  return `<div class="stack${large ? " lg" : ""}" aria-hidden="true">${pilesFor(amount, S.room?.settings.bb || 10, maxPiles, maxPer).map((c, pi) =>
    `<div class="pile" style="--n:${c.k}">${Array.from({ length: c.k }, (_, i) => {
      const drop = n >= from, delay = drop ? (n - from) * 28 : 0;
      n++;
      return `<i class="chip d${c.d} v${(i * 7 + pi) % 3}${drop ? " drop" : ""}" style="--i:${i};--j:${(((i * 37 + pi * 11) % 5) - 2) * 0.5}px;--d:${delay}ms"></i>`;
    }).join("")}</div>`).join("")}</div>`;
}

// ---------- api ----------
const affinity = (code) => (code ? { "x-vercel-affinity-id": `poker-room-${code}` } : {});
function snapshot(code) {
  if (S.base && S.base.code === code) return S.base;
  try { return JSON.parse(localStorage.getItem(`room:${code}`) || "null"); } catch { return null; }
}
async function api(body) {
  const code = body.code || S.code;
  const payload = { playerId: S.me, code, ...body };
  if (code && body.type !== "create") payload.snapshot = snapshot(code);
  const r = await fetch("/api/room", { method: "POST", headers: { "Content-Type": "application/json", ...affinity(code) }, body: JSON.stringify(payload) });
  const j = await r.json().catch(() => ({ error: "Network error" }));
  if (!r.ok) throw new Error(j.error || "Something went wrong");
  return j.room;
}
// Apply the action locally first (instant), then let the server confirm or correct it.
async function send(body, { sound = 0 } = {}) {
  if (S.busy) return;
  const base = S.base;
  if (base) {
    try {
      const guess = structuredClone(base);
      handle(guess, S.me, body);
      setRoom(guess, { server: false });
    } catch (e) {
      toast(e.message, true); // same rules as the server, so we can refuse right away
      return false;
    }
  }
  if (sound) clack(sound);
  S.busy = true;
  try {
    setRoom(await api(body), { force: true });
    return true;
  } catch (e) {
    if (base) setRoom(base, { force: true });
    toast(e.message, true);
    return false;
  } finally {
    S.busy = false;
  }
}

let pollT, lastTurnHand = null;
async function poll() {
  clearTimeout(pollT);
  if (!S.code) return;
  if (S.busy) { pollT = setTimeout(poll, 250); return; } // an action is in flight
  try {
    const r = await fetch(`/api/room?code=${S.code}&v=${S.base?.version || 0}`, { cache: "no-store", headers: affinity(S.code) });
    const j = await r.json();
    if (r.status === 404 || j.behind) {
      // server lost or has an older copy: restore it from this phone
      if (S.base) { try { setRoom(await api({ type: "sync" }), { fromPoll: true }); } catch {} }
      else { toast("This table no longer exists", true); leaveLocal(); return; }
    } else if (!r.ok) throw new Error("bad status");
    if (S.offline) { S.offline = false; render(); }
    if (j.room && !S.busy) setRoom(j.room, { fromPoll: true });
  } catch {
    if (!S.offline) { S.offline = true; render(); }
  }
  const live = S.room?.hand && S.room.hand.street !== "done";
  pollT = setTimeout(poll, document.hidden ? 5000 : live ? 700 : 1200);
}
document.addEventListener("visibilitychange", () => !document.hidden && poll());

function setRoom(room, { fromPoll = false, server = true, force = false } = {}) {
  const prev = S.room;
  if (!force && prev && prev.code === room.code && room.version < prev.version) return; // ignore stale copies
  S.room = room;
  if (server) {
    S.base = room;
    try { localStorage.setItem(`room:${room.code}`, JSON.stringify(room)); } catch {}
  }
  if (room.ended && !prev?.ended && prev?.code === room.code) S.sheet = "recap";
  // tell everyone about loans as they happen
  if (fromPoll && prev && prev.code === room.code) {
    const seen = prev.log.at(-1)?.t || 0;
    room.log.filter((l) => l.kind === "loan" && l.t > seen).forEach((l) => toast(l.text));
    const ask = (room.requests || []).find((q) => q.to === S.me && q.status === "pending");
    if (ask && !(prev.requests || []).some((q) => q.id === ask.id)) navigator.vibrate?.([80, 60, 80]);
  }
  if (!room.players.find((p) => p.id === S.me)) {
    if (fromPoll && prev) { toast("You left the table"); leaveLocal(); return; }
  }
  const h = room.hand;
  if (prev && prev.code === room.code && h && prev.hand?.no === h.no && prev.hand.street !== h.street) flipCue(h.street, prev.hand.street);
  // new street or hand: reset raise UI
  if (!prev || prev.hand?.street !== h?.street || prev.hand?.no !== h?.no) { S.raiseOpen = false; S.raiseTo = null; }
  if (h?.street === "showdown" && (!S.picks || S.picks.length !== h.pots.length || prev?.hand?.no !== h.no || prev?.hand?.street !== "showdown")) {
    S.picks = h.pots.map(() => []);
  }
  // sounds/vibration on others' chip actions & my turn
  if (fromPoll && prev && prev.version !== room.version && h) {
    const tot = (x) => x?.hand?.seats.reduce((a, s) => a + s.total, 0) || 0;
    if (tot(room) > tot(prev) && prev.hand?.no === h.no) clack(2);
    const mine = h.seats[h.toAct]?.id === S.me;
    const key = `${h.no}-${h.street}-${room.version}`;
    if (mine && lastTurnHand !== key) { lastTurnHand = key; navigator.vibrate?.([60, 40, 60]); }
  }
  if (prev && prev.hand?.street !== "done" && h?.street === "done" && h.winners) clack(5);
  render();
}

function leaveLocal() {
  clearTimeout(pollT);
  clearFx(); S.shown = null; S.incoming.clear();
  if (S.code) localStorage.removeItem(`room:${S.code}`);
  S.code = null; S.room = null; S.base = null;
  localStorage.removeItem("code");
  history.replaceState(null, "", "/");
  render();
}

function enterTable(room) {
  S.code = room.code;
  localStorage.setItem("code", room.code);
  history.replaceState(null, "", `/?t=${room.code}`);
  setRoom(room);
  poll();
}

// ---------- derived ----------
function view() {
  const r = S.room, h = r.hand;
  const me = r.players.find((p) => p.id === S.me);
  const inHand = h && h.street !== "done";
  const mySeat = h?.seats.find((s) => s.id === S.me);
  const myTurn = inHand && h.toAct >= 0 && h.seats[h.toAct].id === S.me;
  const totalPot = h ? h.seats.reduce((a, s) => a + s.total, 0) : 0;
  const centerPot = h ? h.seats.reduce((a, s) => a + s.total - s.bet, 0) : 0;
  return { r, h, me, inHand, mySeat, myTurn, totalPot, centerPot, isHost: r.hostId === S.me };
}

// ---------- render ----------
function render() {
  if (!S.code || !S.room) return renderHome();
  renderTable();
}

const CROWN = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5L3 7z"/></svg>`;
const SHARE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14"/></svg>`;
const CARDS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="11" height="15" rx="2" transform="rotate(-12 8.5 13.5)"/><rect x="10" y="3" width="11" height="15" rx="2"/></svg>`;
const MENU = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;

function renderHome() {
  const urlCode = new URLSearchParams(location.search).get("t") || "";
  const hosting = S.homeTab === "create";
  $app.innerHTML = `
  <main class="home">
    <div class="preview" aria-hidden="true">
      <div class="felt-disc"></div>
      <div class="spin s1 d100"><i></i><i></i><i></i></div>
      <div class="hero-card c1"><b>A</b><span>\u2660</span></div>
      <div class="hero-card c2 red"><b>K</b><span>\u2665</span></div>
      <div class="spin s2 d5"><i></i><i></i><i></i></div>
      <div class="hero-stacks a">${chipsHTML(1130, 3, 8, true)}</div>
      <div class="hero-stacks b">${chipsHTML(630, 3, 8, true)}</div>
    </div>
    <h1 class="wordmark">Chip Table</h1>
    <p class="lede">Deal real cards. Everyone bets from their own phone.</p>
    <div class="form">
      <div class="field"><label for="name">Your name</label><input id="name" class="input" maxlength="16" placeholder="What should the table call you?" value="${esc(S.name)}" autocomplete="nickname"/></div>
      <div class="seg" role="tablist">
        <button role="tab" aria-selected="${hosting}" data-tab="create" class="${hosting ? "on" : ""}">Host a table</button>
        <button role="tab" aria-selected="${!hosting}" data-tab="join" class="${!hosting ? "on" : ""}">Join a table</button>
      </div>
      ${hosting ? `
        <div class="row">
          <div class="field"><label for="sb">Small blind</label><input id="sb" class="input numeric" type="number" inputmode="numeric" value="5"/></div>
          <div class="field"><label for="bb">Big blind</label><input id="bb" class="input numeric" type="number" inputmode="numeric" value="10"/></div>
          <div class="field"><label for="stack">Buy-in</label><input id="stack" class="input numeric" type="number" inputmode="numeric" value="1000"/></div>
        </div>
        <button id="create" class="btn primary block">Open a table</button>
      ` : `
        <div class="field"><label for="code">Table code</label><input id="code" class="input code" maxlength="4" placeholder="ABCD" value="${esc(urlCode)}" autocapitalize="characters" autocomplete="off"/></div>
        <button id="join" class="btn primary block">Take a seat</button>
      `}
    </div>
    <p class="note">${hosting ? "You'll get a 4-letter code to share with the table." : "Ask the host for the 4-letter code, or open the link they sent."} Tables stay open for 24 hours after the last bet.</p>
    <button class="link" id="homeRanks" style="margin-top:16px;align-self:flex-start">Which hand wins? See the rankings</button>
  </main>
  ${S.sheet === "ranks" ? `<div class="sheet-bg" id="sheetBg"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Hand rankings"><div class="grab"></div>${ranksHTML()}</div>` : ""}`;
  const nameEl = $app.querySelector("#name");
  const getName = () => {
    const n = nameEl.value.trim();
    if (!n) { toast("Add your name so the table knows who's betting", true); nameEl.focus(); return null; }
    S.name = n; localStorage.setItem("name", n); return n;
  };
  $app.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { S.name = nameEl.value; S.homeTab = b.dataset.tab; renderHome(); });
  const openRanks = (on) => () => { S.name = nameEl.value; S.sheet = on ? "ranks" : null; renderHome(); };
  $app.querySelector("#homeRanks").onclick = openRanks(true);
  ["#sheetBg", "#closeSheet"].forEach((q) => { const el = $app.querySelector(q); if (el) el.onclick = openRanks(false); });
  $app.querySelector("#create")?.addEventListener("click", async (e) => {
    const name = getName(); if (!name) return;
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = "Opening the table…";
    try {
      const room = await api({ type: "create", name, settings: { sb: $app.querySelector("#sb").value, bb: $app.querySelector("#bb").value, startingStack: $app.querySelector("#stack").value } });
      enterTable(room);
      S.sheet = "invite"; render();
    } catch (err) { toast(err.message, true); btn.disabled = false; btn.textContent = "Open a table"; }
  });
  const joinBtn = $app.querySelector("#join");
  if (joinBtn) {
    const codeEl = $app.querySelector("#code");
    codeEl.oninput = () => (codeEl.value = codeEl.value.toUpperCase().replace(/[^A-Z]/g, ""));
    joinBtn.onclick = async () => {
      const name = getName(); if (!name) return;
      const code = codeEl.value.trim().toUpperCase();
      if (code.length !== 4) return toast("Table codes are 4 letters", true);
      joinBtn.disabled = true; joinBtn.textContent = "Finding your seat…";
      let lastErr;
      for (let i = 0; i < 4; i++) {
        try { S.code = code; enterTable(await api({ type: "join", name, code })); return; }
        catch (err) { lastErr = err; if (!/not found/i.test(err.message)) break; await new Promise((r) => setTimeout(r, 1200)); }
      }
      S.code = null; toast(lastErr.message, true); joinBtn.disabled = false; joinBtn.textContent = "Take a seat";
    };
  }
}

const STREET = { preflop: "Pre-flop", flop: "Flop", turn: "Turn", river: "River", showdown: "Showdown", done: "Hand over" };
const DEALT = { preflop: 0, flop: 3, turn: 4, river: 5, showdown: 5, done: 0 };
const TAG = { Fold: "Folded", Check: "Checked", Call: "Called", Bet: "Bet", Raise: "Raised", "All-in": "All in", SB: "Small blind", BB: "Big blind" };
const nameOf = (r, id) => esc(r.players.find((p) => p.id === id)?.name || "Someone");

function renderTable() {
  const v = view();
  const { r, h } = v;
  const landscape = innerWidth > innerHeight;
  const players = [...r.players].sort((a, b) => a.seat - b.seat);
  const myI = Math.max(0, players.findIndex((p) => p.id === S.me));
  const ordered = players.slice(myI).concat(players.slice(0, myI));
  const n = ordered.length;
  const pos = ordered.map((p, i) => {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / Math.max(n, 2);
    return { p, cos: Math.cos(a), sin: Math.sin(a) };
  });
  // positions are on the table plane: u is left/right, v is far/near, both -1..1
  const at = (u, v) => `data-u="${u.toFixed(3)}" data-v="${v.toFixed(3)}"`;
  const prevRoom = S.shown?.code === r.code ? S.shown : null;
  const anchors = prevRoom ? readAnchors() : null;
  const plan = prevRoom && prevRoom !== r && !document.hidden ? planMotion(prevRoom, r) : [];
  const hid = (k) => `data-k="${k}"${S.incoming.has(k) ? ' data-in="1"' : ""}`;
  const raising = S.raiseOpen && v.myTurn;

  const seatHTML = pos.map((o) => {
    const p = o.p;
    const s = h?.seats.find((x) => x.id === p.id);
    const isTurn = v.inHand && h.toAct >= 0 && h.seats[h.toAct].id === p.id;
    const won = h?.street === "done" && (h.winners || []).some((w) => w.ids.includes(p.id));
    const cls = ["seat", p.id === S.me && "me", isTurn && "turn", won && "winner", s?.folded && v.inHand && "folded", (v.inHand && !s) || p.sittingOut ? "out" : ""].filter(Boolean).join(" ");
    const sub = p.sittingOut ? "Away" : s?.folded && v.inHand ? "Folded" : "";
    const hole = v.inHand && s && !s.folded ? `<div class="hole" ${hid("hole-" + p.id)}><i class="cardback"></i><i class="cardback"></i></div>` : "";
    return `<div class="${cls}" data-seat="${p.id}" ${at(o.cos * 0.9, o.sin * 0.93)}>
      ${hole}<div class="avatar" style="--av:${avColor(p)}">${esc(initial(p.name))}${r.hostId === p.id ? `<span class="host" title="Host">${CROWN}</span>` : ""}</div>
      <div class="plate"><div class="nm">${esc(p.name)}</div><div class="st">${sub ? `<span class="sub">${sub}</span>` : short(p.stack)}</div>${(() => { const o = owedBy(r, p.id).reduce((a, l) => a + l.lent - l.repaid, 0); return o ? `<div class="owes">owes ${short(o)}</div>` : ""; })()}</div>
    </div>`;
  }).join("");

  // bets sit between the seat and the pot
  const betAt = (o) => {
    if (landscape && Math.abs(o.cos) <= 0.3) return [-0.27, o.sin * 0.55];
    if (Math.abs(o.cos) <= 0.3) return [o.cos * 0.9, o.sin * (o.sin > 0 ? 0.5 : 0.53)];
    if (!landscape && o.sin > 0.5) return [Math.sign(o.cos) * 0.4, o.sin * 0.93 - 0.31];
    return [Math.sign(o.cos) * 0.45, o.sin * 0.93 + (Math.abs(o.sin) < 0.2 ? -0.17 : o.sin < 0 ? 0.2 : -0.2)];
  };
  const WORD = { Call: "Call", Raise: "Raise", Bet: "Bet", "All-in": "All in", SB: "SB", BB: "BB", Check: "Check" };
  const betHTML = h ? pos.map((o) => {
    const s = h.seats.find((x) => x.id === o.p.id);
    if (!s || h.street === "done") return "";
    if (raising && s.id === S.me) return "";
    if (h.street === "showdown" && s.lastAction !== "All-in") return "";
    if (!s.bet && s.lastAction !== "Check") return "";
    const word = WORD[s.lastAction];
    const label = s.lastAction === "Check" ? `<span class="w">Check</span>` : `${word ? `<span class="w">${word}</span>` : ""}${short(s.bet)}`;
    return `<div class="bet ${s.lastAction === "All-in" ? "allin" : ""}" data-bet="${s.id}" ${hid("bet-" + s.id)} ${at(...betAt(o))}>${s.bet ? chipsHTML(s.bet, 3, 8) : ""}<span class="v">${label}</span></div>`;
  }).join("") : "";

  // your stack building up while you size a raise
  let previewHTML = "";
  if (raising) {
    const o = pos.find((q) => q.p.id === S.me);
    const to = S.raiseTo ?? Math.min(v.h.currentBet + v.h.minRaise, v.mySeat.bet + v.me.stack);
    S.previewCount = chipCount(to);
    previewHTML = `<div class="bet preview" ${at(...betAt(o))}>${chipsHTML(to, 4, 8, true)}<span class="v">${short(to)}</span></div>`;
  }

  let dealerHTML = "";
  if (h) {
    const o = pos.find((q) => q.p.id === h.seats[h.dealerIdx]?.id);
    if (o) {
      const a = Math.atan2(o.sin, o.cos) + (landscape ? 0.6 : 0.42);
      dealerHTML = `<div class="dealer" title="Dealer" ${at(Math.cos(a) * 0.68, Math.sin(a) * 0.72)}>D</div>`;
    }
  }

  let centerInner;
  if (!h) {
    centerInner = `<div class="waiting">${n < 2 ? "Waiting for players to join" : "Waiting for the first deal"}</div>`;
  } else if (h.street === "done") {
    centerInner = `<div class="street">Hand ${h.no}</div>${(h.winners || []).map((w) =>
      `<div class="result">${w.ids.map((id) => nameOf(r, id)).join(" and ")} ${w.ids.length > 1 ? "split" : "wins"} <span class="num">${fmt(w.amount)}</span></div>`).join("")}`;
  } else {
    const dealt = DEALT[h.street];
    centerInner = `
      ${h.street === "showdown" ? `<div class="street">Showdown</div>` : ""}
      <div class="board" aria-label="${dealt} community cards">${[0, 1, 2, 3, 4].map((i) => (i < dealt ? `<div class="card dealt cardback" ${hid("board-" + i)}></div>` : `<div class="card" data-slot="${i}"></div>`)).join("")}</div>
      <div class="pot"><div class="pot-chips" ${hid("pot")}>${v.centerPot ? chipsHTML(v.centerPot, 4, 8, true) : ""}</div><div class="amount">${fmt(v.totalPot)}</div><div class="label">Pot</div></div>`;
  }
  const deckHTML = h && v.inHand && h.street !== "showdown" && !(S.raiseOpen && v.myTurn) ? `<div class="deck" ${at(landscape ? 0.34 : 0, landscape ? -0.5 : -0.31)}><i></i><i></i><i></i><i></i><i class="cardback"></i></div>` : "";

  $app.innerHTML = `
  <div class="screen">
    <header class="topbar">
      <button class="table-id" id="invite" aria-label="Invite players to table ${esc(r.code)}"><span class="code">${esc(r.code)}</span>${SHARE}</button>
      <div class="blinds">Blinds<span class="num">${fmt(r.settings.sb)}/${fmt(r.settings.bb)}</span></div>
      <div class="top-right"><button class="text-btn" id="ranks" aria-label="Hand rankings">${CARDS}<span>Hands</span></button><button class="icon-btn" id="menu" aria-label="Table menu">${MENU}</button></div>
    </header>
    <div class="table-wrap">
      <div class="scene${raising ? " raising" : ""}" id="scene">
        <div class="center" ${at(0, L_CENTER(h, raising))}>${centerInner}</div>
        ${deckHTML}${betHTML}${previewHTML}${dealerHTML}${seatHTML}
      </div>
    </div>
    <div class="dock"><div class="panel" aria-live="polite">${dockHTML(v)}</div></div>
  </div>
  ${S.offline ? '<div class="offline">Reconnecting…</div>' : ""}
  ${sheetHTML(v)}`;
  layoutScene();
  bindTable(v);
  if (raising) growStack(S.raiseTo);
  runMotion(plan, anchors);
  S.shown = r;
}

const L_CENTER = (h, raising) => (raising ? -0.22 : h?.street === "showdown" ? -0.08 : h && h.street !== "done" ? 0.04 : -0.05);

// draw the table for the space available and pin everything onto it in perspective
function layoutScene() {
  const scene = document.getElementById("scene");
  if (!scene) return;
  const W = scene.clientWidth, H = scene.clientHeight;
  if (W < 50 || H < 50) return;
  const L = (S.L = layoutFor(W, H));
  scene.prepend(tableCanvas(L));
  scene.querySelectorAll("[data-u]").forEach((el) => {
    const p = L.project(+el.dataset.u, +el.dataset.v);
    const half = el.classList.contains("seat") ? el.offsetWidth / 2 : 0;
    el.style.left = Math.max(half, Math.min(W - half, p.x)) + "px";
    el.style.top = p.y + "px";
    el.style.setProperty("--s", Math.max(0.86, Math.min(1.08, p.s)).toFixed(3));
    el.style.zIndex = el.classList.contains("seat") ? 10 + Math.round((+el.dataset.v + 1) * 10) : "";
  });
}

// the preview stack on the felt: new chips drop on as the raise goes up
function growStack(to) {
  const el = $app.querySelector(".bet.preview");
  if (!el) return;
  const n = chipCount(to);
  el.innerHTML = `${chipsHTML(to, 4, 8, true, S.previewCount ?? n)}<span class="v">${short(to)}</span>`;
  if (n > S.previewCount) clack(1);
  S.previewCount = n;
}

// ---------- motion ----------
// Work out what physically moved between two states, then play it over the freshly drawn table.
function readAnchors() {
  const q = (sel) => center($app.querySelector(sel));
  const out = { seat: {}, bet: {}, pot: q(".pot-chips") || q(".center"), deck: q(".deck"), dealer: q(".dealer") };
  $app.querySelectorAll("[data-seat]").forEach((el) => (out.seat[el.dataset.seat] = center(el.querySelector(".avatar"))));
  $app.querySelectorAll("[data-bet]").forEach((el) => (out.bet[el.dataset.bet] = center(el)));
  return out;
}

function planMotion(prev, room) {
  const h = room.hand, ph = prev.hand, plan = [];
  if (!h) return plan;
  const fly = (key, fn) => { if (key) S.incoming.add(key); plan.push({ key, fn }); };
  if (!ph || ph.no !== h.no) {
    if (h.street !== "preflop") return plan;
    const n = h.seats.length;
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < n; i++) {
        const s = h.seats[(h.dealerIdx + 1 + i) % n];
        fly(round ? "hole-" + s.id : null, (now, old, land) => flyCard(now.deck, now.seat[s.id], { delay: 120 + (round * n + i) * 85, scale: 1.1, onLand: land }));
      }
    }
    for (const s of h.seats) if (s.bet) fly("bet-" + s.id, (now, old, land) => flyChips(now.seat[s.id], now.bet[s.id], s.bet, { onLand: land, onHit: () => clack(1) }));
    return plan;
  }

  const moved = ph.street !== h.street;
  for (const s of h.seats) {
    const ps = ph.seats.find((x) => x.id === s.id);
    if (!ps) continue;
    const put = s.total - ps.total;
    if (put > 0) {
      const toPot = moved;
      fly(toPot ? "pot" : "bet-" + s.id, (now, old, land) => flyChips(now.seat[s.id], (!toPot && now.bet[s.id]) || now.pot, put, { onLand: land, onHit: () => clack(2) }));
    }
    if (s.folded && !ps.folded) {
      fly(null, (now, old) => { for (let k = 0; k < 2; k++) flyCard(old.seat[s.id], now.deck || old.deck || old.pot, { delay: k * 90, toss: true, duration: 560 }); });
    }
    if (!moved && s.lastAction === "Check" && ps.lastAction !== "Check") fly(null, (now) => ripple(now.seat[s.id]));
    if (s.lastAction === "All-in" && ps.lastAction !== "All-in") fly(null, (now) => { ripple(now.seat[s.id], "allin"); shake(document.getElementById("scene")); });
  }

  if (moved && ph.street !== "done") {
    for (const s of ph.seats) if (s.bet) fly("pot", (now, old, land) => flyChips(old.bet[s.id], now.pot || old.pot, s.bet, { delay: 260, onLand: land }));
    const from = DEALT[ph.street], to = DEALT[h.street];
    for (let i = from; i < to; i++) fly("board-" + i, (now, old, land) => flyCard(now.deck, center($app.querySelector(`[data-k="board-${i}"]`)), { delay: 700 + (i - from) * 190, duration: 520, onLand: land }));
    if (h.street === "done") {
      (h.winners || []).forEach((w, wi) => w.ids.forEach((id) => fly(null, (now, old) => {
        const delay = 420 + wi * 500;
        flyChips(old.pot || now.pot, now.seat[id], Math.round(w.amount / w.ids.length), { delay, max: 16 });
        burst(now.seat[id], { delay: delay + 520 });
        setTimeout(() => clack(6), delay + 500);
      })));
    }
  }
  return plan;
}

function runMotion(plan, old) {
  const dealer = center($app.querySelector(".dealer"));
  const was = old?.dealer;
  if (dealer && was && Math.hypot(dealer.x - was.x, dealer.y - was.y) > 4) {
    $app.querySelector(".dealer").animate([{ translate: `${was.x - dealer.x}px ${was.y - dealer.y}px`, rotate: "y 0deg" }, { translate: "0 0", rotate: "y 720deg" }], { duration: 700, easing: "cubic-bezier(.3,.7,.3,1)" });
  }
  if (!plan.length) return;
  const now = readAnchors();
  for (const m of plan) {
    const land = () => {
      if (!m.key) return;
      S.incoming.delete(m.key);
      document.querySelectorAll(`[data-k="${m.key}"]`).forEach((el) => el.removeAttribute("data-in"));
    };
    m.fn(now, old, land);
    if (m.key) setTimeout(land, 4000); // never leave something invisible
  }
}

function dockHTML(v) {
  const { r, h, me } = v;
  const mine = `<div class="mine"><span class="num">${fmt(me?.stack ?? 0)}</span><span>Your stack</span></div>`;

  if (v.myTurn) {
    const s = v.mySeat;
    const toCall = h.currentBet - s.bet;
    const maxTo = s.bet + me.stack;
    const minTo = Math.min(maxTo, h.currentBet + h.minRaise);
    const canRaise = maxTo > h.currentBet;
    if (S.raiseTo == null) S.raiseTo = minTo;
    S.raiseTo = Math.max(minTo, Math.min(maxTo, S.raiseTo));
    const callAmt = Math.min(toCall, me.stack);
    const opening = h.currentBet === 0;
    if (S.raiseOpen && canRaise) {
      const pct = maxTo === minTo ? 100 : ((S.raiseTo - minTo) / (maxTo - minTo)) * 100;
      return `
        <div class="raise-head">
          <button class="step" data-step="-1" aria-label="Lower by one big blind">−</button>
          <div class="amt"><span>${opening ? "Bet" : "Raise to"}</span><input id="raiseNum" type="number" inputmode="numeric" value="${S.raiseTo}" aria-label="Amount"/></div>
          <button class="step" data-step="1" aria-label="Raise by one big blind">+</button>
        </div>
        <input id="raiseRange" type="range" min="${minTo}" max="${maxTo}" step="1" value="${S.raiseTo}" style="--p:${pct}%" aria-label="Amount slider"/>
        <div class="presets">
          <button data-preset="min">Minimum</button><button data-preset="half">Half pot</button><button data-preset="pot">Pot</button><button data-preset="max">All in</button>
        </div>
        <div class="actions" style="grid-template-columns:1fr 2fr">
          <button class="btn quiet" id="raiseCancel">Back</button>
          <button class="btn primary" id="raiseGo">${raiseLabel(S.raiseTo, maxTo, opening)}</button>
        </div>`;
    }
    return `
      <div class="status turn"><div><h2>Your turn</h2><p>${toCall > 0 ? `${fmt(toCall)} to call` : "No bet to you yet"}</p></div>${mine}</div>
      <div class="actions">
        <button class="btn quiet" data-act="fold">Fold</button>
        ${toCall > 0
          ? `<button class="btn primary" data-act="call">${callAmt >= me.stack ? "All in" : "Call"}<span class="amt">${fmt(callAmt)}</span></button>`
          : `<button class="btn primary" data-act="check">Check</button>`}
        ${canRaise ? `<button class="btn outline" id="raiseOpen">${opening ? "Bet" : "Raise"}<small>${opening ? "from" : "to"} ${fmt(minTo)}</small></button>` : `<button class="btn outline" disabled>Raise</button>`}
      </div>`;
  }

  if (h?.street === "showdown") {
    const ready = S.picks?.every((x) => x.length);
    const many = h.pots.length > 1;
    return `
      <div class="status"><div><h2>Who won?</h2><p>Turn the cards over, then tap the winner${many ? " of each pot" : ""}.</p></div>${mine}</div>
      ${h.pots.map((pot, i) => `
        <div class="pot-pick"><div class="h">${pot.name}<span class="num">${fmt(pot.amount)}</span></div>
          <div class="pick">${pot.eligible.map((id) => `<button data-pick="${i}:${id}" class="${S.picks?.[i]?.includes(id) ? "on" : ""}" aria-pressed="${!!S.picks?.[i]?.includes(id)}">${nameOf(r, id)}</button>`).join("")}</div>
        </div>`).join("")}
      <button class="btn primary block" id="award" ${ready ? "" : "disabled"}>${ready && S.picks.flat().length > h.pots.length ? "Pay the winners" : "Pay the winner"}</button>
      <p class="hint">Tie? Tap both names to split the pot. <button class="link" id="ranks2">Which hand wins?</button></p>`;
  }

  if (v.inHand) {
    const actorId = h.seats[h.toAct]?.id;
    const title = actorId ? `${nameOf(r, actorId)} to act` : "One moment";
    const sub = v.mySeat ? (v.mySeat.folded ? "You folded this hand" : v.mySeat.allIn ? "You're all in. Good luck." : v.mySeat.bet ? `You have ${fmt(v.mySeat.bet)} in this round` : "") : "You'll be dealt in next hand";
    return `
      <div class="status"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${mine}</div>
      ${v.isHost && h.toAct >= 0 && actorId !== S.me ? `<button class="btn quiet sm block" id="forceAct">Away from the table? ${h.currentBet > h.seats[h.toAct].bet ? "Fold" : "Check"} for ${nameOf(r, actorId)}</button>` : ""}`;
  }

  if (r.ended) return `
    <div class="status"><div><h2>The night is over</h2><p>Final standings and awards are in the recap</p></div>${mine}</div>
    <div class="row"><button class="btn quiet" id="reopen">Keep playing</button><button class="btn primary" id="openRecap">See the recap</button></div>`;

  // between hands: lending, borrowing, dealing
  const parts = [];
  for (const q of (r.requests || []).filter((q) => q.to === S.me && q.status === "pending")) {
    const short_ = q.amount > (me?.stack || 0);
    parts.push(`<div class="ask">
      <p><b>${nameOf(r, q.from)}</b> wants to borrow <span class="num">${fmt(q.amount)}</span></p>
      ${short_ ? `<p class="small">You only have ${fmt(me?.stack || 0)} chips</p>` : ""}
      <div class="row"><button class="btn quiet" data-lend="${q.id}:0">Not now</button><button class="btn primary" data-lend="${q.id}:1" ${short_ ? "disabled" : ""}>Lend ${fmt(q.amount)}</button></div>
    </div>`);
  }
  const mineReq = (r.requests || []).find((q) => q.from === S.me);
  const debts = owedBy(r, S.me);
  const dealerId = nextDealer(r);
  const canDeal = !!dealerId;
  let title, sub = "";
  if (me && me.stack === 0) {
    title = "You're out of chips";
    sub = mineReq ? (mineReq.status === "pending" ? `You asked ${nameOf(r, mineReq.to)} for ${fmt(mineReq.amount)}. Waiting for an answer.` : `${nameOf(r, mineReq.to)} said not now. Try someone else.`) : "Borrow from another player to get back in";
  } else if (!canDeal) {
    title = r.players.length < 2 ? "Invite the table" : "Waiting for players with chips";
    sub = r.players.length < 2 ? "Tap the code at the top to share it" : "At least two players need chips to deal";
  } else {
    title = dealerId === S.me ? "You're dealing" : `${nameOf(r, dealerId)} is dealing`;
    sub = `${h ? `Hand ${h.no} is over. ` : ""}${dealerId === S.me ? "Shuffle up, then tap Deal." : "Anyone can tap Deal once the cards are out."}`;
  }
  parts.push(`<div class="status"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${mine}</div>`);
  if (me && me.stack === 0) {
    parts.push(mineReq?.status === "pending"
      ? `<button class="btn quiet block" id="withdraw">Withdraw request</button>`
      : `<button class="btn primary block" id="borrowOpen">Borrow chips</button>`);
  }
  if (canDeal) parts.push(`<button class="btn ${dealerId === S.me ? "primary" : me?.stack === 0 ? "quiet" : "outline"} block" id="deal" ${me && me.stack === 0 ? 'style="margin-top:8px"' : ""}>Deal hand ${(h?.no || 0) + 1}</button>`);
  if (debts.length && me?.stack > 0) {
    parts.push(`<div class="owe-line">${debts.map((l) => `<span>You owe ${esc(l.fromName)} <b class="num">${fmt(l.lent - l.repaid)}</b></span><button class="link" data-repay="${l.from}">Pay back</button>`).join("")}</div>`);
  }
  return parts.join("");
}
function nextDealer(r) {
  const el = r.players.filter((p) => !p.sittingOut && p.stack > 0).sort((a, b) => a.seat - b.seat);
  if (el.length < 2) return null;
  return (el.find((p) => p.seat > r.dealerSeat) || el[0]).id;
}
const raiseLabel = (to, max, opening) => to === max ? `All in <span class="amt">${fmt(to)}</span>` : `${opening ? "Bet" : "Raise to"} <span class="amt">${fmt(to)}</span>`;

// Hand rankings: lit cards make the hand, faded ones are kickers that don't count
const HANDS = [
  ["Royal flush", "A, K, Q, J and 10, all the same suit", "A♠ K♠ Q♠ J♠ 10♠", 5],
  ["Straight flush", "Five in a row, all the same suit", "9♥ 8♥ 7♥ 6♥ 5♥", 5],
  ["Four of a kind", "Four cards of the same rank", "Q♣ Q♦ Q♥ Q♠ 7♦", 4],
  ["Full house", "Three of a kind plus a pair", "K♠ K♥ K♦ 4♣ 4♠", 5],
  ["Flush", "Any five cards of the same suit", "A♦ J♦ 8♦ 6♦ 2♦", 5],
  ["Straight", "Five in a row, suits mixed", "10♣ 9♦ 8♠ 7♥ 6♣", 5],
  ["Three of a kind", "Three cards of the same rank", "7♠ 7♥ 7♦ K♣ 2♠", 3],
  ["Two pair", "Two different pairs", "J♥ J♣ 5♠ 5♦ A♥", 4],
  ["One pair", "Two cards of the same rank", "10♠ 10♥ K♦ 6♣ 3♠", 2],
  ["High card", "Nothing matches, so your highest card plays", "A♣ J♦ 8♥ 5♠ 2♣", 1],
];
function ranksHTML() {
  return `
    <h3>Which hand wins?</h3>
    <p class="hint" style="text-align:left;margin:-8px 0 16px">Best at the top. Each hand beats every hand below it.</p>
    <ol class="ranks">${HANDS.map(([name, desc, cards, lit], i) => `
      <li>
        <span class="rk num">${i + 1}</span>
        <div class="rt"><b>${name}</b><span>${desc}</span></div>
        <div class="hand" aria-label="Example: ${cards}">${cards.split(" ").map((c, j) => {
          const suit = c.slice(-1), rank = c.slice(0, -1);
          return `<span class="pc ${"♥♦".includes(suit) ? "red" : ""} ${j >= lit ? "dim" : ""}"><b>${rank}</b><i>${suit}</i></span>`;
        }).join("")}</div>
      </li>`).join("")}
    </ol>
    <h4>Breaking ties</h4>
    <ul class="ties">
      <li>Same hand? The higher cards win. A pair of kings beats a pair of nines.</li>
      <li>Still level? Compare the leftover cards (kickers), highest first.</li>
      <li>Exactly the same five cards? Split the pot. Suits never break a tie.</li>
      <li>An ace can count low in a straight: A, 2, 3, 4, 5.</li>
    </ul>
    <button class="btn quiet block" id="closeSheet" style="margin-top:24px">Back to the table</button>`;
}

// Results include loans: what you're owed counts for you, what you owe counts against you.
function standings(r) {
  const buy = r.settings.startingStack;
  const rows = r.players.map((p) => ({ id: p.id, name: p.name, stack: p.stack, buyIn: Math.round(p.buyIns * buy) }))
    .concat((r.departed || []).map((d) => ({ ...d, left: true })));
  for (const row of rows) {
    const owes = owedBy(r, row.id).reduce((a, l) => a + l.lent - l.repaid, 0);
    const owed = owedTo(r, row.id).reduce((a, l) => a + l.lent - l.repaid, 0);
    Object.assign(row, { owes, owed, result: row.stack - row.buyIn - owes + owed });
  }
  return rows.sort((a, b) => b.result - a.result);
}
function awards(r) {
  const st = r.stats || {};
  const name = (id) => r.players.find((p) => p.id === id)?.name || (r.departed || []).find((d) => d.id === id)?.name || "Someone";
  const best = (score, min = 1) => {
    let top = null;
    for (const id in st) { const v = score(st[id], id); if (v != null && v >= min && (!top || v > top.v)) top = { id, v }; }
    return top;
  };
  const out = [];
  const bp = best((x) => x.biggest);
  if (bp) out.push(["Biggest pot", `${name(bp.id)} took down ${fmt(bp.v)} in one hand`]);
  const mw = best((x) => x.won, 2);
  if (mw) out.push(["Most pots won", `${name(mw.id)} won ${mw.v} pots`]);
  const ai = best((x) => x.allins);
  if (ai) out.push(["Fearless", `${name(ai.id)} went all in ${ai.v === 1 ? "once" : ai.v + " times"}`]);
  const cb = best((x, id) => {
    const p = r.players.find((q) => q.id === id);
    return p && x.low != null && x.low < r.settings.startingStack / 2 ? position(r, p) - x.low : null;
  }, r.settings.startingStack / 2);
  if (cb) out.push(["Comeback of the night", `${name(cb.id)} climbed ${fmt(cb.v)} from their lowest point`]);
  const ln = best((x) => x.lent);
  if (ln) out.push(["The bank", `${name(ln.id)} lent out ${fmt(ln.v)} chips`]);
  const tt = best((x) => (x.hands >= 5 ? Math.round((x.folds / x.hands) * 100) : null), 50);
  if (tt) out.push(["Tightest player", `${name(tt.id)} folded ${tt.v}% of hands`]);
  return out;
}
const ORD = ["1st", "2nd", "3rd"];
const signed = (n) => (n > 0 ? "+" + fmt(n) : n < 0 ? "−" + fmt(-n) : "Even");

function sheetHTML(v) {
  if (!S.sheet) return "";
  if (S.sheet === "ranks") return `<div class="sheet-bg" id="sheetBg"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Hand rankings"><div class="grab"></div>${ranksHTML()}</div>`;
  const { r } = v;
  const link = `${location.origin}/?t=${r.code}`;
  let body = "";
  if (S.sheet === "invite") {
    body = `
      <h3>Invite the table</h3>
      <div class="ticket"><span>Table code</span><b class="big">${esc(r.code)}</b><span class="url">${esc(link.replace(/^https?:\/\//, ""))}</span></div>
      <div class="row" style="margin-top:16px">
        <button class="btn quiet" id="copy">Copy link</button>
        ${navigator.share ? `<button class="btn primary" id="share">Send link</button>` : ""}
      </div>
      <p class="hint" style="text-align:left;margin-top:16px">Friends open the link, type their name, and they're seated with ${fmt(r.settings.startingStack)} chips.</p>`;
  } else if (S.sheet === "borrow") {
    const others = r.players.filter((p) => p.id !== S.me).sort((a, b) => b.stack - a.stack);
    const to = r.players.find((p) => p.id === S.borrowTo && p.stack > 0) ? S.borrowTo : null;
    const amt = S.borrowAmt ?? r.settings.startingStack;
    body = `
      <h3>Borrow chips</h3>
      <p class="hint" style="text-align:left;margin:-8px 0 16px">Pick who to ask. Only they see the request, and they can say yes or not now.</p>
      <div class="choose">${others.map((p) => `
        <button class="opt ${to === p.id ? "on" : ""}" data-borrow-to="${p.id}" ${p.stack === 0 ? "disabled" : ""} aria-pressed="${to === p.id}">
          <span class="mini" style="--av:${avColor(p)}">${esc(initial(p.name))}</span>
          <span class="nm">${esc(p.name)}</span><span class="num">${fmt(p.stack)}</span>
        </button>`).join("")}</div>
      <div class="field" style="margin-top:16px"><label for="borrowAmt">How many chips?</label><input id="borrowAmt" class="input numeric" type="number" inputmode="numeric" value="${amt}"/></div>
      <div class="presets" style="grid-template-columns:repeat(3,1fr);margin-top:-4px">
        <button data-borrow-amt="${Math.round(r.settings.startingStack / 2)}">${fmt(Math.round(r.settings.startingStack / 2))}</button>
        <button data-borrow-amt="${r.settings.startingStack}">${fmt(r.settings.startingStack)}</button>
        <button data-borrow-amt="${r.settings.startingStack * 2}">${fmt(r.settings.startingStack * 2)}</button>
      </div>
      <button class="btn primary block" id="borrowSend" ${to ? "" : "disabled"}>${to ? `Ask ${nameOf(r, to)} for ${fmt(amt)}` : "Pick someone to ask"}</button>`;
  } else if (typeof S.sheet === "object" && S.sheet.repay) {
    const loan = owedBy(r, S.me).find((l) => l.from === S.sheet.repay);
    if (!loan) { S.sheet = null; return ""; }
    const owe = loan.lent - loan.repaid, have = v.me?.stack || 0;
    const amt = Math.min(S.repayAmt ?? owe, owe, have);
    body = `
      <h3>Pay back ${esc(loan.fromName)}</h3>
      <p class="hint" style="text-align:left;margin:-8px 0 16px">You owe ${fmt(owe)} and have ${fmt(have)} chips. Pay some now and the rest later if you like.</p>
      <div class="field"><label for="repayAmt">Amount</label><input id="repayAmt" class="input numeric" type="number" inputmode="numeric" value="${amt}" max="${Math.min(owe, have)}"/></div>
      <button class="btn primary block" id="repaySend">Pay back ${fmt(amt)}</button>
      <button class="btn quiet block" id="closeSheet" style="margin-top:12px">Not now</button>`;
  } else if (S.sheet === "recap") {
    const rows = standings(r), aw = awards(r);
    const date = new Date(r.createdAt).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
    body = `
      <h3>Tonight's results</h3>
      <p class="hint" style="text-align:left;margin:-8px 0 16px">${esc(date)}, ${r.handNo} hands played</p>
      <ol class="standings">${rows.map((row, i) => `
        <li class="${i === 0 && row.result > 0 ? "first" : ""}">
          <span class="pl num">${ORD[i] || i + 1 + "th"}</span>
          <div class="info"><b>${esc(row.name)}</b><span>${fmt(row.stack)} chips${row.owes ? `, owes ${fmt(row.owes)}` : ""}${row.owed ? `, owed ${fmt(row.owed)}` : ""}${row.left ? ", left early" : ""}</span></div>
          <span class="res num ${row.result > 0 ? "gain" : row.result < 0 ? "loss" : ""}">${signed(row.result)}</span>
        </li>`).join("")}</ol>
      ${aw.length ? `<h4>Awards</h4><ul class="awards">${aw.map(([t, d]) => `<li><b>${t}</b><span>${esc(d)}</span></li>`).join("")}</ul>` : ""}
      <div class="row" style="margin-top:24px"><button class="btn quiet" id="closeSheet">Close</button><button class="btn primary" id="shareRecap">Share the recap</button></div>`;
  } else if (typeof S.sheet === "object" && S.sheet.edit) {
    const p = r.players.find((x) => x.id === S.sheet.edit);
    if (!p) { S.sheet = "menu"; return sheetHTML(v); }
    body = `
      <h3>${esc(p.name)}</h3>
      <div class="field"><label for="editStack">Chips</label><input id="editStack" class="input numeric" type="number" inputmode="numeric" value="${p.stack}"/></div>
      <button class="btn primary block" id="saveStack">Save chip count</button>
      ${p.id !== S.me ? `<div class="row" style="margin-top:12px"><button class="btn quiet" id="makeHost">Make host</button><button class="btn danger" id="kick">Remove from table</button></div>` : ""}
      <button class="btn quiet block" id="back" style="margin-top:12px">Back to the table menu</button>`;
  } else {
    const me = v.me;
    const sb = r.settings.startingStack;
    body = `
      <h3>Table ${esc(r.code)}</h3>
      <h4 style="margin-top:0">Chip counts</h4>
      <div class="plist">${[...r.players].sort((a, b) => b.stack - a.stack).map((p) => {
        const inFor = Math.round(p.buyIns * sb);
        const row = standings(r).find((x) => x.id === p.id);
        const net = row.result;
        const tagName = v.isHost ? "button" : "div";
        return `<${tagName} class="p" ${v.isHost ? `data-edit="${p.id}"` : ""}>
          <div class="mini" style="--av:${avColor(p)}">${esc(initial(p.name))}</div>
          <div class="info"><b>${esc(p.name)}${p.id === S.me ? " (you)" : ""}${p.id === r.hostId ? ", host" : ""}</b><span>In for ${fmt(inFor)}${row.owes ? `, owes ${fmt(row.owes)}` : ""}${p.sittingOut ? ", away" : ""}</span></div>
          <div class="right"><span class="num">${fmt(p.stack)}</span><span class="net ${net > 0 ? "gain" : net < 0 ? "loss" : ""}">${signed(net)}</span></div>
        </${tagName}>`;
      }).join("")}</div>
      ${v.isHost ? `<p class="hint" style="text-align:left">Tap a player to correct their chips, remove them, or make them host.</p>` : ""}
      <h4>Your seat</h4>
      <div class="row">
        <button class="btn quiet sm" id="sitout">${me?.sittingOut ? "I'm back" : "Sit out"}</button>
        <button class="btn quiet sm" id="borrowOpen2" ${v.inHand ? "disabled" : ""}>Borrow chips</button>
        <button class="btn danger sm" id="leave">Leave</button>
      </div>
      ${v.isHost ? `
        <h4>Blinds and buy-in</h4>
        <div class="row">
          <div class="field"><label for="setSb">Small blind</label><input id="setSb" class="input numeric" type="number" inputmode="numeric" value="${r.settings.sb}"/></div>
          <div class="field"><label for="setBb">Big blind</label><input id="setBb" class="input numeric" type="number" inputmode="numeric" value="${r.settings.bb}"/></div>
          <div class="field"><label for="setStack">Buy-in</label><input id="setStack" class="input numeric" type="number" inputmode="numeric" value="${sb}"/></div>
        </div>
        <button class="btn primary block" id="saveSettings">Save blinds</button>
        ${v.inHand ? `<button class="btn danger block" id="cancelHand" style="margin-top:12px">Cancel this hand and return the bets</button>` : ""}` : ""}
      ${(r.loans || []).length ? `<h4>Loans</h4><ul class="loans">${r.loans.map((l) => {
        const left = l.lent - l.repaid;
        return `<li><span>${left > 0 ? `<b>${esc(l.toName)}</b> owes <b>${esc(l.fromName)}</b>` : `<b>${esc(l.toName)}</b> and <b>${esc(l.fromName)}</b> are square`}</span><span class="num ${left > 0 ? "" : "muted"}">${left > 0 ? fmt(left) : fmt(l.lent)}</span>${left > 0 && l.repaid ? `<small>Borrowed ${fmt(l.lent)}, paid back ${fmt(l.repaid)}</small>` : ""}${l.to === S.me && left > 0 && !v.inHand ? `<button class="link" data-repay="${l.from}">Pay back</button>` : ""}</li>`;
      }).join("")}</ul>` : ""}
      <h4>The night</h4>
      <button class="btn quiet block" id="endNight" ${v.inHand ? "disabled" : ""}>End the night and show the recap</button>
      <h4>Hand history</h4>
      <div class="log">${[...r.log].reverse().map((l) => `<div>${esc(l.text)}</div>`).join("")}</div>`;
  }
  return `<div class="sheet-bg" id="sheetBg"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${body}</div>`;
}


function bindTable(v) {
  const q = (s) => $app.querySelector(s);
  const on = (s, fn) => { const el = q(s); if (el) el.onclick = fn; };
  on("#invite", () => { S.sheet = "invite"; render(); });
  on("#menu", () => { S.sheet = "menu"; render(); });
  on("#ranks", () => { S.sheet = "ranks"; render(); });
  on("#ranks2", () => { S.sheet = "ranks"; render(); });
  on("#closeSheet", () => { S.sheet = null; render(); });
  on("#sheetBg", () => { S.sheet = null; render(); });
  on("#deal", () => send({ type: "start" }, { sound: 3 }));
  const openBorrow = () => { S.sheet = "borrow"; S.borrowTo = null; S.borrowAmt = null; render(); };
  on("#borrowOpen", openBorrow);
  on("#borrowOpen2", openBorrow);
  on("#withdraw", () => send({ type: "admin", cmd: "borrowClear" }));
  $app.querySelectorAll("[data-lend]").forEach((b) => (b.onclick = () => {
    const [id, yes] = b.dataset.lend.split(":");
    send({ type: "admin", cmd: "lend", data: { id, accept: yes === "1" } }, { sound: yes === "1" ? 4 : 0 });
  }));
  $app.querySelectorAll("[data-repay]").forEach((b) => (b.onclick = () => { S.sheet = { repay: b.dataset.repay }; S.repayAmt = null; render(); }));
  on("#endNight", async () => {
    if (!confirm("End the night for everyone and show the recap?")) return;
    if (await send({ type: "admin", cmd: "endNight" })) { S.sheet = "recap"; render(); }
  });
  on("#reopen", () => send({ type: "admin", cmd: "reopen" }));
  on("#openRecap", () => { S.sheet = "recap"; render(); });
  on("#shareRecap", () => shareRecap(v.r));
  // borrow sheet
  $app.querySelectorAll("[data-borrow-to]").forEach((b) => (b.onclick = () => { S.borrowTo = b.dataset.borrowTo; render(); }));
  $app.querySelectorAll("[data-borrow-amt]").forEach((b) => (b.onclick = () => { S.borrowAmt = +b.dataset.borrowAmt; render(); }));
  const bAmt = q("#borrowAmt");
  if (bAmt) bAmt.oninput = () => {
    S.borrowAmt = Math.max(0, Math.floor(+bAmt.value || 0));
    const go = q("#borrowSend");
    if (S.borrowTo) go.textContent = `Ask ${v.r.players.find((p) => p.id === S.borrowTo)?.name} for ${fmt(S.borrowAmt)}`;
  };
  on("#borrowSend", async () => {
    const amount = S.borrowAmt ?? v.r.settings.startingStack;
    if (await send({ type: "admin", cmd: "borrow", data: { to: S.borrowTo, amount } })) { S.sheet = null; render(); toast("Request sent"); }
  });
  // repay sheet
  const rAmt = q("#repayAmt");
  if (rAmt) rAmt.oninput = () => { S.repayAmt = Math.max(0, Math.floor(+rAmt.value || 0)); q("#repaySend").textContent = `Pay back ${fmt(S.repayAmt)}`; };
  on("#repaySend", async () => {
    const to = S.sheet.repay;
    const loan = owedBy(v.r, S.me).find((l) => l.from === to);
    const amount = S.repayAmt ?? Math.min(loan.lent - loan.repaid, v.me.stack);
    if (await send({ type: "admin", cmd: "repay", data: { to, amount } }, { sound: 3 })) { S.sheet = null; render(); }
  });
  on("#forceAct", () => send({ type: "admin", cmd: "forceFold" }));
  $app.querySelectorAll("[data-act]").forEach((b) => (b.onclick = () => send({ type: "act", action: b.dataset.act }, { sound: b.dataset.act === "fold" || b.dataset.act === "check" ? 0 : 2 })));

  // raise UI
  on("#raiseOpen", () => { S.raiseOpen = true; render(); });
  on("#raiseCancel", () => { S.raiseOpen = false; render(); });
  on("#raiseGo", () => send({ type: "act", action: "raise", amount: S.raiseTo }, { sound: 3 }));
  const range = q("#raiseRange"), num = q("#raiseNum");
  if (range) {
    const min = +range.min, max = +range.max;
    const update = (val, fromNum) => {
      S.raiseTo = Math.max(min, Math.min(max, Math.round(val) || min));
      range.value = S.raiseTo;
      range.style.setProperty("--p", `${max === min ? 100 : ((S.raiseTo - min) / (max - min)) * 100}%`);
      if (!fromNum) num.value = S.raiseTo;
      q("#raiseGo").innerHTML = raiseLabel(S.raiseTo, max, v.h.currentBet === 0);
      growStack(S.raiseTo);
    };
    range.oninput = () => update(+range.value);
    num.oninput = () => { if (num.value !== "") S.raiseTo = +num.value; };
    num.onchange = () => update(+num.value);
    num.onblur = () => update(+num.value);
    const bb = v.r.settings.bb;
    $app.querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => update(S.raiseTo + +b.dataset.step * bb)));
    $app.querySelectorAll("[data-preset]").forEach((b) => (b.onclick = () => {
      const s = v.mySeat, toCall = v.h.currentBet - s.bet;
      const potAfterCall = v.totalPot + toCall;
      const map = { min, max, half: v.h.currentBet + Math.round(potAfterCall / 2), pot: v.h.currentBet + potAfterCall };
      update(map[b.dataset.preset]);
    }));
  }

  // showdown picks
  $app.querySelectorAll("[data-pick]").forEach((b) => (b.onclick = () => {
    const [i, id] = b.dataset.pick.split(":");
    const arr = S.picks[+i];
    const k = arr.indexOf(id);
    k >= 0 ? arr.splice(k, 1) : arr.push(id);
    // convenience: picking a winner for the main pot pre-selects them in side pots they're eligible for
    if (k < 0 && +i === 0) v.h.pots.forEach((pot, j) => { if (j > 0 && pot.eligible.includes(id) && !S.picks[j].length) S.picks[j].push(id); });
    render();
  }));
  on("#award", () => send({ type: "award", winners: S.picks }, { sound: 5 }));

  // sheet: invite
  const link = `${location.origin}/?t=${v.r.code}`;
  on("#copy", async () => { try { await navigator.clipboard.writeText(link); toast("Link copied"); } catch { toast(link); } });
  on("#share", () => navigator.share({ title: "Join my poker table", text: `Join my poker table — code ${v.r.code}`, url: link }).catch(() => {}));

  // sheet: menu
  on("#sitout", () => send({ type: "admin", cmd: "sitout", data: { value: !v.me?.sittingOut } }));
  on("#leave", async () => {
    if (!confirm("Leave this table? Your chips will be removed.")) return;
    try { await api({ type: "admin", cmd: "leave" }); } catch (e) { return toast(e.message, true); }
    S.sheet = null; leaveLocal();
  });
  on("#saveSettings", () => { send({ type: "admin", cmd: "settings", data: { sb: q("#setSb").value, bb: q("#setBb").value, startingStack: q("#setStack").value } }).then(() => toast("Saved")); });
  on("#cancelHand", () => { if (confirm("Cancel this hand and give everyone their chips back?")) send({ type: "admin", cmd: "cancelHand" }); });
  $app.querySelectorAll("[data-edit]").forEach((el) => (el.onclick = () => { S.sheet = { edit: el.dataset.edit }; render(); }));
  if (typeof S.sheet === "object" && S.sheet?.edit) {
    const id = S.sheet.edit;
    on("#saveStack", () => send({ type: "admin", cmd: "setStack", data: { id, stack: q("#editStack").value } }).then(() => { S.sheet = "menu"; render(); }));
    on("#kick", () => { if (confirm("Remove this player from the table?")) send({ type: "admin", cmd: "kick", data: { id } }).then(() => { S.sheet = "menu"; render(); }); });
    on("#makeHost", () => send({ type: "admin", cmd: "makeHost", data: { id } }).then(() => { S.sheet = "menu"; render(); }));
    on("#back", () => { S.sheet = "menu"; render(); });
  }
}

// Recap as an image for the group chat
async function shareRecap(r) {
  try {
    await document.fonts?.ready;
    const rows = standings(r), aw = awards(r);
    const W = 1080, pad = 72, rowH = 96;
    const H = 360 + rows.length * rowH + (aw.length ? 110 + aw.length * 104 : 0) + 120;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#0d1814"; g.fillRect(0, 0, W, H);
    // felt band
    const grd = g.createRadialGradient(W / 2, 40, 40, W / 2, 120, 700);
    grd.addColorStop(0, "#23815a"); grd.addColorStop(1, "#0f3f2c");
    g.fillStyle = "#4a2b18"; g.beginPath(); g.ellipse(W / 2, 40, W * 0.62, 250, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = grd; g.beginPath(); g.ellipse(W / 2, 40, W * 0.62 - 18, 232, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#edf1ea"; g.font = "600 84px 'Barlow Condensed', sans-serif"; g.textAlign = "center";
    g.fillText("Tonight's results", W / 2, 150);
    g.fillStyle = "rgba(237,241,234,0.8)"; g.font = "500 34px Barlow, sans-serif";
    g.fillText(`${new Date(r.createdAt).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}, ${r.handNo} hands`, W / 2, 205);
    let y = 340;
    g.textAlign = "left";
    rows.forEach((row, i) => {
      if (i === 0 && row.result > 0) { g.fillStyle = "rgba(225,182,91,0.14)"; g.beginPath(); g.roundRect(pad - 24, y - 64, W - 2 * pad + 48, 88, 18); g.fill(); }
      g.fillStyle = i === 0 && row.result > 0 ? "#e1b65b" : "#a3b4aa"; g.font = "600 44px 'Barlow Condensed', sans-serif";
      g.fillText(ORD[i] || `${i + 1}th`, pad, y);
      g.fillStyle = "#edf1ea"; g.font = "600 44px Barlow, sans-serif"; g.fillText(row.name, pad + 110, y);
      g.textAlign = "right"; g.font = "600 52px 'Barlow Condensed', sans-serif";
      g.fillStyle = row.result > 0 ? "#6fd39b" : row.result < 0 ? "#e4705f" : "#a3b4aa";
      g.fillText(signed(row.result), W - pad, y); g.textAlign = "left";
      y += rowH;
    });
    if (aw.length) {
      y += 50; g.fillStyle = "#a3b4aa"; g.font = "600 34px Barlow, sans-serif"; g.fillText("Awards", pad, y); y += 70;
      for (const [t, d] of aw) {
        g.fillStyle = "#e1b65b"; g.font = "600 40px Barlow, sans-serif"; g.fillText(t, pad, y);
        g.fillStyle = "#a3b4aa"; g.font = "500 32px Barlow, sans-serif"; g.fillText(d, pad, y + 42); y += 104;
      }
    }
    g.fillStyle = "rgba(237,241,234,0.4)"; g.font = "600 30px 'Barlow Condensed', sans-serif"; g.textAlign = "center";
    g.fillText("Chip Table", W / 2, H - 50);
    const blob = await new Promise((res) => c.toBlob(res, "image/png"));
    const file = new File([blob], "poker-night.png", { type: "image/png" });
    const save = () => {
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "poker-night.png"; a.click();
      toast("Recap image saved");
    };
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Poker night results" }); }
      catch (e) { if (e?.name !== "AbortError") save(); }
    } else save();
  } catch (e) {
    console.error(e);
    toast("Couldn't make the recap image", true);
  }
}

// Hold redraws while a finger is down, so a poll can't swallow a tap
let pointerDown = false, heldRender = false;
addEventListener("pointerdown", () => (pointerDown = true), true);
const release = () => { pointerDown = false; if (heldRender) { heldRender = false; setTimeout(() => render(), 0); } };
addEventListener("pointerup", release, true);
addEventListener("pointercancel", release, true);

// Avoid re-rendering while typing in an input (polls would wipe it)
const _render = render;
render = function () {
  const a = document.activeElement;
  if (S.room && a && a.tagName === "INPUT" && $app.contains(a) && a.type !== "range") { pendingRender = true; return; }
  if (S.room && pointerDown) { heldRender = true; return; }
  _render();
};
let pendingRender = false;
document.addEventListener("focusout", () => setTimeout(() => { if (pendingRender) { pendingRender = false; render(); } }, 0));
addEventListener("resize", () => S.room && render());

// ---------- the room and chips ----------
installChipSprites();
paintRoom();
document.fonts?.ready.then(() => { installChipSprites(); if (S.room) render(); });
addEventListener("resize", () => paintRoom());

// ---------- boot ----------
(async function boot() {
  const urlCode = new URLSearchParams(location.search).get("t")?.toUpperCase();
  const saved = localStorage.getItem("code");
  const code = urlCode || saved;
  if (code) {
    $app.innerHTML = '<div class="loading">Finding your table…</div>';
    try {
      const r = await fetch(`/api/room?code=${code}`, { cache: "no-store", headers: affinity(code) });
      const j = await r.json();
      let room = j.room;
      const snap = snapshot(code);
      if ((!room || (snap && snap.version > room.version)) && snap?.players.some((p) => p.id === S.me)) {
        S.code = code;
        room = await api({ type: "sync", code }).catch(() => snap);
      }
      if (room?.players.some((p) => p.id === S.me)) { S.code = code; enterTable(room); return; }
    } catch {}
    if (urlCode) S.homeTab = "join";
  }
  render();
})();
