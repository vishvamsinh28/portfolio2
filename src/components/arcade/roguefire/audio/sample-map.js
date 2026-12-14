/**
 * Routes each kit sound to a recorded sample when one has loaded and
 * lets the synth version play otherwise, so the mix is identical in
 * shape whether the samples arrived or not.
 */

const GUN = {
  rifle: "rifle",
  smg: "smg",
  shotgun: "shotgun",
  sniper: "sniper",
  hmg: "hmg",
  rocket: "rocket",
  plasma: "plasma",
  cannon: "cannon",
  umbra: "umbra",
  arc: "arc",
  bullet: "ebullet",
  pellet: "eshotgun",
  eshotgun: "eshotgun",
  heavy: "hmg",
  snipe: "sniper",
  esniper: "sniper",
  laser: "laser",
  elaser: "laser",
  bolt: "bolt",
  ebolt: "bolt",
  erocket: "rocket",
  shell: "shell",
  eshell: "shell",
  eturret: "ebullet",
  orb: "umbra",
};

export function withSamples(kit, samples) {
  const S = (name, o) => samples.play(name, o);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  let stepN = 0;
  const pickupName = (kind) =>
    kind === "hp" || kind === "hpBig"
      ? "hp"
      : kind === "scrap"
        ? "scrap"
        : kind === "ammo" || kind === "gren"
          ? "ammo"
          : kind === "weapon"
            ? "weapon"
            : kind === "intel"
              ? "intel"
              : kind === "armor"
                ? "armor"
                : null;
  const over = {
    gun(id, v = 1) {
      const n = GUN[id];
      if (
        n &&
        S(n, {
          vol: v * (id === "heavy" ? 0.8 : id === "orb" ? 0.6 : 1),
          rate:
            id === "heavy"
              ? 0.9
              : id === "eturret"
                ? 1.15
                : id === "pellet"
                  ? 1.1
                  : 1,
          gap: 0.025,
        })
      )
        return;
      kit.gun(id, v);
    },
    reloadStart(id) {
      if (S("reload", { vol: 0.8 })) return;
      kit.reloadStart(id);
    },
    empty() {
      if (S("empty", { vol: 0.7, gap: 0.15 })) return;
      kit.empty();
    },
    swap() {
      if (S("switch", { vol: 0.7 })) return;
      kit.swap();
    },
    hitEnemy(big, crit) {
      if (
        S(pick(["hit1", "hit2", "hit3"]), {
          vol: crit ? 1 : 0.7,
          rate: big ? 0.85 : 1,
          gap: 0.02,
        })
      )
        return;
      kit.hitEnemy(big, crit);
    },
    block() {
      if (S("armor", { vol: 0.8 })) return;
      kit.block();
    },
    explosion(big, v = 1) {
      if (
        S(big ? pick(["boom_l1", "boom_l2"]) : pick(["boom_m1", "boom_m2"]), {
          vol: v,
          gap: 0.04,
        })
      )
        return;
      kit.explosion(big, v);
    },
    plasmaPop() {
      if (S("boom_s1", { vol: 0.45, rate: 1.3, gap: 0.04 })) return;
      kit.plasmaPop();
    },
    hurt(v = 1) {
      if (S(pick(["hurt1", "hurt2"]), { vol: v, gap: 0.1 })) return;
      kit.hurt(v);
    },
    armorHit() {
      if (S("armor", { vol: 0.7, gap: 0.08 })) return;
      kit.armorHit();
    },
    die() {
      if (S("die_h1", { vol: 1 })) return;
      kit.die();
    },
    downed() {
      if (S("die_h2", { vol: 0.9 })) return;
      kit.downed();
    },
    revive() {
      if (S("hp", { vol: 0.9, rate: 1.1 })) return;
      kit.revive();
    },
    respawn() {
      if (S("blink", { vol: 0.6, rate: 0.8 })) return;
      kit.respawn();
    },
    jump() {
      if (S("jump", { vol: 0.5, gap: 0.08 })) return;
      kit.jump();
    },
    land(force) {
      if (S("land", { vol: 0.25 + 0.5 * force, gap: 0.06 })) return;
      kit.land(force);
    },
    step() {
      stepN ^= 1;
      if (S(stepN ? "step1" : "step2", { vol: 0.28, gap: 0.1 })) return;
      kit.step();
    },
    melee() {
      if (S("melee", { vol: 0.8, gap: 0.1 })) return;
      kit.melee();
    },
    meleeHit() {
      if (S("meleehit", { vol: 1 })) return;
      kit.meleeHit();
    },
    grenadeThrow() {
      if (S("grenade", { vol: 0.6 })) return;
      kit.grenadeThrow();
    },
    pickup(kind) {
      const n = pickupName(kind);
      if (
        n &&
        S(n, {
          vol: kind === "scrap" ? 0.5 : 0.8,
          gap: kind === "scrap" ? 0.05 : 0.03,
        })
      )
        return;
      kit.pickup(kind);
    },
    checkpoint() {
      if (S("fanfare", { vol: 0.8 })) return;
      kit.checkpoint();
    },
    autoCheckpoint() {
      if (S("tick", { vol: 0.45, rate: 1.25, gap: 0.3 })) return;
      kit.autoCheckpoint();
    },
    objective() {
      if (S("fanfare", { vol: 0.8, rate: 1.1 })) return;
      kit.objective();
    },
    secret() {
      if (S("intel", { vol: 0.8, rate: 1.2 })) return;
      kit.secret();
    },
    wave() {
      if (S("alarm", { vol: 0.7 })) return;
      kit.wave();
    },
    waveClear() {
      if (S("clear", { vol: 0.7 })) return;
      kit.waveClear();
    },
    bossStart() {
      S("alarm", { vol: 0.9, rate: 0.85 });
      kit.bossStart();
    },
    bossDead() {
      S("boom_cluster", { vol: 1 });
      kit.bossDead();
    },
    enemyDie(big, robot) {
      if (big) return;
      if (
        S(robot ? pick(["die_r1", "die_r2"]) : pick(["die_h1", "die_h2"]), {
          vol: 0.55,
          gap: 0.05,
        })
      )
        return;
      kit.enemyDie(big, robot);
    },
    propBreak(big) {
      if (
        S(big ? "boom_s2" : "boom_s1", {
          vol: big ? 0.7 : 0.5,
          rate: big ? 0.9 : 1.1,
          gap: 0.05,
        })
      )
        return;
      kit.propBreak(big);
    },
    tileBreak(glass) {
      if (
        S(glass ? "hit3" : "boom_s1", {
          vol: 0.6,
          rate: glass ? 1.4 : 1,
          gap: 0.05,
        })
      )
        return;
      kit.tileBreak(glass);
    },
    collapse() {
      if (S("boom_l2", { vol: 0.8, rate: 0.7 })) return;
      kit.collapse();
    },
    levelClear() {
      if (S("clear", { vol: 1 })) return;
      kit.levelClear();
    },
    killFeed() {
      if (S("tick", { vol: 0.4, rate: 1.3, gap: 0.1 })) return;
      kit.killFeed();
    },
    countTick(n) {
      if (S("tick", { vol: 0.7, rate: n === 0 ? 1.5 : 1 })) return;
      kit.countTick(n);
    },
    blink() {
      if (S("blink", { vol: 0.7, gap: 0.05 })) return;
      kit.blink();
    },
    switchOn() {
      if (S("door", { vol: 0.8 })) return;
      kit.switchOn();
    },
    click() {
      if (S("click", { vol: 0.6 })) return;
      kit.click();
    },
    confirm() {
      if (S("confirm", { vol: 0.7 })) return;
      kit.confirm();
    },
    back() {
      if (S("back", { vol: 0.6 })) return;
      kit.back();
    },
    denied() {
      if (S("denied", { vol: 0.7 })) return;
      kit.denied();
    },
    buy() {
      if (S("weapon", { vol: 0.8 })) return;
      kit.buy();
    },
  };
  return { ...kit, ...over };
}
