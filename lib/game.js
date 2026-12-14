// Pure poker chip/betting engine. Cards are physical; this only tracks chips.

const MAX_SEATS = 10;
const LOG_MAX = 40;

export function newRoom(code, host, opts = {}) {
  const sb = clampInt(opts.sb, 1, 1e7, 5);
  const bb = clampInt(opts.bb, sb, 1e7, sb * 2);
  const room = {
    code,
    version: 1,
    createdAt: Date.now(),
    hostId: host.id,
    settings: { sb, bb, startingStack: clampInt(opts.startingStack, 1, 1e9, bb * 100) },
    players: [],
    dealerSeat: -1,
    hand: null, // active hand state
    handNo: 0,
    log: [],
    loans: [], // { from: lenderId, to: borrowerId, fromName, toName, lent, repaid }
    requests: [], // { id, from: borrowerId, to: lenderId, amount, status: "pending" | "declined" }
    stats: {},
    departed: [],
    ended: null,
  };
  addPlayer(room, host);
  return room;
}

export function addPlayer(room, { id, name }) {
  const existing = room.players.find((p) => p.id === id);
  if (existing) {
    if (name) existing.name = cleanName(name);
    return existing;
  }
  if (room.players.length >= MAX_SEATS) throw err("Table is full (10 seats)");
  const used = new Set(room.players.map((p) => p.seat));
  let seat = 0;
  while (used.has(seat)) seat++;
  const p = {
    id,
    name: cleanName(name),
    seat,
    stack: room.settings.startingStack,
    buyIns: 1,
    sittingOut: false,
  };
  room.players.push(p);
  room.players.sort((a, b) => a.seat - b.seat);
  log(room, `${p.name} joined with ${f(p.stack)}`);
  return p;
}

// ---------- helpers ----------
function err(msg) {
  const e = new Error(msg);
  e.userFacing = true;
  return e;
}
function clampInt(v, min, max, dflt) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return dflt;
  return Math.max(min, Math.min(max, n));
}
function cleanName(n) {
  const s = String(n || "").replace(/\s+/g, " ").trim().slice(0, 16);
  return s || "Player";
}
function log(room, text, kind) {
  room.log.push(kind ? { t: Date.now(), text, kind } : { t: Date.now(), text });
  if (room.log.length > LOG_MAX) room.log.splice(0, room.log.length - LOG_MAX);
}
const byId = (room, id) => room.players.find((p) => p.id === id);
const f = (n) => Number(n).toLocaleString("en-US");
const between = (room) => !room.hand || room.hand.street === "done";
const rid = () => Math.random().toString(36).slice(2, 10);
function stat(room, id) {
  room.stats ||= {};
  return (room.stats[id] ||= { won: 0, biggest: 0, allins: 0, folds: 0, hands: 0, low: null, lent: 0 });
}
export const owedBy = (room, id) => (room.loans || []).filter((l) => l.to === id && l.lent > l.repaid);
export const owedTo = (room, id) => (room.loans || []).filter((l) => l.from === id && l.lent > l.repaid);
const sumOwed = (ls) => ls.reduce((a, l) => a + l.lent - l.repaid, 0);
// a player's real position: chips, plus what they're owed, minus what they owe
export const position = (room, p) => p.stack + sumOwed(owedTo(room, p.id)) - sumOwed(owedBy(room, p.id));
function trackLows(room) {
  for (const p of room.players) { const st = stat(room, p.id); const pos = position(room, p); st.low = st.low == null ? pos : Math.min(st.low, pos); }
}
const hp = (room, id) => room.hand?.seats.find((s) => s.id === id);

// seats in hand ordered by seat number; returns next index after i matching pred
function nextIdx(seats, i, pred) {
  for (let k = 1; k <= seats.length; k++) {
    const j = (i + k) % seats.length;
    if (pred(seats[j])) return j;
  }
  return -1;
}
const canAct = (s) => !s.folded && !s.allIn;
const live = (s) => !s.folded;

