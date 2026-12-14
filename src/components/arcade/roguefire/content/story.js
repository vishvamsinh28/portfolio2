/**
 * RogueFire's story: the world, the people, the six chapters and every
 * line of radio chatter and cutscene. Scripts are keyed by id; levels
 * fire them by id from triggers. Cutscenes play between missions,
 * radio lines play over the action without stopping it.
 */

export const WORLD = {
  title: "RogueFire",
  tagline: "The sun went dark. They kept the light.",
  blurb:
    "Nine years after the Blackout, the Iron Concord rations power to the loyal and lets the outer provinces freeze. Now they are building SUNSPEAR — an orbital energy system they call salvation. Ember Cell calls it a weapon. You are the one they send to find out which.",
};

export const CHARACTERS = {
  riko: { id: "riko", name: "Riko Vale", callsign: "Ember", role: "Ember Cell striker", color: "#ffd23e", skin: 0, bio: "Ex-Concord shock trooper. Refused the Verdance order. Never went home." },
  nadia: { id: "nadia", name: "Nadia Okoro", callsign: "Cinder", role: "Ember Cell striker", color: "#ff7a59", skin: 1, bio: "Riko's fireteam partner since the desertion. Faster, louder, and never out of grenades." },
  tobi: { id: "tobi", name: "Tobias Kade", callsign: "Tobi", role: "Comms and intel", color: "#7cf5ff", bio: "The voice in your ear. Cannot hold a rifle straight. Can hold a Concord network open with a paperclip." },
  mara: { id: "mara", name: "Mara Sol", callsign: "Director", role: "Ember Cell director", color: "#c58bff", bio: "Former Concord energy scientist. Designed the reactors that kept the loyal cities lit. Left. Or so she says." },
  teodor: { id: "teodor", name: "Teodor Brann", callsign: "Old Man", role: "Ember Cell founder", color: "#9dbf6b", bio: "Started Ember Cell with six people and a stolen truck. Wants SUNSPEAR in pieces." },
  weir: { id: "weir", name: "Dr. Anselm Weir", callsign: "Weir", role: "Concord chief scientist (defector)", color: "#a8e8ff", bio: "Built the Machine that guards SUNSPEAR's mind. Regrets it, loudly." },
  brandt: { id: "brandt", name: "Col. Ivo Brandt", callsign: "Ironhoof", role: "Concord field commander", color: "#ff5a3a", bio: "Riko's former commanding officer. Gave the Verdance order." },
  dresk: { id: "dresk", name: "Gen. Halvard Dresk", callsign: "The General", role: "Iron Concord supreme commander", color: "#ff2f7a", bio: "Seized the reactors on the day of the Blackout. Has not let go since." },
  machine: { id: "machine", name: "CUSTODIAN", callsign: "The Machine", role: "SUNSPEAR defence intelligence", color: "#ff5ad9", bio: "It does not hate you. It has simply calculated you." },
};

export const CHAPTERS = [
  { n: 1, title: "The Fall", theme: "jungle", levels: [1, 2, 3, 4, 5], blurb: "Ember Cell strikes the Concord's valley outposts. Riko meets the man who gave the order." },
  { n: 2, title: "Iron Territory", theme: "industrial", levels: [6, 7, 8, 9, 10], blurb: "The factories that feed SUNSPEAR. A fight through fire, steel and the Iron General." },
  { n: 3, title: "The Underground", theme: "underground", levels: [11, 12, 13, 14, 15], blurb: "Under the mountains lies the reactor that powers it all — and a betrayal waiting in the dark." },
  { n: 4, title: "The Machine", theme: "machine", levels: [16, 17, 18, 19, 20], blurb: "SUNSPEAR thinks. Dr. Weir knows why. The Custodian would rather he didn't tell you." },
  { n: 5, title: "Enemy Territory", theme: "fortress", levels: [21, 22, 23, 24, 25], blurb: "The Concord's fortress and the General inside it. The war's end — or so it looks." },
  { n: 6, title: "Final Assault", theme: "orbital", levels: [26, 27, 28, 29, 30], blurb: "Up the tether to Sunspear Station. The truth about the Blackout is waiting at the top." },
];

