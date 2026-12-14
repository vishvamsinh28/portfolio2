/**
 * What must never lose a game: every scenario here is a thing a player
 * can do to an online table — reload, close the tab, lose the network,
 * walk away from the clock, leave — on either side of the host. Each one
 * ends with every table that's still open agreeing on the same position.
 */
import assert from "node:assert/strict";
import { Browser, openTab, run, play, playActions, sameState, digest, clock, bus, flush } from "./harness.mjs";

const NAMES = ["H", "A", "B", "C"];
let failures = 0;
async function scenario(title, fn) {
  if (process.env.ONLY && !title.includes(process.env.ONLY)) return;
  bus.rooms = new Map();
  bus.latency = () => 1;
  bus.trace = !!process.env.TRACE;
  try {
    await fn();
    console.log(`ok   ${title}`);
  } catch (e) {
    failures += 1;
    console.log(`FAIL ${title}\n     ${e.stack.split("\n").slice(0, 4).join("\n     ")}`);
  }
}

async function setup(n = 3) {
  const browsers = NAMES.slice(0, n).map((x) => new Browser(x));
  const tabs = browsers.map((b) => openTab(b, { name: b.name }));
  await flush();
  await tabs[0].call(({ online }) => online.host("H"));
  await run(tabs, 50);
  const code = tabs[0].net.code;
  assert.equal(tabs[0].net.status, "lobby");
  for (let i = 1; i < n; i += 1) {
    await tabs[i].call(({ online }) => online.join(code, NAMES[i]));
    await run(tabs, 100);
  }
  await run(tabs, 200);
  for (const t of tabs) assert.equal(t.net.status, "lobby", `${t.tab.id} should be in the lobby`);
  assert.equal(tabs[0].net.players.length, n);
  tabs[0].call(({ online }) => online.startGame());
  await run(tabs, 300);
  for (const t of tabs) {
    assert.equal(t.net.status, "playing", `${t.tab.id} playing`);
    assert.ok(t.state, `${t.tab.id} has a state`);
  }
  return { browsers, tabs, code };
}

const seat = (tab, of) => tab.state.players.find((p) => p.clientId === of.net.myId);
const onTurn = (tabs) => tabs.find((t) => t.inst.mounted && t.state && t.state.players[t.state.current].clientId === t.net.myId);

await scenario("lockstep: three tables play twelve actions and agree", async () => {
  const { tabs } = await setup(3);
  const done = await playActions(tabs, 12);
  assert.equal(done, 12);
  sameState(tabs, "after play");
  assert.ok(tabs[0].state.turn > 1);
});

await scenario("clock: nobody acts, the host skips after 60s + grace, everyone agrees", async () => {
  const { tabs } = await setup(3);
  const before = tabs[0].state.current;
  assert.ok(tabs[0].ui.deadline > 0, "host shows a deadline");
  assert.ok(tabs[1].ui.deadline > 0, "guest shows a deadline");
  await run(tabs, 60000);
  assert.equal(tabs[0].state.current, before, "not skipped before the grace");
  await run(tabs, 2500);
  assert.equal(tabs[0].state.players[before].strikes, 1);
  assert.notEqual(tabs[0].state.current, before);
  sameState(tabs, "after skip");
  // A skip in the select phase wastes the throw.
  const who = onTurn(tabs);
  play(who);
  await run(tabs, 800);
  assert.equal(who.ui.phase, "select");
  const cur = who.state.current;
  await run(tabs, 62000);
  assert.equal(tabs[0].state.players[cur].strikes, 1);
  assert.equal(tabs[0].state.throw, null);
  sameState(tabs, "after select skip");
});