// ---------- hand lifecycle ----------
export function startHand(room, byPlayerId) {
  if (!byId(room, byPlayerId)) throw err("Take a seat first");
  if (room.ended) throw err("The night has ended");
  if (room.hand && room.hand.street !== "done") throw err("Hand already in progress");
  const eligible = room.players.filter((p) => !p.sittingOut && p.stack > 0);
  if (eligible.length < 2) throw err("Need at least 2 players with chips");

  // move dealer button to next eligible seat
  const seatsSorted = eligible.map((p) => p.seat).sort((a, b) => a - b);
  const nextDealer = seatsSorted.find((s) => s > room.dealerSeat) ?? seatsSorted[0];
  room.dealerSeat = nextDealer;
  room.handNo += 1;

  const seats = eligible
    .sort((a, b) => a.seat - b.seat)
    .map((p) => ({ id: p.id, bet: 0, total: 0, folded: false, allIn: false, acted: false, lastAction: null }));
  const dIdx = seats.findIndex((s) => byId(room, s.id).seat === nextDealer);
  const n = seats.length;
  const sbIdx = n === 2 ? dIdx : (dIdx + 1) % n;
  const bbIdx = (sbIdx + 1) % n;

  room.hand = {
    no: room.handNo,
    street: "preflop",
    seats,
    dealerIdx: dIdx,
    sbIdx,
    bbIdx,
    currentBet: 0,
    minRaise: room.settings.bb,
    toAct: -1,
    pots: null,
    winners: null,
  };
  log(room, `Hand ${room.handNo}, ${byId(room, seats[dIdx].id).name} deals`);
  trackLows(room);
  seats.forEach((s) => stat(room, s.id).hands++);
  post(room, sbIdx, room.settings.sb, "SB");
  post(room, bbIdx, room.settings.bb, "BB");
  room.hand.currentBet = Math.max(seats[sbIdx].bet, seats[bbIdx].bet, room.settings.bb);
  room.hand.minRaise = room.settings.bb;
  room.hand.toAct = nextIdx(seats, bbIdx, canAct);
  maybeAdvance(room);
}

function post(room, idx, amt, label) {
  const s = room.hand.seats[idx];
  const p = byId(room, s.id);
  const pay = Math.min(amt, p.stack);
  p.stack -= pay;
  s.bet += pay;
  s.total += pay;
  if (p.stack === 0) s.allIn = true;
  s.lastAction = label;
  log(room, `${p.name} posts ${label} ${pay}`);
}

export function act(room, playerId, action, amount) {
  const h = room.hand;
  if (!h || !["preflop", "flop", "turn", "river"].includes(h.street)) throw err("No betting right now");
  const idx = h.seats.findIndex((s) => s.id === playerId);
  if (idx < 0) throw err("You're not in this hand");
  if (idx !== h.toAct) throw err("Not your turn");
  const s = h.seats[idx];
  const p = byId(room, playerId);
  const toCall = h.currentBet - s.bet;

  const putIn = (amt) => {
    const pay = Math.min(amt, p.stack);
    p.stack -= pay;
    s.bet += pay;
    s.total += pay;
    if (p.stack === 0) s.allIn = true;
    return pay;
  };
  const raiseTo = (target) => {
    const prevBet = h.currentBet;
    putIn(target - s.bet);
    const inc = s.bet - prevBet;
    if (s.bet > prevBet) {
      h.currentBet = s.bet;
      if (inc >= h.minRaise) h.minRaise = inc;
      // everyone else must respond
      h.seats.forEach((o, j) => { if (j !== idx && canAct(o)) o.acted = false; });
    }
  };

  switch (action) {
    case "fold":
      s.folded = true;
      s.lastAction = "Fold";
      stat(room, playerId).folds++;
      log(room, `${p.name} folds`);
      break;
    case "check":
      if (toCall > 0) throw err(`You must call ${toCall} or fold`);
      s.lastAction = "Check";
      log(room, `${p.name} checks`);
      break;
    case "call": {
      if (toCall <= 0) throw err("Nothing to call — check instead");
      const paid = putIn(toCall);
      s.lastAction = s.allIn ? "All-in" : "Call";
      log(room, `${p.name} calls ${paid}${s.allIn ? " (all-in)" : ""}`);
      break;
    }
    case "raise": {
      // amount = total bet this street ("raise to")
      const target = Math.floor(Number(amount));
      if (!Number.isFinite(target)) throw err("Enter an amount");
      const maxTo = s.bet + p.stack;
      const minTo = h.currentBet + h.minRaise;
      if (target > maxTo) throw err("You don't have that many chips");
      if (target <= h.currentBet) throw err(`Raise must be more than ${h.currentBet}`);
      if (target < minTo && target !== maxTo) throw err(`Minimum ${h.currentBet === 0 ? "bet" : "raise to"} is ${minTo}`);
      const wasBet = h.currentBet === 0;
      raiseTo(target);
      s.lastAction = s.allIn ? "All-in" : wasBet ? "Bet" : "Raise";
      log(room, `${p.name} ${s.allIn ? "goes all-in to" : wasBet ? "bets" : "raises to"} ${s.bet}`);
      break;
    }
    case "allin": {
      const target = s.bet + p.stack;
      if (p.stack <= 0) throw err("No chips left");
      if (target <= h.currentBet) {
        putIn(p.stack);
      } else {
        raiseTo(target);
      }
      s.lastAction = "All-in";
      log(room, `${p.name} is ALL-IN (${s.bet})`);
      break;
    }
    default:
      throw err("Unknown action");
  }
  s.acted = true;
  if (s.allIn && s.lastAction === "All-in") stat(room, playerId).allins++;
  maybeAdvance(room);
}