const line = (who, text, o = {}) => ({ who, text, ...o });

/** Scripts: `radio` plays over gameplay; `scene` blocks as a cutscene. */
export const SCRIPTS = {
  /* --- Chapter 1 --------------------------------------------------------- */
  "ch1-intro": {
    scene: true, title: "Chapter 1 — The Fall",
    lines: [
      line("tobi", "Ember, you're on the valley floor. Outpost Zero is the Concord's ear on this whole region."),
      line("riko", "Then let's make them deaf."),
      line("mara", "Quiet and fast, Riko. We need their comms logs intact. Break the guns, not the servers."),
      line("teodor", "Break whatever you like. Just come back."),
      line("riko", "Copy both. Going loud."),
    ],
  },
  "l1-open": { lines: [line("tobi", "Move right, keep low. Their patrols are lazy this far out."), line("tobi", "Hold DOWN + JUMP to drop through ledges. Dash breaks lines of fire.")] },
  "l1-tower": { lines: [line("tobi", "Marksman on the tower. Watch for the laser — when it goes still, he fires."), line("riko", "Seen him.")] },
  "l1-wall": { lines: [line("tobi", "Gate ahead. Shoot it down or find a way over. They'll come at you once you're through."), line("riko", "Good. I'd hate to be ignored.")] },
  "l1-radars": { lines: [line("mara", "Those dishes feed the valley grid. Optional — but I would not mind them gone.")] },
  "l1-bridge": { lines: [line("tobi", "That bridge has been condemned since before the Blackout. Don't stop on it."), line("riko", "Who stops?")] },
  "l1-yard": { lines: [line("tobi", "Comms yard. This is the ear. Expect everyone they've got."), line("mara", "Servers are in the bunker behind. Keep your grenades to yourself, please.")] },
  "l1-cliff": { lines: [line("tobi", "Up the cliff. Something big is parked on top — they're calling it the Warden."), line("riko", "Big things fall further.")] },
  "l1-warden": { lines: [line("tobi", "Automated emplacement — two guns and a core. Take the guns first; the core is armoured until they're gone.")] },
  "l1-clear": { lines: [line("tobi", "Warden's down. Extraction is east. Logs are ours."), line("teodor", "Good work, kid. First of many.")] },
  "ch1-l2-intro": { scene: true, title: "Broken Highway", lines: [line("mara", "The logs mention convoys on the old Highway 9 — reactor parts heading north."), line("teodor", "Reactor parts for what?"), line("mara", "That is what we are going to find out."), line("riko", "I'll ask the convoy.")] },
  "l2-open": { lines: [line("tobi", "Highway 9. Wrecks everywhere. Use them for cover — they blow up, so not for long.")] },
  "l2-convoy": { lines: [line("tobi", "Convoy ahead! APC and escorts. Hit the APC before it empties."), line("riko", "On it.")] },
  "l2-clear": { lines: [line("tobi", "Manifest recovered. Every crate is stamped SUNSPEAR."), line("mara", "…So it's real."), line("teodor", "Whatever it is, it needs a lot of steel.")] },
  "ch1-l3-intro": { scene: true, title: "Jungle Ambush", lines: [line("teodor", "The Concord knows we have the manifest. They'll come for the cell."), line("nadia", "Let them come. We're not the ones lost in the trees."), line("riko", "Draw them into the jungle. Make it ours.")] },
  "l3-open": { lines: [line("nadia", "They're in the canopy. Watch the ledges and the water."), line("tobi", "Blade runners incoming — they close fast. Fire point-blank and your knife comes out. Or dash through them.")] },
  "l3-heli": { lines: [line("tobi", "Gunship! It drops troops — shoot it down before it fills the valley."), line("riko", "Big things fall further. Told you.")] },
  "l3-clear": { lines: [line("nadia", "Ambush is broken. They're pulling back to the relay station."), line("teodor", "Then follow them home.")] },
  "ch1-l4-intro": { scene: true, title: "Enemy Communications", lines: [line("mara", "The relay station links the valley to Concord command. Take it and we hear everything."), line("tobi", "And I finally get a real antenna."), line("riko", "Get in, cut the wires, get out."), line("mara", "Not cut. Tap. Riko, I need it intact.")] },
  "l4-open": { lines: [line("tobi", "Antennas are the objective. Destroy three and the station is blind — sorry, Director."), line("mara", "…Fine. Three. Leave the fourth.")] },
  "l4-clear": { lines: [line("tobi", "I'm in their traffic. Ember — Colonel Brandt is in the valley. Ironhoof himself."), line("riko", "Brandt."), line("nadia", "Riko. Don't."), line("riko", "I'm not going to do anything. I'm going to do everything.")] },
  "ch1-l5-intro": { scene: true, title: "The First Commander", lines: [line("teodor", "Brandt's halftrack is dug in at the ridge. This is your old CO, Riko. You don't have to be the one."), line("riko", "He gave the order at Verdance. He watched my squad die for refusing it."), line("riko", "I have to be the one."), line("nadia", "Then I'm right behind you.")] },
  "l5-open": { lines: [line("tobi", "Ridge road. Ironhoof is at the top. Everything between is his."), line("brandt", "Sergeant Vale. I hoped it was you.", { enemy: true })] },
  "l5-arena": { lines: [line("brandt", "You could have had a career.", { enemy: true }), line("riko", "I have a rifle. Same thing, your side.")] },
  "l5-brandt-rage": { lines: [line("brandt", "You think this ends with me? The General is already past the point where you matter.", { enemy: true })] },
  "l5-clear": { lines: [line("brandt", "…Verdance was… an order… I…", { enemy: true }), line("riko", "I know. That was the problem."), line("tobi", "Ridge is ours. Chapter closed, Ember.")] },
  "ch1-outro": { scene: true, title: "Chapter 1 — Complete", lines: [line("teodor", "Brandt's dead. The valley is free for the first time in nine years."), line("mara", "And the parts are still heading north. To the factories. To Iron Territory."), line("riko", "Then that's where I'm going."), line("nadia", "We. Where we're going.")] },

  /* --- Chapter 2 --------------------------------------------------------- */
  "ch2-intro": { scene: true, title: "Chapter 2 — Iron Territory", lines: [line("mara", "Iron Territory: the foundries that kept the loyal cities lit. Now they build SUNSPEAR."), line("tobi", "Conveyors, crushers, the works. Machines that were never meant for people."), line("teodor", "Then be the wrench, kid.")] },
  "l6-open": { lines: [line("tobi", "Industrial Front. Steam vents burn — cross them when they rest."), line("tobi", "Combat robots here. EMP grenades stun them if you find any.")] },
  "l6-clear": { lines: [line("tobi", "Front's breached. Factory District next. It's… loud.")] },
  "l7-open": { lines: [line("tobi", "Conveyors move you. Crushers don't ask. Timing is everything.")] },
  "l7-clear": { lines: [line("mara", "Production line schematics recovered. These are focusing rings. For a lens the size of a city.")] },
  "l8-open": { lines: [line("tobi", "Assembly line. Turrets on the ceiling — look up, aim up."), line("nadia", "Diagonal shots, Riko. Up-right, up-left.")] },
  "l8-clear": { lines: [line("teodor", "A city-sized lens. What does it focus, Mara?"), line("mara", "…Sunlight. In theory.")] },
  "l9-open": { lines: [line("tobi", "Heavy weapons depot. Whatever you find in there, keep it."), line("riko", "Finally a shopping trip.")] },
  "l9-clear": { lines: [line("tobi", "Depot's ours. And the Iron General is awake. It's a walker the size of a chapel."), line("riko", "Chapels fall.")] },
  "ch2-l10-intro": { scene: true, title: "Iron General", lines: [line("tobi", "The Iron General guards the rail line north. Hammer arms, plasma core, and it does not stop."), line("teodor", "Its arms are its cannons. Break them and it's a very tall target."), line("nadia", "Ready when you are.")] },
  "l10-phase2": { lines: [line("tobi", "Arms are down! Its core is open — hit the chest!")] },
  "l10-phase3": { lines: [line("tobi", "It's venting plasma. Stay off the floor when it charges!")] },
  "l15-phase2": { lines: [line("teodor", "Drills are spinning. It'll throw the whole ceiling at you. Keep moving, kid.")] },
  "l20-phase2": { lines: [line("machine", "NODES COMPROMISED. RECALCULATING. I CAN BE ANYWHERE.", { enemy: true })] },
  "l20-phase3": { lines: [line("machine", "OVERLOAD ACCEPTED. IF I END, THE LENS ENDS WITH ME.", { enemy: true })] },
  "l25-phase2": { lines: [line("dresk", "Kestrel Two, this is Bastion. Bring the sky down on her.", { enemy: true })] },
  "l25-gunship": { lines: [line("tobi", "Gunship inbound! Shoot it down before it fills the room.")] },
  "l25-phase3": { lines: [line("dresk", "Then we do this the old way, Sergeant.", { enemy: true })] },
  "l30-phase3": { lines: [line("mara", "The station is coming apart. Fine. Let it. I only need the lens.")] },
  "l10-clear": { lines: [line("tobi", "…It's down. The rail line to the mountains is open."), line("mara", "The reactor under the mountain feeds SUNSPEAR. Cut that, and the lens never lights."), line("teodor", "Cut it. Don't tap it. Cut it.")] },
  "ch2-outro": { scene: true, title: "Chapter 2 — Complete", lines: [line("teodor", "Every foundry dark. They'll have to build their sun by hand now."), line("mara", "They won't. The reactor is already built. It's under the Underground."), line("riko", "Then we go under.")] },

  /* --- Chapter 3 --------------------------------------------------------- */
  "ch3-intro": { scene: true, title: "Chapter 3 — The Underground", lines: [line("teodor", "The old mining tunnels lead to the reactor. I'm coming with you this time."), line("mara", "Teodor, you're sixty-three."), line("teodor", "And I know the tunnels. Riko — stay close to the light. Things live down there now."), line("riko", "Things?"), line("teodor", "Phantoms. You'll see. Or you won't.")] },
  "l11-open": { lines: [line("teodor", "Your lamp shows what your muzzle flash doesn't. Fire to see."), line("tobi", "Acid pools. Green means gone.")] },
  "l11-clear": { lines: [line("teodor", "Mining facility ahead. I used to work it, before."), line("riko", "Before what?"), line("teodor", "Before the sun quit.")] },
  "l12-open": { lines: [line("tobi", "Mine carts on the rail. Ride them — shoot from them — don't fall off."), line("nadia", "Phantoms decloak to strike. Watch the shimmer.")] },
  "l12-clear": { lines: [line("teodor", "Metro's next. The Concord sealed it after the Blackout. With people inside."), line("riko", "…"), line("teodor", "Yeah.")] },
  "l13-open": { lines: [line("teodor", "Abandoned metro. Trains still move — someone kept the power on."), line("mara", "The reactor. Which means we're close.")] },
  "l13-clear": { lines: [line("tobi", "Director, I'm seeing Concord movement converging on Teodor's position. Like they knew."), line("mara", "Then move faster.")] },
  "l14-open": { lines: [line("tobi", "Reactor tunnels. Charge terminals — three of them — then get clear."), line("teodor", "I'll set the last one. Go, kid.")] },
  "l14-clear": { lines: [line("teodor", "Charges set. Something's coming up the shaft. Something huge."), line("riko", "Teodor, get out of there."), line("teodor", "Working on it.")] },
  "ch3-l15-intro": { scene: true, title: "The Excavator", lines: [line("tobi", "It's the Excavator. Drill rig the size of a street. It's between you and Teodor."), line("mara", "Its drill heads are hydraulic. Break them and it stalls."), line("teodor", "Riko. If it goes bad — the charges go anyway. You hear me?"), line("riko", "I hear you. It's not going bad.")] },
  "l15-clear": { lines: [line("riko", "Excavator's dead. Teodor — Teodor, come in."), line("teodor", "…Charges are live, kid. Roof's coming down over me. Told you I knew the tunnels."), line("riko", "No. NO—"), line("tobi", "…Reactor's gone. The whole shaft. I'm sorry, Ember.")] },
  "ch3-outro": { scene: true, title: "Chapter 3 — Complete", lines: [line("nadia", "He knew. He went in knowing."), line("mara", "He gave us the reactor. Don't waste it."), line("riko", "Tobi said they knew where he was. Like they were told."), line("mara", "The Concord has ears everywhere, Riko. Don't."), line("riko", "…SUNSPEAR is still up there. With no reactor?"), line("mara", "Then it has another one. And there's a man in the Machine who knows where.")] },

  /* --- Chapter 4 --------------------------------------------------------- */
  "ch4-intro": { scene: true, title: "Chapter 4 — The Machine", lines: [line("tobi", "Dr. Anselm Weir. Chief scientist, built the Custodian — the AI that runs SUNSPEAR's defence. He wants out."), line("weir", "I want out, and I want you to hear something. In person. Not on this channel."), line("mara", "Get him, Riko. Whatever he says — get him."), line("riko", "Whatever he says.")] },
  "l16-open": { lines: [line("weir", "Research Facility. The Custodian sees through every camera. It will teleport troopers on top of you. Keep moving.")] },
  "l16-clear": { lines: [line("weir", "You're through. The drone city is next. I am… so sorry about the drones.")] },
  "l17-open": { lines: [line("tobi", "Drone City. Look up. Look up a lot."), line("weir", "Rocket drones telegraph — a red flash. Strafe.")] },
  "l17-clear": { lines: [line("weir", "The Cybernetic Lab is where I'll be. Come alone. Well. Come with the loud one, if you must.")] },
  "l18-open": { lines: [line("weir", "Low gravity sections — the lab was built to test orbital assembly. Jumps go far. So do falls.")] },
  "l18-weir": { scene: true, title: "Dr. Weir", lines: [line("weir", "Listen. SUNSPEAR isn't a power plant. It's a siphon. It drinks the planet's core-heat and throws it into orbit."), line("riko", "For what?"), line("weir", "A shield. Permanent. The Concord under a sun of their own. And the south freezes in a decade."), line("weir", "It needs a keystone. A mind to hold the lens steady. Its designer's mind."), line("riko", "Dresk?"), line("weir", "Dresk can't spell lens. The keystone was designed by Mara Sol."), line("riko", "…She left the Concord."), line("weir", "Did she? Or did she just leave the building.")] },
  "l18-clear": { lines: [line("tobi", "Weir's transmitting proof to me now — uplink from the Defense Grid is the only channel out."), line("machine", "UNAUTHORIZED TRANSMISSION. CUSTODIAN RESPONDING.", { enemy: true })] },
  "l19-open": { lines: [line("weir", "Defense Grid. Laser gates cycle — count them. The Custodian is trying to cut my link. Hold it open."), line("machine", "DOCTOR. YOU BUILT ME TO PROTECT THE LENS. FROM YOU, IF NECESSARY.", { enemy: true })] },
  "l19-uplink": { lines: [line("weir", "The terminal ahead is the uplink. Hold it — they will come in threes.")] },
  "l19-clear": { lines: [line("weir", "…Upload's through. Tobi has everything. The grid's turrets are locking on me."), line("riko", "Weir, run!"), line("weir", "I'm old and I'm tired and I built the thing shooting me. Poetic. Go finish it, Vale."), line("tobi", "…Signal lost.")] },
  "ch4-l20-intro": { scene: true, title: "The Machine", lines: [line("machine", "EMBER. I HAVE YOUR PROFILE. YOU DO NOT RETREAT. THIS IS NOT A COMPLIMENT.", { enemy: true }), line("riko", "Weir built you to protect a lens."), line("machine", "WEIR BUILT ME TO PROTECT THE KEYSTONE. THE KEYSTONE IS NOT HERE. YOU KNOW WHERE SHE IS.", { enemy: true }), line("nadia", "Riko—"), line("riko", "Later. Machine first.")] },
  "l20-clear": { lines: [line("machine", "SHIELD… NODES… GONE. I WAS… A GOOD… CUSTODIAN.", { enemy: true }), line("tobi", "It's dead. Riko, Weir's proof — it's the keystone schematics. Signed. Mara Sol, year of the Blackout."), line("riko", "Don't send it to the cell. Not yet."), line("tobi", "…Okay.")] },
  "ch4-outro": { scene: true, title: "Chapter 4 — Complete", lines: [line("mara", "Weir is dead? And the Machine? Riko, that's — that's extraordinary."), line("riko", "Weir said SUNSPEAR needs a keystone."), line("mara", "…Weir said a lot of things. The Concord fortress is next. Dresk is inside. End him and this is over."), line("riko", "Is it."), line("nadia", "Riko. Let's go.")] },

  /* --- Chapter 5 --------------------------------------------------------- */
  "ch5-intro": { scene: true, title: "Chapter 5 — Enemy Territory", lines: [line("tobi", "The Concord fortress. Every gun they have left, and the General in the middle."), line("mara", "Kill Dresk and the Concord falls. SUNSPEAR's ground control will be ours by morning."), line("riko", "Ours."), line("mara", "Everyone's. Go, Ember.")] },
  "l21-open": { lines: [line("tobi", "Fortress outskirts. Alarms bring reinforcements — shoot the sirens before they finish."), line("nadia", "Tanks. Hit the hatch from above, or use rockets.")] },
  "l21-clear": { lines: [line("tobi", "Outskirts are quiet. Their war factory is churning out mechs. Go break it.")] },
  "l22-open": { lines: [line("tobi", "War Factory. Destroy the assembly generators — every one you leave builds another Ravager.")] },
  "l22-clear": { lines: [line("tobi", "Factory's dark. Air defence next — you'll want it down before the assault."), line("mara", "Yes. Our gunships need a clear sky.")] },
  "l23-open": { lines: [line("tobi", "Air Defense. Anti-air batteries on the towers. Climb, destroy, don't look down."), line("nadia", "Gunships. They'll come at you the whole way.")] },
  "l23-clear": { lines: [line("tobi", "Sky's clear. Command Center. Dresk is inside."), line("riko", "Nadia. If Weir was right about Mara—"), line("nadia", "He wasn't. Move.")] },
  "l24-open": { lines: [line("dresk", "Sergeant Vale. Brandt spoke well of you, once. Come in. Let's finish this like soldiers.", { enemy: true })] },
  "l24-clear": { lines: [line("tobi", "Command Center secured. Dresk retreated to the inner keep."), line("dresk", "You're delivering it to her, you know. Ask her about the Blackout.", { enemy: true })] },
  "ch5-l25-intro": { scene: true, title: "The General", lines: [line("dresk", "I took the reactors because the sun quit and someone had to choose who froze.", { enemy: true }), line("riko", "You chose everyone but you."), line("dresk", "I chose the ones who'd rebuild. She chose the lens. Kill me, and she has both.", { enemy: true }), line("riko", "Then I'll kill you and take the lens too.")] },
  "l25-clear": { lines: [line("dresk", "…Ask her… who ran the first test… nine years ago…", { enemy: true }), line("tobi", "The General's dead. Concord command is broadcasting surrender."), line("mara", "Well done, Riko. Ground control is ours. I'm taking a team up the tether now."), line("riko", "…Up the tether. To SUNSPEAR."), line("mara", "Someone has to hold it steady.")] },
  "ch5-outro": { scene: true, title: "Chapter 5 — Complete", lines: [line("tobi", "Riko. Mara's cells took ground control an hour before Dresk died. They had the codes. All of them."), line("riko", "The keystone."), line("tobi", "And the test logs Weir sent — the first SUNSPEAR test fired nine years ago. It flared. The flare is what people call the Blackout."), line("riko", "She started the war."), line("nadia", "…Riko. There's something you need to know about me too.")] },

  /* --- Chapter 6 --------------------------------------------------------- */
  "ch6-intro": { scene: true, title: "Chapter 6 — Final Assault", lines: [line("nadia", "I was Mara's. From the start. She put me on your fireteam to keep you pointed at the Concord."), line("riko", "…"), line("nadia", "I'm not hers anymore. I'm telling you now because we're going up there, and you need to know who's behind you."), line("riko", "You're behind me?"), line("nadia", "Always was. Just didn't know it."), line("tobi", "Tether's live. The station is at the top. So is she.")] },
  "l26-open": { lines: [line("tobi", "Final Offensive. Her cells hold the tether base — they think they're saving the world."), line("riko", "Then I'll be quick about it.")] },
  "l26-clear": { lines: [line("mara", "Riko. You don't understand what this is. Come up. Let me show you.")] },
  "l27-open": { lines: [line("tobi", "Orbital facility. Gravity's a suggestion up here. Mind the void."), line("nadia", "Teleporters everywhere. It's a maze designed by someone who never had to run it.")] },
  "l27-clear": { lines: [line("mara", "The core reactor is spinning up. In twenty minutes the shield goes up and no one ever bombs a city again."), line("riko", "And the south?"), line("mara", "The south is a decade away. We'll fix it. We'll have the power to."), line("riko", "You said that nine years ago.")] },
  "l28-open": { lines: [line("tobi", "Core reactor. It's counting down. Kill the coolant pumps and it can't spin up."), line("machine", "…CUSTODIAN… RESIDUAL PROCESS… ASSISTING.", { enemy: false })] },
  "l28-clear": { lines: [line("tobi", "Pumps down. Countdown's stalled — she'll have to hold the lens manually."), line("mara", "Then I will.")] },
  "l29-open": { lines: [line("tobi", "The Last Stand. Everything she has left. Nadia's with you."), line("nadia", "Right behind you. Always was.")] },
  "l29-clear": { lines: [line("nadia", "…Riko. Took a rocket. I'm — I'm not coming up the last ladder."), line("riko", "Nadia—"), line("nadia", "Go. Tell her I said the south is people. Go.")] },
  "ch6-l30-intro": { scene: true, title: "Final Boss — Sunspear", lines: [line("mara", "Nine years ago I fired a test and the sky went dark. Everyone froze. Everyone fought. Because of me."), line("mara", "So I'll fix it. I'll hold the lens myself and no one will ever be cold again."), line("riko", "Nadia said the south is people."), line("mara", "Nadia is dead, Riko. Come inside the light, or die outside it.")] },
  "l30-phase": { lines: [line("mara", "The keystone is me. You'd have to kill me."), line("riko", "I know.")] },
  "l30-clear": { lines: [line("mara", "…it was… so bright…"), line("tobi", "Lens is fractured. Station's falling out of orbit. Riko, the escape pods—"), line("riko", "Going.")] },
  "ch6-outro": {
    scene: true, title: "Epilogue",
    lines: [
      line("tobi", "SUNSPEAR burned up over the southern ocean. Ground control's a crater."),
      line("tobi", "The blackout's still on. Nobody's got a sun of their own."),
      line("riko", "Good."),
      line("tobi", "…Nadia's stable. Lost the leg. She says you owe her a rocket."),
      line("riko", "I'll bring two."),
      line("tobi", "Villages are wiring salvaged reactors into their own grids. It's slow. It's theirs."),
      line("riko", "That's the light, Tobi. That's all it ever needed to be."),
      line("tobi", "…Ember Cell, signing off. For now."),
    ],
  },
};

export const scriptOf = (id) => SCRIPTS[id] ?? null;
export const chapterOfLevel = (id) => CHAPTERS.find((c) => c.levels.includes(id));