await scenario("three strikes: the seat is out, its pieces are off, the last one standing wins by forfeit", async () => {
  const { tabs } = await setup(2);
  const idle = tabs[1];
  const idleIdx = seat(tabs[0], idle).id;
  // The host plays its own turns; the guest never does.
  for (let guard = 0; guard < 40 && tabs[0].state.phase !== "over"; guard += 1) {
    if (tabs[0].state.current === idleIdx) await run(tabs, 62000);
    else {
      play(tabs[0]);
      await run(tabs, 1200);
    }
  }
  assert.equal(tabs[0].state.phase, "over");
  assert.equal(tabs[0].state.winBy, "forfeit");
  assert.equal(tabs[0].state.players[idleIdx].out, true);
  assert.equal(tabs[0].state.players[idleIdx].outReason, "strikes");
  assert.equal(tabs[0].state.players[idleIdx].strikes, 3);
  assert.ok(tabs[0].state.pieces.filter((p) => p.player === idleIdx).every((p) => p.step === -1));
  sameState(tabs, "forfeit");
  assert.equal(seat(idle, idle).out, true);
});

await scenario("guest reload: same seat, fresh state, strikes kept", async () => {
  const { tabs, code } = await setup(3);
  await playActions(tabs, 4);
  const guest = tabs[1];
  const id = guest.net.myId;
  const idx = seat(tabs[0], guest).id;
  const fresh = guest.reload();
  await run([tabs[0], tabs[2], fresh], 300);
  assert.equal(fresh.net.myId, id, "reload keeps the client id");
  assert.equal(fresh.net.status, "playing");
  assert.equal(fresh.net.role, "guest");
  assert.equal(fresh.ui.frozen, false);
  assert.equal(tabs[0].net.players.find((p) => p.clientId === id).connected, true);
  sameState([tabs[0], tabs[2], fresh], "after reload");
  // Away while on turn: the clock still runs, and the strike is there when they return.
  for (let guard = 0; guard < 12 && tabs[0].state.current !== idx; guard += 1) {
    play(tabs[0]);
    play(tabs[2]);
    await run([tabs[0], tabs[2], fresh], 1200);
  }
  assert.equal(tabs[0].state.current, idx);
  fresh.close();
  await run([tabs[0], tabs[2]], 62000);
  const again = fresh.reopen(code);
  assert.equal(tabs[0].state.players[idx].strikes, 1);
  await run([tabs[0], tabs[2], again], 1500);
  assert.equal(again.net.myId, id, "a new tab takes the seat back from localStorage");
  assert.equal(again.net.status, "playing");
  assert.equal(seat(again, again).strikes, 1);
  sameState([tabs[0], tabs[2], again], "after return");
});

await scenario("host reload within the grace: guests hold the table, then carry on with the same host", async () => {
  const { tabs } = await setup(3);
  await playActions(tabs, 3);
  const host = tabs[0];
  const hostId = host.net.myId;
  const before = sameState(tabs, "before");
  host.close();
  await run([tabs[1], tabs[2]], 4000); // a real reload takes a few seconds
  assert.equal(tabs[1].net.hostDown, "lost");
  assert.equal(tabs[1].ui.frozen, true);
  assert.equal(tabs[2].ui.frozen, true);
  const fresh = host.reopenSame();
  await run([fresh, tabs[1], tabs[2]], 1200);
  assert.equal(fresh.net.role, "host");
  assert.equal(fresh.net.myId, hostId);
  assert.equal(fresh.net.status, "playing");
  assert.equal(tabs[1].net.hostDown, false);
  assert.equal(tabs[1].ui.frozen, false);
  assert.equal(tabs[1].net.hostId, hostId);
  assert.equal(sameState([fresh, tabs[1], tabs[2]], "after host reload"), before);
  assert.ok(fresh.ui.deadline > 0 || fresh.ui.phase === "select" || fresh.ui.phase === "throw");
  const done = await playActions([fresh, tabs[1], tabs[2]], 6);
  assert.equal(done, 6);
  sameState([fresh, tabs[1], tabs[2]], "after more play");
});