function roundComplete(h) {
  return h.seats.every((s) => !canAct(s) || (s.acted && s.bet === h.currentBet));
}

function maybeAdvance(room) {
  const h = room.hand;
  const alive = h.seats.filter(live);
  if (alive.length === 1) {
    // everyone else folded
    collectBets(h);
    const total = h.seats.reduce((a, s) => a + s.total, 0);
    const w = byId(room, alive[0].id);
    w.stack += total;
    h.street = "done";
    h.toAct = -1;
    h.winners = [{ amount: total, ids: [w.id] }];
    const st = stat(room, w.id); st.won++; st.biggest = Math.max(st.biggest, total);
    trackLows(room);
    log(room, `${w.name} wins ${f(total)}`);
    return;
  }
  if (!roundComplete(h)) {
    if (!canAct(h.seats[h.toAct]) || (h.seats[h.toAct].acted && h.seats[h.toAct].bet === h.currentBet)) {
      h.toAct = nextIdx(h.seats, h.toAct, (s) => canAct(s) && !(s.acted && s.bet === h.currentBet));
    }
    // a single remaining actor who already matches the bet doesn't need to act
    return;
  }
  // betting round is over
  collectBets(h);
  const actors = h.seats.filter(canAct);
  const order = ["preflop", "flop", "turn", "river", "showdown"];
  if (actors.length <= 1) {
    h.street = "showdown"; // no more betting possible; run it out with real cards
  } else {
    h.street = order[order.indexOf(h.street) + 1];
  }
  if (h.street === "showdown") {
    h.toAct = -1;
    h.pots = buildPots(h);
    refundUncalled(room);
    log(room, `Showdown — pick the winner${h.pots.length > 1 ? "s of each pot" : ""}`);
    return;
  }
  h.currentBet = 0;
  h.minRaise = room.settings.bb;
  h.seats.forEach((s) => { s.acted = false; s.lastAction = s.folded ? "Fold" : s.allIn ? "All-in" : null; });
  h.toAct = nextIdx(h.seats, h.dealerIdx, canAct);
  log(room, `${h.street[0].toUpperCase() + h.street.slice(1)} — deal the cards`);
}

function collectBets(h) {
  h.seats.forEach((s) => (s.bet = 0));
}

// Build main pot + side pots from total contributions.
function buildPots(h) {
  const levels = [...new Set(h.seats.filter(live).map((s) => s.total))].sort((a, b) => a - b);
  const pots = [];
  let prev = 0;
  for (const lvl of levels) {
    let amount = 0;
    for (const s of h.seats) amount += Math.max(0, Math.min(s.total, lvl) - prev);
    const eligible = h.seats.filter((s) => live(s) && s.total >= lvl).map((s) => s.id);
    if (amount > 0) {
      if (eligible.length === 1 && pots.length) {
        // uncalled excess: handled by refund
        pots.push({ amount, eligible, uncalled: true });
      } else pots.push({ amount, eligible });
    }
    prev = lvl;
  }
  // folded players' chips above the top live level go into the last pot
  let extra = 0;
  for (const s of h.seats) extra += Math.max(0, s.total - prev);
  if (extra && pots.length) pots[pots.length - 1].amount += extra;
  return pots;
}

function refundUncalled(room) {
  const h = room.hand;
  h.pots = h.pots.filter((pot) => {
    if (pot.eligible.length === 1) {
      const p = byId(room, pot.eligible[0]);
      p.stack += pot.amount;
      hp(room, p.id).total -= pot.amount;
      log(room, `${pot.amount} uncalled returned to ${p.name}`);
      return false;
    }
    return true;
  });
  h.pots.forEach((pot, i) => (pot.name = i === 0 ? "Main pot" : `Side pot ${i}`));
}

