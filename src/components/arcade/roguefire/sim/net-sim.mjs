/**
 * Two players over a fake network with latency, jitter and loss: a host
 * and a client run a co-op level; the client predicts its own player
 * and is reconciled from snapshots. We check the client's view of both
 * players tracks the host's truth, snapshots survive loss, and a stall
 * is detected then recovered. Run:
 *   node --no-warnings --import ./src/components/arcade/roguefire/sim/register.mjs src/components/arcade/roguefire/sim/net-sim.mjs
 */
import { createFakeHub } from "../net/transport.js";
import { createClientSession, createHostSession } from "../net/session.js";
import { createBotBrain } from "../engine/bot.js";
import { makeInput } from "../engine/input.js";

const hub = createFakeHub({ latency: 80, jitter: 30, loss: 0.05 });
const mkMe = (name, skin) => ({ name, skin, loadout: { weapons: ["rifle", "smg"], grenade: "frag" }, mods: null, wmods: null });

const hostHandlers = {};
const hostRoom = hub.open("ROOM01", "host", hostHandlers);
const host = createHostSession({ room: hostRoom, me: mkMe("Ember", 0), mode: "coop", settings: { level: 1 } });
Object.assign(hostHandlers, host.handlers);

const clientHandlers = {};
const clientRoom = hub.open("ROOM01", "guest", clientHandlers);
const client = createClientSession({ room: clientRoom, me: mkMe("Cinder", 1), onEnd: (why) => console.log("client ended:", why) });
Object.assign(clientHandlers, client.handlers);

// Lobby: let hellos and roster fly.
for (let i = 0; i < 30; i += 1) hub.advance(100);
console.log("roster:", host.roster.players.map((p) => `${p.pid}:${p.name}:${p.team}:ready=${p.ready}`).join(" "), "| client status", client.status(), "myPid", client.myPid);
client.setReady(true);
for (let i = 0; i < 10; i += 1) hub.advance(100);
console.log("canStart", host.canStart());
host.start();
for (let i = 0; i < 20; i += 1) hub.advance(100);
console.log("client world:", !!client.world, "status", client.status());

// Play: both sides tick at 60 Hz; the host player stands, the client walks right and shoots.
const hostBrain = createBotBrain();
let err = 0;
let maxErr = 0;
let samples = 0;
const DT_MS = 1000 / 60;
const log = [];
for (let t = 0; t < 60 * 20; t += 1) {
  const hw = host.world;
  const hp = hw.players[0];
  const hostInput = hostBrain(hw, hp);
  host.step(hostInput);
  host.drain();
  const cw = client.world;
  const inp = makeInput({ mx: t < 300 ? 1 : 0, fire: t % 2 === 0, jump: t % 90 === 0 });
  client.step(inp);
  client.drain();
  client.frame(1 / 60);
  hub.advance(DT_MS);
  // Compare the client's predicted player to the host's truth (allowing for latency).
  const truth = hw.players.find((p) => p.id === client.localId);
  const mine = cw.players.find((p) => p.id === client.localId);
  if (truth && mine && t > 120) {
    const e = Math.hypot(truth.x - mine.x, truth.y - mine.y);
    err += e;
    maxErr = Math.max(maxErr, e);
    samples += 1;
  }
  if (t % 240 === 0) log.push(`t=${(t / 60).toFixed(0)}s host:(${Math.round(hp.x)},${Math.round(hp.y)}) truth:(${Math.round(truth?.x)},${Math.round(truth?.y)}) predicted:(${Math.round(mine?.x)},${Math.round(mine?.y)}) enemies host/client ${hw.enemies.length}/${cw.enemies.length} proj ${hw.projectiles.live}/${cw.projectiles.live} status ${client.status()}`);
}
console.log(log.join("\n"));
console.log(`prediction error avg ${(err / samples).toFixed(1)}px max ${maxErr.toFixed(1)}px`);

// Instability: drop everything for 4 seconds, then recover.
hub.setNet({ loss: 1 });
for (let t = 0; t < 240; t += 1) {
  host.step(makeInput());
  host.drain();
  client.step(makeInput({ mx: 1 }));
  client.drain();
  client.frame(1 / 60);
  hub.advance(DT_MS);
}
console.log("during blackout: client status", client.status(), "stalled flag", client.world.netStalled);
hub.setNet({ loss: 0 });
for (let t = 0; t < 180; t += 1) {
  host.step(makeInput());
  host.drain();
  client.step(makeInput());
  client.drain();
  client.frame(1 / 60);
  hub.advance(DT_MS);
}
const truth = host.world.players.find((p) => p.id === client.localId);
const mine = client.world.players.find((p) => p.id === client.localId);
console.log("after recovery: status", client.status(), "error", Math.hypot(truth.x - mine.x, truth.y - mine.y).toFixed(1), "px");

// Host leaves: the client learns.
host.leave();
for (let i = 0; i < 10; i += 1) hub.advance(100);
console.log("client status after host left:", client.status());