await scenario("host gone for good: after the grace the first guest takes over and play continues", async () => {
  const { tabs, code } = await setup(3);
  await playActions(tabs, 3);
  const host = tabs[0];
  host.close();
  await run([tabs[1], tabs[2]], 46000);
  assert.equal(tabs[1].net.role, "host", "A hosts");
  assert.equal(tabs[1].net.term, 2);
  assert.equal(tabs[2].net.role, "guest");
  assert.equal(tabs[2].net.hostId, tabs[1].net.myId);
  assert.equal(tabs[2].net.term, 2);
  assert.equal(tabs[1].ui.frozen, false);
  assert.equal(tabs[2].ui.frozen, false);
  sameState([tabs[1], tabs[2]], "after handover");
  const done = await playActions([tabs[1], tabs[2]], 6);
  assert.equal(done, 6);
  sameState([tabs[1], tabs[2]], "after play under new host");
  // The old host's seat is still there, away; the clock skips it.
  const oldIdx = tabs[1].state.players.findIndex((p) => p.clientId === host.net.myId);
  assert.equal(tabs[1].net.players[oldIdx].connected, false);
  // The old host comes back with a stale term and is seated as a guest.
  const back = host.reopen(code);
  await run([tabs[1], tabs[2], back], 1800);
  assert.equal(back.net.role, "guest", "old host demoted");
  assert.equal(back.net.hostId, tabs[1].net.myId);
  assert.equal(back.net.term, 2);
  assert.equal(back.net.status, "playing");
  assert.equal(back.ui.frozen, false);
  assert.equal(tabs[1].net.role, "host", "A still hosts");
  sameState([tabs[1], tabs[2], back], "after old host returns");
  const more = await playActions([tabs[1], tabs[2], back], 6);
  assert.equal(more, 6);
  sameState([tabs[1], tabs[2], back], "three tables again");
});

await scenario("two players: the guest takes over, then the old host returns and sits down as a guest", async () => {
  const { tabs, code } = await setup(2);
  await playActions(tabs, 2);
  const host = tabs[0];
  const guest = tabs[1];
  host.close();
  await run([guest], 46000);
  assert.equal(guest.net.role, "host");
  assert.equal(guest.net.term, 2);
  assert.equal(guest.ui.frozen, false);
  const back = host.reopen(code);
  await run([guest, back], 2500);
  assert.equal(back.net.role, "guest", "old host sat down");
  assert.equal(back.net.hostId, guest.net.myId);
  assert.equal(back.net.term, 2);
  assert.equal(back.net.status, "playing");
  assert.equal(back.ui.frozen, false);
  assert.equal(guest.net.role, "host");
  assert.equal(guest.net.players.find((p) => p.clientId === back.net.myId).connected, true);
  sameState([guest, back], "after the old host returns");
  const done = await playActions([guest, back], 6);
  assert.equal(done, 6);
  sameState([guest, back], "two tables again");
});

await scenario("two hosts of the same term meet: the seat nearer the top keeps the table", async () => {
  const { tabs } = await setup(3);
  await playActions(tabs, 2);
  // Both guests lose the host and, cut off from each other, each takes over.
  tabs[0].close();
  const [a, b] = [tabs[1], tabs[2]];
  b.vanish();
  await run([a, b], 60000);
  assert.equal(a.net.role, "host");
  assert.equal(b.net.role, "host");
  assert.equal(a.net.term, 2);
  assert.equal(b.net.term, 2);
  // B's network is back and the two hosts meet.
  b.online();
  await run([a, b], 3000);
  assert.equal(a.net.role, "host", "A, nearer the top, keeps the table");
  assert.equal(b.net.role, "guest", "B sits down");
  assert.equal(b.net.hostId, a.net.myId);
  assert.equal(b.ui.frozen, false);
  sameState([a, b], "after the two hosts met");
  const done = await playActions([a, b], 4);
  assert.equal(done, 4);
  sameState([a, b], "play on");
});

await scenario("host leaves on purpose: immediate handover, the seat is out of the game", async () => {
  const { tabs } = await setup(3);
  await playActions(tabs, 2);
  const hostId = tabs[0].net.myId;
  tabs[0].call(({ online }) => online.leave());
  await run([tabs[1], tabs[2]], 3000);
  assert.equal(tabs[1].net.role, "host");
  const idx = tabs[1].state.players.findIndex((p) => p.clientId === hostId);
  assert.equal(tabs[1].state.players[idx].out, true);
  assert.equal(tabs[1].state.players[idx].outReason, "left");
  sameState([tabs[1], tabs[2]], "after host left");
  assert.ok(tabs[0].events.some((e) => e.startsWith("left:")));
  assert.equal(tabs[0].net.status, "idle");
});