// winnersByPot: array (one entry per pot) of arrays of player ids
export function award(room, playerId, winnersByPot) {
  const h = room.hand;
  if (!h || h.street !== "showdown") throw err("Nothing to award");
  if (!byId(room, playerId)) throw err("Not at this table");
  if (!Array.isArray(winnersByPot) || winnersByPot.length !== h.pots.length) throw err("Pick a winner for every pot");
  const results = [];
  h.pots.forEach((pot, i) => {
    const ids = [...new Set(winnersByPot[i] || [])].filter((id) => pot.eligible.includes(id));
    if (!ids.length) throw err(`Pick a winner for ${pot.name}`);
    // order winners starting left of dealer for odd chips
    const order = h.seats.map((s, j) => ({ id: s.id, d: (j - h.dealerIdx - 1 + h.seats.length) % h.seats.length }));
    ids.sort((a, b) => order.find((o) => o.id === a).d - order.find((o) => o.id === b).d);
    const share = Math.floor(pot.amount / ids.length);
    let rem = pot.amount - share * ids.length;
    ids.forEach((id) => {
      const p = byId(room, id);
      const win = share + (rem-- > 0 ? 1 : 0);
      p.stack += win;
      const st = stat(room, id); st.won++; st.biggest = Math.max(st.biggest, win);
    });
    results.push({ amount: pot.amount, ids, name: pot.name });
    log(room, `${ids.map((id) => byId(room, id).name).join(" & ")} ${ids.length > 1 ? "split" : "wins"} ${pot.name.toLowerCase()} (${pot.amount})`);
  });
  h.winners = results;
  h.street = "done";
  trackLows(room);
}

// ---------- host / admin ----------
export function admin(room, playerId, cmd, data = {}) {
  const isHost = playerId === room.hostId;
  const me = byId(room, playerId);
  if (!me) throw err("Not at this table");
  const inHand = room.hand && room.hand.street !== "done";

  switch (cmd) {
    case "sitout":
      me.sittingOut = !!data.value;
      log(room, `${me.name} ${me.sittingOut ? "sits out" : "is back"}`);
      return;
    case "rename":
      me.name = cleanName(data.name);
      return;
    case "borrow": {
      if (!between(room)) throw err("You can borrow once this hand is over");
      const lender = byId(room, data.to);
      if (!lender || lender.id === me.id) throw err("Pick someone to borrow from");
      const amount = clampInt(data.amount, 0, 1e9, 0);
      if (amount < 1) throw err("Enter how many chips you need");
      room.requests = (room.requests || []).filter((r) => r.from !== me.id);
      room.requests.push({ id: rid(), from: me.id, to: lender.id, amount, status: "pending", t: Date.now() });
      return;
    }
    case "borrowClear":
      room.requests = (room.requests || []).filter((r) => r.from !== me.id);
      return;
    case "lend": {
      const r = (room.requests || []).find((x) => x.id === data.id && x.to === me.id && x.status === "pending");
      if (!r) throw err("That request was withdrawn");
      if (!data.accept) { r.status = "declined"; return; }
      if (!between(room)) throw err("You can lend once this hand is over");
      const b = byId(room, r.from);
      room.requests = room.requests.filter((x) => x.id !== r.id);
      if (!b) throw err("They've left the table");
      if (r.amount > me.stack) throw err(`You only have ${me.stack} chips`);
      me.stack -= r.amount;
      b.stack += r.amount;
      room.loans ||= [];
      let loan = room.loans.find((l) => l.from === me.id && l.to === b.id);
      if (!loan) room.loans.push((loan = { from: me.id, to: b.id, fromName: me.name, toName: b.name, lent: 0, repaid: 0 }));
      loan.lent += r.amount;
      stat(room, me.id).lent += r.amount;
      log(room, `${me.name} lent ${b.name} ${f(r.amount)}`, "loan");
      return;
    }
    case "repay": {
      if (!between(room)) throw err("You can pay back once this hand is over");
      const loan = (room.loans || []).find((l) => l.from === data.to && l.to === me.id);
      const owed = loan ? loan.lent - loan.repaid : 0;
      if (owed <= 0) throw err("You don't owe them anything");
      const lender = byId(room, loan.from);
      if (!lender) throw err(`${loan.fromName} has left the table`);
      const amt = clampInt(data.amount, 1, owed, owed);
      if (amt > me.stack) throw err(`You only have ${me.stack} chips`);
      me.stack -= amt;
      lender.stack += amt;
      loan.repaid += amt;
      log(room, `${me.name} paid ${lender.name} back ${f(amt)}${loan.repaid >= loan.lent ? ", all square" : ""}`, "loan");
      return;
    }
    case "endNight":
      if (!between(room)) throw err("Finish this hand first");
      room.ended = { t: Date.now() };
      log(room, "The night is over");
      return;
    case "reopen":
      room.ended = null;
      log(room, "Back to the table");
      return;
    case "leave": {
      if (inHand && hp(room, me.id) && !hp(room, me.id).folded) throw err("Fold or finish the hand before leaving");
      const debts = owedBy(room, me.id);
      if (debts.length) throw err(`Pay back ${debts.map((l) => l.fromName).join(" and ")} before you leave`);
      depart(room, me);
      log(room, `${me.name} left the table`);
      if (room.hostId === me.id && room.players.length) room.hostId = room.players[0].id;
      return;
    }
  }

  if (!isHost) throw err("Only the host can do that");
  switch (cmd) {
    case "settings": {
      if (inHand) throw err("Change blinds between hands");
      const sb = clampInt(data.sb, 1, 1e7, room.settings.sb);
      const bb = clampInt(data.bb, sb, 1e7, Math.max(room.settings.bb, sb));
      room.settings.sb = sb;
      room.settings.bb = bb;
      room.settings.startingStack = clampInt(data.startingStack, 1, 1e9, room.settings.startingStack);
      log(room, `Blinds are now ${sb}/${bb}`);
      return;
    }
    case "setStack": {
      const p = byId(room, data.id);
      if (!p) throw err("No such player");
      if (inHand && hp(room, p.id)) throw err("Adjust chips between hands");
      p.stack = clampInt(data.stack, 0, 1e9, p.stack);
      log(room, `Host set ${p.name}'s stack to ${p.stack}`);
      return;
    }
    case "kick": {
      const p = byId(room, data.id);
      if (!p || p.id === me.id) throw err("Can't remove that player");
      if (inHand && hp(room, p.id) && !hp(room, p.id).folded) throw err("Fold them first, or wait for the hand to end");
      // their chips repay what they owe before they go
      for (const l of owedBy(room, p.id)) {
        const lender = byId(room, l.from);
        const pay = Math.min(p.stack, l.lent - l.repaid);
        if (!lender || pay <= 0) continue;
        p.stack -= pay; lender.stack += pay; l.repaid += pay;
        log(room, `${p.name}'s chips paid ${lender.name} back ${f(pay)}`, "loan");
      }
      depart(room, p);
      log(room, `${p.name} was removed`);
      return;
    }
    case "forceFold": {
      // for someone who wandered off
      const h = room.hand;
      if (!inHand || h.toAct < 0) throw err("Nobody to fold");
      const s = h.seats[h.toAct];
      const p = byId(room, s.id);
      act(room, s.id, h.currentBet > s.bet ? "fold" : "check");
      log(room, `(host acted for ${p.name})`);
      return;
    }
    case "cancelHand": {
      if (!room.hand || room.hand.street === "done") throw err("No hand to cancel");
      room.hand.seats.forEach((s) => (byId(room, s.id) && (byId(room, s.id).stack += s.total)));
      room.hand = null;
      room.dealerSeat = room.dealerSeat; // keep button
      log(room, "Hand cancelled — chips returned");
      return;
    }
    case "makeHost": {
      const p = byId(room, data.id);
      if (!p) throw err("No such player");
      room.hostId = p.id;
      log(room, `${p.name} is now the host`);
      return;
    }
    default:
      throw err("Unknown command");
  }
}

function depart(room, p) {
  room.departed ||= [];
  room.departed.push({ id: p.id, name: p.name, stack: p.stack, buyIn: Math.round(p.buyIns * room.settings.startingStack) });
  room.players = room.players.filter((x) => x.id !== p.id);
  room.requests = (room.requests || []).filter((r) => r.from !== p.id && r.to !== p.id);
}

export function handle(room, playerId, body) {
  const { type } = body;
  if (type === "start") startHand(room, playerId);
  else if (type === "act") act(room, playerId, body.action, body.amount);
  else if (type === "award") award(room, playerId, body.winners);
  else if (type === "admin") admin(room, playerId, body.cmd, body.data);
  else throw err("Unknown request");
  room.version += 1;
  room.updatedAt = Date.now();
}