await scenario("two players, host leaves: the guest wins by forfeit", async () => {
  const { tabs } = await setup(2);
  tabs[0].call(({ online }) => online.leave());
  await run([tabs[1]], 3000);
  assert.equal(tabs[1].net.role, "host");
  assert.equal(tabs[1].state.phase, "over");
  assert.equal(tabs[1].state.winBy, "forfeit");
  assert.equal(tabs[1].state.players[tabs[1].state.winner].clientId, tabs[1].net.myId);
});

await scenario("guest leaves on purpose: the host puts the seat out at once", async () => {
  const { tabs } = await setup(3);
  await playActions(tabs, 2);
  const id = tabs[2].net.myId;
  tabs[2].call(({ online }) => online.leave());
  await run([tabs[0], tabs[1]], 1500);
  const idx = tabs[0].state.players.findIndex((p) => p.clientId === id);
  assert.equal(tabs[0].state.players[idx].out, true);
  assert.equal(tabs[0].state.players[idx].outReason, "left");
  sameState([tabs[0], tabs[1]], "after guest left");
  const done = await playActions([tabs[0], tabs[1]], 6);
  assert.equal(done, 6);
  sameState([tabs[0], tabs[1]], "play on");
  // Play again deals without the seat that left.
  for (let guard = 0; guard < 400 && tabs[0].state.phase !== "over"; guard += 1) await playActions([tabs[0], tabs[1]], 1, 900);
  if (tabs[0].state.phase === "over") {
    tabs[0].call(({ online }) => online.playAgain());
    await run([tabs[0], tabs[1]], 300);
    assert.equal(tabs[0].state.players.length, 2);
    assert.equal(tabs[1].state.players.length, 2);
    assert.equal(tabs[0].state.turn, 1);
  }
});

await scenario("host removes an away seat by hand", async () => {
  const { tabs } = await setup(3);
  const id = tabs[2].net.myId;
  tabs[2].close();
  await run([tabs[0], tabs[1]], 200);
  assert.equal(tabs[0].net.players.find((p) => p.clientId === id).connected, false);
  tabs[0].call(({ online }) => online.removePlayer(id));
  await run([tabs[0], tabs[1]], 1500);
  const idx = tabs[0].state.players.findIndex((p) => p.clientId === id);
  assert.equal(tabs[0].state.players[idx].out, true);
  assert.equal(tabs[0].state.players[idx].outReason, "removed");
  sameState([tabs[0], tabs[1]], "after removal");
});

await scenario("host hands an away seat to the computer, and back when its owner returns", async () => {
  const { tabs, code } = await setup(3);
  const guest = tabs[2];
  const id = guest.net.myId;
  guest.close();
  await run([tabs[0], tabs[1]], 200);
  tabs[0].call(({ online }) => online.replaceWithAi(id));
  await run([tabs[0], tabs[1]], 300);
  assert.equal(seat(tabs[0], guest).kind, "ai");
  assert.equal(tabs[1].state.players.find((p) => p.clientId === id).kind, "ai");
  const done = await playActions([tabs[0], tabs[1]], 6, 1500);
  assert.ok(done >= 3, "the computer plays the seat");
  sameState([tabs[0], tabs[1]], "with ai seat");
  const back = guest.reopen(code);
  await run([tabs[0], tabs[1], back], 1500);
  assert.equal(back.net.status, "playing");
  assert.equal(seat(tabs[0], back).kind, "human", "seat handed back");
  assert.equal(seat(back, back).kind, "human");
  sameState([tabs[0], tabs[1], back], "after return");
});

await scenario("a throw that crosses the host's skip on the wire: the host's table stands", async () => {
  const { tabs } = await setup(2);
  // Bring the turn round to the guest; the host's own throw can't clash with its own clock.
  for (let guard = 0; guard < 20 && onTurn(tabs) !== tabs[1]; guard += 1) {
    play(tabs[0]);
    await run(tabs, 1200);
  }
  const who = tabs[1];
  const other = tabs[0];
  assert.equal(onTurn(tabs), who);
  const idx = who.state.current;
  // The player's messages take 400ms to reach the host.
  await run(tabs, 40);
  const slow = who.peerId;
  bus.latency = (from) => (from === slow ? 400 : 1);
  await run(tabs, tabs[0].ui.deadline + 1300 - Date.now());
  assert.equal(who.ui.phase, "throw");
  play(who); // sent at +61.3s, lands at +61.7s; the host skips at +61.5s
  await run(tabs, 3000);
  assert.equal(tabs[0].state.players[idx].strikes, 1, "the skip stood");
  assert.equal(other.state.players[idx].strikes, 1);
  sameState(tabs, "after the clash");
  assert.notEqual(tabs[0].state.current, idx);
});

await scenario("host reloads with an old snapshot: it adopts the guests' newer state", async () => {
  const { tabs } = await setup(3);
  await playActions(tabs, 6);
  const host = tabs[0];
  const key = `ludo-table:${host.net.myId}`;
  const stale = JSON.parse(host.browser.localStorage.getItem(key));
  await playActions(tabs, 4);
  const newest = sameState(tabs, "before");
  const newSeq = host.game.actions.snapshot().seq;
  assert.ok(newSeq > stale.seq);
  host.browser.localStorage.setItem(key, JSON.stringify({ ...stale, at: Date.now() }));
  const fresh = host.reload();
  await run([fresh, tabs[1], tabs[2]], 800);
  assert.equal(fresh.net.role, "host");
  assert.equal(fresh.game.actions.snapshot().seq, newSeq, "host caught up");
  assert.equal(sameState([fresh, tabs[1], tabs[2]], "after catch-up"), newest);
  assert.equal(tabs[1].ui.frozen, false);
});

await scenario("network blip on a guest: it re-announces and is back within seconds", async () => {
  const { tabs } = await setup(3);
  await playActions(tabs, 2);
  const guest = tabs[2];
  guest.vanish();
  await run(tabs, 9000);
  assert.equal(tabs[0].net.players.find((p) => p.clientId === guest.net.myId).connected, false);
  assert.equal(guest.net.hostDown, "lost");
  guest.online();
  await run(tabs, 12000);
  assert.equal(guest.net.hostDown, false, "guest found the host again");
  assert.equal(guest.ui.frozen, false);
  assert.equal(tabs[0].net.players.find((p) => p.clientId === guest.net.myId).connected, true);
  sameState(tabs, "after blip");
});

await scenario("lobby: a guest reload keeps its seat; a host reload keeps the room", async () => {
  const browsers = NAMES.slice(0, 3).map((x) => new Browser(x));
  const tabs = browsers.map((b) => openTab(b, { name: b.name }));
  await flush();
  await tabs[0].call(({ online }) => online.host("H"));
  await run(tabs, 50);
  const code = tabs[0].net.code;
  for (let i = 1; i < 3; i += 1) {
    await tabs[i].call(({ online }) => online.join(code, NAMES[i]));
    await run(tabs, 100);
  }
  await run(tabs, 200);
  tabs[1].call(({ online }) => online.cycleColor());
  await run(tabs, 100);
  const color = tabs[0].net.players.find((p) => p.clientId === tabs[1].net.myId).color;
  const g = tabs[1].reload();
  await run([tabs[0], g, tabs[2]], 400);
  assert.equal(g.net.status, "lobby");
  assert.equal(tabs[0].net.players.length, 3);
  assert.equal(tabs[0].net.players.find((p) => p.clientId === g.net.myId).color, color, "colour kept");
  tabs[0].close();
  await run([g, tabs[2]], 3000);
  assert.equal(g.net.hostDown, "lost");
  const h = tabs[0].reopenSame();
  await run([h, g, tabs[2]], 1200);
  assert.equal(h.net.role, "host");
  assert.equal(h.net.status, "lobby");
  assert.equal(h.net.players.length, 3);
  assert.equal(g.net.hostDown, false);
  assert.equal(g.net.status, "lobby");
  h.call(({ online }) => online.startGame());
  await run([h, g, tabs[2]], 300);
  for (const t of [h, g, tabs[2]]) assert.equal(t.net.status, "playing");
  sameState([h, g, tabs[2]], "started after reloads");
});

await scenario("two tabs, one browser: the second is a second player, and a closed tab's seat goes to a new tab", async () => {
  const browsers = [new Browser("H"), new Browser("A")];
  const host = openTab(browsers[0], { name: "H" });
  await flush();
  await host.call(({ online }) => online.host("H"));
  await run([host], 50);
  const code = host.net.code;
  const guest = openTab(browsers[1], { name: "A" });
  await guest.call(({ online }) => online.join(code, "A"));
  await run([host, guest], 300);
  const second = openTab(browsers[1], { search: `?room=${code}` });
  await run([host, guest, second], 1200);
  assert.notEqual(second.net.myId, guest.net.myId);
  assert.equal(host.net.players.length, 3);
  host.call(({ online }) => online.startGame());
  await run([host, guest, second], 300);
  guest.close();
  const third = openTab(browsers[1], { search: `?room=${code}` });
  await run([host, second, third], 1500);
  assert.equal(third.net.myId, guest.net.myId, "took over the closed tab's seat");
  assert.equal(third.net.status, "playing");
  sameState([host, second, third], "after takeover");
});

/* --- local tables: the same clock, and a save that survives a reload ------ */

const localPlayers = [
  { name: "You", color: "red", kind: "human" },
  { name: "Ba", color: "blue", kind: "ai", diff: "easy" },
];

await scenario("local: the clock skips an idle human, pausing holds it, three strikes lose the game", async () => {
  const tab = openTab(new Browser("L"));
  await flush();
  tab.call(({ game }) => game.actions.start({ players: localPlayers }));
  await run([tab], 100);
  assert.equal(tab.ui.phase, "throw");
  assert.ok(tab.ui.deadline > 0, "a local game shows the clock");
  // Pausing stops the clock: 40s paused + 30s live is still short of 60s.
  tab.call(({ game }) => game.actions.setPaused(true));
  await run([tab], 40000);
  tab.call(({ game }) => game.actions.setPaused(false));
  await run([tab], 30000);
  assert.equal(tab.state.players[0].strikes, 0, "no strike while paused");
  await run([tab], 31000);
  assert.equal(tab.state.players[0].strikes, 1, "skipped after 60s on the clock");
  // Ba plays its turns by itself; the human keeps idling.
  for (let guard = 0; guard < 30 && tab.state.phase !== "over"; guard += 1) await run([tab], 62000);
  assert.equal(tab.state.phase, "over");
  assert.equal(tab.state.winBy, "forfeit");
  assert.equal(tab.state.players[1].kind, "ai");
  assert.equal(tab.state.winner, 1);
  assert.equal(tab.state.players[0].out, true);
});

await scenario("local: a saved position comes back at the same prompt with the same pieces", async () => {
  const tab = openTab(new Browser("L"));
  await flush();
  tab.call(({ game }) => game.actions.start({ players: localPlayers }));
  await run([tab], 100);
  const done = await playActions([tab], 5);
  assert.equal(done, 5);
  const snap = tab.game.actions.snapshot();
  const before = digest(snap.state);
  const fresh = openTab(new Browser("L2"));
  await flush();
  fresh.call(({ game }) => game.actions.loadLocal(snap.state, Date.now() - 60000));
  await run([fresh], 100);
  assert.equal(digest(fresh.state), before);
  assert.ok(fresh.ui.phase === "throw" || fresh.ui.phase === "select", `prompt restored (${fresh.ui.phase})`);
  assert.ok(fresh.ui.deadline > 0, "clock running again");
  const more = await playActions([fresh], 4);
  assert.equal(more, 4);
});

console.log(failures ? `\n${failures} scenario(s) failed` : "\nall scenarios passed");
process.exit(failures ? 1 : 0);
