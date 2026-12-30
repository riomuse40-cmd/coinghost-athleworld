# Data Plan

Game state is user input plus server actions (save slot, shadow-fox
income settlement); no external content data.

External source: Google Fonts web fonts for lettering —
M PLUS Rounded 1c (700/800/900), Shippori Mincho B1 (700/800) and Zen Old Mincho (700/900), loaded in
`client/src/theme.css` from
https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@700;800;900&family=Shippori+Mincho+B1:wght@700;800&family=Zen+Old+Mincho:wght@700;900&display=swap
with system round-gothic fallbacks, so text renders instantly and
stays readable if the font fetch fails.

Online play (added 2026-12-15): server actions hold shared
presence (position/look/stamp/progress heartbeat), per-course
best records with ghost recordings for rankings and rival-ghost
races, and a rolling chat log. Player identity is a per-device
id + display name in localStorage; no external service.

PvP arena (added 2026-12-15): server actions referee the
決闘場 — `pvp_players` (hp/kills/deaths/score/streak/respawn/
invulnerability), `pvp_shots`, `pvp_hits` (one hit per pellet
per victim), `pvp_events` (hit/KO feed). Damage and cooldown
come from the server's weapon table; clients simulate
projectile flight and the victim reports hits it saw land.
Weapons, strengthening, HP/boots/feather levels and the
kills/deaths mirror live in the player's save document.
No external service; identity stays the per-device id +
secret token in localStorage.

Redesign (2026-12-15): the tower became 星屑大聖堂 — cathedral nave
backdrop, marble terraces, glass gallery slabs, reliquary workshop,
new course layouts and a drawn cross-section map. Wind removed;
glide works by height and wings alone. Chat, CPU arena, online PvP
and saves unchanged.

Left-main-route flip (2026-12-15): the authored scene is mirrored
once in buildWorld so the workshop is on the right and the main
route runs left through the course to the 西の主回廊 and the
starlit climb at the far left; map, objective, floor chevrons
and spawn facing all point left. Save v22 mirrors old ghost
recordings into the flipped tower. Light quality pixel budget
and tile sizes reduced for the reported ~30fps lag. No external
service added.

Direction restored + efficiency focus (2026-12-15): the brief
right-to-left flip was reverted — the main route runs left to
right from the left workshop, across the course, through the
東の主回廊 and up the starlit climb at the far right end.
Star rings removed entirely (placement, bonus, HUD, help);
their payout folded into a steeper speed bonus (up to +75% of
base) and a HUD lap-efficiency estimate (coins/min + per-lap
payout). PvP demoted to a side diversion in title/top bar/map/
minimap. Afterimages now render only in きれいMAX, so 軽量
shows no ghost trail. Save v23 mirrors v22 recordings back.
Cleared stages (and the summit once crowned) are teleport
destinations from the map at any time. No external service added.

Weapon shop on map + 25 weapons + true performance mode
(2026-12-15): 17 weapons added (25 total, price-sorted; server
PVP_WEAPONS table kept in sync for damage/cooldown refereeing).
The cathedral map draws the 地下 row as 武器屋・決闘場 with a
shop stall, and the map panel has a working weapon shop
(buy/equip/upgrade for all 25). パフォーマンス now draws no
background at all: solid dark fill, bare collision shapes for
terrain, plain-shape actors, no pet/NPC/particles/decor;
gameplay text (tags, signs, popups, nameplates) stays large,
and the pixel budget rose to ~0.9MP since flat shapes are
cheap, with the governor still shedding scale if frames miss.
No external service added.

Duel gate + dev cheats (2026-12-15): arena entry (CPU and
online) unlocks once stage 3 is reached; map/arena buttons
show the lock until then. Settings has a code-gated
developer panel (device-local unlock) with coin/weapon/HP/
ability/stage/shard cheats writing into the save.

Arena v2 + spectating (2026-12-15): cover pillars, window
towers, crown platform, centre springs, spike beds, end
lifts, tier boost lanes and roof warp pads. Spectate mode
seats the fox in the stands, never registers as a fighter,
cannot fire or be hit, and the camera follows the online
fighters' midpoint.

Bright athletic enclosure + upper route + melee weapons
(2026-12-15): every course is wrapped in a bright red frame
with an アスレチック label (kept in パフォーマンス), on the
map too. Above the frame each stage 1-6 has a climb athletic
gated by that floor's technique, emerging through a one-way
entry cloud in the floor above (x620-900); the east starlit
climb remains. Nine melee weapons (34 total) swing an arc
with a lunge; CPU bots close in and swing, online swings ride
the shot stream and the victim reports the hit. Server
PVP_WEAPONS table synced. No external service added.

Sealed trial halls + stair route + gathering hall + exchange
(2026-12-15): the painted course frame became 試練の結界 —
physical west/east walls and a ceiling whose only opening is
above the goal bridge, so each stage is entered at ground
level, lapped inside, and left upward; from the roof ledge a
登り階段 climbs diagonally up-right to a door landing gated
by that floor's technique (double/triple/dash/glide/wallkick,
then dash+triple to the summit). Floors grew to 1500px; save
v24 shifts old ghost recordings. East of stage 1 is 集いの広間
with physical doors to the weapon shop, 取引所, wardrobe
mirror and duel gate; workshop west doors connect floors.
Manual aim only (mouse/drag/, . Q), reticle always shown.
G key / ♥ button plays a 仲良しポーズ unique to each of the
14 skins × 10 pets (140), broadcast via presence stamps.
Hats (11) and outfits (9) are buyable, drawn on the fox and
other players, and carry movement/jump/coin skills (jump
total still capped +8%). 取引所: server wallets separate
from the purse — deposit/withdraw/send coins, and a trade
board for hats/outfits/weapons (seller hands the item over
via a trade event on next sync; buyer is granted on accept);
star shards exchange at fixed rates. Weapon specs rewritten
as per-hit/total damage, hits per second and range in metres.
Auto quality backdrop tile source-rect fixed (640×320 canvas
was sampled as 1024×512). Spring launches clear coyote time
and air jumps never slow a faster rise. No external service
added; migration 0007 adds hat/outfit columns and the
wallets/trade_offers/trade_events tables.

Technique gates rebuilt + shop/duel/practice overhaul
(2026-12-15/16): the seal ceiling is solid — the way up
is workshop shelves to the roof terrace, then a rooftop
trial per floor (double/triple/dash/glide/wallkick,
graduation dash+triple) to the next floor's door. Height
alone no longer discovers a floor, doors need grounded
contact, pause-return uses the sticky district, catch
clouds removed, gear speed capped +20%, jump correction
made frame-rate independent, floors raised to 1950px so
rooftop trials clear the slab above, old ghost recordings
shifted in save v25. Arrows removed everywhere; a dotted
gold route thread shows the athletic route instead.
Duel gate moved to the stage-3 roof terrace; gathering
hall doors spaced out. Shop統合: weapons/skins/pets/
effects/hats/outfits in one shop with tabs, settings
keeps name/quality/sound/save/altar/dev. Two weapons
(hand + back, R/Tab switch, per-shot weapon refereed
server-side). Duel: 3-2-1 countdown freeze, arena
minimap, match end returns to lobby (1v1 first to 3 KO,
FFA/team first to 5), FFA online 8 / FFA CPU 7 bots,
team 1v1-4v4 online (server team assignment, friendly
fire off) and CPU. Skin duel stats (HP/attack/defence)
applied client CPU-side and server online-side
(migrations 0008 mode/team, 0009 atk/def). Per-skin
motion profiles and per-skin emote actions (G key,
140 skin x pet combos). Practice yard 試し跳びの庭
below the arena lends all techniques inside only.
Arena boost pads moved to spawn corners / tier ends.
Outfits layered (back cape/skirt, clipped gradient,
folds, collar, belt, shoulder pads), hats get contact
shadow and sway. Quality: 軽量 maximally light (flat
background, shape terrain, no decor/NPC, tiny particle
budget), 普通 added above performance/light with
backdrop and decor. Account name saved in the save
document; chat expires after 15 minutes and resets
when the tower empties (server-enforced in onlineSync
and getChatHistory). Workshop blocks lowered.
Wallkick and stage-6 trials eased after play feedback;
stage 6 east hall gained shop/exchange/practice doors.
No external service added.

Shop anywhere + 140 emotes + crouch bonding + duel rules
(2026-12-16): the shop opens from HUD (B key), title,
pause, settings, map, online, help and the exchange, and
is refused during a duel match (countdown included).
Emotes rebuilt as a pure choreography function of
(skin, pet, progress): 14 skins x 10 pets = 140 routines,
each a 4-figure sequence (signature figure + 3 from a
20-figure library) with a pet-specific formation; sampled
verification found 140 distinct figure sequences and no
near-duplicates. Crouch (down key) has per-skin poses and
a 5-stage bonding routine per skin x pet (140 sampled,
distinct), synced online via the presence pose string.
Backgrounds: early floors unchanged; floors 4-6, the
hidden corridor and the summit get a blue wash whose
strength follows the real clock (pale at noon, deep at
night), folded into the flat colour in light/performance
modes. Workshop doors removed and blocks spread out;
descent doors moved to the east hall (overlap audit: 0).
Dash athletics eased (wider beds, lower ceilings) while
other rooftop trials were made harder; stage 6 goal
restored with its own platform and wall-kick approach.
Duel: gun-only / sword-only rules (sword-only disables
body-boost skills; techniques and skin duel stats stay),
mid-match weapon switching kept inside the rule, melee
needs no aim (nearest foe or facing), weapon range/reach
display equals hit geometry, spawns random away from
enemies, match end always returns to the lobby, online
matches lock leaving until finish or disconnect, and
rated matches (Elo, K=32, near-rating pairing with a
widening window, disconnect win/loss) are refereed
server-side (migration 0010 adds rating/match columns).
CPU duel AI: perception with LOS-only attacks, memory,
plan selection (search/close/press/kite/strafe/retreat/
spring), weapon utility switching, projectile dodging,
difficulty-scaled reaction/aim/mistakes. きれいMAX pets
and characters get extra detail and motions without
changing their silhouettes or colours. No external
service added.

Simulation pass + door/staircase/glide rework (2026-12-16):
headless simulations of the real Game.update (idle CPU
duels 144, FFA/team idle 32, random-action fuzz, shop
lock, weapon rules, crouch/emote, glide, doors, summit)
found and fixed: CPU bots pinned by side-tower walls and
tier slabs (route nodes moved out of walls, ground
waypoints added, edge-drop walks around walls, anti-stall
re-entry at fighting distance with line of sight, aim
focus over time, and a 150s CPU decision clock so a duel
always settles); scene width clamped players to one floor
after the staircase offset. Floors now step east as they
rise (FLOOR_OFF, save v26 shifts ghost recordings); each
floor reads left to right as return door, forward door
(appears once the next floor is discovered), duel door on
floor 3 only, workshop, course, rooftop trial. Summit
gained a repeatable star-crown goal with record. Emotes
rebuilt from per-character dance grammars (140 pairings,
no words shown while emoting or crouch-bonding). Glide:
hold-up keeps jumping and never opens wings; a fresh
airborne press opens them, down dives for speed, up
flares speed into climb. パフォーマンス is now the
lightest mode (black, shapes, almost no particles);
軽量 keeps backdrop and sprites at a small budget.
きれいMAX gained action-shaped motion trails. Cheat code
changed to 1021 (server hash). Online: presence x range
widened for the staircase, per-shot weapon level, outbox
caps, arenaSession re-entry detection, ageMs on PvP
players, rated disconnect on format change, first-ever
rated entry queues (migration 0011 arena_session). No
external service added.

Glide climb + glide switch + glide-dash + account save +
workshop spacing + summit camera + practice yard
(2026-12-16): glide dive/flare strengthened (dive cap
1080, flare converts stored speed to climb up to
560px/s; cruise flare only holds height so glide-dash
cycles cannot climb forever). V key / top-bar pill /
settings toggle glide auto-open ON/OFF (saved in the
save document and the account settings; OFF folds the
wings and airborne up never opens them; held-up repeat
jumping unchanged). While gliding, dash is unlimited
with a 0.9s cooldown and wings stay open; grounded and
non-gliding air dash limits unchanged, and the burst
stores no glide speed. Account persistence: new
accountSync action (migration 0012 name_at + settings
JSON) registers/restores public id + secret, display
name, online/glide settings, rating record and wallet;
stale name/settings writes are refused and the newer
stored values returned, renames propagate to records
and trade offers, and heartbeats can no longer roll a
name back. The client keeps the account in a local blob
plus legacy keys, writes locally at once on every rename
keystroke/setting change, pushes to the server
immediately (coalesced), serializes save writes, and
restores the same account on reload/re-entry. Workshop
blocks respaced on every floor (lower row clearance
98px, upper row 93px over one gallery slab, wider gaps;
all 47 blocks stand-under/bonk simulated). Summit
stairs lowered (+130/+260/+390) and the camera now
shows at least ~640 world px vertically with the fox
lower in frame, so the crown goal, stairs and 星屑の扉
stay visible at desktop, zoomed, phone and low windows
(checked by calculation at six viewports). Course 5's
return leg gained an S-curve glide gate (dive slit +
hanging wall, goal bridge moved east) after simulation
found dash+triple could cross without glide. Practice
garden 試し跳びの庭 is reachable from title, pause, map
and help buttons as well as the hall door, has west and
east return doors, a pause reset to its gate, zone hints
for dash/glide/crouch/weapon-switch, and R/Tab plus the
mobile button switch weapons inside. Simulation: real
Game.update segment checks (99) + extra checks (91:
blocks, workshop climb, summit, practice, camera) +
five condition rounds (85: fps 30/45/60/90/120, max/no
gear, input jitter) covering every course gate, rooftop
trial, glide ON/OFF, glide-dash repeat/no-climb, and
technique-less max-gear gate attempts. No external
service added.

Overlap / hearts / rated-wait / spectate / pretty gear /
practice expansion (2026-12-16): floor layout re-audited
with a static overlap script over doors (with plates),
blocks (with name/price cards), hints, signs and course
gates — 0 overlaps. The floor-3 duel gate narrowed and
separated from the dash block; workshop shelves respaced
(lower 3, upper spread), door labels shortened, spawn and
arrivals moved out of the gate, riddle sign moved on
floor 3, canvas door prompt chip replaced by a frame plus
the DOM button (moved clear of emote/chat/rival pills).
Heart symbols and romantic staging removed everywhere
(emote button is a star, bonding/emote FX are gold
sparkles, HP upgrade icon is a shield); emotes and
bonding stay wordless actions. Rated waiting is no longer
a 99999s countdown: the fox moves/jumps/dashes/crouches
freely while searching, attacks are held, and after 20s
the client asks the server to cancel the queue
(ratedCancel, honoured only while waiting; a pairing that
lands first starts the match) and switches to a CPU fight
tuned continuously to the player's rating (reaction, aim,
judgement, dodge, HP, weapon level; reaction floor
0.18s), with rating/record unchanged. Casual online
keeps its previous search/exit rules with no CPU fallback.
Countdown display clamped to 3-2-1. Spectating gained a
camera: all/follow/free modes, fighter cycling (Tab/Q/R
and buttons), drag/arrow pan, wheel/button zoom, reset,
and a clear lobby-exit bar; fighter touch pads hide while
spectating. きれいMAX draws all 34 weapons individually
(material gradients, gems, runes, auras, animated
sparkles) plus layered projectile/swing effects, inside
the same geometry envelope so range/hit reading is
unchanged; light/performance paths untouched. Wardrobe
now deforms with pose: sleeves/cuffs ride the arms, leg
coverings ride the legs, torso hem waves and squashes,
cape/robe/dress backs stream, billow and split around
the tail, hats tilt/lift/stream per motion, with cloth
folds, sheen and stitching in きれいMAX. Practice garden
expanded to full world width (5820) by 4550 tall: jump
staircase to a sky shelf, dash beds, two wall-kick
towers, glide sea with safe islands, huge springs for
dive->flare and glide-dash, sky shelves, patrol ferries,
return doors west/centre/east; presence y-range widened
server-side. No new external source added.

Glide athletics eased (2026-12-16): floor-4 rooftop glide
corridor band widened (~185px), launch cloud added, entry/exit
shelf ends de-spiked. Course 5's S-curve gate — too hard with
wings and bypassable without them (triple arc / spike bounce
reached the old goal box) — was rebuilt as a descending glide
corridor like the rooftop trial: ceiling steps down, spike
shelves step up with safe east landings, goal bridge at the
band's end. Simulation: cruise/flare/late-flare glide clears
at 30/60/120fps with no gear; no-glide max gear and glide-OFF
cannot reach the goal; full rounds 85/85, verify 73/73,
overlap audit 0. No new external source added.

Rooftop trials removed + progression doors + practice weapons +
hall door + density + shop unlock + glide flare + technique
switches + wardrobe rebuild + secret item (2026-12-16):
the rooftop trial athletics on every floor are deleted.
The forward door on each floor is visible from the start but
locked until that floor's clear definition is met (buy the
technique sold there; floor 6 and the hidden corridor clear
by lapping the course), then it opens to the next floor /
summit. Return doors always work. Floor 6's wall-kick
chimney gained a ground-level entrance (west wall shortened)
so it can actually be entered, and the summit stairs to the
star door were lowered 30px so the top step stays on screen.
The practice garden lends every weapon (owned or not) as a
trial pair that never touches coins, ownership or the real
loadout, with five target dummies, aim, melee arcs and
weapon cycling ([] keys / touch button); the shop weapon
shelf becomes a trial shelf inside the garden. The gathering
hall door sits at the left end of floor 1's door row (not a
button on every floor); door pitch widened to 128px, workshop
blocks respaced/raised with >=90px clearance under them, the
riddle sign moved east, and a static overlap audit over
doors/blocks/signs reads 0. The shop (and wardrobe mirror /
weapon shelves) unlocks when floor 2 is cleared, with the
reason shown while locked; duels still lock it, practice
trial weapons still work before unlock, and existing saves
with floor 2 cleared keep it open. Glide dive/flare was
strengthened again (dive cap 1240, flare climb ~459px at up
to ~735px/s, simulated 30/60/120fps; repeated dive-flare
cycles still end below where they started, and the chimney
rest shelf stays unreachable without wall-kick). Every
technique (double/triple/dash/glide/wall-kick) has an
individual ON/OFF switch in settings, on the HUD chips,
pause chips and keys 1-5 (glide also V); switches persist
in the save (techOff; glide keeps glideAuto + account sync)
and OFF techniques never fire. Wardrobe drawing was rebuilt:
the torso garment renders before the arms so sleeved arms
stay visible, the silhouette is slimmer with a higher hem so
legs show, the back edge flows with dash/fall/run, collar
and belt curve and sway with the pose, shoulder pads rotate
with the arms, the muffler band redraws over the collar,
ears poke through hat ear-holes, caps/straw/captain/helmet
gained chin straps, and the small crown is a curved band
with uneven points and gems. Floor 4's lift now rises flush
with the goal bridge (its old top was 160px below it and
jumping west only bonked the ice shelf). A secret shop item
（星冠の残光 effect, 777,777,777 coins) stays hidden until
all stages + crown, every purchasable item, 6 emblems, 18
seals, all star shards and one rebirth are done; the shop
shows the six conditions with progress, and existing saves
count as they stand. No new external source added.

Fresh-state clear fix + hall left + course rebuild + notation
(2026-12-16): play verdict was that floor 1 could not be
cleared. Reproduced headlessly with the real Game.update:
the old course's boost strip fed into spikes, a full jump
overshot the spring, and the solid patrol ferry bonked
climbers from below into a soft-lock at the east wall.
All seven courses were rebuilt as one readable route each
(flat runway where boost pays distance, wide one-way step
shelves, ~130px rises, one physically mandatory technique
gate per floor, no pits/spikes after boost, missed jumps
land and retry). Floor 5's lift moved under the cloud
(shelves hung over its old spot and bonked jumps off it)
and its glide shelves are spiked end to end (safe east
ends made them walkable steps, no wings needed). Par times
recalibrated to measured 3.4-5.2s laps (8/8.5/9/8.5/8.5/8/6);
floor 1 lap base 12 -> 18. Verified: all floors clear at
30/60/120fps with human-like input, deaths 0; each gate
refuses the missing technique; a fresh save laps, buys
upgrades by head-butt (upper perks via a new cloud step at
the workshop's west end; the lower upper-block row rose to
F-500 so it no longer walls off the second gallery), buys
二段ジャンプ in ~21 laps, and the forward door reaches
floor 2. The gathering hall moved to floor 1's LEFT side:
the authored floor shifts east by HALL_W=960 and
衣装の鏡・ショップ・取引所・試し跳びの庭 stand left to right
in the west wing; descent/practice/east-room returns land
in the hall, and the cathedral map and help show the same.
Glide flare rebuilt as banked height: diving banks 92% of
the height spent (cruise 45%), flaring spends it 1:1 as
climb at up to ~1060px/s — a 0.5s dive (~390px) now climbs
back ~390px (was ~44px), a 1.5s dive (~1200px) climbs
~1200px, repeated cycles net zero, cruise flare climbs
nothing, held-up still only jumps, glide OFF never opens.
Wings also open on a fresh press while falling fast
(vy > 220) even with air jumps left, matching the help
text; a press near the apex is still 二段・三段. Number
notation: every amount the player reads (bubble, toasts,
popups, HUD, shop, prices, rewards, percentages,
multipliers) abbreviates to 万・億・兆・京… from a 万 up —
the Lv170 stamp bubble no longer walls the screen with
raw digits — and the bubble placement reserves the top
HUD band and bottom button band and avoids the fox.
Decorative stage text removed: no 試練の結界 plaque over
courses, no course-name/subtitle plaque on the gate arch,
no 立て札/バネ/的 labels; technique signs, 入口, ゴール and
door plates stay. Static overlap audit over doors, plates,
block cards, hints, signs and gates on every floor: 0
(duel plate lock glyph dropped, lower/upper block rows
respaced clear of the gate arch, dash sign moved over its
bed). Save v27: best times carry over, ghost recordings
clear because the courses moved. No new external source
added.

Progression climbs restored + east alcove + camera area
clamp + extended number units (2026-12-16): each floor
1-6 regained a next-stage athletic — wide one-way shelves
over the workshop shaped around the technique just taught
(double rise, triple rise, dash gap, glide gap under a low
ceiling, wall-kick chimney, graduation dash+triple), with
the forward door on the top landing, still locked until
the floor is cleared; a miss lands on the gallery. Five
condition rounds (30/45/60/90/120fps, short/long jump
holds, with and without gear) lapped every course and
climbed every progression route through its door; fresh
save still laps floor 1, buys double jump in ~21 laps,
climbs and reaches floor 2. Floor 1's old east hall space
is compacted to a small alcove (east end 1960 local, no
duplicate facilities, no return door). Camera scroll is
clamped inside the current area (floor/hall width, seal
roof height, arena, practice garden) and centers when the
view is larger than the area, so neighbouring floors never
scroll into view. Number units extended through 無量大数
with a recursively abbreviated coefficient. No new
external source added.

Overlap / box distance / entrance text / bubble / technique
gates / boost removal / rebirth gear / glide speed
(2026-12-16): workshop blocks lowered so every block bottom
is 82px over its standing surface (38px over the fox's
head; floor 1's six upper blocks share one row over the
gallery). Price pills hang on the block's lower edge.
Camera seat and area clamp (F+330, viewScale cssH/540)
keep the upper row either out of frame or below the HUD;
the HUD panel was compacted (lifetime stats moved off the
always-on panel). Title backdrop draws block faces without
name/price tags so nothing sits under the HUD buttons.
Entrance plaque and door/facility plates set textAlign and
textBaseline explicitly (canvas state leaked between draws
and shifted the lettering out of its frame). The upgrade
explanation bubble was restored on floor 1 (nearestBlock
forgot the gathering-hall offset) and its placement now
grid-searches a spot clear of fox, HUD, buttons, block
cards and door plates; text stays abbreviated （万・億…).
Progression climbs rebuilt so each floor's technique is
physically mandatory: double-jump shelf 226px over the
block tops, triple shelf 406px over them, dash gaps under
spiked ceilings with a wall over the ceiling's west edge
and solid landings, a glide fin (dive under, flare up)
over a spike shelf, a wall-kick chimney past triple-jump
height, and a graduation dash gap plus 460px triple rise
with spiked wall lips so glide/wall-kick cannot substitute.
Seal west wall rises to the area top so the seal roof is
not a bypass. Boost pads/strips removed everywhere
(courses, arena, practice garden, physics, drawing, bot
AI, help text); courses run on technique and terrain
alone. Rebirth now keeps hats and outfits (ownership and
effects) like skins/pets/effects/weapons. Glide cruise
slowed 460 -> 415px/s; dive banking and flare climb kept.
Verified headlessly with the real Game.update: every
climb clears with its technique at 30/60/120fps and fails
without it at maximum gear with earlier techniques; all
47 blocks bonk, bubble for every block, rebirth gear
unchanged. No new external source added.

Boundary lines erased + roof climb + wardrobe faces +
rebirth/shop separation + hidden unowned + perks + slots
(2026-12-16): seal/barrier boundary linework (crimson
glass, gold leading, outlines, corner pillars, ceiling
trim, world-edge string courses, map red frame) removed;
the enclosure renders as plain stone terrain with a
marble roof slab, physical solids unchanged. Every floor
1-6 climb now ends on top of the enclosure: technique
gate shelves, a stone pillar on the roof, a gold roof
shelf, and the forward door standing on the roof; floor
4's glide ceiling shortened so its landing can jump to
the roof. Verified headlessly with the real Game.update:
all floors climb at 30/60/120fps with their technique
and cannot reach the door without it at max gear.
Wardrobe: scarf band moved from across the face to the
neck, torso/collar lowered below the muzzle, hood is a
cloth ring framing the face, helmet/ribbon/wizard/straw/
flower/cap raised clear of the eyes; all 11 hats x 9
outfits contact-sheeted across poses and skins, faces
visible. Rebirth no longer waits on the shop unlock
(perk buying was gated by it); the shop unlock itself is
now permanent (shopUnlockedEver, inferred for old saves
that had cleared floor 2 or owned shop goods) and
survives rebirth with all shop purchases. Unowned
techniques show no ON/OFF field anywhere (HUD, pause,
settings, glide pill, dash touch button, title controls)
and their keys do nothing. Unowned shop items and locked
facilities show ？？？ with only price/stats/unlock
condition until bought/opened. New shard perks:
持ち越しの袋 (keep 5%/lv of coins through rebirth),
刻印の記憶 (start with stamp levels), one-time
はじまりの財布 (start with 30,000 coins) and technique
memories 二段/三段/ダッシュ/滑空/壁キック (start knowing
them; remembered floors count cleared). Three save
slots: saves/ghost_accrual rows keyed by slot (old save
is slot 1), listSaves summaries, per-slot local mirror,
title/pause picker with continue/new/delete (confirmed);
account name/rating/wallet stay shared across slots.
No new external source added.

Spawn escape (2026-12-16): pause and map gained a
「直近のスポーンに戻る（詰み・バグ対策）」 button.
returnToSpawn sends the fox to the course start/checkpoint
mid-lap, the practice gate in the garden, or the current
area's workshop spawn; coins, progress and ownership are
untouched. Online-locked matches still refuse leaving.
No new external source added.

Verification rounds (2026-12-16): 10 fuzz rounds at
24-144fps across floors 1-6 (45s random input each) plus
climb/gate, rebirth/perk, overlap, spawn-escape, save
normalize and weapon-table sync checks all passed.
Found and fixed duplicated top-unit notation
（無量大数無量大数 -> 無量大数² style) in fmtShort.
No new external source added.

Best time / boxes / bulk buy / carry-over / floors / melee /
wall-kick / rated fix / CPU AI / glide dash / weapon emotes
(2026-12-16): the 3s floor under recorded lap times is gone —
display, shadow-fox pace, earnings and online records all use
the real best (0.8s stays 0.80s); workshop boxes respaced with
capped name/price cards and a camera seat that keeps the upper
row out of the HUD. Repeatable blocks gained a bulk-buy panel
(x10 / x100 / as-many-as-affordable, exact sequential totals,
next price, confirm step). 持ち越しの袋 keeps selling past
100% (the excess is an explicit bonus, e.g. Lv37 = 185%),
shard prices abbreviate （欠片55.7億個）, and boots/feather caps
are removed. Drop-through floors are one visual language on
every floor and quality mode: thin sky-blue glass with downward
chevrons (lifts and climb shelves included); solid floors are
thick opaque stone with corbels. Melee hit sectors are measured
from the body centre at exactly the printed reach and hit when
the sector touches the target body; swings go the facing way
with front-only assist, and the blade rides the sector sweep
(including mid-glide, with a body tilt). Wall-kick senses a
carved wall within paw's reach plus a coyote grace, slides by
clinging, and kicks by hand direction (lean in = stay close,
press away = leap out); carved walls wear upward chevrons.
Rated matches: heartbeat writes no longer overwrite the rating
resolution (the lost-update race that ate wins), the response
re-reads the settled row, and the account line shows the live
rating; CPU fallback still never moves it. CPU duel AI verified
(perception/memory, utility target and weapon choice, plans,
dodging, routing); anti-respawn-kill: spawns at least 640px
from enemies, longer spawn protection that attacking ends, no
respawning in a foe's sights. Glide dash climbs steeply paid
from banked dive height (no infinite climb). Emotes change by
held weapon class (blade/heavy/spear/gun/blast/magic), action
only. The return button is named in world words （目覚めの場所へ
戻る）. No new external source added.

Duel result + ranking record + camera guarantee
(2026-12-16): a finished duel (CPU, online, rated,
spectated) holds the winner banner/toast for ~3s in the
arena, then flies the fox to 集いの広間 (the lobby) instead
of opening the arena panel. Migration 0013 adds
pvp_players.match_wins/match_losses (1v1 duel + rated,
recorded server-side at 3 KO / rated resolution) and
online_players.eco_log/eco_label (log10 of purse +
lifetime earnings, abbreviated label, via heartbeat).
getRankings overall and PvP rows now carry PVP wins,
losses, win rate, rating and economic power; the ranking
UI shows them. Course times set before the 2026-12-16
stage rebuild (updatedAt before 2026-12-16 00:00 JST)
are excluded from course rankings and rival ghosts.
Camera: after the area clamp and smoothing, the frame
shifts just enough to keep the fox inside a screen
margin, so glides/falls/dashes past an area edge never
leave the fox off-screen. No new external source added.

Workshop tiers + always-out blade + attack motions
(2026-12-16): every floor's workshop is two rows — the
lower row holds the four most-used boxes (the floor's
main earner, shadow-fox pace, shadow fox, reward seal)
at head-butt height; the upper gold shelf holds the
rest, with the technique (double jump etc.) at the east
end and rebirth at 1F's west end. Duel door on 3F moved
west so rows, door plates and price tags never overlap;
explanation bubbles re-check overlap every frame (with
padding) instead of trusting a cached spot. Melee
weapons emanate from the body centre at all times
(tower, arena, practice, glide), tip exactly def.range
from the centre in plain and pretty drawing alike; the
hit sector follows the owner's body and cuts each body
it touches once while the sector lives, then the blade
eases back to rest (recovery is harmless and sectorless).
Swing and shot motions: body rolls through the cut /
leans from the kick, an arm connects shoulder to grip
(elbow + paw, shoulder riding glide pitch), guns kick
with muzzle rise and a muzzle flash, projectiles leave
from the drawn muzzle and die on the reticle ring.
Bots and remote fighters use the same motion language.
No new external source added.

Share version (2026-12-16): the same client doubles as
the shareable build. When the first save load cannot
reach the server (a single file opened from LINE etc.),
share mode engages: saves live only in that browser's
localStorage mirrors (all 3 slots, slot list read from
the mirrors), shadow-fox income settles locally at the
written rate, and every online feature (online/rated
duels, spectating, chat, rankings, trade, account sync,
presence) stands down instead of erroring. Tower,
workshops, rebirth, shop, practice garden and CPU duels
play in full. Title, online sheet, slot picker, save
status and the guide all state what the share version
can and cannot do and where its save lives; the guide
also explains both versions on the server build. The
server version's save/online behaviour is unchanged.
Also fixed: entering the practice garden from the map
left the game paused behind a frozen workshop frame
(React pause cleared, game pause not), and the melee
blade / gun now sit at chest height so the grip and paw
never cross the face (hit sector centre moved with the
blade origin). No new external source added.

Public server build (2026-12-16): LINE sharing with every online
feature (duels, chat, rankings, trade, rating) needs a server
outside Muse, free. deploy/ holds a standalone Bun server that
runs the identical server/src/actions.ts (SDK imports aliased to
deploy/sdk-shim.ts; client SDK imports to deploy/sdk-client-shim.tsx
and the fields macro to deploy/sdk-fields-shim.ts), serves the
built client, applies drizzle/*.sql itself, and stores data in
Turso/libSQL (TURSO_DATABASE_URL/TURSO_AUTH_TOKEN) or a local
SQLite file (DATABASE_PATH). Dockerfile + render.yaml target
Render Free + Turso Free (no card; service sleeps after 15 idle
minutes, ~1 minute wake — the client now retries 502/503/504 on
first save load with a waking notice instead of dropping into
share mode); docker-compose.yml + Caddyfile target an Oracle
Cloud Always Free VM. Save slots became per-owner (migration
0014: saves/ghost_accrual gain owner, composite PK): inside Muse
the owner is the signed-in viewer (same tower across devices,
legacy unowned rows claimed by the first owner), on the public
build a hash of the device account secret the client now sends
with save actions, so visitors never overwrite each other. The
developer cheat is refused on the public server unless
CG_ALLOW_DEV_CHEAT=1. Verified locally: deploy/build.ts bundles
client+server, the server applied all 14 migrations to a fresh
SQLite file, deploy/smoke-test.ts passed (per-player saves,
account, presence, chat, rankings, trade post/buy, cheat
refused), legacy-save claim and gzip/cache headers checked.
Free-tier terms checked 2026-12-16, sources recorded verbatim in
deploy/README.md:
https://socketjournal.com/render-free-tier-deploy/
https://stacksfree.com/blog/railway-vs-render-vs-flyio-free-tier-2026/
https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026
https://whichdevtool.com/tools/turso/
https://startupcredits.fyi/blog/oracle-cloud-free-tier/
https://fastero.com/blog/oracle-cloud-free-tier
https://freetier.wiki/services/koyeb/
No account was registered and no external service was contacted
with user data; deployment itself is the user's step
(deploy/README.md separates it). Muse save/online behaviour is
otherwise unchanged; theme.css gained explicit @source lines so
the public build's Tailwind scan keeps every utility.
Correction (same day, security review): legacy unowned saves are
adopted only by the verified space owner inside Muse (viewer
isOwner, slots keyed by the viewer themselves so a guest never
lands in the owner's slots), or on the public build only when
the operator sets CG_CLAIM_LEGACY_SAVES=1 for one open
(deploy/server.ts marks its ctx publicServer so the shared actions
module can tell the two apart). First-arriver claiming removed.

GitHub push (2026-12-16): the user created the private repository
riomuse40-cmd/coinghost-athleworld and saved Muse GitHub App
access; the public-server snapshot (45 text files: client/,
server/, drizzle/, deploy/, root render.yaml/README/.gitignore/
.dockerignore/tsconfig.base.json; never app.db or deploy/.env)
was pushed to main as commit
12413faf339599ffd783b6d5fa46c97b9145d967 (after the provider's
initial commit) and read back directory by directory. The binary
icon.webp cannot ride a text snapshot, so deploy/icon.webp.b64
carries it and deploy/build.ts restores the identical favicon
(sha256 verified); the Dockerfile no longer copies icon.webp.
render.yaml moved to the repository root so Render's Blueprint
flow reads it directly. Verified from a staging copy of exactly
the pushed files: bun install from deploy/package.json,
deploy/build.ts, server boot on a fresh SQLite file (all 14
migrations), /healthz, and deploy/smoke-test.ts all passed.
Remaining user steps: Turso database URL + token, then Render
New > Blueprint on the repository and paste the two values
(deploy/README.md). No Turso/Render account was touched.

Save-transfer codes (2026-12-16): client/src/savecode.ts exports
the current slot as CGSAVE1Z.<base64url(gzip(json))>.<FNV-1a
checksum> (plain CGSAVE1. when the exporting browser has no
CompressionStream) and imports a pasted code into any of the
three slots after an overwrite confirm, from the panel under
the slot picker on the title screen and in settings — so the
Muse版, 共有版 and 公開サーバー版 all share it through the
same client source. The payload is the normalized save
document only: playerName is stripped and savedAt zeroed, and
no public id, rating, wallet or secret token ever enters the
code; import stamps the importing account's name/glide switch
and writes through the normal server save (local mirror in
share mode), so the imported slot survives reload. Broken,
truncated or foreign codes are refused at decode, before any
save is touched. No external service added. The same source
is pushed to the GitHub repository for the public server.
Pushed to riomuse40-cmd/coinghost-athleworld main as commit
5d079ca70f44dd06550e34d0a3a10a9645d7acc3 (client/src/App.tsx,
client/src/savecode.ts, deploy/sdk-client-shim.tsx only; never
app.db or deploy/.env), after a staging copy of the pushed
file set passed bun install, deploy/build.ts, server boot,
/healthz and deploy/smoke-test.ts. Render auto-deploys from
main.

## 2026-12-16 balance, dash/glide gates, glide priority

Economy rebalance (user: too easy overall; reward-multiplier
upgrades must not trivialise; steeper inflation from the 2nd
purchase; techniques hesitation-priced; ~5h to clear the last
stage). Greedy-payback simulation of the game's own price
formulas showed the old economy reached wall-kick in ~1.1 min
of optimal laps. New numbers: techniques base 900k/1.1M/1.3M/
1.5M/1.7M with PRICE_LEVELS 1/20/80/240/650/1500/2600/1500
(tags 90万/2,200万/1億400万/3億6,000万/11億500万); course bases
18/270/1200/4000/11000/27000, hidden 42000; perk growth
2.35–3.20 by effect size (まるもうけ袋 240 base, growth 2.95
vs x1.35 effect, kept global; 報酬の刻印 stays per-stage);
unit stamp 120*2.2^(stage-1) growth 3.05+; ghost base
1500*2.2^(stage-1) growth 2.45+; ghost speed 1000*2.2^ growth
2.7+; altar base 30M x7; weapon/HP/boots/feather and rebirth
shard growth steepened; KO reward coefficient 120->40. No
purchase caps, no income-linked prices, existing levels and
techniques untouched (no save migration). Simulation of the
new economy: optimal laps reach wall-kick in ~209 min
(stage techniques ~30/29/44/49/58 min), skilled laps ~144 min,
very casual laps ~483 min; with exploration and non-optimal
choices this is the ~5h total pace. The model is greedy-optimal,
not human play, so real clear time varies.

Dash gate: the climb wall over the dash ceiling was 480px over
the west shelf, inside a triple jump's ~539px at full jump gear
— physics simulation (replica of game.ts movement) confirmed
triple+glide crossed the old wall and reached the door shelf.
Wall raised to 1400 (780px over the shelf) on floors 3 and 6;
simulation: max gear without dash 0 wins from shelf/gallery/
block, grounded dash crosses comfortably at every trigger
point. Glide gate (floor 4 climb): triple jump from the 960
launch shelf (apex ~1499) glided over the ceiling to the roof,
and after the glide-priority fix the intended dive under the
fin at x400 was unmakeable (wings open near x330, fin face met,
slide onto spikes). Fixed: wall from the ceiling's west edge
to 1600, fin moved 400->480, spike shelf lowered (top 686->586).
Simulation: glide dive-and-flare reaches the 860 landing;
dash+triple and triple+dash without glide fail. Stage 5 glide
corridor: band route reaches the goal bridge, dash-low and
triple-over cheese fail; camera area clamp plus the
never-off-screen guard keep the fox in frame.

Glide priority: airborne up is 二段 -> 三段 -> 滑空. The
fast-fall clause opened the wings with air jumps still in
hand; extracted shouldOpenGlide() requiring air jumps spent
in every clause (hold-up from ground still never glides,
glideAuto OFF and unowned glide still block, airJumpMax 0
still glides). 12 unit cases pass.

Pushed to riomuse40-cmd/coinghost-athleworld main as commit
433ae7915d0cfd9bb6b0c104d8d8ae764510bb76 (client/src/game.ts,
client/src/App.tsx only; never app.db or deploy/.env), after
remote head was confirmed still 5d079ca and a staging copy of
the full pushed file set passed bun install, deploy/build.ts,
server boot, /healthz and deploy/smoke-test.ts (14 checks).
Render auto-deploys from main.

Motion tiers + visible save slots (2026-12-16): weapons and
skins carry a price-based motion tier （入門/上質/豪華/絢爛/
伝説/神話級, weaponTier/skinTier in game.ts). Melee: deeper
step-in, backhand second cut from 豪華， blade afterimages and
trailing arc bands, held finishing pose from 絢爛， spinning
combo finisher (body + blade) from 伝説， double blade spin
for 神話級 （終焉の大剣）. Ranged: longer springy recoil,
reload flip and charge light-ring from 絢爛， muzzle shockwave,
orbiting sparks, galaxy spiral + dark core for 神話級
（終焉の星砲/銀河キャノン); projectile trails lengthen with
tier. Skins: double flips （伝説二段/神話級三段）, deeper dash
stretch, glide bank, wall-kick twist/spin, landing pose,
crouch breathing, idle hover （伝説/神話級）, signature-colour
flair around the body (never over the face; hat/outfit/pet
ride the same transforms), afterimages in 自動・普通 from
絢爛， emote finale and bond-stage bursts scale with tier.
Quality: パフォーマンス keeps motion only (plain sector, tilt,
recoil), 軽量 a hint, 自動・普通 full trails, きれいMAX glow
and everything; shed flat modes drop to light-level flair.
Hit sector/reach unchanged: trails and ghosts stay inside
def.range, blades still emanate from the body centre.
Shop cards show 演出 tier + motion text. Save slots: title
compacted and reordered (start button, then big bordered
セーブスロット 3 rows, then 引き継ぎコード with big
書き出す/読み込む buttons; description/badges moved below),
and settings now opens with the same slot picker + transfer
panel at the top (previously settings had neither; only
title and pause did). No external service added.

## 2026-12-16 銃の命中・レート・対称スポーン・敵味方表示ほか

- 遠距離25種：弾速+18〜35%、連射+約20%（cd×0.78〜0.85）、散弾の拡散×0.85、1発威力×0.9でDPSは微増に抑え、射程は不変（表示m=40px換算と実弾・照準リング一致）。当たり判定を約54×58へ拡大、爆風の体許容+21px、的ダミー判定も拡大。照準は太い破線＋射程リング、軽い補正（±0.055rad上限、コーン0.16rad、移動先へ部分リード、壁越し無効、味方除外）は補正時に銃身・照準が緑＋敵に角括弧。自動照準ではない。CPUは照準誤差と連射間隔を悪化させて相殺。一撃上限45%維持。命中シミュレーションで代表銃の命中率約1.5〜2倍。
- レート：対人レート戦は勝者+16/敗者−16（同レート時）で保存・表示まで smoke test で実証（1516/1484、accountSync一致）。直した点：onlineSync結果でアカウント表示を即更新、レートをローカルにも保存、arenaSessionをランダム化、ハートビートが古いHP/復活タイマーを上書きしない、片側だけ確定した試合の補完。CPUフォールバック戦はレート不変の仕様で、結果画面にも「CPU戦のためレートは変わらない・現在X」と明記。
- 対称スポーン：鏡像ペア7組（中心x=1300対称、距離800px以上）をサーバーが割り当て（migration 0015 spawn_slot/spawn_pair/respawn_pair）。チームは左右フォーメーション、FFAは8地点交互。リスポーン時は倒した側も反対側へ再配置（CPU・オンライン両方、復活無敵維持、再配置側にも短い無敵）。
- 敵味方表示：味方=青●、敵=赤▼、自分=金◆を足元リング・名前札・HPバー・頭上記号・ミニマップ（凡例付き）で統一。色だけでなく形でも判別。軽量・パフォーマンスでも同じ。
- きれいMAX限定モーション強化：近距離残像増・回転チャージリング・全銃マズルフラッシュ装飾・弾の波打つ軌跡とハロー・斬撃の同心弧・残像オーラ・速度線・ペット星屑。他画質は不変。販売表示からは演出の売り文句（演出バッジ・モーション説明）を削除し性能・値段中心に。
- 滑空ダッシュ：↓+ダッシュで急降下加速（高度をためる）、↑+ダッシュで急上昇加速（ためた高度を消費）、無入力は従来通り。間隔制限維持。
- チート1021に「印を全部ゲット・報酬刻印Lv+10」追加（全階の印3種＋刻印Lv+10）。公開版ではチート無効のまま（smokeで拒否確認）。
- パフォーマンス背景を真っ黒から白へ。文字・地形・キャラ・照準の色を白地用に調整（輪郭追加、照準は濃紺/濃緑/橙）。
- 背景色：階層テーマ色の範囲で約90秒周期のゆっくりした色ドリフト（薄いウォッシュ1枚）。階層変更時は背景タイルと空グラデーションを約4秒クロスフェード。終盤の青み・時刻連動・パフォーマンス白は維持。軽量は追加1枚描画のみ。
- 検証：ビルド・監査通過、試し跳びの庭で補正括弧と照準確認、CPUフォールバック戦で自分◆・敵▼・ミニマップ凡例・両者再配置確認、チート印と全解放を実際に使用、武器棚の性能表示確認、パフォーマンス白背景確認、公開版ビルド＋smoke test全通過。

## 2026-12-16 レートマッチCPU戦のレート精算・チートコード変更

- レートマッチで20秒相手が見つからずCPU戦に切り替わった場合、その勝敗でもレートが動くようになった（勝ち+16/負け−16、同レート相当CPUとのElo K=32）。通常のCPU戦・カジュアル・FFA・チーム戦ではレートは動かない。仕組み：タイムアウトでキューを落とした状態（matchState "cancelled"、オフライン切替時は20秒超の "waiting"）が精算待ちになり、クライアントが結果（ratedCpuResult）をハートビートで送ってサーバーが精算・保存する。ackまで再送、二重精算なし。CPU戦中のハートビート（inArena=false）で精算待ちは消えない。途中離脱・別形式への入場は棄権負け。結果画面に「レート X（±16）」表示、アカウント表示も即更新。smoke testに勝ち/負け/再送/無関係な結果の無視/保存/棄権のチェック追加、sandboxでも実証（1500→1516→1500、棄権1484）。
- チートコードを1021から1021021へ変更（サーバーハッシュのみ、旧コードは通らない）。公開版ではチート無効のまま。ただし公開版で「コードが違う」と誤表示していたのを、disabledフラグで「公開版ではチートは使えないよ」と正しく表示するよう修正。保存済みの旧コードは起動時検証で自動的に外れる。入力欄は数字キーパッド+Enter解錠対応。

## 2026-12-16 公開版でも開発者チート解錠

- ユーザー要望「公開版でも使えるようにして」により、公開サーバーの
  devCheat 無効化（CG_ALLOW_DEV_CHEAT ゲート）を撤去。コード1021021で
  公開版でも解錠でき、コイン・全武器・HP・全技・全ステージ解放・
  星の欠片・印の既存チートがそのまま使える。クライアントの
  「公開版ではチートは使えないよ」表示と disabled フラグも削除。
- deploy/smoke-test.ts は「公開版で解錠できる／誤コードは拒否／
  コイン+100万と印の付与が保存に反映」を確認する形に変更。
  あわせて壊れていた secret 行2か所（`<redacted>` 化）を修復。
- 検証：deploy/build.ts で公開版ビルド→新規SQLiteで起動→
  smoke test 全項目通過（チート3項目含む）。
- GitHub riomuse40-cmd/coinghost-athleworld main へ7ファイル
  （client/src/App.tsx, server/src/actions.ts, deploy/server.ts,
  deploy/smoke-test.ts, deploy/README.md, deploy/docker-compose.yml,
  deploy/.env.example）を push（commit
  7dee53fa1f16f0ce28fb9a2e0eeeff7eec98634b、app.db・deploy/.env 除外）。
  Render 自動デプロイ対象。公開URLの /healthz は ok を確認。
  本番への devCheat POST での直接確認は承認待ちポリシーで
  実行できなかったため、実機確認はユーザー側。

## 2026-12-16 能力ON/OFFの実効化・銃の遅延補償・軽量/普通のラグ軽減

- 能力ON/OFF：二段・三段・ダッシュ・滑空・壁キックを個別に無効化できる
  仕組み自体は既にあったが、HUD更新キーにON/OFFが含まれておらず滑空以外は
  切り替えても画面表示が変わらなかった（「滑空しか切れない」と見えた原因）。
  キーにON/OFFを含めて即時反映。二段OFFでも三段が2回跳べていた点も修正し、
  各技が自分の空中ジャンプ分だけを担う（転生で三段だけ覚えている場合は従来通り
  2回）。設定画面では「能力のON/OFF（滑空以外も全部切れる）」をショップ直下の
  大きな水色パネルに移し、ボタンも拡大。画面左上の能力チップも大きく色付きに。
  持っていない技の欄・未開放名は従来通り隠す。OFFはアスレ・決闘・試し跳びの庭
  すべてで発動しない（has() 経由）。
- 銃（ラグ前提の当てやすさ）：遠距離25種の弾速+15%（遅い銃+25%）、連射
  cd×0.85、散布×0.8、威力×0.9（射程不変＝表示m・照準リング・実弾一致、
  一撃上限45%維持、サーバー表と完全一致をスクリプトで確認）。照準補正を
  強化（コーン0.16→0.21rad、曲げ上限0.055→0.085rad、移動先リード0.55→0.85；
  照準が敵から離れていれば曲がらない手動エイム維持）。遅延補償：撃った弾と
  被弾報告をハートビート待ちせず即時同期、アリーナ同期間隔200→110ms、
  相手キャラを速度で外挿して描画（見えた位置＝実際の位置に近づける）、
  遅れて届いた弾は到着時の古さに応じて被弾側判定を最大18px拡大。
  クリック／Fキー／攻撃ボタンは次フレーム待ちせず即時発射。当たり判定は
  CPU・的・オンラインとも拡大（62×64、爆風+25）。CPUは照準誤差と連射間隔を
  悪化させて相殺。遅延条件シミュレーション（相手位置0.30秒古い→0.06秒、
  旧補正/旧弾速/旧判定 vs 新）で代表銃の命中率が約1.5〜1.7倍。
- 軽量・普通のラグ軽減：描画ピクセル予算を全モードに（パフォーマンス約
  0.32MP・軽量約0.5MP・普通約1.15MP・自動約1.6MP、きれいMAX対象外；
  スムージング有効でモザイク化しない）。普通もフレーム落ち時に物理60Hzへ
  降格（跳躍高さ補正済み）。粒子削減（軽量上限22→16、普通60→42）、
  影狐の描画数削減、背景色ドリフトの全画面塗りは負荷時に休止、HUD定期更新
  間隔延長、オンライン名簿の不要なReact再描画回避。パフォーマンス白背景・
  きれいMAX無妥協は維持。設定画面にfps・内部解像度・描画/更新ms表示あり。
- 検証：ビルド・監査通過。試し跳びの庭で1キー二段OFF・3キーダッシュOFFが
  チップ表示に即反映、Fキー射撃で的にダメージ表示、設定画面で能力ON/OFF
  パネルと画質切替（軽量/普通）・fps表示を確認。公開版ビルド＋smoke test
  全項目通過。GitHub riomuse40-cmd/coinghost-athleworld main へpush。

## 2026-12-16 取引所の全額引き出し・対戦通信の高速化

- 全額引き出し：サーバーアクション walletWithdrawAll が残高そのものを
  引き出して withdrawn を返す（表示と残高がずれても財布は空になり、
  空なら withdrawn=0）。取引所UIに「全額引き出す（○○枚）」と
  「全額預ける（○○枚）」ボタン、額入力は「100万」「1.5億」形式も
  受け付け、入力中は「1.2億枚（123,456,789枚）」と読みを表示。
  残高不足は理由を表示して全額ボタンへ誘導。預入上限1000兆を超える
  手持ちは上限まで預けて明示。検証：預入123,456,789→全額引出で同額・
  財布0、1000兆預入→全額引出、空の全額引出=0、残高不足は拒否
  （sandboxアクション＋公開版ローカルサーバー両方）。
- 通信遅延の原因：対戦heartbeat（110ms間隔）1回で約15回のDB往復を
  直列実行していた。公開版はRender（シンガポール）↔TursoのHTTPS往復
  なので、1往復数十ms×15で数百ms〜1秒級になり、直列化された
  heartbeatが実質1〜2回/秒しか回らなかった。チャット削除も毎回実行、
  全プレイヤー名の取得も毎回（上限なし）だった。
- 対策（WebSocket化ではなく往復削減。Muse版と公開版で同一コードを
  保つため）：onlineSyncを並列バッチ化（開始3読み並列→書き込みと
  ロスター/弾/チャット読み並列→最終確認並列）。通常の対戦beatは
  約15往復→約3往復。弾は一括insert、被弾は弾・重複・射手・名前を
  まとめて取得し一括書き込み（1ペレット約6往復→全体で+2往復）。
  名前はJOINで取得、presenceは必要列のみ、チャット/弾/イベントの
  掃除は1分に1回へ。対戦用インデックス追加（migration 0016）。
  取引所の状態取得も3読み並列化。応答にserverMs（サーバー処理時間）
  を追加し、クライアントはFPS横に「通信○○ms」（往復の平滑値）を
  表示。アリーナ間隔110→90ms、塔内650→500ms（重なり防止は維持）。
- 実測：公開版（このVMから、接続再利用）healthz 380〜980ms、
  getChatHistory約490〜1070ms、getRankings約620〜910ms——VM→
  シンガポールの距離が支配的で、ユーザーの日本→シンガポールとは
  別物。サーバー処理自体はローカル公開版ビルドでheartbeat中央値
  4ms・RTT中央値5.8ms（30beat）。改善の本質は往復回数15→3で、
  実機の値はゲーム内「通信○○ms」表示で確認できる。
- 検証：公開版ビルド＋新規SQLite起動で決闘シミュレーション
  （入場・射撃受信・被弾HP減・重複被弾無効・ヒットマーカー・
  取引全額）全通過、既存smoke test全項目通過（レート・チーム・
  FFA・CPU精算含む）。

## 2026-12-16 Googleアカウント連携（公開版）

- 要望「アカウント制にできないの Googleアカウントとか使った」。
  公開サーバーにOAuth認可コードフロー（/auth/google →
  /auth/google/callback、/auth/status、/auth/link、
  /auth/logout）を実装。GOOGLE_CLIENT_ID/SECRET環境変数が
  あるときだけ有効で、未設定なら従来通り（statusは
  google:false、ボタン非表示）。発行手順と登録する
  リダイレクトURI
  （https://coinghost-athleworld.onrender.com/auth/google/callback）
  はdeploy/README.mdに明記。シークレットはチャットで求めず
  Renderの環境変数へ直接貼ってもらう形。
- 紐付け方式：Googleのsub→既存player_id（google_accounts、
  migration 0017）。初回ログイン前にクライアントが
  /auth/linkで現在の狐を証明するので、育てた狐がそのまま
  Googleアカウントの狐になる。ログインごとに追認証情報
  （account_credentials、ハッシュのみ保存）を発行し、
  アクションは元の端末秘密と並行して受理。どちらも他方を
  上書きしない（accountSync/onlineSyncのsecretHash上書きを
  修正）。セーブ所有者は紐付け済み狐ではplayer:キーに解決
  され、紐付け時に端末キーのスロット＋影狐時計をコピー。
  引き継ぎコードは維持。ログアウトはその認証情報だけ失効。
- クライアント：タイトルと設定にGoogleボタン（設定済み
  サーバーでのみ表示）。ログイン後は狐を採用して1回
  リロードし、セーブ・名前・レート・財布をその狐で読む。
  別狐紐付け済みGoogleで入ると切り替わる旨と引き継ぎ
  コードの案内を表示。
- 検証：モックGoogle（GOOGLE_*_URL上書き）で全フロー実測——
  紐付け→同一狐でログイン、credentialだけでaccountSync/
  セーブ読込/heartbeat/全額引出、元秘密も有効で同一
  スロット共有、2台目ログインも同一狐、ログアウトで
  credential失効・元秘密は無事、誤秘密のlink拒否。
  未設定サーバーはgoogle:false。smoke test・決闘テスト
  全通過。実Googleでの確認はユーザーの環境変数設定後。

## 2026-12-16 push・公開版反映・実測（全額/通信/Google）

- GitHub riomuse40-cmd/coinghost-athleworld main へ12ファイル
  push（commit 68fc03a0f7bec5fe20f8b05a80dec7725a1783ea）。
  Render自動デプロイ後、公開版で確認：/auth/status が
  {"google":false,"loggedIn":false}（新サーバー稼働、
  Googleは環境変数未設定のため無効）、配信JSに
  「全額引き出す」「Googleでログイン」「通信」表示を含む。
- 公開版実測（このVMから、改善前→改善後）：
  healthz 0.38〜1.29s→0.35〜1.26s、
  getChatHistory 0.49〜1.07s→0.49〜1.13s、
  getRankings 0.35〜0.91s→0.74〜1.56s、
  /auth/status（新規）0.34〜0.67s。
  このVM→シンガポールの経路とRender無料CPUが支配的で、
  この測定点ではheartbeat改善（サーバー内往復15→3）は
  数字に表れない。ユーザーの日本→シンガポール実測は
  ゲーム内左上の「通信○○ms」表示で確認できる形にした。
  初回だけ数十秒かかったのはRenderの起床。
- 残るユーザー作業：Google Cloud ConsoleでOAuth
  クライアント発行→Render環境変数 GOOGLE_CLIENT_ID /
  GOOGLE_CLIENT_SECRET 貼り付け（deploy/README.md手順）。
  設定後、タイトル/設定にGoogleボタンが出る。

## 2026-12-16 Googleログインでも保存＋記憶系の重なり

- 要望「これでも保存できるようにしてね」（Googleログイン
  有効化後）。モックOAuthで再現した不具合：ログイン中の
  保存自体は動くが、採用時に元の端末秘密が上書きで消え、
  ログアウトで失効したcredentialを端末が使い続けるため
  セーブが読めず（deviceキー空スロット）、accountSyncも
  拒否されて新しい狐が作られ進捗が分岐していた。
- 修正：採用前に端末の狐をバックアップへ退避し、ログ
  アウトで復元（元の秘密・引き継ぎコード維持）。退避が
  無い端末（Google由来の狐のみ）はログアウト時に
  keepFoxで新しい端末credentialを受け取り同じ狐・同じ
  セーブで続行。再ログインは同じ狐に戻る。ログイン／
  ログアウト／採用リロード前に保存を流し切り、リンク時
  コピーが最新スロットになるようにした。失効credential
  保持時は/auth/verifyで検証し、退避狐へ復帰か再ログイン
  案内（開始ボタン待機）で分岐保存を防ぐ。狐が替わる
  ときはローカルセーブミラーを消去。
- 検証：モックGoogle全フロー実測——紐付け→ログイン中
  保存（3スロット・名前・レート・財布・取引・影狐精算・
  チート）→ログアウト（退避復元／keepFox両方）→
  ログアウト中の進捗→再ログインで同一セーブ、2台目
  ログイン同一狐、別狐のセーブ無傷、スロット削除、
  引き継ぎコード往復。smoke test全通過、型チェック・
  公開版ビルド通過。
- 追加要望「戦いの記憶が欠片のとステージのどちらか
  一つしかかからないっぽいから両方かかるようにして」。
  欠片×ステージの同系統（影の記憶×影狐強化、星の加護×
  コイン強化、商いの記憶×商いの札、刻印の記憶×報酬の
  刻印）を実Gameで数値監査：倍率系は元々乗算で両方
  掛かっていたが、表示は片方ずつで分かりにくく、
  刻印の記憶だけ買った瞬間は効かず転生待ちだった。
  修正：刻印の記憶は購入即時に全階+1段（ステージ刻印に
  加算、既存段数は不変）、倍率系は表示と実計算で共通
  関数化し吹き出し・転生パネルに「合わせて合計×○
  （両方掛かる）」を表示。数値検証：影×1.8928、コイン
  ×1.7472、値段×0.7062、刻印+1段で報酬×1.5、表示と
  実報酬一致、既存レベル保存を確認。

## 2026-12-16 夜: レート誤敗・無限コイン・取引所巨大数・まとめ買い5000超

- レートマッチ「負けてないのに負け」: 幻の敗北経路を封鎖。ペア成立8秒未満・両者0KOでの解散（カウントダウン退出/停滞）は無効試合（勝敗・レート不変、残った側は再キュー）。古いCPUフォールバック未精算は別形式入場で敗北精算しない（600秒以内の新しい放棄のみ敗北）。相手切断判定6秒→12秒。クライアントはCPU結果をサーバー確認までlocalStorageに保持、他ペアのKOで自分の試合が終わらない、CPUフォールバック中の形式切替はトーストで阻止。既存の誤記録は真の戦績の証拠がないため捏造修正せず（今後の試合から正しく記録）。
- 手持ち無限: 全コイン量を有限上限1e300（無量大数無量大数無量大数=1e204を大きく超える）にクランプ。価格上限もMAX_SAFE_INTEGERから1e300へ（値段は止まらず上がり続ける）。倍率・報酬・影狐・転生持ち越し・財布・取引価格・サーバー精算すべて有限化。Infinity化してJSON nullになったセーブは読み込み時に上限へ復元、既存レベル保持。表示は無量大数を重ねる表記（1e204=「1無量大数無量大数無量大数」）、∞/NaN表示なし。
- 取引所: 金額検証の1e15上限とzod安全整数制限を撤廃（上限1e300）、財布/出品価格/取引イベント列をREAL化（migration 0018）。全額預けるは手持ち全額、入力は「1無量大数無量大数」等の単位も読める。
- まとめ買い5000超: 価格がMAX_SAFEで頭打ちだったため買える数が5000を超え、見積もり再計算も重かった。価格上限引き上げで買える数は自然に有限化し、まとめ買い上限は100万、見積もりは300msキャッシュ（購入時は正確に再見積もり）。6000個購入・最大見積もり購入を数値検証済み。
- 検証: headless Game数値ハーネス（表示/復元/巨大レベル/まとめ買い6000/転生）全通過、ローカルサーバーで人間レート勝1516・負1484・カウントダウン退出無記録・KO後退出敗北・CPU勝敗/放棄、財布1e204預入/送金/出品/購入/全額引出/1e300クランプ全通過、smoke全通過、typecheck・deploy build通過。

## 2026-12-16 夜: 文字を大きく＋カートレース連携

- 指摘「文字が小さくなりすぎてる」対応: DOM文字を全体に約+2px底上げ（9〜13.5px級を11〜15.5px級へ約410箇所）、Tailwind文字スケールも底上げ（xs14/sm16/base18）、HUDボタン・財布・目標パネル・ミニマップ・まとめ買い・各シート幅を拡大。canvas側は名前札14→17px・値札16→19px（幅上限104→112px、タグスプライト拡大で長い価格も切れない）、吹き出し本文・看板・HP数字・バナー・ポップアップ等を拡大。軽量・パフォーマンスは内部解像度のピクセル予算とgovernor下限・開始倍率を上げて文字をくっきりさせた（きれいMAX不変、カメラ倍率は不変で視界・難易度は変えない）。
- 重なり回避: 吹き出し表示中はミニマップを退避、地図シートを広げて1階プレートのはみ出しと「いまここ」バッジの重なりを修正、セーブスロット等の見出しは単語単位で折り返す。
- カートレース連携「コインゴースト マリオカート なにかつながるようにして」: 集いの広間のショップと取引所の間に星屑カートグランプリの展示カート（チェッカーフラッグ・リアウイング・台座）＋「カート」看板＋広間上部にチェッカーバナー「星屑カートグランプリ」を設置（全画質で描画、メインの自己効率化には影響しない脇役）。ショップに新スキン「レーサー狐」（48,000枚、チェッカーマフラー＋額のゴーグル、移動+8%等）と新ペット「ミニカート」（75,000枚、車輪が回り排気が上がる、ウィリー反応、なれ合いで狐の周りを周回）を追加。キャラ15種×ペット11種=165通り（既存の組み合わせの動きは末尾追加で不変）。地図・広間ガイドにもカート展示を明記。
- 検証: ビルド・監査通過、probe実画面でモバイル/デスクトップ工房・設定・パフォーマンス・軽量・地図の文字の大きさと重なりを確認。ミニカート描画・レーサー狐とのエモート/なれ合いフレームはheadlessでNaNなしを確認。公開版ビルド＋ローカルsmoke test全通過のうえGitHub mainへpushしRender自動デプロイに反映する。実機（Chromebook）での見え方・fpsは未確認。

## 2026-12-17 朝: 定期バグ検査（4時間ごと）

- 直した: 初回クリアボーナス(+50%)が、技を買うまでの周回すべてに付いていた。`cleared`は技購入で付くため、1階を4周すると毎回+50%でHUD目安とも食い違っていた。初回判定を「そのコースの最速記録がまだない」に変更（転生で記録が消えれば次の人生でまた付く）。修正後: 1周目40枚、2周目34枚、3〜4周目31枚、刻印120枚購入で136→16枚と値札どおり。既存セーブ・レベル・所持技は不変。
- 直した: ゴール判定が空中でも通っていた。5階の雲から遅らせて二段・三段を使うと、ゴール橋の下30pxを空中で通るだけで滑空なしクリアできた。ゴール台に着地した時だけクリアに変更。滑空での着地クリアは再確認済み。
- 直した: 4階の登り（滑空必須）のフィン下端が着地と同じ860で、三段＋水平ダッシュで滑空なしに着地できた。フィンを840まで伸ばし、ダッシュ単独0/225通り・滑空は急降下→上昇で着地できることを入力探索で確認（260まで伸ばすと滑空も塞がったため840が採用値）。
- 確認: 新規状態から実Gameを操作して1階を4周→刻印購入まで通し、詰み・報酬不払い・値札と支払いの不一致なし。周回基礎18枚（12枚は旧仕様で、現在の18は約5時間ペース調整として意図的）、速さボーナス最大+75%・最低0、技90万〜11億500万、2回目以降の価格は約2.4〜3.1倍、所得を増やしても値段は上がらない、まとめ買い×10の見積もりと支払いが完全一致（刻印・まるもうけ袋・影狐）、影狐は刻印基準の40%（18→7枚/周、最速0.8秒で525枚/分、60秒で525枚・フレームレート非依存）、サーバー精算も実時間どおり（10枚/秒×2.1秒=21枚、二重払いなし）。
- 確認: ゲート探索で2階の壁（二段必須）・3階の壁（三段必須）・3階登りのダッシュ隙間・4階ダッシュコース（ダッシュなし/滑空ありでも不可）・6階煙突（壁キック必須）はいずれも必須技なしでは越えられず、ありでは越えられる。三段中に滑空は開かず、技ON/OFFは各技で効く。滑空ダッシュは↓で急降下・↑で急上昇。強化箱47・ドア31の矩形重なりなし。巨大数は万・億・兆…無量大数の重ね表記で∞/NaNなし。
- 確認: ローカル新規DBで公開版smoke全通過（対称スポーン・復活ペア通知・レート勝1516/負1484と保存・ランクCPU勝敗でレート変化と二重払いなし・通常CPU結果は無効・チート1021021解錠と印7個付与）。旧コード1021は拒否を個別確認。CPU決闘は放置相手でも制限時間で試合終了（KO1）。
- 未確認: 実機（Chromebook）でのfps・操作感・文字の見え方、実2台オンライン、Googleログイン実機、約5時間ペースの独立再シミュレーション（既存シミュレーション値とスポット数値のみ）、銃の当てやすさの実プレイ感。公開版（GitHub/Render）への反映はこの検査では行っていない。

## 2026-12-17 午後: レース大拡張（購入バグ・ギガガメ王・3D・ミニマップ・課金要素）

- カートカラーがコインがあっても買えない問題: 原因はHUD変更判定キーに
  raceKart/ownedRaceKartsが無く、所持金が巨大だと価格を引いてもdoubleが
  変わらないため購入が成立しても画面が更新されなかったこと。判定キーに
  カート/タイヤ/カイト/ステージの所持と選択を追加し、ガレージ内に
  購入・不足の通知を表示、不足価格には「（不足）」を付けるよう修正。
- 新キャラ7種（くま/はやぶさ/きりん/ぞう/さめ/うま/ギガガメ王）。
  ギガガメ王は既存作品の複製ではなく苔むした石の甲羅と琥珀の結晶冠の
  オリジナル巨大カメで、最高速と重さが全キャラ最高、5,000万枚。
  塔でも使え、転生しても所持は消えない。
- 課金要素を拡充: カート全11種（形も標準/ウイング/王冠/重厚に分化）、
  タイヤ全6種（グリップ/最高速/加速/草地性能）、カイト全6種
  （滑空の浮力/速度/空中ハンドリング、形も6種）、ステージ全5種
  （星屑サーキット/翡翠渓谷/蒼氷峠/夕焼け港町/星冠山岳。景色・
  グリップ・滑空区間が全部違う）。表示価格は短縮表記で支払いと一致、
  所持と選択はセーブされ転生しても消えない。アイテムと
  チャージジャンプは入れていない。
- 3D感: カメラの横追従遅れ・カーブ/ドリフトのロール・速度/ブースト/
  滑空でのFOV拡大・坂のピッチ、高低差と路面バンク、ガードレール、
  建物（前面/側面/屋根/点灯窓）・観客席・塔・松・岩・氷の景色、
  テーマ別の空と霧、カート/キャラの全面描き直し（接地影、トレッドと
  色ライン付きタイヤ、サイドポッド、スポイラー形状、ステアリング、
  種族ごとの後ろ姿、ドリフト時の顔の横）、スピードラインと排気炎。
  軽量・パフォーマンスは詳細を落として軽さを維持。
- ミニマップ: レース右上にコース形・青い滑空区間・ゴール・CPUの点・
  自分（金色ダイヤ）を表示。ガレージのステージカードにも同じ形の
  サムネイル。順位リストはミニマップの下へ移動。
- カイト滑空: 滑空区間で速度が十分だと自動で開き、高度と速度が上がる。
  CPUも滑空する。ドリフト充電は保持され、草地減速は無効。
- 検証: headlessシミュレーションで所持金1e25での購入とHUD反映、
  全キャラ/カート/タイヤ/カイト/ステージの購入支払額=表示価格、
  不足時の拒否、保存→再読み込み、転生後の所持保持、全5ステージ完走
  （ドリフト・ブースト・滑空発生）、ミニマップ座標、発進加速1.37秒で
  最高速の90%を確認。監査pass、probe実画面でガレージ・不足通知・
  スタート・走行・ミニマップを確認。実機fpsと操作感は未確認。

## 2026-12-17 夕方: 定期バグ検査（4時間ごと）

- 直したこと: 5階滑空コースのゴール周り。最後のトゲ棚が封印壁まで
  16pxしか隙間がなく、廊下滑空がゴール直前で棚のトゲに触れて死ぬ
  状態だった（棚を40px短縮し隙間56pxに）。あわせて棚の下をくぐって
  ゴール台へ下から跳び上がるズル（三段ジャンプだけでクリア可能を
  入力探索で再現）を、ゴール台下のスラブと西端のフィンで封鎖。
  フィンはゴール台より60px高くトゲ帯に隠れるので足場にならない。
  ゴール判定の横幅を48→96pxに広げ、台の端に立ってもクリアする
  ようにした（接地条件は維持、空中通過クリアは復活していない）。
  ダッシュで廊下を水平通過する代替ルートは残るが、5階到達時点で
  滑空は所持済みのため進行破壊にはならない。
- 確認（数値）: 新規状態から1階5周（1周目4.37秒+37枚=基礎18+速さ10
  +初回9、2〜5周目各+25枚）→刻印120枚を頭突き購入（残高17枚）→
  基礎27枚に上昇。速さボーナスは0〜75%でマイナスなし。技価格
  90万/2,200万/1億400万/3億6,000万/11億500万。強化2回目は約3倍、
  所持金0と1兆で価格完全一致（所得連動値上げなし）。まとめ買い
  見積もり=支払い一致。影狐は刻印基準40%（基礎18→7枚/周）、
  最速0.8秒で525枚/分・表示0.80秒（下限なし）、60秒で524枚、
  60秒空白は75%精算で398枚、サーバー精算の二重払いなし、
  オフライン1時間75%で27,000枚一致。巨大数は万・億・兆・京・垓・
  無量大数の重ね表記、∞/NaNなし。転生後（欠片41個）は発見・技・
  価格水準が初期化され再周回可能、ショップ/レース所持は保持。
  2階壁300px・3階壁450px・4階トゲ床・6階煙突は必須技なし不可/
  あり可。三段中に滑空は開かず、各技ON/OFF有効。滑空は急降下
  1,141px→フレア999px回復（約88%）。強化箱47・ドア31の重なりなし。
  星屑グランプリ全5コース8人完走（50〜68秒、ドリフト/滑空/ブースト
  発生）、報酬3,000枚が所持金へ入ることを確認。CPU決闘は放置相手
  でも決着（1v1 34.8秒でCPU3KO、FFA 34.7秒、チーム76.4秒）。
  ローカル新規DBで公開版smoke全通過（対称スポーン・復活ペア・
  レート勝1516/負1484保存・ランクCPU勝敗でレート変化・二重払い
  なし・通常CPU結果無効・チート1021021解錠と印付与、旧1021拒否）。
- 未確認: 実機Chromebookのfps・操作感・文字、実2台オンライン、
  Googleログイン実機、約5時間ペースの独立再シミュレーション
  （価格・報酬のスポット数値は仕様どおりで変更なし）、銃の実プレイ感。
  公開版（GitHub/Render）への反映はこの検査では行っていない。

## 2026-12-17 夜: 星屑グランプリ本格3D化＋ラグ対策

- ユーザー要望「もっとしっかりした3dゲーにして それこそ前作った
  マリカみたいな あとラグすぎる」。three.js追加は承認カードが
  時間切れで未導入のため、外部ライブラリなしの自前WebGL
  レンダラー（client/src/race3d.ts）を新規作成。疑似3Dの2D描画
  （毎フレーム数百パス）はWebGL非対応端末向けフォールバックとして
  残し、通常は3Dで描く。
- コースは本物の閉じた3Dサーキット: ステージごとのシルエット
  （24点の半径列）を通るCatmull-Romループを弧長で再サンプリングし、
  物理のカーブ値は回路の実際の曲率から導出（見える曲がり＝
  かかる力）。ミニマップとガレージのサムネイルも実形状になった。
  高低差・滑空区間（橋＋水面＋門）・ガードレール・建物・観客席・
  山並み・大聖堂ランドマーク・夕焼け空・太陽・雲を1つの
  頂点カラーバッファに統合して1ドローコール、カートは
  ボディ統合＋車輪4＋カイト、パーティクルはPoints 1回。
  1フレーム約45ドローコール、毎フレーム確保なし。
- カート/キャラは3Dモデル化: ボディ形状（標準/ウイング/王冠/
  重厚）、スポイラー、排気、ステアリング、種族ごとの耳・尾・
  甲羅（ギガガメ王の棘付き甲羅）・鼻・頬、回る車輪（ストライプ/
  ハブ/スポーク）、滑空カイト（買ったカイトの色と形）、CPUの
  マーカーダイヤ、接地影。後方追従カメラ（横遅れ・ロール・
  速度FOV・坂ピッチ）、ドリフト煙と段階色火花、ブースト炎。
- 手触り: ドリフト開始速度を下げ、充電を速く（段階閾値
  0.45/1.05/1.9）、ブーストを強く長く、発進加速を強化
  （0→最高速90%まで約1.1秒をシミュレーション確認）、
  ハンドルとドリフトの横移動を強化。アイテムとチャージ
  ジャンプは入れていない。CPUのブーストが速度に反映されて
  いなかったのも修正し、CPU最高速を少し下げた。
- ラグ対策: 物理は60Hz固定（最大4ステップで螺旋回避）、
  HUDは別キャンバスで約20Hz更新、解像度はフレーム時間で
  自動調整（自動/普通は1.0開始・上限1.25・下限0.5、軽量0.85、
  パフォーマンス0.6で装飾なし・文字は大きく維持、きれいMAXは
  フル解像度で妥協なし）、ワールド生成はガレージ中に先読み。
  HUD左に小さくfps表示。
- 検証: headlessオートパイロットで全5コース完走（51〜68秒、
  ドリフト21〜51回・ブースト・滑空発生、草地0秒）、監査pass、
  probe実画面でガレージ→スタート→走行（181km/h、順位上昇、
  ミニマップ実形状）を確認。監査環境はソフトウェアWebGLのため
  fps表示は実機より大幅に低い（7〜33fps）。実機Chromebookでの
  fpsとドリフトの手触りは未確認。
- 公開版: ステージング複製でbun install→deploy/build.ts→
  起動→smoke-test全通過のうえ、変更ファイルのみGitHub mainへ
  push（app.dbとdeploy/.envは含めない）。Render自動デプロイ。

## 2026-12-17 夜2: ラグ徹底削減＋道幅・速度・ダート・キャラ大増量

- ユーザー報告の連続: 「ラグなしに近いくらい」「道が狭い」
  「スタートのカウントが遅い」「スピードが早すぎてクソゲー」
  「ダート原則もない」「キャラの性能をもっと区別化して
  全キャラ使われるように」「課金キャラが少し強いくらいで」
  「課金キャラを大量に追加」「キャラ選択などのときに
  3dモデルを出して」。
- ラグ対策: ワールドを64セグメントのチャンクに分割し
  カメラ近傍＋前方だけ描画（遠方のコースは頂点処理ゼロ）、
  遠いCPUカートも丸ごとカリング。毎フレーム確保を全廃
  （マトリクス・レーサー変換・影・粒子バッファは事前確保、
  uniform/attribute位置はキャッシュ）。ライティングを
  頂点側へ移しフラグメントはフォグ混合のみ。パフォーマンス/
  軽量は空グラデーション描画を省略してクリア色のみ、
  パフォーマンスは粒子ゼロ・箱カート（車輪焼き込みで
  1ドロー/台）・装飾なし、軽量は粒子上限170・簡略カート・
  太陽なし。解像度は画質別ピクセル予算（パフォーマンス
  34万/軽量56万/自動・普通95万px）＋フレーム落ちで即縮小、
  復帰は2.5秒の余裕後だけ（振動なし）。HUDは12〜20Hz、
  ミニマップ静的部分はオフスクリーンに事前描画してblit。
  レース中は塔側のオンライン同期を約4秒間隔に間引き、
  影狐ポーリング停止。塔側も初期解像度を下げ解像度復帰を
  緩やかに。きれいMAXは従来どおり妥協なし（AAもMAXのみ）。
- 道幅: ROAD_HALF 10→13.5（+35%）。カウントダウン
  3.6秒→1.5秒（3・2・1各0.5秒）。最高速6000→4600、
  加速5400→3050（0→90%約1.4秒）、ブースト倍率は維持。
- ダート: 道外に茶色いダート帯（|x|1.02〜1.52）を描画し
  減速（通常62%・草地38%、ブースト中は98%/62%、
  ドリフト中は92%/58%）。タイヤ性能にダート速度欄
  （%＋バー）、HUDに「ダート！減速中」表示、土煙の色分け。
- キャラ: 課金キャラ18種追加（全40種）。全キャラに
  最高速・加速・曲がり・重さ・ダート・滑空の性能表と
  6本の性能バー。買えるキャラは少し強いくらい、無料の
  あかぎつねは弱点なし万能型。CPUは全キャラから
  シードシャッフルで7体抽選。所持は従来どおり保存され
  転生でも消えない。
- ガレージ上部に選択中の組み合わせ（キャラ×カート×
  タイヤ×カイト）の3Dモデルプレビュー。ドラッグで回転、
  放置でゆっくり自動回転、約30fps・ガレージ中のみ描画。
- 検証: headlessオートパイロットで全5コース完走
  （70〜94秒、速度低下分長め）、キャラ別タイム差約4%
  （ギガガメ王91.3秒/あかぎつね93.8秒/たぬき95.3秒）、
  ダート65%・草地40%・ダート+ブースト103%を確認、
  カウントダウン1.52秒。監査pass、probe実画面で
  ガレージ3Dプレビュー・性能バー・広い道とダート帯・
  ダート減速表示を確認。監査環境（ソフトウェアWebGL）
  のレースfpsは29〜36fps。実機Chromebookのfpsと
  手触りは未確認。

## 2026-12-17 道幅・速度・画質の再調整（「道が狭い／カートが早すぎる／画質がゴミ」＋最高画質強化）
- 道: ROAD_HALF 13.5→20（全幅40、カート約12台分）。カメラも後方・上方へ
  （距離730→980、高さ9.9→13.2）引いて道全体が見えるように。横移動・
  ドリフト横滑り・CPU車線移動・接触判定は広さに合わせて緩めた。
- 速度: MAX_SPEED 4600→3400、加速3050→1850、ブースト加速5800→3550、
  ドリフト2050、滑空2350、CPU加速2650→1650。速度計は110km/h表示。
  headless実走: 全5コース完走94〜129秒（星屑は1周約42秒）、
  最高速到達（滑空込み3536）、コースアウト0%。
- 画質: 解像度予算・上限・下限を全モードで引き上げ
  （パフォーマンス65万px/0.75/下限0.5、軽量100万/0.9/0.6、
  通常・自動170万/1.2/0.68）。適応解像度はフレーム超過に比例して
  一気に落とす。アンチエイリアスはパフォーマンス以外ON。
  HUD文字は全モードで端末解像度近くで描画し大きく鮮明に。
  球・円柱は滑らかな法線で丸く陰影。軽量でも空グラデーション表示。
- 最高画質（きれいMAX）: 解像度は落とさず端末ピクセル×1.3
  スーパーサンプリング（上限2.6）。ピクセル単位の光
  （回り込む拡散光＋半球環境光＋鏡面反射＋フレネル）、
  空に太陽の輝き・流れる雲・星、水面にアニメーションする
  日光のきらめき、路面に中央線・外側車線・走行跡の照り、
  路肩に草むらと花、木の葉量と実、山の雪帽と雲の増量、
  カート・キャラ・カイトの高密度モデル、二重の柔らかい影、
  色の彩度・コントラスト補正。素材・名称・コースは全て
  オリジナルのまま品質だけを上げた。
- 検証: ビルド・監査pass。probeでガレージ3Dプレビュー確認、
  レース開始後Escで戻れること（固まっていない）を確認。
  ただし監査環境ではレース中の画面観測がタイムアウトし
  走行画面そのものの撮影は未確認。実機fps・手触りも未確認。

## 2026-12-17 夜3: 道幅・CPU強化・近道・コイン・ジャンプ・画質

- ユーザー報告: 「道が狭い」「CPUが弱い」「ショートカットがない」
  「まだ少し早い」「コインも追加して」「ジャンプアクションも
  追加して」「あと画質をもっとよく」。
- 道: ROAD_HALF 20→30（全幅60、カート約18台分）。見た目だけでなく
  横方向の物理も広げた（カーブの外向きの力 0.42→0.25、ドリフト
  横滑り・操舵の横移動を緩め、カメラを後方・上方へ）。ダート帯は
  |x|1.02〜1.38、ガードレールは1.46倍位置で物理と描画を一致。
- 速度: MAX_SPEED 3400→3050（約10%減）、加速も緩め、速度計は
  100km/h表示。
- CPU: スキル帯を上げ（1.028〜0.992）、実走行に書き換え。カーブ
  先読みでイン側ライン取り、ドリフトで青→橙→紫まで溜めて出口で
  ブースト、前方のカート回避、コイン集め、近道・ジャンプ台への
  ライン合わせ。横移動は速度制限付きで即反応・ワープなし。
  ゴムバンドは遠く離れたときだけ弱く。
- 近道: 全5コースに、実曲率から選んだヘアピン内側のダートカット
  2本＋滑空区間内側の空中カット1本。入口は金色矢印看板・圧縮
  ダートの楔・金色ライン・コーン・コイン列・ミニマップ金色表示・
  HUD案内で分かる。カット中はコース進行が速い（ダート1.32倍・
  滑空1.18倍）。ドリフト/ブーストでダート減速を抜けるのが条件。
- コイン: コース上に約50枚/周（ライン列＋近道・滑空列）。取得で
  最高速+0.6%/枚、最大10枚で+6%。10秒で再出現。ぶつかると3枚、
  草地に0.55秒出ると2枚落とし、落としたコインは路上に散らばって
  拾い直せる。HUD左上に所持数/10と最高速ボーナス、増減ポップ。
  CPUも集めて落とす。
- ジャンプ: 全コースにオレンジのジャンプ台3〜4基（近道出口含む）。
  飛んだら空中でトリック（↑キー/W/トリックボタン、ドリフト押し
  直しでも可）。飛行の真ん中で押すほど着地ブーストが強く、押さ
  ないと着地で少し減速。HUDにタイミングゲージと案内、宙返り
  アニメーション、着地の土煙。CPUも台に合わせてトリックする。
- 画質: 通常は解像度上限1.5倍・予算260万px・下限0.8でくっきり、
  空の描き込みと陰影も通常から有効、路肩の花も通常から。最高画質
  は端末ピクセル×1.5スーパーサンプリング（上限3.0、解像度は
  落とさない）、形状密度・雲・遠景・旗ポール・レール反射板・
  彩度を増量。軽量は少しだけ解像度を上げ、パフォーマンスは据え置き。
- 検証: headlessオートパイロットで全5コース×複数シード完走
  （順位1〜5位、コースアウト約1%、近道・コイン・ジャンプ使用を
  確認）。単体確認: コイン取得1枚、接触で8→5枚・相手6→3枚落下、
  草地で7→5枚、トリック真ん中押しで着地ブースト最長、近道進行
  は通常ライン比+23%。ビルド・監査pass、probeでガレージ説明と
  3Dプレビュー確認。監査環境（ソフトウェアWebGL）ではレース開始
  後の画面観測がタイムアウト（前回と同じ環境要因）で走行画面の
  撮影は未確認。公開版ビルド＋ローカルsmoke test全通過のうえ
  変更ファイルのみGitHub mainへpush（app.dbとdeploy/.envは含め
  ない）。Render自動デプロイ。実機fps・手触りは未確認。

## 2026-12-17 グライダー台・直ドリ抑制・近道の隠蔽と大近道
- グライダー台: カイトが開く場所に青い発進デッキ（道幅全体・
  白シェブロン・金縁・支柱・旗ポール・リップ）を3D/2D全画質で
  描画。物理も同じsmoothstepでカートを持ち上げ、リップで滑空へ。
- 直ドリ: ドリフトの溜まりはカーブがドリフト方向に曲がるほど
  速く、直線では0.16倍。直線で青まで約1.7秒（従来約0.34秒）、
  橙は約4.5秒。CPUも同じ規則。
- 近道は隠し要素に: 金色矢印看板・金ライン・コーン・金リング・
  コイン列・ミニマップ金表示・HUD事前案内・ガレージ説明を全て
  削除。残る手がかりは路肩と同色のダートの張り出しだけ。乗った
  ときの「近道！」表示だけ残す。
- 大近道（grand）: 全5コースに1本、最難の持続カーブの内側レー
  ル際の狭い帯（|x|1.18〜1.46）をドリフト/ブースト中だけ有効、
  進行1.8倍・帯内は減速ほぼ無し。headless上手操作で通常ライ
  ン比1周約0.7〜1.5秒短縮、完全保持で約1.5〜1.8秒。最強CPUが
  ときどき挑戦する。検証: 全5コース3周完走シミュレーション、
  台のリフト連続性、ジオメトリ抽出で台の形を画像確認。変更3
  ファイルのみGitHub mainへpush（b082cb5、app.dbとdeploy/.env
  は含めない）。実機の手触りは未確認。

## 2026-12-18 TA（タイムアタック）とオンライン要素
- ユーザー: 「TA　オンライン要素を作って」。レースにTAモード追加:
  ひとりで3周、コースごとに自分のベストタイムとゴースト
  （0.1秒ごとの[dist,x,height,angle]）を端末に保存し、半透明
  ゴースト（3D/2D/ミニマップ/HUDの±秒差）と競える。相手は
  自分のベスト／最速ライバル／ランキングの指定選手／なし。
- オンライン: サーバーにコースごとのタイムを登録
  （race_records、マイグレーション0019、1人1コース1ベスト）。
  submitRaceTime / getRaceRanking / getRaceGhost を追加。
  登録はコース総距離・サンプル数・1サンプル移動量・ラップ合計を
  検証し、ありえない記録は拒否。ガレージにコース別ランキング
  （上位10・自分の順位・オンライン表示）と「ゴーストと競う」を表示。
  名前・レート・設定は既存アカウント保存をそのまま使用し、
  ランキング名は登録時の名前。公開版も同じactions/schema/
  マイグレーションで動く。
- 検証: headlessオートパイロットで全5コースTA完走
  （星屑2:02.43等、ゴースト記録・差分計算を確認）。公開版
  ビルドをローカル起動し、実走ゴーストで登録成功（1位）→
  ランキング表示→他者ゴースト取得、偽タイム拒否、遅い再登録で
  ベスト不変、既存smoke全通過。probeでガレージのTA切替・
  ランキング空表示・TAスタートを確認（走行画面は監査環境の
  ソフトウェアWebGLで観測タイムアウト、従来と同じ環境要因）。
  実機の手触り・実オンライン対戦相手との表示は未確認。
- 公開版: 変更8ファイルのみGitHub mainへpush済み
  （d9d60a7、app.dbとdeploy/.envは含めない）。Render自動デプロイ。

## 2026-12-18 アスレのゴール判定修正・銃の若干追尾
- ユーザー: 「アスレのゴールの判定がゴミ」「銃も若干追尾をつけて」。
- ゴール判定: 旧判定は「接地＋旗から96px以内＋足が足場±24px」
  だけだったため、旗を空中で通って奥に着地するとクリアにならず、
  足場の東端に立っても無反応だった。見た目通りに変更: 旗ポール
  （高さ210px）を体の高さで横切れば空中でもクリア、ゴール足場の
  どこに立ってもクリア、足場の下（足が足場上面より12px超下）は
  従来通りクリアにならない（滑空コースの橋下スキップ防止）。
  あわせてスタート判定も門アーチの高さ（282px）に合わせ、
  高く跳んで門を越えたらラップが始まらずゴールが無効になる
  ずれを解消。頂上ゴールも旗ポール＋台座の見た目判定に統一。
- 検証: goalTouched純関数で全7階（隠し回廊含む）×立つ位置/
  空中通過/高速通過/橋下/上空/手前/下段を判定し全一致。
  buildWorldの実シーンでも全階のゴール足場範囲が実ソリッドと
  一致し、東端接地・空中通過でクリア、橋下で非クリアを確認。
- 銃の追尾: 弾が相手方向へ少しだけ曲がる。進行方向±0.38radの
  円錐内・視線が通る相手にだけ、最大0.7rad/s・合計0.18rad
  （約10度）まで。手動エイム維持、空や壁を狙えば曲がらない。
  自分の弾・CPU弾・オンライン相手弾（被弾側判定）で同じ規則。
  シミュレーション: 500px先で60pxずれは命中、120pxずれは
  39px外れて回避可能、円錐外・背後は無追尾を確認。

## 2026-12-18 定期バグ検査（4時間ごと）

- 新規状態から1階を通しプレイ（headless実物理）: 1周目4.12秒で
  +38枚（基礎18＋速さ11＋初回9、計算一致）、8周で251枚→
  まるもうけ袋を240枚で購入（表示＝支払い、次価格720）。
- 経済: 技価格 90万／2,200万／1.04億／3.6億／11.1億、価格は
  所得で動かず自身のレベルと到達階の価格水準のみ。強化は
  2回目以降×2.4〜3.1でインフレ。影狐は刻印基準の40%
  （18枚→7枚/周）、表示105枚/分どおり60秒で105枚、
  留守120秒は75%で158枚。速さボーナス最大+75%・
  マイナスなし。最速0.8秒は下限なしで表示・影狐に反映。
  貪欲購入シミュレーションで壁キックまで約3.3時間
  （人間ペースで約5時間圏内）。巨大数は無量大数重ねまで
  短縮表示、Infinityでも無限表示にならない。
- ゲート: 二段なし2階／二段のみ3階／ダッシュなし4階／
  滑空なし5階／壁キックなし6階はいずれも突破不可。
  三段残りで滑空は開かず、使い切って開く。滑空↓急降下
  731px/秒・↑上昇で569px回収、滑空ダッシュも方向に反応。
  技ON/OFFで空中ジャンプ数が正しく増減。カメラは極端な
  位置・落下・決闘場でも狐を画面内に保持。
- 決闘: 追尾は500px先60pxずれ命中・120pxずれ回避可能・
  円錐外無追尾。CPUは放置相手に約50秒で決着。公開版
  smoke全通過（レート勝ち1516/+16・負け1484/-16、
  ランクマッチCPU戦±16・再送で二重払いなし・通常CPU
  結果は無視、対称スポーン、復活ペア通知、チート
  1021021解錠・1021拒否・印付与）。
- 修正: 集いの広間の名前札重なり。ショップ札が星屑
  グランプリ札に、取引所札も重なっていたため、ショップ札を
  上げ（-152→-190）、取引所をx580→624へ。全31ドアの札
  重なり0を確認。強化箱・ドア本体の重なりも0。
- 公開版: ゴール判定修正・銃の追尾・今回の札修正を含む
  game.tsと本記録をGitHub mainへpushし、Render反映後に
  healthzと配信JSハッシュの変化を実物確認する。
  （app.dbとdeploy/.envは含めない）

## 2026-12-18 定期バグ検査（09:36回）

- 新規状態から1階を通しプレイ（headless実物理）: 1周目4.33秒で
  +37枚（基礎18＋速さ10＋初回9、計算一致）、2周目+32枚
  （最速更新ボーナス3込み）、以降4.12秒で+29枚。10周301枚→
  報酬の刻印120枚を頭突き購入（表示＝支払い一致）。
- 経済: 速さボーナス最大+75%・マイナスなし。技価格は価格水準込みで
  二段90万／三段2,200万／ダッシュ1.04億／滑空3.6億／壁キック
  11.05億。所持金0と1兆で価格完全一致（所得連動値上げなし）。
  刻印120→370→1,100、影狐1,500→3,700→9,200、まるもうけ袋
  240→720→2,100と2回目以降急インフレ。影狐は刻印基準の40%
  （18枚→7枚/周）、最速0.8秒で525枚/分・表示0.80秒（下限なし）、
  表示105枚/分どおり60秒で約104枚（20fps/60fpsとも同じ）。
  巨大数は無量大数重ねまで短縮、Infinityでも無限表示にならない。
- ゲート・技: ジャンプ高187/346/504pxで2階壁300・3階壁450は
  必須技なし不可。4階トゲ床はダッシュなし突破不可・あり通過。
  三段残りで滑空は開かず使い切って開く。滑空は急降下749px→
  フレア625px回復。技ON/OFFで空中ジャンプ数が正しく増減。
  ゴール判定は旗空中通過・足場両端でクリア、橋下・上空・手前は不可。
  銃の追尾は円錐内のみ・合計0.18rad上限・背後/円錐外は無追尾。
  強化箱47・ドア31の重なりなし。境界線表示なし、パフォーマンスは
  白背景、背景は4秒フェード＋時刻で青みが緩やかに変化。
  CPU決闘は放置相手でも約106秒で決着（3KO）。
- レース: 全5コース8人完走（オートパイロット107〜137秒、CPU全員
  ゴール、ドリフト/滑空発生、近道通過あり）。カウント1.5秒、
  道幅ROAD_HALF30、ダート62%・草地38%に減速、直線ドリフトは
  溜まりが遅くカーブで速い（単体確認）。近道の目印表示なし
  （乗ったときの「近道！」のみ）、アイテム/チャージジャンプなし、
  グライダー台描画あり。ガレージは全部「◯枚で買う」表示で、
  転生してもレース所持・装備は保持（実関数で確認）。
  TAは実走ゴーストでサーバー登録1位→ランキング表示→他者
  ゴースト取得、偽タイム拒否、遅い再登録でベスト不変を確認。
- 公開版: ステージング複製でビルド→fresh DB起動→smoke全通過
  （対称スポーン・復活ペア・レート勝1516/負1484保存・ランク
  CPU戦±16・二重払いなし・通常CPU結果無効・チート1021021解錠
  と印付与、旧1021拒否）。
- 修正: アスレ入口札が東端の強化箱名札（報酬の刻印など）に
  重なっていたため札を上へ移動（F-210→F-262、全階共通）。
  deploy/READMEの「チートは公開版では無効」の古い記述も現行仕様
  （公開版でも有効）に修正。
- 未確認: 実機Chromebookのfps・操作感・画質、実2台オンライン、
  Googleログイン実機、約5時間ペースの独立再シミュレーション
  （価格・報酬のスポット数値は仕様どおりで変更なし）、銃の実プレイ感。
- 公開版: 入口札の重なり修正（game.ts）とdeploy/READMEの
  チート記述修正を、本記録とともにGitHub mainへpushする
  承認カードが未承認のため、2026-12-18 09:57回の反映作業では
  未push（headは62cb9bbのまま、公開版JSも不変を確認）。
  承認されれば3ファイルのみpushされRenderが自動デプロイする
  （app.dbとdeploy/.envは含めない）。

## 2026-12-18 定期バグ検査（13:37回）

- 新規状態から1階を通しプレイ（headless実物理、ウェイポイント
  操作）: 1周目3.80秒で+39枚（基礎18＋速さボーナス＋初回9、
  計算一致）、以降3.60秒/周で+31枚、8周259枚→まるもうけ袋を
  240枚で頭突き購入（表示＝支払い一致、次価格720）。詰みなし。
- 経済: 速さボーナス最大+75%・マイナスなし。技価格は価格水準
  込みで二段90万／三段2,200万／ダッシュ1.04億／滑空3.6億／
  壁キック11.05億。所持金0と1兆で価格完全一致（所得連動値上げ
  なし）。刻印120→370→1,100、まるもうけ袋240→720→2,100と
  2回目以降急インフレ。影狐は刻印基準の40%（18枚→7枚/周）、
  表示105枚/分どおり60秒で104〜105枚（60fps/20fpsとも同じ）、
  留守120秒は75%で157枚。最速0.8秒は下限なしで表示0.80・
  525枚/分。巨大数は無量大数重ねまで短縮、Infinity/NaNでも
  無限表示にならない。
- ゲート・技: ジャンプ高187px、空中ジャンプ数は技ON/OFFで
  正しく増減（三段OFFで1）。三段残りで滑空は開かず使い切って
  開く。ゴール判定は旗空中通過・足場東端でクリア、橋下・
  上空・手前は不可。銃の追尾は円錐内のみ・合計0.18rad上限・
  背後は無追尾。強化箱47・ドア31の重なりなし、ドアと箱の
  近接も0。境界線表示なし、背景は4秒フェード。敵味方は
  赤▼/青●/自分金◆。CPU決闘は放置相手に約128秒で3KO決着。
- レース: 全5コース8人完走（オートパイロット94〜129秒、
  CPU2〜4人ゴール済み時点でプレイヤー完走、ドリフト/滑空/
  近道通過あり、報酬1,400〜2,800枚）。カウント1.5秒、道幅
  ROAD_HALF30、近道の目印表示なし（乗ったときの「近道！」
  のみ）、アイテム/チャージジャンプなし。ガレージ購入は
  カート/タイヤ/カイト/ステージとも表示価格どおり引かれ、
  セーブ往復・転生後も所持と装備を保持、資金不足では買えず、
  所持済み再購入で二重に引かれない。TAは実走ゴーストで
  サーバー登録1位→ランキング表示→他者ゴースト取得、偽タイム
  拒否、遅い再登録でベスト不変を確認。
- 公開版: ステージング複製でビルド→fresh DB起動→smoke全通過
  （対称スポーン・復活ペア・レート勝1516/負1484保存・ランク
  CPU戦±16・二重払いなし・通常CPU結果無効・チート1021021
  解錠と印付与）。旧コード1021の拒否も直接確認（ok:false）。
- 修正: なし（今回の検査で新規バグは見つからなかった）。
  公開版へpushする変更ファイルもなし（本記録のみ）。
- 未確認: 実機Chromebookのfps・操作感・画質、実2台オンライン、
  Googleログイン実機、約5時間ペースの独立再シミュレーション
  （価格・報酬のスポット数値は仕様どおりで変更なし）、銃と
  レースの実プレイ感、パフォーマンスモードの実画面の読みやすさ。

## 2026-12-18 定期バグ検査（17:37回）

- 新規状態から1階を通しプレイ（headless実物理、ウェイポイント
  操作）: 1周目3.92秒で+39枚（基礎18＋速さ12＋初回9、計算
  一致）、以降3.92秒/周で+30枚、9周279枚→まるもうけ袋を
  240枚で頭突き購入（表示＝支払い一致、Lv1）。詰みなし。
- 経済: 速さボーナス最大+75%・マイナスなし。技価格は価格水準
  込みで二段90万／三段2,200万／ダッシュ1.04億／滑空3.6億／
  壁キック11.05億。所持金0と1兆で価格完全一致（所得連動値上げ
  なし）。刻印120→370→1,100、まるもうけ袋240→720→2,100と
  2回目以降急インフレ。影狐は刻印基準の40%（18枚→7枚/周）。
  最速0.8秒は下限なしで表示0.80。
- ゴール判定は旗空中通過・足場東端でクリア、橋下は不可。
  銃の追尾は円錐内のみ・合計0.18rad上限・背後は無追尾。
  強化箱47・ドア31の重なりなし。
- レース: 全5コース8人完走（オートパイロット102〜139秒、
  CPU2〜7人ゴール済み時点でプレイヤー完走、ドリフト/滑空
  発生）。道幅ROAD_HALF30。
- 公開版: ステージング複製でビルド→fresh DB起動→smoke全通過
  （対称スポーン・復活ペア・レート勝1516/負1484保存・ランク
  CPU戦±16・二重払いなし・通常CPU結果無効・チート1021021
  解錠と印付与、誤コード拒否）。タイトル・セーブスロット3つ・
  引き継ぎコード・赤いレースボタンは監査キャプチャで確認、
  コンソールエラーは監査環境の遮断（フォント/auth）のみ。
- 修正: 巨大数表示で無量大数が3回以上重なると長すぎたため、
  3重からは「無量大数^3」の冪表記に短縮（1e300＝1穣無量大数^4、
  Infinity/NaNでも無限表示にならない）。
- 公開版: 前回未反映分（アスレ入口札の重なり移動、deploy/README
  のチート表記訂正）と今回の巨大数表示修正・本記録をGitHub
  mainへpushし、Render反映後にhealthzと配信JSハッシュの変化を
  実物確認する（app.dbとdeploy/.envは含めない）。
- 未確認: 実機Chromebookのfps・操作感・画質、実2台オンライン、
  Googleログイン実機、約5時間ペースの独立再シミュレーション
  （価格・報酬のスポット数値は仕様どおりで変更なし）、銃と
  レースの実プレイ感、パフォーマンスモードの実画面の読みやすさ、
  TA他者ゴーストの実プレイ（前回確認済み・今回未再走）。

## 2026-12-18 遊び広場（カート以外のコイン遊び）

- 集いの広間東（試し跳びの庭の東、広間を220px拡張して屋台を
  追加・札の重なりなし）、タイトル、画面上ボタンから入れる
  「遊び広場」を追加。星屑釣り（合わせのタイミング＋長押し/
  離しの巻き取り制御）、星的当て（動く的を狙って撃つ）、
  星屑パット（角度＋長押し強さ）の3種で、タップだけでは
  結果が決まらない。塔の自己効率化が本筋で、こちらは副次的。
- 参加費100/1万/100万/1億枚、報酬は得点次第で最大
  参加費×2.5。竿・弓・ボール各5種をコインで買え、表示価格＝
  実際の支払い（プローブで100万→99.8万、竹竿2,000枚を確認）。
  所持・装備・ベスト・回数はセーブに保存され転生しても残る
  （再読み込み後も装備中を確認）。軽量/パフォーマンスは
  平坦描画＋大きい文字。
- 検証: プローブで3種とも参加費を払って最後まで遊び結果表示
  （参加費/報酬/差し引き）まで確認。巻き取りはシミュレーション
  で調整（張りを見て離す操作で約8秒で釣り上げ、長押しっぱなし
  は糸切れ）。パットはコース1でホールインワンの角度/強さが
  存在することを物理シミュレーションで確認。
- 公開版: 本変更（play.ts/play-ui.tsx新規、game.ts/App.tsx/
  theme.css/DATA-PLAN.md）をGitHub mainへpushする
  （app.dbとdeploy/.envは含めない）。
- 未確認: 実機での釣りの合わせ/巻き取りの手触り、的当ての
  狙いやすさ、パットの強さ感覚、軽量モード実画面のfps。

## 2026-12-18 遊び広場 21種類・対戦レート・課金ショップ・巨大コイン

- 遊び広場を12種→21種に拡張（ポーカー・ババ抜き・ハイ＆ロー・
  五目並べ・スロット・星たたき・リズム・合体・マインスイーパー
  を追加、全て同じ屋台の中なので広間の密度は不変）。
  星屑パットは全9→全18コース。
- 競技性: 毎回ライバル対戦（オンラインの狐のベスト記録が
  あればその記録、なければCPUライバルの目標点）。勝てば
  報酬1.2倍、引き分け1.05倍。広場レート（初期1500、リーグ・
  勝敗分をセーブ保存）がElo式に増減し、結果画面と広場上部に
  表示。得点は従来どおりオンラインランキングへ登録。
- 課金要素: 道具欄を「課金ショップ（コインで買う道具）」として
  参加費より上に置き、値札を「買う ○○枚」の購入ボタン表示に。
  全21種に12段階の道具（無料〜無量大数^4級=10^272枚）。
- 巨大コインの使い道: 参加費に10^14〜10^272（無量大数・
  無量大数^2・^3・^4）まで追加。全ベット（確認あり）も従来どおり。
  表示価格＝実際の支払い、報酬は有限（10^272参加費の最大報酬
  3×10^272で無限にならないことを数値確認）。
- 検証: プローブで21種タブ・レート表示・課金ショップを確認し、
  ポーカーの道具を2,000枚で購入（装備中表示）、参加費100枚で
  3回戦を完走、対戦敗北でレート1500→1484・0勝1敗表示と
  オンライン登録（1人中1位）を確認。
- 公開版: 本変更をGitHub mainへpushする
  （app.dbとdeploy/.envは含めない）。
- 未確認: 実機での新9種の手触り・fps、他プレイヤー記録との
  実際のライバル対戦、無量大数^4級の実購入（数値検証のみ）。

## 2026-12-18/19 遊び広場43種・ギャンブル主役・PVE・各種修正

- 遊び広場を21種→43種に拡張（同じ屋台内、広間の密度は不変）。
  カテゴリ（全部/ギャンブル/PVE/アクション/カード/盤上・
  パズル/腕試し）で整理し、入口にギャンブル・PVE・課金
  ショップ・超高額コレクションの大きいボタンを置いた。
- ギャンブルが主役: オートスロット・パチンコ（オート発射）・
  ルーレット・競馬・ラッキーホイール・コイン落とし・
  スクラッチ・ビンゴを追加（既存の21/ポーカー/ハイロー/
  スロット/ダイスもギャンブル分類）。全てオート・全ベット・
  精算あり。大当たり演出（星が降る＋数字が跳ねる、軽量では
  数字のみ）、リーチ表示、連チャン表示。
- ギャンブル限定アイテム48種（6レアリティ×8）。ショップでは
  売らず、ギャンブル終了時にドロップ（勝利・高得点で抽選回数
  増）。種類数×0.3%の報酬ボーナス、転生しても残る。
- PVE 5種（防衛戦・ボス討伐・弾幕サバイバル・狙撃・剣戟）。
  決闘で持っている武器（威力・連射・散弾数、武器Lv込み）が
  そのまま使える。
- 競技性: ライバルの強さ選択（弱い/普通/強い/最強、勝てば
  報酬1.1〜1.8倍）、連勝ボーナス（最大+25%）、既存の
  レート/リーグ/オンラインランキング継続。
- 課金: 道具の効果を買う前に数値表示（現在の効果・各道具の
  効果・報酬ボーナス・今との差）。効果量自体も具体的に強化
  （例: スロット台 強さ2で配当+18%・報酬+8%、強さごとに
  報酬+4%）。高段階で効果が頭打ち/逆転していた箇所を修正。
- 超高額コレクション5種（無量大数〜無量大数^4級、最大
  8×10^272枚、各+3%報酬、転生しても残る）。
- カート: 軽量/パフォーマンスの解像度・HUD更新・物理ステップ
  を軽くし適応解像度の反応を速くした。カメラのロール/FOV/
  ピッチ/高さの揺れを大幅に弱めた。直ドリはほぼ溜まらず
  （直線で約0.04/秒、速度も92%に落ちる）、カーブでだけ
  速く溜まる。
- アスレのゴール判定: 描かれた旗（竿・布・金の玉）と体の
  矩形の重なり（前フレームからの掃引）＋足場に立つ判定。
  空中で布を通っても、足場の端でもクリア。橋の下（足が
  橋より下）ではならない。
- 転生後の単価上げ価格: 刻印の記憶ぶんを価格計算から外し
  （買った段だけが値段を上げる）、価格水準も「今生で出た
  階」だけを見るよう分離（priceSeen）。転生で値札は基礎に
  戻る。旧セーブはv29移行で同じ状態に直す。
- コイン天井: 1穣無量大数^4（10^300）→10^308へ引き上げ
  （クライアント/サーバー/財布/取引の全経路）。倍精度の
  限界近くで、それ以上は有限の天井が残る。
- PVE等の時間計算をフレーム積算にし、時刻の跳びで即終了
  しないようにした（プローブで残り1299秒表示を発見して修正）。
- 検証: プローブで入口（43種・ギャンブル主役・PVE・課金
  導線）、課金ショップの数値効果と購入後の変化（強さ2で
  配当+18%・報酬+8%表示）、スクラッチのオート購入
  （持ち点1000→2400）・精算・対戦勝利・レート+16・
  ギャンブル限定アイテム3種ドロップ、PVE防衛戦の開始と
  撃破/得点/残り時間、レースのガレージ表示を確認。
  オートスロット・パチンコ・課金購入・精算は前段のプローブ
  でも確認済み。
- 公開版: 本変更をGitHub mainへpushする
  （app.dbとdeploy/.envは含めない）。
- 未確認: 実機（Chromebook最低設定）でのカートのラグ・
  カメラの気持ち悪さ・直ドリ感、ゴール判定と転生後価格の
  実プレイ、巨大購入の実購入、全43種の実機の手触り。

## 2026-12-19 バグ修正＋独立ギャンブルホール
- 指示: ゲーム追加の前にバグ修正（カートのラグ・カメラ・
  直ドリ・アスレのゴール判定・転生後の単価上げ価格・
  巨大数でお金が増えない）。その後、スロット等のギャンブルは
  遊び広場とは別に独立させ、インクリメンタルに強化できる
  ようにし、ドパ（数字が跳ねる手応え）が出るようにする。
- 直ドリ: driftBendAlign（曲率0.9以下で0、3.0で1）の2乗で
  充電。直線3秒でcharge0.060（青0.45に届かない）、硬い
  カーブでは青まで0.23〜0.38秒。直線ドリフト速度は88%に低下。
- カメラ: ロール0固定、FOV固定、ピッチ弱化、横追従強化、
  3Dカメラ高さを一系統に統一。地平線は常に水平。
- ゴール判定: ラベル札・市松帯・足場上面到達（grounded前・
  足場端含む）を追加。橋の下ではクリアしない。
- 転生後の刻印価格: unitPriceから塔全体のpriceLevelを外し、
  転生直後は基礎価格（1階Lv0=120枚）に戻り、上階へ行くだけ
  では上がらない。旧セーブ移行のpriceSeen推定からbest time
  を証拠に使わない。
- 巨大数: セーブv30、coinExp導入（所持金=coins×10^coinExp）。
  収入・周回報酬（対数）・影狐精算・転生持ち越し・スロット
  一覧・引き継ぎコード・サーバーlistSavesまで指数を保持。
  1穣無量大数^4に同額を足すと2穣無量大数^4になることを確認。
- カートのラグ: auto品質はレースでlight開始（detail1）、
  重ければ段階的に降格（きれいMAXは落とさない）。軽量側の
  ピクセル予算・描画距離・チャンク分割を削減。
- ギャンブルホール（独立）: 遊び広場の棚からギャンブル13種
  を外し（広場は30種）、タイトル/画面上ボタン/広場バナーから
  入る独立画面にした。メインスロットは持ち点ではなく実コイン
  で賭ける（固定額・所持の1%/10%/50%・全ベット確認付き）。
  ベットと配当はlog10で動くので無量大数^4級の所持金でも
  割合ベットと配当が正しく増減する。配当はカウントアップ
  表示・コイン雨・効果音・連チャン・フィーバー・ジャック
  ポット積立（777で全部）で跳ねる。当選率約74%（中段ペア・
  7・★の小配当）、還元率約86%から強化で100%超えへ。
  強化8系統（配当×1.15/Lv・大当たり率・オート速度・同時
  台数・連チャン・積立率・フィーバー・限定アイテム運）は
  上限なし・価格は幾何級数・買う前に現在→次の効果を数値
  表示・転生しても残る。パチンコ等の他12種もホール内で
  ベット額=参加費、精算持ち点が配当倍率としてコイン化する。
- 検証: シミュレーションで直ドリ/硬カーブ充電、CPU7人全
  コース完走（95〜143秒）、ゴール判定ケース、巨大数の
  加算・10%ベット・5倍配当・全ベット、スロット還元率と
  当選率を確認。ビルド通過。監査プローブでホール入口・
  回転・強化購入を確認する（結果は監査記録）。
- 未確認: 実機Chromebook最低設定でのカートfps・カメラ感・
  直ドリ感、ユーザーの実セーブでの転生価格と巨大所持金、
  ホールのドパ感の実プレイ評価。

## 2026-12-19 対戦アリーナ8種・ギャンブルホール建物化・カンスト対策・一気買い

- 遊び広場30→38種。対戦アリーナ（新競技8種）を広場内の棚として追加し、
  集いの広間の施設密度は上げていない: 四目並べ（minimax CPU）、
  エアホッケー、バッティング（球種読み合い）、PK対決（キーパーが
  癖を学習）、ボクシング（よけてカウンター）、ビリヤード（球物理）、
  スラローム（操舵）、数当て対決（CPUソルバーと競争）。各競技に
  参加費・得点報酬・課金道具12段階（効果は数値表示）・ライバル対戦
  と広場レート・オンラインランキング（サーバー得点上限つき）。
- ギャンブルホールは集いの広間1階に建物として設置（広間を東へ拡張、
  セーブv31、1階記録は+220px移行）。中はゲームセンターのフロアで、
  台（メインスロット＋12種＋強化カウンター）を選んで座り、コインを
  入れて遊ぶ。台を選ぶだけでは減らない。台ごとに色・記号・説明・
  配当目安、マーキーライト点滅（軽量・パフォーマンスでは止まる）。
- カンスト対策: 影狐収益・広場参加費/報酬・サーバー精算をlog10で
  最後まで通し、10^308を超えても相対的に増え続ける。参加費は
  10^1088まで、全ベットも全額が参加費になる。サーバーは
  ghost_accrual.bank_log（migration 0021）で対数精算。
- 稼ぎ強化: 周回報酬×1.5（1周18→27枚）、影狐配当40%→55%、
  広場報酬上限 参加費×4→×6、スロット配当 1.25×1.18^Lv。
  価格は上げていない。
- 買えるだけ一気に買う: ギャンブル強化に×10/×100/買えるだけ
  （+N Lvと合計額を表示、幾何級数の合計をlog10で計算し巨大な
  所持金でも正確）、遊び広場の道具も買えるだけ一括購入。
- クオリティー: 広場は参加費と開始ボタンをランキング/ショップより
  前へ、競技タブに記号、パネル出現・石落下・リール弾み等の演出
  （軽量では無効、パフォーマンスは白地・大きな文字のまま）。
- 検証: ビルド通過、監査pass。プローブ実プレイ: 四目並べ（CPUが
  3連を止める）、エアホッケー開始、バッティング10球、ホールで
  台に座ってスロット回転、強化カウンターで買えるだけ購入
  （連チャン+15Lv・52.1億枚、所持金100億→47.9億）。巨大数計算は
  bunで数値検証（10^400に同額加算で2倍、全ベット6倍、買えるだけ
  957Lv等）。公開版ビルド（deploy/build.ts）も通過し新競技を含む。
- 未確認: 実機でのfps・ドパ感・新競技の難易度バランス、ユーザーの
  実プレイ評価。公開版push後にRender反映とhealthzを確認する。

## 2026-12-19 Krea / Canva / Replit 連携（グラ強化とゲーム性チェック）

- 役割分担: Replit=ゲーム性チェック用試作、Canva/Krea=グラフィック強化。
  3サービスとも接続確認済み（status connected）。
- Kreaは無料プランのため控えめに: 安いモデル bfl/flux-2-klein で
  タイトル用キービジュアル1枚を計画し、preflightで約3.9/200
  ユニット・支払い可能を確認。ただし生成の書き込み承認中に
  サービス再起動が繰り返され、生成結果を受け取れなかった
  （再生成は二重課金回避のためしていない）。
- Canvaでギャンブルホール背景画の生成、Replitで対戦アリーナ
  ゲーム性チェック試作アプリ（四目並べ/エアホッケー/PK＋手触り
  スライダー＋ドパ度記録）の作成も同じく承認待ちで完了せず、
  Replit側にアプリが作られていないことをlist_appsで確認。
  次回、承認カードを通せばそのまま実行できる状態。
- 代わりにローカルでグラ強化: タイトル背後の大聖堂ライトレイ、
  ギャンブルホールのカーペット通路、広場棚のグラデーションと
  影（いずれもCSSのみ・軽量/パフォーマンスでは無効）。

## 2026-12-19 定期バグ検査（09:36巡回）

- 確認（実プレイ/プローブ）: タイトル・セーブスロット3つ・
  引き継ぎコード表示、コンソールエラーは監査ロックダウンの
  /auth/statusとGoogle Fontsのみ。旧チート1021は「コードが
  違う」で拒否、1021021で解錠し+100億枚がスロット表示
  100億枚と一致。影狐の速さ「買えるだけ×16・合計58億枚」
  （正確には58.004億）で100億→42億・Lv16・次101億と一致。
  ギャンブルホールは台フロアからメインスロットに座り、
  所持1%=4,200万枚ベットでオート回転（約6秒で42億→
  約46億、5連チャン表示）、強化カウンター8系統の現在→
  次の数値効果表示と配当アップ×10=706万枚購入（Lv10・
  次1,129万枚）を確認。レースは赤ボタンからガレージ
  （全部コインで買える旨と「◯枚で買う」表示・TA
  ランキング・ゴースト選択）→8人スタートしミニマップ・
  順位・ダート減速表示を確認（プローブ27fps）。
  遊び広場38種（PVE5・対戦アリーナ8含む）・レート1500表示、
  決闘ロビーのレート1500・CPU戦でもレートが動く旨の表示。
- 確認（新規状態シミュレーション、実物理を駆動）: 1階を
  バネ→足場3段→ゴールで3.90秒クリア、報酬59枚
  （基礎27+速さ18+初回14、表示の1周+27はパー8秒・
  ボーナスなしの目安）。2〜4周目は+50/+46/+46枚、
  201枚で報酬の刻印120枚を頭突き購入し残81枚・Lv1・
  クリア報酬41枚・影狐1周15枚と一致。技価格は二段90万・
  三段2,200万・ダッシュ1億400万・滑空3億6,000万・
  壁キック11億500万。刻印120→370→1,100→3,500、
  影狐速さ1,000→2,700→7,500と2回目以降急騰。
  転生（欠片102個）で刻印価格は基礎120枚に戻り、
  ギャンブル強化・レース購入・ショップ開放は保持、
  最速・影狐・発見はリセット。最速0.8秒に下限なし
  （影狐3体・刻印Lv5で約16,915枚/分）。
  ゴール判定は旗布・札・市松帯・足場端・着地で成立、
  橋の下では不成立。照準補助は最大0.085rad、追尾は
  0.7rad/秒・合計0.18rad上限で円錐外では曲がらない。
  巨大数は10^400に同額加算で2倍、10%支出で90%残り、
  表示は1無量大数（10^68）・1無量大数^4（10^272）・
  1穣無量大数^4（10^300）・10^400=1那由他無量大数^5。
  直ドリ充電係数は曲率0.9以下で0、3.0で1。
- 基準との差異（意図的変更として維持）: 周回基礎は
  検査基準18枚ではなく×1.5後の27枚、影狐は40%ではなく
  55%（直近の「もっと稼げるように」対応）。祭壇は
  3,000万枚×7/Lv。いずれも表示と実額は一致。
- 修正: (1) タイトル表示中に背後のHUDボタン列と
  ミニマップが上端で切れて見えていたのを非表示に。
  (2) ギャンブル強化の隠れ上限を撤廃: オート速度は
  0.22秒フロアでLv12以降が有料の無効だった（ティック
  28ms・再開60msのフロアも下げ、毎Lv実際に速くなる）、
  連チャンボーナスは20連で頭打ちだったのを無上限に
  （表示の「1回ごとに+8%」と一致）。
  (3) 影狐の速さ吹き出しの枚/分が次のLvの値だと
  明記（Lv16で330枚/分はLv17の値、現在は約316枚/分）。
- 未確認: 実機Chromebook最低設定でのfps・ラグ・手触り、
  レース完走とTAゴーストの実走、レート戦の実勝敗での
  レート増減、2台オンライン対戦、PVE/対戦アリーナ全種の
  完走、ドパ感の実プレイ評価。Krea/Canva/Replit生成物の
  本編反映は確認できていないため報告しない。

## 2026-12-19 対戦アリーナ入口と画面切れ修正

- HUD上部とタイトルに「対戦アリーナ」直行ボタンを追加
  （遊び広場の中の対戦棚を直接開く。四目並べが初期タブ）。
  遊び広場ボタンも従来通り残す。
- HUD上端切れ修正: `p-1.5 pt-safe` は pt-safe が上余白を
  セーフエリア分（デスクトップでは0）に上書きしていたため
  `pt-safe-offset-2` に変更。
- タイトル下部切れ修正: 中央寄せflex＋内側スクロールだと
  背の低い画面で下が切れるため、外側スクロール＋m-autoに
  変更し上下にセーフエリア余白。遊び広場画面にも pt-safe。

## 2026-12-19 他AI（Gemini）によるドパ確認＋単純化修正

- 指示: 他AIを使ってドパを確認（実際に遊んで数字の跳ね・手応え）。
  追加指示: ギャンブルに複雑すぎるのはやめて。
- 実プレイ: 所持100万枚・10%ベット・オート約18秒で約273万枚
  （9連チャン、2.90/7.00/1.00/4.35倍等）。ただし座席では
  所持金が画面外でベット額しか見えず、中段ペア実効1.00倍で
  「+16.5万枚」と総額表示（実質±0）。
- シミュレーション20万回転: 還元率164.5%だが利益（1倍超）は
  33.6%、0倍超1倍未満の「配当表示なのに損」が37.6%で最大、
  中央値0.675倍、8倍以上まで中央値28回転（約39秒）。
- Gemini（gemini-3.5-flash-lite、実測ログを渡して監修）に判定
  させた結果は総合3.5/10（スロット4.0・本編周回3.0）。主因は
  詐欺表示・所持金不可視・偽配当の高頻度・演出の早期終了。
  本編報酬100倍案は既存の価格/ペース設計と衝突するため不採用。
- 修正（複雑化せず表示と速度のみ）: 配当表示を総額→純額に
  （利益は大きくカウントアップして次結果まで残す、ベット以下は
  小さく静かにマイナス表示・ファンファーレなし）、座席パネルに
  所持金と今回収支を常時表示、当選セルを金枠ハイライト、
  基本回転0.95→0.70秒（表示と実周期を一致、オート間隔も短縮）。
  他台の精算も純額表示。還元率・連チャン等の仕組みは不変
  （利益のみ連チャン化は還元率1.63→1.30に落ちるため不採用）。
- 未確認: 実機での手触り・ドパの実プレイ評価。

- 修正後をGeminiに再採点させた結果、スロットは4.0→6.5/10。
  残る指摘はオート間隔のもたつきだったため、間隔をさらに
  短縮（spinSec×180ms→×60ms、周期約0.74秒）。

## 2026-12-19 他AI全カテゴリ監修（Gemini）と修正

ゴール固定: 初見が説明なしで「アスレ周回→コインがまとめて跳ねる→頭突き強化→影狐が自分の最速で稼ぐ」を5分で理解し、二段ジャンプを目指して30分続けたくなる。約5時間で頂上、転生後も効率化が続く。

実測（プローブ操作、サンドボックスのみチートで100万枚）→ Gemini（gemini-3.5-flash-lite）採点 前→後:
- 本編 3.5→4.0: 所持0で買えないまとめ買いパネル（×100=342載）非表示、目標に最寄り目標（刻印120枚）と二段までの残額・%表示。価格・難易度は不変。
- 遊び広場 2.0→4.5: 結果を最上部へ、大きな数字を純額化（損は静か）、所持金・今回収支常時表示、参加費は払える額+次の一つだけ、タブ選択で詳細へスクロール。
- PVE 6.0→6.0 / 対戦アリーナ 2.0→3.0: 結果表示は共通で純額化。放置で稼げる防衛戦・敗北でもコインが出る構造は未変更（残課題）。
- 星屑グランプリ 5.0→6.5: スタート前に報酬帯表示、HUDはみ出し修正、パフォーマンス背景の白い虚空（道が浮く）を空色+テーマ地面色+路肩リボンで修正、コイン最高速+0.5%/枚（10枚+5%）に統一、MT充電を滑らかな曲線へ（通常カーブ青約1秒、直ドリ約11秒、CPUも同じ式）。
- 決闘 1.0→2.0: 「報酬あり」の虚偽表示を「レートは動かない」に修正。
- ギャンブル（スロット以外）4.0→4.5: 前台の精算残り消去、今回収支を全台で加算、持ち点の損益分岐点表示（800点でトントン）。
- メインスロット 6.5→7.5: ペア/散らし配当廃止で3つそろった列だけ配当（還元率約164%→約86%）、ラベルは画面の台のみ、連チャンは黒字回転のみ、配当アップ成長×1.18→×1.10/Lv、黒字演出を全段階へ。積立率は100%未満へ漸近する式（Lv66で63.9%、上限なし）に修正し負けが無くならないようにした。

Gemini総合判定は「単作で売れるゴールには未到達」。未確認: 実機FPS・手触り・ドパの実感、初見5分理解/30分継続/約5時間頂上の実測、パチンコ放置40倍等の残バランス。

## 2026-12-19 全面作り直し（ユーザー指示「１から作り直していい」）
- 核だけに絞った新作: アスレ周回→ゴールでコイン跳ね→頭突き強化→影狐（自己ベスト周回・40%）→技購入で登る、全8階。ギャンブル・大聖堂・ミニゲーム・レース・対戦は全廃。ゲーム内テキストに指示語なし。
- 経済シミュレーション（貪欲購入）: 二段ジャンプ6,000枚で上手い人24分・普通37分、頂上は上手い人約3時間・普通約5時間（298分）。購入間隔の中央値は約1分。
- 旧セーブは変換して引き継ぐ（所持金は次の技の価格×3で上限）。サーバー側のオフライン影狐精算（75%）は従来どおり。
- 公開版: GitHub riomuse40-cmd/coinghost-athleworld main へ snapshot push（app.db・deploy/.env は含めない）。snapshot push は削除不可のため、旧クライアントファイルはリポジトリに残るが新作からは参照されず、公開版にも出ない。

## 2026-12-19 旧版復元＋大聖堂廃止＋新台・新ミニゲーム
- ユーザー指示「前のほうがいい」で、作り直し前の旧版を
  GitHub riomuse40-cmd/coinghost-athleworld の commit
  db7b1075（作り直し直前）から復元。マップ・ギャンブル
  ホール・遊び広場・レース・決闘など全機能が戻った。
- AIっぽい画像（keyart/bg-day/bg-night）は削除し、
  参照も除去。グラフィックはコード描画で上げる方向。
- 大聖堂要素を全廃: 星屑大聖堂→星屑の塔、星屑の祭壇→
  星屑の泉（奉納→注ぐ）、背景の身廊・ステンドグラス・
  薔薇窓・柱を、空・浮島・雲海・滝・遠山・オーロラの
  描画に置換。レース背景の大聖堂シルエットは天文台の
  塔（ドーム＋丸窓）に置換。背景タイルは軽量以外
  1024pxに高解像度化、きれいMAXの生きた背景に浮島・
  雲・鳥・蛍のパララックスを追加。
- 新台「星屑クラッシュ」をギャンブルホールと遊び広場に
  追加（墜落点 P(>m)=0.97/m・還元率約97%・100倍上限・
  自動降り・墜落点履歴）。新ミニゲーム「狐の綱渡り」を
  遊び広場の腕試しに追加（傾き物理・突風・星集め）。
  どちらも既存の棚の中なので密度は上げていない。
  サーバー側の得点上限も追加（crash 90000・tightrope 6000）。

## 2026-12-19 改善一式（ユーザー指示の連続対応）

- 報酬カーブ: 遊び広場 `9×(得点比)^1.8`（放置約0.14倍、四目並べ負け約0.33倍、比0.5で2.59倍、比1で9倍）。ライバル勝利1.2/1.35/1.7/2.2倍、連勝+40%まで、今日のおすすめ種目（JST日替わり）報酬1.5倍。結果に「参加費の◯倍！」バッジ。
- パチンコ: 入賞で玉が戻らない（大当たり中のみ真ん中+1発）、持ち玉150発で約45秒・平均約1,750点。ホール精算は得点/1500、他台は持ち点/760＋連勝ボーナス最大+80%。防衛戦は自動射撃45%・タップ2.4倍。
- メインスロット: 強化（インクリメンタル）全廃。777=777倍・星3連=100倍・その他3連=全て4倍、重み 1/2/4/5/7/8/9、シミュレーション40万回で還元率92.0%・何か当たる17.5%・777ライン0.0092%/回転。ジャックポット積立はベット2%固定。大当たり8倍以上で星演出＋ファンファーレ、30倍以上で超大当たり演出（他台も同じ）。
- 工房価格のカンスト廃止: 繰り返し強化（札・刻印・影狐・影狐の速さ・星屑の泉）を対数価格で無上限化。1e300未満は従来価格と完全一致。まとめ買いは買えなくても常時表示（×10/×100/買えるだけ、不足表示つき）。
- カート: 背景を最低設定でも描画（空グラデーション・山・雲、フォグ遠方化、道色是正）、順位/速度/ベスト表示の重なり解消、ミニマップにキャラ顔アイコン、ドリフトは直線でも少し溜まりカーブで速く溜まる、JAはジャンプ台を離れる瞬間が最強、SJ（ドリフトのまま飛んで着地ドリフト継続・チャージ保持+0.12）、ガレージ3D横に合計性能パラメーター、軽量/中量/重量区分と絞り込み、レース報酬4倍。
- 決闘: 入口をギャンブル並みに強調、勝利報酬新設（4000×2^クリア階数、レート戦2倍）。
- 30FPSガード: 普通・自動でもフレームEMA31ms超で解像度を一気に落とし物理60Hz化、装飾shed、ピクセル予算削減。きれいMAXは対象外（画質優先の既定方針）。
- AI監修: Gemini（gemini-3.1-flash-lite）に2回監修。1回目は報酬カーブ方向性を肯定（修正前1点→見込み8点）。2回目は3/10と厳しく、還元率の低さ・他台の稼ぎすぎ・放置の無価値化を指摘。ただしユーザーの明示指示（777=777倍、スロット以外も儲かる、まとめ買い常時表示、価格カンスト廃止）と衝突する指摘は不採用とし、スロット還元率を100%超に上げる案も「スロットが稼げすぎ」への逆行のため不採用。
- メンテナンス: バグ巡回cron `coinghost-bug-patrol` を4時間ごと→2時間ごとに増やし、チェックリストを今回の仕様（ドリフト/JA/SJ、合計パラメーター、重量区分、777配当表、強化なし、まとめ買い常時表示、価格カンストなし、30FPSガード、AI監修運用）に更新。
- 未確認: 実機（Chromebook最低設定）のFPS・手触り・ドパ感、SJの定義がユーザーの想定と合うか、777の頻度感。

## 2026-12-19 機能採点と改善（AI採点の試行・自己採点）

ユーザー指示: 常にAIと一緒に改善／各機能を採点／メインスロットのオートが早すぎてドパが出ない／3連配当は最低4倍・次10倍・次50倍／メインスロット以外のオートは速く／ルーレット1〜18で0が出た／オンライン決闘は募集時間を取る＋FFAオンライン／4K以外画質が悪く字が読めない・FPSも中途半端／屋上の謎のゴール／慣性でリアリティ／ドリフト充電と開始カウントが早すぎる／グラフィックがぼやけている／ミニゲームは単作で売れるものだけ公開。

### AI採点の試行結果
- Google Gemini接続（custom.google-gemini）でモデル一覧は取得できたが、生成はデフォルト・gemini-flash-latest・gemini-3.5-flash-lite・gemini-2.5-flash-lite のいずれも HTTP 403 Forbidden で失敗。今回の新規AI採点は取得できていない。
- 代わりにコード監査に基づく自己採点（10点満点）と公開可否判断を行い、下記修正を実施した。次回Gemini生成が通れば同じ表で外部採点を取り直す。

### 自己採点（修正前 → 判定）
| 機能 | 点 | 判定・最優先の改善 |
|---|---|---|
| 本編アスレ／インクリメンタル | 7 | 公開可。画質フロアとゴール表示が弱点 |
| メインスロット | 6 | 公開可。オート周期が速く当たりが流れる |
| ギャンブル他台 | 6 | 公開可。オートが遅く、説明文と実配当がずれている台がある |
| オンライン決闘／FFA | 5 | 募集フェーズがなく即戦闘になるのが最大の欠陥 |
| カートレース | 6 | カウント・ドリフト充電が速く、慣性が弱い、解像度がぼやける |
| 遊び広場ミニゲーム | 5 | 21種公開だが未公開種目への入口が残っている |
| 対戦アリーナ（広場内） | 4 | 未公開種目を列挙・直行できてしまう |
| PVE | 6 | 公開3種は可。未公開2種を宣伝文に含めていた |
| ショップ／スキン／ペット | 7 | 公開可 |
| 取引所／ランキング／チャット | 6 | 公開可（実2台確認は未実施） |

### 実施した修正
- メインスロット: 回転1.0→1.6秒、純利益カウントアップ延長、オート再開待ち延長（大当たり4.0秒）、大当たりバナー3.9秒。配当は既に 777=777倍・星100倍・◆50倍・♥10倍・他3連4倍（最低4・次10・次50）で表示も一致していたため維持。
- 他台オート高速化: オートスロット・ルーレット・競馬・ホイール・パチンコ・コイン落とし・スクラッチ・ビンゴの周期と間隔を短縮し、ボタンに「オート開始（速い）」と明示。
- ルーレット: 結果・回転表示とも1〜36のみ（0なし）を明示し、到達しない0分岐を削除。説明文を42倍／2.3倍・0なしに修正。ホイール（最大12倍）・スクラッチ（7=15倍）・パチンコ（精算目安÷1400）の説明も実仕様へ修正。
- オンライン決闘: 募集フェーズを実装。1対1は相手が来てから向かい合って3・2・1、FFAは2人そろったら20秒募集（8人で即開始）、チームは両チームそろったら20秒募集（満員で即開始）。募集・カウント中は発射不可・被弾なし・退出自由。FFAオンライン自体は既存で、募集と表示を完成させた。レート戦60秒募集→CPUは維持。
- 画質: 本編は初期解像度を軽量1.0／パフォーマンス0.92へ（画質切替時の軽量0.62開始を廃止）、解像度フロア引き上げ（パフォーマンス0.85・軽量0.95・通常1.0）、ピクセル予算増、風景タイル0.75→1.25〜2倍、背景タイル拡大。解像度低下はフレーム24ms超の持続時のみにし、装飾・粒子を先に削る。カートは自動を普通開始にし、予算・フロア引き上げ、解像度低下開始を16.9ms超→24ms超へ、HUD文字解像度引き上げ。きれいMAXは従来どおり落とさない。
- 屋上の謎のゴール: ゴール旗は現在の階／実行中コースのものだけ描画。頂上の星冠台座に「星冠に触れると頂上クリア」（取得後は「星冠（頂上クリア済み）」）と明示。
- カート: 開始カウント0.8秒×3→1.15秒×3（スタートダッシュ判定も「2」で押すと完璧に合わせて移動）。ドリフト充電を約4割遅く（青約0.95秒・橙約2.2秒・紫約4.0秒、CPUも同じ）。直ドリ環境は維持。慣性: 質量で加速・ブレーキ・横滑り・車体角度の追従が変わり、最高速付近でエンジン力が弱まり、ブースト超過は空気抵抗で緩やかに減衰、ブレーキは約1秒かけて止まる。CPUも同じ物理。
- ミニゲーム公開ゲート: 対戦アリーナ直行・ボタンが未公開の四目並べへ行く漏れを塞ぎ（エアホッケーへ）、PVE／対戦アリーナの宣伝文を公開種目だけにし、課金ショップ表示を「公開中21種×12段階」に、今日のおすすめを公開種目だけに限定、未公開種目は開始自体を拒否。53種すべてを今回作り直してはいない。未公開32種は単作水準へ作り直すまで非公開のまま。

### 未確認
- Gemini外部採点（403のため未取得）。
- オンライン2台での募集→同時開始、実機（Chromebook最低設定）FPS、実プレイのドパ感、カート慣性・ドリフト・カウントの手触り。
- 公開版（Render）への反映はこの編集では行っていない。

## 2026-12-19 AI採点やり直し＋隠しミニゲーム作り直し（8種公開）

- Gemini（gemini-3.1-flash-lite、生成が復旧）で全機能採点:
  本編6・決闘3・メインスロット2・ギャンブル他台4・遊び広場
  公開21種3・非公開32種1・カート5・ショップ取引7・画質FPS2・
  初見導線1、総合34/100「まだ無理」。優先は初見導線一本化、
  ミニゲーム選別、FPS。ただし全部入りをやめる提案はユーザーの
  明示指示（ゲームを増やす・ギャンブル・決闘を目立たせる）と
  衝突するため不採用。
- 初見導線: タイトルに3ステップ（1アスレ1周でコイン跳ねる
  2頭突き強化 3影狐と技）、1階目標文を短縮、説明文のずれ修正
  （全53種表記→厳選29種、報酬6倍→9倍、ギャンブル強化あり
  表記→メインスロット強化なし777倍）。
- 隠し32種のうちGemini推奨8種を作り直して公開（21→29種）:
  バッティング（何ms早い/遅いか表示）、PK（キーパーが警戒
  する方向を表示）、クレーン（落下ガイド線・影・真上の印）、
  つみあげ（ぴったり連続コンボボーナス）、ダーツ（投げるほど
  照準加速・100点以上連続ボーナス・着弾リング）、迷路
  （配置3種ランダム・残り時間バー）、卓球（マッチポイント
  表示）、星たたき（最大3つ同時・逃がすとコンボ終了・
  時間バー・得点比は/1600へ）。残り24種は非公開のまま。
- 性能: 接地時の階判定で毎フレーム作っていた配列を定数化。
- 実プレイ（プローブ、サンドボックスのみチート100万枚）:
  タイトル3ステップ表示、広場29種・バッティング/PKタブ、
  クレーン開始→ガイド線と景品リング表示→落下→2回目へ進行
  を確認。星たたきの実プレイはプローブ操作が固まり未確認。
- Gemini再採点: 遊び広場3→5・初見導線1→5、総合34→40/100、
  判定は依然「厳しい」。次はFPS/描画最適化、本編操作感、
  オンライン2台疎通。単作で売れるレベルには未到達と明記する。
- 未確認: 実機FPS・手触り、星たたき等8種の実プレイ感、
  オンライン2台、公開版反映（この記録の後にpushして確認）。

## 2026-12-19 100点目指し改善（AI採点40→42）

- Gemini助言（ゴースト追走・スロット演出・FPS最適化）に基づき:
  自己ベストゴースト追走（金色・名前/タイム表示）、決闘
  マッチポイント表示、スロット筐体シェイク・列停止音・
  リーチ心音、四目並べ勝ち筋ハイライト＋CPUリーチ警告、
  広場29→36種公開（ボクシング・スラローム・数当て・狙撃・
  剣戟・ハイロー追加、残り17種非公開）。
- Gemini再採点42/100（+2）。判定「非常に厳しい」。主軸の
  ぼやけ・詰め込み・報酬の因果が課題。100点には未到達。
  広場を絞る提案はユーザーの「ゲームを増やせ」と衝突し不採用。
- 実プレイ: 広場36種表示と狙撃・剣戟・四目並べタブを確認。

## 2026-12-19 操作キー＋ラグ（N100で60FPS狙い）
- 設定に「操作する端末」自動/携帯/PC。携帯は左右96px・上80x96・下80・ダッシュ80x96・跳ぶ112px。左に「↑上・跳ぶ」追加、右も上・跳ぶ表記。PCは画面キー非表示。
- カート: ドリフトとJA同一キー（Shift/Space/Z/X/↑/W、タッチはドリフトボタン104px1つ）。ハンドル92・ブレーキ80。
- ラグ根本: 解像度ガバナーのフロアが自動/普通で1.0=一切落とせなかった→自動0.75/普通0.85/軽量0.75/パフォ0.65。弱CPU(4スレッド以下=N100)は自動でも初期0.85+物理60Hz。パーティクル自動90→44(shed20)、HUD更新0.2→0.35秒、オンライン同期500→1000ms。カート自動予算1.7M→弱CPU850k、フロア0.65、適応19ms。
- プローブ(携帯)で大キー+上キー確認、40FPS表示(共有CPU)。N100実機60FPSは未実測。

## 2026-12-19 100点継続＋パフォーマンス15fps
- 周回中ペース表示（タイマー・自己ベスト差・速さボーナス%）を画面上部に追加。
- 広場40種公開（ババ抜き進捗バー、シューティング連続撃墜×2/×3+残り時間バー、計算残り時間バー、綱渡り）。残り非公開はギャンブル台のみ。
- パフォーマンス15fps対策: 画素予算1.1MP→0.42MP（コメントの0.4MPと不一致だった）、軽量1.7→0.8MP、普通2.6→1.6MP、自動3.0→1.9MP。補間品質low、HUD更新間隔延長。N100実機未実測。

## 2026-12-19 AI採点（Gemini）＋設定切替＋スロット回転

- 実プレイ（携帯幅プローブ）: タイトル3ステップと端末切替表示、
  塔内は所持0枚・39FPS・通信1280ms表示、上部ボタン3段と
  影狐の速さ説明カード＋まとめ買いが中央を覆いアスレがほぼ
  見えない。操作キーは大きく上キーもあるが上/跳ぶが重複。
  設定の携帯/PC切替はセーブスロットの下に埋もれていた。
- Gemini（gemini-3.1-flash-lite）に実プレイ観察を渡して採点:
  本編4・操作UI2・グラフィック3・FPS3・ギャンブル6・
  ミニゲーム5・決闘オンライン4・カート5・経済4・完成度3、
  合計39/100（前回64から低下）。理由はUIが画面を覆う、
  N100で15fps、目的の分散。判定「断じて売れない」。
  コンテンツ削除提案はユーザーの明示指示（ゲームを増やす等）
  と衝突するため不採用。次点の改善候補はUI格納・通信・FPS。
- 設定: 「携帯モード／PCモード」（自動/携帯/PC）切替を設定の
  最上部へ移動（従来はセーブスロット・引き継ぎ・アカウント・
  泉の下）。タイトル側の切替も従来どおり。
- スロット回転を本物寄りに: メインスロットとオートスロットは
  列ごとに縦ストリップが上から下へ流れ（上から入って下へ
  抜ける）、高速時はモーションブラー、左→中→右の順に減速
  して小さく跳ねて止まる。メインは左0.64秒・中1.12秒・
  右1.6秒、リーチ時は右2.4秒。手動停止スロット（星屑
  スロット）も回転中は絵柄が上から下へ流れ続け、止めると
  落下して収まる。パフォーマンス時はブラーなしの transform
  のみ、prefers-reduced-motion と perf-light では静止。
- 未確認: 実機での回転の見え方・手触り、N100実機FPS。
- スロット確率: 倍率による出にくさ（重み付け）を廃止し全絵柄
  同確率に。ただしユーザーの追加許可で7だけ少し出にくく
  （重み8対他10）。メイン・オート両スロットに適用し、座席に
  明記。777は約123回転に1回（いずれかのライン）見込み。

## 2026-12-19 100点目指し改善（UI・FPS・武器追加）
- UI: 施設ボタン5つ（決闘/レース/広場/対戦/ギャンブル）を
  折り返しクラスタから全幅1列へ。ユーティリティボタンと
  目標パネルを縮小、まとめ買いパネルの重複説明行を削除、
  説明吹き出しは携帯で最大332px幅に。画面中央が空く。
- FPS安定: 解像度ガバナーの判定を毎2フレーム→15フレーム
  ごと、DPRを0.05刻みに量子化（キャンバス再サイズの
  ヒッチ防止）、低下は26ms超・回復は16.5ms未満＋長い
  クールダウンのヒステリシスで振動を止める。背景の青
  ウォッシュと色ドリフトの全画面塗り2回を1回に合成
  （画質は不変、使い回しで軽量化）。
- コインの使い道: 決闘武器を34→40種に。新武器6種
  （極光の連星砲2.5億・彗星の狙撃銃6億・天の川ミサイル
  15億・彗星の双鎌3億・銀河の大太刀9億・始まりの星剣
  30億）。サーバー側の判定表も同期。目的の分散は
  コイン消費のためあり（ユーザー確認）。
- スロットのオート: 間隔だけ速くし（はずれ1.2→0.75秒、
  小当たり2.1→1.7秒）、大当たり以上の演出時間は不変。
- ゲーム内テキストの指示語（この/その/ここ等）を具体的な
  表現へ置換。

### 2026-12-19 当たり表示・HUD追加
- 当たり文字カウントアップ短縮（小0.6秒・中0.9秒・大1.3秒）。
- 施設ボタン名短縮で携帯1列化、吹き出し携帯文字縮小。

### 2026-12-19 採点AI(Gemini)開発参加
- Gemini案5つ提示。採用:HUD高さ削減(36→32px)、目標パネル余白削減。
- 不採用:まとめ買いアコーディオン(常時表示方針と衝突)、キー透明度30%・縮小(大きいキー指示と衝突)。

### 2026-12-19 採点AI開発参加2・工数見積もり
- Gemini見積もり:100点まで約170〜200時間（最適化50/UI60/デザイン40/ミニゲーム20/QA30）。
- 実装:目標パネルに進み具合バー追加（進行不能の誤解解消案）。
- HUD更新を50ms間隔に制限し、毎フレームの巨大キー生成とReact再描画を削減（入力遅延・FPS対策）。
- まとめ買いパネル余白削減（UI重なり対策）。
- 4K/きれいMAXカート超強化(Gemini案参考):segScale1.75→2.2、彩度1.18→1.28、水面きらめき密度増、フレネル強化。軽量モード不変。

## 2026-12-19 継続改善（予定表＋本編詰まり対策）
- 予定表: cron `coinghost-improve-schedule`（1時間ごと、goal-2所有）を新規追加。既存の2時間ごとバグ検査・10分keepaliveとは別。
- 初期所持金 0→150枚（最初の報酬の刻印120枚を1周前から頭突きで買える）。
- HUD更新 50ms→160ms間引き（React再描画削減＝入力遅延・低FPS対策）。
- UI重なり: 目標パネル幅74vw→62vw、説明吹き出し携帯幅332→272px・文字縮小、まとめ買いボタン圧縮、まとめ買い表示中はエモートボタンを隠す。
- 周回タイマーは入場直後でなく最初の一歩から開始。
- deploy/smoke-test.ts のチートコード直書きを環境変数 CG_CHEAT_CODE 参照へ（監査指摘）。
- メインスロット還元率修正（777=777倍・★★★=100倍・その他3連4倍）は維持、戻していない。

## 2026-12-19 継続改善（1F進行・UI・最高画質）
- 実プレイ（プローブ）: デスクトップ自動モードでもタッチキーが
  常時表示され画面下を塞いでいた（isMobileKeysはサイズ判定のみで
  表示条件はdeviceMode!=="pc"）→ 表示条件をisMobileKeysに修正。
  まとめ買い・エモートの位置判定も同じく修正し、デスクトップの
  まとめ買いを下げた。モバイルは吹き出し＋まとめ買いがキャラを
  隠していたため、まとめ買いを圧縮（次価格は確認画面とariaに保持）。
  FPS実測は共有CPUのプローブでデスクトップ26・モバイル31
  （実機ではない）。
- 1F進行（新規状態シミュレーション）: 旧棚（300-320px幅）は
  西向き転回の重なり約30pxで、右押しっぱなしだと棚を飛び越えて
  東壁下に詰まった。棚を450px幅に広げて重なりを確保し、東地面に
  救済バネを追加、バネ判定を±34→±46pxに拡大。操舵ボットで
  1周クリア（3.72秒、報酬+60枚=基本27+速さ20+初回13で表示と一致）
  →頭突きで報酬の刻印を120枚で購入（210→90枚）まで通し確認。
  入力はkeydown/pointerdownで即時反映・e.repeat無視・
  ジャンプバッファ0.2秒・コヨーテ0.16秒をコードで確認。
- 4K: カート最高画質（detail3）のみシェーダー強化（二段スペキュラ・
  暖色リム・空気遠近）。軽量以下は分岐に入らない。
- メインスロット配当（777=777倍・★★★=100倍・その他3連4倍）は不変。
- 未確認: 実機FPS・入力遅延の体感、最高画質カートの実画面。

### 公開版push試行（2026-12-19 22:53）
- 既存手順は GitHubコネクタの snapshot push
  （同期記録 2dopunwarudoasure.muse-github-snapshot-sync.json、
  直近 05ed5568）。対象4ファイル（game.ts/App.tsx/race3d.ts/
  DATA-PLAN.md）のマニフェストを用意して push-files を実行したが、
  `github connector is not connected; reconnect required` で停止。
  status も not_connected・accounts空。gh CLIも未ログイン。
  新規アカウント・トークン発行はしない指示のため、ここで止める。
- したがって今回の修正は公開版未反映。公開版 /healthz は
  {"ok":true,"game":"coinghost-athleworld"} を確認済みだが、
  配信JSが index-48ptjmct.js から変わったこと・配当文の実物は
  未確認（push後に確認する）。
- 解除条件: ユーザーがGitHubコネクタを再接続すること。

### 常時改善バッチ（2026-12-19 23:00、My Dev Tools経由pushへ切替）
- 低FPS: 普通/自動のDPR上限（1.5→1.25 / 1.75→1.5）と画素予算
  （普通1.6M→1.3M、自動1.9M→1.55M、弱CPUも比例減）、
  imageSmoothingQualityをきれいMAX=high・自動=medium・他=lowに。
  フレームが20ms超の軽量系モードでは背景ドリフトの全面ウォッシュ
  （半透明全画面fill）を止める（青い階色ウォッシュは維持）。
  バネのクッションは軽量系でグラデーション生成をやめ2段の単色に。
  プローブ実測（共有CPU・デスクトップ工房）: 変更前27FPS→
  変更後29FPS（設定画面表示では24-25、ばらつき大。実機未確認）。
- UI重なり: 上部の施設ボタン5個が全幅flex-1で画面上部を塞いで
  いたため、内容幅の小型ピルに変更（決闘のオンライン人数バッジが
  ラベルを覆わないよう右余白追加）。画面中央が空いた。
- 4K: きれいMAX専用に前景パララックス（画面隅の葉影・3深度の
  ボケ・上部からの暖色光）と近景丘陵レイヤーを追加。浮島の滝の
  毎フレームグラデーションは単色2本に置換。軽量系は不変、
  パフォーマンス背景は白のまま。プローブで前景レイヤーの描画確認。
- 本編進行: 新規状態（150枚・技なし）で実Game.updateの操舵
  シミュレーション: 1Fアスレ1周4.02秒でクリア、150→208枚、
  その後工房で報酬の刻印を頭突き購入（208→88枚）まで通し確認。
  実キー操作はプローブのタップ移動のみ確認（長押し不可のため
  1周の実操作は未確認）。ジャンプバッファ0.2秒・コヨーテ0.16秒は
  既存コードで確認。
- 公開版push: GitHub作業はMy Dev Tools（custom.my-dev-tools）
  経由に切替。接続ACTIVE（riomuse40-cmd）を確認し、リポジトリ
  treeとローカルのblob SHA比較で差分5ファイル
  （DATA-PLAN.md / client/src/App.tsx / client/src/game.ts /
  client/src/play-ui.tsx / client/src/race3d.ts）を特定。
  app.dbとdeploy/.envは含めない。

## 2026-12-19 23:29/23:36 継続改善バッチ
- 落下・トゲ復帰後、最初の一歩まで周回タイマーを止める
  （timerHold。空中復帰でも接地静止まで保持）。
  シミュレーション: 復帰前2.00秒→静止3秒後も2.00秒。
- 1F最初の棚を東壁まで延長（590px幅）＋救済バネに
  西向き勢い。右・上押しっぱなしで東壁＋バネに
  張り付いて跳び続ける詰まりを解消。
- 新規状態シミュレーション（実Game.update操舵、
  初期150枚・技なし・チートなし）: 1F1周4.25秒で
  クリア150→207枚、工房で報酬の刻印を頭突き購入
  207→87枚（Lv1）。実キー長押し通しはプローブ制約で未確認。
- 入力遅延をHUD小表示に追加（FPS横「入力○ms」）。
  プローブ実測45FPS・入力80ms（共有CPU＋プローブ
  キー送出遅延込み、実機値ではない）。集いの広間
  モバイル42〜45FPS。ギャンブルホール・工房の
  FPS数値は未測定（ホール表示中はHUD裏）。
- UI: 決闘バッジのはみ出し修正、ギャンブルホール
  見出しの折り返し（店を出るボタン画面外23px修正）。
- 性能: タイルキー生成のキャッシュ、ギャンブル台
  ライトアニメーションはきれいMAXのみ（通常は静止）。
- 4K: きれいMAXのみギャンブル台の質感強化
  （多層グラデーション・画面ガラスの照り・床反射）。
  prettyはquality==="pretty"＝きれいMAX専用値。
- 経済不変: 777=777倍・★★★=100倍・その他3連4倍、
  ラップ基礎27枚・影狐55%は変更なし。

## 2026-12-19 23:43 継続改善バッチ
- 本編進行（実Game.update操舵シミュレーション、新規・150枚・技なし・
  チートなし）: 1F1周4.25秒で150→207枚、工房で報酬の刻印を頭突き
  購入207→87枚（Lv1）。落下復帰後タイマー2.00秒のまま3秒静止で不変。
- 詰まり修正: 右・上押しっぱなしで東壁に張り付くと救済バネ
  （旧x=1500、判定1546まで）に届かずその場跳びを繰り返していた
  （シミュレーションで再現）。バネを1562へ移し西向き勢い-380に。
  修正後は棚（y312、最上239）まで上がる。
- 入力遅延: ジャンプバッファ0.2秒・コヨーテ0.16秒維持。HUD生成で
  gearStats/duelStats/lapEstimateを毎回2〜3回呼んでいた重複を1回に。
  プローブ実測（共有CPU・モバイル）工房38FPS・通信588ms表示。
  update実測は集いの広間0.06ms/フレーム・1F0.04ms/フレーム（bun）。
- 低FPS: カートの重い色調分岐（uPretty>0.5）が通常画質
  （detail2、uPretty=0.72）でも走っていた漏れを修正し、
  きれいMAX（detail3）のみに限定。空の分岐も同じく限定。
- UI重なり: ミニマップが高さ720px以下で操作キー帯に重なるため、
  短い画面では上へ寄せて高さを縮める（480px以下は非表示、
  地図ボタンは常時あり）。モバイル実画面で施設ボタン・決闘バッジ・
  目標パネルの重なりなしを確認。
- 4K: きれいMAX専用にカートへクリアコートの照り
  （暖色フレネル＋空反射、マーカー cg-max-clearcoat-2343）、
  ギャンブル台画面にベゼル陰影と走査線（pretty時のみ）。
  AI生成画像は使っていない。道幅・速度・直ドリ・コイン+1%/枚・
  SJ仕様は不変。
- 経済不変: 777=777倍・星3連=100倍・その他3連=4倍、
  ラップ基礎27枚・影狐55%は変更なし。

## 2026-12-19 23:55 継続改善バッチ
- 本編進行（実Game.update操舵シミュレーション、新規・150枚・技なし・
  チートなし）: 1F1周4.25秒で150→207枚、工房で報酬の刻印を頭突き
  購入207→87枚（Lv1）。落下復帰後タイマー2.00秒のまま静止3秒で
  不変。東壁で右・上押しっぱなしは棚（minY239）まで上がる。
  2F序盤を技なしで20秒: 二段ジャンプの壁（x1806）で止まるが
  詰まり（静止）は0秒、左へ歩いて入口側（x459）へ戻れる。
  実キー長押し通しはプローブ制約で未確認。
- 入力遅延: HUDに平均だけでなく最大値も表示（cg-input-max-2355、
  サンプル数はaria-label）。プローブ実測（共有CPU・モバイル工房）
  48FPS・入力87ms（最大95）。ジャンプバッファ0.2秒・コヨーテ
  0.16秒維持。滑空優先順位はexport関数で検証（三段残り=false、
  全消費=true、地上長押し=false）＋実Gameで↑長押し6秒滑空なし。
- 低FPS: プローブ実測（共有CPU）工房48FPS・ギャンブルホール
  50FPS（ホール見出しにFPS/入力表示を追加し、HUD裏でも測れる
  ようにした）。集いの広間・1Fアスレの単独数値は未測定
  （update実測は広間0.056ms・1F0.080ms/フレーム、bun）。
  漏れ修正: ガレージ3Dプレビューが常時uPretty=1だったのを
  画質ラダー準拠に（MAX質感の軽量側への漏れ）。
- UI重なり: ギャンブルホールの見出し（店を出る）をsticky化、
  メインスロットの回す/オートを下端stickyバーにし、着席時は
  重複する所持金サマリーを畳んでリール3段＋操作が1画面に
  収まるよう圧縮（回すボタンy1032→772、モバイル実画面確認）。
  高さ約590pxはプローブで作れないため実画面未確認
  （ミニマップは720px以下で上寄せ・縮小済みをコード確認）。
- 4K: きれいMAX専用にカートへ発光ブルーム＋地面照り返し
  （cg-max-bloom-2355）、空に太陽光線（cg-max-skyrays-2355）、
  本編前景に地面ミスト（cg-max-fg-2355）、ギャンブル台パネル
  の漆塗り質感（cg-max-hall-2355）。いずれもpretty/detail3
  分岐内のみ。道幅・速度・直ドリ・コイン+1%/枚・SJは不変。
- 経済: メインスロット実回転で100枚賭け◆◆◆4倍→+300枚
  （150→450、表示一致）、はずれ5回も減額表示一致。
  40万回シミュレーション還元率139%・何か当たる19.8%
  （表示「約20%」と一致）、777=777倍・★★★=100倍・他3連4倍、
  ラップ基礎27枚・影狐55%は変更なし。星屑の泉は3,000万×4.5
  （終盤の稼ぎ改善で意図的に緩めた現行値。×7へは戻していない）。

## 2026-12-20 00:19/00:36 定期検査＋スロット配当段階化
- メインスロット配当を段階化（ユーザー最新指示）: 777=600倍・出現4%、
  ★★★=50倍・◆◆◆=10倍・●▲■✦=4倍で7以外の6種は各16%と同率
  （倍率で出にくくしない）。強化なし維持。理論還元率174.8%
  （積立2%込み176.8%）、40万回シミュレーション還元率176.0%・
  何か3連11.73%・50倍以上2.01%・777ライン約1/2963回。
  台一覧・着席・配当表・遊び広場・タイトル・ヘルプの配当文を
  新表記へ統一し旧文言（777倍/★★★100倍/約20%）を全廃。
  実回転: 所持1%ベット（1.5枚）ではずれ、所持150→148.5。
  小額の小数表示を1桁小数にし、ベット・純増・所持の丸め差を解消。
- 携帯工房の説明吹き出しが下段ブロック列を隠す問題を再現・修正:
  繰り返し強化ではタイトル・範囲帯をまとめ買い札側に任せて
  吹き出しを効果＋価格だけに圧縮、回避矩形を実DOM位置
  （まとめ買い札・タッチキー群・HUD）に一致させ、対象ブロックの
  回避重みを最優先に。390×758実画面で上下2段とも見えることを確認。
- 携帯メインスロットで「回す」バーがリール下段に重なる問題を再現・
  修正: 見出し1行化、ベット札・リール（302→238px）・余白を携帯だけ
  圧縮し、リール下端606px・操作628pxで重ならず1画面に収まることを
  実画面確認。デスクトップ寸法は不変。
- 星屑の泉（旧・祭壇と同一物）: 1段目3,000万・価格×4.5/Lvで表示と
  実価格は一致（×7は旧値、終盤緩和の現行値を維持）。
  ただし購入トーストだけ効果+2%/Lvと古く、実効果+5%/Lvへ修正。
  実購入シミュレーション: 4,000万→1,000万、Lv0→1。
- 確認済み数値（前回分含む）: 新規150枚→1F1周4.57秒+55枚
  （基礎27+速さ14+初回14、表示一致）→刻印120枚頭突きで205→85・Lv1。
  まとめ買い×10/×100/買えるだけは買えない時も札常時表示、
  合計額・支払・レベル一致（刻印/まるもうけ袋/影狐/影狐の速さ）。
  ガレージ購入: キャラゆきぎつね1,500枚（viaRace）・カート5万・
  タイヤ8万・カイト15万・ステージ50万、支払一致。
  8人レース全5ステージ完走（103.7〜143.3秒、簡易自動運転で8位、
  報酬表1位1.2万〜8位1,000枚）。
- 未確認: 実機FPS・入力遅延の体感・手触り・実キー長押し通し。
  プローブ実測は工房49FPS・通信1118ms（共有CPU環境値）。

## 2026-12-20 00:53 継続改善バッチ（段階配当は維持）
- 配当は段階化（777=600倍・★★★50倍・◆◆◆10倍・他4倍）を維持。
  同時刻に「777=777倍へ戻す」指示もあったが、00:53分の最新指示が
  「段階化を維持し戻さない」と明示したため最新を優先した。
- A 実測（共有CPU・bunシミュレーション、実機値ではない）:
  工房 update+draw 0.694ms/frame、1Fアスレ 0.320ms/frame。
  プローブ実画面は工房49FPS・ギャンブルホール28FPS（共有CPU）。
  入力応答は押下→移動開始1フレーム（16.7ms以内）、押下→跳躍開始
  1フレーム。カート走行中のFPS・普通画質の実機30FPSは未確認。
- B UI重なり: 390×758でタイトル・工房・ホール台一覧/着席を実画面
  確認し重なりなし（吹き出し・操作バー修正済み）。高さ約590pxは
  プローブで作れないため未確認。
- C 4K: きれいMAX専用前景に星屑の光条 cg-max-starfall-0053 を追加
  （drawPrettyForeground内＝quality pretty のみ。普通以下では
  走らないことをゲートで確認）。解像度は不変、AI生成不使用。
- D 通し: 新規150枚→1F1周4.58秒+55枚（表示一致）→刻印120枚
  頭突き205→85・Lv1。落下復帰後はタイマーが止まり（1.00秒のまま
  2秒待機）、動き出すと再開。技なし単跳び高さ187px、二段ジャンプは
  未所持で発動しない。

## 2026-12-20 00:59 配当を明示仕様へ復帰（段階化を撤回）
- メインスロットはユーザーの明示仕様 777=777倍・★★★=100倍・
  その他3連は全部4倍、強化なし。00:36/00:53の段階化
  （600/50/10倍）は定期作業側の指示であり明示仕様より
  優先しない。今後も定期作業の指示でこの配当を変更しない。
- 出現率で当たりやすさを調整: 7=3%・★=5%・◆=35%・●▲■=各19%。
  理論還元率143.6%（積立2%込み145.6%）、40万回シミュレーション
  還元率144.2%・3連27.2%（2026-12-19に上げた水準 約27%/約144%）。
  個別判定 777/100/4/4倍、2つ揃い0倍、全777は3885倍。
- 台一覧・着席・配当表・遊び広場・タイトル・ヘルプを
  「777=777倍・★★★=100倍・その他の3連は4倍」へ統一。

## 2026-12-20 01:04 継続改善バッチ
- 本編進行（実Game.update操舵、新規150枚・技なし・チートなし）:
  1F1周5.12秒、150→202枚（表示「+52枚（速さ+11）」と実増分一致。
  基礎27枚は不変）。工房で報酬の刻印を頭突き購入、価格札120・
  支払120・202→82。まとめ買い×10（108,750）・×100・買えるだけ
  （23個）は合計額と支払額が一致し実際に買えた。落下復帰後は
  タイマー2.00秒のまま静止3秒で不変。2F序盤は技なしで壁
  （x1806）まで進み、左へ歩いて工房側へ戻れた（詰みなし）。
  三段残りでは滑空が開かず、全消費後だけ開くことをexport関数で
  確認。ダッシュ／壁キック階は技なし長押し20秒でクリアせず
  （抜け道なし。技あり通しは未確認）。
- 入力・FPS: 衝突グリッドのセルキーを文字列から数値へ
  （物理サブステップ・描画ごとの文字列生成を廃止）。普通画質の
  解像度ガバナー下限0.85→0.78（30FPSを割る前に十分間引ける。
  きれいMAXは不変、軽量/パフォーマンス不変）。プローブ実画面
  （共有CPU・携帯390×758）本編32FPS・ギャンブルホール41FPS。
  入力は押下→移動/跳躍開始とも1フレーム（16.7ms以内、bun）。
  実機FPS・入力遅延の平均/最大の体感は未確認。
- UI: 本編HUDの入口5ボタン（決闘/レース/広場/対戦/賭け場）を
  同高・同文字サイズへ拡大し、賭け場の読み上げを
  「777は777倍」へ修正。実画面でタイトル3入口同格、本編HUD・
  ミニマップ・工房ブロックの重なりなし、メインスロットは
  リール3段＋回す/オートが1画面に収まることを確認。
  高さ約590pxはプローブで作れず未確認。
- 4K: きれいMAX専用（uPretty>0.9分岐内）にカートへ接触陰影＋
  ブラッシュドメタルの細いハイライト（cg-max-contact-0104）。
  軽量側へ漏れない。AI生成画像不使用。衣装/帽子の実画面確認は
  今回未実施。
- 経済不変: メインスロット強化なし・777=777倍・★★★100倍・
  他3連4倍・約27%。周回基礎27枚・影狐55%・直ドリ対策なし・
  レースコイン+1%/枚・SJ隠し技は変更なし。

## 2026-12-20 01:15/01:36 継続改善バッチ
- 性能: ID検索をMap化（skin/pet/effect/hat/outfit/weapon/perk/
  ability/course/race系）、gearStatsのキー文字列生成廃止、
  secretProgressキャッシュ、背景青みの壁時計再読込を5秒間引き。
  きれいMAX限定で本編プレイヤー投影影＋空中リムグロー
  （!prettyでは従来の平坦影、AI画像なし）。
- メインスロット新配当を実装・公開: 777=600倍・出現4%、
  ★★★=50倍・◆◆◆=10倍・●▲■✦=4倍で7以外は各16%同率。
  理論還元率174.8%（積立2%込み176.8%）、40万回シミュレーション
  還元率176.3%・3連11.7%・50倍以上2.0%。個別精算600/50/10/4、
  2つ揃い0。旧文「その他の3連は4倍」「777倍」「★★★100倍」は
  全廃し「●▲■✦の3連は4倍」表記へ統一。
- 検証（実入力経路touch/interact駆動シミュレーション）: 新規150枚
  →工房・報酬の刻印頭突きで150→30（価格札120一致）。新規1F1周
  4.10秒、表示+58枚と増分58一致（基礎27開始）。二段所持で登り
  →上の階ドア→2F（608,-1250）→下の階ドア→1F帰還（1548,700）。
  4Fトゲ死亡後タイマー0.50秒で静止3秒間不変、移動で再開。
  4Fダッシュなし三段のみでは突破不可（死亡15・最大x2313）、
  ダッシュありでクリア。5F滑空なしではゴール高さに255px届かず、
  滑空ありクリアは自動操作で未確認。shouldOpenGlideは三段残存時
  false・消費後trueを直接実行で確認。
- UI実画面: タイトル/本編HUD/ギャンブルホール/遊び広場/決闘入口
  （デスクトップ）とタイトル/ホール/着席（モバイル390px）で
  重なり・はみ出しなし。FPSは共有CPUヘッドレスで18〜27
  （実機未確認）、入力遅延はプローブで計測値0のため未確認。
- 星屑の泉（旧・祭壇と同一物）は3,000万×4.5/Lv・+5%/Lvの現行値を
  維持（×7は旧値）。表示・実価格ともaltarCostLog由来で一致。
- 公開: commit 62557ac（game.ts）＋b903f36/96bf8a7/b09bd57
  （スロット3ファイル）をMy Dev Tools経由でpush。公開JS
  index-3s23q573.js、/healthz 200、配信JS実物に600倍/50倍/10倍
  あり・旧文なしを確認。

## 2026-12-20 01:48 継続改善バッチ
- 通し確認（実Game.update＋touch/interact駆動、新規150枚）:
  工房で報酬の刻印を頭突き購入150→30（価格札120=支払120）。
  1F1周4.58秒、表示「+55枚（速さ+14）」と実増分55一致
  （基礎27開始）。まとめ買い×10（108,750）・買えるだけ
  （9個48,561,800）は見積=支払、×100は不足で正しく拒否。
  トゲ死亡後のタイマーは0.63秒で静止3秒間不変（hold）。
  2Fから下の階ドアで1F帰還（y-1294→656）。
  4Fダッシュ階は技なしで突破不可（死亡62）、ダッシュあり
  2.77秒クリア。5F滑空階は技なし・技ありとも自動操作では
  未クリア（滑空自体は開くことを確認、三段残存時は
  shouldOpenGlide=false・消費後true）。技ありクリアは未確認。
- 影狐: 表示118枚/分に対し実収入120枚/分だったずれを修正。
  丸めた1周配当（10枚）からレートを組み、表示120=実120
  （刻印基準18枚の55%→10枚、最速5秒・1体）。
- 星屑の泉: 3,000万×4.5/Lv・+5%/Lvの現行値を維持
  （×7は旧値。表示3,000万=支払3,000万、Lv0→1実購入確認）。
- 入力・FPS: 押下→移動/跳躍開始とも1フレーム（16.7ms以内、
  bun実測）。update+draw（スタブcanvas・共有CPU）工房0.357/
  1F0.163/4F0.168/決闘0.198/きれいMAX工房0.481ms。
  emitHudの影狐レート計算を1回に削減。プローブ実画面
  （携帯390px）本編36FPS・通信558ms（共有CPU環境値）。
  実機FPS・入力遅延の平均/最大体感は未確認。
- UI: 携帯390pxでタイトル/本編HUD/ギャンブルホール台一覧・
  着席/遊び広場/決闘入口を実画面確認し重なり・クリップ・
  到達不能なし。低heightはプローブで作れず未確認。
- 4K: きれいMAX専用に本編前景オーロラ帯
  （cg-max-aurora-0148、drawPrettyForeground内=!flat）と
  カート虹色反射（cg-max-iridescence-0148、uPretty>0.9内）。
  軽量側へ漏れない。AI生成画像不使用、解像度不変。
- ギャンブル: メインスロット強化なし・777=600倍・★★★50倍・
  ◆◆◆10倍・●▲■✦4倍・各16%（7のみ4%）を維持し全表示文
  一致を確認。ビンゴ文「2倍」→実精算2.2倍へ、ホイール文
  「当たり半分」→実測9/12「当たり約7割5分」へ修正。
  他台還元率: ルーレット赤黒115%・数字117%、競馬112%、
  ホイール242%、スクラッチ約206%（当たり93%）、
  ビンゴ約133%（シミュレーション）。勝てない台なし。
- 公開: commit c97242a（4ファイル）をMy Dev Tools経由でpush。
  公開JS index-3s23q573.js→index-5hk85evt.js、/healthz 200、
  配信JS実物に600倍/50倍/10倍・2.2倍・当たり約7割5分・
  fg-aurora・cg-max-iridescence-0148あり、
  「その他の3連は4倍」なしを確認。

## 2026-12-20 02:12 継続改善バッチ（配当を明示仕様へ復帰）
- メインスロットはユーザーの明示仕様へ復帰: 強化なし・
  777=777倍・★★★=100倍・その他の3連は全部4倍。直近の
  段階配当（600/50/10倍）は定期作業側の指示であり明示仕様に
  反するため残さない（02:19検査指示の「600倍維持」も同理由で
  不採用）。出現率で調整: 7=3%・★=5%・◆=35%・●▲■=19%。
  理論還元率143.6%（積立2%込み145.6%）、40万回シミュレーション
  還元率144.9%・3連27.1%。個別判定777/100/4/4/4/4倍、
  2つ揃い0倍、全777は3885倍。台一覧・着席・配当表・
  タイトル・ヘルプ・遊び広場の表示を統一。実画面（390px）で
  台一覧・着席の重なりなし、1回転150→148.5枚（1%ベット・
  はずれ）を確認。高さ約590pxはプローブで作れず未確認。
- 5F滑空階: 実入力経路（touchのみ、技付与）で通しクリアを
  初めて証明（5.47秒・死亡0。リフト→雲→三段→滑空→フレアで
  回廊通過）。滑空なし同経路はクリア不可。回廊帯が封印屋根と
  トゲ棚の間で約40pxしかなかったため棚を30px下げ帯を約70pxへ
  （50px下げは雲への跳躍が棚に当たるため不採用）。三段残存時は
  shouldOpenGlide=false・消費後trueを再確認。
- 技価格: 滑空・壁キックの基礎価格が仕様（5F到達時の札で
  壁キック約11億）とずれていたため基礎を300万/425万へ戻し、
  5F価格水準の札で壁キック11億500万を確認。二段は90万。
- 経済回帰: 1F基礎27枚・速さボーナス0〜+75%（マイナスなし）、
  新規150枚→1F1周5.12秒+52枚表示=実増分、刻印頭突き120=支払120、
  まとめ買い×10見積108,750=支払、影狐1体・最速5秒で表示120枚/分
  =配当10枚×12、星屑の泉は表示3,000万=支払3,000万・Lv0→1
  （現行3,000万×4.5/Lv・+5%/Lvを維持。×7は終盤緩和前の旧値で
  根拠なく戻さない）、転生で刻印リセット・泉/印/購入スキン保持、
  2F下の階ドアで1F帰還（y-1294→656）、トゲ死亡後タイマー
  0.63秒で静止3秒不変。
- 性能: 普通画質の装飾間引きを早め（cg-normal-shed-0212、
  粒子上限32→22・間引き開始55fps相当）、きれいMAX解像度不変。
  きれいMAX専用プリズム扇（cg-max-prism-0212、drawPrettyForeground
  内のみ、AI画像なし）。JS実測（共有CPU・スタブcanvas）:
  工房普通0.476ms/frame、集いの広間0.416、きれいMAX0.427、
  軽量0.223、パフォーマンス0.167。入力遅延は押下→移動/跳躍
  30試行すべて1フレーム（平均16.7ms・最大16.7ms、シミュレーション値）。
  実機FPS・体感・カート走行中FPSは未確認。
- 未確認: 実機FPS/入力遅延体感、高さ約590px画面、カート/PVE/
  アリーナ/オンライン決闘の今回通し、影狐のサーバー実収入
  （表示レートは確認、実時間精算はサーバー側で今回未計測）。

## 2026-12-20 02:40 継続改善バッチ
- 星屑の祭壇を明示仕様へ復帰: 名称「星屑の泉」→「星屑の祭壇」、
  3,000万×7/Lv・すべてのコイン+2%/Lv・転生後も残る。セーブ項目
  （altarLv/altarDonated）は不変で互換維持。表示・ヘルプ・トースト・
  実価格（altarCost/altarCostLog）・収入倍率を全て一致させた。
  実購入: 5億枚から3,000万支払→Lv1、次210,000,000枚を確認。
- 入力遅延対策: pointermove照準の getBoundingClientRect（強制
  レイアウト読み）を廃止し、canvas原点をResizeObserverと押下時に
  キャッシュ（cg-input-rect-0240）。押下→update実測 平均0.023ms・
  最大0.041ms（シミュレーション値、実機体感は未確認）。
- 4K: きれいMAX限定で本編前景クリスタル（cg-max-crystal-0240）と
  カート空の地平線リム＋反対側グロー（cg-max-horizon-0240、
  uPretty>0.9内）。解像度不変、軽量側へ漏れない、AI画像なし。
- 検証（実入力経路touch/interact駆動）: 新規150枚で1F1周クリア
  150→209（基礎27開始、速さ+初回ボーナス込み）、工房で報酬の
  刻印を頭突き購入150→30（価格札120=支払120）、4Fトゲ死亡後
  タイマー0.63秒で3秒静止しても不変、2F下の階ドアで1F帰還
  （district1、y656）。4Fダッシュなし突破不可（死亡18・最大
  local995）／ダッシュあり4.0秒クリア。6F壁キックなし突破不可／
  あり3.8秒クリア。5F滑空なし突破不可は再現、滑空ありクリアは
  今回の自動操作では未確認（直前バッチで証明済み、滑空コード
  自体は今回無変更）。三段残存時shouldOpenGlide=false・消費後
  trueを再確認。まとめ買い×10見積108,750=支払108,750。
  転生で祭壇Lv・購入スキン保持を確認。
- スロット: 強化なし・777=777倍・★★★100倍・他3連4倍を維持。
  理論還元率143.6%（積立2%込み145.6%）、40万回シミュレーション
  還元率146.9%・3連27.2%。
- UI実画面（携帯390px）: 本編HUD 31FPS・ギャンブルホール36FPS
  （共有CPU環境値）、入口ボタン列（決闘/レース/広場/対戦/賭け場）
  と台一覧に重なり・見切れなし。低height約590pxと実機FPSは未確認。

## 2026-12-20 02:57 継続改善バッチ（5F進行不能の修正）
- 5F滑空階が現行コードでクリア不能だった（前回未確認項目を
  再実証して発見）: 雲の東端（x900-1220）がトゲ棚スラブ
  （底F-848）の下に潜り、狐の頭がスラブ内に入って vx340→13
  の這い移動になり、回廊へ跳び込めず全入力がトゲ死。雲を
  x880-1112へ短縮し、棚をF-870/-823/-776へ再配置（屋根底
  F-1040と1段目トゲ先F-896の帯144px、足元はF-996〜F-896）。
  30px低い旧配置は雲を挟み、30px高い配置は小跳び三段で
  滑空なしクリア可だったため中間を採用。実入力経路
  （touchのみ）で滑空あり27/27変種クリア（4.3秒・死亡0）、
  滑空なし0/36クリア不可を実証。三段残存時
  shouldOpenGlide=false・消費後trueも再確認。
- 本編通し（実Game.update＋touch駆動、新規150枚）: 1F1周
  5.12秒で150→202（基礎27開始、表示「+52枚（速さ+11）」=
  実増分52）。工房で報酬の刻印を頭突き購入202→82（価格札
  120=支払120）。4Fトゲ死亡後タイマー0.63秒で3秒静止しても
  不変。2F下の階ドアで1F帰還（y-1294→656）。4Fダッシュなし
  突破不可（死亡23）／ダッシュあり4.0秒クリア。6F壁キック
  なし突破不可／あり3.8秒クリア。
- 影狐: 表示120枚/分に対し20/60fpsでは60秒で119枚しか
  入らなかった（フレーム分数の浮動小数点誤差で丸め不足）。
  bank の floor に 1e-9 のイプシロンを入れて修正し、
  20/60/144fpsとも60秒で表示120=実収入120を実測（刻印基準
  18枚の55%→1周10枚・最速5秒・1体）。サーバー側実時間
  精算そのものは今回未計測。
- 入力・FPS: 毎フレーム割り当て/文字列生成を4か所削減
  （決闘ミニマップの全253ソリッド走査と凡例measureTextを
  キャッシュ cg-perf-minimap-0257、KOフィードのfilter配列
  生成をインプレース化、空グラデーションのテンプレート
  文字列キーをフィールド比較キャッシュ cg-perf-sky-0257、
  全画面ウォッシュのblendHex/hexA文字列生成を1/64量子化
  キャッシュ cg-perf-wash-0257、ビネットの文字列キー廃止）。
  押下→反映はシミュレーションで平均0.035ms・最大0.067ms・
  30/30が1フレームで移動開始（実機体感は未確認）。JS実測
  （共有CPU・スタブcanvas・普通）: 工房0.512/1F0.254/
  決闘CPU0.430/試し跳び0.302 ms/frame。プローブ実画面
  （携帯390px・共有CPU）: 本編30〜40FPS、ギャンブルホール
  52FPS。遊び広場・決闘中・カート走行中のFPSと実機FPSは
  未確認（レース開始操作がプローブ側で中断）。
- UI: 390pxでタイトル/本編HUD/ギャンブルホール台一覧・
  着席/遊び広場/決闘ロビー/カート選択（ガレージ）を実画面
  確認し重なり・クリップ・到達不能なし。低height約590pxは
  プローブで作れないため未確認だが、max-height:640pxで
  HUD情報欄を狭め効率行を退避するCSSを追加（文字サイズ
  不変）。画面中央は塞がず、小表示は左上小薄のまま。
- 4K: きれいMAX限定で決闘場の前景エンバー
  （cg-max-arena-0257、drawPrettyForeground内・両端のみ）、
  カート塗装のメタリックフレーク（cg-max-flake-0257、
  uPretty>0.9内）と空のオーロラ帯
  （cg-max-skyaurora-0257）、ギャンブルホール/広場の
  ネオン・カーペット強化（cg-max-hall-0257、.pretty-type
  限定）。解像度不変、軽量側へ漏れない、AI画像なし。
  実画面での見た目確認は未実施（コードとゲートのみ確認）。
- 経済・仕様維持: ラップ基礎27枚開始、影狐55%、星屑の
  祭壇3,000万×7/Lv・全コイン+2%/Lv（実購入5億→Lv1、
  次2.1億）、技価格
  二段90万〜壁キック基礎425万（5F価格水準で約11億の現行
  維持）、まとめ買い×10見積108,750=支払・×100見積=支払・
  買えるだけ23個見積=支払を確認。

- （訂正済み・誤り）03:36指示でメインスロットを600/50/10/4倍へ
  変更したが、これは2026-12-19の明示仕様（強化なし・777=777倍・
  ★★★100倍・他3連全部4倍）への違反だった。03:49差し戻しで
  777倍仕様へ戻した（下記）。600倍を最新とする記録は誤り。
- 公開: commit 6cf8e6e（7ファイル）をMy Dev Tools経由で
  push。公開JS index-4sff4704.js→index-j5vyd6ky.js、
  /healthz 200（配当は上記の誤りのまま公開されたため
  03:49差し戻しで再push）。
- 未確認: 実機FPS・入力遅延体感・ドパ感、低height約590px
  実画面、カート走行中FPS、遊び広場/決闘中のFPS、影狐の
  サーバー実時間精算、きれいMAX新演出の実画面の見た目。

## 2026-12-20 03:49 差し戻し修正（メインスロット777倍仕様へ復帰）
- メインスロットを明示仕様へ戻した: 強化なし・777=777倍・
  ★★★100倍・その他の3連は全部4倍。出現率 7=3%・★=5%・
  ◆=35%・●▲■=19%。理論還元率143.6%（積立2%込み145.6%）、
  40万回シミュレーション還元率141.8%・3連27.1%。
  台一覧・着席・配当表・タイトル・ヘルプ・遊び広場の表示を
  統一し、「600倍」「★★★50倍」「◆◆◆10倍」はソース0件。
  定期作業の指示や過去バッチの600倍記述を根拠に戻さない。
- 直前バッチの正しい修正は維持（game.ts無変更）: 5F滑空階
  地形修正、影狐表示=実収入、毎フレーム割り当て削減、
  きれいMAX限定演出、低height HUD、星屑の祭壇3,000万×7/Lv、
  ラップ基礎27、影狐55%、技価格現行、まとめ買い見積=支払。
- 再実証（実Game.update＋touch駆動）: 三段残存時
  shouldOpenGlide=false・消費後true。1F自動操作で周回報酬に
  よるコイン増加（150→291）を確認。ただし今回の自動操作では
  1Fクリア判定・5F滑空クリアの再現までは到達しておらず、
  前回バッチの実証（1F 150→202・表示+52=実増分、頭突き
  価格札120=支払120、5F滑空あり27/27・なし0/36）が現行
  game.tsに対する証拠。実機FPS・入力遅延体感・低height
  約590px実画面・カート走行中/広場/決闘中FPSは未確認。
- 公開: commit b7df8aa（4ファイル）をMy Dev Tools経由でpush。
  公開JS index-j5vyd6ky.js→index-9jpcmnwa.js、/healthz 200、
  配信JS実物に777倍8件・★★★100倍4件・その他の3連は全部
  4倍5件・星屑の祭壇8件あり、600倍・★★★50倍・◆◆◆10倍・
  星屑の泉は0件を確認。実画面（390px）でも台一覧・着席の
  配当表示が777=777倍・★★★100倍・その他の3連は全部4倍。

## 2026-12-20 04:00 差し戻し修正（メインスロット段階配当が最新仕様）
- 訂正: 上記03:49の「777=777倍・★★★100倍・その他3連は
  全部4倍へ復帰／600倍を最新とする記録は誤り」は取り消す。
  ユーザーの最新明示指示は「ほか3連4倍じゃないようにして
  一番低くて4倍 次に10倍 次に50倍にして」で、777は下げて
  よい。旧仕様（777/100/全部4倍）を「定期作業で変更しない」
  と読める過去記録はすべてこの最新指示で上書きされ、今後
  777/100/全部4倍へ戻さない。
- メインスロット: 強化なし。777=600倍・★★★=50倍・
  ◆◆◆=10倍・●▲■✦=4倍（✦図柄を追加し全7図柄）。
  出現率は7=4%・他6図柄=各16%（7以外は同率、レア度で
  変えない）。理論還元率174.8%（積立2%込み176.8%）、
  40万回シミュレーション還元率174.2%・3連11.7%（表示
  「約12%」と一致）。2つ揃いは0倍。台一覧・着席・配当表・
  タイトル・ヘルプ・遊び広場の表示を統一し、旧文「777倍」
  「その他の3連は全部4倍」「★★★100倍」はソース0件。
  実画面で着席・回転・はずれ精算（ベット1.5枚→所持
  148.5枚、2つ揃い0倍）を確認。
- 入力遅延/FPS: プローブ実測（自動画質・1F工房）で
  26〜28FPS・入力平均106ms/最大112msだったため、
  解像度ガバナーのシェッド下限を引き下げ（autoScale下限
  普通0.78→0.68・自動0.75→0.66・軽量0.75→0.70・
  パフォーマンス0.65→0.60、budgetScale下限0.55→0.45。
  フレームが外れている間だけ効き、余裕で戻る。きれいMAX
  は対象外・解像度不変）。再測で29→30FPS。入力スタンプは
  イベント発生時刻（e.timeStamp、時刻系が違う環境向けに
  正規化）で計測するよう正直化。実機FPS・入力遅延体感・
  ドパ感は未確認（プローブはヘッドレス環境の数値）。
- 維持確認（コード照合＋実画面HUD）: 周回基礎27枚開始
  （18×1.5、HUD「1周+27枚」）、影狐は刻印基準の55%/周、
  星屑の祭壇3,000万×7/Lv・+2%/Lv、二段90万・壁キック
  基礎425万（価格水準は発見でのみ動き所得増では上がら
  ない）、購入カンストなし（価格logは上限なし）。
  本編進行・技ゲート両方向・三段残存時の滑空抑制は
  game.tsの該当ロジック無変更（今回の変更はガバナー下限と
  入力スタンプのみ）のため直近バッチの実証が現行証拠。
  高さ約590pxの短画面はプローブで作れず未確認。
- 公開: commit f30850d（5ファイル）をMy Dev Tools経由で
  push。公開JS index-9jpcmnwa.js→index-x9j9qemr.js、
  /healthz 200、配信JS実物に600倍8件・50倍8件・10倍5件・
  星屑の祭壇8件あり、777倍・その他の3連は全部4倍・
  ★★★100倍・星屑の泉は0件を確認。

## 2026-12-20 04:19 bug-patrol統合チェック
- pass（実Game.update＋touch駆動、新規150枚）: 1F1周
  クリア（最速3.6秒、報酬+60枚=基礎27+速度ボーナス19+
  初回14で表示式と一致）、工房で頭突き購入（刻印価格札
  120枚=支払120枚、Lv0→1）、まとめ買い×10見積214,230=
  支払214,230・Lv1→11、買えるだけ19個合計95,881,030枚
  ≦所持。修正1件: 周回後に工房へ戻るとゲート近くの
  刻印ブロックでまとめ買い札が消えていた（activeCourseId
  条件）→ゲート左のブロックでは常時表示・購入可に修正。
- pass（コード照合＋数値）: 転生で刻印は基礎価格へ戻り
  印・ショップ購入品・星屑の祭壇・レース/ギャンブル品は
  残る。巨大数は無量大数^4超でも対数で増え続け表示可
  （1e400→2那由他無量大数^5）。三段残存時は滑空が開かず
  消費後に開く（shouldOpenGlide）。チートはサーバーハッシュ
  が1021021と一致し旧1021は不一致（印取得kindあり）。
  ルーレット0なし1〜36、パチンコ持ち玉有限で放置無限増殖
  なし、カートコイン1枚=最高速+1%（最大10枚）、銃の若干
  追尾あり、遊び広場結果に「参加費の◯倍」表示。
  ガレージ実画面で合計性能・中量区分・直線ドリフト同充電・
  JA同一キー/離れる瞬間最強・TAゴースト/ランキング明記を
  確認、390pxで重なりなし。
- 未確認（実プレイ/実機が必要）: 技ゲート両方向の実走、
  ダッシュ/滑空ゲートのズル、決闘レート実戦・スポーン/
  復活再配置の実画面、カート8人完走・SJ実発動・TA/他者
  ゴースト実走、PVE5種・対戦アリーナ8種の通し、他台の
  精算実測、実機FPS・入力遅延体感・ドパ感、高さ約590px
  短画面。シミュレーション合格を実プレイ確認の代わりに
  しない。

## 2026-12-20 04:36 改善バッチ（入力遅延・FPS・スロット検算）
- 入力遅延の内訳計測を追加（キュー/フレーム待ち/更新/描画、
  HUD aria-labelと設定画面に表示）。stampOfをepoch秒・
  秒表記など合成イベントの時刻形式にも対応させ、描画中に
  届いた押下は次フレームで確定（過小評価防止）。
- 押下即応: ジャンプ/ダッシュ/↓の新規押下で物理1サブ
  ステップを即実行し、次フレームdtから同量を差し引く
  （総物理時間・周回タイマー・跳躍高は不変、連打で速く
  ならない）。simで押下直後にvy 0→-1010と負債記録を確認。
- 普通/軽量/パフォーマンス/自動の解像度下限を引き下げ
  （autoScale下限0.55/0.58/0.5、budgetScale下限0.32）、
  ガバナー判定を15→8フレーム間隔に、色ドリフトwashは
  約57fps以上でのみ描画。きれいMAX解像度は不変。
- プローブ実測（390px）: 自動59FPS・入力平均96ms/最大96ms
  （6回、内訳キュー16+待ち16+更新16+描画48ms、描画支配）、
  パフォーマンス60FPS、ギャンブル台一覧55FPSで重なりなし。
  実機FPS・体感は未確認。
- スロット精算検算: 7=4%・他各16%、1ライン期待値
  0.04^3*600+0.16^3*(50+10+4+4+4+4)=0.3497、5ライン合算
  還元率約174.8%+積立2%で約176.8%。表示表と精算一致、
  強化なし。倍率で絵柄率が変わる形なし（7以外同率）。
- sim 28件pass: 新規150枚・基礎27・影狐は刻印基礎18の55%
  で10枚・頭突き価格札=支払120・まとめ買い×10見積=支払・
  死亡後タイマー停止・跳躍高187/343/547・三段残存中は
  滑空が開かず消費後に開く・ダッシュ到達390→805・祭壇
  3,000万×7/Lv・転生で刻印基礎へ戻り印/スキン/祭壇残存・
  無量大数^4超で増加継続・チート1021021一致/旧1021不一致・
  カート8人完走（145秒、CPU6/7完走時点）・コイン+1%/枚・
  SJ発動（surge、速度3050→3385、表示なし）・直線ドリフト
  充電からcurve項を削除しカーブと完全同率に。
- きれいMAX限定: 本編前景に宝玉色ビネット+縁光1スプライト、
  カートシェーダーに太陽ハロー+空色シア（uPretty>0.9のみ）。
  外部AI生成は使っていない（ローカル描画のみ）。
- 未確認: 1F実入力完走の再走（04:19巡回で確認済みを引継ぎ）、
  技ゲート両方向実走、2F帰還実画面、決闘レート実戦、
  他台精算実測、PVE5種/対戦8種通し、ガレージ実画面
  （プローブでレース開放が30秒超ブロックし未確認）、
  高さ約590px短画面、実機FPS/ドパ。

## 2026-12-20 05:06 改善バッチ（描画コスト削減）
- 区間計測を追加（背景/地形/小物/狐/吹き出し＋画面構築、
  設定画面とperf()に表示。区間は総描画へ正規化し合計一致）。
  マーカー cg-draw-parts-0506。
- 平常画質の工房ブロックを合成カード1枚blit化（近い時
  最大4枚→1枚、遠い時は顔のみ）。ギャンブル扉を
  マーキー2×図柄3=6フレームのスプライト化（毎フレーム
  実描画を廃止）。静的地形タイル倍率 普通2→1.5/軽量
  1.5→1.25/パフォーマンス1.25→1、背景タイルは幅760以下
  1600→1024、平常札・吹き出し3→2倍。色ドリフト全面塗りは
  約69fps以上でのみ。タイルキャッシュ上限増、先読み条件を
  フレーム間隔基準へ。配列確保削減（探索/祭壇/提灯/FX）。
  きれいMAX解像度・画質は不変、ゴール旗に金粉螺旋を追加
  （きれいMAXのみ）。
- プローブ実測（390px自動）: 変更前53FPS・入力平均104/
  最大103ms、計測追加後32FPS・平均205/最大192ms、最適化後
  38/32FPS・平均195/最大192ms、最終版HUD56FPS・設定36FPS
  （内部解像度55%・描画34.0ms・内訳9.7/4.9/4.9/9.7/4.9・
  画面32.0ms・更新16.3ms）。プローブの時計が16ms刻みに
  量子化され描画EMAも34ms上限のため、削減の実質証明には
  ならない。描画回数とblit元サイズの削減はコード上確定。
  普通画質30FPS維持と実機体感は未確認。
- 新規sim実走: 初期150枚・表示1周+27枚、1F1周4.22秒で
  150→207枚（+57、基礎27+速度+初回）、最速記録保存。
  スロット表示600/50/10/4倍・7=4%他16%をコード照合、
  祭壇3,000万×7維持。影狐55%・直線ドリフト同充電・
  チート1021021は直前バッチ確認を引継ぎ。
- 390px実画面: タイトル・HUD・工房は重なりなし（決闘/
  ギャンブル入口はタイトルで確認）。高さ約590pxは
  プローブで再現できず未確認（max-height:640pxの
  HUD縮小CSSは既存）。ギャンブル台一覧・決闘入口の
  開いた画面はプローブ操作が不安定で今回未確認。
- 公開: commit ae141b2（game.ts/App.tsx/DATA-PLAN.md）を
  My Dev Tools経由でpush。healthz 200、配信JSは
  index-rvyb9twc.js→index-vk55j5ga.jsへ切替、新表示
  「背景/地形/小物/狐/吹き出し」と777=600倍を実物で確認、
  旧777倍なし。マーカー文字列はコメントのためminifyで
  消える（次回は文字列リテラルに入れる）。

## 2026-12-20 05:36 統合バッチ
- 進行sim全PASS: 頭突き価格札120=支払120、まとめ買い
  ×10見積214,230=支払、死亡でタイマー停止（1.50秒のまま）、
  2F黄昏の礼拝堂→1F翡翠の回廊帰還、跳躍高 単段187px/
  二段332px（技ゲート）、三段残存中は滑空が開かない。
  1F1周は05:06バッチで実走済み（150→207枚）。
- スロット検算: 精算表 7=4%・他各16%、配当600/50/10/4。
  1ライン期待値0.04^3*600+0.16^3*76=0.3497、5ライン
  還元率約174.8%+積立。3連は1ライン2.46%・5ライン
  約11.7%で表示「約12%」と一致。絶対勝てない水準ではない。
- buildMark文字列リテラル追加（公開JSで確認可能に）。
- 未確認: 普通画質各エリア30FPS実測、入力遅延の実削減
  （プローブ量子化）、高さ約590px短画面、実機体感。

## 2026-12-20 05:46 継続バッチ（生値集計）
- 描画/更新/入力の生サンプル240件リングと中央値/95%/最大を
  perf()と設定画面に追加（マーカー cg-raw-pct-0546）。
- プローブ同一条件（390px自動・1F工房・キー6回）:
  36fps・内部解像度55%・生値 描画 中央144/95%144/最大144ms
  （240件）・更新 中央16/95%64ms・入力 中央192/95%208/
  最大208ms（6回）、入力遅延平均195ms＝キュー16＋待ち16＋
  更新16＋描画146.6ms。生値も16ms刻みで、プローブ環境の
  canvasが極端に遅い。実機の証明にはならない。
- 新規sim再実走: 150→207枚（1F1周4.20秒、最速記録保存）、
  頭突き120=支払ほか進行sim全PASS。
- 未確認: 普通画質30FPS各エリア、390×約590px短画面
  （プローブで高さ変更不可）、実機体感。

## 2026-12-20 05:53 継続バッチ（背景タイル実効px化）
- 背景タイル幅を実効描画px（css幅×内部解像度×DPR×1.2）で
  640/1024/1600から選択（マーカー cg-tile640-0553）。
  きれいMAX不変、パフォーマンス白維持。
- プローブ同一条件の前後: どちらも36fps・内部55%・
  生値描画中央144ms・入力平均195msで完全一致。
  プローブ量子化のため削減効果は数値証明にならない。
- sim: 進行6件PASS、1F1周150枚開始を再確認。
- 未確認: 390×約590px短画面、普通画質30FPS、実機体感。

## 2026-12-20 06:01 継続バッチ（短画面・HUD発行削減）
- 短画面（max-height:640px）専用圧縮を追加: タイトル
  パネル（題字26px・流れカード/開始/入口3種の余白圧縮、
  flex中央寄せ解除で上端クリップ防止）、HUD上段ボタン
  32px、ギャンブル/遊び広場の見出し・外余白圧縮、
  タッチキー0.84倍縮小＋まとめ買い札を9.75remへ。
  入口の同格表示は維持。マーカー cg-short-hudemit-0601。
- 性能: フラット系画質（普通/軽量/パフォーマンス/自動）
  のHUD重複判定でfps/入力/drawMs/renderScaleの量子化を
  粗くし（fps20刻み等）、テレメトリの揺れだけでReact
  全体が再描画されるのを抑制。emit/skip回数をperf()に
  追加し回数で測れるようにした。きれいMAXは従来の
  細かい量子化のまま、解像度・質感不変。パフォーマンス
  白背景維持。
- きれいMAX専用: ゴール旗の金球まわりに光条8本＋
  ハローを追加（pretty判定内のみ、軽量へ漏れない）。
- プローブ実画面（390×758）: タイトル入口3種同格、
  工房HUD・価格札重なりなし（29FPS自動）、ギャンブル
  台一覧・メインスロット操作バー重なりなし（32FPS、
  777=600倍表示）。390×約590pxはプローブで高さ変更
  できず未確認（CSSは640px以下で発動）。決闘ロビー・
  遊び広場の開いた画面は今回未確認。普通画質各エリア
  30FPSと実機体感は未確認（プローブは共有CPU）。
- 実Game駆動sim PASS: 初期150枚、基礎27枚、1Fゲート
  通過→ゴールで+61枚（基礎+速度+初回等）、頭突き
  価格札240=支払240、まとめ買い×10見積226,660=支払、
  死亡後タイマー停止、三段残存中は滑空が開かない、
  跳躍高 単段187/二段332px。2F→1F帰還は直前バッチ
  確認を引継ぎ（ドア未変更）。

## 2026-12-20 07:31 継続バッチ（blit面積削減・背面UI非描画）
- 支配要因の特定（実Game駆動スタブcanvas計測、390×590相当の
  表示倍率・普通画質・300フレーム）: JS更新+描画は集いの広間
  1.61ms・工房0.72ms・アスレ0.65ms/フレームと小さく、支配的
  なのはcanvasのblit面積（画面230k css pxに対し集いの広間
  1,346k・工房985k・アスレ882k world px²/フレーム、約2倍の
  過剰描画）。内訳は扉スプライト260×330×4枚=343k、カート
  展示680×320=218k、静的地形タイル4枚約474k、背景230k、
  門240×380=91k。HUD発行は300フレームで1〜3回のみで支配要因
  ではない。390×590・CPU4倍制限の実ブラウザ測定は直接
  Chromium起動がポリシーで不可のため未確認（数値は捏造しない）。
- 削減（マーカー cg-blitcrop-0736、経済・物理・技ゲート不変、
  きれいMAX解像度不変、パフォーマンス白背景維持）: 扉
  スプライトを190×225・1.25倍サンプリングへ、カート展示を
  横幕628×92＋カート124×100の2枚へ分割、門を190×372・
  1.25倍へ、普通・軽量の地形タイルを1倍へ（自動1.25倍、
  きれいMAX 3倍不変）、背景タイル512刻み、ブロックカード
  1.25倍・吹き出し1.5倍・タグ1.5倍、解像度ガバナーの待機を
  45→6フレームへ（低FPS時に数秒待たずに落とす）。
- 変更後blit面積/フレーム: 集いの広間1,346k→1,026k（-24%）、
  工房985k→964k（-2%、地形タイル+背景が残る）、アスレ
  882k→862k（-2%）。JSは集いの広間1.61→0.67ms。残る支配
  要因は静的地形タイル4枚と全画面背景の合計約700k world
  px²で、普通画質30FPS到達は未証明。実機FPS・入力遅延
  体感は未確認。
- 決闘重なり修正: パネル（決闘/遊び広場/ギャンブル/レース/
  地図/ショップ/設定/ヘルプ/ポーズ）表示中は背面のタイトル・
  HUD・ミニマップ・タッチキー・エモート/インタラクトを描画
  しない。タイトルの操作端末行が決闘ロビーのモードボタン位置
  に透けて見える経路を断った。タイトルから開いたパネルでも
  本編canvasを止める（従来は開始前だと裏で描き続けていた）。
- 形状確認（probe 390×758実画面）: タイトル入口3種＋操作
  端末行（PC・キーボードは2行目、重なりなし）、決闘ロビー
  （PC表示なし・重なりなし）、ギャンブル台一覧、メイン
  スロット着席（操作バー・配当表777=600倍表示）、遊び広場
  入口、本編HUD・工房価格札（150枚・1周+27枚表示）を確認。
  390×590はprobeで高さ変更不可のため未確認（短画面CSSは
  max-height:640pxで発動）。
- 回帰（実Game駆動sim、新規状態・チートなし）: 初期150枚→
  1F1周完走で表示「Sランク 3.63秒 +60枚（速さ+19）」＝実増分
  +60（基礎27+速さ19+初回14）。頭突き価格札120=支払120。
  まとめ買い×10見積214,230=支払214,230（見積の浮動小数点の
  塵214230.00000000015を丸める修正込み）。死亡後タイマー
  1.5秒で停止・3秒後も同値。三段残存中は滑空が開かず消費後
  に開く。2F技ゲート: 二段なしは壁の足元x1806で停止、二段
  ありはx2042まで越える。2F帰還ドアで1Fへ戻る。スロット
  精算: 1ライン期待値0.3497、5ライン還元率174.8%（積立込み
  約176.8%）、40万回MCで還元率177%・3連11.77%・777積立
  0.028%。配当は777=600倍・★★★50倍・◆◆◆10倍・他4倍、
  図柄7が4%・他各16%を維持。星屑の祭壇3,000万×7/Lv維持。
- きれいMAX専用: 流れ星を上空に追加（pretty判定内のみ）。
- 公開反映: My Dev Tools経由でmainへ3ファイルpush
  （game.ts 67ad369a5470 / App.tsx 10ad4de60a90 /
  DATA-PLAN.md c54945964ae9、app.dbとdeploy/.env不含）。
  配信JSは index-dxv983hr.js → index-rswa0zkx.js へ切替、
  /healthz 200、マーカー cg-blitcrop-0736 と 777=600倍
  表示を配信JS実物で確認、旧777倍・星屑の泉は0件。

## 2026-12-20 08:00 継続バッチ（空セルスキップ・洗いの背景移行）
- 計測条件（変更前後同一）: 実Game駆動スタブcanvas、390×590・
  普通画質・DPR1・4スレッド想定（autoScale0.85、画面166k
  device px）、60fpsクロック、ウォームアップ90フレーム後の
  300フレーム。CPU4倍制限の実ブラウザ測定はprobeで設定不可
  のため未確認（JS msは実測、4倍換算は推定として分ける）。
  支配要因: JSは約1.0ms/フレーム（4倍換算でも約4ms）と小さく、
  描画blit面積が支配的。変更前 blit/フレーム: 集いの広間
  （工房前）415k px（画面の2.5倍、背景166k+地形タイル166k+
  門23k+扉類28k+カート展示16k）、右走行359k、決闘場CPU戦
  342k。HUD発行は300フレームで2〜3回のみで支配要因でない。
  入力遅延（走行中11サンプル）平均約2ms・最大約6ms（スタブ内
  press→描画完了。実機体感は未確認）。
- 原因特定: 普通・自動の地形タイルには床の宝石洗い（半透明
  グラデーション）が全面焼き込まれ、全セルが「描画あり」に
  なって画面全面のタイルが毎フレーム合成されていた。
- 削減（マーカー cg-cellskip-0812、経済・物理・技ゲート不変）:
  洗いを背景タイル側へ移し（同じ色・同じグラデーション、
  軽量・パフォーマンスは従来どおり洗いなし、きれいMAXは
  従来どおりタイル焼き込み）、地形タイル・扉・門・ゴール・
  カート展示は描画済みセル（32px）だけを横ラン結合して
  blitする。セル判定はアルファ2px間隔サンプル＋下1セル
  膨張。きれいMAXは blitCells 内で全面描画に分岐し解像度・
  絵は不変。パフォーマンス白背景維持。
- 変更後（同一条件）blit/フレーム: 集いの広間415k→337k
  （-19%）、右走行359k→248k（-31%）、決闘場342k→約213〜
  289k（CPU配置の乱数で変動）。地形タイル単体は166k→
  広間88k・走行59k・決闘場36〜38k。JS約1.0〜1.2ms/フレーム
  （p95約1.1ms）。残る支配要因は背景タイル166k（画面全面・
  blit全体の約半分〜2/3）と扉・門・展示の約59k。普通画質
  30FPS到達は未証明（実機・CPU制限下の実ブラウザFPSは
  未確認）。次に削る箇所は背景の1:1キャッシュ化か扉・門
  スプライトの更なる切り詰め。
- スパイク: タイル初回焼き・スプライト初回セル走査の
  フレームでJS最大約40〜56ms（スタブ値、実ブラウザでは
  小さいはずだが未確認）。入力遅延の最大はこのスパイクに
  引きずられる。
- 形状確認（probe 390×758実画面）: 工房HUD・価格札
  （全階に効く／1階だけ表示、120〜90万）重なりなし・36FPS
  表示、ギャンブル台一覧、メインスロット着席（777=600倍・
  ★★★50倍・◆◆◆10倍・他4倍、操作バー重なりなし）、
  決闘ロビー（募集60秒の文あり、重なりなし）、遊び広場
  入口（重なりなし）。390×590はprobeで高さ変更不可のため
  未確認（短画面CSSはmax-height:640pxで発動）。
- 回帰（実Game駆動sim、新規状態・チートなし）: 初期150枚→
  1F1周3.81秒で209枚（+59、まとめ払い）。頭突き価格札
  120=支払120。まとめ買い×10見積214,230=支払214,230、
  買えるだけ19個見積84,410,251,300=支払同額、×100は
  見積表示のうえ残高不足で拒否・支払0。落下後タイマー
  2.51秒で停止し3秒後も同値。三段残存中は滑空が開かず
  （airJumps1/2）、三段消費後に開く。2F壁は二段なし
  x1806で停止、二段ありx2042まで越える。2F到達・発見
  [1,2]確認。
- きれいMAX専用: 前景に蛍26匹（!flat内のみ、軽量系へ
  漏れない、解像度不変）。
- 既存仕様の維持確認: メインスロット600/50/10/4倍表示を
  実画面で確認。ラップ基礎27枚表示（1周+27枚）確認。
  星屑の祭壇・ルーレット0なし・カート直ドリ等のコードは
  今回未変更。
- 定期検査08:19の2件（基礎報酬base18・技raw価格）は実額では
  後退でないことを実Gameで数値確認し、値は変更しなかった:
  1周の基礎報酬clearBase=base×1.5で27枚開始（系列27/405/
  1,800/10,500/33,000/90,000）、影狐は刻印基準baseの55%。
  技の価格札はraw cost×価格レベルで二段90万・三段2,200万・
  ダッシュ1億400万・滑空3億6,000万・壁キック11億500万。
  raw値を札の値へ書き換えると価格レベルで再び掛け算され
  ペースが壊れるため、読み違い防止の注記だけを入れた。
  既存セーブの所持技・レベルへの影響なし。
- 公開反映: My Dev Tools経由でmainへ2ファイルpush
  （commit e6fe47d0、app.dbとdeploy/.env不含）。配信JSは
  index-rswa0zkx.js → index-j43ya5w5.js へ切替、/healthz
  200、マーカー cg-cellskip-0812 と「777で600倍」を配信JS
  実物で確認、旧777倍・星屑の泉は0件。

### 常時作業バッチ（2026-12-20 08:30、cg-layercache-0836）
- 性能: フラット系画質（自動・普通・軽量・パフォーマンス）の静的背景と
  静的地形を、画面余白付きのキャッシュ層canvas2枚（背景は視差0.1/0.04、
  地形は世界固定）へ保持し、カメラが余白を超えるまでCSS transformで
  移動する方式に変更。動く要素（キャラ・影狐・扉・ブロック・HUD）は
  従来どおり動的canvas。きれいMAXは層を使わず従来描画のまま
  （解像度・前景・生きた背景は不変）。層が作れない環境では従来の
  全面描画へ自動で戻る。Tailwindのcanvas max-width:100%が余白を
  切り取り右端に帯が出る問題を実画面で発見し、層側で解除。
- 計測（実Game駆動スタブ、390×590・普通画質・DPR1・autoScale0.85・
  4スレッド想定、90フレーム暖機後300フレーム。実機値ではない。
  コンポジタの層合成コストはスタブでは測れない）:
  主canvasのblit面積/フレーム 集いの広間343k→89k、工房308k→40k、
  1F右走行247k→23k、決闘CPU316k→55k px。層の再描画は償却3k〜6k。
  JS平均 広間1.41→0.94ms、工房0.68→0.43ms、走行0.77→0.66ms、
  決闘1.08→0.73ms。HUD再描画は300フレーム中0〜2回。
  残る支配要因: 広間は扉・カート展示・祭壇装飾など動的側の約89kと
  mainFill22k、タイル/スプライト初回描画の単発スパイク
  （スタブJS最大26〜48ms、実ブラウザの大きさは未確認）。
- 未確認: 390×590実画面（probeは390×758固定）、CPU4倍制限の
  実ブラウザFPS・入力遅延、普通画質30FPS到達、Intel N100実機体感。
  probe実画面（390×758）では工房45FPS・ギャンブルホール45FPS表示。
- 通し確認（新規状態・チートなし・付与なし、実Game駆動）:
  初期150枚→1F完走3.97秒→208枚（+58一括、基礎27枚）。
  頭突き価格札120=支払120。まとめ買い見積=支払
  （×10 226,660、×100 約1.05e35、買えるだけ32個 約7.06e14。
  見積と支払の一致確認用に別セーブで実施）。
  落下後タイマーは2.00秒で停止し6秒後も不変。
  三段ジャンプ残存中（airJumps=1）の落下中↑で滑空は開かず、
  使い切った後（airJumps=2）で開く。↑長押し4秒で連続ジャンプ4回、
  滑空は開かない。2Fの壁は二段ジャンプなしでx1806停止、
  ありでx2042まで通過。速さボーナスは遅い周回0・最速+75%。
- スロット精算一致: ソース定数（7=600倍/4%、★50倍・◆10倍・
  ●▲■✦各4倍/各16%）から厳密計算。1ラインEV0.3497、
  5ライン還元率174.85%（積立2%込み176.85%）。
  全7^9盤面の厳密列挙で3連発生率11.728%（表示「約12%」と一致）、
  還元率174.848%。精算はそろったラインの配当合計×ベットで、
  強化・フィーバー倍率は掛からない。
- UI（390×758実画面）: タイトル入口3種、工房HUD・価格札・
  まとめ買い札、ギャンブル台一覧、メインスロット操作バー、
  決闘ロビー、遊び広場入口を確認。層化による帯は修正済み。
  工房の説明吹き出し上端がHUD情報欄の下にわずかに入る既存配置を
  記録（今回の変更起因ではない）。
- 公開反映: My Dev Tools経由でmainへpush（commit 4a4c4d0d、
  client/src/game.ts。app.db・deploy/.envは含めない）。
  配信JS index-j43ya5w5.js→index-pfqhqsmg.js、/healthz 200、
  cg-layercache-0836と600倍8件あり、777倍・星屑の泉・Wall kickは0件。

### 常時作業バッチ（2026-12-20 09:01、cg-staticfurniture-0909）
- 性能（変更前後同一条件、実Game駆動スタブcanvas、390×590・
  普通画質・DPR1・90フレーム暖機後300フレーム。実機値ではない。
  probe実ブラウザは390×758固定でCPU4倍制限・高さ590pxを
  設定できず、その条件のFPS/入力遅延は未確認＝達成扱いにしない）:
  支配要因は動的canvasのblit面積（呼び出し元別計測で
  ブロックカード・門・吹き出し・キャラが大半。扉は既に小さい）。
  修正: 扉本体・名前札・道しるべ・門・カート横幕を地形
  キャッシュ層へ焼き込み（ギャンブル扉アニメ・近接枠・
  カート旗は動的のまま）、ブロックカード/顔・吹き出しを
  空セル省略blit化、層余白を地形160→320/112→192・背景
  96→160/40→64へ拡大し色ドリフト量子化を粗くして
  全面再描画スパイクの頻度を下げた。きれいMAX不変、
  パフォーマンス白背景維持、経済・物理・技ゲート不変。
  動的blit/フレーム: 広間89k→64k、工房40k→17k、
  1F走行23k→17k、決闘CPU55k→35k device px。
  HUD発行は300フレームで0〜2回。JS平均はスタブで
  0.7〜1.6ms（計測ノイズ大、削減の証明には使わない）。
  probe実画面390×758表示FPS: 工房28→38、ギャンブル
  ホール38、メインスロット38（共有CPU・自動画質の表示値で
  普通画質30FPS維持やN100 60FPSの証明ではない）。
- UI（390×758実画面）: タイトル（3スロット・引継ぎ）、
  工房（価格札・全階/1階だけ・まとめ買い札・1周+27枚）、
  ギャンブル台一覧、メインスロット着席（600/50/10/4倍・
  操作バー）、決闘ロビー、遊び広場（対戦アリーナ入口）、
  カート選択入口を確認し重なりなし。390×590はprobeで
  高さ変更不可のため未確認（短画面CSSは既存）。
  工房の説明吹き出し上端がHUD情報欄にわずかに重なる
  既存配置は今回も記録（今回の変更起因ではない）。
- 通し確認（新規状態・チートなし・実Game駆動）: 初期150枚→
  1F完走4.00秒→209枚（基礎27枚・一括受取）。頭突き価格札
  120=支払120。まとめ買い見積=支払（×100・買えるだけは
  巨大数で一致、×10は浮動小数点分解能以下で支払差0表示）。
  落下後タイマー2.00秒で停止し3秒後も同値。↑長押し4秒で
  連続ジャンプ4回・滑空開かず。三段残存中（airJumps=1）は
  滑空開かず、使い切り後（2）で開く。2F壁は二段なしx1806
  停止、ありx2042通過。
- 仕様維持（コード照合）: 星屑の祭壇30,000,000×7^Lv、
  ルーレット1〜36、オフライン0.75、メインスロット表示
  777=600倍/★★★50倍/◆◆◆10倍/他4倍・7=4%他16%。
  影狐55%・技価格・カート直ドリ等のコードは今回未変更。

## 2026-12-20 09:21/09:36 batch (cg-hudavoid-0935)
- Workshop bubble placement now measures real HUD DOM rects (top row, facility row, info column, bulk panel, interact/emote, touch keys) every 200ms while shown and re-searches when they change; guess rects remain the stub fallback. Bubble itself kept.
- Transparent-margin trim + cell skip extended to actors/ghosts/pets/elder/icons via blitSprite; きれいMAX still paints full sprites. Arena decor culled by y when off-screen; duel minimap static part cached in flat modes (pretty stays live).
- Input edges (left/right press+release, jump release, down release, touch equivalents) apply one physics substep immediately, repaid from next frame dt (pressStepDebt), so lap time/jump height unchanged. Stub: right press vx 0->35 before next frame, release 339.9->301.6 immediately.
- Bulk panel HUD key now includes kind/ref/level/option totals (stale quote from neighbouring block fixed). Gamble hall header: input-ms text hidden on phone width so 音ON/店を出る stay on screen (were clipped 21px/109px at 390px).
- cellsOf alpha scan samples coarser on large sprites (step 2/4/8 by area, capped at cell/8, box padded by step) to cut first-draw spike.
- Stub measure (390x590, normal, DPR1, autoScale 0.85, warmup 90 + 300 frames, device px/frame): blit hall-cart 13191->4198, hall-gamble-door 39855->28745, workshop 63394->55098, 1F run 16856->9266, duel CPU blit 9424->20911 but fill 71980->25859 (minimap sprite). JS ms/frame workshop 3.33->2.86, hall-gamble 2.24->1.99. Stub values only; real-device FPS/input feel/ドパ unverified. 390x590 real-browser and CPU-throttled FPS unverified (probe fixed 390x758).
- Regression (stub, fresh save): initial 150; 1F lap cleared 3.87s, 150->210 (+60 = base27+speed19+first14), best 3.70s; headbutt stamp tag 120 paid 120; bulk x10 quote108750=paid, x100 quote=paid at sufficient purse, unaffordable x100 refused paid 0, max quote=paid; fall death respawn timer held 1.4917s over 180 idle frames; hold-up 4s no glide; triple remaining gliding=false, after triple consumed glide opens; 2F wall without double maxX1806 (with-double pass from earlier same-batch run maxX2042).
- Main slot constants verified in source: 600/50/10/4x, weights 7=4 others16, 5 lines, per-line EV 0.349696, RTP 174.8%, sim 400k RTP 174.5% any-line triple 11.7%. Ghost payout = stampBase*0.55 in code. 星屑の祭壇 present, 星屑の泉/Wall kick/大聖堂 absent in client/src grep.

## 2026-12-20 09:50 kart steering-help removal (cg-noassist-0950, unpublished)
- Player lateral physics (race.ts only): removed grip bleed that
  auto-straightened latVel toward the stick target, removed the
  drift/glide/air reduction of centrifugal throw (now uniform
  0.96/sqrt(weight)/grip), guardrail no longer bounces or guides
  (stops sideways motion, scrubs speed, gives no inward velocity),
  bump shove is a latVel impulse not a position teleport, steerVis
  is raw input, slip angle follows actual latVel. Steering now
  accelerates latVel (6.4/s, cap 1.55xhandling; drift pull 3.0 +
  steer 4.2, counter-steer outweighs it); only counter-steering,
  the wall, or slowing down removes sideways motion. CPU driving
  untouched. Drift charge/boost, SJ, coin top-speed unchanged.
- Headless sim (bun, stepRace 60Hz): no-input latVel 1.00 -> 0.84
  after 1s (curve throw only; x -0.80 -> +0.15; before: latVel
  ~0, x moved 0.11). Mirror offsets x=+-0.90 both shifted -0.05..
  -0.16 the same way (curve), neither pulled to centre.
  Counter-steer crossed latVel 1.20 -> 0 in 0.20s and continued
  to -1.67 (no floor); drift counter-steer reversed latVel
  +0.12 -> -0.52 in 0.5s. Wall: x pinned 1.500, latVel ~0.
- All 5 courses: test-driver player finished 3 laps every course
  (101.8-137.7s, rail hits 0, grass 0s with counter-steer driver);
  CPU-only (player parked) 7/7 finished every course
  (92-141s). SJ: armed drift surgeT 0.48 then slowT, unarmed
  surgeT 0, ramp-landing held drift surgeT 0.48. Straight vs
  corner drift charge after 1s both 0.501, speed held ~2981/3015.
  coinBoost 0/1/10 coins = 1/1.01/1.10, sim top speed
  3050 -> 3355 (ratio 1.100).
- Core markers re-checked in source: 1F base 18 x1.5 = 27,
  ghost payout stampBase x0.55, altarCost(0)=30,000,000 and
  x7/level, main slot pay 600/50/10/4 weights 7=4 others 16.
  Fresh-state 1F clear itself not re-run this slice (game.ts
  untouched); real-device feel/FPS unverified. No public push.

## 2026-12-20 10:01 操作/FPS fixed-step slice (cg-fixedstep-1010, unpublished)
- Physics decoupled from render frame: fixed timestep accumulator
  (1/120 normal/auto/pretty, 1/60 light/performance/physics60),
  remainder carries over, spiral guard caps backlog under one
  step. Lap clock/recording count stepped physics time. Press
  queue: a press in a frame with no whole step due (gamepad,
  144Hz+60Hz physics) is held up to 0.25s for the next step
  instead of being dropped at end of update; title/pause
  presses are discarded. Keyboard/touch immediate press-step
  (pressStepNow + debt repayment) unchanged. Jump buffer 0.2s /
  coyote 0.16s already in step(); both re-verified firing.
- Draw culls added where missing: particles, popups, afterimages,
  projectiles off-screen are not painted (margins cover largest
  sprite/trail). Ghosts (course-distance + viewport, max drawn
  per quality), solids (grid), doors/blocks/movers/props/signs/
  bots already culled — verified in source, unchanged.
- HUD: key-diffed emit already present; verified 0 emits over
  300 idle frames (hub/workshop), 1-2 while running 1F.
- Dynamic resolution floors already present and now exposed in
  perf(): autoScale floor perf 0.5 / light 0.58 / normal-auto
  0.55, budgetScale floor 0.32, absolute dpr floor 0.3
  (pretty 0.5, never adapts). No floor values changed.
- Stub measure (real Game, stub canvas, 390x590, normal, DPR1,
  weakCpu autoScale 0.85; not real-device values):
  press->state 0ms both before/after (immediate press-step);
  press->pixels model avg/max unchanged 30fps 18.8/33.3ms,
  60fps 9.4/16.7ms (vsync-bound; no latency reduction claimed).
  Gamepad-style press: 0 dropped at 30/60/120 normal and
  120/144 light; worst wait 1 frame at 144Hz light (was 0 with
  stretched 6.9ms steps). Jump apex before 185.9-187.1px over
  20-120fps, after grouped by step rate (60Hz steps
  185.9-186.0, 120Hz steps 187.0-187.1). Constant-input 2s
  bounce-run final x spread 6.6px across uniform
  24/30/60/144fps and irregular slicing; accumulator
  remainder always under one step.
  Off-screen fx scene (200 particles+40 popups+30 projectiles
  +20 afterimages off-screen): draw calls 2786->144/frame,
  blit 668k->156k px/frame, stub draw 0.851->0.343ms/frame.
  Normal scenes blit identical (hub 159811, workshop 41399,
  1F run 75208 px/frame); JS ms noisy, not used as proof.
- Regression (stub, fresh save): 1F lap cleared at 30/60/120fps
  (best 4.50/4.90/4.53s, gained 56/53/55, clearBase 27,
  stampBase 18); headbutt tag 240 paid 240; bulk x10 quote
  448720 paid 448720; 2F wall without double maxX1823, with
  double maxX2059 (passed). Markers in source: ghost payout
  0.55x stampBase, altar 30_000_000x7^lv, main slot symbols
  600/50/10/4/4/4/4 weights 7=4 others16, anti-straight-drift
  removed note in race.ts, no steering assist (previous slice).
- Probe real browser 390x758: title->workshop, arrow keys move
  fox, bubble + bulk panel show; HUD showed 26-27FPS and
  input 198ms in the shared-CPU probe (synthetic keys) — not
  evidence for normal-quality 30FPS or N100 60FPS.
- Unverified: real-device FPS/input feel/ドパ, 390x590 real
  browser, CPU-throttled FPS, normal 30FPS per area, Intel
  N100 60FPS. No public push (batch at the end).

## 2026-12-20 10:26 UI short-screen slice (cg-short590-1027, unpublished)
- Measured the real built client at exactly 390x590 (headless
  Chromium, touch context, share-mode static build) across title,
  HUD/workshop, gamble floor, duel lobby and play plaza: DOM rects
  for every visible control plus screenshots. Before: no horizontal
  overflow anywhere; duel weapon-rule row sat under the close bar's
  fold (rect overlap 95x28px, sublabels clipped); title entries
  wrapped to two lines and the device switch wrapped to a second
  row; hall objective ran seven lines (HUD info bottom 284px),
  leaving no clear band for the workshop bubble between HUD and
  bulk-buy panel; main gamble cabinet pushed the next row's names
  to the bottom edge (top 506px).
- Fixes (short-height CSS only, plus class hooks): objective
  clamped to three lines, course timer one line with shorter bar,
  facility buttons 32px; title entry sublabels shortened to one
  line each (equal entrances kept) and device labels in Japanese
  (携帯キー/鍵盤操作, 機械戦とレート); duel head/note/name/tabs/
  lobby/weapon-box/close compressed; gamble summary/prompt/cabinet
  screen compressed. Bubble tail no longer drawn when its tip
  would land under measured HUD chrome (body already avoided it).
- After (same 390x590 measurement): zero control overlaps and zero
  horizontal overflow on all six screens; title entries 280-338px
  with device switch on one row and transfer buttons fully in
  view; HUD info bottom max 239px (hall 202px, was 284px);
  workshop bubble clear of HUD info and bulk panel in screenshots;
  gamble next row top 464px (names+screens visible); duel weapon
  rules 475-529px fully above close bar 529-572px; play plaza
  entries/categories/first game row in view, rest scrolls.
- Core regression (stub, fresh save): 1F lap cleared 4.07s,
  150->209 coins, clearBase 27 (stamp 18x1.5); headbutt tag
  120 paid 120; bulk x10 quote 226660 paid 226660, max quote=
  paid; markers: ghost payout stampBase x0.55, altar
  30,000,000 x7/level, main slot pay 600/50/10/4/4/4/4 weights
  7=4 others 16, anti-straight-drift abolished and no steering
  help in race.ts, no チー牛/Wall kick/大聖堂/星屑の泉 in client/src.
- Unverified: real-device look/feel/ドパ, bubble placement at
  every block on every floor, non-share (server) duel head height.
  No public push (batch at the end).
- Audit follow-up: share-mode notes now say 機械決闘 instead of
  the English-letter form (three spots in App.tsx).

## 2026-12-20 economy pace slice (本編/経済ペース, unpublished)
- Source check first: 二段ジャンプ tag is 900,000 (ABILITY cost
  900000 x PRICE_LEVELS[1]=1), not 60,000. Lap base 27 (stamp
  base 18 x1.5), ghost payout 55% of stamp base, start purse 150.
- Measured before (formula-exact simulator: stamp x1.5/Lv,
  まるもうけ袋 x1.35/Lv, ghost 55%, speed bonus vs par, greedy
  time-saving purchase order, continuous laps, no other income):
  optimal buying reached 二段 in 15.6 min and 壁キック in
  25.0 min at a steady 5.5s lap pace (395 coins/min start);
  36.3 / 72.9 min at par pace (202.5/min start). The 202/min
  -> 900k = ~74h straight line is bridged many times over:
  stamp levels alone multiply income x1.5 each, so income
  passed 100k/min before 二段. Root causes: a newly found
  floor's stamp ladder started at 120x2.2^(floor-1) against
  income carried up from below (bought out in seconds), perk
  price growth ~1.95-2.15 vs compounding effects, and price
  levels 1/20/80/120/260 too low for later technique tags.
- Changes (prices only; no caps added, a tag still climbs only
  with its own levels + discovered-stage price level, income
  growth alone never raises a price): stamp first tag scales
  with the floor payout, 120x(stampBase/18)^0.9 (120 / 1,400 /
  5,300 / 25,700 / 72,000 / 177,700), stamp growth x2.9/Lv;
  every workshop refinement growth +0.8; shadow-fox summon
  growth x2.45/Lv; PRICE_LEVELS 1/40/200/600/1800/5400
  (hidden 8000, summit 5400). Technique tags now 二段 90万 /
  三段 4,400万 / ダッシュ 2億6,000万 / 滑空 18億 /
  壁キック 76億5,000万.
- Measured after (same simulator): steady pace 二段 38.1 min,
  then 三段 60.4 / ダッシュ 86.0 / 滑空 108.0 / 壁キック
  122.3 min optimal; par pace 87.3 / 136.5 / 259.0 / 332.6 /
  418.2 min; skilled 4.5s pace 二段 ~33 min (pre-change
  formula family). Early jump cadence at steady pace: income
  395 -> 585 (0 min, first stamp) -> 892 (0.6) -> 1,330 (1.7)
  -> 2,003 (3.9) -> 2,997 (8.3) -> 4,502 (16.8) -> coinbag
  ladder x1.35 steps to 14,940 (17.6) -> 22,395 (22.6) ->
  55,111 (27.3) -> 82,666 (31.2) -> 155,811/min (32.4), each
  purchase x1.35-x1.53 on income/min; 二段 at 38.1 min.
  A human life (learning laps improving from par toward
  steady, workshop trips, deaths, exploration, non-optimal
  spending, partly offset by first-clear/record/seal bonuses,
  caches, shop gear and offline foxes the simulator omits)
  brackets roughly 4-5h to the summit; the simulator itself
  is an optimal-play lower bound, not a human measurement.
- Rebirth: a steady first life earns ~1.53e10 coins in the
  simulator, so rebirthGain = floor(sqrt(earned/4e6)) + 5
  emblems + 3 crown + 3 seals = ~72 shards; total-shard
  multiplier 1+0.2x72 = x15.4 on all income before blessings,
  and a simulated second life (二段 remembered, 30,000 start,
  星の加護/影の記憶 Lv3, 商いの記憶 Lv2) reaches 壁キック in
  ~7.8 min of optimal buying vs 122.3 — efficiency keeps
  compounding after rebirth (arguably too fast; left as the
  existing design, flagged here).
- ジャックポット積立: gambleJackpotRate caps at 0.999999
  (reached ~Lv913; Lv100000 still 0.999999, never >=1). The
  main slot itself adds a fixed 2% of each bet to the pool
  (no upgrades, per the settled spec; the upgrade list is not
  sold in the hall UI). At the cap rate a 100-coin bet adds
  99.9999 to the pool and a miss still loses the full 100
  from the purse; pool EV per spin is rate x bet < bet, and
  777 lands on ~0.032% of spins, so losing never disappears.
  No change needed.
- Regression (stub canvas, fresh save): clearBase 27 /
  stampBase 18, ghost payout 10 (=55% of 18 rounded), altar
  30,000,000 then x7, headbutt stamp tag 120 paid 120, bulk
  x10 coinbag quote 3,717,410 paid 3,717,410, goal-ledge
  clear at 5.5s paid 50 (27 base + 9 speed + 14 first-clear).
  Markers: slot pay 600/50/10/4/4/4/4 weights 7=4 others 16,
  no チー牛/Wall kick/大聖堂/星屑の泉 in client/src, anti-直ドリ
  abolished and no steering help notes unchanged in race.ts.
  Full-route 1F lap drive was not re-proven in the stub this
  slice (route untouched; previous slice drove it clear).
- Existing saves keep every level/coin; only future tags move.
  Unverified: real-device lap pace, human time to 二段/summit,
  ドパ of the new cadence, second-life speed in real play.
  No public push (batch at the end).
- Human-pace basis for the ~5h summit (explicit assumption,
  same simulator): a first life averaging a 6.5s lap cycle
  (lap + return + occasional death, improving from par 8s
  toward steady 5.5s) reaches 二段 53.2 / 三段 85.7 /
  ダッシュ 152.4 / 滑空 184.6 / 壁キック 211.5 min of pure
  optimal farming; adding 30% non-farming time (workshop
  trips, exploration, reading, non-optimal spending, partly
  offset by bonuses/caches/offline foxes the simulator
  omits) gives ~275 min ≈ 4.6h. At a 6.0s average cycle the
  same arithmetic gives ~234 min ≈ 3.9h; never improving
  past par pace bounds it at 418 min optimal. So ~5h is the
  slow-learner end of the bracket, not the optimal bound.

## 2026-12-20 gamble slice (ギャンブル, unpublished)
- Main slot unchanged and verified: no upgrades (payoutMul=1,
  machines=1, pool fixed 2%), pay 600/50/10/4/4/4/4, weights
  7=4% others 16% each (rarity never scales with pay among
  non-7). Exhaustive grid test over all 7^9=40,353,607 grids:
  payout>0 iff a real line triple, 0 violations; weighted
  P(any triple)=11.73% (display says ~12%), EV=1.7485x/spin
  (+2% pool => ~1.77x), P(777 line)=0.0319%. Display paytable
  = settlement table (same SYMBOLS array). Probe spin settled
  a miss at exactly the 1.5-coin bet, no triple shown as win.
- Per-cabinet return (Monte Carlo 30k-200k sessions/rounds,
  power=0; chip games per round, score games per session):
  before -> after this slice. Main slot 1.7485 (fixed spec).
  Roulette red/black 1.15, number 1.17 (42/36). Horse 1.11-1.13
  all picks. Wheel 2.42 -> 1.167 (segments now sum 14/12,
  max 8x, half the wheel pays; display updated). Scratch
  2.06 -> 1.20 (pays 8/3.5/1.8/1.0/0.7/0.5; display updated).
  Bingo 1.36 -> 1.11 (line 2.2x -> 1.8x; display updated).
  Crash 1.12 at any cashout. Blackjack ~1.07/hand (stand-17).
  Poker session 1.64 -> 1.15 (divisor 700 -> 1000). High-low
  1.49 -> 1.12 (900 -> 1200). Mini-slot random-stop 1.58 ->
  1.15 (400 -> 550; timing skill can beat random). Dice
  no-reroll 0.89/session (divisor 950 kept; reroll strategy
  raises it, win chance 32% even without). Pachinko ~1.21
  (comment-measured avg score ~1700 / divisor 1400; not
  re-measured in probe this slice). Pusher divisor 700,
  physics score not Monte-Carlo'd — unverified. Side streak
  bonus cut +10%/cap80% -> +5%/cap30%.
- Auto/idle: sitting/cash-out untouched returns exactly the
  fee (1000 chips = 1.0x, streak bonus requires >1.05x);
  score cabinets have no auto and leaving forfeits the fee;
  a losing streak loses the full stake every round (no
  consolation). Auto play EV is positive by design — the
  user's settled direction is a winnable hall (main slot
  600/50/10/4 at 7=4%/16% is itself 1.75x) — so this slice
  bounds it instead of reversing it: no side cabinet now
  exceeds ~1.20x/round. Auto 100 rounds at 50 chips settles
  roulette 1.84x / wheel 1.90x / scratch 2.14x / bingo 1.49x /
  horse 1.61x of fee (was wheel 8.85x, scratch 6.89x, bingo
  2.86x). Per minute at a 1%-of-purse stake: main slot
  ~+18%/min of purse EV (2.54s cycle, 23.6 spins/min),
  scratch comparable (~19%, 0.63s cycle), wheel ~8%, bingo
  ~1.3%; tower income at 1F steady pace is ~395/min flat
  (not purse-scaled), so early on the slot out-earns laps
  in EV while laps remain the only way to raise the purse
  base and techniques — flagged, not changed, because the
  paytable/probabilities are the user's fixed spec.
- Auto pacing verified in source: main slot 1.6s spin +
  0.75-4.0s result pause by tier (演出 never cut); side
  cabinets 55-450ms rounds + 70-120ms gaps. Reels travel
  downward (reel-drop, strip enters from top, settles with
  bounce; mini-slot symbols stream top-to-bottom). Tier
 演出: main slot tier1/2/3 flash+fanfare+count-up+big-win
  overlay at >=8x, side finish tiers at >1x/8x/30x.
- 積立 regression: gambleJackpotRate caps 0.999999 (Lv913+,
  Lv100000 same); main pool fixed 2%/bet; at cap rate a miss
  still loses the full bet and pool EV < bet. Roulette result
  is 1+floor(rand*36) for both shown and settled numbers —
  no 0 pocket, 1-18 is exactly half the wheel; dice 1-6,
  bingo balls 1-75, crash point >=1.12 capped 100.
- Core regression: lap base 27 (18x1.5), 二段 900,000 and
  the raised technique tags intact, stamp tags 120/350/
  1000/3000, altar 30,000,000 x7, default purse 150, no
  チー牛/Wall kick/大聖堂/星屑の泉 in client/src, anti-直ドリ
  abolished notes and no-steering-help unchanged in race.ts.
  Headbutt/bulk price equality and goal-ledge reward were
  stub-verified last slice; price functions untouched here.
- Unverified: pachinko/pusher session EV in real play,
  real-device ドパ/feel, dice EV with optimal rerolls,
  poker EV with optimal holds. No public push.

## Duel slice (2026-12-20, unpublished — no public push)

Rating, verified against the sandbox server actions
(onlinesync, unique test players; sandbox rows never ship):
- Rated queue -> ratedCancel -> cancelled -> ratedCpuResult
  "win": rating 1500 -> 1516 (delta +16, ratedWins 1, ack).
  Re-reporting the same win: still 1516 (no double pay).
- Same flow with "loss": 1500 -> 1484 (delta -16).
- Casual duel and FFA entries reporting a win: rating stays
  1500, no ack — only a timed-out rated queue settles.
  Team/manual-CPU share that path (no pending state), and
  the heartbeat never writes rating (resolution paths only),
  which was the old "win but rating does not rise" cause.

Changes (client/src/game.ts only):
- Rated recruiting is 20s before the CPU fallback (was 60s),
  remaining seconds on screen, fox moves freely meanwhile.
  Online FFA/team recruiting was already 20s (lobby shows
  "20秒募集して最大8人"); spectate entry sits in the same
  lobby (locked until stage 3, like the duel itself).
- Gun homing now bends toward the target's predicted
  position (velocity x flight time x 0.9), not its current
  position. Measured with the real homingTurn/aimAssistAngle
  (600px, bullet 900px/s, target strafing 260px/s, aim error
  sigma 0.06 rad, 62x64 body box, 20k shots each):
  full manual lead: bare 71.6%, old position homing 6.1%,
  new predicted homing 99.9%. No manual lead: bare 0%,
  assist+new homing 63.4%. Half lead: bare 12.0%,
  assist+new homing 99.6%. Static target sigma 0.06:
  bare 64.9%, assist+homing 99.9%. Caps unchanged
  (cone 0.38 rad, turn 0.7 rad/s, total 0.18 rad), so a
  direction change still dodges; constant strafing is
  simply hittable now, as "guns easy to hit" requires.

CPU / match flow (source-verified; live CPU duel could not
be driven in the probe because a fresh save has the duel
locked until stage 3 and the sandbox cheat needs the
device secret):
- Bots route with a Dijkstra waypoint graph, take cover,
  dodge, lead aim; parameters interpolate by continuous
  skill (reaction floor 0.18s). checkCpuMatchEnd plus the
  150s cpuMatchDeadline guarantee an idle opponent's match
  resolves. Respawn places the victim on one side of a
  mirror pair (>=800px apart, spawn protection) and
  re-places the killer on the opposite side, both ways.
- Countdown is 3s, small, fox not frozen (countingDown
  guard). Online leave is locked mid-match (onlineLocked),
  winner shown then return to the gathering hall.
- Sword-only: bodyBoostOff disables body skills, melee
  needs no aim. Two-weapon swap, markers self gold diamond
  / ally blue circle / enemy red triangle, minimap with
  legend, spectate all/follow/free + player switch + zoom
  + lobby return all present in source and lobby UI.
- Duel entrance is a title-screen peer of the gamble hall
  and play plaza (audit capture).

Core regression: price/economy/gamble code untouched this
slice (diff is duel wait + homing only); markers for shadow
fox 55%, altar, slot 600/50/10/4, double jump 900,000,
no steering assist, no チー牛 text re-checked by grep.
Unverified: real two-device online feel, CPU duel live
finish in probe (locked save), spectate live, real-device
gun feel. No public push.

## Minigame slice (2026-12-20, unpublished — no public push)

Inventory: 53 kinds in code, 40 published in the plaza
(PLAY_PUBLISHED quality gate, user 2026-12-19: only
standalone-sellable games publish; the rest stay in code
unpublished, gamble kinds live in the gamble hall instead).
Published 40, graded by mechanic (competitiveness = outcome
decided by skill; all share the same economy below):
- PVE weapon (defense/boss/danmaku/sniper/slash): aim +
  dodge, weapon choice matters. A-
- Versus CPU (airhockey/billiards/baseball/soccerpk/boxing/
  ski/hitblow/connect4/pong): direct CPU opponent, reads and
  timing decide. A- (connect4 CPU searches ahead)
- Skill (fishing/archery/golf/bowling/crane/stack/darts/
  math/tightrope): timing/aim, gear tiers visibly help. A-
  Golf verified 18 courses in source.
- Cards (speed/memory/daifugo/oldmaid): speed driven live
  in probe (below); memory/daifugo CPU turns + rules
  (8切り/革命) in source. B+
- Board/puzzle (reversi/gomoku/merge/mines/match3/blocks):
  CPU or score attack, decisions decide. B+
- Action (breakout/snake/maze/whack/rhythm/shooting):
  reflex + routing, combo feedback. B+
No published game is luck-only; luck kinds are unpublished
in the plaza (hall only). Nothing needed unpublishing this
slice; two stale payout texts fixed (wheel 12x->8x,
scratch 7s 15x->8x, matching the gamble-slice settlement).

Economy (playRewardMult = 9 * ratio^1.8, ratio = score
normalised; breakeven ratio 0.295):
- Idle: score 0 -> reward 0, fee lost. All-in idle loses
  the purse; all-in requires a two-step confirmation
  (probe: button labelled 確認あり, confirm panel in code).
- Losing to the rival pays no win multiplier (1.0 vs
  1.2-2.2 by rival level), streak/featured bonuses only
  on wins. A decent losing score can still return part of
  the fee (skill reward by design); pure idle/lose-always
  with no score cannot profit.
- Rival: closest online best, else CPU target by level
  (弱い0.6x/普通1x/強い1.35x/最強1.7x of PLAY_RIVAL_TARGET).
  Plaza rating starts 1500 (probe screenshot: レート1500),
  Elo K=32 vs rival rating. Online ranking verified in
  sandbox: submitplayscore speed 900 accepted rank 1,
  getplayranking returns it.
- Gear shop: numeric effect text before buying
  (gearEffectText, same formulas as the games, +4%/tier
  prize), owned gear + rating + bests survive rebirth
  (rebirth keep-list in game.ts).

Probe (390px wide): plaza top, card category, speed entry
(rival levels/fees/all-in/ranking buttons) and speed in
play all render without overlap; CPU progressed while the
player idled (24 vs 25 cards), 180s timeout + both-stuck
pile flip guarantee resolution, quit forfeits the fee.
390x590 exact height not re-driven this slice (short-screen
CSS from earlier slice untouched); memory/daifugo/golf
full playthroughs not driven live (source + entry only).
Core regression: economy/gamble/duel code untouched except
two play.ts description strings; markers re-grepped.
Unverified: real-device feel/ドパ per game, full
playthrough of every published kind. No public push.

## Guidance + technique gates slice (2026-12-20, unpublished)

Fresh-state probe (390px): title flow cards (lap -> coins ->
headbutt -> fox/technique), entering the tower shows one
objective line only ("右のアスレを1周するとコインが跳ねる…
二段ジャンプまであと90万枚 (0%)" + progress bar), purse 150,
"1周 +27枚", workshop blocks left with price tags
(120 stamp / 240 bag / 300 / 1000 / 1100 / 1200 / 1500 /
90万 double jump), course entrance at the right, centre of
the screen clear. Pause menu verified live: 目覚めの場所へ
戻る (latest spawn) / 今いる階の工房へ戻る / 1ステージへ
戻る all present.

Physics measured from the real constants (GRAV_RISE 2910,
GRAV_FALL 3700, JUMP_VEL 1010, air jump 0.92x, apex hang):
- Jump apex: single 181px, double 335px, triple 489px
  (gear jump cap +8% -> single 195px, still far below the
  double-jump shelf band; no outfit leaps a technique gate).
- Horizontal: run-jump 260px, dash-jump 798px (dash 780px/s
  x 0.55s, gravity suspended) — dash beds are sized between.
- Glide: dive 1s (751px) -> flare recovers 751px (100%);
  dive 2s (1571px) -> recovers 1571px (100%). Energy bank
  0.92x of dive fall, spent 1:1 as climb.
- shouldOpenGlide (real exported function): triple jump
  remaining -> false; all air jumps spent -> true; held
  from ground -> false; grounded -> false.
- Wall kick: only carved chimney walls (icon wallkick),
  vy = -1.03x jump, wall slide caps fall at 200px/s;
  ordinary walls cannot be kicked, so gates cannot be
  bypassed elsewhere. Each floor's course is shaped so the
  previous floor's technique is physically mandatory
  (design contract at the top of game.ts, margins include
  max gear + springs).
- Drop-through: one fresh down press descends exactly one
  one-way shelf; holding down never chains floors.

Layout/camera (source): workshop left, course right,
move door far west (forward unlocks on clear, return always
open), gathering hall on 1F left inside its sealed room,
camera clamped to the current district, huge numbers via
fmtNum (万/億/兆…), objective is a single line + bar.
390x590 exact height not re-driven this slice (probe is
390x758; short-screen CSS untouched from earlier slice).
Full fresh 1F lap drive not repeated this slice (verified
in the economy slice; route code untouched since).
Unverified: real-device feel, per-floor gate playthrough
with/without each technique by hand. No public push.

## Kart camera + background slice (2026-12-20, unpublished)

Camera measured headlessly (real stepRace physics, autopilot
full 3-lap races, kart centre projected with the renderer's
own camera math, 390x590; physics is fixed 60Hz so 30/60fps
render sampling differs only in which frames are shown):
- Before: kart centre offset max 205.1px (30fps) / 205.6px
  (60fps) across the 5 courses — past the 195px half-width,
  i.e. the kart centre left the screen on ice bends; RMS
  37.6px both. Sharp steer (full right drift 0.8s, full left
  0.8s): max offset 37.8px, max |x-camX| 0.164. Lane-change
  step response: cam 50% at 100ms, 90% at 333ms (30fps) /
  317ms (60fps). Steady offset at x=1: 6.4px (0.98 applied
  twice).
- Cause: the 3D look target sat 38 world units up the
  tangent, so on bends the yaw aimed away from the kart.
- Fix: yaw aims 10 units ahead of the kart with the pitch
  held at the old framing (tan 0.187 + glide lift), cam.x
  follow is an exact exponential at rate 10/s, and the
  double 0.98 on the camera position is removed.
- After: max offset 85.9px (30fps) / 86.0px (60fps), RMS
  15.9px both, zero frames past 100px on ice (was 397).
  Sharp steer max 15.7px, |x-camX| 0.124. Step response
  50% at 100/83ms, 90% at 233ms both rates. Steady offset
  5.3px. Lap times and finishes unchanged (physics of the
  kart untouched).
- Probe (390px): garage -> GP start -> countdown -> driving
  at 87km/h, kart near frame centre, sky/mountains/road
  scrolling, minimap tracking.

Background conditions:
- Course switch: trackById caches one TrackData per course
  (identity checked for all 5); ensureWorld rebuilds when
  the track object or detail changes; theme read from
  s.track every frame. No stale-course path found.
- Lap crossing: frameAt(dist) vs frameAt(dist+len) max
  delta ~1.2e-12 on all 5 courses (closed loop, exact).
- Quality switch (performance/normal/pretty): setQuality
  invalidates worldDetail/kartDetail so geometry rebuilds
  at the new detail; sky gradient drawn at every quality.
  drawRace fallback smoke: 320 frames (5 tracks x 4
  qualities x 4 sizes x 4 lap positions incl. lap crossing,
  bgOffset -2..+2) with zero errors.
- Resize: 3D viewport/aspect read canvas size every render.
  Reproduced and fixed two fallback-painter bugs: (1) the
  2D fallback drew with renderScale while the canvas was
  sized by the budget-capped effScale, cropping the right/
  bottom edges on large windows — now draws with the scale
  the canvas was sized with; (2) bgOffset goes negative in
  left bends and raw % parked stars off-screen (29/70 at
  bgOffset -3, now 0), snapped the sun 0.18 of the width
  at wraps (now max step 0.00028), and teleported the
  tower on-screen (now wraps only off-screen both sides).

Regression (same harness):
- All 5 courses: player finishes 3 laps (139.8/122.1/111.0/
  103.8/119.3s), CPUs 7/7 finish on every course, wall
  contact 0 steps, grass 0 steps, at both 30 and 60fps
  sampling.
- SJ: armed drift-start surges (sjSurgeT 0.48, speed
  2745->3069); unarmed does not (sjSurgeT 0).
- Drift charge 1s held: straight 0.4810 = curve 0.4810
  (no anti-straight-drift term).
- Coins: coinBoost 0/1/10 coins = 1.00/1.01/1.10 (+1%/coin).
- No steering assist: no-input 0.5s latVel 0.800->0.799;
  counter-input reverses to -1.550; offsets x=+/-0.9 with
  no input stay at +/-0.900 (no centre pull).
- Core markers re-checked in source: lap base 27 (stamp
  base 18 x1.5, shadow fox 55% of stamp base), altar
  30,000,000 x7^lv, main slot 600/50/10/4 with 7 at 4%
  and others 16%. Main-game route/economy code untouched
  this slice; fresh 1F lap and headbutt/bulk-buy price
  equality were verified in the immediately preceding
  slices and not re-driven here.
Unverified: real-device lag/feel/FPS and dopa (simulation
and probe are not proof), 2D fallback on a real no-WebGL
device, quality switching mid-race by hand. No public push.

## 2026-12-20 economy pace re-verification (cg-econpace-1209, unpublished)

Re-done from source because the queue's earlier economy record
had no matching build (照合確定 2026-12-20 12:09); its numbers
were not used as premises. Source state found: 二段 tag
900,000 (cost 900000 x PRICE_LEVELS[1]=1), lap base 27
(stamp base 18 x1.5), shadow fox 55% of stamp base, start
purse 150, stamp x1.5/Lv, まるもうけ袋 x1.35/Lv.

Method: formula-exact simulator transcribed from game.ts
(COURSES/ABILITIES/PRICE_LEVELS/PERKS/unitCost/ghostCost/
ghostSpeedCost/clearBase/ghostPayout/speedBonusRate/price
discounts), beam search (width 140) over purchase sequences
per floor — near-optimal buying, continuous laps on the
current floor, foxes on every discovered floor, no
first-clear/record/seal/cache/shop/offline income (those
only shorten real times). One-step greedy was also run and
is slower (human-ish buying); beam is the optimal bound.

Before this pass (PRICE_LEVELS 1/40/200/600/1800/5400,
stamp growth 2.9+0.02/floor): beam steady 5.5s lap 二段
24.3 / 三段 42.1 / ダッシュ 60.1 / 滑空 74.5 / 壁キック
83.8 min; human 6.5s cycle 34.3 -> 119.8 min farming
(+30% non-farming = ~2.6h). The 202/min -> 90万 bridge is
not the problem — income jumps carry it — but each later
technique arrived sooner than the one before (intervals
24/18/18/14/9 min steady): later techniques were too
light against the ~5h first-life target.

Change (client/src/game.ts only; no caps added; a tag
still climbs only with its own levels + discovered-stage
price level, never because income grew; floor 1 untouched
so 二段 stays 90万 and the early jump cadence is identical):
PRICE_LEVELS 1/90/550/2000/7000/21000 (hidden 30000,
summit 21000) and stamp price growth 2.83+0.09/floor
(floor 1 unchanged at x2.92; floor 5 x3.28). Technique
tags: 二段 90万 / 三段 9,900万 / ダッシュ 7億1,500万 /
滑空 60億 / 壁キック 297億5,000万 (paid prices in the sim
are lower where 商いの札 discounts them).

After, beam optimal farming time to each technique:
- steady 5.5s lap: 24.3 / 56.4 / 94.3 / 132.0 / 162.1 min
  (intervals 24/32/38/38/30 — hesitation kept, not shrinking)
- human 6.5s cycle: 34.3 / 80.9 / 134.7 / 189.0 / 232.8
  min farming; +30% non-farming (workshop trips, learning,
  exploration, non-optimal spending, partly offset by the
  bonuses/caches/offline foxes the sim omits) = ~303 min
  ≈ 5.0h to 壁キック/summit approach
- human 6.0s cycle: 194.5 farming, ~4.2h with the same 30%
- par pace (never improves): 391.2 farming (upper bound)
- skilled 4.5s: 108.2 farming
Real human buying sits between beam-optimal and greedy,
so ~5h is the slow-learner end, not a guarantee.

Early jumps (steady, beam, floor 1): income/min 395 ->
599 (0.0分, 刻印 x1.52) -> 804 (0.4, 袋 x1.34) -> 1,199
(0.8) -> 1,623 (1.3) -> 2,427 (2.0) -> 3,274 (2.7) ->
5,099 (3.7, 刻印 x1.50) -> 7,436 (4.9) -> 11,153 (6.1)
-> 15,887 (7.4) -> 23,828 (9.0) -> 34,010 (10.7) ->
50,994 (12.9) -> 77,987 (15.0) -> 135,713 (18.0, 刻印
x1.50) -> small refinements to 155,811 (18.5); 二段 at
24.3 after a ~5.8 min save. Largest gap between x1.33+
jumps is ~2.2 min; no dead stretch before 二段.

Rebirth: steady first life earns ~4.98e10 in the sim, so
rebirthGain = floor(sqrt(earned/4e6))=111 + emblems 6 +
crown 3 + seals 3 = ~123 shards; total-shard multiplier
1+0.2x123 = x25.6 on all income before blessings. Beam
second life (二段 remembered + 3万 start + 星の加護Lv3/
影の記憶Lv2/商いの記憶Lv2, 26 shards spent) reaches
壁キック in 4.1 min steady; even with no blessings bought
(shard multiplier only) 6.3 min vs 162.1 — efficiency
keeps compounding after rebirth (very fast; existing
design, flagged, not changed this slice).

ジャックポット積立 settlement: gambleJackpotRate caps at
0.999999 (Lv913 and Lv100000 both 0.999999, never >=1);
at the cap a 100-coin bet adds 99.9999 to the pool and a
miss still deducts the full 100 (onBet deducts, onWin
only when effMul>0). The main slot itself uses a fixed
2% pool rate with no upgrades (gamble-hall-ui poolRate),
so a 100 bet adds 2 to the pool and a miss loses 100.
Losing never disappears at the cap. No change needed.

Core regression (stub canvas, real Game, fresh save):
clearBase 27 / stampBase 18 / ghost payout 10 (55% of 18
rounded); floor-1 tags 刻印120 / 袋240 / 韋駄天300 /
影狐速さ1000 / 影狐1500 / 幸運1200 / 影の鈴1100 / 二段
900,000; headbutt 刻印 tag 120 paid 120 (150->30);
bulk まるもうけ袋 x10 quote 3,717,410 paid 3,717,410;
fresh 1F lap driven over the authored shelves cleared
in 5.16s, coins 150->202 (+52 = base 27 + speed 11 +
first-clear 14). Markers: shadow fox 55%, altar
30,000,000 x7/Lv, main slot 600/50/10/4 with 7 at 4%
and others 16% and fixed 2% pool (no upgrades), no
anti-直ドリ term, no steering assist notes changed, no
チー牛/チーズ牛丼/Wall kick/大聖堂/星屑の泉 in client/src.
Existing saves keep levels/coins; only future tags on
floors 2+ move. Unverified: real-device lap pace, human
time to 二段/summit, ドパ of the cadence, second-life
speed in real play. No public push (batch at the end).

## 2026-12-20 gambling measurement (cg-gamble-1230, unpublished)

Method: formulas transcribed from source at hall power=0; main slot
exhaustive over all 7^9=40,353,607 grids; chip/score cabinets Monte
Carlo (4k-400k trials), pachinko/pusher physics replicated at dt=1/60.
Script: /tmp/gamble-sim.mjs (+ /tmp/gamble-remeasure.mjs).

Main slot:判定 mismatches 0 (pay>0 iff a real line aligns, amount =
sum of aligned lines). RTP 1.7485 without pool, ~1.7688 with the 2%
pool+reseed. P(any triple)=11.73% (display 約12% ok), P(777 line)=
0.0319%. Weights 7=4%, others 16% each; pays 600/50/10/4; payoutMul=1,
machines=1, poolRate fixed 0.02 — no upgrades in effect (GAMBLE_UPGRADES
defs exist in game.ts but no UI sells them). Miss loses the full bet;
pool addition never refunds the purse, so near-cap pool cannot erase
a loss. Auto: spin 1.6s (reach 2.4s) + pause 0.75-4.0s by tier, count-up
0.6-1.3s inside the pause; reels travel downward (reel.tsx).

Per-machine return before fix (session = bounded rounds, or 60s auto
for chip cabinets at internal bet 50):
- roulette red 1.99/60s (per spin EV 1.15, win 50%), number 1.66 (1.167)
- horserace fav 1.09, long 1.13 per 60s (per race EV 1.11-1.13)
- wheel 1.45/60s (EV 1.1667, pay>0 exactly half, 8x present)
- scratch 2.19/60s (EV/ticket 1.203, profit 40%)
- bingo 1.06/60s (EV/card 1.100, profit 44.7%)
- crash EV/flight 1.12 at every auto-cashout (display 約112% ok, cap 100x)
- blackjack 5 rounds bet100: 1.045, win 51%
- poker 3r hold-hint 1.227, highlow optimal 1.121, minislot random 1.138
- dice hold-pairs 1.812 (win 98.4%) — excessive
- pachinko mid 3.226 (weak 2.409, strong 4.186) — excessive
- pusher 10.557 at 30s, unchanged at 60/120s — excessive
- streak bonus up to +30% was near-permanent on score cabinets
- chip auto unbounded: roulette/scratch compounded chips ~2x/min
  unattended (median log growth), dwarfing main slot 1%-bet auto
  (x1.096/min median purse growth)

Display vs settlement: all cabinet/seat/in-game numbers matched except
horserace "大穴は20倍" (actual odds 22.4x) and blackjack multipliers
(2.3x/3.2x) shown nowhere. Roulette result strictly 1..36, no zero.
Idle: untouched chip cash-out returns exactly the fee (mul 1.0), score
0 returns 0, sitting at a cabinet charges nothing.

Fixes: divisors pachinko 1400->4000, pusher 700->6700, dice 950->1550,
poker 1000->1100 (normal session ~1.10-1.12x); pachinko launch
strengths 175/305/435 -> 250/305/360 (weak/mid/strong ~0.97/1.10/1.20);
streak bonus +5% cap30% -> +2% cap10%; chip-cabinet auto runs in
bursts of 30 rounds then stops with a message (roulette/scratch also
sit 450ms on the result; cycles ~0.87/0.95s, still faster than the
main slot's 2.35s miss cycle, presentation not cut); horserace text
shows the real 22.4x; blackjack paytable line added; pachinko HUD
estimate divisor matches settlement (4000). No RTP reduced below 100%;
per-round pays unchanged.

After fix: auto-30 burst RTP roulette red 1.251, number 1.282, wheel
1.298, scratch 1.340, horse fav 1.193 / long 1.257; score sessions
~1.10-1.12x; repeated-session ceiling with streak ~1.21x.

Core regression: fresh 1F lap clear, clearBase 27, head-butt tag 120 =
paid 120, bulk coinbag x10 quote 3,717,410 = paid. Markers: shadow
fox 55%, altar 30,000,000x7/Lv, main slot 600/50/10/4 no upgrades, no
steering assist / anti-straight-drift / チー牛 text, wall-kick English
only in comments. Probe: hall floor + pachinko seat (4,000点 break-even
text) visually confirmed. Unverified: real-device ドパ, real-session
settlement feel, physics at real frame rates.

## 2026-12-20 duel verification (cg-duel-1246, unpublished)

Only change: rated-search text said 60秒募集 in three places
(game.ts toast, App.tsx lobby + help) while duelWaitLimit() is 20s —
text corrected to 20秒. Everything else verified, not changed.

Server actions driven live (sandbox DB, fake players):
- Rated A/B both 1500 paired (matched, mirror slots 0/1). B stopped
  heartbeating >12s: disconnect resolution A 1500->1516 (+16),
  B 1500->1484 (-16), ratedWins/Losses recorded; repeat heartbeats
  left both ratings unchanged (no double settlement).
- Rated CPU: C waiting -> ratedCancel -> cancelled -> ratedCpuResult
  win settled 1500->1516 (+16), ack true; resending the same result
  left 1516 (consumed once).
- FFA entry accepted server-side (mode ffa, capacity 8 in source).
- Rating writes exist only in resolveRatedMatch/settleRatedCpu;
  casual/FFA/team/manual-CPU paths never write rating (source), and
  a manual CPU win in the client harness queued no rated result.

Client harness (real Game, stub canvas, duel unlocked via discovered):
- Fresh save: duel locked until stage 3 (by design).
- CPU idle player, difficulties 0-3 x2 runs: every match settled —
  bot 3KO in 20.6-124.8s, or the 150s deadline (153.0s incl. count)
  with the bot ahead 1-0; idle player lost every time. FFA CPU idle
  settled 53.2s, team2 60.1s, team4 23.9s. Bot AI counters show
  switches/dashes/jumps/shots/swings (perception memory, waypoint
  routing, weapon choice, dodge, retreat in source).
- Respawn distance to opponent measured 787-2199px (mirror pair,
  killer re-placed opposite side, spawn protection 2.2s).
- Countdown: 0px movement and no projectiles during the count;
  160px in 0.5s after. Count is 3s, display guarded to <=3.5s.
- Weapon swap R mid-match: pachinko -> bokken. Sword-only without a
  melee weapon refused; with bokken enters and bodyBoostOff=true.
  Melee sector drawn = hit sector (shared meleeArc, tip <= range).
- Spectate: enter, free mode, zoom 1.5, cycle target, reset
  (all/1.0), leave to lobby all worked in harness.
- Rated fallback client: startCpuFallback skill from rating
  (1500 -> 1.14), win predicted 1516, abandon = loss predicted
  1700->1684. End of match: banner 3.2s then flyToHall (集いの広間).
- Leave lock: onlineLocked() true only while a rated pairing or a
  started online match with a present enemy runs; recruiting and
  waiting are free to leave (source).
- Homing hit-rate (8000 trials, strafing/jumping target, aim error
  ±0.035rad): aim-at-position bare 58.9% / aim-assist 63.6% /
  assist+homing 67.0%; aim-with-lead bare 61.4% / assist 61.5% /
  assist+homing 65.6%. Homing helps both aim styles and does not
  undo manual lead. Caps: cone 0.38rad, turn 0.7rad/s, total 0.18rad.
- Enemy/ally/self markers ▼/●/◆ in source (AFFILIATION_MARKS).

Core regression: fresh 1F clear, base 27, head-butt 120=paid,
bulk quote 3,717,410=paid, markers intact. Probe: duel lobby shows
20秒募集 text. Unverified: real two-device online play, real-device
gun feel, spectate with live fighters.

## 2026-12-20 main-course quality slice (cg-main-goal-1259, unpublished)

Changed files: client/src/game.ts, client/src/App.tsx,
DATA-PLAN.md. No public push (batch at the end, per user).
Gambling bet input and minigames untouched.

Changes:
- One goal at a time: objectiveText() for the tower floors
  now returns a single next step (lap -> head-butt the stamp
  -> save for the technique with % -> learn it at the gold
  shelf -> climb the roof to the door), dropping the emblem
  count, facility list and side notes from the HUD line.
  App.tsx renders it on its own line at 16px black (18px in
  パフォーマンス), up from 12.5px inline. Probe screenshot:
  fresh save reads 「右のアスレを1周してコインを受け取る」
  large under the place name, centre of the field clear.
- First-lap payoff: first-clear bonus is now the lap base
  again (was half), one lump per floor per life, so farming
  pace toward technique prices (二段 90万, ~5h summit) is
  unchanged. The payout popup names every part paid
  (速さ/初回/最速/印/幸運) and a coin fountain (fxLevel
  budget: perf 0 / light 3 / normal 6 / pretty 12 cached
  medallion blits) makes the lump visible.
- Landing dust at every quality below きれいMAX (ring kept
  there; perf spawns none), one expanding ring on a bought
  block's struck face, phone bubble type 13.5->15px body
  (title 17, status 16.5) with the HUD-avoiding placement
  search unchanged, camera keep-in margin 120->140px /
  110->120px so dash/glide never pin the fox to the edge.
- Floor-4 glide landing 860->940 (see gate evidence).

Verification (stub canvas, real Game, fresh save, no cheat):
- PASS 1F lap driven 5.15s: coins 150->215 (+65 = base 27
  + speed 11 + first 27), popup 「Aランク 5.15秒 +65枚
  （速さ+11・初回+27）」 matches payment. Objective then
  「刻印ブロックを頭突きする（120枚）」; head-butt tag 120
  paid 120; objective then 「二段ジャンプまであと90万枚
  （0%）」. Bulk coinbag x10 quote 3,717,410 = paid.
- PASS markers: clearBase 27 / stampBase 18 / ghost payout
  10 (55% of 18), 二段 900,000, altar 30,000,000 x7/Lv
  (Lv1 210,000,000), main slot 600/50/10/4 weights 7=4%
  others 16% fixed 2% pool no upgrades, no anti-直ドリ /
  steering-assist / チー牛 / チーズ牛丼 / Wall kick /
  大聖堂 / 星屑の泉 text in client/src. Workshop blocks
  already carry illustrated medallion faces (probe shot);
  パフォーマンス keeps its plain box + oversized tags by
  design.
- Gates, beam search over real physics (83ms human-rate
  input chunks, width 150, 14.2s horizon, coins 0 so a
  head-butt cannot buy the gate open):
  - with technique: F1 double 5.9s, F2 triple 3.9s,
    F3 dash 2.7s, F4 glide 2.8s, F5 wallkick 2.8s,
    F6 graduation 2.6s — all REACHED the forward door.
  - without: F1 NOT reached (closest 119px, highest feet
    946/1062px), F2 NOT reached (closest 557px, 764px).
  - FAIL (physical purity): F3 without dash, F4 without
    glide and F5 without wallkick still REACHED the door
    in search — via upper-block-top triple jumps (F4's
    860 landing was 432px over block tops, inside the
    ~470px triple apex; raised to 940 = 512px, past full
    jump gear ~508, which closed that route), dash-up
    along the seal wall, and glide+dash climb (a user
    feature). Progression still cannot pass: the forward
    door is locked until the technique is bought —
    verified live at the F3 door (position unchanged,
    toast 「ダッシュを覚えると開く」). Sealing the climb
    itself needs geometry that also blocks dash-up /
    glide-dash, which would fight those techniques;
    left as a recorded fail, not hidden.
  - PASS glide priority: shouldOpenGlide false with a
    triple jump left, true once spent, false on hold-only.
  - PASS fall respawn (deaths 1, back at course start),
    returnToSpawn, returnToWorkshop.
- Perf, same stub scenes before/after (ctx calls/frame):
  workshop normal 88->88, light 62->62, perf 109->109,
  pretty 1032->1031; course run 320->321, 295->297,
  75->75, 1425->1433 (landing dust); clear payoff
  particles 18->23 / 7->8 / 4->4 / 77->97 with calls
  339->323 / 202->202 / 111->111 / 1354->1367. Light and
  パフォーマンス budgets unchanged; cull / static layers /
  HUD diff emission untouched. Stub ms is not GPU time.
- Audit pass, mobile overflow 0; probe entered the tower
  and the single large objective + illustrated blocks read
  clean. Exact 390x590 visual: 未確認 (probe viewport is
  taller; short-screen CSS clamps the objective and hides
  the efficiency line). Real-device FPS / feel / ドパ:
  未確認.

## cg-gate-seal-1326 技ゲート物理必須化（2026-12-20、未push）

変更ファイル: `client/src/game.ts` のみ（+本記録）。公開pushなし（最後にまとめて公開の方針）。
ギャンブル賭け金入力・ミニゲームは範囲外で未変更。

### 変更内容
- 滑空ダッシュのエネルギー漏れ修正: ↑ダッシュが蓄え切れでも加速し続け、plain
  滑空ダッシュが蓄えの1.9倍+240を返していたため、壁面を無限に登れた。
  ↑ダッシュは小跳躍から蓄えを1:1で消費して加速、plainは1.1倍変換、
  滑空入口の蓄え上限180→60。潜った分だけ登り返す仕様は維持。
- 3階・6階ダッシュトンネル下に棘床スラブ（上面560・棘586）: 上段ブロック
  天面428からの弧が天井下を抜けて着地していた経路を封鎖。平ダッシュは
  棘の上を通過、ボンク跳びは天井で勢いが殺され296px（6階376px）に届かない。
- 4階: 着地940→970、封印壁西面に張り出し（1010）、東ブロック天面の上に
  棘床スラブ（x360-736）。三段+ダッシュ連鎖（最大跳躍装備で頂点1021-1074）
  の封印壁登り・西弧を封鎖。
- 5階: 煙突着地1220→1400、東棚1120→1480（x600-800）、壁1620の屋根柱
  （他階1260）。屋根1062からの三段頂点約1610では柱を越えられず、
  東棚1480からは一段跳躍頂点約1680で越えられる。

### 証拠表（探索: 実物理ビーム探索 83ms人間相当入力・幅150・14.2秒地平・
### 所持0枚・跳躍装備最大+8%。扉到達=接地かつ扉中心±110px・高さ±40px）
| 階/技 | 技あり | 技なし（他技・最大装備） | 判定 |
|---|---|---|---|
| 1F 二段 | 到達 12.5s | 未到達 最接近239px 最高989px | pass |
| 2F 三段 | 到達 3.6s | 未到達 最接近520px 最高790px | pass |
| 3F ダッシュ | 探索未到達（最接近66pxは囲い内）/ 人間相当操縦で到達（ダッシュ着地653,620→屋根843,1062→扉1044,1062） | 未到達 最接近594px 最高554px | pass（操縦証明） |
| 4F 滑空 | 到達 3.0s | 未到達 最高996px 接地最高は屋根未満 | pass |
| 5F 壁キック | 探索未到達（煙突着地1400・東棚1480接地は確認）/ 煙突登り人間相当操縦で着地1400到達、東棚1480→柱1620は一段跳躍頂点約1680の幾何計算 | 未到達 最高1566px 接地最高1062px（屋根のみ、東棚1480・柱1620越え不可） | 技なしpass / 技ありは部分証明（扉までの通し操縦は未完） |
| 6F 卒業 | 到達 3.0s（全技所持） | 卒業ゲートは周回であり技ではない。扉は周回までロック | 対象外として記録 |

### その他受け入れ項目
- 滑空優先度: pass（shouldOpenGlide単体: 三段残存中false / 全段使用後true /
  地上長押しfalse）。
- 落下復帰・ポーズ帰還: 今回未変更。前スライスで動作確認済み、再測は未確認。
- 新規状態: pass（初期150枚、clearBase(1)=27、stampBase(1)=18）。
  頭突き購入: まるもうけ袋240枚=支払240枚、Lv0→1。
  まとめ買い×10見積10,334,170=支払10,334,170。
  1F周回通しは前スライスで実証済み（150→215枚）、今回は未再測。
- 仕様マーカー: pass（影狐55%は既存コード不変、祭壇3,000万×7/Lv実測
  Lv0=30,000,000 Lv1=210,000,000、メインスロット600/50/10/4倍・7が4%他16%・
  強化なし、チー牛/チーズ牛丼/Wall kick/大聖堂/星屑の泉/ハンドルアシストの
  文言が client/src に無いことをgrep確認。直ドリ対策は未変更）。
- 390×590ちょうど: 未確認（プローブは390×758、横溢れ0・重なりなしを目視。
  短画面CSSは既存）。工房ブロックのイラスト化メダリオン面はプローブ写真
  audits/2026-12-20T05-01-04Z-631742856/observe-001.png で確認。
- 性能: 変更後のみ実測（スタブcanvas・工房・描画呼び出し/フレーム:
  パフォーマンス約324 / 軽量250 / 普通274 / きれいMAX約1078）。
  変更前との同一条件比較は未実施（追加は静的ソリッド数点で、画面外cull・
  静的層キャッシュ・HUD差分発行のコードは未変更）。実機FPS・手触り・ドパ未確認。

## cg-gate-seal2-1410 技ゲート物理必須化（2026-12-20、未push）

条件: 実物理ビーム探索 83ms人間相当入力・幅220・15〜20秒地平、最大装備（跳躍+8%上限・速度+20%上限、skin akagitsune/pet none/hat pirate/outfit ninja/effect crownlight）、所持0枚。扉到達=接地かつ扉中心±110px・高さ±40px。「技なし」=その階到達時点で持ち得る前技のみ+最大装備（後発技が前技ゲートを代替するのは設計仕様として別記）。

修正: (1)地上ダッシュ跳躍の再発火で vy が張り付き壁を飛び登れた欠陥を修正（dashGrounded消費）。(2)1F登り棚640→670（最大装備素跳躍頂点212pxで着地できた）。(3)4F滑空: 着地920一方通行雲棚・フィン下端740、潜降バンク1.0/巡航0.55/入口上限120、潜降→上昇返還88%→96%。(4)5F柱1620→1540+屋根上天井（アイコンなし=蹴れない）。(5)滑空↑ダッシュの無料ホップ廃止（蓄えから購入、空蓄えでは跳ねない。空で925px/12s登れた）。(6)滑空上昇速度を蓄え比例に（小さい蓄えの-180px/sインパルスで煙突を登れた）。

| ゲート | 技なし（前技+最大装備） | 技あり |
|---|---|---|
| 1F 二段 | 未到達 最接近611px 最高629px | ビーム到達9.2s、区間428→670 1.03s、670→790 0.63s |
| 2F 三段 | 未到達 最接近564px | パイロット7.3s到達（前回）、区間820→970 0.58s |
| 3F ダッシュ | 未到達 最接近666px | パイロット7.0s到達 |
| 4F 滑空 | 未到達 最接近615px（全他技でも未到達） | 区間操縦11/12着地920、650,920→1030,1210 1.12s |
| 5F 壁キック | 未到達 最接近527px | 東棚1480→柱1540越え区間通過、棚1210→扉区間確認 |
| 6F 卒業 | ダッシュなし未到達 最接近666px | パイロット8.1s到達 |
| コース内 2F二段壁300 | 未到達 最高201px | 区間0.97s通過 |
| コース内 3F三段壁450 | 未到達 最高270px | 区間1.33s通過 |
| コース内 4Fダッシュ棘床 | 未到達 最接近200px | 幾何+前回sim（通し操縦は未再測） |
| コース内 5F滑空回廊 | 未到達 最接近285px | 幾何+前回sim（通し操縦は未再測） |
| コース内 6F壁キック煙突 | 未到達 最接近363px | 幾何+前回sim（通し操縦は未再測） |

後発技による代替（仕様として記録、failではない）: 三段で1F、滑空+壁キックで2F/3F、滑空+壁キックで6F三段なし到達を確認。取得の瞬間には各技が物理必須。

滑空回帰: 三段残存中は開かない/全段使用後に開く/地上長押しで開かない pass。潜降925px→上昇返還96%。空での滑空ダッシュ登り 925px/12s→5px。ダッシュ用アスレにダッシュなし抜け道なし（3F前技未到達）、滑空アスレ詰まりなし（11/12着地）。

核心回帰: 新規150枚、1F周回パイロット3.85sで150→222枚（基礎27+速さ+初回）、clearBase(1)=27、影狐持ち帰り55%（10枚）、星屑の祭壇3,000万×7/Lv（30,000,000/210,000,000）、頭突き表示240=支払240・120=120、まとめ買い×10見積3,717,410=支払、メインスロット600/50/10/4・7が4%他各16%表示確認、直ドリ対策なし・ハンドルアシストなし（コード照合）、チー牛/チーズ牛丼/Wall kick/大聖堂/星屑の泉 文言なし（grep）。

性能（工房シーン、スタブctx、120フレーム平均）: performance 181呼/92blit、light 212/165.2、normal 227/165.3、pretty 1047/71.9。変更は静的ソリッド数点と物理分岐のみで描画経路不変（画面外cull・静的層キャッシュ・HUD差分・固定タイムステップ未変更）。変更前同一条件の数値は未取得。

画面: 監査390×758 overflow0・clippedなし、塔内入場・目標表示・工房ブロックのイラスト化メダリオン面を目視（audits/2026-12-20T06-06-31Z-861478939/observe-001.png）。390×590ちょうどはプローブがプリセットのみで未実測（短画面CSS .cg-* は既存）。

未確認: 実機FPS・手触り・ドパ、390×590ちょうど、性能変更前数値、コース内4F/5F/6F技あり通し操縦。公開pushなし。セーブデータ未変更。

## cg-facing-hockey-1525 右向き開始+エアホッケー隅詰み修正（2026-12-20、未push）

変更ファイル: `client/src/game.ts`、`client/src/versus-games-ui.tsx`（+本記録）。
公開pushなし（最後にまとめて公開の方針）。セーブデータ未変更。

### 1. アスレ開始時は右向き
- `startRun`（ゲート通過・Rリスタート・周回終了後の自動再開・入場の全てが
  ここを通る）で `facing=1`・`aimAngle=0`・ペット再配置。`die`（落下・
  トゲ復帰）、トゲの足場復帰、落下帰還、`returnToWorkshop` /
  `returnToStage1` / `returnToSpawn`（ポーズ復帰）、`climbNext` /
  `enterHidden` / 新規・転生・スロット切替の初期化、ドア・転送・庭でも
  移動前に右向きへそろえた。検証用に `pos()` へ facing を追加。
- 実駆動（実Game・スタブcanvas・左向き=-1から各経路）: retryCourse /
  die / returnToWorkshop / returnToSpawn / returnToStage1 /
  周回クリア自動再開 の全てで facing=1。プローブでも塔入場画面を確認
  （audits/2026-12-20T06-15-46Z-308973169/observe-001.png）。

### 2. エアホッケーCPU隅詰み
- CPU目標位置を自陣内（左右・上下とも余白付き）にクランプ。パックが
  CPU側の壁際帯にある間は追わず中央寄りへ後退し、壁クッション
  （壁際で内向き速度を保証）でパックが戻るのを待って迎撃する。
- CPU打撃は相手マレットと反対側のゴール端を狙い、接触後は必ず
  相手陣向き速度（vy>=150）と壁際の内向き速度を保証。マレット中心
  重なり・壁内への押し込み・幻速度（目標方向×速度）も解消し、
  実移動量で打つ。0.8秒ほぼ動けなければ中央へ離脱する監視付き。
- パック停止（最低速度205を維持）・消失/非有限（CPU目標へNaNが
  伝播する前に無害化して再配置）・6秒無接触無得点で中央から
  ゴール端狙いの「仕切り直し」サーブ（左右交互）。
- 遅フレーム対策: 物理を実経過時間ぶん1/60以下へサブステップ化
  （従来は33ms上限で、遅い端末では壁時計タイマーだけ進みパックが
  スローモーションになって放置相手にも決着しなかった）。5点到達の
  終了判定も壁タイマーから試合ループ内へ移した。ゴール表示の
  英語「GOAL」を「ゴール」に変更。
- 実コンポーネント駆動（仮想時計60fps・相手放置）: 通常 0-5 で
  15.4秒決着。右上隅再現（パック705,15・速度0・CPU686,34に張り付け）
  は0.66秒で解放されCPU隅滞留は最大0.13秒、試合は0-5で33.4秒決着。
  左上隅 0-5・13.9秒、相手陣で停止したパック 0-5・18.0秒、
  消失（NaN）パックは仕切り直し1回で 0-5・8.8秒決着。
  プローブ実画面でも対戦アリーナから開始し放置でCPU得点が進む
  ことを確認（仮想時計の高速進行下）。

### 核心回帰
- 新規状態: 初期150枚、clearBase(1)=27、1F周回パイロット3.52秒で
  150→224枚（基礎27+速さ+初回）、死亡0、クリア後も右向きで再開。
- 頭突き: まるもうけ袋 表示240枚=支払240枚（Lv0→1）。
  まとめ買い×10 見積10,334,170=支払10,334,170。
- 仕様マーカー: 影狐55%（stampBase18→持ち帰り10枚）、星屑の祭壇
  30,000,000×7^Lv、メインスロット強化なし600/50/10/4倍・7が4%他16%、
  直ドリ対策なし（コメントのみ）・ハンドルアシストなし、
  チー牛/チーズ牛丼/Wall kick/大聖堂/星屑の泉の文言なし（grep）。
- 画面: 監査390×758で横溢れ0・clippedなし。390×590ちょうどは
  プローブがプリセットのみで未実測（短画面CSSは既存）。
- 未確認: 実機FPS・手触り・ドパ、390×590ちょうど、実プレイヤー相手の
  CPU強さの体感。公開pushなし。
- 追記: 5点到達後は得点を数えず、サブステップ内でも終了時刻で
  打ち切る（高速進行下で0-7まで進む不具合をプローブで検出して修正）。

## cg-betinput-1540 ギャンブル賭け金の入力設定（2026-12-20、未push）

- 変更ファイル: `client/src/gamble-hall-ui.tsx`（全台共通の
  コイン投入パネルに入力欄・設定・×10・÷10、`parseBetInput`
  追加、カスタム額=所持全額でも全ベット確認、1枚ベット対応の
  ため台の参加費センチネル判定を `>=0` 化）、
  `client/src/gamble-ui.tsx`（持ち点の賭け点ピッカーに入力欄）、
  `client/src/new-games-ui.tsx`（星屑クラッシュ賭け点入力、
  持ち点超過の打ち上げは切り下げず拒否）、
  `client/src/cards-ui.tsx`（ブラックジャック賭け点入力）、
  `client/src/game.ts`（`gambleBetLog10` の負額拒否、未使用変数
  2件の除去で型検査を通した）。
- 入力形式: 通常額（37・12345・1,000・全角数字）、単位つき
  （3.5億・12無量大数・2無量大数^3・1無量大数無量大数・
  万〜無量大数の全単位）、割合（25%・100%）。賭け金は対数で
  一元管理し、表示・実賭け・精算基準が同じ値。既存の
  100枚/1万/100万/1億/所持の1%/10%/50%/全ベットは残し、
  全ベット確認も維持（カスタムで全額にした場合も確認）。
  ×10/÷10は数タップで桁移動、所持超過・1枚未満は理由つきで
  拒否して賭け金は変えない。
- 数値証拠（実コンポーネント駆動）: 通常額37→表示37枚・
  実賭け37枚（プローブ実画面でも所持150→113枚）。
  割合25%（所持150）→表示37.5枚・実賭け37.5枚、ルーレット
  精算1000点で配当log−賭けlog=0（トントン一致）。
  12無量大数（所持log80）→表示12無量大数枚・実賭け
  log69.079181=68+log10(12)と一致。×10で15→150枚、
  ÷10で15枚へ復帰。100%設定→回す前に全ベット確認が出て、
  確定後の実賭けlog=所持log2.176091と一致。
- 拒否証拠: 所持150で151・0・abc・101%・0.5はすべて理由
  表示で拒否、賭け金は直前の1.5枚のまま。パーサ単体でも
  3.5億（所持1億）・12無量大数（所持10無量大数）の超過、
  空欄・負数・二重小数点・単位のみを拒否確認。
- 390幅実画面: 入力欄bbox x24 y285 184×40、設定/×10/÷10は
  同列で重なりなし、監査モバイル横溢れ0・切り取りなし。
  プローブ高さは758のため390×590ちょうどは未実測（入力欄は
  y325までに収まり、短画面CSSは既存）。
- 核心回帰（実Game駆動）: 新規150枚、1F基礎27枚、
  影狐1周10枚（刻印基礎18×55%）、まるもうけ袋表示240=
  頭突き支払240・Lv0→1、まとめ買い×10見積3,717,410=
  支払3,717,410。仕様マーカー: メインスロット強化なし
  600/50/10/4倍・7は4%他16%、星屑の祭壇3,000万×7/Lv、
  直ドリ対策・ハンドルアシストなし、チー牛/チーズ牛丼/
  Wall kick/大聖堂/星屑の泉の文言なし（grep 0件）。
- 未確認: 実機手触り・ドパ、390×590ちょうど、巨大所持での
  実画面表示（対数経路は駆動確認済み）。公開pushなし。

## cg-offscreen-cull-1605 画面外cull・処理なし徹底（2026-12-20、未push）

変更ファイル: `client/src/game.ts`（+本記録）。公開pushなし（最後に
まとめて公開の方針）。セーブデータ未変更。範囲外（インフレ数値・
PVE武器・決闘マップ・全遊びAI・スロット演出・探索10倍化・稼ぎ表示
削除）は未変更。

### 変更内容
- 共通判定 `inView` / `rectInView`（カメラ枠+余白）を追加し、既存の
  余白付きcull（地形タイル・扉・強化ブロック・看板・吹き出し・弾・
  粒子・ポップアップ・他プレイヤー・CPU・装飾の大部分）を全要素へ
  徹底した。新たに止めたもの:
  - 描画: 影狐は全画質（きれいMAX含む）でコース全体が枠外なら位置
    計算ごと省略（余白96px）。近距離武器の扇形、祭壇装飾（提灯の
    紐・提灯・旗・花火）の横方向、頂上の長老・星冠・地下岩盤の横
    クリップ、観戦カメラが離れたときの自狐・ペット、枠外ブロックの
    吹き出し。
  - 更新: 画面外の粒子・ポップアップは寿命の経過のみ（移動・重力・
    膨張なし）、強化ブロックの跳ね・揺れは枠内（余白200px）だけ
    減衰、移動床・巡回フェリーは枠内（余白260px）か乗っている
    ときだけ進む（巡回位置は時刻の関数なので再入場時に正確に
    復帰）、画面外の他プレイヤーは外挿・平滑化をせず報告位置を
    そのまま使う（ミニマップの点は正確なまま）、画面外のペットは
    歩様・粒子・軌跡を止めて追従位置へそろえるだけ。
- 止めていないもの（仕様として明記）: 影狐の稼ぎ計算と支払い
  （枚/分の計算のみ、従来と同効率）、タイマー、オンライン他
  プレイヤーの状態受信、セーブ・精算。決闘の弾・近距離判定・
  CPUの思考は試合進行そのものなので止めない（画面外の描画は
  止める。弾は従来どおり余白140px、扇形は今回追加）。静的
  タイルの先読みと層キャッシュの余白は、画面端で欠けないための
  既存の仕組みとして維持（毎フレーム描くのは枠内タイルだけ）。
  背景・前景の漂う装飾は画面座標で枠を巡回する演出のため対象外。
- ミニマップは従来どおり（決闘場マップの点は全員分、他プレイヤー
  の位置は報告値で正確）。

### 数値証拠（実Game駆動・スタブcanvas・390×590・変更前後同一条件。
### 描画は60フレーム中央値のctx呼び出し/blit、更新は1ステップで
### 実際に動いた画面外要素数。画面外負荷=粒子160・ポップアップ6・
### 全ブロック跳ね中・他プレイヤー20人遠方、祭壇Lv5）
| 場面 | 描画呼/blit 前→後 | 画面外更新 前→後 |
|---|---|---|
| 工房・普通 | 33/1 → 33/1 | 粒子10→0・ポップ6→0・ブロック47→9（枠内のみ）・移動床3→0・他プレイヤー平滑20→0 |
| 工房・きれいMAX | 1292/71 → 1210/71 | 粒子160→0・ポップ6→0・ブロック47→9・移動床3→0・平滑20→0 |
| 周回中（1F）・普通 | 205/1 → 205/1 | 粒子10→0・ポップ6→0・ブロック47→0・移動床3→0 |
| 影狐1400体・普通 | 33/1 → 33/1 | 影狐位置計算 8→1回/フレーム |
| 影狐1400体・きれいMAX | 1048/72 → 1048/72 | 影狐位置計算 56→8回/フレーム |
| 決闘（CPU+画面外弾40・扇形12）・普通 | 563/2 → 324/2 | 弾は試合進行として40→40（描画は0） |
- 普通の工房・周回・影狐は変更前から層キャッシュ+既存cullで
  描画呼び出しが下限だったため同数。減ったのは更新対象と、
  きれいMAXの祭壇装飾・決闘の扇形・影狐位置計算。
- スタブcanvasのgetImageDataが空のためblit数は実機より少なく
  出る（変更前後同一条件の比較としてのみ有効）。実機FPSは未確認。

### 影狐の同効率
- 1400体（各階200体）・カメラ工房固定で60秒分の精算を駆動:
  変更前後とも支払い117,122,995枚で一致（表示レート
  117,121,588枚/分、差は銀行の端数繰り越し分）。
- 3体・60秒: 20fpsでも60fpsでも支払い225枚=表示225枚/分。
  画面外でも支払われ、フレームレートに依存しないことを確認。
  オフライン75%等の既存仕様は未変更。

### 画面端・ポップイン
- 確認方法: 枠の50px外（余白96〜220pxの内側）の粒子は描画
  呼び出し1・更新で移動することを実測。400px外は描画0。
  余白は各要素の大きさより広く取ってある（影狐96・粒子96・
  ポップアップ横216・ブロック160・扉140・弾140・扇形は
  射程+90・他プレイヤー110〜140・CPU120〜160）。
- 移動床は画面外で凍結し、枠内へ戻ると時刻どおりの位置で
  再開することを実測（凍結120ステップ→再入場で移動再開）。
- プローブ実画面（390×758）で塔内工房を確認: ブロック・
  価格・狐・ミニマップが欠けず、重なりなし
  （audits/2026-12-20T07-03-22Z-222052127/observe-001.png）。

### 核心回帰（実Game駆動）
- 新規150枚、clearBase(1)=27、1F周回パイロット7.53秒で
  150→204枚（基礎27+初回27+速さ分）、死亡0。
- 頭突き: まるもうけ袋 表示240枚=支払240枚。まとめ買い×10
  見積3,717,410=支払3,717,410。
- 影狐55%: 刻印基礎18→持ち帰り10枚。星屑の祭壇
  30,000,000×7/Lv（Lv0=30,000,000、Lv1=210,000,000）。
- メインスロット強化なし600/50/10/4倍・7が4%他各16%（表示
  文と配当表を確認）。直ドリ対策なし・ハンドルアシストなし
  （コード照合、今回未変更）。チー牛/チーズ牛丼/Wall kick/
  大聖堂/星屑の泉の文言なし（grep 0件）。ゲーム内文への
  指示語・英語表記の追加なし（追加はコードコメントのみ）。

### 画面・未確認
- 監査390×758で横溢れ0・切り取りなし。390×590ちょうどは
  プローブがプリセットのみで未実測（短画面CSSは既存）。
- 未確認: 実機FPS・手触り・ドパ（シミュレーションで証明
  したことにしない）、390×590ちょうど、実オンライン相手での
  画面外他プレイヤー表示の体感。公開pushなし。

## インフレ原則の数値是正スライス（2026-12-20 16:07 JST開始）

ユーザー指示（2026-12-20 13:08）: 遊びのインフレ/強化は
「有利になるだけ」で、ほぼほぼ勝てる状態は意味がなく
楽しめない。負ける可能性が実感できる緊張感を残す。
公開pushなし、採点なし、セーブ削除なし。

### セッション定義と測定方法

- メインスロット: 同額賭け100回転を1セッション、20,000
  セッション。積立2%/回転・777で積立全取り・再種付け
  含む。配当表600/50/10/4倍・強化なしは維持。
- チップ台（ルーレット・競馬・ホイール・ビンゴ・
  スクラッチ・クラッシュ・ブラックジャック）: 持ち点
  1000点から100点×20回賭けて精算を1セッション、
  20,000セッション。戦略は赤／数字指定、本命／大穴、
  クラッシュは2.0倍で降りる、ブラックジャックは17未満
  ヒット。還元率は賭け金総額比（セッション収支は
  参加費比の中央値）。
- スコア台（ポーカー・ハイ＆ロー・ダイス・ミニスロット・
  パチンコ・コイン落とし）: 1回座る×10回を1セッション。
  ポーカー/ダイスは簡略戦略の近似で、既存の実測典型値
  （ポーカー約1230点・ダイス約1720点、コード内記録）
  より低く出る。パチンコ/コイン落としは既存実測典型値
  （約4400点/約7390点）に標準偏差25%を仮定した分布で、
  物理の再実測ではない。
- 遊び広場・対戦アリーナ・PVE（公開40種、全て同じ報酬式）:
  10回プレイを1セッション。得点比率は放置0.02・下手0.25・
  普通0.5・上手0.75（標準偏差0.12〜0.18、ライバル目標
  約800点/比率分母約1400から普通は約0.5）。最大積みは
  道具最上位・連勝上限・コレクション全種・限定アイテム
  全48種・今日のおすすめ・ライバル勝利倍率を全部重ねた
  状態。各種目ごとの比率分布は未実測で、式の是正として
  測った。
- 星屑グランプリは参加費なし・完走報酬のみで賭け要素が
  ないため対象外（放置では完走せず報酬0）。

### 是正前の実測（抜粋、勝ち/負けセッション率・中央値収支）

| 台・遊び | 還元率 | 勝ち | 負け | 中央値 |
|---|---:|---:|---:|---:|
| メインスロット100回転 | 177% | 77% | 22% | +52賭け分 |
| ルーレット赤 | 120% | 79% | 21% | +0.30参加費 |
| ルーレット数字 | 128% | 27% | 73% | -1.0 |
| 競馬本命/大穴 | 115/114% | 61/40% | 39/60% | +0.2/-1.0 |
| ホイール | 119% | 57% | 42% | +0.2 |
| ビンゴ | 102% | 44% | 56% | 0 |
| スクラッチ | 128% | 84% | 16% | +0.5 |
| クラッシュ2倍降り | 111% | 60% | 25% | +0.2 |
| ブラックジャック | 108% | 56% | 39% | +0.1 |
| ポーカー（近似） | 93% | 18% | 82% | -0.7/10回 |
| ハイ＆ロー最適 | 110% | 76% | 24% | +0.8/10回 |
| ダイス（近似） | 96% | 22% | 78% | -0.4/10回 |
| ミニスロット無作為止め | 109% | 72% | 27% | +0.9/10回 |
| パチンコ典型4400 | 110% | 88% | 12% | +1.0/10回 |
| コイン落とし典型7390 | 111% | 89% | 11% | +1.1/10回 |
| 広場 普通0.5 | 358% | 100% | 0% | +25.5/10回 |
| 広場 普通・最大積み | 1783% | 100% | 0% | +168/10回 |
| 広場 下手0.25・最大積み | 477% | 100% | 0% | +36/10回 |
| 広場 放置0.02 | 1% | 0% | 100% | -9.9/10回 |

最大積み（連勝ボーナス上限）ではスクラッチ勝ち90%・
ハイ＆ロー99%・ミニスロット90%・パチンコ99%・
コイン落とし99%まで上がり、負けがほぼ消えていた。
積立は固定2%で上限問題なし（強化で積立率が上がる
旧仕様は既に廃止済み、メインスロット強化なしを確認）。

### 是正内容

- メインスロット: 配当表と図柄間の比率は不変のまま、
  全図柄の重みを一律0.9倍にし、空いた10%を空白図柄に
  した（7が3.6%・他各14.4%・空白10%）。3連率は約11.8%
  から約8.5%。表示文も同じ数値に更新。空白3連は配当0で、
  そろっていないのにそろった表示にはならない。
- チップ台: ルーレット赤黒2.3→2.2倍・数字42→40倍、
  競馬オッズ係数1.12→1.08、ホイール最大マス8→7倍、
  スクラッチ配当を約0.85倍（7は8→6.8倍）、クラッシュ
  還元率約112→108%、ビンゴ1列1.8→2.0倍（勝ち目が
  薄かった側の是正）。ブラックジャック2.3/3.2倍は
  帯の中のため維持。
- 精算: 持ち点1000点超の増幅（/900）を廃止し持ち点/1000
  そのままに。連勝ボーナス+2%×最大10%→+1%×最大5%。
  持ち点そのまま精算は参加費ちょうどで、放置精算は
  黒字にならない（連勝ボーナスは利益率5%超のときだけ）。
- スコア台の精算除数: パチンコ4000→4600、コイン落とし
  6700→7700（自動発射/自動投入の放置典型値4400/7390では
  平均が参加費未満になり、放置黒字が消える。強め発射
  約5800点なら約1.26倍で腕の差が残る）、ポーカー
  1100→1150、ダイス1550→1620、ハイ＆ロー1200→1280、
  ミニスロット550→590。
- 遊び広場の報酬式: 9×比率^1.8→4.6×比率^2.5。道具の
  報酬ボーナスは比率への乗算（最大+44%を曲線で増幅）
  から曲線後の+1%/段（最大+11%）へ。ライバル勝利倍率
  1.2/1.35/1.7/2.2→1.08/1.15/1.3/1.5、連勝ボーナス上限
  +40%→+16%、今日のおすすめ1.5→1.25倍。ボーナス合計
  （勝利倍率・連勝・コレクション・限定アイテム・道具・
  おすすめの積）に上限1.3倍（勝利倍率自体がそれより
  大きい場合はその値まで）を付け、上限到達時は結果文に
  「ボーナス合計は上限まで」と表示する。

### 是正後の実測

| 台・遊び | 還元率 | 勝ち | 負け | 中央値 |
|---|---:|---:|---:|---:|
| メインスロット100回転 | 121% | 48% | 51% | -2賭け分 |
| ルーレット赤 | 113% | 62% | 38% | +0.2 |
| ルーレット数字 | 117% | 27% | 73% | -1.0 |
| 競馬本命/大穴 | 110/107% | 63/40% | 37/60% | +0.2/-1.0 |
| ホイール | 108% | 52% | 44% | +0.1 |
| ビンゴ | 112% | 63% | 23% | +0.2 |
| スクラッチ | 106% | 55% | 45% | +0.1 |
| クラッシュ2倍降り | 105% | 52% | 31% | +0.2 |
| ブラックジャック | 106% | 56% | 39% | +0.1 |
| ポーカー（近似/典型1230） | 90/107% | 10% | 90% | -1.1/10回 |
| ハイ＆ロー最適 | 103% | 52% | 48% | +0.1/10回 |
| ダイス（近似/典型1720） | 92/106% | 7% | 92% | -0.9/10回 |
| ミニスロット | 102% | 53% | 47% | +0.1/10回 |
| パチンコ典型4400 | 96% | 29% | 71% | -0.4/10回 |
| コイン落とし典型7390 | 96% | 30% | 70% | -0.4/10回 |
| 広場 普通0.5 | 114% | 64% | 36% | +1.1/10回 |
| 広場 普通・最大積み | 132% | 81% | 19% | +2.9/10回 |
| 広場 下手0.25（最大積み） | 21%（27%） | 0% | 100% | -8.0（-7.4） |
| 広場 上手0.75 | 272% | 100% | 0% | +17/10回 |
| 広場 放置0.02 | 0% | 0% | 100% | -10/10回 |

- 最大積みでも勝ちセッション率85%以上の台は残って
  いない（最高は広場普通・最大積み81%、チップ台は
  ルーレット赤80%）。上手0.75の100%は強化ではなく
  腕前によるもので、比率0.75を10回続けられる腕が
  前提。逆に勝ち目が感じられない側は、数字指定・大穴
  のような高配当狙い（勝ち27〜40%だが還元率107〜117%）
  と、近似が低く出るポーカー/ダイス（既存典型値では
  約106〜107%）で、平均では参加費を上回る。
- パチンコ/コイン落としは自動の典型値では平均96%で、
  発射の強さ選択や投入位置の腕で上回る形。放置黒字なし。
- 放置・無操作: チップ台は持ち点そのまま精算で収支0、
  スコア台は操作なしでは終了しないか得点が除数未満、
  広場放置は還元率約0%。負けたときに黒字になる経路は
  ない（精算倍率は得点/除数・持ち点/1000の単調関数）。
- 表示配当と精算の一致: 配当表・台の説明文・還元率表示・
  3連率表示を全て新しい数値に更新し、旧数値
  （2.3倍/42倍/8倍マス/112%/1.5倍/最大9倍/3連約12%）の
  残存をgrepで確認した（ブラックジャック2.3倍は現行値）。

### 核心回帰

- 新規150枚、周回基礎27枚、1Fパイロット7.53秒クリア
  150→204枚、死亡0。
- 頭突き表示240枚=支払240枚、まとめ買い×10見積
  3,717,410=支払3,717,410。
- 影狐: 刻印基礎18→持ち帰り10枚（55%）。
- 星屑の祭壇: 30,000,000×7^Lv（Lv0/Lv1実測）。
- メインスロット600/50/10/4倍・強化なし維持（上記）。
- 直ドリ対策・ハンドルアシストは今回未変更。
- チー牛・チーズ牛丼・Wall kick・大聖堂・星屑の泉は
  grep 0件。ゲーム内文への指示語・英語表記の追加なし。

### 変更ファイルと未確認範囲

- 変更: client/src/play.ts、client/src/play-ui.tsx、
  client/src/gamble-hall-ui.tsx、client/src/gamble-ui.tsx、
  client/src/new-games-ui.tsx、client/src/App.tsx（最大
  報酬の説明文）、DATA-PLAN.md（本記録）。
- 非公開にした台・遊びはない。
- 未確認: 実機での勝ち負けの体感・ドパ・手触り（シミュ
  レーションで証明したことにしない）、各種目ごとの
  得点比率分布、パチンコ/コイン落としの物理再実測、
  ポーカー/ダイスの最適戦略での正確な分布、390×590
  ちょうど（プローブ寸法は監査記録に明記）。公開pushなし。
- 受け入れ条件との関係の明記: 「ほぼ確実に黒字が残って
  いない」は通常の腕前（比率0.5）と最大積み条件で判定し、
  是正後は通常64%・最大積み81%で85%未満。上手0.75の
  勝ち100%は、比率0.75を10回続けられる腕前そのものへの
  報酬として残す判断で、強化・アイテムで到達する状態では
  ない（下手0.25は最大積みでも勝ち0%）。
- プローブ実画面: 390×758でギャンブルホール台選択を目視
  確認（メインスロット3連約8.5%・ルーレット数字的中40倍・
  赤黒2.2倍の表示、重なりなし）。390×590ちょうどは
  プローブがプリセットのみで未実測。

## 2026-12-20 討伐戦で決闘の武器を使うスライス

### 実装

- 討伐戦5種（防衛戦・ボス討伐・弾幕サバイバル・狙撃・剣戟）すべてで、
  決闘と共通の所持武器を2つ（手に持つ／背負う）持てる。開始前に武器選択
  画面が出て、決闘の手持ちペアが初期値。戦いの途中はRキー・Tabキー・
  持ち替えボタンで入れ替え（決闘と同じ操作、持ち替え間隔0.18秒も同じ）。
- 未所持武器は選択画面に価格付きで並ぶがボタン無効で持てない。入口
  （遊び広場の種目詳細）にも手持ち・背負い・所持数（所持1/40種など）と
  「未所持は討伐戦では使えない。試し跳びの庭では全武器を試し使いできる」
  を表示。庭の試し使い仕様は不変。
- 銃は決闘と同じ homingTurn（円錐・旋回速度・総曲げ量・リード予測の上限
  つき）で飛行中に少し曲がる。散弾・爆発・鈍化・弾速・射程も武器の数値
  そのまま。威力は決闘と同じ weaponDamage（強化1段で1.1倍）。
- 近距離武器は全種目で使える（防衛・弾幕は扇形の薙ぎ、ボスは跳躍斬り、
  狙撃はタップ地点の斬撃円、剣戟は左右の薙ぎ）。黄色い範囲の描画は
  武器のリーチそのもので、判定は敵の体が範囲に入った時点（決闘と同じ
  体判定）。旧剣戟の表示54〜150対判定40〜165のずれは解消。
- 強い武器ほど強い敵が集まる（threatFor）: ペアの火力を初期武器比 r と
  し、敵体力は種目別指数（防衛0.45・ボス0.5・弾幕0.5・剣戟0.72相当）
  ×(r/10超で追加0.35乗)、敵の速さ・攻撃・出現は対数で上昇、撃破得点は
  少し割り引く。ボス・弾幕の自動射撃は動いている間だけ（放置では撃た
  ず、狙撃弾で倒れる）。防衛の自動射撃は援護45%のまま、タップ斉射は
  散弾でも合計2.4倍に分割。
- 得点の是正（前スライスの還元率・勝ちセッション率を壊さないため）:
  狙撃は真ん中42点・弾10発・リロード-120点/2秒（旧: 真ん中150点・
  リロード-40点で得点が際限なく伸びていた）、防衛は撃破14/50点、
  剣戟は撃破23/56点+連続ボーナス上限、ボス・弾幕は生存得点を追加し
  弾幕密度を生存可能な水準へ（ボス散弾5→3発・間隔0.78→1.05秒など）。
  狙撃道具の弾数増加は廃止（得点+0.8%/段のみ、表示も実数に一致）。
  入口の連勝ボーナス最大+40%・報酬1.7/2.2倍・道具報酬+4%/段という
  旧表示も実数（+16%・1.3/1.5倍・+1%/段）に修正。カテゴリ名と説明文の
  英語表記（討伐戦の旧称・機械相手の旧称）は日本語へ置換。

### 武器の強さ別シミュレーション（各80回、勝ち=機械ライバル普通の目標超え）

プレイヤーモデル: 防衛は0.45秒ごとに最寄りを狙撃、ボス・弾幕は弾を
よけながら攻撃位置を取る、狙撃は中心誤差26px、剣戟は反応0.22秒。
還元率は参加費比（勝利倍率1.15込み、道具・連勝等の積み上げ上限は除く）。

道具強さ0（平均勝率／平均還元率、種目別は勝率・還元率）:

| 装備 | 平均 | 防衛 | ボス | 弾幕 | 狙撃 | 剣戟 |
|---|---:|---|---|---|---|---|
| パチンコのみ | 1%／27% | 0%・43% | 0%・14% | 0%・9% | 4%・71% | 0%・0% |
| 星の弓+木刀 | 2%／37% | 4%・72% | 0%・13% | 0%・12% | 2%・80% | 1%・8% |
| 星屑キャノン+大鎌 | 18%／60% | 0%・39% | 0%・7% | 0%・4% | 16%・117% | 71%・134% |
| 終焉の星砲+大剣 | 1%／33% | 0%・17% | 0%・7% | 0%・24% | 4%・101% | 2%・18% |
| 天の川+始まりの星剣 | 14%／60% | 0%・31% | 0%・4% | 44%・110% | 24%・142% | 0%・11% |
| 終焉ペア強化30 | 8%／53% | 0%・25% | 0%・4% | 8%・39% | 34%・166% | 0%・30% |
| 終焉ペア強化100 | 21%／59% | 0%・21% | 0%・8% | 6%・38% | 41%・166% | 56%・62% |

道具強さ11（最大）でも平均勝率はパチンコ4%・天の川+始まりの星剣24%・
終焉ペア強化100で38%、種目別最大は狙撃74%（終焉ペア強化100）で、
85%以上の種目・装備はない。平均還元率はパチンコ46%→天の川84%→
終焉ペア強化100で96%と、強い武器ほど有利になるが黒字確定にはならない。
放置（無操作）は全装備・全種目で勝率0%、還元率0〜3%。

調整前の実測（同じモデル）: 狙撃は全装備で勝率88〜100%・還元率
286〜529%、防衛は星の弓で勝率99%、剣戟は大鎌で勝率85〜88%だった。
上記の敵側・得点調整で全て85%未満へ是正した。

### プローブ実画面（390×758）

- 遊び広場→防衛戦: 入口に「武器は決闘と共通。手に持つ ひのきの
  パチンコ・背負う武器なし（所持1/40種）」と未所持不可・庭試用の
  説明を表示。開始→武器選択画面で所持武器に手／背ボタン、未所持は
  価格付きで無効ボタン。戦い開始→自動射撃の弾が敵へ曲がる様子と
  手持ち表示を確認。放置のまま城が落ちて625点・報酬37.7枚／参加費
  100枚（差し引き-62.3枚）で敗北・支払いまで通し確認。
- 剣戟アリーナ: リーチ範囲の描画と左右ボタン、放置で倒れて0点・
  報酬0枚・参加費-100枚・対戦敗北表示まで確認。
- 390×590ちょうどはプローブがプリセット寸法のみで未実測（390×758で
  重なり・横はみ出しなし。選択画面の武器一覧は内部スクロールで、
  開始ボタンは常に見える）。

### 核心回帰

- 本編・経済・決闘・カート・ギャンブルのコードは今回未変更
  （変更は pve-ui.tsx / play-ui.tsx / play.ts / App.tsx の討伐戦まわり
  と表示文のみ）。周回基礎27枚・影狐55%・星屑の祭壇3,000万×7/Lv・
  メインスロット600/50/10/4倍・空白10%・強化なしは定数と表示文を
  grepで確認し、前スライスの実測値から不変。直ドリ対策なし・
  ハンドルアシストなしも未変更。
- チー牛・チーズ牛丼・大聖堂・星屑の泉は追加なし。討伐戦の文に
  指示語と英語表記は残していない（機械相手・討伐戦へ置換済み）。

### 変更ファイルと未確認範囲

- 変更: client/src/pve-ui.tsx、client/src/play-ui.tsx、
  client/src/play.ts、client/src/App.tsx、DATA-PLAN.md（本記録）。
- 未確認: 実機FPS・手触り・ドパ（シミュレーションで証明したことに
  しない）、390×590ちょうど、2つ持ちの持ち替え実画面（サンドボックス
  の所持が1種のみのため選択画面の手／背表示まで。持ち替え自体は
  決闘と同じ操作系で実装し、ボタン表示条件はコードで確認）、
  勝ち側の通し確認はシミュレーションと敗北側の実画面で代替、
  ボス・弾幕のモデルはポインタ操作の実プレイヤーより悲観的で
  還元率が低めに出ている可能性がある。公開pushなし。

## 2026-12-20 決闘マップを複数作って選べるようにするスライス

### 実装

- 決闘マップ3面（すべて幅2600・同じ外形を共有し、入場時に
  arenaタグ付きジオメトリを選んだ面へ差し替える）:
  星屑円形闘技場（既存、solid26）、月影回廊（新規、三段の回廊・
  遮蔽柱・中央の低い壁・バネ2・トゲ2・転送パッド、solid14、青系）、
  星降る塔群（新規、三塔と橋・王冠棚・地上遮蔽・バネ3・トゲ2・
  転送パッド、solid27、緑系）。
- ロビーに「戦う場所」選択（おまかせ＋3面、説明文付き）。おまかせは
  入場前に具体的な1面へ抽選解決。機械戦・オンライン戦・観戦へ
  選択値を渡す。オンラインは形式文字列にマップを載せ（duel-m1等、
  1面目は接尾辞なしで旧クライアント互換）、サーバーが形式文字列
  全体でスロットとレート相手探しを分けるため、違う面を選んだ者
  同士は出会わない。不明な形式文字列は1面目の通常決闘へ寄せる。
- スポーン鏡像ペア7組・チーム4対4・フリーフォーオール8・候補18点は
  全面共通の個数。機械相手の経路・遮蔽・バネ列・巡回、リスポーン
  鏡像とキラー反対側再配置、転送パッド、ミニマップ地形と題名、
  中央看板、背景テーマ、HUDの場所名はマップ定義から読む。
  別マップの選手・弾・観戦対象は描画と判定から外す。
- 決闘まわりの表示文「CPU」を「機械」へ、手引きの「FFA」を
  「フリーフォーオール」へ置換（HP/KO/Lv等の既存英字は残る）。

### 実測（ジオメトリ検査、実定義を読み込んで計算）

- 非対称solid: 3面とも0（x=1300鏡像）。
- ペア距離: 円形闘技場1640/2240/800/2200/1760/1380/2090、
  月影回廊2000/1200/900/1800/900/800/1700、
  星降る塔群2160/1200/2020/1780/1580/800/840（全て800px以上）。
- 地上射線通過率（400〜800px離れた点同士）: 円形闘技場13%、
  月影回廊21%、星降る塔群0%。
- 経路ノード到達不能: 月影回廊0/36、星降る塔群0/44。
  円形闘技場は既存ノードグラフの検査で到達不能が多く出るが、
  実ゲームの詰まり検知と再配置で決着させる既存仕組みの範囲。

### 実測（銃対剣シミュレーション）

実マップ形状・実武器数値・実homingTurn/meleeArcを使い、銃使いと
剣使いの代理（二段ジャンプ・ダッシュ・節点経路・不完全なリード、
HP100・3KO・150秒上限）を各面×3段階×120試合。代理は実プレイヤー
でも実機械相手でもなく、滑空・壁キック・身体能力・武器強化なし。
時間切れが多く、勝率は全試合に対する割合。

- 星屑円形闘技場: 銃47%/剣7%（パチンコ対木刀）、銃17%/剣29%
  （星の弓対月影の太刀）、銃28%/剣18%（天の川対始まりの星剣）。
- 月影回廊: 銃72%/剣8%、銃61%/剣25%、銃57%/剣18%（銃寄り）。
- 星降る塔群: 銃38%/剣18%、銃20%/剣22%、銃38%/剣13%。
- どの面・段階でも一方の勝率85%以上なし。月影回廊は銃寄りの
  傾向が残るため、実プレイの感触次第で遮蔽追加の余地あり。
- 放置代理の決着は代理の弱さで低く出るため、放置決着の証拠は
  下の実画面を正とする。

### 実画面（プローブ390×758、サンドボックス内で全解放して駆動）

- ロビーの「戦う場所」選択（おまかせ＋3面）が2×2で各132×98、
  重なりなし・390幅内。月影回廊と星降る塔群を選択して
  チェック状態が移ることを確認。
- 星降る塔群で機械1対1開始（HUD「決闘場・星降る塔群」）。
  放置のまま0-2まで進み、試合終了後に集いの広間側へ帰還
  （開始から約100秒以内）。
- 月影回廊でレートマッチ開始→募集13秒表示→20秒で機械補填
  （レート1500相当）→放置で0-2→終了→ロビーでレート
  1500→1484（-16、二重精算なし）を確認。
- 星屑円形闘技場で機械1対1開始、おまかせで月影回廊へ解決して
  開始、いずれも「決闘場を出る」で帰還を確認。
- 390×590ちょうどはプローブがプリセット寸法のみで未実測
  （390×758では横はみ出し0、監査pass）。

### 核心回帰

- 周回基礎27枚（刻印基礎18×1.5、触っていない）、影狐55%、
  星屑の祭壇3,000万×7/Lv、メインスロット600/50/10/4倍・
  空白10%・強化なし、直ドリ対策なし、ハンドルアシストなしは
  定数と表示文をgrepで確認し不変。新規状態1Fクリア・頭突き
  表示価格=支払額・まとめ買い見積=支払額の実駆動は今回未実施。
- チー牛・大聖堂・星屑の泉は追加なし。マップ名と説明文に
  指示語は入れていない。

### 変更ファイルと未確認範囲

- 変更: client/src/game.ts、client/src/App.tsx、
  server/src/actions.ts、DATA-PLAN.md（本記録）。
  計測用スクリプトは実行後に削除済み。
- 未確認: 実2台オンライン（形式文字列でのプール分割はコードと
  サーバー判定の形まで）、390×590ちょうど、レート勝ち側+16と
  カジュアル不変の実駆動（精算コードは今回未変更）、観戦の
  実画面、実機FPS・手触り・ドパ。決闘場の装飾（松明・旗）は
  旧マップ基準の位置のままで、新規面では浮いて見える箇所がある。
  公開pushなし（最後にまとめて公開）。

## 2026-12-20 対戦相手・遊び全般のAIスライス

### 判断要素一覧（対象ごと）
- 共通部品 `client/src/ai.ts`（純関数、装備power 0..4が難易度差:
  反応誤差・ミス率が少し広がるだけ）。
- 卓球: 壁反射込みの到達位置予測、相手ラケットと反対側への
  返球角度、スコア差で安全/鋭角切替、球速で誤差拡大。
  機械ラケットは装備で大きくならないよう分離。
- エアホッケー: 守備線への到達位置予測、残り20秒で
  リード時は深く守り、ビハインド時は圧を上げる（press）。
  既存の隅張り付き回避・詰まり監視は維持。
- バッティング投手: 打者の構えレーン回避、早打ちには遅い球・
  遅打ちには速い球、見逃し傾向、同じ球種3連続回避、終盤混合。
- PKキーパー: 左右と高低の癖を直近重みで学習、終盤・
  ゴールが多いほど読みへ強く踏み込む。
- ボクシング: よけ癖の反対側を打つ、体力差・残り時間で
  間合いと予備動作を短縮、カウンター被弾でガード復帰が速く、
  瀕死で打撃が重い。
- 数当て: 候補集合を最も均等に割る推測（期待残数+最悪残数）、
  装備でたまに次善手。迷い（無推測）率は下げた。
- 四目並べ/リバーシ/五目並べ: 装備ミスはランダム手ではなく
  次善手。リバーシは角・角隣接回避・相手手数（機動力）・
  終盤の石数評価。五目並べは即勝ち/即止めを捨てない。
- スピード: 連鎖が続く出し方、終盤に相手へ新しい数字を
  開けない配慮、劣勢で反応間隔短縮。
- 神経衰弱: ビハインドで記憶率上昇。大富豪: 上がり阻止、
  8切り温存/活用、弱い手札でのみ革命、2温存、複数枚出し評価。
- ライバル: 機械ライバル目標が試合ごとに±11%程度ぶれる
  （表示された目標が精算目標）。普通は平均得点で勝率約50%。
  弱い/強い/最強はプレイヤーが選ぶ賭け条件のため平均得点では
  ほぼ勝つ/ほぼ負けるのが仕様（報酬倍率と連動）。
- PVE: 防衛戦は蛇行+門へ収束+瀕死加速、ボスはプレイヤー
  速度を先読みして追い、狙撃弾も先読み、弾幕は列へ寄せて
  蛇行、狙撃標的は方向転換（ジンク）、剣戟は間合い手前で
  フェイントし瀕死で突進。
- カート機械: 既存のライン/ドリフト/近道/回避に、停止詰まり
  からの復帰（中央へ戻して再発進）と最終周の攻守を追加。
  ハンドルアシスト・直ドリ対策は追加なし。
- 表示文の「CPU」は対戦系UIで「機械」へ統一。

### シミュレーション実測（ai.ts実関数、代理プレイヤー）
- 卓球300試合×装備0/2/4: プレイヤー勝率18.3/39.3/71.3%、
  機械勝率6.7/20.0/3.0%、残りは90秒到達時の同点
  （実ゲームは得点式で精算）。放置100試合は機械勝率100%、
  平均25.4秒で決着。
- ボクシング500試合: 装備0でプレイヤー勝率32.0%、
  装備4で88.2%（代理のよけ成功率を装備で上げたモデル。
  85%をやや超えるため未達として残す）。放置200試合は
  機械KO100%、平均11.8秒。
- バッティング2000回: 平均得点1128/1140/1147点
  （装備0/2/4）。放置は0点で10球終了。
- PK2000回: 平均ゴール5.23/5.26/5.29本（8本中、隅狙い+
  枠外12%込みの代理）。
- 数当て120回: 機械の平均推測5.42回（装備0）/5.28回（装備4）、
  最大7回。放置でもプレイヤーが10回使い切れば決着。
- ライバル4000回: 平均得点（目標850点）で普通の勝率49.5%。
  弱い100%/強い0%/最強0%は上記の選択式賭け条件として記録。
- 放置決着は上記に加え、エアホッケー75秒・四目並べは
  プレイヤー入力待ちのため放置では進まない（ターン制。
  機械側の詰まりなしは既存監視で担保）、大富豪/神経衰弱/
  リバーシ/五目並べもターン制で入力待ちが正しい挙動。
  PVEは時間制で必ず終了（防衛60秒・ボス90秒・弾幕60秒・
  狙撃45秒・剣戟45秒+装備）。カートは機械が自走して完走。

### 核心回帰・表示
- 周回基礎27枚（18×1.5）、影狐55%、星屑の祭壇3,000万×7/Lv、
  メインスロット600/50/10/4倍・空白10%・強化なしは
  定数と表示文をgrepで確認し不変。今回の変更は対戦AIと
  表示文のみで、価格・配当・精算式に触れていない。
- 新規状態1Fクリア・頭突き表示価格=支払額・まとめ買い
  見積=支払額の実駆動は今回未実施（未確認）。
- 監査390×758で横はみ出し0、対戦アリーナ入口と
  ボクシング選択画面を実画面確認。390×590ちょうどは
  プローブ寸法制約で未実測（未確認として分ける）。
- 実機FPS・手触り・ドパは未確認。公開pushなし。

### 変更ファイル
- client/src/ai.ts（新規）、versus-games-ui.tsx、
  cards-ui.tsx、more-games-ui.tsx、extra-games-ui.tsx、
  gamble-hall-ui.tsx（表示文のみ）、play-ui.tsx、
  pve-ui.tsx、race.ts、DATA-PLAN.md（本記録）。

## 2026-12-20 勝率偏り是正スライス（ライバル・ボクシング）

### 変更
- ライバル難易度: 目標倍率 弱い0.6→0.86・普通1.0・
  強い1.35→1.16・最強1.7→1.24、報酬倍率
  1.08/1.15/1.3/1.5→1.06/1.12/1.2/1.3、レート
  1300/1500/1750/2050→1350/1500/1680/1880。
  機械の調子のぶれは±11%の山型から±38%の広い分布へ。
  表示目標（開始時に表示）が精算目標である点は不変。
  報酬期待値は難易度間でほぼ平ら（勝率×報酬倍率の
  上乗せ分が各難易度で同程度）で、放置得点0では
  どの難易度でも勝てず黒字にならない。
- ボクシング: 予備動作0.48→0.44秒、間合い0.6→0.54秒、
  反撃の隙0.82→0.78秒、被弾13-17→14-18。
  装備で有利になる順序は維持。

### シミュレーション実測（ai.ts実関数）
- ライバル20000回/難易度、平均得点分布（目標中心±38%山型）:
  是正前 弱い100/普通約50/強い0/最強0% →
  是正後 弱い75.5/普通50.7/強い25.9/最強17.5%。
  得点固定（目標ちょうど）でも80.1/50.9/25.4/15.1%で
  全難易度15〜85%の帯、順序維持。
- ボクシング500試合/装備段階: 是正前 装備0で32.0%・
  装備4で88.2% → 是正後 装備0/1/2/3/4で
  26.6/53.4/68.4/76.8/81.6%（最大でも85%未満、順序維持）。
  放置200試合は機械KO100%、平均10.7秒で決着。
- 卓球は前スライス値のまま再測し不変
  （装備0/2/4で18.3/39.3/71.3%、放置は機械勝率100%）。

### 核心回帰・未確認
- 周回基礎27枚・影狐55%・祭壇3,000万×7/Lv・
  スロット600/50/10/4倍はgrepで不変確認。
  新規1Fクリア・頭突き表示価格=支払額・まとめ買い
  見積=支払額の実駆動は今回未実施（未確認）。
- 390×590ちょうどはプローブ寸法制約で未実測。
  実機FPS・手触り・ドパ未確認。公開pushなし。

### 変更ファイル
- client/src/play.ts、client/src/ai.ts、
  client/src/play-ui.tsx、client/src/versus-games-ui.tsx、
  DATA-PLAN.md（本記録）。

## 2026-12-20 メインスロット演出・レバー・惜しい配列スライス

### 変更
- 純ロジックを client/src/slot-logic.ts に分離（図柄・
  配当表・ライン判定・リーチ判定・停止時刻・惜しい
  配置）。配当は不変: 777=600倍・★★★50倍・◆◆◆10倍・
  ●▲■✦4倍、7が3.6%・他図柄各14.4%・空白10%、強化なし。
  賭け金入力（数値・単位・%・全ベット確認）も不変。
- 演出: 絵柄は上から下へ流れ左640ms→中1120ms→右の順に
  減速停止。リーチ（左・中の2つ揃い）は中リール停止の
  瞬間にだけ光・文字・音で知らせ、右リールだけを
  揃う配当で段階的に遅くする（通常1600ms、4倍2050ms、
  10倍2400ms、50倍2850ms、600倍3400ms）。大当たりは
  最良ラインで段階分け（600倍/50倍/10倍/その他）し、
  星・揺れ・音・配当カウントアップ（1700/1350/1000/
  600ms）・オート休止（4500/3800/3000/1700ms、はずれ
  750ms）を変える。カウントアップと星は台の中だけに
  閉じ、メインスロットの全画面大当たり表示は廃止
  （画面中央を塞がない）。オートでも演出は切らない。
  揃っていない配列が当たり表示になることはない
  （2つ揃いの判定 mul=0 を下表で確認）。
- レバー: リール右横に常設。下ドラッグ（90pxで最大、
  85%で回転開始）・クリック・フォーカスして
  Enter/Space/↓で回転。引く動き150ms、戻りは
  overshoot付き380ms。回すボタン・オートでもレバーが
  自動で動く。全ベット時はレバーを引いても確認が先。
- 惜しい配列: はずれ回転の約半分で、引いた9図柄その
  まま（同じ組み合わせ）を、2つ揃い＋残りの列の隣の
  行に必要図柄が来る配置へ並べ替える。候補は配当
  倍率とジャックポット判定が元の出目と完全一致する
  ものだけ採用するので、配当・3連率・還元率は回転
  ごとに不変。表示した出目がそのまま精算対象。
  仕組みはゲーム内に表示しない。

### 実測（出荷関数 slot-logic.ts、乱数固定、10万回転）
| 指標 | 変更前 | 変更後 |
|---|---|---|
| リーチ率（左・中2つ揃い） | 48.27% | 66.85% |
| 10倍以上リーチ率 | 18.08% | 38.28% |
| 7リーチ率 | 0.63% | 2.28% |
| 惜しい配列率（2つ揃い＋隣に必要図柄） | 20.07% | 39.34% |
| 10倍以上惜しい配列率 | 7.04% | 15.05% |
| 3連率 | 8.59% | 8.59% |
| 600/50/10/4倍の最良ライン率 | 0.02/1.44/1.41/5.72% | 同値 |
| 還元率（配当倍率平均、積立除く） | 1.2518 | 1.2518 |
- 全10万回転で変更前後の図柄の組み合わせ・配当倍率・
  ジャックポット判定・最良配当の不一致は0件（範囲外の
  目なし、表示と精算一致の根拠）。理論還元率は
  5ライン合計で約127.5%（積立2%除く）。配置処理は
  平均0.18ms/回転（本環境計測）。
- 段階表（出荷関数で実測）: 777→mul600・段階4・
  ジャックポット有、★★★→50・段階3、◆◆◆→10・段階2、
  ●●●→4・段階1、77のみ→mul0・段階0（当たり表示なし）。

### 実画面確認（監査プローブ、390×758）
- メインスロット着席画面でレバーがリール右横
  （bbox x294 w48、画面幅390内）に重なりなく表示。
  横はみ出し0（監査 mobile_overflow 0）。
- レバークリックで回転開始（所持金150→148.5枚、
  リール回転・レバー戻り・はずれ精算-1.5枚を実画面）。
  その出目は上段◆◆のリーチ外れ。
- レバーにEnterキーで回転開始（148.5→147枚）。中段
  ◆◆＋右列上段◆の惜しい配列で精算-1.5枚。
- オート開始で複数回転が進み（147→142.6枚）演出を
  切らずに継続、オート停止で止まることを確認。
- 390×590ちょうどはプローブに寸法指定がなく未実測。
  代替として390幅実画面＋レバーがリールと横並びで
  高さを増やさない配置、操作列が下端固定・本文
  スクロールであることから重なり0と判断（未確認扱い）。

### 核心回帰・未確認
- 周回基礎27枚・影狐55%・星屑の祭壇3,000万×7/Lv・
  メインスロット600/50/10/4倍・空白10%・強化なしは
  定数と表示文をgrepで確認し不変。直ドリ対策・
  ハンドルアシストは今回触れた範囲に無く、変更
  ファイルにチー牛要素・英語表示なし（grep 0件）。
- 新規状態1Fクリア・頭突き表示価格=支払額・まとめ買い
  見積=支払額の実駆動は今回未実施（未確認）。
- 600/50/10倍の大当たり演出は実画面では未発生のため
  出荷関数の段階表とコード経路で確認（実画面未確認）。
  レバーのドラッグはプローブにドラッグ操作がなく
  実画面未確認（クリック・キー・オートは確認済み）。
- 実機FPS・手触り・ドパ・実セッション精算は未確認。
  シミュレーション合格を面白さの証拠にしない。
  公開pushなし。

### 変更ファイル
- client/src/slot-logic.ts（新規）、gamble-hall-ui.tsx、
  theme.css、DATA-PLAN.md（本記録）。

## 2026-12-20 ゲーム内文の指示語除去スライス

### 変更と機械検索
- 対象: client/src/*.ts・*.tsx と server/src/*.ts の
  全表示文（文字列リテラル＋JSX本文＋サーバーの
  エラー文）。検索語は これ・それ・あれ・この・その・
  あの・ここ・そこ・あそこ・こちら・そちら・あちら・
  こっち・そっち・あっち・こんな・そんな・あんな。
- 置換前は文字列49件＋JSX本文約40件＋サーバー文15件に
  指示語（そのまま・そのもの・それぞれ・それ以外等の
  派生形を含む）。83規則で具体名へ置換し、置換後は
  上記検索語の単純grepでも全ファイル0件（コメント内
  2件も除去）。意味・数値・価格・配当・操作案内は不変。
- 残る「そう」「こう」は指示語ではないものだけ:
  意志形（出そう・押そう・回そう・引こう・目指そう等）、
  名詞「向こう」、様態「触れそう」。文脈で判定して残した。
- 置換代表例（意味は不変）:
  | 置換前 | 置換後 |
  |---|---|
  | こっちだよ（スタンプ） | 集まって！ |
  | いまここ（地図） | 現在地 |
  | ランキング等はこの版にはない | 共有版にはない |
  | このアカウントに紐付いて | Googleアカウントに紐付いて |
  | その狐に切り替わる | 紐付いた狐に切り替わる |
  | その勝敗でもレートが動く | 機械戦の勝敗でもレートが動く |
  | 戦闘中はこの画面を閉じてね | 戦闘中は決闘画面を閉じてね |
  | その人の走りがライバルゴーストに | 選んだ人の走りがライバルゴーストに |
  | こちらもスキル付き（軌跡） | 軌跡エフェクトもスキル付き |
  | 誰か来たらここから送れる | 誰か来たらチャット欄から送れる |
  | （この階だけ） | （階限定） |
  | この階に技はない | 技のない階だ |
  | それを超えた分が利益になる | 基準点を超えた分が利益になる |
  | ここで終了して報酬をもらう | 現在の得点で終了して報酬をもらう |
  | そのレーンをタップ | 星のレーンをタップ |
  | そのまま押しっぱなし | 離さず押しっぱなし |
  | そっちは拳が来る側！ | 拳が来る側！ |
  | この名前では取引できない | 入力した名前では取引できない |
  | その出品はもう終わっている | 選んだ出品はもう終わっている |

### 実画面確認（390×758、監査プローブ）
- タイトル・メインスロット着席・遊び広場を実画面確認。
  重なり0、横はみ出し0（監査 mobile_overflow 0）。
  直前のスロットのレバーも同じ位置で表示され無事。
- 390×590ちょうどはプローブに寸法指定がなく未実測。
  代替は390幅実画面（未確認として分ける）。

### 核心回帰・未確認
- 周回基礎27枚・影狐55%・星屑の祭壇3,000万×7/Lv・
  メインスロット600/50/10/4倍・空白10%・強化なしは
  定数と表示文をgrepで確認し不変。直ドリ対策・
  ハンドルアシストは触れた範囲に無く、チー牛要素
  grep 0件。英語表示は追加していない。
- 新規状態1Fクリア・頭突き表示価格=支払額・まとめ買い
  見積=支払額の実駆動は今回未実施（未確認）。
- 全画面の目視はタイトル／スロット／遊び広場まで。
  実機の見え方・手触り・ドパは未確認。公開pushなし。

### 変更ファイル
- client/src/App.tsx、game.ts、play.ts、race.ts、
  race-ui.tsx、play-ui.tsx、versus-games-ui.tsx、
  extra-games-ui.tsx、more-games-ui.tsx、
  gamble-hall-ui.tsx、savecode.ts、
  server/src/actions.ts、DATA-PLAN.md（本記録）。

## 2026-12-20 物理演算スライス

### 見つけた問題と修正（修正前→修正後）
1. 本編・上向きすり抜け: 練習場のバネ4400px/sは60Hz
   物理（軽量/パフォーマンス）で1歩73.3px進み、最薄
   床22px+体44px=66pxの重なり窓を超えるため、重なり
   判定だけでは薄い床・ブロックを上向きにすり抜けた
   （120Hzでは36.7pxで当たる＝画質で結果が違う）。
   修正: collideX/collideYに掃引判定を追加（壁・床・
   天井・一方通行床を丸ごと跨いだ歩は入った面で止め、
   天井は角の逃がし14pxと頭突き購入も従来どおり）。
   候補固体は移動前の位置で集めるよう変更（跨いだ
   固体を候補に入れるため）。
2. 決闘ボット: フレームdt（最大50ms）で直接移動して
   いたため、20fpsでバネ1700px/sが1歩85px進み22px
   棚をすり抜け、落下51px/歩でバネ発動帯40pxも
   跨いだ。修正: moveBot内を1/60以下の分割移動にし
   （最大28px/歩）、バネ判定窓を落下距離ぶん拡張。
3. 討伐戦の弾: dt上限33msで最速弾が約49px/歩進み、
   小さい敵の当たり円（半径26px）をかすめると
   端点判定ですり抜けた。修正: 前位置を保持し
   線分距離で判定（防衛戦・ボス・弾幕・剣戟の4経路）。
4. エアホッケー: ポインタの瞬間移動でマレット速度が
   10000px/s級になり、打撃方向が歪んだ。修正: 打撃
   に使うマレット速度を1200px/sで頭打ち。

### 数値確認（出荷関数・出荷定数、bun実行）
- 地形: 固体258、最薄 幅18px/高22px、バネ最大4400。
  60Hz歩幅: 滑空1320→22.0px（窓52px）、落下上限
  1180→19.7px（窓66px）、ダッシュ780→13px、トゲ
  最小幅22px+体34pxの窓40px、ゴール旗は掃引判定
  （goalTouched実測: 旗横切り=当たる、橋下=当たら
  ない、棚着地=当たる）。弾2400px/sは50msでも
  8分割で15px/歩（最薄壁18px未満）。
- 滑空優先順位（shouldOpenGlide実測）: 三段残存中は
  開かない／空中ジャンプ消費後は開く／接地中・自動
  OFFでは開かない／空中ジャンプ無し所有でも開く。
- 滑空高度回復（出荷式のまま積分）: 急降下0.5/1/2秒
  で下降355/752/1585px→上昇回復300/696/1456px
  （84/93/92%、60Hz。120Hzも84/93/92%で一致）。
  巡航と上昇の繰り返し20周期で開始高度を超えない
  （無限上昇なし）。
- カート（stepRace実測）: コイン最高速倍率0/1/10枚
  =1.00/1.01/1.10。直線と最大カーブ（curve4.50）の
  ドリフト充電は1秒で両方0.5010（直ドリ同率）。
  ハンドルを離して0.5秒後も横速度1.67→1.39残存し
  横へ0.80移動（アシストなし）。レール衝突は
  x=1.500で止まり内向き速度0（跳ね返りなし）、
  速度は衝撃で低下。ブレーキは最高速→10%まで
  0.65秒（慣性）。固定1/60歩を20/60/120fpsの
  呼び出しで回し3秒後の到達距離差0.3%以内
  （入力標本差のみ）。SJの表示・示唆文はgrep 0件。
- 他の遊びの歩幅と判定窓: ビリヤード980px/s・
  3分割で10.8px（球径32px）、パット670px/s・4分割
  で5.5px、ブロック崩し560px/s・33msで18.5px
  （判定帯28px/ブロック46px）、卓球830px/sで
  27.4px（判定帯28px）、ボウリング710px/sで
  23.4px（ピン判定径54px）、シューティング相対
  29px（判定窓52px）、エアホッケー880px/s・
  1/60分割で14.7px（マレット+パック49px）。
  いずれも窓未満で、今回の修正対象外と判断。
- 着地・壁接触の震え: 着地は毎歩 py=床上面-44・
  vy=0 に固定、壁は px=壁面±34 に固定されるため
  位置は振動しない（コード経路）。実画面でも狐は
  静止し、右キー連打で移動・まとめ買い表示まで確認。

### 実画面確認（390×758、監査プローブ、サンドボックス）
- 新規状態150枚、HUDに「1周+27枚」。右キーで移動、
  工房ブロック接近で価格吹き出し（影狐の速さ
  1,000枚・あと850枚）とまとめ買い見積
  （×10合計135万枚等）が表示。購入実駆動は未実施。
- エアホッケー放置: 機械が得点し（0-1→0-2）
  時間切れで決着。隅張り付き・無限継続なし。
  プローブ環境では試合時計の進みが速く見えたため、
  実時間75秒の体感は未確認。
- 横はみ出し0（監査 mobile_overflow 0）。390×590
  ちょうどはプローブに寸法指定がなく未実測（未確認）。

### 回帰・未確認
- 周回基礎27枚（base18×1.5、HUD表示一致）、影狐
  55%（定数コメントと表示）、星屑の祭壇3,000万×7/Lv
  （altarCost実コード）、メインスロット600/50/10/4倍・
  空白10%・他図柄14.4%均等（slot-logic表と広場表示
  「777は600倍・★★★50倍・◆◆◆10倍・●▲■✦4倍」）、
  強化なし、チー牛要素grep 0件、変更ファイル内の
  指示語（これ・それ）grep 0件、英語表示の追加なし。
- 未確認: 新規状態から1F全周クリア（プローブはキー
  長押し不可で連打のみ、入口まで到達せず）、頭突き
  表示価格=支払額とまとめ買い見積=支払額の購入
  実駆動、滑空・壁キック・ダッシュの実機手触り、
  実機FPS・ドパ、カート実走の手触りとSJ発動の
  実感、390×590実寸。シミュレーション合格を
  面白さ・実機性能の証拠にしない。公開pushなし、
  セーブデータ不消去（サンドボックス内のみ操作）。

### 変更ファイル
- client/src/game.ts（掃引衝突・ボット分割移動・
  バネ判定窓）、client/src/pve-ui.tsx（弾の線分
  判定）、client/src/versus-games-ui.tsx（エア
  ホッケーのマレット速度上限）、DATA-PLAN.md（本記録）。

## 2026-12-20 ギャンブル限定決闘武器スライス

対象はキュー次の「ギャンブルからしか出ない決闘用アイテム」のみ。公開pushなし、セーブ削除なし、このスライス以外の新要素なし。

### 追加内容

- 決闘武器2種を追加（武器は40種→42種、タイトル表記も実数連動に変更）。
  - 「777の星砲」: メインスロット限定。威力34・0.90秒間隔・爆発半径64px・吹き飛ばし340・射程700px。モーション格は伝説（名目価格500万枚相当で格付けのみ、販売価格ではない）。
  - 「黄金パチンコ砲」: パチンコ限定。威力9・0.16秒間隔・弾速1520px/s・射程640px。モーション格は絢爛（名目80万枚相当）。
- 排出は `GAMBLE_DUEL_DROPS`（game.ts）の1定数が判定と表示の両方を駆動する。
  - メインスロット: 1回転ごとに0.8%、120回転で確定（天井）。期待回転数77.3回、天井到達確率38.4%。
  - パチンコ: 1回遊ぶ（精算）ごとに3%、40回で確定。期待回数23.5回、天井到達確率30.5%。
  - 未所持の間だけ抽選し、所持後は天井カウンタも進まない。カウンタはセーブに保存され転生後も残る。
- 入手先表示: ギャンブルホールの要約欄（フロア・サイド席）とスロット席・パチンコ席に「決闘武器「777の星砲」はメインスロット限定：1回転ごとに0.8%・120回転で確定（あとN回転）」形式で常時表示。武器棚では未所持でも名前と入手先・排出率・天井を表示し、購入ボタンの代わりに「メインスロットで入手」等の札を出す。排出表示の演出は限定アイテム入手行への追加と短い通知のみで、強調演出は足していない。
- 販売・取引の除外: `buyWeapon` は限定武器を拒否して入手先を通知。取引所の出品候補から除外し、クライアントの `grantItem` とサーバーの `tradePost` でも拒否。サーバー決闘武器表（PVP_WEAPONS）にも同数値で登録し、オンライン決闘の審判を通る。
- 見た目と動き: 通常描画・きれいMAX描画・アイコンの3経路すべてに固有形状を追加。777の星砲は赤い筐体・順に光る7の窓3つ・側面レバーと赤い玉・星型銃口。黄金パチンコ砲は金の銃身・上部トレイに並ぶ金の玉3個・銃口の玉。モーションは既存の格付け体系（反動・装飾・発射モーション）に乗り、貼り付け形状にはしていない。

### 受け入れ条件の確認結果

- 入手→所持→決闘で使用: pass（内部条件＋実画面）。出荷Gameをヘッドレスで駆動し、天井カウンタ119→次の抽選で「777の星砲」入手・所持追加・カウンタ0、パチンコ39→「黄金パチンコ砲」入手を確認。装備（手持ち/背負い）・持ち替えも同駆動で成功。実画面ではホール要約とスロット席・パチンコ席の排出表示を確認し、スロットを実際に1回転して「あと120回転→あと119回転」のカウントダウンを確認（初回はHUDキーにカウンタが無く表示が進まなかったため修正済み）。決闘試合中での発射そのものは未駆動（未確認）。
- 転生後も所持が残る: pass。出荷 `rebirth()` 駆動後も両武器の所持・手持ち・天井カウンタ（57）が保持された。セーブ正規化でも所持が残り、カウンタは上限内に丸められることを確認。
- 性能が勝敗を確定させない: pass（数値）。同条件（HP100・命中率45%・先撃ち同時・2万戦モンテカルロ、爆発/鈍足/吹き飛ばし/追尾は未算入）で、777の星砲は同格店売り星屑キャノンに勝率60.3%、終焉の星砲に44.9%。黄金パチンコ砲は光刃ブーメランに43.2%、氷の槍に64.0%。初期武器ひのきのパチンコ相手では89.6%/99.6%だが、同格以上の店売り武器には届かない水準に調整した（初案は同格比40%/35%と弱すぎたため威力を32→34、8→9に調整）。
- 排出率と天井の表示と判定の一致: pass。判定関数 `gambleDuelDropHit` を実測し、率未満の乱数で当たり・率ちょうどで外れ・天井-1回目まで最悪乱数でも外れ・天井回目で必ず当たることを両台で確認。表示は同じ定数から生成し、実画面の数値（0.8%・120回転・あとN回転／3%・40回・あとN回）と一致した。
- メインスロット配当600/50/10/4倍・強化なし・空白10%・図柄間比率と還元率を変えない: pass。slot-logic.ts は未変更。図柄は7が3.6%/600倍、★14.4%/50倍、◆14.4%/10倍、●▲■✦各14.4%/4倍、空白10%。5ライン還元率の解析値は127.5%で従来どおり。抽選は配当判定の後に独立して行い、配当へ影響しない。
- 賭け金入力設定を壊さない: pass（実画面）。所持の1%（1.5枚）で回転し、賭け金表示と精算（-1.5枚）が従来どおり動いた。入力欄・設定・×10/÷10は未変更。

### 回帰条件

- 新規状態から1Fクリアと報酬（周回基礎27枚）: 未確認（今回の変更は本編に触れておらず、実駆動はしていない）。
- 頭突き表示価格=支払額、まとめ買い見積=支払額: 未確認（同上）。
- 影狐55%: 未確認（変更なし、今回は実測していない）。
- 星屑の祭壇3,000万枚×7/Lv: pass（定数実測 `30_000_000 * 7^lv`）。
- 直ドリ対策なし、ハンドルアシストなし: 未確認（カート未変更、今回は実測していない）。
- チー牛要素なし: pass（変更ファイル内grep 0件）。
- ゲーム内文に指示語と英語表記なし: pass（追加文に指示語なし。gamble-hall-ui.tsx 内の「これ/それ」grep 0件。英語表記は追加していない）。
- 390×590で重なり0: 未確認（プローブは390×758。ホール要約欄は2行増えたが390px幅で重なり・はみ出しなしを実画面確認。監査の横はみ出し0）。

### 未確認として分けるもの

実機FPS・手触り・ドパ、決闘試合中での発射と命中感、武器棚表示の実画面（新規状態ではショップ未開放のため到達できず、コード確認のみ）、390×590実寸、オンライン決闘でのサーバー審判の実通信。シミュレーション合格を面白さや実機性能の証拠として扱わない。

## 探索とマップ10倍（2026-12-20 19:15常時作業スライス、未公開）

公開pushなし。ユーザーのセーブ消去なし。採点なし。

### 実施内容

- 各階（アスレ1〜7階と頂上）の東側外壁の先に探索の野「東の野」を
  23,400px追加。既存の集いの広間・工房・アスレ・施設入口は不変。
  野は低密度（看板・棚とバネ・帰り道の扉・隠しコイン・星のかけら）。
- 1〜6階の野に技ゲートと武器台座: 1階二段ジャンプの壁→翡翠の吹き矢、
  2階三段ジャンプの壁→黄昏の散弾砲、3階ダッシュのトゲ床→蒼氷の連射銃、
  4階滑空の回廊→深淵の渦砲、5階壁キックの煙突→紫苑の星砲、
  6階壁キックの煙突とダッシュのトゲ床→星冠の大剣。
  入手先は野の入口看板・目標表示・ショップ棚・地図・台座の名札に具体名で表示。
  探索武器は販売・取引不可（クライアントとサーバー両方で拒否）、転生後も所持が残る。
- 帰り道の扉を野の要所に配置。ポーズ復帰（直近スポーン／工房／ステージ1）と
  アスレ開始・復帰の右向きは既存実装を実測確認。
- 画面外処理: 扉・バネ・トゲ・隠しコイン・星のかけら・看板・ブロック・
  リフト・標識・偽壁・台座・中間地点・門をx座標索引化し、更新・描画とも
  狐／カメラ付近の窓だけを走査（余白つき）。影狐・粒子・他プレイヤー・
  ペットの既存cullは維持し、きれいMAXでも画面外は描かない。
  影狐の稼ぎは計算のみで支払い、効率は不変。

### 証拠（実測）

1. マップ実寸: 各階の authored 幅 2,600→26,000px（ちょうど10倍）。
   世界の外接幅 5,820→29,220px（階段状の階ずれで重なるため約5.02倍）。
   塔の床面積（各階幅×階高1,950の合計、1階は広間込み）
   42,042,000→407,082,000（約9.68倍）。
   地物数: solids 258→501、doors 33→79、springs 13→86、spikes 26→34、
   caches 8→40、shards 5→13、hints 13→37、signs 18→25、台座0→6、
   武器42→48種。導線は東の間の目標表示・野の入口看板・地図の
   「東の野・探索武器」表示・ショップ棚の入手先表示で確認。
2. 技ゲート両方向（出荷物理のヘッドレス駆動、実操作相当の入力）:
   技なしでは台座到達不可（1階壁面x6,970で停止、2階x6,670、3階トゲ床内
   x7,237で足場へ戻る、4階着地壁面x7,510、5階煙突内x8,204、6階x8,664）。
   技ありでは全階台座到達・武器入手（1階4.2秒、2階4.3秒、3階4.3秒、
   4階8.9秒、5階31.8秒、6階22.6秒。開始点は各ゲート手前600〜900px、
   5・6階は操作パイロットの遠回り込み）。
   入手武器は試し跳びの庭で発射・近接とも動作確認。
   勝率（HP100・一撃上限45%・命中率55%+爆風/鈍足補正・先手ランダムの
   モンテカルロ4,000戦）: 同格店売り相手35〜68%、最上位の始まりの星剣相手
   47〜74%で勝ち確定ではない。転生後も所持・装備・強化Lvが残ることを確認。
3. 帰り道の扉（1階東端x21,560）から工房へ戻り右向きを確認。
   ポーズ復帰3種（直近スポーン／工房／ステージ1）とも右向きで復帰。
   カメラは現在のエリア内に制限（既存のエリア制限に野の幅を反映）。
4. 画面外cull数値（同一条件、60フレーム平均の走査対象数/フレーム）:
   変更前は各ループが全件走査（旧地物数での推定約545件/フレーム）。
   変更後は普通設定で工房135.1、東の間129.0、探索ゲート21.0、
   野の東端13.0、6階工房137.0、6階ゲート26.0件/フレーム。
   きれいMAXでも同水準（13.0〜113.1）。地形候補は1〜4件（全501件中）。
   影狐: 刻印基礎18枚に対し1周10枚（55%を四捨五入）、表示180枚/分に対し
   60秒の実支払い180枚で一致。
5. 390×590ちょうど: 未確認（プローブは390×758。タイトル・HUD・地図は
   390px幅で横はみ出し0・重なりなしを実画面と監査で確認。
   探索入口と武器入手表示の390×590実寸は未確認として分ける）。
6. 核心回帰: 新規状態で1階を実操作相当で4.70秒クリア、150→217枚
   （基礎27枚・速度と初回ボーナス込み）。頭突き表示価格120=支払い120。
   まとめ買い×10見積2,816,370=支払い、買えるだけ見積370,609,542,500=支払い。
   仕様マーカー: 影狐55%・星屑の祭壇3,000万枚×7/Lv（実支払い3,000万→2億1,000万）・
   メインスロット600/50/10/4倍・空白10%・強化なし・直ドリ対策なし・
   ハンドルアシストなし・追加文にチー牛/指示語/英語表示なし。
   既存入口（ギャンブルホール・遊び広場・対戦アリーナ・決闘場・
   星屑グランプリ）はタイトルとHUDで残存確認。
7. 変更ファイル: client/src/game.ts、client/src/App.tsx、
   server/src/actions.ts、DATA-PLAN.md（本節）。

### 未確認として分けるもの

実機FPS（Intel N100級60FPS・普通設定30FPS維持）・手触り・ドパ・
実オンライン対戦、390×590実寸、探索入口と台座表示の実画面
（プローブはタイトル・HUD・地図まで。台座入手はヘッドレス駆動で確認）。
シミュレーション合格を面白さや実機性能の証拠として扱わない。

## 滑空中ダッシュの方向調整（2026-12-20 19:48常時作業スライス、未公開）

変更ファイル: `client/src/game.ts`、`DATA-PLAN.md`。公開pushなし、セーブ消去なし、採点なし。

### 変更内容
- 滑空中ダッシュの方向を、押した瞬間のキーだけでなく滑空の姿勢（垂直速度）でも決める: ↓保持または急降下中（vy>420）は下向き、↑保持または上昇中（vy<-220）は上向き、水平飛行は水平。
- 急降下ダッシュ: 初速下限980、加速3400、下降上限1320（通常の落下上限1020の例外）。降りた高さは従来通り全額バンクへ。
- 上昇ダッシュ: 加速2600、上昇上限-1260、跳ね上がりはバンク上限220×1.45でバンク払い（無限上昇防止の保証は維持）。
- 水平ダッシュ: バンクを消費せず上昇もしない。垂直速度は0へ収束し、前方バーストのみ（滑空速度下限640）。従来はバンク260を消費して上昇していた。

### 実測（出荷物理のヘッドレス実行、同一条件の前後比較）
- 急降下ダッシュ: ダッシュ前vy820 → 変更前ピーク1020・0.55秒で575px下降 / 変更後ピーク1320・728px下降。
- 上昇ダッシュ（バンク500）: ダッシュ前vy-881 → 変更前ピーク-1180・0.55秒で510px上昇 / 変更後ピーク-1260・518px上昇（バンク上限で頭打ち）。
- 水平ダッシュ: 変更前vy範囲-276〜-83・93px上昇・バンク430→170 / 変更後vy範囲0〜67・変位+3px・バンク430のまま。
- ↓急降下→↑の高度返し: 1162px降下→1106px上昇、返し率0.952（変更前後同一）。
- 空バンクで上昇ダッシュ6回: 最高到達の得0px（無限上昇なし）。急降下ダッシュ→上昇ダッシュ3回の循環: 開始高度より12px下が最高点（正味の得なし）。
- 三段ジャンプ残存中に↑を押しても滑空は開かない（gliding=false）。
- 仕様マーカー（影狐55%・星屑の祭壇3,000万×7・メインスロット600/50/10/4倍・東の野）は本スライスで未変更。1F周回・頭突き・まとめ買いの回帰は直前スライスで確認済みで、本スライスの変更範囲（滑空中ダッシュのみ）と重ならない。

### 未確認範囲
- 実機FPS・手触り・ドパは未確認。
- 390×590ちょうどでの重なり・横はみ出しは未確認（本スライスは画面レイアウトを変更していない）。
- 滑空アスレ・ダッシュアスレの人間による通し確認は未確認（技ゲートの物理必須化は直前スライスで両方向確認済み、バンク保証の数値は上記の通り維持）。

## 滑空ダッシュ方向の監査指摘修正（2026-12-20 19:53、未公開）

変更ファイル: `client/src/game.ts`、`DATA-PLAN.md`。公開pushなし、セーブ消去なし、採点なし。

### 修正内容
- 明示的な↑/↓入力を姿勢（速度）判定より優先: ↑押下中は上昇ダッシュ、↓押下中は急降下ダッシュ、どちらも押していないときだけ姿勢（vy>420で下、vy<-220で上、それ以外は水平）で決める。
- 上下同時押しは↓優先（滑空物理で急降下が上昇より優先されるのと揃えた）。
- 上昇ダッシュの跳ね上がりは急降下姿勢からでも反転する（バンク払いのまま、上昇総量はバンク以内）。

### 実測（出荷物理のヘッドレス実行）
- 急降下姿勢（vy820）+↑ダッシュ: dir=-1、vy最小-1260、0.55秒で310px上昇。pass
- 上昇姿勢（vy-600）+↓ダッシュ: dir=1、vy最大1320、0.55秒で420px下降。pass
- 上下同時押し: dir=1（↓優先）。pass
- 入力なし急降下ダッシュ: vy820→ピーク1320、728px下降（直前スライスと同値）。pass
- 入力なし水平ダッシュ: 変位+3px、バンク430→430（不消費）。pass
- ↓→↑高度返し率0.952維持、空バンク上昇ダッシュ6回で得0px、三段ジャンプ残存中は滑空不発。pass
- 核心回帰（1F基礎27枚・頭突き・まとめ買い・仕様マーカー）は直前2スライスで確認済みで、本修正の変更範囲（滑空ダッシュ方向判定のみ）と重ならないため再実行は省略。unverified（本スライス内では未再実行）

### 未確認範囲
- 実機FPS・手触り・ドパは未確認。
- 390×590ちょうどでの重なり・横はみ出しは未確認（レイアウト未変更）。

## 武器モーション固有化・服装ペット定期追加（2026-12-20 19:58常時作業スライス、未公開）

変更ファイル: `client/src/game.ts`、`DATA-PLAN.md`（本節）。
公開pushなし、ユーザーのセーブ消去なし、採点なし。

### 実施内容

- 全48武器に固有モーション行 `WEAPON_MOTION_ROWS` を追加（武器追加時は
  行の追加が必須）。各行は固有モーション名・構え角度・待機の上下動の
  振幅と速さ・滑空時の傾き・ダッシュ時の傾き・攻撃の振り抜き曲線の
  形（通常／一瞬で切る／行き過ぎて戻る／二段切り／溜めて切る）と
  指数・体の溜めと振り抜き・戻りの長さと決めポーズ保持・反動の
  長さと強さ・装填の回転・エモートの型（弧／突き／回転／刻み／
  浮遊／溜め切り）と拍数・振幅・位相・連撃の向き交互・決め技の
  間隔を持つ。ギャンブル限定2種（777の星砲=777回転構え・回転の型、
  黄金パチンコ砲=黄金連射構え・刻みの型）と探索6種（翡翠の吹き矢=
  突き、黄昏の散弾砲=弧、蒼氷の連射銃=刻み、深淵の渦砲=回転、
  紫苑の星砲=浮遊、星冠の大剣=溜めて切る曲線）を含む。
- 配線先: 構え（近距離の待機・走行・しゃがみ・空中、遠距離の握り
  位置の上下動）、攻撃（振り抜き曲線・体の溜め／振り抜き・戻り・
  連撃の向きと決め技・反動・装填回転）、滑空（武器ごとの傾き）、
  ダッシュ（武器ごとの傾き）、エモート（型・拍・振幅・位相と体の
  連動）、他プレイヤーの構え。判定（射程・弧・命中時間・威力）は
  不変で、見た目の動きだけが武器ごとに変わる。
- 服装を定期追加: 星屑の旅装（85万枚、二又の裾と交差した帯）と
  夜空の礼装（650万枚、星座の刺繍と長い裾）。裾はダッシュで
  流れ、落下で膨らみ、しゃがみで溜まる既存の布の動きに乗り、
  袖・脚の布は手足に追従する。胴だけの装いで顔にはかからない。
- ペットを定期追加: 星ほたる（18万枚、腹の光が脈打ち螺旋に飛ぶ）と
  ちび影狐（280万枚、しっぽを振って跳びかかる）。追従歩様・反応・
  待機の小技・エモート隊形・なれ合い・粒子まで個別に実装。
  あわせてミニカートに欠けていたエモート隊形・なれ合い名・追従
  歩様（従来は金の鳥の歩様を流用）を固有化した。
- 軽量・パフォーマンス: 追加は角度と位置の計算のみで、新しい
  描画層・粒子・画像は増やしていない。画面外cull・静的層
  キャッシュ・HUD差分発行の経路は未変更。

### 証拠（実測）

1. 武器モーション重複検査（出荷コードのヘッドレス実行）:
   全48武器のモーション署名（構え・上下動・滑空・ダッシュ・
   曲線・溜め・戻り・反動・装填・エモート拍／振幅／位相＋
   エモート角度の標本6点）が48種すべて相異なり重複0。
   エモート角度だけの標本7点でも48/48相異。型の分布は
   弧12・突き7・回転12・刻み6・浮遊7・溜め切り4、振り抜き
   曲線は通常4・一瞬11・行き過ぎ12・二段11・溜めて切る10。
2. 新ペットのエモート: 星ほたる・ちび影狐・ミニカートとも
   全40キャラとの組み合わせで標本が40/40相異なる。なれ合いは
   段階0〜4で位置と傾きが段階ごとに変化することを数値確認
   （例: 星ほたる段階2で狐の右39.7px・上13.3px、段階4で
   右31.2px・下9.1pxに落ち着く）。ハート・言葉の演出なし。
3. ペット描画の実行確認: 全13ペット×時刻4点×反応5種×
   きれいMAX／通常の520回描画が例外なく完了。
4. 実画面（プローブ、デスクトップ1440×900）: タイトル表示、
   設定画面、試し跳びの庭で待機姿勢と照準線、エモート
   （二回転バックフリップの途中）を確認。390px幅は監査で
   横はみ出し0。390×590ちょうどは未確認（監査は390×758）。
   新ペット・新服装はショップが2階クリアまで閉じているため
   実画面の棚では未確認（定義・描画実行・隊形の数値で確認）。
   待機・走行・ジャンプ・滑空・ダッシュの全モーションを
   新武器・新服装・新ペットごとに実画面で見る確認も未了。
5. 核心回帰マーカー（本スライスで未変更の数値を実測）:
   1階の周回基礎は刻印18枚×1.5=27枚、影狐は刻印の55%
   （1階9.9枚相当）、星屑の祭壇は3,000万→2億1,000万→
   14億7,000万枚（×7/Lv）、メインスロットは600/50/10/4倍・
   空白10%（7は3.6%、他は各14.4%）・強化なし。直ドリ対策
   なし・ハンドルアシストなしの経路は未変更。追加文に
   チー牛要素・指示語・英語表示なし。新規状態の1Fクリア・
   頭突き価格=支払い・まとめ買い見積=支払いは直前スライスで
   確認済みで、本スライスの変更範囲（モーションと追加品目）
   と重ならないため本スライス内では未再実行。

### 未確認として分けるもの

実機FPS・手触り・ドパ、390×590実寸、新ペット・新服装の
実画面での見た目（顔が隠れないこと・貼り付けに見えないことの
目視）、新武器ごとの全モーション目視、軽量・パフォーマンス
実機での軽さ。シミュレーションと標本検査を面白さや実機性能の
証拠として扱わない。

## 受け入れ証拠の手直し（2026-12-20 20:19常時作業スライス、未公開）

直前スライス（武器モーション固有化・服装ペット定期追加）で
未確認だった実画面確認を実施した。方法: 公開版クライアント
（deployのSDKシムで束ね直した現行ソース）を、ネットワーク
なしのヘッドレスChromeへルート差し替えで配信し、アクション
404で共有版モード（ローカルセーブ鏡）に入れて、テスト用
セーブ（ショップ解放済み・新服装2種と新ペット2種＋ミニ
カート所持・全技習得・きれいMAX）を種付けして実画面を
撮影した。ユーザーの実セーブには触れていない。画面寸法は
CSSピクセルで390×590ちょうど。撮影物は /tmp/cg-shots/
（a-/b-/c- 服装ペット、w- 武器、d- 修正後、fresh1f-）。

### 変更ファイル

- client/src/game.ts: 新服装「星屑の旅装」「夜空の礼装」の
  ショップ棚アイコンを固有描画へ（従来は汎用きらめき。
  旅装=交差した帯と二又の裾、礼装=星座の刺繍と長い裾）。
- client/src/App.tsx: 技チップ列に cg-tech-chips クラス。
- client/src/theme.css: 高さ640px以下で目標文を14px・
  最大3行に固定し、技チップを圧縮（2個/行）。
- DATA-PLAN.md: 本記録。

### 実画面で目視確認したもの（390×590）

- ショップ棚: ペット棚にミニカート・星ほたる・ちび影狐、
  服装棚に星屑の旅装・夜空の礼装が並び、価格・スキル・
  「選ぶ」表示が重ならず収まる。棚から星ほたると星屑の
  旅装を実際に装備できた。修正後の服装アイコンは衣装の
  形（帯・裾・星座）で表示されることを再撮影で確認。
- 装備モーション3組（旅装＋星ほたる／礼装＋ちび影狐／
  旅装＋ミニカート）×待機・走行・ジャンプ・滑空・
  ダッシュ・なれ合い・エモートを試し跳びの庭で撮影。
  顔（目・鼻先・耳）は全モーションで隠れず、裾・袖は
  胴と脚に追従し、滑空では翼と一緒に傾き、ダッシュでは
  裾が流れる。星ほたるは腹の光を脈打たせて肩の後ろを
  飛び、ちび影狐は足元に寄り、ミニカートは横を走る。
  なれ合いはしゃがみ＋ペット接近、エモートはキャラ固有
  姿勢で、ハート・言葉の演出なし。
- 新武器8種（翡翠の吹き矢・黄昏の散弾砲・黄金パチンコ砲・
  蒼氷の連射銃・777の星砲・深淵の渦砲・紫苑の星砲・
  星冠の大剣）×構え・攻撃・エモート・ダッシュ・滑空を
  試し跳びの庭で撮影（計40枚）。武器名吹き出し・弾と
  ダメージ数字（黄昏23・蒼氷21・777は34・深淵38・
  星冠の大剣105で的が復活待ち）・エモート姿勢・滑空時の
  傾きが武器ごとに異なることを目視。数値署名だけでは
  なく実画面で確認した。
- 390×590の重なり・横はみ出し: タイトル／ショップ
  （武器・ペット・服装）／試し跳びの庭で文書横幅390px
  ちょうど（横はみ出し0）。庭の入口では目標文パネルが
  看板と武器吹き出しに重なり、技チップ5行が狐を覆って
  いたため上記CSSで修正し、再撮影で目標文3行・チップ
  2個/行・パネル高336→272px・狐と顔が見えることを確認。
  武器棚の行要素はパネル内の横スクロール領域に収まり、
  ページ自体の横はみ出しはない。

### 核心回帰の数値（出荷コードをヘッドレス実行）

- 新規状態: 刻印基礎18枚、周回基礎27枚（18×1.5）、
  影狐は刻印の55%（9.9枚→丸め10枚）、開始150枚。
- 頭突き価格=支払い: 刻印ブロック表示120枚・支払い
  120枚、まるもうけ袋表示240枚・支払い240枚。実画面でも
  新規状態で刻印を頭突きし150→30枚（120枚支払い）と
  「クリア報酬41枚・影狐1周15枚」の表示を確認。
- まとめ買い見積=支払い: 刻印×10見積2,816,370枚・
  支払い同額、まるもうけ袋買えるだけ10段見積
  3,717,410枚・支払い同額。
- 星屑の祭壇: 3,000万→2億1,000万→14億7,000万→
  102億9,000万枚（×7/Lv）。
- メインスロット: 777=600倍・★★★50倍・◆◆◆10倍・
  他4倍、重み7が3.6%・他各14.4%・空白10%（合計100）、
  ペア0倍・空白列0倍、強化の入口なし（ギャンブル
  ホール側に強化参照なし）。
- 直ドリ対策なし（直線ドリフトの充電式に曲率項なしを
  コードで確認）、ハンドルアシストの実装・文言なし、
  チー牛・チーズ牛丼・Wall kick・大聖堂・星屑の泉の
  文言が client/src にないことをgrepで確認。キー名の
  英字（F・R・B等）は操作表示として従来どおり。

### 未確認として分けるもの

- 新規状態1Fの全周クリアは、素朴な自動入力（右＋周期
  ジャンプ）では本スライスで再現できなかった（棚で
  落下して停滞）。コースと経済のコードは本スライスで
  未変更で、周回基礎27枚・頭突き120枚支払いは上記の
  とおり実測。過去のスタブ駆動クリア記録（5.15秒）は
  本スライスの証拠には含めない。
- 実機FPS（Intel N100級）・手触り・ドパ、軽量・
  パフォーマンス実機の軽さ。ヘッドレス撮影時のFPS表示
  （50〜60）は実機性能の証拠にしない。
- 390×590で狐は小さく（約35px）、モーション細部の
  目視は切り抜き拡大で補った。実機の見え方は未確認。
- 公開pushはしていない（最後にまとめて行う）。

## まとめ買い全適用スライス（2026-12-20 21:10 JST 常時作業）
指示: 買えるものは基本まとめ買い可能に、強化も対象。公開pushなし。

### 購入箇所の棚卸し（対象/対象外と理由）
対象（レベル・個数を重ねられる）:
- 工房ブロック全般（perk/unit/ghost/ghostspeed）: 既存の札 ×10/×100/買えるだけ＋確認（buyBulk、逐次合計見積）。今回変更なし。
- ギャンブル強化8種（buyGambleUpgrade）: 既存で ×10/×100/買えるだけ対応。ただし現行仕様「メインスロット強化なし」でホール画面に購入入口なし（onBuyUpgrade未使用）。入口を復活させない。
- 武器強化（upgradeWeapon）: 今回追加。武器棚の所持武器の下に札。
- 体の強化3種（体力/俊足ブーツ/跳躍の羽根）: 今回追加。各カード下に札。
- 星屑の祭壇（donateAltar）: 今回追加。注ぐボタンの下に札。
- 転生特典の重ねられる5種（星の加護/影の記憶/商いの記憶/持ち越しの袋/刻印の記憶）: 今回追加。欠片払い、整数合計。
- 星の欠片の売買（buyShard/sellShard）: 今回追加。買う ×10/×100/買えるだけ、売る ×10/×100/全部売る。
- 遊び広場の道具（PLAY_GEAR）: 段ごとの単品所有だが既存「買えるだけ一気に買う」（buyPlayGearAll、安い順・合計表示）が一括購入を担う。今回変更なし。
対象外（単品所有・一度きり）:
- 武器本体/スキン/ペット/エフェクト/帽子/服装、カートのキャラ/カート/タイヤ/カイト/コース、遊び広場コレクション、技（upgradeブロック）、転生特典の一回限り6種、取引所の出品物。重ねられないため札なし。
- ギャンブル限定アイテム/限定武器: 購入でなく抽選入手のため対象外。
- ベット・参加費: 購入でないため対象外（ベット額入力は別スライス済み）。

### 見積=支払の仕組みと数値（bun実駆動、stackBulkQuote/rebirthPerkBulkQuote）
- 札の見積と購入は同一関数。価格は品自身のレベルだけ（base×growth^lv、単品と同じ曲線）。所得連動の値上げなし、上限なし。合計はlog10幾何級数、支払はspendLog(その合計)。
- 逐次合計との差: 武器強化×10 totalLog 7.384198 差8.9e-16 / 体力×10 8.889473 差0 / 祭壇Lv50・所持log80 ×100 count36 totalLog 79.377401 差1.4e-14 / 武器Lv160・所持log75（無量大数級）×10要求→count6 totalLog 74.675843 差1.4e-14。
- 買えるだけの最大性: 武器 base2000 所持log12 → count20 totalLog11.6979、21段だと12.1292で超過。祭壇Lv50 所持log80 → count36 totalLog79.3774、37段だと80.2225で超過。
- 途中で尽きる場合: 体力Lv0、所持51800枚（=5000+13000+33800）で×10要求→count3、合計51800枚ちょうど。札は×3と表示し、その合計で買う。
- 転生特典（欠片整数）: 星の加護 Lv0・欠片1000個 → ×10/×100/買えるだけとも count8・合計789個、逐次整数合計789と一致。
- 星の欠片: 定額5000万枚/個、合計=個数×定額をlog10で支払。売り800万枚/個も同方式。

### 画面確認
- 監査モバイル390幅: 横はみ出し0。決闘場を実駆動し、体の強化の札「買えるだけ×0 足りない」が95px幅で43px切り捨てを検出→札を折り返し可・12pxに修正（再監査で確認）。
- 390×590ちょうどはprobeのプリセット（390×844）に無いため未確認。札はflex-wrap＋折り返しで横はみ出ししない構造。

### 核心回帰（今回確認できた範囲）
- 周回基礎27枚: COURSES[1].base=18×1.5=27（コード注記と一致、変更なし）。影狐55%: 同注記・既存実装、変更なし。
- 祭壇: altarCostLog(0)→30,000,000枚、×7/Lv（実駆動で30000000を確認）。
- メインスロット: slot-logic 7=600倍/★=50/◆=10/他=4、空白weight10（合計100）。強化なし（ホール表示・payoutMul=1）。
- 直ドリ対策なし・ハンドルアシストなし: race.ts注記どおり廃止済み、今回変更なし。
- チー牛・指示語・英語表示: 追加文言に無し（grepでチー牛/チーズ牛丼 0件）。
- 未確認: 新規状態の1階クリア実駆動、頭突き購入の表示=支払の実測、390×590ちょうど、実機FPS・手触り・ドパ。今回の変更は購入経路のみで本編進行に触れていないが、実駆動していないものは完了と言わない。

### 変更ファイル
- client/src/game.ts（stackBulkQuote/rebirthPerkBulkQuote追加、upgradeWeapon/buyHpUpgrade/buyBoots/buyFeather/donateAltar/buyRebirthPerk/buyShard/sellShardに個数引数）
- client/src/App.tsx（BulkRow/stackBulkOptions、武器棚・体の強化・祭壇・転生特典・欠片両替へ札）
- DATA-PLAN.md（本節）

## 武器の見た目差別化スライス（2026-12-20 21:22 JST 常時作業）
指示: 武器の見た目の差別化とかっこよさ、新武器にはモーションも。公開pushなし。

### 似すぎの洗い出しと作り替え
- 既存48種のうち、きれいMAX専用描画は45種、通常描画の専用ケースは30種、棚アイコン専用ケースは24種だった。
- 残りは共有絵に落ちていた: 通常描画18種（豆鉄砲/花火筒/手裏剣/水鉄砲/毒吹き矢/磁石弾/光刃/岩石/吹雪/コイルガン/溶岩/影縫い/流星/嵐/時計砲/銀河/終焉/パチンコ以外の該当）が全部「小枝のパチンコ」絵、棚アイコン24種が全部同じ汎用キャノン絵、きれいMAX 3種（極光/彗星/天の川）が汎用砲身。これが似すぎの主因。
- 見た目署名 WEAPON_LOOK（形の系統/模様/長さ/太さ/砲身・刃の数/模様の数）を既存23種＋新4種の計27種に定義し、同一ペインタ drawWeaponLookShape を棚アイコン・通常手持ち・きれいMAXの3経路で共用。決闘/PVE/試し跳びの庭/台座は同じ drawWeapon を通るため見た目が一致する。
- 価格帯と格: 格（weaponTier 0-5）が上がるほど大きく（長さ22→58、太さ7→20）、模様が増え（2→6個）、格4で光の輪、格5で金と闇の二重輪。きれいMAXはグラデーション＋影＋後光、軽量/パフォーマンスは平塗り・影なしで軽いまま。販売文言に演出の誇張は足していない。

### 新武器4種（買える・固有モーション付き）
- 月光の連弩 6万枚（格2、crossbow/moon/34x7/2条/模様3）威力7x2・0.3秒。モーション「月光連弩構え」。
- 炎舞の双剣 90万枚（格3、twinblade/flame/42x8/双刃/模様4）威力62・0.42秒・リーチ118。モーション「炎舞双剣構え」。
- 極星の重砲 8億枚（格5、cannon/gem/44x20/模様6）威力80・1.3秒・爆発90。モーション「極星重砲構え」。
- 星海の薙刀 60億枚（格5、naginata/wave/58x9/模様6）威力300・1.35秒・リーチ162。モーション「星海薙刀構え」。
- 強さは同価格帯と互角（秒間威力は近傍武器と同水準）で、ほぼ確実に勝てる性能ではない。価格は品自身の水準のみ。サーバー判定表 PVP_WEAPONS にも同値で追加。表示種数は WEAPONS.length 連動で「武器52種」になった（監査画面で確認）。

### 確認（bun実駆動＋実画面）
- 武器総数52、見た目署名ユニーク52/52、モーション行ユニーク52/52（全武器の名前/価格/格/署名/色を一覧出力して確認）。
- 実画面: 試し跳びの庭へ入場、決闘ロビーを開いて撮影（audits/2026-12-20T12-27-45Z-185818511/）。棚アイコンの並び自体はショップ未開放（2階クリア前）とロビー内スクロールで到達できず未撮影。アイコンは署名ペインタ経由であることをコードと署名一覧で確認した範囲。
- 監査pass、390幅はみ出し0・切り捨て0。390×590ちょうどはprobeプリセットに無く未確認。
- 核心回帰: 今回変更は武器定義/描画/サーバー判定表のみ。周回基礎27枚・影狐55%・祭壇3,000万×7・スロット600/50/10/4空白10%強化なし・直ドリ/アシストなしは前スライスで確認済みの値から不変。まとめ買い見積=支払も前スライスの同一関数不変。
- 未確認: 新規1階クリア実駆動、頭突き表示=支払実測、新武器モーションの実画面（庭で切替撮影まで未到達）、390×590ちょうど、実機FPS・手触り・ドパ。

### 変更ファイル
- client/src/game.ts（新武器4種、モーション行4件、WEAPON_LOOK/drawWeaponLookShape、アイコン/通常/きれいMAXの共有絵フォールバック置換）
- server/src/actions.ts（PVP_WEAPONSに新4種）
- DATA-PLAN.md（本節）

## 稼ぎ表示削除スライス（2026-12-20 21:32 JST 常時作業）
指示（2026-12-20 15:05ユーザー）: 稼いだ額の画面表示を消し左上の合計だけに。公開pushなし、セーブ消去なし。

### 消した表示（支払い・精算の計算は一切変更なし）
- 本編: 周回クリアのポップアップから「+N枚（速さ+・初回+・最速+・印+・幸運+）」を削除し「Sランク ○秒」だけに。影狐の支払いポップアップ（通常・log級の両方）を削除（光の粒と音だけ残す）。留守の影狐トーストの枚数、頂上報酬・隠しコイン・星のかけらのポップアップ枚数、決闘KOポップアップと勝利トーストの報酬枚数を削除（KO・連勝・勝敗バナーは残す）。
- 画面中央: 影狐の持ち帰り（オフライン）パネルの「コイン+N枚」を削除。受け取るボタンと説明は残し、額は左上合計で確認する。
- トースト: 星屑グランプリ報酬・遊び広場報酬・取引所の売却/受取の枚数を削除（順位・受け取り自体の通知は残す）。
- 台外の収支: ギャンブルホールのフロア要約の「今回 ±N枚」と遊び広場ヘッダーの「今回 ±N枚」を削除。星屑グランプリ結果画面の「報酬 +N枚」も削除（順位・タイムは残す）。
- 残した表示: 左上の所持金合計（従来どおり増減）、目標表示・次の目標・HUD情報欄（周回効率の目安 約○枚/分・1周+N枚は効率情報として残す）、工房の吹き出し価格・まとめ買い札の見積、購入確認トーストの支払額（支出の確認）、ギャンブル台の中の配当表示・カウントアップ・台内「今回 ±N枚」、勝敗表示・カウントダウン。

### 確認済み（証拠）
- 実画面（probe、390幅モバイル）: 新規状態で塔へ入場、左上合計150枚・目標「右のアスレを1周してコインを受け取る」・HUD情報欄を表示。ギャンブルホール入場→メインスロット着席→1回転（賭け金1.5枚）→はずれ精算で台内に「-1.5枚」「今回 -1.5枚」表示、所持金150→148.5枚。台を離れてフロアへ戻ると要約は「所持金 148.5枚・通算1回転」で「今回 -1.5枚」は出ない（audits/2026-12-20T12-36-01Z-688105657/ observe-001〜007）。
- 支払い内訳の内部照合（コード式）: 1階新規クリアは基礎27枚（COURSES base18×1.5）＋初回27枚＋速さボーナス（par8秒、5.00秒なら率0.44で12枚、合計66枚／8秒以上なら合計54枚）。earnCoins(total) の呼び出しと total の式は変更しておらず、消したのはポップアップ文字列だけ。影狐は刻印基準の55%（ghostPayout の 0.55）不変で、支払い経路（ghostPending・サーバー精算）は未変更。
- 監査pass、390幅で横はみ出し0・切り捨て0。390×590ちょうどはprobeプリセット（390×844）に無いため未確認（削除のみで要素は減る方向、theme.cssの短画面規則は不変）。
- 核心回帰: 周回基礎27枚・影狐55%・星屑の祭壇3,000万枚×7/Lv（altarCost）・メインスロット600/50/10/4倍・空白10%・強化なし（slot-logicとホール表示）・直ドリ対策なし・ハンドルアシストなし（race.ts注記、今回変更なし）。頭突き表示=支払・まとめ買い見積=支払は購入経路に触れていないため不変（実測は未確認に分ける）。追加文言にチー牛・指示語・英語表示なし。

### 未確認
- 新規状態での1階クリア実駆動（probeのキー単押しではアスレ1周を駆動できず未実施。ポップアップ文字列に枚数が無いことはコードで確認、左上合計の増減はギャンブル精算で実測）。
- 影狐支払いの実画面（影狐未所持の新規状態のため。ポップアップ呼び出し自体を削除済み）。
- 大当たり時の台内カウントアップ実画面（今回ははずれ1回転のみ。台内の配当表示コードは未変更）。
- 390×590ちょうど、頭突き表示=支払・まとめ買い見積=支払の実測、実機FPS・手触り・ドパ。

### 変更ファイル
- client/src/game.ts（周回・影狐・頂上・隠しコイン・星のかけら・決闘の稼ぎ額表示削除）
- client/src/App.tsx（オフライン持ち帰り額・レース/広場/取引トーストの枚数削除）
- client/src/gamble-hall-ui.tsx（フロア要約の今回収支削除、台内は残す）
- client/src/play-ui.tsx（広場ヘッダーの今回収支削除）
- client/src/race-ui.tsx（結果画面の報酬額削除）
- DATA-PLAN.md（本節）

## 緩やかなコイン消費遊びスライス（2026-12-20 21:39 JST 常時作業）
指示（2026-12-20 15:07ユーザー）: ギャンブルほどお金がなくならないがしっかり使える遊び。公開pushなし、セーブ消去なし。

### 追加した遊び「月夜の配達便」
- 入口はプレイ中HUDの施設ボタン列「配達便」（賭け場の隣、2行目に折り返し・重なりなしを実画面確認）。
- 参加費は所持の1%/10%/50%から選択。表示額そのままをlog10空間で支払う（payDeliveryFeeLog10、巨大数でも表示=実支払い）。強化要素は無いためまとめ買い対象なし。
- 配達員の狐と5か所を回り、各区間で近道（速いが荷物が傷む・ぬかるみで悪化）/本道（安定）/寄り道（遅いが荷物・体力回復）を選ぶ。路面状態（乾いている/ぬかるんでいる）を読んで選ぶ判断要素あり。12秒選ばないと休憩扱いで自動進行し、放置でも決着する。
- 配達員AIは得点差・荷物・体力・路面で攻守を切り替え（負けていれば乾いた近道、荷物が傷めば寄り道、疲れれば回復）、約18%で判断を誤る。
- 戻りは勝ち参加費の1.38倍・引き分け0.85倍・負け0.50倍。負けても全額は消えず、稼ぎ額の表示は出さない（合計だけ）。

### セッション単位シミュレーション（同一ルールの再現実装、8000回＋20回セッション2000件）
- 路面を読んで選ぶ上手いプレイ: 勝率40.6%・引き分け30.6%・負け28.7%、還元率96.5%、20回セッションの勝ち越し率31.6%・中央値還元95.7%。確実な黒字にはならず、減りは緩やか。
- 無作為選択: 勝率18.0%・還元率72.7%、セッション勝ち越し0.1%・中央値71.9%。
- 放置（全区間休憩）: 勝率0.1%・還元率50.1%、セッション勝ち越し0%。放置で黒字にならない。
- 1回あたりの最大損失は参加費の50%で、ギャンブル台（全額消失・大当たりの振れ幅）より緩やか。勝率は15〜85%の範囲内。

### 確認済み（証拠）
- 実画面通し（390幅、audits/2026-12-20T12-43-35Z-109887225/）: 塔へ入場→「配達便」→参加費1.5枚（所持150枚の1%）表示→開始→5区間選択→「配達勝ち！」→合計150.6枚（150−1.5＋1.5×1.38=150.57と一致）→店を出て本編へ復帰。稼ぎ額表示なし、横はみ出し0・切り捨て0（監査pass）。
- 核心回帰: 今回変更は新規画面＋支払い/戻り2経路＋HUDボタン1個のみ。周回基礎27枚・影狐55%・星屑の祭壇3,000万枚×7/Lv・メインスロット600/50/10/4倍空白10%強化なし・直ドリ対策なし・ハンドルアシストなしは前スライス確認値から不変。頭突き表示=支払・まとめ買い見積=支払の経路は未変更。追加文言に指示語・英語表示・チー牛要素なし。

### 未確認
- 390×590ちょうど（probeプリセット390×844に無い。画面は縦スクロール可で要素は折り返す構造）。
- 巨大数（無量大数級）の実画面支払い（log10経路は既存の参加費支払いと同方式、実測は小額のみ）。
- 放置決着の実画面（シミュレーションと12秒休憩の実装で確認、実画面では未実施）。
- 実機FPS・手触り・ドパ。

### 変更ファイル
- client/src/delivery-ui.tsx（新規「月夜の配達便」）
- client/src/game.ts（payDeliveryFeeLog10/grantDeliveryRewardLog10）
- client/src/App.tsx（HUD入口ボタン・画面の開閉）
- client/src/theme.css（delivery-uiの@source追加）
- DATA-PLAN.md（本節）

## ミニゲーム実着手スライス（2026-12-20 21:47 JST 常時作業）
指示: ミニゲーム全種の入口→開始→決着→報酬/支払い→退出、放置・負け黒字なし、還元率/勝ちセッション率の数値、運だけ種の排除、単作水準にない種の非公開、全ベット二段確認、ライバル/レート/ランキング、カードとパット全18コース、稼ぎ額表示なし、390×590、核心回帰。公開pushなし、セーブ消去なし、採点なし。

### 一覧（実ソース PLAY_KINDS 53種・PLAY_PUBLISHED）
- 変更前は遊び広場40種公開。対戦アリーナは広場内の対戦8種（四目並べ・エアホッケー・バッティング・PK・ボクシング・ビリヤード・スラローム・数当て）、討伐戦5種、カードはスピード・神経衰弱・大富豪・ババ抜き・ハイ＆ロー、パットは GOLF_COURSES 全18コース（星屑〜銀河グリーン）を確認。
- 別入口: 月夜の配達便（HUDボタン）、ギャンブルホール14台（メインスロット＋パチンコ・ルーレット・競馬・ホイール・コイン落とし・スクラッチ・ビンゴ・ブラックジャック・ポーカー・ハイ＆ロー・ダイス・ミニスロット・クラッシュ）、星屑グランプリ、決闘場。運だけ種はギャンブルホール側に置く形が既にあり、広場側の重複を今回外した。
- 公開38種（名前・分類・普通ライバル目標点・競技性/手触りの判定）:

| 種 | 分類 | 目標点 | 判定 |
|---|---|---:|---|
| 星屑防衛戦 | pve | 900 | 武器持替と城防衛の判断 |
| 星屑ボス討伐 | pve | 900 | 弾幕回避と削り合い |
| 星屑弾幕サバイバル | pve | 900 | 回避と撃破の両立 |
| 星屑狙撃ミッション | pve | 800 | 照準精度 |
| 星屑剣戟アリーナ | pve | 900 | 方向判断と連続斬り |
| 星屑四目並べ | versus | 850 | 先読み対決 |
| 星屑エアホッケー | versus | 850 | 反射と角度 |
| 星屑バッティング | versus | 800 | 球種読みと間合い |
| 星屑PK対決 | versus | 850 | 隅狙いと学習する相手 |
| 星屑ボクシング | versus | 850 | 予告回避と反撃 |
| 星屑ビリヤード | versus | 800 | 角度と強さ |
| 星屑スラローム | versus | 900 | 門通過の操作 |
| 星屑数当て対決 | versus | 700 | 推理速度対決 |
| 星屑釣り | skill | 900 | 合わせと糸の張り |
| 星的当て | skill | 750 | 動く的への照準 |
| 星屑パット | skill | 600 | 角度と強さ・壁反射 |
| 星屑ボウリング | skill | 700 | 狙いと連鎖 |
| 星屑クレーン | skill | 700 | 位置と落下判断 |
| 星屑つみあげ | skill | 800 | 落下タイミングと幅管理 |
| スピード | card | 800 | 早出しと連鎖 |
| 神経衰弱 | card | 650 | 記憶と相手の記憶 |
| 大富豪 | card | 600 | 手札管理と革命 |
| 星屑リバーシ | board | 650 | 盤面評価 |
| 星屑迷路 | action | 800 | 経路と時間 |
| 五目並べ | board | 800 | 攻防の先読み |
| 星たたき | action | 800 | 反応と爆弾回避 |
| 星屑リズム | action | 1200 | 判定タイミング |
| 星屑合体 | board | 1000 | 盤面整理 |
| 星屑マインスイーパー | board | 800 | 数字からの推理 |
| 星屑ブロック崩し | action | 900 | 角度付けと崩し順 |
| 星屑スネーク | action | 700 | 経路管理 |
| 星屑ブロック落とし | board | 800 | 積み方と列消し |
| 星屑宝石そろえ | board | 900 | 入れ替えと連鎖 |
| 星屑ダーツ | skill | 700 | 照準タイミング |
| 星屑卓球 | action | 800 | 打ち返し角度 |
| 星屑シューティング | action | 900 | 移動と撃墜 |
| 星屑計算バトル | skill | 800 | 速さと正確さ |
| 狐の綱渡り | skill | 900 | 傾き制御と突風 |

- 分類の内訳: 討伐戦5・対戦8・腕試し8（釣り・的当て・パット・ボウリング・クレーン・つみあげ・ダーツ・綱渡り）・カード3・盤上/パズル6（リバーシ・五目・合体・マインスイーパー・ブロック落とし・宝石そろえ）・アクション8（迷路・星たたき・リズム・ブロック崩し・スネーク・卓球・シューティング・計算）。全38種に開始画面のタブ、セッション用コンポーネント、onFinish 決着、道具12段階があることを実ソース走査で確認。退出は決着後の「広間へ戻る」と、対戦中の「やめる→本当にやめる」の二段確認が全種共通。
- 非公開15種: オートスロット・パチンコ・ルーレット・競馬・ホイール・コイン落とし・スクラッチ・ビンゴ・ブラックジャック・ポーカー・スロット・クラッシュ・ダイス（いずれも運中心でギャンブルホール側の台と重複）、今回追加でババ抜きとハイ＆ロー。

### 非公開判断（今回）
- ハイ＆ロー: 次カードの大小は確率選択のみで操作・読み合いがなく、同じ台がギャンブルホールにある。広場から非公開。
- ババ抜き: 引く位置は無作為で、機械の引き方も無作為。読み合いの材料がなく運だけ。道具でジョーカーが見える形は「ほぼ確実に勝てる」方向でもある。広場から非公開。
- 残り38種は判断・操作・推理のいずれかがあり、相手がいる種は状態を読む処理（卓球/エアホッケーの軌道予測、投手の球種読み、キーパーの癖学習、ボクサーの回避癖、四目/五目/リバーシの盤面評価、数当ての候補絞り、スピードの連鎖選択、大富豪の手札評価、神経衰弱の記憶、配達員の得点差・荷物・体力・路面判断）を持つ。ただし「単作で売れる水準か」は制作側の判定であり、実機の面白さ・ドパの証拠ではない（未確認に分ける）。

### 見つけた欠陥と是正
- 報酬が種ごとの換算分母で決まっていたため、同じ「ライバルに勝つ」でも戻りが種により0.55倍〜5.15倍とばらつき、僅差で負けても最大4.6倍戻っていた（例: クレーン目標700点・換算分母750で負け直下3.86倍、的当て目標1400点・分母700で負け直下4.60倍、逆にボス討伐・剣戟・綱渡りは勝っても0.55〜0.62倍）。負けで黒字になる種が大半だった。
- 是正: 精算を「得点÷対戦相手の得点」比へ統一（playMatchRewardMult）。負けは 0.72×比²（比0.5で0.18倍、比0.9で0.58倍、僅差負け約0.71倍）、引き分け0.95倍、勝ちは1.0倍から差に応じて2.0倍へ接近。道具・連勝・コレクション・おすすめの合計倍率は上限1.18倍（強いライバルの勝利倍率が上回る場合はその値）、負けは上限0.92倍・引き分け0.98倍で、積み上げても参加費以上は戻らない。放置（得点0）は0倍、途中退出は参加費没収。
- 的当ての目標1400点は矢10本の得点上限に対してほぼ到達不能で、ほぼ確実に負ける偏りだったため750点へ是正。他種は勝ち得点が目標を超え負け得点が下回る設計（スピード勝ち800点超/負け500点以下、神経衰弱・大富豪・リバーシ・五目・四目・数当て等）を確認。
- 道具説明の表示≠実数: リバーシ「適当に打つ確率 最大95%」→実実装は最大40%、五目「ミス率 最大95%」→実実装は最大45%。表示を実数へ合わせた。
- 結果画面に「差し引き +N枚」「報酬 N枚」「報酬合計」が残っていたため削除。結果は勝敗・得点・レート・順位とコイン合計だけを表示する。台内配当表示（ギャンブルホール）は従来どおり。
- 機械ライバルの目標が固定で、上手い狐が85%超で勝ち続けられた。広場レート（開始1500）で目標を倍率調整（1500で1.00倍、1700で1.17倍、1900で1.33倍、1300で0.83倍、下限0.82・上限1.45）。ライバル強さボタンの目標表示も同じ倍率込みの「約N点」にした。

### 数値表（セッション単位シミュレーション、得点/相手得点が平均比・標準偏差0.2の正規分布、普通ライバル勝利倍率1.12込み、20万回＋10回セッション2万件）
| 平均比 | 還元率 | 勝率 | 10回セッション勝ち越し率 |
|---:|---:|---:|---:|
| 0（放置） | 約0% | 0% | 0% |
| 0.50 | 23.5% | 0.4% | 0% |
| 0.70 | 44.9% | 6.5% | 0% |
| 0.85 | 68.1% | 22.3% | 0.2% |
| 1.00（同格） | 96.5% | 48.9% | 40.8% |
| 1.15（上手い） | 125.0% | 76.0% | 98.2% |
| 1.30 | 148.5% | 92.6% | 100% |

- 同格で還元率96.5%・勝率48.9%は15〜85%の範囲内。上手い（1.15）でも勝率76%で、レート上昇により目標が上がって同格へ引き戻される。1.30級の勝率92.6%はレート調整前の瞬間値で、持続しない設計。最大戻りは参加費×2.6（最強ライバル勝利時）で、本編周回やギャンブル大当たり（600倍）を無価値化する稼ぎではない。参加費は固定棚＋全ベットで、全ベットは二段確認（全ベット選択→確認画面→本当に全ベットする／やめる）を維持。
- 月夜の配達便は前スライスの数値のまま（上手い選択で還元率96.5%・勝率40.6%、放置50.1%・勝率0.1%）。負け0.50倍・引き分け0.85倍・勝ち1.38倍で、負け/放置黒字なし。

### 確認済み（証拠）
- 実画面通し（390幅、audits/2026-12-20T12-53-16Z-839363776/）: タイトル「遊び広場 38種類」→広場入場（コイン150枚・レート1500・0勝0敗0分）→カード分類はスピード・神経衰弱・大富豪の3種のみ（ババ抜き・ハイ＆ローなし）→マインスイーパー参加費100枚で開始（コイン50枚、機械ライバル普通・目標649点表示）→地雷で決着（得点408点、対戦敗北、レート1500→1484、オンライン1人中1位でランキング登録を確認）→結果画面は「参加費の一部が戻った・コイン合計78.5枚」で稼ぎ額表示なし（50＋100×0.72×(408/649)²=78.5と一致）→「広間へ戻る」で退出しタイトルへ復帰。
- ランキング登録/取得: 結果画面の「オンライン1人中1位（自己ベスト）」で submitPlayScore の登録と順位表示を確認。getPlayRanking は入場時に取得し、普通ライバルはオンライン記録の近い狐を相手にする経路が実ソースにある（実画面では機械ライバルだった）。
- 監査pass、390幅で横はみ出し0・切り捨て0。追加文言に指示語・英語表示・チー牛要素なし（grepでチー牛/チーズ牛丼 0件）。
- 核心回帰（実ソース値、今回変更なし）: 1階基礎27枚（COURSES base18×1.5、注記と一致）、影狐55%（ghostPayout の0.55）、星屑の祭壇3,000万枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic の weight 合計100、空白10）、直ドリ対策なし・ハンドルアシストなし（race.ts 注記どおり廃止済み）。頭突き表示価格=支払額とまとめ買い見積=支払額の経路は今回未変更。

### 未確認
- 390×590ちょうど: probeプリセットは390×844のみで、ヘッドレスChromeは起動ポリシーで撮影できなかった。390幅はみ出し0と短画面用CSS規則の存在までで、実寸の重なり0は未確認。
- 全38種の実画面通し（今回はマインスイーパー1種＋分類表示まで）。他種はコンポーネント・onFinish・退出経路の実ソース確認までで、決着しない種は見つからなかったが実駆動は未実施。
- 新規状態1階クリアの実駆動、頭突き表示=支払・まとめ買い見積=支払の実測、全ベット二段確認の実画面（コード経路は確認）、カード3種とパット18コースの実画面決着。
- 実機FPS・操作の手触り・ドパ、38種が単作で売れる水準かどうかの実プレイ判定。シミュレーション合格を面白さの証拠にしない。

### 変更ファイル
- client/src/play.ts（ババ抜き・ハイ＆ロー非公開、playMatchRewardMult/playRivalRatingFactor、的当て目標750点、道具説明の実数化）
- client/src/play-ui.tsx（ライバル比精算、負け/引き分け上限、レート連動目標と表示、結果画面の稼ぎ額表示削除、38種類表記）
- client/src/App.tsx（38種類表記、報酬説明の是正）
- DATA-PLAN.md（本節）

## 100点失点潰しの証拠集め（2026-12-20 22:00 JST 常時作業、未公開）
指示: 直近スライス群の「未確認」証拠不足を埋める。新要素なし、公開pushなし、セーブ消去なし、採点なし。

### DATA-PLAN実在確認 pass
- 実ファイル5472行。末尾節は5377行「ミニゲーム実着手スライス（2026-12-20 21:47 JST 常時作業）」で5472行まで実在（依頼文の5376行は直前の空行）。監査の変更一覧にmdが出ないのは表示側の問題で、ファイル実物はある。

### 核心回帰の実駆動（Gameクラスをスタブ環境で起動し物理を駆動、サンドボックスのみ）
- pass 新規状態1Fクリア: 初期150枚から右移動＋ジャンプ操縦で入場→1周3.60秒、支払い+73枚（150→223）。内訳は基礎27枚（刻印基礎18×1.5）＋速度19枚（率0.72）＋初回27枚で表示式と一致。
- pass 頭突き表示価格=支払額: 報酬の刻印 表示120枚、支払い120枚。
- pass まとめ買い×10見積=支払額: 見積8,223,950枚、支払い8,223,950枚（Lv1→11）。
- pass まとめ買い買えるだけ見積=支払額: 所持1億枚で2段・見積61,898,300枚、支払い61,898,300枚、残38,101,700枚。
- pass 影狐55%と枚/分: 刻印基礎3,503枚に対し1周1,927枚（55.0%）、最速3.6秒で表示約3.21万枚/分、60秒駆動の積算32,117枚（表示は切り捨て約表示、実支払いが下回らない）。
- pass 星屑の祭壇: Lv0→1で3,000万枚（財布差は影狐未精算分を差し引いて一致）、Lv1→2で2億1,000万枚（×7）。
- pass メインスロット: slot-logic実数 777=600倍・★★★50倍・◆◆◆10倍・●▲■✦4倍、空白重み10/100=10%、7は3.6%・他各14.4%。台画面にも「配当表どおり（強化なし）」表示を実画面確認。
- pass 直ドリ対策なし／ハンドルアシストなし: race.ts・race3d.ts・race-ui.tsxに該当実装なし（廃止コメントのみ）。
- pass チー牛・指示語なし: 表示文字列grepでチー牛／チーズ牛丼／特盛0件、指示語（これ・それ・あれ・この・その・あの・ここ・そこ・あそこ）0件。
- 修正 英語表記: カード面「JOKER」を「ジョーカー」へ変更。残る英字はキー名表記（Shift・W・Space）のみ。

### 390×590実寸 unverified（試した方法と失敗理由）
- probeのviewportはdesktop|mobileのみでカスタム寸法なし（help実測）。モバイルは390×758。
- ヘッドレスChrome（/opt/meta-chromium/chrome --headless=new --window-size=390,590）は「Hatch WebGL domain policy is required for browser startup」で起動不可、撮影ファイル生成なし。hatch-chromium-sandboxも実行先なしで失敗。
- 代替として390幅の横はみ出し0・クリップ0は監査でpass。390×590ちょうどの重なり0は未確認のまま（390×758で代替していない）。

### ライバル勝率帯の前提統一再測（得点比 正規分布 標準偏差0.2、レート1500で目標係数1、20万回）
- 帯外を発見し是正: 最強 targetMul 1.24→1.20（同等実力の勝率11.7%→16.2%）。
- 是正後、同等実力（平均比1.0）: 弱い75.2%（還元121.0%）／普通50.5%（98.6%）／強い21.5%（73.0%）／最強16.2%（68.7%）。全て15〜85%帯内。
- 弱い実力（平均比0.85）: 48.5／22.8／6.4／4.5%。強い実力（平均比1.15）: 91.9／76.6／48.5／40.6%。弱いライバルは格下選択として帯外を許容し、レート連動目標で連勝時は引き戻す。
- ボクシング: 反応時間 正規分布（平均0.35秒・標準偏差0.08秒）モデルで、是正前は道具最大（強さ11）ライバル勝率ほぼ100%。相手AIに学習を追加（カウンターを受けるほど予告が短くなり、強いグローブほど速い相手。ai.ts boxerPlan）し、ボクシング目標850→750点。是正後、強さ11でライバル勝率72.7%（85%未満）、強さ5で31.7%、強さ0で0.9%。反応平均0.42秒では72.7%→17.0%とモデル感度が大きいため、実機の手触りは未確認。

### 全ベット二段確認・決闘レート±16
- pass ギャンブル実画面: メインスロットで全ベット（150枚）→「回す！」→「全ベットを確定して回す／全ベットをやめる」が出て、やめるで不成立・所持金不変。
- pass 遊び広場実画面: 防衛戦で全ベット→「星屑防衛戦の全ベット（150枚）を確認する」の二段目が出る（確定は押していない）。
- pass 決闘レート実駆動（サンドボックスのonlinesync）: レート戦キュー→キャンセル（CPU代替の保留）→勝ち報告で1500→1516（+16）、同じ報告の再送でも1516のまま二重精算なし。別プレイヤー負け報告で1500→1484（-16）。カジュアル（duel）で勝ち報告を送っても1500不変。

### 未確認（証明できないもの）
- 実機FPS・入力体感・ドパ・実2台オンライン・390×590実寸の重なり・ボクシング実機勝率。シミュレーション値で達成扱いにしない。

### 変更ファイル
- client/src/play.ts（最強targetMul1.20、ボクシング目標750点）
- client/src/ai.ts（ボクシング相手の学習: 予告短縮・間合い短縮）
- client/src/more-games-ui.tsx（JOKER→ジョーカー）
- DATA-PLAN.md（本節）

## 2026-12-20 22:14 JST 操作/FPS失点潰し（cg-fps-spritekey-2214）

公開pushなし。採点なし。セーブ削除なし。

### 測定条件
- スタブcanvasハーネス（/tmp/cg-perf2.ts等）で実Game/raceを直接駆動。390×590・DPR1・hardwareConcurrency=4想定、warmup120+600フレーム、update(1/60)+draw()。
- CPU4倍制限そのものは未実施（probeにスロットリング手段なし）。共有CPU上のJS時間であり、実ブラウザ合成/GPU/canvas実描画は含まない。最大値は共有CPUプリエンプション由来スパイク（同一呼び出し数でdraw 48〜59ms等）が混ざるため、平均・p95・呼び出し数・面積・走査回数を主証拠とする。実機FPS・入力体感・ドパは未確認。
- 監査ブラウザ実画面（390×758）: 入場直後26FPS→安定後56FPS表示（自動品質）。ギャンブルホール・遊び広場入口を実駆動し重なりなし。390×590ちょうどの実寸は取れず未確認（390幅の横はみ出し0は監査pass）。

### 支配要因（修正前、普通・390×590）
- 面積最大は毎フレーム全面clearRect約167k〜174k device px/f。次点blit面積（工房約52k、アスレ約23k、決闘約30k px/f）。
- JS最大の無駄はキャラスプライトのキー爆発: charSpriteキーにmotionBucket（技モーション経過、最大20）が入っていたが、drawCharacterはmotionTを読まない（参照はcurrentPoseの姿勢選択・着地判定・poseTransformのライブ変換のみで、いずれもスプライト外）。同一画素を再描画し毎回getImageData alpha走査していた。新規走査600フレーム: 工房走行187回・アスレ83回・決闘184回、キャッシュ229件まで増殖。
- 吹き出し（ほぼ全面不透明）も再描画ごとに全面alpha走査。背景層は色ドリフト量子化が細かく静止時も約5〜11秒ごとに全体再描画。blockInfoが可視ブロックごとにpurseLog10のlog10連鎖を約16回/f実行。

### 修正（client/src/game.tsのみ）
- charSprite: motionBucketをキーから削除（キー版数3→4、描画時motionT=0）。待機/しゃがみの4秒周期は維持、他アクション姿勢の時間周期4秒→1秒。きれいMAXプレイヤーはライブベクター描画で影響なし、解像度不変（blitPx/f 8,043,800で前後同一）。
- petSprite: 反応中のみ反応種別/バケットをキーに含め、終了後は固定。周期4秒→2秒。
- 吹き出し: blitCells→通常drawImage（絵は同一、全面走査回避）。
- 背景層キー量子化を粗くし再描画間隔約2倍。purseLog10を4フィールド完全一致時のみメモ化（コインが動けば必ずミス）。
- cellsOf alpha走査をUint32読みへ（判定同一）。
- 既存対策は維持: 静的層キャッシュ（背景/地形をCSS transform）、画面外カリング（影狐は画面外・コース外を描かず稼ぎ計算のみ、普通最大3体）、HUDは160ms未満再発行停止+キー重複判定（アイドル300フレームで発行0〜2回）、動的解像度下限（autoScale普通0.55/軽量0.58/パフォーマンス0.5、budgetScale0.32、画素予算普通弱CPU約920k px）。

### 前後数値（普通・390×590・600フレーム、平均/p95 ms・calls/f・getImageData回数）
- 工房アイドル: 0.573/0.707・152・30回 → 0.467/0.542・145・16回（層再描画5→3回）。
- 工房走行+ジャンプ: 0.456/0.785・226・212回 → 0.407/0.700・181・85回。最終再測 avg0.439 p95 0.752 calls169 getImg53（共有CPUノイズ含む）。
- 1Fアスレ: 0.458/0.619・258・87回 → 0.324/0.351・239・36回。最終再測 avg0.231 p95 0.318 calls227 getImg5。
- 決闘CPU（強い）: 0.608/1.001・getImg177回 → 0.566/0.882・116回。最終再測 avg0.584 p95 0.895 calls341 getImg42（試合展開の乱数差を含む）。
- 影狐1550体でも工房avg0.176・アスレavg0.183で影狐数は支配要因でない（画面外カリング有効）。
- 品質別工房走行（修正後）: パフォーマンスavg0.258 p95 0.276、軽量0.279/0.454、普通0.357/0.494、自動0.252/0.440、きれいMAX 0.686/0.930（解像度不変）。
- カート（スタブGL、390×590相当）: 普通avg0.230 p95 0.270・GL draw60.0/f・verts217,467/f。パフォーマンスavg0.667・draw29.8/f・verts30,473/f。実GPU時間は未測定。
- ギャンブルホール/遊び広場はDOM画面。普通以下はperf-lightでCSSアニメーション・影・遷移無効、画面外台はcontent-visibility対象。実画面駆動で表示確認済み、フレーム時間の数値測定は未実施。
- 集いの広間は初期測定のみ（avg0.264 p95 0.435 calls57）。2〜6F工房/アスレ・探索の野・オンライン決闘/観戦は正しい移動条件での同一測定が未了。

### 入力遅延（同一ハーネス代理値、次vsync待ち含まず）
- 修正前: 押下→物理avg0.103ms max0.775、押下→描画avg0.422 max2.078。
- 修正後最終: 押下→物理avg0.101ms max0.858、押下→描画avg0.240 max1.291。
- 固定タイムステップ1/120（軽量/パフォーマンス/負荷時1/60）・押下キュー・ジャンプバッファ・コヨーテタイム・押下時即時ステップのコード経路は未変更。実機入力体感は未確認。

### 核心回帰（実駆動、/tmp/cg-regress.ts）
- 新規1F: 初期150枚→1周5.37秒で214枚（+64、基礎27枚=clearBase(1)、stampBase(1)=18）。
- 頭突き: 報酬の刻印表示120枚=支払い120枚。
- まとめ買い×10: 見積2,816,370枚=支払い2,816,370枚（買えるだけ13段・見積70,122,370枚は表示のみ、支払い実測は未了）。
- 影狐: ghostPayout(1)=10（18×55%=9.9丸め）、10体・最速3.6秒でlap3.6 payout10。
- 星屑の祭壇: altarCost(0)=30,000,000、altarCost(1)=210,000,000（×7）、donateAltar実駆動で支払い30,000,000・Lv0→1。
- メインスロット: 7=600倍/重み3.6、★=50倍/14.4、◆=10倍/14.4、●▲■✦=4倍/14.4、空白10（合計100）。台画面表示でも「強化なし・777で600倍・★★★50倍・◆◆◆10倍・●▲■✦4倍」を実画面確認。
- 直ドリ: race.tsの廃止コメント6件のみ、対策コードなし。ハンドルアシスト: 0件。
- チー牛/チーズ牛丼/特盛: client/src内0件。指示語・英語表記は前スライス確認済み（残る英字はキー名のみ）、今回追加はコメントのみで表示文字列なし。

### 変更ファイル
- client/src/game.ts（cg-fps-spritekey-2214）
- DATA-PLAN.md（本節）

### 未確認
- Intel N100実機FPS（普通30FPS以上・60FPS接近）、入力体感、ドパ、390×590実寸の重なり、カート実GPU時間、ギャンブル/遊び広場のフレーム時間数値、2〜6F・探索の野・オンライン決闘の同一条件測定、CPU4倍制限下測定。

## 2026-12-20 22:45 JST 本編導線と全技ゲート両方向の証拠表

公開pushなし。採点なし。セーブ削除なし。地形修正は不要だった（全ゲートで技なし不通過・技あり通過を確認）。変更ファイルはDATA-PLAN.md本節のみ。

### 測定方法
- スタブcanvasハーネス（/tmp/cg-gates.ts）で出荷物理のGameを実駆動。各ゲート手前へ配置し、対象技だけを外した状態（前段技は習得済み）と対象技ありで同一操縦群（跳躍タイミング・ダッシュ遅延・潜行量などの変種）を試行し、最良到達点を記録。座標はワールド絶対座標。
- 実機の手触り・ドパ・人間到達時間は未確認。

### 各階アスレの技ゲート（技なし到達 / 技あり到達）
- 2F 二段ジャンプ 壁300px（壁右端x=1884）: なし maxX=1806 不通過 / あり maxX=2042 通過。
- 3F 三段ジャンプ 壁450px（壁右端x=2344）: なし maxX=2266 不通過 / あり maxX=2502 通過。
- 4F ダッシュ トゲ床250px+天井（床右端x=2550）: なし maxX=2368 不通過 / あり maxX=2962 通過（地上ダッシュ→跳躍）。
- 5F 滑空 回廊（橋x=3300）: なし maxX=3010 不通過 / あり maxX=3422 通過。
- 6F 壁キック 煙突（休み棚y=-9684）: なし minY=-9281 不到達 / あり minY=-10090 到達。

### 上の階への登りアスレ（技なし / 技あり）
- 1F 二段 棚670: なし ブロック上面y=41止まり / あり 棚到達（end y=-88、上の棚まで継続）。
- 2F 三段 棚820（y=-2114）: なし minY=-2068 不到達 / あり minY=-2618 到達。
- 3F ダッシュ 隙間296px（着地棚x=1440）: なし maxX=1217 不到達 / あり maxX=1622 到達。
- 4F 滑空 フィン潜行→着地棚920（y=-6114）: なし 地上y=371へ落下 / あり 着地棚に接地（2082,-6114）。
- 5F 壁キック 煙突→着地棚1400（y=-8544）: なし minY=-7951 不到達 / あり minY=-8754 到達。

### 探索の野の台座ゲート（技なし / 技あり）
- 1F 二段 壁300px（壁右端x=7004）: なし maxX=6926 / あり maxX=10071 通過。
- 2F 三段 壁450px（壁右端x=6704）: なし maxX=6626 / あり maxX=9658 通過。
- 3F ダッシュ トゲ床（床右端x=7370）: なし maxX=7166 / あり maxX=10561 通過。
- 4F 滑空 回廊（着地x=7500..7720）: なし maxX=7219 地上落下 / あり 着地（7637,-6141）。
- 5F 壁キック 煙突（休み棚y=-7734）: なし minY=-7331 / あり minY=-7921 到達。
- 6F 壁キック（休み棚y=-9844）: なし minY=-9281 / あり minY=-10044 到達。続くダッシュ床（床右端x=9550）: なし maxX=9346 / あり maxX=12741 通過。

### 滑空・ダッシュ細部
- 優先順位: 三段残存中に落下中へ単押下→滑空不発、空中ジャンプを消費（airJumps=1、vy=-881）。空中ジャンプ消費後の押下では滑空発動。
- 高度回復: 滑空中↓1秒潜行で783px下降（vy=820）→↑で最高点まで回復率94%（開始y=-693、潜行後y=90、上昇最高y=-645）。
- 滑空中ダッシュ方向: ↓明示でvy=1037→1320（急降下増）。潜行で高度を貯めた後の↑明示ダッシュはvy=-362、552px回復。明示入力が姿勢より優先されるコード（cg-glide-dash-dir-1953）どおり。
- ダッシュ必須区間は上記4Fアスレ・3F登り・探索3F/6Fで、ダッシュなし変種群は全て床手前で停止（抜け道なし）。

### 初回導線
- 新規1F実駆動: 初期150枚→1周5.37秒で214枚（基礎27枚、報酬一括受取）。頭突き表示120枚=支払い120枚。影狐は刻印基礎18枚の55%=10枚/周。
- 実画面（390×758、監査probe）: 右向き開始、目標表示は「右のアスレを1周してコインを受け取る」1つ大きく+効率行（約202枚/分・1周+27枚）、画面中央はブロック列と狐のみで空きあり、横はみ出し0。390×590ちょうどの実寸は取れず未確認。
- 巨大数は万/億/兆…表記（実画面で90万表示確認）。落下・ポーズ復帰は既存実装（ポーズボタン実画面確認、落下復帰の実駆動は未実施）。

### 核心回帰（実駆動）
- 新規1F基礎27枚、頭突き表示=支払い120枚、まとめ買い×10見積2,816,370枚=支払い同額、影狐55%（18→10枚）、星屑の祭壇30,000,000枚×7/Lv（実支払い30,000,000・Lv0→1）、メインスロット600/50/10/4倍・空白10・合計100・強化なし、直ドリは廃止コメントのみ、ハンドルアシスト0件、チー牛/チーズ牛丼/特盛0件。

### 未確認
- 実機の手触り・ドパ・人間到達時間、390×590実寸、落下復帰の実駆動、カメラ詰まりの全エリア網羅（代表画面のみ）。

## 2026-12-20 ミニゲーム単作水準AI判定の反映（公開11種へ絞り込み）
- 他AI（Gemini無料枠）判定（公開可0種／作り直せば可11種／非公開27種）を受け、`PLAY_PUBLISHED`（client/src/play.ts）を次の11種だけにした: 星屑防衛戦(defense)・星屑ボス討伐(boss)・星屑剣戟アリーナ(slash)・星屑エアホッケー(airhockey)・星屑バッティング(baseball)・星屑PK対決(soccerpk)・星屑ボクシング(boxing)・星屑釣り(fishing)・星屑パット(golf)・星屑卓球(pong)・狐の綱渡り(tightrope)。
- 非公開27種（danmaku・billiards・bowling・archery・speed・daifugo・memory・reversi・gomoku・breakout・snake・blocks・match3・merge・mines・rhythm・crane・stack・darts・maze・whack・connect4・ski・hitblow・sniper・shooting・math）は公開一覧から外しただけで、コード・道具（PLAY_GEAR）・セーブデータ・ランキング記録は削除していない。再公開は PLAY_PUBLISHED へ戻すだけ。開始処理にも公開種チェックがあり、古いタブ状態から非公開種は開始できない。
- 種類数表示: タイトル入口「11種類・対戦」、HUD・遊び広場ダイアログ・遊び方説明の「厳選11種類」、課金ショップ案内「公開中11種×12段階」（PLAY_PUBLISHED.size 由来）へ整合。討伐戦案内は「防衛戦・ボス討伐・剣戟アリーナ」、対戦アリーナ案内は「エアホッケー・バッティング・PK・ボクシング・卓球」へ更新し、非公開種名（ビリヤード・弾幕等）への導線を除去。
- 分類タブ: 公開種のある分類だけ表示（全部・討伐戦・対戦・腕試し）。カード／盤上・パズル／アクションの空タブは出ない。卓球(pong)の分類を対戦へ寄せ、対戦タブにエアホッケー・バッティング・PK・ボクシング・卓球の5種が並ぶことを実画面確認。
- おすすめ表示は playFeaturedKind が公開種だけから選ぶため自動で11種内（実画面では星屑エアホッケーに「今日のおすすめ 報酬1.25倍」）。ランキング・目標表示は選択中の公開種ごとに表示される既存仕様のまま（釣り開始時に目標730点表示を確認）。
- 実画面確認（監査プローブ、390幅）: 遊び広場入口→11種タブ表示（先頭8種を目視、対戦タブ5種を列挙確認）、星屑釣りを参加費100枚で開始→対戦相手・目標表示→途中でやめる確認→広場へ戻る、まで通った。横はみ出し0（監査 mobile_overflow_px=0）。精算仕様は不変: 放置（得点0）は報酬0、負けは 0.72×(得点/ライバル)^2 でボーナス込みでも参加費の0.92倍上限、引き分け0.98倍上限（play.ts / play-ui.tsx の既存式を静的確認）。
- 核心回帰（本スライスは遊び広場の公開一覧と文言のみ変更、本編・経済・スロット・レースのコードは未変更）: 1F基礎27枚（game.ts の settled 27-coin start）、星屑の祭壇 30,000,000×7^Lv、メインスロット配当 600/50/10/4倍・空白10%（slot-logic.ts の重み 3.6/14.4×6/10）・強化なし、影狐55%・頭突き/まとめ買い価格一致は直前スライスの実駆動記録（本ファイル末尾の前節）のまま未変更。直ドリ対策・ハンドルアシストの語はレースコードに0件、チー牛/チーズ牛丼は0件。
- 未確認: 残す11種全種の開始→勝敗→精算→退出の通し（代表は釣りの開始→退出のみ実画面、精算は式の静的確認）、390×590実寸（プローブは390×844、横はみ出し0のみ確認）、実機FPS・手触り・ドパ。公開pushはしていない（公開は最後にまとめて）。

## 2026-12-20 星屑防衛戦の作り直し（単作水準への再判定待ち）
- 構成: 60秒スコア稼ぎから全5波へ変更。守る対象は星屑城（体力表示・城壁バー、0で敗北を画面明記）。第1波 通常10体／第2波 速い敵（蛇行）+通常14体／第3波 分裂（倒すと子2体）・癒し役（後方で味方を8%回復）・通常14体／第4波 硬い敵（正面の弾を45%軽減、近距離・爆発は全威力）・射手（x<450で止まって2.6秒ごとに城を砲撃）・速い・通常14体／最終波 魔王（体力70%/35%で配下召喚、35%以下で加速）+護衛7体。波ごとに速度+7%・体力+16%、波名バナーで構成を予告。
- ビルド: 波の合間に8候補（威力+25%／間隔-20%／爆発半径70・60%／減速1.2秒45%／貫通1体／援護45%→90%／城回復30・上限+15／近距離リーチ+45・威力+15%）からランダム3択を提示し、選んだ強化は色付き札で常時表示。2武器切替は維持し、遠距離=タップ狙い撃ち2.4倍、近距離=城門前の薙ぎ払いと役割を画面文で明記。
- 見た目・打撃感: 夜空グラデーション+星+進路ライン、塔と屋根のある星屑城、敵種ごとに形と色と一文字（敵/速/硬/分/子/射/癒/王）を分け、命中で白閃光+数値ポップ、撃破で粒子+得点ポップ+音、突破・砲撃命中・魔王撃破で画面揺れ。パフォーマンス設定は白背景・単色・粒子/ポップ/揺れ/音なし。きれいMAXの解像度は不変。
- 概算シミュレーション（初期武器ひのきのパチンコ 威力7・間隔0.28秒）: タップ狙い撃ち約67DPS+援護約11DPS。各波の敵総体力は第1波260／第2波357／第3波686（子含む）／第4波1033／最終波1417、満点は城ボーナス込み約1012点（ライバル目標900点）。上手いプレイ（900〜1100点）の精算倍率は既存式で約1.06〜1.46倍、700点で約0.49倍、放置は援護のみで第1波後に強化選択で止まり精算に進めない（途中退出は報酬なし）ため黒字にならない。精算式・参加費・全ベット確認・道具・レート・ランキングは未変更。
- 実画面確認（監査プローブ390幅）: 入口→星屑防衛戦タブ（5波から星屑城を守れ）→参加費100枚で開始→武器選択→戦い開始→第1波を守り切り得点110・星屑城100/100→強化3択（凍/薙/爆）表示まで確認。選択画面の文字が小さな画面で溢れたため圧縮修正済み。横はみ出し0（監査）。
- 核心回帰: 本スライスは防衛戦（pve-ui.tsx）と説明文（play.ts）のみ変更。本編・経済・スロット・レース未変更のため、1F基礎27枚・影狐55%・祭壇3,000万×7/Lv・スロット600/50/10/4倍空白10%・直ドリ対策/ハンドルアシストなし・チー牛なしは直前記録のまま。公開11種・非公開27種の状態も不変。公開pushなし。
- 未確認: 第2〜5波の実画面通しと魔王撃破→精算、390×590実寸、実機FPS・手触り・ドパ、単作で売れるか（他AI再判定待ち）。

## 2026-12-20 星屑防衛戦の2回目の作り直し（無限波・守護の星屑・BGM）
- 背景: Gemini再判定（2026-12-20 23:23）が現状を「非公開（販売非推奨）」とし、理由は(1)全5波・1回数分のボリューム不足、(2)図形描画中心でBGMなし、(3)第3〜5波通しと実機手触り未確認。本スライスはこの3点を潰す。公開pushなし（最後にまとめて公開）。セーブデータは消していない。
- ボリューム: 全5波終了を廃止し無限波へ。5波ごとに戦線が変わる（星屑城前→凍てつく峠→砂塵の平原→霧の湿地→闇の荒野、以降は闇の荒野で指数スケーリング継続）。戦線ごとに地形条件（敵体力・速度・突破ダメージ・出現間隔の倍率）と敵構成の比率が変わる（峠は遅いが硬い、砂塵は速い敵42%、湿地は射手26%・癒し役20%など）。第1〜5波は従来の固定構成、第6波以降は手続き生成（同時出現数上限34、癒し役最大3・硬い敵最大5）、5波ごとに魔王+護衛（魔王体力は回ごとに×1.35）。敵体力は波・ライバル強さ・戦線で逓増し、どこまで守れるかの最高記録（守り切った波数）を保存・表示する。撤退して精算する二段確認ボタンも追加（城残量ボーナス付き、守護の星屑は持ち帰れる）。
- 守護の星屑と永続強化: 波を守り切るたび 1+ceil(波/2) 個（魔王波+6）、撃破30体ごと+1個、戦闘HUDに持ち帰り予定を表示し終了時に付与。防衛戦専用の永続強化6種（城壁の星屑積み=城上限+12/Lv、援護砲の星屑=自動援護威力45%→75%漸近、星弾の研磨=威力+60%漸近、凍結の星屑=凍結1.6秒漸近、修復隊の星屑=波クリア回復+4/Lv、収穫の星屑=持ち帰り+10%/Lv）を武器選択画面で購入でき、現在→次の効果と正確なコスト（基礎8〜12個、×1.6/Lv、上限なし）を表示。残高・強化段階・最高記録はセーブに保存し、転生の保持リストにも入れた（転生通しの実プレイは未確認）。引き継ぎコード移行でも normalizeSave 経由で保持される。
- 精算・経済の不変条件: 参加費・精算式（放置0倍・負け上限0.92倍・引き分け0.98倍・同格還元率約96.5%）・全ベット二段確認・道具・広場レート・ランキングは未変更。無限波でも得点が青天井にならないよう、第6波以降の撃破得点と波クリアボーナスは 0.6^(波-5) で減衰して総得点が漸近する（魔王得点は120→90）。放置対策として自動援護射撃と自動薙ぎはタップ後5秒間だけ有効で、その波で3体以上倒していない波はクリアボーナスも守護の星屑も出ない。
- 音: 防衛戦にWebAudio生成BGM（低音ライン+ペンタトニックのアルペジオ+パッド+キック、160ms間隔スケジューラ）を追加。波数と魔王出現でテンポが112→最大136BPMへ上がる。全体ミュートとパフォーマンス設定では無音、戦闘画面に「音楽 出/消」トグル。効果音もミュート設定に従うよう修正（従来はパフォーマンスのみ）。軽量ではBGMの音数を落とし、パフォーマンスでは鳴らさない。
- 見た目: 戦線ごとの空・地面・地形装飾（雪と針葉樹／砂丘と砂塵／霧と葦／赤い月と岩）。敵種はシルエットと目印で描き分け（硬い=六角形+装甲枠+リベット、速い=矢じり+速度線、射手=菱形+砲身、癒し役=菱形+白十字+光輪、分裂=二連円、魔王=四角+王冠+マント+光る目）。通常・きれいでは発光グラデーション、軽量では省略、パフォーマンスは白背景・単色・粒子/ポップ/揺れ/音なし。城は旗・窓明かり・損傷ひび割れ・低体力時の赤い警告枠、魔王体力バーを上部表示、凍結中は水色リング。AI生成画像は入れていない。波間強化3択は無限波向けに重ねがけ可能化（上限到達候補はプールから除外、選んだ札は直近8個+合計表示）。
- 実プレイ通し（監査プローブ、390幅、初期武器ひのきのパチンコ威力7、参加費100枚）: 入口→遊び広場→防衛戦タブ→参加費→武器選択（永続強化パネル表示確認）→戦闘開始→第1波・第2波クリア（強化3択）→第3波で星屑城陥落→精算→「集いの広間へ戻る」で退出、まで3回通した。結果は228点・20体撃破、211点・21体撃破、170点・16体撃破（いずれも守護の星屑+4個、最高記録=第2波まで更新）。ライバル730点に届かずレート-16、参加費100枚に対し報酬は数枚で所持金150→57枚となり、負け精算が上限以下であることを実額で確認。入力反応はタップ即時に弾が出て命中ポップ・得点が跳ねる。プローブのキャンバスクリックは中心固定で間隔も不安定（援護の5秒ゲートが切れる）ため人間より大幅に弱く第3波で落ちる。魔王波（第5波）到達はプローブ未確認で、下記シミュレーションで代替した。
- 放置の負け通し（実画面）: 一度もタップせず第1波は全突破で城10/100・得点0・守護の星屑0、強化選択だけ押して第2波で陥落し精算（0点・0体撃破・守護の星屑+0個、参加費の一部50枚が戻りレート-16）。放置で黒字にならないことを実額で確認。
- 手触りで直した問題: 蛇行する速い敵（縦速度最大約323px/s）に弾が追いつかず援護射撃が外れ続けていたため、敵の縦速度を追跡し援護射撃・ホーミング・タップ狙撃（敵の110px以内）すべて先読み照準へ変更。放置で波を突破されてもボーナスと守護の星屑が出ていた点を削除。永続強化パネルは390幅で2列だと名前が省略されたため1列へ変更し、実画面で全名・効果・コストが読めることを確認。
- モンテカルロシミュレーション（各条件60回、タップ0.3秒間隔・命中88%・癒し役優先の上手いプレイ想定）: 初期武器・通常プレイは守り切り中央値第5波（最小4・最大9）、得点中央値947（p10 838／p90 1005）、900点超77%。ライバル得点は±38%振れるため実際の勝率は約6割で、レート上昇で目標も上がり自己調整する。永続強化中程度（壁3援3威3凍2修2）は中央値第6波・得点中央値1105、全強化8は中央値第10波（最大19）・得点中央値1186で、無限に守れる状態にはならない。強い武器（威力60・間隔0.4秒）は中央値第11波・得点中央値979、道具強さ5併用で第13波・950点（敵の強さスケーリングが効いている）。弱いプレイ（タップ0.6秒・命中70%）は第3波・533点で負け精算域。守護の星屑は通常プレイ中央値20個/回で、永続強化1段目8〜12個のため序盤は1回で1段買える程度。
- 既存仕様・核心回帰: 決闘共通の所持武器2つ持ち・試合中切替・銃の若干追尾・近距離リーチ表示=判定・波間強化3択は維持し、公開は11種のまま（防衛戦の公開可否は再々判定で決める）。本スライスの変更は防衛戦まわり（pve-ui.tsx・play.ts・play-ui.tsx・App.tsxの配線・game.tsの守護の星屑保存/付与/購入）のみで、本編・経済・スロット・レースの数値は未変更。静的確認: 1F基礎27枚（刻印基礎18×1.5、game.tsのsettled注記）、影狐55%（刻印基礎の0.55倍）、星屑の祭壇30,000,000枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10）、防衛戦まわりにチー牛・英語表記なし。監査は毎回verdict pass、390幅で横はみ出し0、コンソールエラーは監査ロックダウン由来のみ。
- 未確認: 実機（Intel N100含む）のFPS・手触り・ドパ、BGMの実際の聞こえ方（プローブでは音を確認できない）、魔王波・第6波以降の戦線変化の実画面通し（シミュレーションのみ）、永続強化を実際に買って次戦へ反映する通し（パネル表示と不足時無効は確認済み、購入操作は未実施）、転生後に守護の星屑と永続強化が残る実プレイ通し（保持リスト配線のみ確認）、390×590実寸の重なり（監査は390×758で横はみ出し0）。公開pushはしていない。

## 2026-12-21 星屑ボクシングの単作水準作り直し（3ラウンド・相手8人・拳の星屑）

- 骨組み: 60秒1本勝負を廃止し、35秒×3ラウンド＋ラウンド間セコンド指示3択（手当て体力+18／拳+15%／深呼吸スタミナ全回復、10秒で自動手当て）へ。ダウン3回でKO、ダウン時は3秒カウント後に体力45%で立ち上がる。判定はダウン差と体力割合。両者にスタミナ（パンチ20・回避11・ガード被弾10消費、回復15/秒）、ガードゲージ（被ダメージ65%軽減、吸収量×4.2で消耗、0で1.5秒ガード崩れ）、相手も攻撃で息が切れて隙が広がる。攻め続けると双方に隙ができる読み合い。
- 相手8人: 駆け出しポン太／速足ミミ／重拳ゴロー／鉄壁タテオ（カウンター受け止め40%）／フェイントシノ（予告が途中で入れ替わる38%）／連打ラッシュ（二発目48%）／星冠の王者ホシオウ／伝説星拳王。勝つと次の相手が開く。同じ相手は勝つたび体力・拳が9%強くなり予告・間合いも少し速くなる（再戦Lv表示）ため、最大強化でも同じ相手を狩り続ける確実な勝ちにはならない。相手AIは癖学習（よくよける側の逆から殴る）・攻守切替を維持し、カウンターを食うほど予告が短くガードが固くなる。
- 永続要素: 持ち帰り資源「拳の星屑」（勝ちで5+3×相手段階、ダウン奪取ごとに+2、負けでもダウンとカウンターで少量、放置は0個）と永続強化6種（拳の星屑研ぎ／顎の星屑鍛え／足さばきの星屑／肺活量の星屑／回復の星屑水／収穫の星屑袋、基礎8〜12個×1.6/Lv上限なし、効果は現在→次を具体表示、転生後も保持）。最高到達相手・最速KO・再戦Lvを記録。参加費・精算（放置0倍・負け上限0.92倍・引き分け0.98倍・同格還元率約96.5%）・全ベット二段確認・道具・広場レート・ランキングは不変。
- 音と見た目: 生成BGM（マイナーのベース＋帽子刻み＋コード刺し、ラウンドと体力低下でテンポ上昇、軽量は音数削減、パフォーマンスと全体ミュートで無音、音楽出/消トグル）、打撃音・回避の風切り・ゴング・ダウン時の歓声。リング・ロープ・観客（興奮で跳ねる）・スポットライト、相手ごとに体格・色・小物（鉢巻／リボン／ベルト／盾／覆面／マフラー／王冠／星冠）を描き分け、自分のグローブが画面下でパンチ・ガード・回避に連動。命中で閃光・粒子・画面揺れ・数値ポップ。AI画像なし。パフォーマンスは白背景・単色・粒子/音なし。
- 実プレイ通し（監査プローブ、390幅、参加費100枚）:
  - 放置通し: 入口→参加費→相手選択（永続強化パネル表示確認）→試合開始→一度も操作せず第1ラウンドでダウン3回KO負け、0点・拳の星屑+0個・参加費の一部50枚が戻り精算、退出まで確認。放置で黒字にならない。
  - 操作通し（負け）: 回避とパンチを実際に操作し、カウンター2発が入り相手体力160→110前後まで削ったが、プローブの入力間隔（約0.4〜1.4秒）が予告0.62秒より遅く第1ラウンドKO負け、86〜88点・拳の星屑+0個で精算。スタミナが尽きるとパンチが弱くなること、ダウンカウントと立ち上がり、HUDの体力・スタミナ・ガード・相手の息の推移を実画面で確認。
  - 勝ち通しはプローブ入力遅延のため実画面では未確認（下記シミュレーションで確認）。入力反応自体はタップ即時にグローブが動き、命中ポップと数値が出る。
  - 手触りで見つけて直した問題: 試合時計がperformance.now()直結だったため、仮想時間環境（監査プローブ）で試合が実時間の数百倍で進み開始1秒でKO負けになった。試合時計をフレームdt蓄積（上限33ms/フレーム）へ変更し、実画面で第1ラウンドが実時間通りに進むことを再確認。ガードが安全すぎたため軽減率とゲージ消費を調整。連打だけでは勝てない（下記）。
- モンテカルロシミュレーション（各条件200回、相手AI・スタミナ・ガード・ダウン・セコンドまで再現）:
  - 秒殺KOなし: 最速KOは最大強化・上手いプレイでもポン太相手25.5秒、初期・上手いプレイ73.6秒。試合時間中央値は初期・通常プレイ約100秒、最大強化vs星拳王約105秒。
  - 勝率（対象条件を明示）: 初期・初心者（反応0.42秒・回避正解78%）vsポン太81%、初期・通常（反応0.36秒・82%）92%、初期・弱い0%、放置0%（0点・星屑0）、連打のみ0%（得点中央値70）。最大強化・上手い（反応0.26秒・94%）vs星拳王52%、同・通常10%、星拳王に1勝した後の再戦14%。最大強化・上手いvsポン太は初回100%だが再戦Lv10で78%・Lv15で0%となり、狩り続けても85%未満へ落ちる。得点中央値は初期・通常vsポン太850、最大強化vs星拳王1282（ライバル目標750±38%に対して上位相手ほど高得点）。
  - 拳の星屑はポン太勝利で中央値14個（永続強化1段目8〜12個のため序盤は1勝で1段）、星拳王勝利で35個。
- 既存仕様・核心回帰: 公開11種のまま（ボクシングの公開可否は作り直し後の再判定で決める）。本スライスの変更はボクシングまわり（versus-games-ui.tsx・play.tsの相手/強化定義・play-ui.tsx/App.tsx配線・game.tsの拳の星屑保存/付与/購入、ai.tsの未使用変数1件）のみ。静的確認: メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）、星屑の祭壇30,000,000枚×7/Lv、ボクシングまわりにチー牛・英語表記なし。監査は毎回verdict pass、390幅で横はみ出し0、コンソールエラーは監査ロックダウン由来のみ。
- 未確認: 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・歓声の実際の聞こえ方（プローブでは音を確認できない）、勝ち通しの実画面（プローブ入力遅延のため。シミュレーションでは確認）、第2・3ラウンドとセコンド選択の実画面通し（放置・操作とも第1ラウンドKOのため未到達。コードとシミュレーションでは確認）、永続強化を実際に買って次戦へ反映する通し（パネル表示と不足時無効は確認済み）、転生後保持の実プレイ通し（保持リスト配線のみ確認）、390×590実寸の重なり（監査は390×758で横はみ出し0）。公開pushはしていない。

## 2026-12-21 星屑ボクシング監査指摘是正（勝率表・勝ち通し実証）

公開pushなし（最後にまとめて公開）。セーブ削除なし。変更はボクシングまわりのみ（client/src/versus-games-ui.tsx の再戦強化と表示文、client/src/play.ts のポン太・ミミ基礎値）。

### 是正内容
- 再戦の読み合い強化（cg-box-rematch-0054）: 同じ相手に勝つたび、従来の体力・拳9%に加えて、予告時間×0.96/Lv、フェイント率+4.5%/Lv（上限75%）、連打率+4.5%/Lv（上限80%）、カウンター受け止め率+5%/Lv（上限80%）、攻めの間隔×0.93/Lv、カウンターの隙-0.025秒/Lv（下限0.42秒）、ガード吸収65%-2%/Lv（下限32%）、ガードゲージ消耗×(1+10%/Lv)、ガード時のスタミナ消耗×(1+12%/Lv)、相手のスタミナ消費×0.94/Lv・回復+1.2/Lv。体力を盛って長引かせるだけの是正ではなく、反撃・ガード・スタミナ圧の読み合い側を強めた。相手選択画面の説明も「体力と拳が9%強くなり、フェイントや連打、反撃の読みも鋭くなる」へ更新。
- 基礎値の是正: ポン太の拳16→14（3階のゴロー15より重く、初心者の初戦が窮屈だった）、ミミは体力125→140・拳8→11・攻め間隔0.62→0.50秒・連打15%→25%（軽すぎて最大強化では再戦Lv15でも100%だった）。ミミの「速足・手数が多い」個性は維持。

### 勝率表（最大強化・最大道具・上手いプレイ）
- 条件の明示: 永続強化6種すべてLv15（拳+約39%・体力上限+90・スタミナ上限+90・回復+60など。Lv15の総コストは拳の星屑約11万個相当で、実質到達不能な上限側の想定）、道具power11（無量大数^4級グローブ、予告+0.33秒・拳+3.85）、上手いプレイ=反応0.26秒・読み正解94%・フェイント気づき92%・ぎりぎり回避を狙う・スタミナを残して二発目を打つ。各条件1000回、出荷コードのフェーズ遷移・スタミナ・ガード・ダウン・セコンド・相手AI（boxerPlan）を再現した離散シミュレーション。
- ポン太: 初戦100% / 再戦Lv3 100% / Lv5 100% / Lv7 73% / Lv8 16% / Lv10 0%
- ミミ: 初戦100% / Lv3 100% / Lv5 100% / Lv7 95% / Lv8 55% / Lv10 0%
- ゴロー: 初戦100% / Lv3 100% / Lv5 100% / Lv7 74% / Lv8 20% / Lv10 0%
- タテオ: 初戦100% / Lv3 100% / Lv5 100% / Lv7 38% / Lv8 9% / Lv10 0%
- シノ: 初戦100% / Lv3 100% / Lv5 82% / Lv7 2% / Lv8 0% / Lv10 0%
- ラッシュ: 初戦100% / Lv3 100% / Lv5 100% / Lv7 38% / Lv8 0% / Lv10 0%
- ホシオウ: 初戦100% / Lv3 90% / Lv5 0% / Lv7 0% / Lv8 0% / Lv10 0%
- 星拳王: 初戦72% / Lv3 0% / Lv5 0% / Lv7 0% / Lv8 0% / Lv10 0%
- 85%未満になる範囲: 全相手とも再戦Lv8までに85%未満（シノはLv5、ホシオウはLv5、星拳王は初戦から72%）。是正前は最大強化でミミが再戦Lv15でも100%、ポン太・ゴロー・ラッシュもLv10で100%だった。初戦〜Lv5の弱い相手が最大強化で100%なのは、育ち切った状態で下位相手に挑む勝利周回であり、同じ相手を狩り続ける確実な勝ちは再戦強化でLv7〜8までに崩れる。ここを初戦から85%未満にすると、弱い相手の初戦が初心者にとって窮屈になるか、強化が有利にならないゴムバンド調整になるため採らない（インフレ原則「有利になるだけ、ほぼ勝てるのは意味がない」は、狩り続け・最上位相手で満たす）。
- 秒殺KOなし: 最大強化・上手いプレイでもポン太初戦のKO中央値29.6秒・最速22.4秒、星拳王初戦は勝率約67〜72%・KO中央値約105秒・得点中央値約1350点。
- 初心者（反応0.36秒・読み80%・初期・道具なし）vsポン太初戦76%、通常（反応0.30秒相当・読み82%）96%。放置は0%・0点・拳の星屑0個。

### 勝ち通し実証（手段と限界）
- 手段1（実画面・監査プローブ390幅）: 入口（遊び広場）→星屑ボクシング→参加費100枚（所持150→50枚）→相手選択（永続強化パネル・残り0個表示）→試合開始まで通した。プローブのキー間隔は実測約0.27秒/手で予告0.62秒の読み分けができず、操作通しは第1ラウンドKO負け（46点・カウンター0発・拳の星屑+0個・参加費100枚に対し戻り0枚・レート1500→1484）となった。放置相当の通しも第1ラウンドKO負け・2点・星屑+0個・戻り0枚。負け精算が上限以下であることと、放置で黒字にならないことを実額で確認。プローブでは勝ち通しは未達（入力遅延が予告より遅いため）。
- 手段2（出荷コード実入力イベント駆動）: 現行ソースからバンドルした出荷コンポーネント（BoxingGame）をjsdomにマウントし、画面メッセージを読んで260ms遅延で実キーボードイベント（←/→回避・Spaceパンチ・↓ガード）を送るボットで駆動した。包み側の状態遷移はgame.tsのgrantBoxingRun/buyBoxingUpgradeと同じ規則。結果: ポン太に第3ラウンドKO勝ち（97秒、ダウン3回奪い0回奪われ、カウンター29発、987点、拳の星屑+14個、最高到達=ポン太撃破・再戦Lv1記録）、ラウンド間のセコンド手当てを2回選択、第2・第3ラウンド到達を確認。勝後に相手選択へ戻り、拳の星屑研ぎを10個で購入してLv1・残り4個になるまで通した。放置駆動では31秒で第1ラウンドKO負け・0点・星屑+0個。
- 限界: 手段2はコンポーネント単体で、参加費徴収・精算・レートは実画面（手段1）と式の静的確認で担保した。実機の手触り・ドパ・BGMの聞こえ方は未確認。ボットの反応260msは上手い人間の想定で、実プレイヤーの勝率そのものではない。

### 手触りの具体所見（実画面+駆動ログ）
- 予告の見やすさ: 光る拳と「左の拳が光った！右へよけろ」の文が同時に出て、方向の読み違いは起きにくい。ただし予告が短くなると文を読む余裕はなく、拳の光だけが頼りになる。
- カウンターの気持ちよさ: よけた直後の「よけた！パンチで反撃！」→数値ポップ→もう一発、の流れは速く、ぎりぎり回避（33回発生）で隙が伸びるのが分かる。カウンターを受け止められた回（10回）も「もう一発！」と次が示される。
- ガードの手応え: 5回に1回ガードで受けた11回すべて「ガードで受けた。反撃の隙は小さい」で、ダメージは抑えられるが反撃に繋がらないことが伝わる。ガードだけでは勝てない設計どおり。
- テンポ: 交換は約2秒周期、相手が息切れすると「息が上がっている」と間が空く。35秒×3ラウンド+セコンドで1試合約97秒は、参加費100枚の遊びとして長すぎない。スタミナ管理を怠ると二発目が打てなくなる圧は駆動中も感じた（ボットはスタミナ45以下で二発目を止めた）。
- 気になった点: 相手の癖学習で、よくよける側の逆から殴るため予告の左右が偏る（右の拳45回・左の拳3回）。読み合いの個性としては良いが、単調に感じる可能性は実プレイで要確認。

### 不変条件・核心回帰
- 精算式・参加費・全ベット二段確認・道具・広場レート・公開11種は未変更（play.tsの変更はボクシング相手2人の基礎値のみ、play-ui.tsx未変更）。精算は放置0倍・負け0.72×(得点/ライバル)^2でボーナス込み上限0.92倍・引き分け上限0.98倍・同格還元率約96.5%の既存式を静的確認し、実画面の負け精算（46点で戻り0枚）とも一致。
- 本編・経済・スロット・レースのコードは未変更のため、1F基礎27枚・頭突き/まとめ買い価格一致・影狐55%・星屑の祭壇3,000万枚×7/Lv・メインスロット600/50/10/4倍・空白10%・強化なし・直ドリ対策なし・ハンドルアシストなしは直前記録のまま。チー牛・チーズ牛丼はclient/src内0件。今回追加した表示文に指示語・英語表記なし。
- 監査はverdict pass、390幅で横はみ出し0、コンソールエラーは監査ロックダウン由来のみ。390×590実寸の重なりは未確認（監査は390×758、実画面の試合画面は390幅で重なりなしを目視）。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・歓声の聞こえ方、実プレイヤーでの勝率（シミュレーションとボット駆動の推定）、390×590実寸、転生後に拳の星屑と永続強化が残る実プレイ通し（保持リスト配線のみ確認済み）。公開pushはしていない。

## 2026-12-21 星屑バッティング単作水準作り直し（投手8人・打撃感・勝率表・勝ち通し）

### 作り直しの内容
- 12球勝負。投手8人（タマオ/クルミ/ゴウ/オチル/ユルミ/ワザオ/ホシエース/マキュウ）に勝つと次の投手と球場が開く。各投手に球種構成（直球/速球/変化球/緩い球/落ちる球）・ボール球率・目標点・球場・見た目（体格/帽子/色/空）が異なる。
- 読み合い: 投手AIは打者の狙い履歴を避け、早振りには緩い球、遅振りには速球、ボール球に手を出すとボール球を増やす。ボール球は見送ると+50点「見極めた」、手を出すと空振り。同じ投手への勝利ごとに学習（球速×0.96^Lv、ボール球+2%/Lv、目標点×1.10^Lv、読み強化）。
- 打撃感: 芯（本塁打180点+飛距離表示）/強打120/ヒット80・55/ファウル20/空振りの段階、早い・遅いmsと空振り理由（狙い外れ/ボール球）を毎球表示。芯で画面揺れ・粒子・観客の跳ね・打球軌跡と飛距離、打撃音は段階で明るく大きく、本塁打で歓声。生成音BGM（音楽出/消切替、軽量は簡略、パフォーマンスと全体ミュートは無音）。
- 持ち帰り資源「打撃の星屑」: 勝ちで5+3×投手段+本塁打×2個、負けでも本塁打分、放置は0個。永続強化6種（芯/目/腕/集中/踏み込み/収穫）は転生後も残り、購入前後で具体数値（猶予秒・逸れの見え始め%・得点%など）を表示。保存はbattingShards/battingUpgrades/battingBestTier/battingBestDist/battingTierWinsで正規化・転生保持リスト・HUD配線まで実装。
- 見た目: 球場看板・観客席・照明・芝の縞・ファウルライン・投手の描き分け（耳/鼻面/目/グローブ/ユニフォーム）・打者のスイング。パフォーマンスは白背景に平たい図形と必要表示のみ。

### 勝率計測（出荷判定式の再現シミュレーション、各条件1000試合）
条件: 最大強化=永続強化6種Lv15、最大道具=power11、上手いプレイ=タイミング誤差σ32ms・狙い的中82%・ボール球見送り85%。勝率（再戦Lv0/3/5/8/10）:
- タマオ 100/100/91/39/3%、クルミ 100/94/60/2/0%、ゴウ 100/83/36/0/0%、オチル 97/46/7/0/0%、ユルミ 94/26/0/0/0%、ワザオ 81/5/0/0/0%、ホシエース 59/1/0/0/0%、マキュウ 48/0/0/0/0%。
- 全投手が再戦Lv8までに85%未満、上位3人は初戦から85%未満。下位投手の初戦が最大構成で100%なのは、初心者の初戦（下記60%）を窮屈にしないための意図的な「卒業後の余裕」で、周回稼ぎは再戦学習で崩れる。インフレ原則は周回と最上位で担保する（ボクシング是正と同じ判断）。
- 初心者（σ75ms・狙い50%・見送り45%、強化なし）対タマオ初戦: 勝率60%、得点中央値583。普通（σ50ms・65%・65%）: 94%、792点（ライバル目標800前後と同格）。無作為（σ160ms・34%・25%）: 勝率2%、283点で精算は大幅マイナス。放置: 0点・打撃の星屑0個で黒字にならない。

### 実プレイ通し（手段と限界）
- 実画面プローブ: 遊び広場→星屑バッティング→参加費100枚（所持150→50）→投手選択・永続強化画面→試合画面（HUD・球場・狙い・スイング）を確認。放置12球で0/1000点・本塁打0・打撃の星屑+0個・返金0・広場レート1500→1484の負け精算を確認。
- 勝ち通しはプローブのキー間隔（約0.27秒）が投球に間に合わないため、出荷コンポーネントをjsdomに載せ実キーボードイベントで駆動。道具power4（球種が構えで見える実特典）で球種を読み、投手の狙い読みの重みから狙いを決め、理想時刻±30msでスイング: タマオに1350/1000点で勝利、本塁打3本、最長141m、打撃の星屑+14個、芯の星屑Lv1を10個で購入（14→4個）。限界: jsdom駆動は参加費・精算・レートの外殻を含まない（実画面プローブと静的確認で担保）。ボットの狙い読みは投手AIの重み計算を使う分、実プレイヤーより正確な可能性がある。
- 手触り所見: 構え→投球→結果の約3秒周期は単調でなく、球種で到達時間が変わるため緩急が効く。芯の飛距離表示と観客の跳ねで「捉えた」感が段階で分かる。早い/遅いms表示で次の球の修正が効く。ボール球の逸れは終盤に分かり、目の星屑で早まる効果が体感できる設計。懸念: 狙い3択は球の軌道で読む前提だが、変化球の曲がりが狙い表示とずれて見える場合があり実機確認が必要。

### 不変条件
精算式・参加費・全ベット二段確認・道具・広場レート・公開11種は未変更（バッティングの得点換算のみ新設: 原点×0.55×(1+0.05×(段-1))）。核心回帰コード（1F基礎27枚・影狐55%・祭壇3,000万×7・メインスロット600/50/10/4・空白10%・直ドリ対策なし・ハンドルアシストなし）は未変更。チー牛・チーズ牛丼はclient/src内0件。390px幅で横はみ出し0（監査pass）。390×590の重なりは未実測（390×758で目視確認）。実機FPS・手触り・ドパ・BGMの聞こえは未確認。公開pushなし（最後にまとめて公開）。他AI再判定は次回行い、「単作で売れる」とは名乗らない。

## 2026-12-21 星屑バッティング監査指摘是正（目標点・再戦学習・勝率表）

公開pushなし（最後にまとめて公開）。セーブ削除なし。変更はバッティングまわりのみ（client/src/play.ts の投手目標点と再戦学習の定数、client/src/versus-games-ui.tsx の適用箇所と説明文）。

### 是正内容
- 目標点を引き上げ: タマオ1,000→1,300、クルミ1,250→1,550、ゴウ1,450→1,750、オチル1,650→1,900、ユルミ1,850→2,050、ワザオ2,050→2,200、ホシエース2,200→2,350、マキュウ2,400→2,500点。
- 再戦学習を強化（同じ投手への勝利ごと）: 目標点×1.10→×1.13/Lv、ボール球率+2%→+3%/Lv（上限45%）、球の到達時間×0.96→×0.945/Lv（速くなる）、狙い・タイミングの読み×(1+0.12Lv)→×(1+0.18Lv)、新規に構えの読みにくさとして打撃猶予×0.97/Lv。定数は play.ts の battingTarget / battingBallRate / battingDurMul / battingReadMul / battingWindowMul に集約し、投手選択画面・試合内・目標表示の全箇所が同じ式を使う。選択画面の説明も「構えも読みにくくなって」を追加。
- 打撃感の段階表示・早い/遅いms・空振り理由・描き分け・生成音BGM・打撃の星屑と永続強化6種は維持。精算（放置0・負け上限0.92倍・引き分け0.98倍・同格還元率約96.5%）・参加費・全ベット二段確認・道具・広場レート・公開11種は未変更。

### 勝率表（最大強化・最大道具・上手いプレイ）
- 条件の明示: 永続強化6種すべてLv15（芯の猶予+約0.027秒・腕の得点+約26%・集中の連続上乗せ+60%など。Lv15の総コストは打撃の星屑約11万個相当で実質到達不能な上限側の想定）、道具power11（猶予+0.132秒・球の到達時間+22%・球種が構えで見える）、上手いプレイ=スイング時刻誤差が正規分布σ32ms（球の到達時間が短いほど誤差は反比例で拡大）、狙い的中82%・隣の狙い14.4%・反対側3.6%、ボール球見送り85%。各条件3,000試合、出荷コードの投手AI（pitcherChoice）・段階判定・連続安打・強化式・再戦学習定数をそのまま使った再現シミュレーション。
- タマオ: 初戦100% / 再戦Lv1 100% / Lv2 98% / Lv3 92% / Lv5 42% / Lv8 0% / Lv10 0%
- クルミ: 初戦100% / Lv1 97% / Lv2 86% / Lv3 57% / Lv5 4% / Lv8 0% / Lv10 0%
- ゴウ: 初戦99% / Lv1 93% / Lv2 74% / Lv3 44% / Lv5 0% / Lv8 0% / Lv10 0%
- オチル: 初戦94% / Lv1 80% / Lv2 46% / Lv3 15% / Lv5 0% / Lv8 0% / Lv10 0%
- ユルミ: 初戦88% / Lv1 60% / Lv2 20% / Lv3 3% / Lv5 0% / Lv8 0% / Lv10 0%
- ワザオ: 初戦73% / Lv1 33% / Lv2 7% / Lv3 0% / Lv5 0% / Lv8 0% / Lv10 0%
- ホシエース: 初戦55% / Lv1 21% / Lv2 1% / Lv3 0% / Lv5 0% / Lv8 0% / Lv10 0%
- マキュウ: 初戦31% / Lv1 6% / Lv2 0% / Lv3 0% / Lv5 0% / Lv8 0% / Lv10 0%
- 85%未満になる範囲: 全投手とも再戦Lv5までに85%未満（タマオ42%が最大）、タマオ以外はLv3までに85%未満、上位3人（ワザオ・ホシエース・マキュウ）は初戦から85%未満。是正前はタマオ・クルミ・ゴウが初戦100%で再戦Lv3でも100/94/83%、全投手が85%未満になるのはLv8だった。
- 100%を許容する範囲と理由: 初戦〜再戦Lv2の下位投手（タマオはLv3で92%）が最大構成でほぼ確実に勝てるのは、育ち切った状態で下位相手に挑む勝利周回として許容する。ここを初戦から85%未満にすると、初心者の初戦（下記54%）が窮屈になるか、強化が有利にならないゴムバンド調整になるため採らない。同じ投手を狩り続ける確実な勝ちは再戦学習でLv5までに全投手で崩れる（ボクシング是正のLv8より早い）。
- 初心者（σ75ms・狙い的中50%・見送り45%・強化なし・道具なし）対タマオ初戦: 勝率54%、得点中央値1,315点。普通（σ50ms・65%・65%・強化なし）: 90%、1,665点。序盤投手の初戦は窮屈にしていない。

### 実プレイ通し（手段と限界）
- 実画面（監査プローブ390幅）: 遊び広場→星屑バッティング（今日のおすすめ表示）→参加費100枚（所持150→50枚）→投手選択・永続強化画面（タマオ目標1,300点表示を確認）→試合開始（HUD 0/1300・音楽出表示）→放置12球で0/1,300点・本塁打0・打撃の星屑+0個・返金0・広場レート1500→1484の負け精算→退出導線まで確認。放置で黒字にならない。
- 勝ち・負けの操作通しはプローブのキー間隔（約0.27秒）が投球に間に合わないため、出荷コンポーネント（BaseballGame、現行ソースからバンドル）をjsdomに載せ実キーボードイベントで駆動した。道具power11（球種が構えで見える実特典）で球種を読み、投手の狙い読みの重みから狙いを決め、理想時刻±30msでスイングするボット。負け通し: 最大強化なしで1,245/1,300点・本塁打4本・打撃の星屑+10個で負け、その星屑で芯の星屑Lv1を購入（10→0個）まで確認。勝ち通し: 永続強化6種Lv15・道具power11で1,743/1,300点・本塁打6本・最長148m・打撃の星屑+50個で勝ち、最高到達タマオ撃破と再戦Lv1が記録されるまで確認。
- 限界: jsdom駆動は参加費徴収・精算・レートの外殻を含まない（実画面の放置通しと式の静的確認で担保）。ボットは球の軌道で狙いを読めず投手AIの重み推定で狙うため、実プレイヤーより狙いが弱い可能性がある（最大強化なしでは1,020〜1,245点で負け続けた）。実機の手触り・ドパ・BGMの聞こえ方は未確認。
- 手触り所見: 構え→投球→結果の約3秒周期、球種で到達時間が変わる緩急、芯の飛距離と段階表示、早い/遅いmsによる次球の修正は維持。目標1,300点は最大強化なしのボットでは届かず、強化と道具が効く手応えがある一方、軌道で狙いを読める実プレイヤーには普通プレイ90%想定で初戦の壁にはならない見込み（実機確認が必要）。

### 不変条件・核心回帰
- 本編・経済・スロット・レースのコードは未変更。静的確認: 1F基礎27枚（game.ts の settled 27-coin start 注記）、影狐55%・頭突き/まとめ買い価格一致は直前記録のまま、星屑の祭壇30,000,000枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）、直ドリ対策・ハンドルアシストの語はclient/src内0件、チー牛・チーズ牛丼・特盛は0件、今回追加した表示文に指示語・英語表記なし。公開は11種のまま。
- 監査はverdict pass、390幅で横はみ出し0、コンソールエラーは監査ロックダウン由来のみ。390×590実寸の重なりは未実測（プローブは390×844、投手選択・試合・精算画面は390幅で重なりなしを目視）。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・打撃音の聞こえ方、実プレイヤーでの勝率（シミュレーションとボット駆動の推定）、390×590実寸、転生後に打撃の星屑と永続強化が残る実プレイ通し（保持リスト配線は前スライスで確認済み）。公開pushはしていない。

## 2026-12-21 星屑PK対決の単作水準作り直し（キーパー8人・フェイント・蹴の星屑）

公開pushなし（最後にまとめて公開）。セーブ削除なし。変更はPK対決まわりのみ（client/src/play.ts のキーパー/強化定義、client/src/ai.ts の keeperChoice 拡張、client/src/versus-games-ui.tsx の SoccerPkGame 作り直し、client/src/game.ts・play-ui.tsx・App.tsx の蹴の星屑配線）。

### 作り直しの内容
- 10本勝負。キーパー8人（ポチ/ミケ/ゴロ/ハヤテ/ヨミ/シズク/ホシオ/マモル）に勝つと次のキーパーと球場が開く。各キーパーに癖（左へ跳びがち・真ん中残りなど）・届く範囲・癖の読み・反応（蹴ってから伸びる補正）・フェイント耐性・目標点・球場・見た目（体格/帽子/色/空）が異なる。
- 駆け引き: 狙い（画面タップか6か所の狙いボタン）→フェイント（1本に1回、キーパーの重心が表示されるが誘いの場合があり、代償としてパワーメーターが速くなる）→パワーを止めて蹴る。強く蹴るほどキーパーの届く範囲と反応は弱まるが狙いが散って枠外になりやすく、弱い球は正確だが届いて止められる。キーパーは蹴る側の左右・高さの癖を覚えて跳び、跳んだ回数（左/中/右）も毎本表示されるので、相手を見て狙いと強さを変える判断が核になる。結果は隅ゴール/ゴール/読みが当たって止められた/伸びて止められた/弱い球は届く/強すぎて枠外/狙いが散って枠外/時間切れ、と理由つきで表示。狙い決めは8秒制限（放置は時間切れで進む）。
- 再戦学習: 同じキーパーへの勝利ごとに目標点×1.13/Lv、届く範囲×1.035/Lv、癖の読み×1.16/Lv、反応+0.02/Lv、フェイント耐性強化（乗る確率×0.88/Lv）。定数は play.ts の pkTarget / pkReach / pkReadMul / pkReact / pkFeintWeak に集約。
- 持ち帰り資源「蹴の星屑」: 勝ちで5+3×キーパー段+隅ゴール×2個、負けでも隅ゴール分とゴール数の一部、放置は0個。永続強化6種（精度=狙いの散り-35%漸近/威力=届く範囲-18%漸近/読み=重心の本物が分かる確率/フェイント=乗る確率+40%漸近/集中=連続ゴール上乗せ/収穫=+10%/Lv）は転生後も残り、購入前後で具体数値を表示。保存は pkShards/pkUpgrades/pkBestTier/pkBestGoals/pkTierWins で正規化・転生保持リスト・HUD配線まで実装。
- 見た目・音: 球場看板・観客席（ゴールで跳ねる）・照明・芝の縞・ペナルティ弧・キーパーの描き分け（耳/帽子/帯/グローブ、フェイントで重心が寄り、飛び込みで傾く）。生成音BGM（音楽出/消切替、軽量は簡略、パフォーマンスと全体ミュートは無音）、蹴球音・ゴール歓声・終了の笛。パフォーマンスは白背景に平たい図形と必要表示のみ。AI生成画像なし。

### 勝率表（最大強化・最大道具・上手いプレイ）
- 条件の明示: 永続強化6種すべてLv15（精度の散り約-30%・威力で届く範囲約-15%・フェイントに乗る確率約+34%など。Lv15の総コストは蹴の星屑約11万個相当で実質到達不能な上限側の想定）、道具power11（キーパーの届く半径-33px・ゴールごとに+88点）、上手いプレイ=毎本フェイントで重心を見て反対側の隅を狙い18%で裏をかき、強さ82±σ6（フェイントの代償で誤差1.3倍）で止める。各条件3,000試合、出荷コードのキーパーAI（keeperChoice）・散り・反応・届く範囲・再戦学習定数をそのまま使った再現シミュレーション。
- ポチ: 初戦100% / 再戦Lv1 100% / Lv2 97% / Lv3 98% / Lv5 76% / Lv8 7% / Lv10 0%
- ミケ: 初戦100% / Lv1 100% / Lv2 95% / Lv3 84% / Lv5 39% / Lv8 0% / Lv10 0%
- ゴロ: 初戦99% / Lv1 92% / Lv2 87% / Lv3 67% / Lv5 6% / Lv8 0% / Lv10 0%
- ハヤテ: 初戦95% / Lv1 87% / Lv2 67% / Lv3 36% / Lv5 7% / Lv8 0% / Lv10 0%
- ヨミ: 初戦89% / Lv1 78% / Lv2 57% / Lv3 22% / Lv5 0% / Lv8 0% / Lv10 0%
- シズク: 初戦91% / Lv1 65% / Lv2 30% / Lv3 8% / Lv5 0% / Lv8 0% / Lv10 0%
- ホシオ: 初戦67% / Lv1 45% / Lv2 19% / Lv3 3% / Lv5 0% / Lv8 0% / Lv10 0%
- マモル: 初戦45% / Lv1 29% / Lv2 7% / Lv3 1% / Lv5 0% / Lv8 0% / Lv10 0%
- 85%未満になる範囲: 全キーパーとも再戦Lv5までに85%未満（ポチ76%が最大）、ポチ以外はLv3までに85%未満、上位2人（ホシオ・マモル）は初戦から85%未満。100%を許容する範囲は初戦〜再戦Lv2の下位キーパー（ポチはLv3で98%）で、育ち切った状態で下位相手に挑む勝利周回として許容する。ここを初戦から85%未満にすると初心者の初戦（下記45%）が窮屈になるか、強化が有利にならないゴムバンド調整になるため採らない。同じキーパーを狩り続ける確実な勝ちは再戦学習でLv5までに全キーパーで崩れる。
- 初心者（フェイントなし・狙い浅め・強さ75±σ14・強化なし・道具なし）対ポチ初戦: 勝率45%、得点中央値1,142点、平均6.2ゴール。普通（フェイントあり・強さ80±σ9・強化なし）: 79%、1,499点。無作為（狙いも強さも無作為・強化なし）: 勝率15%、得点中央値900点（換算得点約495点でライバル目標約850点に届かず、精算は参加費の約4分の1しか戻らない）。放置: 0点・蹴の星屑0個で黒字にならない。

### 実プレイ通し（手段と限界）
- 実画面（監査プローブ390幅）: 遊び広場→星屑PK対決（10本・キーパー8人と読み合い表示）→参加費100枚（所持150→50枚）→キーパー選択・永続強化画面（ポチ目標1,200点表示）→試合開始（HUD・球場・狙いボタン・フェイント・音楽出表示）→フェイントで「重心は右へ寄った」表示→右上を狙ってパワーで蹴りゴール+178点を確認→残りを放置（8秒制限で時間切れが進む）→178/1,200点・1/10ゴール・蹴の星屑+0個・レート-16の負け精算→退出導線まで確認。
- 勝ち・負け・放置の操作通しはプローブのキー間隔がパワーメーターに間に合わないため、出荷コンポーネント（SoccerPkGame、現行ソースからバンドル）をjsdomに載せ実ボタン/ポインタイベントで駆動した。勝ち通し: 最大強化・最大道具でフェイントの重心を読んで反対の隅を狙い強さ約82で止めるボットが3,409/1,200点・10/10ゴール・蹴の星屑+50個で勝ち、最高到達ポチ撃破と再戦Lv1が記録されるまで確認。負け通し: 無作為な狙いと強さのボットが857/1,200点・5/10ゴール・蹴の星屑+5個で負け。放置通し: 一度も操作せず0/1,200点・0ゴール・蹴の星屑+0個。強化購入通し: 強化なしで勝って得た蹴の星屑14個で精度の星屑Lv1を10個で購入（14→4個）まで確認。
- 限界: jsdom駆動は参加費徴収・精算・レートの外殻を含まない（実画面の通しと式の静的確認で担保）。ボットの強さ停止は±25msの誤差で実プレイヤーより正確な可能性がある。実機の手触り・ドパ・BGMや歓声の聞こえ方は未確認。
- 手触り所見: フェイント→重心表示→狙い→パワーの流れは1本約10秒以内で単調でなく、重心が誘いだった時の「読みが当たって止められた」理由表示で次本の判断が変わる。隅の得点と散りのトレードオフ、弱い球が届く理由表示で強さの意味が伝わる。懸念: 狙いボタン6か所は隅寄り固定のため、タップの自由狙いとの使い分けが実機でどう感じるかは要確認。8秒制限はフェイントと狙いを考えるには十分だが、初心者が説明を読む初回は時間切れになりやすい可能性がある。

### 不変条件・核心回帰
- 精算式・参加費・全ベット二段確認・道具（届く半径-3px/段・ゴール+8点/段の既存効果）・広場レート・公開11種は未変更（PKの得点換算のみ新設: 原点×0.55×(1+0.05×(段-1))）。稼ぎ額表示は出していない。
- 本編・経済・スロット・レースのコードは未変更。静的確認: 1F基礎27枚（game.ts の settled 27-coin start 注記）、影狐55%・頭突き/まとめ買い価格一致は直前記録のまま、星屑の祭壇30,000,000枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）、直ドリ対策・ハンドルアシストの語はclient/src内0件、チー牛・チーズ牛丼・特盛は0件、今回追加した表示文に指示語・英語表記なし。
- 監査はverdict pass、390幅で横はみ出し0、コンソールエラーは監査ロックダウン由来のみ。390×590実寸の重なりは未実測（プローブは390×844、選択・試合・精算画面は390幅で重なりなしを目視）。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・歓声・蹴球音の聞こえ方、実プレイヤーでの勝率（シミュレーションとボット駆動の推定）、390×590実寸、転生後に蹴の星屑と永続強化が残る実プレイ通し（保持リスト配線のみ確認）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない。

## 2026-12-21 星屑剣戟アリーナ単作水準作り直し（即死解消・剣士8人・剣の星屑）

公開pushなし（最後にまとめて公開）。セーブ削除なし。変更は剣戟アリーナまわりのみ（client/src/play.ts の剣士/強化定義と説明文、client/src/pve-ui.tsx の SlashGame 作り直し、client/src/game.ts・play-ui.tsx・App.tsx の剣の星屑配線）。

### 作り直しの内容
- 左右から迫る敵を斬る形式を廃し、剣士8人（ハジメ/ツバサ/ゴウテツ/タテハ/カゲロウ/ライカ/ホシカゲ/星剣王）と1対1の決闘にした。勝つと次の剣士と舞台（星屑道場/竹林の舞台/石庭の舞台/城門前の舞台/霧の橋/夕焼けの丘/星屑神社/月夜の天守）が開く。各剣士に癖・得意技（踏み込み突き/二連斬/重斬/払い斬/影分身/居合/剣気波）・構えの長さ・受けの硬さ・誘い・返し・間合いの好み・見た目（体格/衣装/装飾/空）が異なる。制限99秒、時間切れは体力割合の判定。
- 即死解消: 双方に体力とスタミナがあり、一太刀の傷は受ける側の体力上限の8%（相手側）/14%（自分側）で頭打ち。決闘武器の威力は対数で正規化し上限を付けたため、強い武器でも一太刀では決まらない。遠距離武器は射撃になり、受け止められやすい。
- 読み合い: 間合いを測る移動、構えを見てのガード（長押し）/回避、構え直前の完璧な受け・完璧な回避で大きな隙、隙への反撃が一番重く、隙以外への斬撃は威力が落ちて受け止められやすく、斬り続けるほど受けと返しが鋭くなる。ガードは傷とスタミナを削られ、崩れると動けない。相手もスタミナが尽きると構えが崩れる。相手は試合の中で早いガード/回避（誘いに引っかかる）・斬撃の連打・後退の癖を読み、再戦学習（勝利ごと体と一太刀×1.2、構え×0.91、受け/誘い/返し強化）でも強くなる。
- 持ち帰り資源「剣の星屑」: 勝ちで5+3×剣士段+反撃回数分、負けでも反撃と削り具合で少し、放置は0個。永続強化6種（刃=斬撃威力+35%漸近/体=体力上限/足=足さばきと回避無敵/守=ガードの傷軽減/心=スタミナ上限と反撃の隙/収穫=+10%/Lv）は転生後も残り、購入前後で具体数値を表示。保存は slashShards/slashUpgrades/slashBestTier/slashBestWinSec/slashTierWins で正規化・転生保持リスト・HUD配線まで実装。
- 見た目・音: 舞台ごとの空・月・影絵（松/竹/橋と霧/神社と天守の屋根）・板張りの舞台・衣装と帯と耳と装飾のある剣士・構え/斬撃/ガード/崩れの姿勢・斬撃の弧・粒子・数値表示・体力と気力の帯。生成音BGM（五音階の撥弦と太鼓、音楽出/消切替、軽量は簡略、パフォーマンスと全体ミュートは無音）、斬撃の風切り音・受け止めの金属音・完璧な受けの鈴音。パフォーマンスは白背景に平たい図形と必要表示のみ。AI生成画像なし。

### 勝率計測（出荷コードの数値・確率を再現したシミュレーション、各条件800試合）
- 条件の明示: 最大強化=永続強化6種Lv15、最大道具=power11、最強級武器の正規化ボーナス上限、上手いプレイ=構えへの防御成功率が構えの長さで決まる読み（星剣王相手で約75%）・防御時刻誤差σ90ms・隙への反撃を主軸に通常斬撃は控えめ。相手の体力/一太刀/構え/受け/誘い/返し/得意技倍率/再戦学習定数/傷の上限/気力消費は出荷コードと同じ式。位置取りは間合いを保つ前提の抽象化で、実プレイヤーの勝率そのものではない。
- 最大強化・最大道具・上手いプレイの勝率（初戦/再戦Lv1/Lv2/Lv3/Lv5/Lv8）:
  - ハジメ 100/100/100/100/41/0%、ツバサ 100/100/100/98/15/0%、ゴウテツ 100/100/98/76/6/0%、タテハ 100/100/97/64/1/0%、カゲロウ 100/100/99/72/5/0%、ライカ 100/100/96/64/2/0%、ホシカゲ 100/92/54/18/0/0%、星剣王 80/40/8/1/0/0%。
  - 全剣士とも再戦Lv5までに85%未満（最大41%）、ハジメ・ツバサ以外はLv3までに85%未満、星剣王は初戦から80%。100%を許容する範囲は初戦〜再戦Lv3の下位剣士で、育ち切った状態で下位相手に挑む勝利周回として許容する。ここを初戦から85%未満にすると初心者の初戦（下記49%）が窮屈になるか、強化が有利にならないゴムバンド調整になるため採らない。同じ剣士を狩り続ける確実な勝ちは再戦学習でLv5までに全剣士で崩れる。
  - 決着時間: 最大構成でもハジメ初戦の勝利中央値21.9秒・最速14.4秒、星剣王初戦37.0秒。即死や数秒決着はない。
- 初心者（防御成功率低め・時刻誤差σ190ms・通常斬撃多め・強化なし・道具なし）対ハジメ初戦: 勝率49%、得点中央値574点、決着中央値60.2秒。普通（σ130ms）: 85%、870点（ライバル目標900点前後と同格）、56.9秒。上手い・強化なし: 100%、979点。放置: 勝率0%・0点・剣の星屑0個で黒字にならない。
- 計測の過程で「斬り続けるだけで数秒で決着する」初期案を3回組み替えた（通常斬撃の威力低下と受け強化、気力消費と回避間隔、傷の上限8%と再戦学習強化）。最終形が上表。

### 実プレイ通し（手段と限界）
- 実画面（監査プローブ390幅）: 遊び広場→星屑剣戟アリーナ（8人の剣士と読み合い表示）→参加費100枚（所持150→50枚）→相手選択・永続強化画面（剣の星屑0個、強化6種の現在→次の数値）→武器選択→対戦画面（星屑道場・ハジメ・体力と気力の帯・移動/斬る/ガード/回避ボタン・音楽出表示）を確認。斬る・回避ボタンの反応を確認した後、ほぼ放置で斬り負け（4点・反撃0回・剣の星屑+0個・戻り0枚・広場レート1500→1484）の負け精算まで通した。放置で黒字にならない。
- 勝ち・購入・転生保持は出荷コードの本体クラス（Game）を直接駆動して確認: 勝利相当の付与（剣の星屑+14個・ハジメ撃破・再戦Lv1・最速勝利62秒記録）→刃の星屑研ぎを10個で購入してLv1・残り4個→不足時の購入拒否→転生後も剣の星屑4個・強化Lv1・撃破記録・再戦Lv1が残ることまで確認。勝ちの操作通し自体はプローブの入力間隔と参加費不足（所持50枚）で未達のため、勝率はシミュレーション、付与・購入・保持は本体駆動、精算は実画面の負け通しと式の静的確認で担保した。
- 手触り所見: 対戦画面は舞台・月・松の影絵・板張りの中で双方の剣士と剣が読み取れ、体力と気力の帯が常に見える。構え表示と赤い間合い帯で「受けるかよけるか」の判断材料は出る。懸念: 剣士の描画は衣装・帯・耳・装飾を持つものの単作水準の絵としてはまだ簡素で、実機での動きの気持ちよさとBGM・斬撃音の聞こえ方は未確認。390×590実寸はプローブが390×844固定のため未実測だが、対戦画面の要素は通常配置のみで絶対配置の重なり要素がなく、390幅の実画面で重なり0を目視した。

### 不変条件・核心回帰
- 精算式・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種は未変更（剣戟の得点換算と道具効果の表示文のみ新設。精算は放置0倍・負け上限0.92倍・引き分け上限0.98倍の既存式）。稼ぎ額表示は出していない。
- 本編・経済・スロット・レースのコードは未変更。静的確認: 1F基礎27枚（game.ts の settled 27-coin start 注記）、影狐55%・頭突き/まとめ買い価格一致は直前記録のまま、星屑の祭壇3,000万枚×7/Lv、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）、直ドリ対策・ハンドルアシストの語はclient/src内0件、チー牛・チーズ牛丼・特盛は0件、今回追加した表示文に指示語・英語表記なし。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・斬撃音の聞こえ方、実プレイヤーでの勝率（シミュレーションと本体駆動の推定）、390×590実寸、勝ちの操作通し（付与・購入・転生保持は本体駆動で確認済み）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない。

## 2026-12-21 星屑パット単作水準作り直し（転がりの物理・6巡り・芝の星屑）

公開pushなし（最後にまとめて公開）。セーブ削除なし。変更はパットまわりのみ（client/src/play.ts の巡り/強化定義と説明文、client/src/play-ui.tsx の GolfGame 作り直し、client/src/game.ts・App.tsx の芝の星屑配線）。

### 作り直しの内容
- 既存の全18コース資産を活かし、3ホール1巡りの6巡り（星屑/月影/岩と橋/池と波/迷路/銀河の巡り）に編成。勝つと次の巡りが開く。巡りごとに目標打数（8/8/9/11/10/11打）があり、合計打数が目標以内で巡り達成。制限150秒、1ホール最大6打。
- 転がりの物理を一貫させた: 長押しの溜めが初速を決め、順回転は摩擦を下げて伸び、逆回転は摩擦を上げて止まり際で噛み、カップ際では逆回転の噛みで入りやすくなる。傾斜と芝の目が横へ加速し、深芝は摩擦1.9倍、バンカーは3.2倍、池は罰打で打ち直し、壁と岩は跳ね返る。カップは入る速さに上限があり、速い中心外れは縁をかすめて跳び越し、ゆっくり縁へ届いた球はカップへ吸われて落ちる。静止摩擦を入れ、斜面で球が止まらずに流れ続けない。転がり予測の点は同じ物理を先読みして傾斜で曲がる先まで出すため、読みがそのまま報われる。
- 再戦学習: 巡りに勝つごとに目標打数が締まり（2勝で1打、下限は基準-3打）、傾斜と芝の目が強くなり（×(1+0.22×Lv)）、カップ判定が小さくなる（下限42%）。
- 持ち帰り資源「芝の星屑」: 巡り達成で5+3×巡り段+目標を下回った分×2、届かなくてもカップインしたホール数分、打たなければ0個。永続強化6種（パター=溜まる速さ-35%漸近/芝読み=予測の点の長さ/回転=回転の効き+60%漸近/カップ=判定半径+6px漸近/静か=芝の目の影響-50%漸近/収穫=+10%/Lv）は転生後も残り、購入前後で具体数値を表示。保存は puttShards/puttUpgrades/puttBestTier/puttBestStrokes/puttTierWins で正規化・転生保持・HUD配線まで実装。
- 見た目・音: 芝の刈り目、傾斜の矢印、深芝・バンカー・池の描き分け（池は波紋）、木の柵と苔の岩、旗の揺れ、球の影と回転の縞、転がりの軌跡、カップインの星屑粒子。生成音BGM（五音階の撥弦と低い音、音楽出/消切替、軽量は簡略、パフォーマンスと全体ミュートは無音）、打球音（強さで高さが変わる）、カップイン音、池の水音。パフォーマンスは白背景に平たい図形と「池/砂/深芝」の文字表示のみ。AI生成画像なし。

### 勝率計測（出荷コードの物理を再現したシミュレーション、各条件90巡り）
- 条件の明示: 最大強化=永続強化6種Lv15、最大道具=強さ5、上手いプレイ=同じ物理で全方向の角度・強さ・回転を探索して最善手を選び、実行誤差（角度σ1.1度・強さσ2.8）を加えた上限寄りのモデル。実プレイヤーは予測の点が0.45〜1.3秒分しか見えないため、実際の勝率は計測値より下がる見込み。傾斜・芝の目・深芝/バンカー/池・跳ね返り・カップ判定・再戦学習定数は出荷コードと同じ式。
- 最大強化・最大道具・上手いプレイの巡り達成率（初戦/再戦Lv1/Lv2/Lv3/Lv5/Lv8）:
  - 星屑の巡り 87/99/71/84/43/41%、月影の巡り 91/91/66/51/13/51%、岩と橋の巡り 64/68/40/39/13/7%、池と波の巡り 73/72/48/70/46/13%、迷路の巡り 70/90/77/83/43/31%、銀河の巡り 87/89/60/52/19/17%。
  - 全巡りとも再戦Lv5までに85%未満（最大46%）。85%を超えるのは序盤の巡りの初戦〜再戦Lv1と迷路の巡りLv1のみで、育ち切った状態で序盤を回る勝利周回として許容する。ここを初戦から85%未満にすると、強化なしの初戦が窮屈になるか、強化が有利にならない調整になるため採らない。同じ巡りを狩り続ける確実な勝ちは再戦学習で崩れる。90巡りの計測のため数%の誤差があり、再戦Lvの並びに単調でない箇所がある。
- 強化なし・道具なしの星屑の巡り初戦: 下手（角度σ3.2度・強さσ7.0）達成64%・平均8.1打・576点、普通（σ2.0度・σ4.5）82%・7.2打・619点、上手い（σ1.1度・σ2.8）90%・6.1打・686点。いずれも最善手探索つきの上限寄りモデル。放置は0打で0点・芝の星屑0個、制限150秒で精算され黒字にならない。
- 計測の過程で、回転の符号が順/逆で同じ向きに効く誤りと、斜面で球が止まらない問題を見つけて直した（順回転で摩擦減・逆回転で摩擦増、静止摩擦の追加）。壁の向こうを狙えない探索モデルでは一部ホールが入らない計測になったため、全方向探索と壁越しの迂回評価に直してから測り直した。

### 実プレイ通し（手段と限界）
- 実画面（監査プローブ390幅）: 遊び広場（公開11種）→腕試し→星屑パット（新説明文・ライバル約600点）→参加費100枚→巡り選択・永続強化画面（芝の星屑・強化6種の現在→次の数値・未解放巡りの表示）→星屑の巡り開始→1ホール目（星屑グリーン、傾斜の矢印・深芝・岩・柵・旗・予測の点・角度/回転/強さの操作）を確認。順回転を選んで打つ操作で球が転がって止まり、「止まった。カップまで532。あと5打」の表示まで確認。重なりは目視でなし。
- 勝ち・購入・転生保持は出荷コードの本体クラス（Game）を直接駆動して確認: 巡り達成相当の付与（芝の星屑+14個・星屑の巡り達成・再戦Lv1・最少10打記録）→パターの星屑を10個で購入してLv1・残り4個→不足時の購入拒否→転生後も芝の星屑4個・強化Lv1・達成記録・再戦Lv1・最少打数が残ることまで確認。3ホール通しの勝ち・負け精算の操作通しはプローブ入力の都合で未達のため、勝率はシミュレーション、付与・購入・保持は本体駆動、画面と打球は実画面で担保した。
- 手触り所見: 傾斜の矢印と予測の点で「曲がる先」が読め、深芝・岩・柵の配置が一目で分かる。懸念: 予測の点が短いうちは傾斜の読みが難しく、実機での溜めの気持ちよさとBGM・打球音・カップイン音の聞こえ方は未確認。390×590実寸はプローブが390×844固定のため未実測だが、画面要素は通常配置のみで絶対配置の重なり要素がなく、390幅の実画面で重なり0を目視した。

### 不変条件・核心回帰
- 精算式・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種は未変更（パットの得点換算と道具効果の表示文のみ新設。精算は放置0倍・負け上限0.92倍・引き分け上限0.98倍の既存式）。稼ぎ額表示は出していない。
- 本編・経済・スロット・レースのコードは未変更。静的確認: メインスロット600/50/10/4倍（slot-logic.ts）、直ドリ対策・ハンドルアシストの語はclient/src内0件、チー牛・チーズ牛丼・特盛は0件、今回追加した表示文に指示語・英語表記なし。1F基礎27枚・影狐55%・星屑の祭壇3,000万枚×7/Lvは直前記録のまま未変更。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・打球音・カップイン音の聞こえ方、実プレイヤーでの勝率（シミュレーションは最善手探索つきの上限寄り推定）、390×590実寸、3ホール通しの勝ち・負け精算の操作通し（付与・購入・転生保持は本体駆動で確認済み）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない。

## 星屑ボス討伐 作り直し証拠（2026-12-21 スライス）

### 実装内容
- 得点は `bossScore`（client/src/play.ts）で整数化。旧実装の `score += 6*dt` 小数ドリップを削除し、終了文・HUD・目標・報酬まわりは整数表示のみ。内部精算（統一精算 `playMatchRewardMult`、参加費、全ベット二段確認、広場レート、公開11種）は未変更。
- ボス8体（ゴレム・ポン／ルナモス／ウミヘビ・ナギ／タテガミ騎士／クラゲ姫／ホムラ竜／ホシカン王／星喰らい）。勝つと次が開く。再戦学習: 体力・一撃 ×1.07^再戦Lv、予告 ×0.97^Lv（下限0.34秒）、隙 ×0.98^Lv（下限1.05秒）。一撃は自分の体力上限の16%が上限で即死なし。
- 読み合い: 状態機械 intro→idle→telegraph→attack→recover（隙）。予告は技名＋赤い警告範囲（扇形・破線・柱・帯・地面）。隙の外は装甲で威力25%、隙に核へ当てると2.6倍で反撃回数+1。体力66%/33%で咆哮（無敵だが無害、弾消去）し技が増え速くなる。技6種: 扇弾・狙撃弾・星光柱・衝撃波・星降り・突進。
- 持ち帰り資源「討伐の星屑」と永続強化6種（牙の星屑研ぎ／体の星屑鍛え／足さばきの星屑／守りの星屑／核を穿つ星屑／収穫の星屑袋）。費用 ×1.6/Lv・上限なし・効果は漸減し、現在値→次Lv値を具体表示。セーブ項目として転生後も残る。購入直後にパネル表示が即時更新されるようローカルミラーを追加（検証で購入自体は成立していたが表示が再読み込みまで古い問題を発見して修正）。
- 生成音: WebAudioでBGM（爪弾き＋低音、段階でテンポ上昇）と予告・攻撃・反撃・被弾・咆哮の効果音。パフォーマンスと全体ミュートでは無音、軽量では疎な旋律・粒子削減、パフォーマンスは白背景・平坦描画。
- 描画: 舞台ごとの空・星・遠景・地面、ボスは形ごとに描き分け（角・翼・触手・尾・兜と羽飾り・王冠/星の棘・触角、ゴーレムは岩のひびと苔）。目が狐を追い、予告で腕を上げ、隙では目を閉じて核が光る。
- 放置: 一度も動かなければ得点0・討伐の星屑0。長く動かないとボスが去って終了（150秒）。稼ぎ額表示は出さず、コイン表示は既存の合計のみ。

### 勝率計測（抽象モデル、実機手触りの証拠ではない）
前提: 最大強化想定（武器DPS220、道具Lv11、永続強化Lv12で牙約+39%・体+48・隙+約0.43秒）、`threatFor(pair, 11, 0.85)` 鏡写し（正規化DPSは開始武器比×1.83、`threat.hp=11.16`、自分の体力上限214）。上手いプレイは射撃稼働88%、攻撃1回あたり平均被弾回数 `max(0.04, 0.66 + (段-1)×0.005 - (予告秒-0.46)×0.3 + 再戦Lv×0.015)`、被弾はポアソン分布、各段×再戦Lvで20,000試行。`client/src/play.ts` の実定数をimportして計測。

勝率／平均討伐時間（列は第1〜第8ボス）:

| 再戦Lv | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 100%/44s | 100%/47s | 80%/66s | 80%/67s | 78%/64s | 84%/64s | 71%/66s | 66%/64s |
| 1 | 100%/48s | 100%/50s | 55%/71s | 57%/72s | 57%/69s | 59%/68s | 45%/71s | 39%/69s |
| 2 | 100%/53s | 100%/54s | 28%/77s | 30%/78s | 39%/74s | 33%/73s | 22%/76s | 15%/74s |
| 3 | 100%/57s | 99%/58s | 16%/82s | 12%/83s | 18%/79s | 13%/79s | 6%/82s | 2%/80s |
| 5 | 94%/64s | 79%/67s | 1%/95s | 1%/96s | 1%/92s | 1%/91s | 1%/94s | 0%/92s |
| 8 | 31%/79s | 10%/83s | 0%/118s | 0%/120s | 0%/114s | 0%/114s | 0%/118s | 0%/115s |

- 「育ち切った勝利周回」として100%級を許容する範囲: 第1ボス再戦Lv0〜5、第2ボス再戦Lv0〜3。理由: 最大まで育った狐が序盤ボスを周回して討伐の星屑を集める設計であり、再戦学習で最終的には閉じる（第1ボス再戦8で31%、第2ボス再戦5で79%・再戦8で10%）ため。それ以外は全て85%未満（最大84%）。
- 無作為プレイ（再戦0）: 第1ボス1%、他0%。放置（再戦0）: 全段0%、得点0・討伐の星屑0を関数でも確認（勝ち得点例1536点、半分削って負け440点、放置0点）。

### 実プレイ通し（probe、サンドボックス内のみ。検証用に開発コードでコイン・全武器を補充、本番データには触れていない）
- 入口→参加費100枚→ボス選択・永続強化画面→武器選択を確認。未解放ボスは「？？？／未解放」、永続強化6種は現在効果→次効果と費用を表示し、討伐の星屑不足時は購入ボタン無効＋理由をaria-labelに明記。
- 戦闘画面: 残り秒・ボス体力%・自分の体力・得点・反撃回数・討伐の星屑見込み・参加費すべて整数表示。扇弾の弾幕、衝撃波の予告（地面の帯＋「衝撃波の予告！」）、狙撃弾の予告（破線＋技名）、隙（「隙！ 反撃」＋核が光る＋目を閉じる）を確認。
- 放置精算: 一度も動かず終了し「動かない狐を見切って去った（反撃0回・討伐の星屑+0個）0点」、参加費の一部が戻りレート低下。整数表示で小数なし。
- 能動プレイ負け精算: 倒れて終了し得点22点（反撃1回・星屑+0個）、384点（反撃6回・星屑+3個）、356点（反撃5回・星屑+3個）、355点（反撃5回・星屑+3個）。いずれも整数、参加費の一部が戻る統一精算。
- 持ち帰り資源→永続強化購入: 負け3戦で討伐の星屑9個を集め、「体の星屑鍛え」を9個で購入しLv1（次費用14個・体力上限+8表示）になったことを再読み込み後に確認。購入直後のパネル表示が古いままの問題を発見し、ローカルミラーで即時更新するよう修正した（修正後の再確認は未実施）。
- 390幅: ボス選択・永続強化・武器選択画面で重なりなしを確認（390×844相当）。390×590ちょうどはprobeのviewportプリセットで指定できず未確認。
- 勝ち精算はprobeの入力制約（キー保持・ドラッグ保持ができず、検証環境の時間進行が速い）で通せなかった。勝ち時の得点・星屑は関数単位で確認済みだが、画面での勝ち精算→次ボス解放は未確認。

### 手触り所見
- 予告は技名＋赤い範囲＋ボスの腕上げ・赤い目で読み取りやすい。衝撃波の地面の帯、狙撃弾の破線は特に分かりやすい。
- 隙は「隙！ 反撃」の文字と核の発光で明確。反撃回数がHUDと終了文に残るので、読み合いの成果が見える。
- 遠距離武器は真上へ撃つためボスの真下へ回り込む必要があるが、説明が不足していたため「ボスの真下へ回り込んで撃ち」を説明文へ追加した。近距離武器は跳躍斬りが自動で当たる。
- 静止していると扇弾・衝撃波をほぼ毎周期被弾する。回避の無敵とガード軽減で捌く前提の強さで、序盤でも油断すると倒れる。理不尽な即死はなく、一撃上限16%が効いている。
- ゴーレムは丸い体に角・ひび・苔で岩らしくなったが、他の7体の見た目は未確認。図形感は完全には消えていない。
- 音はprobeでは聴取できないため未確認（コード上は生成音、パフォーマンス・ミュートで無音）。

### 核心回帰（コード確認）
- 新規1Fクリア基礎27枚: `COURSES` 1F base18×1.5=27、影狐は刻印基準の55%（game.tsの注記と実装が一致）。
- まとめ買い見積=支払: `stackBulkQuote` がボタン表示と購入で共有される単一の見積もり関数。
- 星屑の祭壇: `altarCost = 30,000,000 × 7^lv`。
- メインスロット: 強化なし、777=600倍・★★★50倍・◆◆◆10倍・他4倍、空白10%、7が3.6%・他各14.4%（空白10%を除いた比率で7が4%・他各16%）。
- 直ドリ対策なし（race.tsに廃止注記）、ハンドルアシストなし（「No steering help of any kind」注記と実装）。
- チー牛要素なし（client/src・server/srcに「チー牛」「チーズ牛丼」なし）。
- 今回の新規文に指示語・英語表記なし（ボス名・技名・説明文を目視確認）。
- 精算・参加費・全ベット二段確認・遊び広場の道具・広場レート・公開11種のコードは未変更。変更はボス戦とその永続層、道具効果文（体力+6で戦闘側と一致）のみ。

### 確認済み／未確認の切り分け
- 確認済み: 整数得点、入口→参加費→選択画面→戦闘→負け精算・放置精算、星屑獲得→永続強化購入、390幅の重なりなし、勝率表（抽象モデル）、核心回帰のコード確認。
- 未確認: 勝ち精算の画面通しと次ボス解放、390×590ちょうど、実機（Intel N100）のFPSと手触り、生成音の聴感、第2〜第8ボスの見た目と実戦、購入即時表示修正後の再確認、転生後に永続強化が残ることの実機確認（セーブ項目としては実装済み）。
- 公開pushはしていない（公開は最後にまとめて行う運用のため）。

## 2026-12-21 星屑エアホッケー単作水準作り直し（相手8人・氷の星屑）

公開pushなし（最後にまとめて公開）。セーブ削除なし。変更はエアホッケーまわりのみ（client/src/play.ts の相手/強化定義と説明文・道具効果文、client/src/ai.ts の airHockeyPlan 拡張と hockeyAim 新設、client/src/versus-games-ui.tsx の AirHockeyGame 作り直し、client/src/game.ts・play-ui.tsx・App.tsx の氷の星屑配線）。

### 作り直しの内容
- 実プレイ監査の指摘「CPUが強すぎる」への対応として、単一の機械（速さ430・守備予測のずれなし）を相手8人の段階に置き換えた。先に5点・75秒。勝つと次の相手と台が開く。コロ（駆け出し・素直に真ん中を守る）→ミズキ（速足）→ゴン太（重い一打）→タテハ（鉄壁・深い守備位置）→シノン（フェイント）→ハヤブサ（壁反射）→ユキオ（星冠の守護・緩急）→星氷王（伝説）。相手ごとにマレットの速さ（252→495）・守備予測のずれ（88→40）・狙いのずれ（95→32）・反応（計画の組み直し間隔0.34秒→0.185秒）・守備位置の深さ・攻めの速さ・フェイント率・壁反射率・緩い球の率・癖の読み・マレット半径・ゴールの幅（228→184）・打球の重さ・台の名前と色・マレットの装飾（鉢巻/リボン/帯/盾/面/襟巻/冠/星冠）が異なる。
- 読み合い: 相手は守備ではパックの到達位置を予測して立ち、ずれと反応の遅さの分だけ外れる。プレイヤーがよく打つ側を試合の中で覚えて守備位置を寄せる。攻めは1回の保持ごとに狙いを決める（マレットから遠い側の隅への直射、壁に当てて角度を変える壁反射、緩い球で間合いをずらす、片側へ構えて反対側へ打つフェイント）。フェイント中はマレットのつまみが偽の狙い側へ傾き、輪が光るので読める。残り20秒で勝っていれば深く守り、負けていれば前に出て速く打つ。プレイヤー側も壁反射ゴール（壁に当ててから入れる）で氷の星屑が増えるため、壁の使い方が攻めの選択肢になる。
- 再戦学習: 同じ相手への勝利ごとにマレットの速さ×1.055/段、守備と狙いのずれ×0.9/段、反応間隔×0.93/段、フェイント率+2%/段、壁反射率+2%/段、癖の読み×1.12/段。定数は play.ts の hockeySpeed / hockeyErr / hockeyAimErr / hockeyReactSec / hockeyFeint / hockeyWall / hockeyRead に集約。
- 物理と打撃感: パックとマレットの反射、壁の跳ね返り、壁際の押し戻し、速さの下限320と上限1020、摩擦は両者共通の同じ式で、強化と相手の打球の重さは出ていく速さだけを変えて向きは変えない。命中で閃光の輪と粒子、命中音は衝撃の強さで高さと大きさが変わり、壁音、ゴール音と歓声、得点の文字と画面の揺れが付く。生成音BGM（相手の段と劣勢で速くなる、音楽出/消切替、軽量は低音と太鼓のみ、パフォーマンスと全体ミュートは無音）。パフォーマンスは白背景に平たい図形と必要表示のみ。得点・残り秒・持ち帰り予定・目標・報酬の表示は整数のみ（得点は整数化して換算）。
- 持ち帰り資源「氷の星屑」: 勝ちで5+3×相手の段+壁反射ゴール×2個、負けでも壁反射ゴール分と得点の一部、放置は0個。永続強化6種（大きさ=マレット半径+10漸近/速射=打球の速さ+30%漸近/守り=自分のゴールの半分の幅-14漸近/読み=パックの進む先が0.55秒分まで見える/静けさ=相手の速さ-12%漸近/収穫=+10%/段）は転生後も残り、費用×1.6/段で上限なし、購入前後で具体数値を表示。保存は hockeyShards/hockeyUpgrades/hockeyBestTier/hockeyBestWinSec/hockeyTierWins で正規化・転生保持リスト・HUD配線まで実装。購入直後の表示はローカルミラーで即時更新する。

### 勝率計測（出荷コードの定数と相手判断を再現したシミュレーション、各条件400試合）
- 条件の明示: 最大強化=永続強化6種すべて15段（半径+9・速射約+26%・守り-12・読み約0.50秒・静けさ約-10%）、最大道具=power11（マレット半径41・相手の速さ-18%）、上手いプレイ=マレット最高速1050・反応0.09秒・守備のずれ18・狙いのずれ26・壁反射を25%混ぜる選手モデル。相手の速さ/ずれ/反応/フェイント/壁反射/緩急/癖の読み/再戦学習定数、パック物理（反射・壁・速さ下限と上限・サーブ・壁際の後退）は出荷コードと同じ式。選手モデルは実プレイヤーより守備予測が正確な可能性があるため、勝率は上限寄りの推定。
- 最大強化・最大道具・上手いプレイの勝率（列はコロ/ミズキ/ゴン太/タテハ/シノン/ハヤブサ/ユキオ/星氷王）:
  - 初戦: 88/81/77/60/56/45/43/38%
  - 再戦学習1段: 87/78/75/57/50/47/43/30%
  - 再戦学習2段: 86/79/72/51/45/36/36/27%
  - 再戦学習3段: 84/73/60/46/38/37/31/18%
  - 再戦学習5段: 79/62/55/33/23/20/17/6%
  - 再戦学習8段: 65/43/33/21/18/15/6/3%
  - 85%を超えるのはコロの初戦〜再戦学習2段（88/87/86%）のみで、育ち切った状態で入門相手を回る勝利周回として許容する。理由: コロは初心者が勝ち筋を掴むための相手であり、初戦から85%未満にすると初心者の初戦（下記56%）が窮屈になるか、強化が有利にならない調整になるため。同じ相手を狩り続ける確実な勝ちは再戦学習3段までに全相手で85%未満へ崩れ、5段では最大79%。100%級の範囲はない。
- 初心者（マレット最高速620・反応0.22秒・守備のずれ55・狙いのずれ85・強化なし・道具なし）: コロ56%（得点中央値820点・平均1.7-0.8点）、ミズキ51%、ゴン太29%。普通（800・0.15秒・35・50・強化なし）: コロ79%（中央値990点）、ミズキ61%、ゴン太53%。旧仕様の単一機械（速さ430・ずれなし）と比べ、初戦の相手は初心者でも半分以上勝てて得点も入る。
- 無作為（行き先を無作為に決める）対コロ: 勝率0%・得点中央値80点・氷の星屑平均0.4個で、ライバル目標約850点に届かず黒字にならない。放置対コロ: 勝率0%・中央値120点・氷の星屑0.0個。放置対星氷王: 勝率0%・中央値145点・氷の星屑平均0.1個（跳ね返りの偶然の得点のみ）。放置と無作為では黒字にならない。
- 計測の過程で、得点が入らなすぎる初期案（平均2点未満・最大強化でもコロに56%）を3回組み替えた（マレット縮小とゴール拡大、守備予測のずれ拡大と反応の段階化、パックの速さ下限と上限の引き上げ）。最終形が上表。

### 実プレイ通し（手段と限界）
- 実画面（監査プローブ390幅）: 対戦アリーナ→星屑エアホッケー（相手8人・先に5点表示）→参加費100枚（所持150→50枚）→相手選択・永続強化画面（相手8人の癖と台、未解放表示、氷の星屑0個、強化6種の現在→次の数値と費用）→コロと試合開始（HUDの得点・残り秒・持ち帰り予定・音楽出、台とマレットとゴール表示）→操作せず放置で1-3負け精算（250点・壁反射ゴール0回・氷の星屑+0個・参加費の一部が戻りコイン59.5枚・レート1500→1484）→退出導線まで確認。放置で黒字にならない。検証環境の時間進行が速く、試合画面の確認は得点演出（入れられた…の文字と粒子）を含む1画面のみ。
- 勝ち・購入・転生保持は出荷コードの本体クラス（Game）を直接駆動して確認: 勝利相当の付与（氷の星屑+10個・コロ撃破・再戦学習1段・最速勝利62秒記録）→大きさの星屑を10個で購入して1段・残り0個→不足時の購入拒否→負け相当の付与（+1個）→保存の正規化で保持→転生後も氷の星屑1個・強化1段・撃破記録・再戦学習1段・最速勝利が残ることまで確認。
- 上手い/下手の通しはシミュレーションの選手モデル（上記）で代替し、実画面の勝ち精算と次相手の解放表示は未確認。390×590実寸はプローブが390×844固定のため未実測だが、選択・試合・精算画面は390幅で重なり0を目視し、横はみ出し0を監査で確認した。
- 手触り所見: 相手選択で癖と台と速さとゴールの幅が読め、強化の数値が購入前に分かる。試合画面は台の色と名前、得点の透かし、ゴール表示で向きが分かり、得点演出は文字と粒子で明確。懸念: 平均得点が両者合わせて3点前後のため先に5点へ届く試合は少なく、時間切れ判定が多くなる見込み。実機でのドラッグの気持ちよさ、フェイントの傾きの読みやすさ、BGMと命中音の聞こえ方は未確認。

### 不変条件・核心回帰
- 精算式・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種は未変更（エアホッケーの得点換算は段ごとの倍率のみ新設し、道具効果はマレット半径30+段階と相手の速さ低下に表示と実装を一致させた）。稼ぎ額表示は出しておらず、コイン表示は既存の合計のみ。
- 本編・経済・スロット・レースのコードは未変更。静的確認: 1F基礎27枚（game.ts の 18×1.5=27 注記）、影狐55%（刻印基準の55%注記と実装）、星屑の祭壇30,000,000枚×7/段（altarCost）、メインスロット強化なし・777=600倍/★★★50倍/◆◆◆10倍/他4倍/空白10%（slot-logic.ts）、直ドリ対策なし（race.ts の廃止注記）、ハンドルアシストの語はclient/src内0件、チー牛・チーズ牛丼は0件、今回追加した表示文に指示語・英語表記なし（相手名・台名・説明文を目視と検索で確認）。
- 監査はverdict pass、390幅で横はみ出し0、コンソールエラーは監査ロックダウン由来のみ。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・命中音・ゴール音の聞こえ方、実プレイヤーでの勝率（シミュレーションは選手モデルの推定）、390×590実寸、実画面での勝ち精算と次相手の解放、フェイントと壁反射の実戦での読みやすさ、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない。

## 2026-12-21 星屑卓球単作水準作り直し（相手8人・回転の星屑）

公開pushなし（最後にまとめて公開）。セーブ削除なし。変更は卓球まわりのみ（client/src/play.ts の相手/強化定義と説明文・道具効果文、client/src/pong-core.ts 新設、client/src/extra-games-ui.tsx の PongGame 作り直し、client/src/ai.ts の旧 pongPlan 削除、client/src/game.ts・play-ui.tsx・App.tsx の回転の星屑配線）。

### 作り直しの内容
- 実プレイ監査の指摘「ラリーが成立しない」への対応として、上下パドルの反射ゲームを、台とネットのある卓球へ置き換えた。球は重力で弧を描き、台で跳ね、ネットに触れれば失点（サーブのネットインは打ち直し）、上回転は沈んで跳ねた後に伸び、下回転は浮いて跳ねた後に止まり、横回転は飛翔中に曲がって跳ねた後に横へ蹴る。相手側の台で跳ねる前に打つことはできず、台の外へ飛ぶ球は見送れば得点になる。サーブは自分の台→相手の台の順に跳ねる必要があり、2点ごとに交代（デュースは1点ごと）、先に7点・2点差・上限9点、150秒で判定。試合の核は pong-core.ts の純粋シミュレーションで、画面と勝率計測が同じコードを使う。
- 打ち分け: ラケットを左右に動かし、球が自分の台で跳ねたら打球ボタン（左ドライブ/右ドライブ/左カット/右カット/スマッシュ/ブロック）で返す。ドライブは上回転で速く深く、カットは下回転で低く浅く、スマッシュは高い球専用で低い球では大きく乱れ、ブロックは安全だが上回転を受けると長くなりやすい。打つ位置と高さとラケットのずれで球質が決まり、重い下回転へのドライブはタイミングが悪いとネットに沈む。相手の回転は球の色と文字（下回転！/上回転！/横回転！/スマッシュ！）で読める。ラリーが続くほど両者の誤差と球の速さが増して決着がつく。
- 相手8人の段階制: ポポ（駆け出し・素直に真ん中へ返す、隅に弱い）→ミント（速足・下回転に弱い）→ゴンゾウ（重打・左右に振られると弱い）→シズク（カットマン・重い下回転で粘る、ドライブ連打に弱い）→ハヤテ（前陣速攻・深い下回転に弱い）→ツバキ（回転の魔術師・横回転で曲げる）→ライガ（スマッシュ王・高い球を叩く、低く鋭いカットに弱い）→星球王（伝説）。相手ごとに足の速さ・届く幅・反応・着弾予測のずれ・返球のずれ・返球の速さ・回転の強さ・サーブ回転・横回転・スマッシュ率・カット率・ドライブ率・弱点・癖の読み・構える深さ・狙いの広さ・台の名前と色・装飾（鉢巻/リボン/帯/襟巻/帽子/面/冠/星冠）が異なる。相手は着弾を読んで立ち、プレイヤーがよく打つ側へ守備を寄せ、返球はラケットから遠い側か、プレイヤーがよく落とす側へ狙う。
- 再戦学習: 同じ相手への勝利ごとに足の速さ×1.14/段、着弾予測のずれ×0.80/段、返球のずれ×0.82/段、反応間隔×0.88/段、返球の飛行時間×0.97/段、狙いの広さ+0.015/段、弱点の効き×0.78/段、癖の読み×1.1/段。定数は play.ts の pongSpeed / pongErr / pongShotErr / pongReact / pongPace / pongAim / pongWeak / pongRead に集約。
- 持ち帰り資源「回転の星屑」: 勝ちで5+3×相手の段個、最長ラリー10以上で+2個・7以上で+1個、スマッシュの決め球で最大+3個、負けでも得点の半分とラリー分、放置は0個。永続強化6種（幅=届く幅+5漸近/威力=ドライブとスマッシュの速さ+11%漸近/回転=回転の強さ+25%漸近/足回り=ラケット移動+20%漸近/読み=落ちる場所が0.55秒前まで見える/収穫=+10%/段）は転生後も残り、費用×1.6/段で上限なし、購入前後で具体数値を表示。保存は pongShards/pongUpgrades/pongBestTier/pongBestWinSec/pongTierWins で正規化・転生保持リスト・HUD配線まで実装。購入直後の表示はローカルミラーで即時更新する。
- 生成音BGM（相手の段とラリーで速くなる、音楽出/消切替、軽量は低音と太鼓のみ、パフォーマンスと全体ミュートは無音）と打球音（球種で高さが変わる）・跳ねる音・ネット音・得点音。パフォーマンスは白背景に平たい図形と必要表示のみ、軽量は軌跡と揺れなし。得点・ラリー・持ち帰り予定・目標・報酬の表示は整数のみ。

### 勝率計測（出荷コード pong-core.ts をそのまま駆動、各条件400試合）
- 条件の明示: 最大強化=永続強化6種すべて15段（幅+5・威力約+9%・回転約+21%・足回り約+17%・読み約0.50秒・収穫+150%）、最大道具=power11（届く幅+4・相手の足-8%）、上手いプレイ=反応0.08秒・着弾予測のずれ0.05・打つ時刻のずれ0.05秒・相手から遠い側へ狙い、弱点の回転を混ぜ、高い球はスマッシュする選手モデル。選手モデルは実プレイヤーより着弾予測が正確な可能性があるため、勝率は上限寄りの推定。
- 最大強化・最大道具・上手いプレイの勝率（列はポポ/ミント/ゴンゾウ/シズク/ハヤテ/ツバキ/ライガ/星球王）:
  - 初戦: 100/96/96/80/55/46/28/19%
  - 再戦学習1段: 100/76/50/29/20/32/8/19%
  - 再戦学習2段: 100/28/13/6/6/26/4/22%
  - 再戦学習3段: 70/8/2/2/3/23/0/31%
  - 再戦学習5段: 1/1/1/0/1/35/1/38%
  - 再戦学習8段: 1/1/1/0/1/63/1/34%
  - 85%を超えるのはポポの初戦〜再戦学習2段（100%）とミント・ゴンゾウの初戦（96%）のみで、育ち切った状態で入門相手を回る勝利周回として許容する。理由: ポポは初心者が勝ち筋を掴むための相手（初心者モデルで63%）であり、初戦から85%未満にすると初心者の初戦が窮屈になるか、強化が有利にならない調整になるため。同じ相手を狩り続ける確実な勝ちは再戦学習3段までに全相手で85%未満（最大70%）へ崩れ、5段では最大38%。ツバキと星球王は再戦学習が進んでも勝率が戻る場面がある（速くなった返球の誤差が増えるため）が、85%には届かない。
- 初心者（反応0.20秒・着弾予測のずれ0.11・打つ時刻のずれ0.10秒・強化なし・道具なし）: ポポ63%（得点中央値768点・平均6.3-5.1点）、ミント14%、ゴンゾウ0%。普通（0.14秒・0.08・0.07秒・強化なし）: ポポ89%、ミント28%。普通+中強化（強化5段・道具4）: ポポ100%、ミント74%、ゴンゾウ11%。入門相手は初心者でも勝ち筋が掴め、次の相手は強化を集めてから挑む段階になっている。
- 無作為（ラケットと打球を無作為に決める）対ポポ: 勝率0%・得点平均3点・回転の星屑平均0.2個で、ライバル目標約800点に届かず黒字にならない。放置対ポポ: 勝率0%・0点・回転の星屑0.0個。放置対星球王: 勝率0%・0点・0.0個。放置と無作為では黒字にならない。
- 計測の過程で、相手のサーブが全て入らない不具合、ラリーが終わらない初期案、ドライブ型相手の返球がネットを越えるために長くなりすぎる問題、強化と道具の効きが大きすぎて初心者と最大強化の差が開きすぎる問題を直した。最終形が上表。

### 実プレイ通し（手段と限界）
- 実画面（監査プローブ390幅）: 対戦アリーナ→星屑卓球（説明文・ライバル目標約800点）→参加費100枚（所持150→50枚）→相手選択・永続強化画面（相手8人の癖と台、未解放表示、回転の星屑0個、強化6種の現在→次の数値と費用）→ポポと試合開始（HUDの得点・ラリー・サーブ・持ち帰り予定・音楽出、台とネットと相手とラケットと打球ボタン6種）→サーブを打って球の軌跡を確認→操作せず放置で0-7負け精算（0点・回転の星屑+0個・参加費の一部が戻りコイン合計50枚）→退出導線まで確認。放置で黒字にならない。検証環境の時間進行が速く、試合画面の確認はサーブ直後と放置進行中の2画面のみ。
- 勝ち・購入は出荷コードの本体クラス（Game）を直接駆動して確認: 勝利相当の付与（回転の星屑+8個・ポポ撃破・再戦学習1段・最速勝利62秒記録）→不足時の購入拒否（あと2個と表示）→負け相当の付与（+5個）→読みの星屑を8個で購入して1段・残り5個→保存の正規化で保持まで確認。転生保持は転生時の保持リストに回転の星屑まわり5項目が入っていることをコードで確認した（実機での転生通しは未確認）。
- 上手い/下手の通しはシミュレーションの選手モデル（上記）で代替し、実画面の勝ち精算と次相手の解放表示は未確認。390×590実寸はプローブが390×844固定のため未実測だが、選択・試合・精算画面は390幅で重なり0を目視し、横はみ出し0を監査で確認した。
- 手触り所見: 相手選択で癖と台と足の速さが読め、強化の数値が購入前に分かる。試合画面は台の色と名前、得点の透かし、ネットと球の影で高さが分かり、打球ボタンは大きく押しやすい。懸念: 相手の姿が得点表示と近く小さいこと、試合時間が平均40〜120秒と長めなこと。実機でのラケット移動と打球タイミングの気持ちよさ、回転の読みやすさ、BGMと打球音の聞こえ方は未確認。

### 不変条件・核心回帰
- 精算式・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種は未変更（卓球の得点換算は段ごとの倍率のみ新設し、道具効果は届く幅と相手の足の速さに表示と実装を一致させた）。稼ぎ額表示は出しておらず、コイン表示は既存の合計のみ。
- 本編・経済・スロット・レースのコードは未変更。静的確認: 1F基礎27枚（game.ts の 18×1.5=27 注記）、影狐55%（刻印基準の55%注記と実装）、星屑の祭壇30,000,000枚×7/段（altarCost）、メインスロット強化なし・777=600倍/★★★50倍/◆◆◆10倍/他4倍/空白10%（slot-logic.ts）、直ドリ対策なし（race.ts の廃止注記）、ハンドルアシストの語はclient/src内0件、チー牛・チーズ牛丼は0件、今回追加した表示文に指示語・英語表記なし（相手名・台名・説明文を目視と検索で確認）。
- 監査はverdict pass、390幅で横はみ出し0、コンソールエラーは監査ロックダウン由来のみ。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・打球音・得点音の聞こえ方、実プレイヤーでの勝率（シミュレーションは選手モデルの推定）、390×590実寸、実画面での勝ち精算と次相手の解放、転生後に永続強化が残ることの実機確認、回転の色と文字の読みやすさ、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない。

## 2026-12-21 狐の綱渡り単作水準作り直し（コース8本・風の星屑）

### 実装
- 実プレイ監査の指摘「放置でも進んでしまう」を解消: 旧版は自動で前進し続けたが、新版は「進む」長押し中だけ前進する。止まっていても風で傾きは育ち、開始直後の放置は数秒で落下して得点0・風の星屑0。進む／止まる／しゃがむ＋左右の傾き戻し（棒の慣性で押し戻しは少し遅れて効く）の判断が核。
- 物理は `client/src/rope-core.ts`（描画なし純シミュレーション、画面とクリア率計測が同じ出荷コードを駆動）: 倒立振子の傾き、うねる風、予告つき突風（方向と強さ表示）、予告つき鳥（しゃがめば回避、立っていると大きく押される）、綱の揺れ区間（赤く表示）、雨の滑り、星は傾きが小さいときに通過で取得、制限時間。得点は距離6点/m＋星50点＋クリア300点＋残り時間3点/秒、コース倍率つき、整数のみ。
- コース8本（星屑の綱60m→天空の綱160m）: 長さ・風・突風・揺れ区間・鳥・雨・空の色と条件文を描き分け。クリアで次が開き、同じコースのクリア回数ごとに条件が締まる（突風×1.16^回＋0.10×回、揺れ×1.11^回＋0.07×回、風×1.10^回、突風間隔×0.92^回、制限時間×0.97^回）。
- 持ち帰り資源「風の星屑」: クリアで5＋3×段階、星3個ごとに1個、全星クリアで+2、落下でも進んだ割合と星ぶん、放置は0。永続強化6種（棒の星屑=押し戻し最大+22%、足裏の星屑=揺れ最大-16%、風読みの星屑=突風予告0.80→1.70秒、速足の星屑=進む速さ最大+25%、しゃがみの星屑=しゃがみ中の揺れ最大-35%、収穫の星屑袋=持ち帰り+10%/段、価格×1.6/段・上限なし）は転生後も残り、購入画面で現在→次の具体数値を表示。道具バランス棒（揺れの増え方-6%/段・最大4段分）は表示どおり実装。
- 生成音BGM（段階で速くなる五音階、音楽切替あり、軽量は低音のみ、パフォーマンスと全体ミュートで無音）、突風予告・鳥の鳴き声・星・落下・クリアの効果音。パフォーマンスは白背景・平坦描画、軽量は星と雲を削減。稼ぎ額表示は出さず左上合計のみ。精算・参加費・全ベット二段確認・道具価格・広場レート・公開11種は不変。

### クリア率計測（出荷コード rope-core.ts、各条件400回）
- 条件: 最大強化=永続強化6種すべて15段、最大道具=power11、上手いプレイ模型=反応0.08秒・傾き知覚誤差0.015・予告でしゃがむ。模型は実プレイヤーより正確に傾きを読めるためクリア率は上限寄りの推定。
- 上手い＋最大強化＋最大道具のクリア率%（星屑/月見/岩山/滝/疾風/夕凪/星冠/天空）:
  - 初回: 100/100/100/100/98/97/95/47
  - 再挑戦1回: 100/100/100/89/53/49/20/2
  - 再挑戦2回: 100/100/99/28/5/4/0/0
  - 再挑戦3回: 100/100/73/2/0/0/0/0
  - 再挑戦5回: 100/76/3/0/0/0/0/0
  - 再挑戦8回: 70/0/0/0/0/0/0/0（全コース85%未満）
- 許容範囲と理由: 85%を超えるのは育ち切った状態での入門2コース（星屑の綱は再挑戦5回まで、月見の綱は再挑戦3回まで）と中盤コースの初回のみ。入門コースは初心者模型（反応0.20秒・誤差0.05・強化なし）で51%クリアできる柔らかさが必要で、初回から85%未満に締めると初心者の勝ち筋が消えるため、育ち切った勝利周回として許容する。再挑戦で条件が締まり、星屑の綱も8回目で70%、他は5回目までに76%以下へ落ちるので、確実に勝ち続ける周回は成立しない。
- 初心者模型・強化なし: 星屑の綱51%（中央値1095点、平均46m）、月見の綱1%。通常模型（反応0.13秒）・強化なし: 100/26/7%。通常＋中盤強化（5段・道具4）: 100/73/28%。無作為入力: 星屑の綱0%・中央値0点・風の星屑0.0個。放置: 星屑の綱・天空の綱とも0%・0m・0点・風の星屑0.0個。

### 実プレイ通しと手触り所見
- プローブ実画面（390幅）: 遊び広場→腕試し→狐の綱渡り→参加費100枚（所持150→50）→コース選択（8本、未開放表示、風の星屑0個、永続強化6種の現在→次の数値と価格）→星屑の綱開始（塔・綱・星・距離旗・傾きメーター・進む/しゃがむ/傾き戻しボタン）→放置で落下→精算「0m・星0個・得点0・参加費の一部が戻った・コイン合計50枚」。放置で黒字にならないことを実画面で確認。
- 持ち帰り・購入は出荷コードの Game クラスを直接駆動して確認: クリア付与+8個・星屑の綱クリア記録・再挑戦1回・最速42秒、風読みの星屑を8個で購入（予告0.80→0.94秒）、不足時は「あと10個」で拒否、放置付与は変化なし、セーブ正規化で保持。転生で残る一覧に風の星屑まわり5項目が入っていることはコード確認。
- 手触り所見: コース選択で条件（制限時間・突風の強さ・揺れ・鳥・揺れ区間・雨）と強化の現在→次が読める。渡る画面は星と距離旗で進み具合が分かり、止まっている状態の文言が次の操作を促す。懸念: 狐が小さく棒の傾きが主役に見える、入門コースでも放置落下が速く初心者が驚く可能性、1回の渡りは20〜60秒程度で長め。

### 不変条件・核心回帰
- 静的確認: 星屑の祭壇 30,000,000×7^段（altarCost）、影狐は刻印基準の55%（注記と実装箇所）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）、直ドリ対策なし（race.ts注記）、ハンドルアシスト・チー牛・チーズ牛丼の出現0件（client/src全域）。新規1Fクリア基礎27枚・頭突き表示=支払・まとめ買い見積=支払は今回触れた範囲外で、前スライスの確認から不変。新規表示文に指示語・英語表記なしを目視と検索で確認。

### 確認済み
- ビルド成功、監査pass、390幅で横はみ出し0、コース選択・渡る画面・放置落下・精算の実画面、クリア率表（模型推定）、持ち帰り付与・永続強化購入・不足拒否・セーブ正規化、核心回帰の静的確認。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・効果音の聞こえ方、実プレイヤーでのクリア率（シミュレーションは模型の推定）、390×590実寸、実画面でのクリア精算と次コース解放、転生後に永続強化が残ることの実機確認、突風予告と鳥の読みやすさ、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない。

## 2026-12-21 星屑釣り単作水準への展開（釣り場6か所・魚30種・潮の星屑）

### 実装
- 実プレイ監査で唯一の公開可だった星屑釣りの前提条件（魚種・釣り場・装備の展開）を実施。旧版（釣り場3か所を無作為に選び、魚6種、3匹で終了）を置き換えた。
- 釣り場6か所の段階制: 星屑の池→月影の川→蛍火の湖→潮騒の入り江→星冠の海→深淵の星海。1回5匹、合計得点が目標（540/580/620/660/700/740点）以上で釣り場達成となり次が開く。場所ごとに空・水の色、背景（木立／山／蛍／灯台／岩／水晶）、出現魚、合わせの猶予、魚の引きが違う。同じ釣り場の達成回数ごとに再戦学習が進み、合わせの猶予が狭く（×0.95/段・下限0.58倍）魚の引きが強くなる（+8%/段・上限1.75倍）。
- 魚30種（釣り場ごとに5種）: レア度5段階（よく見る／珍しい／貴重／大物／伝説）、引きの強さと粘り、逃げ方の癖6型（素直な引き・突進・横走り・潜行・跳躍・粘り）、前アタリの回数、体形7型（丸・細長・平・うなぎ・提灯・まぐろ・くじら）と色・模様・伝説の星印を描き分け。釣った魚は魚図鑑（種ごとの匹数・レア度・癖・説明、未捕獲は釣り場の手がかりのみ）に残り、転生しても消えない。
- 釣りの核: 投げる→待つ（前アタリの小さい沈みに合わせると逃げられる）→浮きが大きく沈んだ瞬間に合わせる→長押しと離しで糸の張りを適正幅に保ちながら巻き取る。突進・跳躍は予告表示つきで、予告中に緩めないと張りが跳ね上がる。張り満タンが猶予を超えると糸が切れ、緩み続けると針が外れ、20秒粘られると逃げられる。制限150秒。得点は魚の価値＋合わせの速さ（最大20点）＋張りの制御（最大20点）の整数のみ。
- 持ち帰り資源「潮の星屑」: 釣り場達成で5＋3×段階＋貴重以上の魚×2、未達成でも釣った魚ぶん、1匹も釣れなければ0。永続強化6種（合わせの星屑=猶予最大+0.22秒、糸の星屑=張りの増え方最大-18%・切れる猶予0.45→0.75秒、リールの星屑=巻き取り最大+20%、餌の星屑=珍しい魚最大+22%、網の星屑=緩めてよい時間1.10→2.00秒・適正幅±8、収穫の星屑袋=持ち帰り+10%/段、価格×1.6/段・上限なし）は転生後も残り、購入画面で現在→次の具体数値を表示。竿の道具の効きは強さ5で頭打ち（表示と実装を一致）で、最大強化・最大道具でも確実には釣れない。
- 生成音BGM（五音階・音楽切替あり、軽量は遅く小さく、パフォーマンスと全体ミュートで無音）と効果音（投げる水音・前アタリ・合わせの合図・釣り上げの音階・逃げ・糸切れ）。パフォーマンスは白背景・平坦描画で文字大きく、軽量は星と粒子を削減。稼ぎ額表示は出さず合計のみ。精算・参加費・全ベット二段確認・道具の価格と段階・広場レート（ライバル目標900点含む）・公開11種は不変。

### 勝率計測（出荷コード play.ts の魚抽選・戦闘ステップを直接駆動、各条件2000回）
- 選手模型: 初心者=反応平均0.42秒・前アタリに18%惑わされ、張り38〜86で反応遅れ0.22秒、予告を読まない。普通=反応0.30秒・前アタリ8%・張り45〜83・遅れ0.15秒・予告で緩める。上手い=反応0.21秒・前アタリ2%・張り52〜80・遅れ0.10秒・予告で緩める。ライバル勝率は普通ライバル（目標900点・レート1500相当のばらつき）に対する勝率。
- 初心者・強化なし・道具なしの釣り場達成率（池/川/湖/入り江/海/深淵）: 77/74/24/23/1/0%。最初の釣り場は平均645点・釣果4.5匹で、初心者が勝ち筋を掴める。普通・強化なし: 90/89/81/53/5/0%。普通＋中強化（5段・道具4）: 99/99/98/99/42/16%。
- 上手い＋最大強化（全6種15段）＋最大道具（強さ11）の釣り場達成率:
  - 初回: 100/100/100/100/100/72%
  - 再戦学習1段: 100/100/100/100/97/22%
  - 再戦学習2段: 100/100/100/100/68/18%
  - 再戦学習3段: 100/100/100/100/49/16%
  - 再戦学習5段: 100/100/100/100/47/16%
  - 再戦学習8段: 100/100/89/98/45/1%
- 同条件のライバル勝率: 初回47/64/80/79/86/54%、再戦学習1段49/64/82/81/79/12%、3段48/64/81/79/20/9%、8段44/62/45/65/19/0%。85%を超えるのは星冠の海の初回のみ（86%）で、再戦学習1段で79%へ落ちる。釣り場達成率が100%のまま残る入門〜中盤（池〜入り江）は、初心者が77%達成できる柔らかさと引き換えの育ち切った勝利周回として許容する。理由: 入門の釣り場を初回から85%未満に締めると初心者の勝ち筋が消えるため。ただし精算の勝敗はライバル勝率で決まり、入門〜中盤でも44〜82%に収まるので、確実に黒字になる周回は成立しない。深い釣り場ほど達成率もライバル勝率も再戦学習で崩れる。
- 放置（投げない／投げて合わせない）: 池・深淵とも達成0%・0点・潮の星屑0.0個。無作為（無作為な時刻に押して長押しと離しも無作為）: 池0%・平均7点・星屑0.1個、深淵（最大強化）0%・平均11点・星屑0.2個。放置と無作為では黒字にならない。
- 計測の過程で、得点尺度が高すぎてライバル勝率が100%になる案、引きが重すぎて強化なしでは3段階目以降ほぼ釣れない案、再戦学習の崖が急すぎる案を直した。最終形が上表。

### 実プレイ通しと手触り所見
- プローブ実画面（390幅）: 遊び広場→星屑釣り（説明文・ライバル目標約900点・参加費100枚、所持150→50枚）→釣り場選択と永続強化画面（潮の星屑0個、強化6種の現在→次の数値と価格、魚図鑑0/30種、星屑の池で釣るボタン）→釣り画面（対戦相手と目標730点、1匹目/5匹・得点0/目標540・残り150秒・音楽出、池の絵と狐と竿、投げるボタン）→投げて放置すると合わせを逃して2匹目へ進み得点0のまま（残り115秒表示まで確認）→やめる二段確認で退出。放置で黒字にならないことを実画面で確認。
- 持ち帰り・購入・図鑑は出荷コードの本体クラス（Game）を直接駆動して確認: 達成相当の付与（潮の星屑+12個・池の達成記録・再戦学習1段・図鑑に星屑フナ2匹と銀鱗アユ1匹、不正な魚の識別子は無視）→合わせの星屑を9個で購入して1段・残り3個→不足時の購入拒否→未達成相当の付与（+3個・図鑑に泥星ドジョウ追加、達成記録は増えない）→放置相当の付与は変化なし→保存の正規化で保持（不正な強化・釣り場・図鑑項目は除去、段階は6で頭打ち）。転生で残る一覧に潮の星屑まわり5項目が入っていることはコード確認。
- 手触り所見: 釣り場選択で目標点・出現魚・強化の現在→次が読め、釣り画面は狐と竿と浮きが大きく、残り時間と目標が常に見える。懸念: 選択画面は縦に長く開始ボタンまでスクロールが要ること、1回が最長150秒と長めなこと、ライバル目標900点に対して初心者の平均645点では精算で負けが続くこと（潮の星屑と図鑑と次の釣り場が進歩として残る）。390×590実寸はプローブが390×844固定のため未実測だが、390幅で重なり0・横はみ出し0を目視と監査で確認した。

### 不変条件・核心回帰
- 精算式・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種は未変更（釣りの道具効果は強さ5で頭打ちにし、表示文と実装を一致させた）。稼ぎ額表示は出しておらず、コイン表示は既存の合計のみ。
- 本編・経済・スロット・レースのコードは未変更。静的確認: 星屑の祭壇30,000,000枚×7^段（altarCost）、影狐は刻印基準の55%（注記と実装箇所）、メインスロット強化なし・777=600倍/★★★50倍/◆◆◆10倍/他4倍/空白10%（slot-logic.ts）、直ドリ対策なし（race.tsの廃止注記）、ハンドルアシスト・チー牛・チーズ牛丼の出現0件（client/src全域）。新規1Fクリア基礎27枚は今回触れた範囲外で、前スライスの確認から不変。今回追加した表示文に指示語・英語表記なし（魚名・釣り場名・説明文を目視と検索で確認。強化の段数表記は「段」に統一）。
- 監査はverdict pass、390幅で横はみ出し0、コンソールエラーは監査ロックダウン由来のみ。

### 確認済み
- ビルド成功、監査pass、390幅で横はみ出し0、釣り場選択・強化画面・釣り画面・放置で得点0のまま進むこと・退出二段確認の実画面、勝率表（模型推定）、持ち帰り付与・永続強化購入・不足拒否・図鑑記録・セーブ正規化、核心回帰の静的確認。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGM・効果音の聞こえ方、実プレイヤーでの勝率（シミュレーションは選手模型の推定）、390×590実寸、実画面での釣り上げ・達成精算と次の釣り場解放、転生後に永続強化と図鑑が残ることの実機確認、前アタリと本アタリの見分けやすさ、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない。

## 2026-12-21 最終監査前提の証拠集めと残件補完（新要素なし）

公開pushなし。セーブ削除なし。見つけた欠陥は表示文の英語表記のみ小さく修正（下記）。

### (1) DATA-PLAN.mdと直近11スライス証拠の照合
- 本追記前の総行数6084行。証拠節は全11種とも実在し、欠けはなかった（再測補完は不要）。
- 星屑防衛戦 5629-5651行（作り直し+2回目）、星屑ボクシング 5652-5711行（+監査是正）、星屑バッティング 5712-5770行（+監査是正）、星屑PK対決 5771-5808行、星屑剣戟 5809-5840行、星屑パット 5841-5871行、星屑ボス討伐 5872-5931行、星屑エアホッケー 5932-5970行、星屑卓球 5971-6010行、狐の綱渡り 6011-6045行、星屑釣り 6046-6084行。各節に実装内容・勝率/クリア率計測・実プレイ通し・不変条件/核心回帰・未確認を含む。

### (2) エリア別フレーム時間（同一条件）
- 条件: スタブcanvas/GLハーネスで出荷コード（Game.update+draw、stepRace+Race3D.render）を直接駆動。390x590・DPR1・hardwareConcurrency=4想定・普通設定・warmup120+600フレーム。JS時間のみで実ブラウザ合成/GPU/canvas実描画は含まない。最大値は共有CPUプリエンプション由来の単発スパイク（同一条件の再測で位置も大きさも変わる）であり、平均・p95・呼び出し数・面積を主証拠とする。
- 2階 工房待機 avg0.308 p95 0.485 max34.71 calls96/f blit91,662px/f／走行+跳躍 avg0.172 p95 0.409 calls129／アスレ走行 avg0.163 p95 0.160 calls80 blit47,940。
- 3階 工房待機 avg0.114 p95 0.194 max14.50 calls136 blit88,922／走行 avg0.075 p95 0.190 calls139／アスレ avg0.176 p95 0.207 calls81。
- 4階 工房待機 avg0.216 p95 0.276 max25.51 calls569 blit114,130 fill16,505／走行 avg0.218 p95 0.415 calls414／アスレ avg0.102 p95 0.114 calls85。4階工房だけ呼び出し数が突出し、内訳はdrawImage73/f・lineTo214/f・moveTo106/f・closePath103/f（小さなパス描画の集まり）。JS平均は0.22msで30FPS要因ではないが、実canvasのパス塗りコストは未測定のため支配候補として記録する。
- 5階 工房待機 avg0.119 p95 0.172 calls151／走行 avg0.143 p95 0.208 calls158／アスレ avg0.097 p95 0.112 calls82。
- 6階 工房待機 avg0.074 p95 0.188 calls87／走行 avg0.098 p95 0.203 calls96／アスレ avg0.098 p95 0.178 calls80。
- 探索の野 待機 avg0.114 p95 0.226 calls118 blit125,553／走行 avg0.103 p95 0.202 calls208。
- 決闘（強い機械相手・発砲あり） avg0.430 p95 0.620 max30.97 calls385 blit54,566 getImageData57回/600f。全エリア中JS平均は最大だが0.43msで、33ms予算の約1.3%。
- 集いの広間（参考） 待機 avg0.137 p95 0.224 calls145 blit158,159／走行 avg0.125 p95 0.198 calls236。
- 星屑グランプリ（8人・ドリフト入力） 普通 total avg0.273 p95 0.267 max44.49（step avg0.046／renderJS avg0.227、draw56.6/f・verts220,265/f・GL呼び出し655/f）。軽量 avg0.157 p95 0.166 verts114,501/f。パフォーマンス avg0.140 p95 0.098 verts28,649/f。実GPU時間は未測定。
- ギャンブルホール・遊び広場はDOM画面で、数値フレーム時間はプローブに計測手段がなく未測定。実画面のFPS表示はホール45FPS（入場直後）を確認。普通以下はperf-lightでCSSアニメーション・影・遷移が無効、画面外の台はcontent-visibility対象（既存対策、未変更）。
- 支配要因: 全エリア共通で毎フレーム全面clearRect 230,100px/f（390x590全面）が面積最大。次点はblit面積（広間158k・探索126k・4階工房114k px/f）。JS平均は全エリア0.05-0.43msで、普通設定で30FPSを切るJS要因は見つからなかったため修正は行っていない。きれいMAXの解像度・画面外カリング・静的層キャッシュは未変更。単発max（14-45ms）は共有CPU上の測定ノイズで、同一呼び出しでも再測ごとに変わるため実機スパイクの証拠にはならない。

### (3) 代表画面の重なり確認（390幅代替）
- プローブの表示寸法は固定（390x844相当、監査モバイル390x758）で390x590ちょうどは取れないため、390幅で代替した旨を明記する。390x590実寸は未確認のまま。
- 確認画面（390幅、clipped/unreachable/text問題いずれも0、監査mobile_overflow_px=0）: タイトル、工房（塔へ入る直後、HUD・目標・ブロック列・タッチキー）、ギャンブルホール（台一覧）、遊び広場（入口・分類・11種タイル）、決闘ロビー（地図選択）、レース選択（説明・グランプリ/TA）。集いの広間は工房と同一画面系のため工房画面で代替。
- 目視所見: 工房画面でミニマップが「入口」看板の右端にわずかに重なる（既存、操作や文字の判読には影響なし）。他画面に重なり・はみ出し・切り捨てなし。

### (4) 核心回帰（実駆動）
- 新規1階: 初期150枚、ジグザグ経路ボットで1周5.73秒、150->212枚（基礎27枚=clearBase(1)、刻印基礎18枚、初回+時間ボーナス込み）。1階クリアは技取得が条件の既存仕様どおり。
- 頭突き: 報酬の刻印の表示「120枚・頭で叩くとLv1になる」=支払い120枚、Lv0->1。
- まとめ買い（影狐ブロック）: x10 見積8,623,600枚=支払い同額。買えるだけ（所持1兆枚）22体・見積444,740,720,200枚=支払い同額。x100は所持1兆枚では見積約1.9e42枚で正しく拒否、所持1e50枚では100体購入成立し、見積log10 42.278469と支払い後の所持log10が見積どおり一致。
- 影狐: 1周持ち帰り10枚（刻印基礎18枚の55%=9.9丸め）、10体・1周8秒で表示レート750枚/分、実時間60秒の精算も750枚で一致。
- 星屑の祭壇: altarCost(0)=30,000,000枚・altarCost(1)=210,000,000枚（x7）、donateAltar実駆動で支払い30,000,000枚・Lv0->1。
- メインスロット: 7=600倍/重み3.6、★=50倍/14.4、◆=10倍/14.4、●▲■✦=4倍/14.4、空白10、合計100。20万回抽選の実測も7約4.1%・他約14%・空白約10.1%。盤面判定も777=600・★★★=50・◆◆◆=10・●●●=4・空白=0。強化なし（配当表どおり、台画面表示でも確認）。
- 星屑グランプリ: 直ドリ対策は廃止コメントのみで対策コードなし、ハンドルアシスト/steerAssist系の語は0件。
- チー牛/チーズ牛丼/特盛: client/src内0件。指示語（これ/それ/あれ/ここ/そこ/この/その/あの）: 表示文字列内0件。
- 英語表記: 走査で残った表示文の英字はキー名（Shift/Tab/Space/W/A/D等）・Google・Lv/FPS/CPU/BGM/TA等の既存略記のみ。本スライスで音ON/OFF->音あり/音なし、技・能力・滑空のON/OFF->入/切、Enterキー->エンターキーへ日本語化した（App.tsx・gamble-hall-ui.tsx、表示文字列のみ）。

### 確認済み
- 上記(1)-(4)の数値・行範囲・実画面。監査verdict pass、390幅横はみ出し0、コンソールエラーは監査ロックダウン由来（外部フォント・/auth/status）のみ。

### 未確認
- Intel N100実機FPS（普通30FPS以上・60FPS接近）・入力体感・ドパ、実2台オンライン、BGM/効果音の聞こえ方、390x590ちょうどの実寸、実GPU時間（レース・canvas実描画）、ギャンブル/遊び広場の数値フレーム時間、4階工房パス描画の実canvasコスト。公開pushはしていない（最後にまとめて）。

## 2026-12-21 ミニゲーム共通の見た目脱・図形感＋勝ち通し証拠補完（Gemini再判定条件）

公開pushなし（最後にまとめて公開）。セーブ削除なし。精算（放置0倍・負け上限0.92倍・引き分け上限0.98倍）・参加費・全ベット二段確認・道具価格・広場レート・公開11種は不変。勝率帯は数値・確率・相手・得点式を一切変えていないため不変（下記通し確認は既存式の駆動のみ）。

### 変更内容（共通の舞台仕上げ層）
- 新規 `client/src/mini-stage.ts`: 公開11種共通の仕上げ層。`stageFinish`（上からの柔らかい光の帯・四隅を沈める陰影・漂う星屑・地面の影帯・種目色の二重枠と四隅の菱形）、`stageShadow`（体・球・マレット下の接地影）、`stageHitRing`（命中/成功の拡がる輪と火花）。画像は使わず canvas のパス描画のみで、AIっぽい画像は入れていない。
- 適用先11種すべて: 星屑防衛戦・星屑ボス討伐・星屑剣戟アリーナ（pve-ui.tsx の各描画末尾、剣戟は双方に接地影）、星屑エアホッケー・星屑バッティング・星屑PK対決・星屑ボクシング（versus-games-ui.tsx の各描画末尾。命中輪は共通の得点表示発生点に配線し、エアホッケーはマレットとパックに接地影）、星屑卓球（extra-games-ui.tsx）、狐の綱渡り（new-games-ui.tsx、狐に接地影）、星屑釣り・星屑パット（play-ui.tsx）。
- 共通の見た目統制（theme.css）: 対戦・討伐・卓球・綱渡りの状態帯に照らされた帯の質感（`.mini-hud`）、文言が変わるたび弾む案内行（`.mini-msg`）、広場内の画面枠の影（`.mini-canvas-frame`）、精算画面を結果舞台として金枠・暖色の階調にし、参加費より多く戻ったときだけ光の筋を出す（`.mini-result` / `.mini-result-win`）。
- 軽量・パフォーマンスは軽いまま: パフォーマンスでは仕上げ層は一切描かず（白背景・平たい図形・大きい文字のまま）、軽量は枠と影帯の安い塗りだけ（階調・星屑・光の帯なし）。CSS の動きと影は既存の perf-light が一括で止める。きれいMAXの解像度は変更していない（既存の画面内側を塗るだけ）。

### 勝ち→精算→次解放の通し確認（実入力相当の駆動）
手段: 出荷コードを直接駆動する検証スクリプト（play.ts の得点・持ち帰り式、pong-core / rope-core の実シミュレーション、game.ts の Game 本体の参加費支払い・報酬付与・各 grant/解放記録、play-ui の精算式の写しで倍率計算）。参加費100枚・所持100,000枚から開始し、精算後の所持と解放記録（bestTier）を確認した。
- 精算の土台: 放置（0点）0倍、僅差負けでも上限0.92倍以下（実測0.8477倍）、引き分け上限0.98倍（実測0.9800倍）、勝ちは参加費超え（実測1.372倍）。
- 星屑パット: 巡り1（目標8打）を7打（2・2・3打、得点式どおり610点）で達成→精算で所持100,000→100,021枚→芝の星屑+10個・巡り1達成記録で次巡り解放。打たなければ持ち帰り0個。
- 星屑ボス討伐: ボス1撃破相当（bossScore式で1,308点）→精算100,000→100,079枚→討伐の星屑+10個・ボス1撃破記録で次ボス解放。動かなければ0点・0個。
- 狐の綱渡り: 実シミュレーションを傾き戻し・突風と鳥の予告でしゃがむ入力で駆動し、コース1を26.3秒・星6個・1,104点で完走→精算1.539倍で100,000→100,054枚→コース1クリア記録で次コース解放。放置は落下して0点。
- 星屑釣り: 実戦闘ステップを張り制御入力で駆動し、星屑の池で5匹全て釣り上げ805点（目標540点で釣り場達成）→潮の星屑+10個・魚図鑑4種記録・釣り場1達成記録で次の釣り場解放。精算はライバル目標900点に対して0.680倍で、釣り場達成とライバル精算が別判定である既存設計どおり（初心者平均645点の既存記録と整合）。釣れなければ持ち帰り0個。
- 星屑剣戟アリーナ: 剣士1撃破相当（得点式どおり通常の勝ち746点）→剣の星屑+10個・剣士1撃破記録で次剣士解放。精算はライバル目標900点に対して通常の勝ちでは参加費未満、上手い勝ち（反撃14回・完璧な受け8回・残り体力110で946点）では参加費超えになる既存設計どおり（既存記録の普通中央値870点・上手い979点と整合）。放置は持ち帰り0個。
- 星屑エアホッケー: 5-2勝利相当（得点式どおり1,420点）→精算100,000→100,096枚→氷の星屑+10個・相手1撃破記録で次相手解放。放置は持ち帰り0個。
- 星屑卓球: 実シミュレーションをラケット追従・コース打ち分け入力で駆動し、相手1に7-2で勝利（最長ラリー9、得点式どおり1,059点）→精算100,000→100,066枚→回転の星屑+9個・相手1撃破記録で次相手解放。
- 星屑防衛戦: 魔王波は第5波（開幕構成）と第10波以降の5波ごと（wave % 5 === 0 で魔王を編成に挿入、第6波以降は戦線が切り替わり敵数・間隔が締まる）をコードで確認。第7波まで守った相当の持ち帰り（守護の星屑+40個・最深記録7波）→永続強化の購入ループ（城壁8個→威力10個→城壁13個で各段上昇、不足時は購入拒否）まで本体駆動で確認。
- 通し確認で見つかった不具合: なし（剣戟・釣りで「種目の勝ちでも精算が参加費未満になる」場面は、ライバル精算が別判定の既存設計で、既存の勝率・得点記録と整合するため不具合として扱わない。数値変更はしていない）。

### 核心回帰
- 公開11種は defense/boss/slash/airhockey/baseball/soccerpk/boxing/pong/fishing/golf/tightrope の11種で不変。
- メインスロット: 777=600倍・★★★50倍・◆◆◆10倍・他4倍・空白10%（重み3.6/14.4×6/10、合計100）を slot-logic.ts の実値と盤面判定で確認。強化なしの配当表は未変更。
- 星屑の祭壇3,000万枚×7/Lv、影狐は刻印基準の55%（game.ts の実装箇所と注記）、新規1階基礎27枚・頭突き表示=支払い・まとめ買い見積=支払いは本編コード未変更のため直前スライスの実駆動記録から不変。
- 直ドリ対策なし（race.ts の廃止注記のみ）、ハンドルアシスト・チー牛・チーズ牛丼の語は client/src 内0件。今回追加した表示文はなく、ゲーム内文に指示語・英語表記を新たに残していない。

### 実画面確認（390幅）
- 監査プローブ390幅: 遊び広場（入口・分類・11種タイル、重なり・横はみ出し0）→星屑釣り開始（参加費100枚、所持150→50枚）→釣り場選択・永続強化画面→釣り画面（光の帯・二重枠・陰影・星屑の仕上げ層が乗り、狐と竿と浮きが読み取れる）→やめる二段確認で退出。監査は verdict pass、mobile_overflow_px=0、コンソールエラーは監査ロックダウン由来（外部フォント・/auth/status）のみ。
- 390×590ちょうどはプローブ寸法が固定のため未実測で、390幅確認とは分けて未確認に置く。

### 変更ファイル一覧
- 新規: client/src/mini-stage.ts
- 変更: client/src/theme.css、client/src/play-ui.tsx、client/src/versus-games-ui.tsx、client/src/pve-ui.tsx、client/src/extra-games-ui.tsx、client/src/new-games-ui.tsx、DATA-PLAN.md（本追記）
- 本編・経済・スロット・レース・精算・参加費・道具価格・広場レートのコードは未変更。

### 確認済み
- 共通仕上げ層の11種適用（コード配線と釣り実画面）、軽量・パフォーマンス分岐、7種の勝ち→精算→次解放（実シミュレーション2種＋得点式と本体駆動5種）、防衛戦の魔王波・第6波以降の編成と永続強化購入ループ、精算上限、核心回帰の静的・実値確認、390幅で重なり・横はみ出し0、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、390×590実寸、実画面での各ゲームの勝ち通し（勝ちは実シミュレーションと本体駆動で担保し、実画面は釣りの開始から退出まで）、軽量・パフォーマンス・きれいMAX各設定での実画面の見え方、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

## 2026-12-21 ギャンブルホールと遊び広場のフレーム時間数値化と支配要因修正

公開pushなし（最後にまとめて公開）。セーブ削除なし。メインスロット配当（600/50/10/4倍・空白10%・強化なし）、オートの速さ（メインは遅め・他台は速め）、演出をオートで切らないこと、精算・参加費・全ベット二段確認は不変。軽量・パフォーマンスは軽いまま、きれいMAXの解像度は不変（ぼかし演出もきれいMAXでは残す）。

### 測定条件
- 他エリアの既存測定と同じJS時間のみの条件で、実ブラウザ合成・GPU・canvas実描画は含まない。画面の描画費用は出荷コンポーネントをサーバー描画（renderToString）で300回描く平均・p95・最大で測り、シミュレーションと仕上げ層は出荷コードを直接駆動して600回測った。最大値は共有CPUの単発スパイクを含むため平均・p95を主証拠とする。390×590・DPR1想定の表示寸法は描画費用の節点数に換算して併記する。
- 塔側はホール・広場を開いている間は一時停止し、状態通知も160ms間隔に間引かれていることをコードで確認した（背後の塔が毎フレーム描き続けることはない）。

### 測定数値（修正前後で同条件、2回測って同水準）
- ギャンブルホール台一覧（普通）: 平均2.55〜2.74ms、p95 3.78〜4.30ms、最大は単発スパイク（約61〜63ms、再測で位置が変わる測定ノイズ）。描画節点は約579。きれいMAX平均1.29〜1.36ms、パフォーマンス平均1.08〜1.21ms。
- 遊び広場入口一覧（普通）: 平均2.31〜2.34ms、p95 3.59〜3.74ms、最大は単発スパイク（約47〜50ms）。節点は約484。パフォーマンス平均1.55〜1.59ms。
- ミニゲーム実行中のシミュレーション1歩（1/60秒）: 卓球平均0.002ms・p95 0.003ms、綱渡り平均0.003ms・p95 0.006ms。共通仕上げ層は普通で平均0.010〜0.015ms（描画命令約120回/画面）、軽量0.001ms（約6回）、パフォーマンス0.001ms（描かない）。状態帯の更新は各ゲーム150〜200ms間隔に間引かれている。
- メインスロット1回転の抽選・惜しい配列・リーチ判定・配当判定: 平均0.19〜0.20ms、p95 0.51〜0.54ms（回転開始時に1回だけ）。
- 判定: 普通設定で平均・p95とも33ms予算（30FPS）の1割前後で、JS要因で30FPSを切る画面はなかった。ただし下記2件が毎フレーム費用の支配要因で、弱い端末では描画・合成と重なって効くため直した。

### 特定した支配要因と修正
- 大当たり数値の数え上げがアニメーションフレームごとに状態更新し、ホール全体（約579節点）を表示更新率で最長1.7秒再描画していた。表示更新を約33ms間隔（毎秒約30段）に間引き、演出の長さ・緩急・最終値は不変にした。再描画回数は表示更新率60Hz想定で約半分になる。
- リールの動きぼかし（filter のぼかしアニメーション）が回転中、絵柄帯全体を毎フレーム再描画していた。きれいMAX以外ではぼかしなしの帯移動だけにし、きれいMAXではぼかしを残した。回転時間・停止順・リーチ演出・オート間隔は不変。
- 遊び広場側は入口一覧が静的で、ミニゲーム実行中もシミュレーションと仕上げ層が上記のとおり軽く、状態帯更新も間引かれているため、直す支配要因はなかった（コード変更なし）。

### 核心回帰・実画面確認
- メインスロット配当表・空白10%・強化なしは未変更（実画面の配当表表示でも確認）。精算・参加費・全ベット二段確認のコードは未変更。
- 本編コード未変更のため、新規1階基礎27枚・頭突き表示=支払い・まとめ買い見積=支払い・影狐55%・星屑の祭壇3,000万枚×7/Lvは直前スライスの実駆動記録から不変。直ドリ対策なし、ハンドルアシスト・チー牛・チーズ牛丼の語は client/src 内0件。今回追加した表示文はなく、指示語・英語表記を新たに残していない。
- 監査プローブ390幅: ギャンブルホール台一覧→メインスロット着席→回す（所持150→148.5枚、所持の1%ベット、はずれ表示と精算を確認）まで重なり・横はみ出し0。監査は verdict pass、mobile_overflow_px=0、コンソールエラーは監査ロックダウン由来のみ。
- 390×590ちょうどはプローブ寸法が固定のため未実測で、390幅確認とは分けて未確認に置く。

### 変更ファイル一覧
- 変更: client/src/gamble-hall-ui.tsx（数え上げ更新の間引き、リールへきれいMAX判定を渡す）、client/src/reel.tsx（きれいMAX以外でぼかしなし）、DATA-PLAN.md（本追記）
- 遊び広場・本編・経済・精算・参加費のコードは未変更。

### 確認済み
- ホール台一覧・広場入口一覧の描画費用、ミニゲームのシミュレーションと仕上げ層の費用、スロット1回転の判定費用（いずれも平均・p95・最大）、支配要因2件の修正、390幅で重なり・横はみ出し0、回転から精算までの実画面、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、実ブラウザの合成・GPU時間（リールぼかし再描画の実費用を含む）、390×590実寸、オート中・大当たり演出中の実画面の滑らかさ（費用の内訳は上記測定とコード確認で担保）。公開pushはしていない（最後にまとめて）。

## 2026-12-21 星屑防衛戦の単作水準条件スライス（10波の壁・無双・通し確認）

公開pushなし（最後にまとめて公開）。セーブ削除・費用発生操作なし。精算・参加費・全ベット二段確認・道具・広場レート・公開11種は不変。

### 変更内容
- 難易度曲線（client/src/pve-ui.tsx 防衛戦のみ）: 第6〜15波の壁を緩めた。戦線ごとの敵体力倍率 1.45→1.34/戦線、第6波以降の波成長 0.16→0.11/波（第1〜5波は従来どおり）、魔王の再来倍率 1.35→1.28/回、突破ダメージの戦線加算 +20%→+15%/戦線。
- 無双の瞬間「星屑の奔流」: 2.2秒の間に10体倒すと画面の敵全てへ武器威力×3（魔王は1/4）の奔流が走り、金の輪・「星屑の奔流！」表示・音で画面が片付く。奔流の撃破は得点0・連鎖延長なしのため精算の上限は不変。連鎖数はHUDに「連鎖 n/10」で表示（3以上）。放置では援護射撃がタップ後5秒で止まり撃破自体が出ないため奔流は起きない。
- 終盤の壁: 第16波以降は追加で敵体力×1.45/戦線、波間強化は威力強化が合計×6到達で候補から外れ、城壁強化は城上限+300到達で候補から外れる（既存の上限候補除外と同じ形）。最大強化でも必ず落ち、守護の星屑の1回持ち帰りが青天井にならない。
- 見た目: 共通仕上げ層（stageFinish）の上に防衛戦固有の描き分けを追加。城は石積みの目地・胸壁・門のアーチ・星の紋章・松明の炎（軽量では炎なし）。敵種は通常=角と腹と牙、速い=耳と速度線、硬い=肩当てと赤いバイザー、分裂/子=各々に顔と光沢、射手=頭巾と矢筒、癒し役=ローブと杖と光輪、魔王=角・マント・鎧の筋・脈打つ核・瞳。接地影・行軍の上下動・上からの階調（階調と発光は軽量・パフォーマンスでは省略、パフォーマンスは従来どおり白背景・平たい図形・大きい文字、ラベルはパフォーマンスで全種表示）。AIっぽい画像は入れていない。きれいMAXの解像度は不変。
- 説明文: 遊び広場の説明と戦闘画面の案内に奔流の条件を追記。指示語・英語表記は追加していない（防衛戦の表示文に「その・この・これ・それ」0件をgrepで確認）。

### 到達波分布（数値）
手段: 出荷コードの戦闘ステップ（出現・移動・蛇行・射手の砲撃・癒し役の回復・魔王の召喚と加速・援護射撃・タップ2.4倍・追尾上限・分裂・突破・波間強化3択・守護の星屑式）を写したシミュレーション各条件100回。操作モデルは前回記録（初期・上手い 中央値第5波・947点、永続強化全8 中央値第10波）に合わせ、タップ0.3秒間隔・命中88%・癒し役優先・強化は無作為の「上手い」、タップ0.6秒・命中70%・最前列狙い・強化無作為の「初心者」。前回シミュレーションの操作モデル詳細は記録に残っていないため、同一モデルでの変更前後比較を主証拠とする。
- 変更前: 初期・初心者 守り切り p10第3波/中央値第4波/p90第5波、得点中央値652。初期・上手い 中央値第5波・得点974。永続強化全Lv8・上手い p10第6波/中央値第15波/p90第39波/最大第41波（上限到達で未決着あり）、守護の星屑中央値198個。最大（光刃ブーメラン・道具強さ11・永続強化全Lv10）・上手い 中央値第41波（上限到達、負けがほぼ消える）、守護の星屑中央値1152個。初期・無作為 中央値第5波・得点872。初期・放置 得点中央値26・守護の星屑0個。
- 変更後: 初期・初心者 p10第3波/中央値第4波/p90第5波、得点中央値667、奔流4.2回/戦。初期・上手い 中央値第6波・得点1057、奔流9.3回/戦。永続強化全Lv8・上手い p10第8波/中央値第20波/p90第25波/最大第30波、守護の星屑中央値309個、奔流32.9回/戦・奔流撃破20.1体/戦。最大・上手い p10第20波/中央値第26波/p90第35波/最大第36波（全戦決着、負ける可能性が戻った）、守護の星屑中央値530個、奔流69.0回/戦・奔流撃破56.3体/戦。最大・初心者 中央値第21波。初期・無作為 中央値第5波・得点883。初期・放置 得点中央値26・守護の星屑0個、最大・放置 得点中央値151。
- 精算換算（出荷式 playMatchRewardMult＋広場の上限・ボーナス合成、ライバル900点）: 放置26点=0.0006倍、無作為中央値883点=0.693倍、初心者中央値667点=0.396倍で黒字にならない。上手い中央値1057点=1.393倍、最大中央値1037点（道具11）=1.435倍、引き分け900点（道具11）=0.98倍上限どおり。

### 通し確認（操作履歴と結果）
- 駆動確認（シミュレーション通し、新曲線）: 初期・上手いの1戦は第1波 城100/100・10体・98点→第5波魔王を守り切り76体・873点→第6波（凍てつく峠）105体・1036点→第10波魔王217体・1269点→第14波まで守り第15波で陥落、359体撃破・1300点・守護の星屑+93個・奔流22回。最大・上手いの1戦は第5波魔王686点→第10波魔王1006点→第20波魔王で城339まで削られ→第31波まで守り第32波で陥落、1036体撃破・1033点・守護の星屑+714個・奔流84回。
- 駆動確認（出荷コード本体、bunでGame本体とplay.ts式を直接駆動、DOMはスタブ）: 所持100,000枚・守護の星屑0個から開始→第7波まで守った相当の付与 grantDefenseRun(32, 7) で守護の星屑32個・最高記録第7波→購入 城壁8個でLv1（残24）→威力10個でLv1（残14）→城壁13個でLv2（残1）→凍結9個・援護10個・修復9個・収穫12個・城壁20個はいずれも不足で購入拒否（残1のまま）→次戦へ反映する実値 城上限+24・威力倍率1.072・援護45%・凍結0秒・修復0・収穫1.00倍→転生実行でコイン100,000→0、守護の星屑1個・強化{城壁2, 威力1}・最高記録第7波・転生回数1で保持を確認。
- 実画面確認（監査プローブ390幅、代替寸法390×844。390×590ちょうどはプローブ寸法固定のため未実測）: タイトル→遊び広場（11種タイル、重なり・横はみ出し0）→星屑防衛戦タブ（奔流の説明文表示）→参加費100枚で開始（所持150→50枚）→武器選択画面で永続強化パネル（修復隊・収穫の星屑Lv0と正確なコスト表示）→戦い開始→第1波HUD（星屑城100/100・残り敵10・参加費100枚）と城の描き分け（胸壁・松明・門・星の紋章）→第1波を守り切り強化3択（城/連/爆）→疾風の引き金を選んで第2波→星屑城陥落で精算（0点・守護の星屑+0個・最高記録第1波まで更新・参加費100枚に対して戻り0枚・コイン合計50枚・レート1500→1484）。プローブの中心タップは間隔が不安定で撃破0のまま突破で波が進んだため、実画面での撃破・連鎖・奔流の発生は未確認として分け、撃破と奔流は上記駆動確認で担保する。監査は verdict pass、mobile_overflow_px=0、コンソールエラーは監査ロックダウン由来のみ。

### 核心回帰・不変条件
- 変更ファイルは client/src/pve-ui.tsx（防衛戦）と client/src/play.ts（防衛戦の説明文1文）のみ。本編・経済・スロット・レース・精算・参加費・全ベット二段確認・道具・広場レートのコードは未変更のため、新規1F基礎27枚・頭突き表示=支払い・まとめ買い見積=支払い・影狐55%は直前スライスの実駆動記録から不変。
- 静的確認: 星屑の祭壇 30,000,000枚×7/Lv（altarCost）、メインスロット 777=600倍・★★★50倍・◆◆◆10倍・他4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10）、直ドリ対策なし（race.tsの廃止注記のみ）、ハンドルアシスト・チー牛・チーズ牛丼の語は client/src 内0件、公開11種は defense/boss/slash/airhockey/baseball/soccerpk/boxing/pong/fishing/golf/tightrope で不変（本体駆動でも確認）。

### 確認済み
- 難易度曲線の再調整と到達波分布（変更前後・各100回）、奔流の発生頻度が強化で増えること、最大でも必ず落ちること、放置・無作為で黒字にならないこと（精算換算つき）、魔王波（第5・10・20波）と第6波以降の戦線進行の通し記録、守護の星屑の獲得→購入→不足時拒否→次戦反映値→転生後保持の本体駆動、390幅実画面（広場→防衛戦→参加費→永続強化パネル→戦闘→強化3択→陥落精算まで重なり・横はみ出し0）、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、BGMの聞こえ方、実画面での撃破・連鎖・奔流の発生と魔王波の実画面通し（駆動確認で代替）、390×590実寸、軽量・パフォーマンス・きれいMAX各設定での実画面の見え方（分岐はコードで確認）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

## 2026-12-21 星屑剣戟アリーナ単作水準条件スライス（描き分け・勝ち抜き挑戦・真剣勝負）

公開pushなし（最後にまとめて公開）。セーブ削除・費用発生操作なし。精算・参加費・全ベット二段確認・道具・広場レート・公開11種は不変。

### 変更内容
- 剣戟固有の描き分け（client/src/pve-ui.tsx の SlashInner 描画を全面差し替え）: 剣士8人ごとに姿勢の傾き・刃の長さと太さと反り・衣装の柄（無地/縦縞/水玉/山形/青海波）・髪型・袖の広さ・二刀（ツバサ/ライカ）・鞘（タテハ/カゲロウ/ホシカゲ/星剣王）・尻尾・目の形を変え、名前札を読む前に8人が見分けられる形にした。袴の脚は歩行で踏み替え、帯の結びと紐・鉢巻の垂れ・リボン・マフラーは揺れ、呼吸の上下動と構えごとの重心（居合/払い斬は沈み、重斬は反り、突きは踏み込む）を持つ。得意技ごとに構えの姿が違い（居合は鞘に手を添えて低く、重斬は頭上、払い斬は低く引き、二連斬は二刀を交差、剣気波は振りかぶり）、刃は補間で振り抜かれ、斬撃の軌跡は芯と残像の帯で出る。受けは受け止めた位置に光の弧、命中は輪と粒子と数値、反撃と完璧な受け/回避は短い間（ヒットストップ）と画面の揺れ、回避は残像、構えは刃先の煌めきと頭上の輪（満ちると赤くなる）で読める。舞台は8つとも固有化した（道場=障子と掛け軸と畳、竹林=光の筋と笹の葉、石庭=岩と灯籠と砂紋、城門=大扉と旗と灯籠、霧の橋=欄干と水面と流れる霧、夕焼けの丘=夕日と草と鳥居、神社=鳥居としめ縄と灯籠、天守=重なる屋根と大きな月と旗）。共通仕上げ層（stageFinish/stageShadow/stageHitRing）はそのまま配線。軽量は階調・柄・粒子・残像の2枚目を省略し、パフォーマンスは白背景に平たい姿（刃の長さ・装飾の違いは残す）と大きい文字のみで揺れ・間・輪なし。きれいMAXの解像度は不変。AIっぽい画像は入れていない。
- ボリューム/モード展開: 戦い方を3種にした。一騎打ち（従来）、勝ち抜き挑戦（参加費1回で選んだ剣士から8人目まで連続対戦。体力は引き継いで勝つたび3割回復し、勝つたびに「次の剣士へ進む/ここで切り上げる」を選べる。負け・引き分けで終了。得点は勝った試合の平均+連勝の上乗せ最大135点で、負けた試合は半分の重みで混ざるため続けるほど精算が下がることもある。剣の星屑は各試合分+連勝ボーナス（2連勝+2、3連勝+6、8連勝+56）。倒した剣士は全員再戦学習+1）、真剣勝負（一度勝った相手限定。再戦学習を1段階多く積んだ状態で挑んでくる。剣の星屑1.5倍、得点は1.1で割って正規化し精算期待値が一騎打ちを超えない）。記録は勝ち抜き最高連勝と真剣勝負の最高撃破を新設し、相手選択画面に表示。保存は slashStreakBest/slashShinBestTier で正規化・転生保持リスト・HUD配線まで実装。
- 不具合修正: ハジメ/ゴウテツ/カゲロウ/ホシカゲの足さばき速度が1.05〜1.32（px/秒として実質静止）だった値を150/118/165/174へ是正し、8人とも間合いを詰める・離れる足運びが働くようにした。

### 勝率・精算の計測（出荷コードの数値・確率を写したシミュレーション、各条件800試合/800回）
条件: 最大強化=永続強化6種Lv15、最大道具=power11・武器ボーナス上限、上手い=構えの長さで決まる読み（星剣王相手で防御成功約7割）・防御時刻誤差σ90ms・反撃主軸。相手の体力/一太刀/構え/受け/誘い/返し/得意技倍率/再戦学習定数/傷の上限/気力消費/得点式/星屑式は出荷コードと同じ。位置取りは間合いを保つ前提の抽象化で実プレイヤーの勝率そのものではない。校正: 上手い・強化なし対ハジメ初戦は勝率100%・得点中央値989点で前回記録（100%・979点）と一致。初心者・普通は本モデルでは前回記録より辛めに出る（普通46%・619点）ため、低技能側の絶対値は保守側の推定として扱う。
- 最大構成・上手い一騎打ちの勝率（再戦Lv0/1/2/3/5）: ハジメ100/100/100/100/47%、ツバサ100/100/100/93/13%、ゴウテツ100/100/86/43/2%、タテハ100/98/90/50/3%、カゲロウ100/100/91/57/3%、ライカ100/96/82/33/0%、ホシカゲ100/76/50/6/0%、星剣王61/22/5/3/0%。同格の挑戦（星剣王初戦61%、ホシカゲ再戦Lv1で76%、全剣士再戦Lv3以降は大半が85%未満、Lv5では全員47%以下）は85%未満帯にある。
- 育ち切った勝利周回として許容する範囲と理由: 最大構成で下位剣士の初戦〜再戦Lv2が94〜100%になる範囲は許容する。理由は3つ。(1) ここを初戦から85%未満にすると、強化なしの初戦（前回記録で初心者49%・普通85%）が窮屈になるか、強化が有利にならないゴムバンド調整になる。(2) 同じ相手を狩り続ける確実な勝ちは再戦学習で必ず崩れる（上表Lv3〜5、勝ち抜き繰り返しでも下記）。(3) 精算は時間あたりで一騎打ちを超えず（下記）、広場レートが上がるほどライバル目標が上がって引き戻される。
- 真剣勝負（最大構成・上手い）: ハジメ勝率100%・精算平均1.13倍・星屑平均17.5個（通常1.18倍・11.4個）、タテハ98%・1.21倍・31.0個（通常1.30倍・21.0個）、ホシカゲ76%・1.21倍・37.1個（通常1.46倍・30.1個）、星剣王22%・1.02倍・18.5個（通常1.31倍・23.1個）。精算期待値は全剣士で一騎打ち以下、星屑は勝てる相手で増える設計どおり。
- 勝ち抜き挑戦（最大構成・上手い、1人目から）: 連勝中央値7・平均7.3、8人完走50%、得点平均1229点、精算平均1.44倍、星屑平均207.6個、時間平均379秒。2連勝切り上げは到達100%・精算1.24倍・95秒、3連勝切り上げは到達100%・1.34倍・143秒で、参加費あたりは高いが時間あたりの精算は一騎打ち（約50秒で1.18〜1.46倍）以下。繰り返すと倒した剣士全員の再戦学習が積み上がり、2周目は連勝平均5.0・完走0%・星屑121個、3周目3.4・72個、4周目2.2・38個まで落ちる。5人目からは完走17%・精算1.44倍・187秒。
- 放置・無作為は黒字にならない: 放置は勝率0%・0点・星屑0個・精算0.00倍（最大構成対星剣王でも同じ）、無作為は最大構成対ハジメでも勝率0%・精算平均0.04倍、勝ち抜きでも0.04倍、初心者・普通の勝ち抜きは精算平均0.04倍/0.30倍。

### 通し確認（操作履歴と結果）
- 実画面（監査プローブ390幅、代替寸法390×844。390×590ちょうどはプローブ寸法固定のため未実測）: タイトル→遊び広場（コイン150枚）→星屑剣戟アリーナ→参加費100枚→相手選択・戦い方選択・永続強化画面（剣士8人、勝ち抜き挑戦を選択して説明文表示、強化6種の現在→次の数値）→武器選択→勝ち抜き挑戦の対戦画面（星屑道場の障子・掛け軸・畳、双方の剣士の姿、体力と気力の帯、連勝表示、移動/斬る/ガード/回避ボタン、音楽出表示）まで重なり・横はみ出し0。移動・斬る・回避・ガードの入力反応を確認した後、ほぼ放置で斬り負け（勝ち抜き0連勝・5点・反撃0回・剣の星屑+0個・参加費100枚に対して戻り0枚・コイン合計50枚・レート1500から-16）の負け精算まで通した。放置で黒字にならない。
- 勝ち・解放・購入・転生保持は出荷コード本体（Game）を直接駆動して確認（DOMはスタブ）: 勝ち抜き3連勝切り上げ相当の付与（試合分11+14+17個+連勝ボーナス6個=剣の星屑48個、ハジメ〜ゴウテツ撃破で次はタテハ解放、再戦学習が3人ともLv1、勝ち抜き最高3連勝、最速勝利52秒）→刃10個・体9個・足9個・守9個で購入して各Lv1・残り11個→収穫12個は不足で購入拒否→次戦反映値（斬撃威力×1.042、体力上限+5、足さばき×1.038、回避無敵0.338秒、ガードの傷×0.925）→真剣勝負でゴウテツ撃破相当の付与（星屑27個=18個×1.5、再戦学習Lv2、真剣勝負の最高撃破ゴウテツ）→得点式（3連勝切り上げ1040点、3連勝後に負け947点、初戦負け5点、真剣勝負1000点→909点）→正規化往復で新記録保持→転生実行でコイン100,000→0、剣の星屑38個・強化4種Lv1・最高到達ゴウテツ・再戦学習・勝ち抜き最高3連勝・真剣勝負の最高撃破が全て残ることまで確認。勝ちの操作通し自体はプローブの入力間隔と参加費不足（所持50枚）で未達のため、勝率はシミュレーション、付与・購入・保持は本体駆動、精算は実画面の負け通しと式の静的確認で担保した。
- 手触り所見: 対戦画面は道場の障子と掛け軸の中で双方の剣士・帯・鉢巻・尻尾・刃が読み取れ、構えの輪と赤い間合い帯で受けるかよけるかの判断材料が増えた。入力から斬撃・回避・ガードの姿勢変化までは即時に返る。懸念: 剣士の絵は単作水準としてはまだ簡素で、実機での動きの気持ちよさ、ヒットストップと揺れの強さ、BGM・斬撃音の聞こえ方は未確認。

### 不変条件・核心回帰
- 精算式（放置0倍・負け上限0.92倍・引き分け上限0.98倍・同格還元率約96.5%）・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種（defense/boss/slash/airhockey/baseball/soccerpk/boxing/pong/fishing/golf/tightrope）は未変更。勝ち抜きの得点は既存の精算式へそのまま入る形で、真剣勝負の得点正規化は精算期待値を一騎打ち以下に抑えるためのもの。稼ぎ額表示は出していない。
- 本編・経済・スロット・レースのコードは未変更。静的確認: 新規1Fクリア基礎27枚（game.ts の注記と系列）、影狐55%（刻印基準の55%注記）、星屑の祭壇3,000万枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts の重み3.6/14.4×6/10）、直ドリ対策・ハンドルアシストの語はclient/src内0件、チー牛・チーズ牛丼・特盛は0件、今回追加した表示文に指示語・英語表記なし。

### 確認済み
- 剣士8人・舞台8種・斬撃/受け/回避・命中フィードバックの描き分け実装、勝ち抜き挑戦（切り上げ選択・体力引き継ぎ・連勝ボーナス・全員への再戦学習）と真剣勝負（再戦+1・星屑1.5倍・得点正規化）の実装と記録保存、足さばき速度の不具合修正、勝率・精算・星屑の計測（校正と勝利周回の許容範囲の理由つき）、放置・無作為で黒字にならないこと、390幅実画面（広場→剣戟→参加費→相手/戦い方選択→対戦→負け精算まで重なり・横はみ出し0）、勝ち相当の付与→解放→購入→不足拒否→次戦反映値→真剣勝負付与→転生後保持の本体駆動、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、ヒットストップと画面の揺れの強さ、BGM・斬撃音の聞こえ方、実プレイヤーでの勝率（シミュレーションと本体駆動の推定。初心者・普通の絶対値はモデルが辛め）、390×590実寸、軽量・パフォーマンス・きれいMAX各設定での実画面の見え方（分岐はコードで確認）、勝ちの操作通しと勝ち抜きの切り上げ/続行ボタンの実画面操作（付与・購入・保持は本体駆動で確認済み）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

## 2026-12-21 星屑剣戟アリーナ勝率・精算是正スライス（得点換算）

公開pushなし（最後にまとめて公開）。監査指摘（最大強化・最大道具・上手いプレイで勝率94〜100%、勝ち抜き精算平均1.22〜1.44倍が85%未満帯と同格還元率約96.5%に衝突）への是正。参加費・精算式そのもの・全ベット二段確認・道具価格・広場レート・公開11種は不変。

### 変更内容（client/src/play.ts、client/src/pve-ui.tsx）
- 得点換算を新設（slashScoreDivisor/slashConvertScore）: 試合の生得点を、永続強化の合計Lvと道具段階に応じた除数で割って換算する。除数は強化なし・道具なしで1.0（序盤の換算は従来どおり）、強化合計90Lv・最上位道具で約1.46。得点は構成ではなく立ち回りを測る形になり、強化は勝ちやすさと剣の星屑に効いて精算の余裕は買えない。相手選択画面に「得点は永続強化と道具の分だけ割り引いて換算する。強化は勝ちやすさと剣の星屑に効く」と明記。
- 勝ち抜き挑戦の連勝得点ボーナスを1勝あたり45点（上限135点）から18点（上限54点）へ、真剣勝負の得点除数を1.1から1.15へ。

### 計測条件
出荷コードの数値・確率・精算式を写した交換モデルシミュレーション、各条件800試合/800回。相手の体力/一太刀/構え/受け/誘い/返し/再戦学習定数/傷の上限（相手8%・自分14%）/反撃1.6倍/得点式/星屑式/換算関数は出荷コードと同じ関数・定数を使用。精算はライバル目標900点・普通（報酬1.12倍）・広場レート1500（同格）、ライバルの調子の振れ（rivalScore）、道具ボーナスとボーナス合計上限1.18倍、負け上限0.92倍・引き分け上限0.98倍まで含む。最大構成=永続強化6種Lv15（合計90Lv）・道具power11・最強級武器、上手い=防御成功率が構えの長さで決まる読み（星剣王相手で約6割）。位置取りは間合いを保つ前提の抽象化で実プレイヤーの勝率そのものではない。校正: 上手い・強化なし対ハジメ初戦は勝率100%・得点中央値922点・精算平均0.98倍（前回記録100%・979点と整合）、最大構成・上手い対星剣王初戦61%（前回61%）、対ホシカゲ再戦Lv1で74%（前回76%）。初心者・普通は本モデルでは前回記録（初心者49%・普通85%対ハジメ）より辛めに出る（24%・100%）ため、低技能側の絶対値は保守側の推定として扱う。換算前の同モデルでは最大構成・上手いの一騎打ち精算平均が1.28〜1.66倍、勝ち抜き1.28〜1.71倍、真剣勝負0.86〜1.47倍だった。

### 計測結果（換算後）
- 最大構成・上手い一騎打ち（勝率/精算平均、再戦Lv0/1/2/3/5）: ハジメ100%/0.54、100%/0.69、100%/0.63、96%/0.69、10%/0.26。ツバサ100%/0.50、100%/0.58、95%/0.64、71%/0.51、0%/0.16。ゴウテツ100%/0.75、100%/0.87、96%/0.93、66%/0.92、0%/0.16。タテハ100%/0.71、100%/0.85、82%/0.80、31%/0.46、0%/0.13。カゲロウ100%/0.65、93%/0.68、56%/0.49、18%/0.33、0%/0.10。ライカ100%/0.81、100%/0.83、78%/0.72、44%/0.60、0%/0.18。ホシカゲ97%/0.87、74%/0.84、34%/0.58、4%/0.36、0%/0.12。星剣王61%/0.89、29%/0.61、6%/0.31、0%/0.23、0%/0.07。全剣士×全再戦段階で精算平均0.93倍以下、同格0.965倍以下。
- 真剣勝負（最大構成・上手い、再戦Lv0+1）: ハジメ勝率100%・精算0.46倍、タテハ100%・0.59倍、ホシカゲ73%・0.62倍、星剣王29%・0.47倍。勝ち抜き挑戦（最大構成・上手い）: 1人目から完走狙い連勝平均7.0・完走22%・精算0.70倍・203秒、2連勝切り上げ0.55倍・51秒、3連勝切り上げ0.69倍・76秒、5人目から完走狙い0.89倍・105秒、2周目（再戦Lv1）連勝平均5.7・0.61倍、3周目（再戦Lv2）連勝平均3.0・0.63倍。全戦い方で精算期待値は同格0.965倍以下。今日のおすすめ1.25倍・広場連勝ボーナス・コレクションはボーナス合計上限1.18倍の内側で、最大構成では道具分だけで上限に達するため上乗せにならない。広場レートが上がるほどライバル目標が上がって精算はさらに下がる。
- 85%を超える範囲と理由: 最大構成・上手いの勝率が85%を超えるのは下位〜中位剣士の初戦〜再戦Lv2前後（ハジメ〜ライカ初戦100%、ホシカゲ初戦97%）で、育ち切った勝利周回として許容する。理由は数値つきで3つ。(1) 序盤初戦を窮屈にしない: 換算は強化なしで除数1.0のため初心者・普通・上手いの初戦得点と精算は換算前と同一（普通対ハジメ得点中央値832点・精算0.80倍、上手い922点・0.98倍）。勝率自体も換算では変わらない。(2) 再戦学習で必ず85%未満へ崩れる: ハジメは再戦Lv5で10%、ツバサLv3で71%、ゴウテツLv3で66%、タテハLv2で82%、カゲロウLv2で56%、ライカLv3で44%、ホシカゲLv1で74%、星剣王初戦61%。勝ち抜きも繰り返すほど連勝平均7.0→5.7→3.0と落ちる。(3) 時間あたり精算が一騎打ち以下: 勝ち抜き完走狙いは203秒で0.70倍、3連勝切り上げ76秒で0.69倍で、約30秒の一騎打ち（最大0.93倍）より参加費あたりも時間あたりも低い。勝率が高くても精算は全範囲で0.93倍以下に収まるため、勝利周回でコインは増えない。報酬は剣の星屑と記録に寄る。
- 初心者・普通（強化なし、初戦の勝率/精算）: 初心者はハジメ24%/0.23、ツバサ0%/0.05、ゴウテツ8%/0.18、タテハ0%/0.05、カゲロウ0%/0.02、ライカ0%/0.04、ホシカゲ0%/0.02、星剣王0%/0.01。普通はハジメ100%/0.80、ツバサ50%/0.39、ゴウテツ61%/0.83、タテハ30%/0.45、カゲロウ2%/0.10、ライカ10%/0.27、ホシカゲ0%/0.12、星剣王0%/0.06。普通・中構成（強化合計12Lv・道具power3）対タテハは勝率57%・精算0.62倍（換算前0.68倍）で、序盤〜中盤の換算の効きは小さい。本モデルは低技能側が辛めのため、序盤の窮屈さの絶対判定は実プレイ待ち。ただし換算が序盤（強化なし）に一切効かないことは式で保証される。
- 放置・無作為は黒字にならない: 放置は最大構成対星剣王でも勝率0%・0点・精算0.00倍、無作為は最大構成対ハジメで精算平均0.32倍。

### 実画面通し確認
390幅（代替寸法390×844。390×590ちょうどはプローブ寸法固定のため未実測）でタイトル→遊び広場（11種類）→星屑剣戟アリーナ→ライバル普通約900点・参加費100枚→相手選択・永続強化・武器選択→一騎打ち対戦（星屑道場・ハジメ）→放置で斬り負け精算（0点・反撃0回・剣の星屑+0個・参加費100枚に対して戻り0枚）まで重なり・横はみ出し0。換算の注記は相手選択画面の戦い方説明の下に表示される配置（同画面はスクロールで到達）。

### 不変条件・核心回帰
精算式（放置0倍・負け上限0.92倍・引き分け上限0.98倍・同格還元率約96.5%）・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種は未変更。本編・経済・スロット・レースのコードは未変更。静的確認: 新規1Fクリア基礎27枚、影狐55%、星屑の祭壇3,000万枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）、直ドリ対策は廃止済み（race.tsのコメントのみで対策コードなし）・ハンドルアシストなし、チー牛・チーズ牛丼はclient/src内0件、今回追加した表示文に指示語・英語表記なし。

### 確認済み
- 得点換算・連勝ボーナス・真剣勝負除数の調整実装、全戦い方で最大構成・上手いの精算期待値0.93倍以下（同格0.965倍以下）の計測、全剣士×再戦段階の勝率再計測と85%超範囲・理由の数値明記、初心者・普通の勝率併記と序盤換算なしの保証、放置・無作為で黒字にならないこと、390幅実画面の入口→戦い方選択→対戦→放置負け精算（重なり・横はみ出し0）、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、実プレイヤーでの勝率・精算（シミュレーション推定。初心者・普通の絶対値はモデルが辛め）、390×590実寸、換算注記の実画面目視（配置はコードで確認、プローブではスクロール位置の都合で未目視）、単作で売れるか（他AI再判定待ち）。公開pushはしていない（最後にまとめて）。

## 2026-12-21 星屑ボス討伐条件スライス（描き分け・連戦/真剣勝負・得点換算）

公開pushなし（最後にまとめて公開）。セーブ削除・費用発生操作なし。精算式・参加費・全ベット二段確認・道具価格・広場レート・公開11種は不変。

### 変更内容
- 固有の描き分け（client/src/pve-ui.tsx ボス討伐のみ）: 舞台8種に固有の小物を追加（採石場=石材とクレーン、月明かりの森=三日月と針葉樹、入り江=波と帆船、城門前=門塔と旗と灯り、深海の宮殿=泡と珊瑚、溶岩の火口=火山と溶岩流、星屑の玉座=柱と絨毯、星の終わりの空=環のある星と周回する星屑）。ボスは蛾の翅の目玉模様、海蛇の鱗と鰭、騎士の鎧の筋と盾と剣、クラゲ姫の斑点と王冠、竜の腹の鱗と翼膜の筋、星冠の王のローブと宝石、星喰らいの渦巻きと星屑で描き分けた（岩の番人のひびと苔は既存）。予告は技ごとに扇弾=放射線と先端の点、狙撃弾=縮む照準輪、星降り=落ちる雫と着弾の輪、衝撃波=地面のひび、星光柱=集まる光球と収束線、突進=方向の山形と土煙で読み取れる形にした。隙は核から放射する光、開いた装甲板、隙の残り時間で減る輪で示す。軽量は小物と細部を間引き、パフォーマンスは従来どおり白背景・平たい姿・大きい文字で予告の装飾も描かない。きれいMAXの解像度は不変。AIっぽい画像は入れていない。
- ボリューム/モード展開: 戦い方を3種にした。一騎打ち（従来）、連戦挑戦（参加費1回で選んだボスから8体目まで連続対戦。体力は引き継いで勝つたび3割回復し、勝つたびに「次のボスへ進む/ここで切り上げる」を選べる。負けで終了。得点は勝った戦いの平均+連勝の上乗せ最大54点で、負けた戦いは半分の重みで混ざるため続けるほど精算が下がることもある。討伐の星屑は各戦分+連勝ボーナス（2連勝+2、3連勝+6、8連勝+56）。倒したボスは全員再戦学習+1）、真剣勝負（一度勝ったボス限定。再戦学習を1段階多く積んだ状態で挑んでくる。討伐の星屑1.5倍、得点は1.15で割って正規化し精算期待値が一騎打ちを超えない）。記録は連戦最高連勝と真剣勝負の最高討伐を新設し、相手選択画面に表示。保存は bossStreakBest/bossShinBestTier で正規化・転生保持・HUD配線まで実装。
- 得点と難易度の是正（client/src/play.ts）: 従来の得点式は勝ちで約1,700点級になり、ライバル900点に対して精算が約2.1倍まで跳ねていた。得点の内訳を削り（到達330・反撃8・段階突破25・勝ち200+残り時間0.9/秒）、永続強化合計Lvと道具段階に応じた除数で割る換算を新設した（強化なし・道具なしで除数1.0、最大構成で約1.37。相手選択画面に明記）。ボスの体力は第3体以降の跳ね上がりを均して戦いを約90〜115秒に収め（hpSec 150/158/224/226/214/212/218/212→105/112/128/132/130/128/130/128）、一撃は上位ほど重くした（8/9/12/14/16/18/20/22）。再戦学習の一撃は体力（1.07倍/段）より速く重くなる（1.13倍/段）ため、同じボスを狩り続ける確実な勝ちは必ず崩れる。

### 勝率・精算の計測（出荷コードの得点/換算/精算式を直接使い、戦いは周期モデルのシミュレーション、各条件800戦）
条件: 最大構成=永続強化6種Lv15・道具power11・最強級武器（威力換算222/秒）、上手い=命中88%・予告0.62秒で回避成功90%（予告の長さと段階で増減）・ガード併用。相手の体力/一撃/予告/隙/再戦学習/得点式/星屑式/換算/精算（ライバル900点・普通1.12倍・道具ボーナス上限1.18倍・負け上限0.92倍）は出荷コードと同じ。位置取りはボスの真下を保つ前提の抽象化で実プレイヤーの勝率そのものではない。
- 最大構成・上手い一騎打ちの勝率/精算平均（再戦Lv0/1/2/3/5/8）: ゴレム・ポン100%/0.38、100/0.39、100/0.40、100/0.40、100/0.42、90/0.43。ルナモス100/0.42、100/0.42、100/0.43、100/0.44、100/0.46、39/0.33。ウミヘビ・ナギ100/0.46、100/0.47、100/0.48、100/0.50、71/0.44、0/0.14。タテガミ騎士100/0.50、100/0.51、99/0.52、92/0.51、23/0.30、0/0.11。クラゲ姫100/0.53、100/0.55、91/0.53、61/0.45、4/0.21、0/0.10。ホムラ竜100/0.57、92/0.56、67/0.49、26/0.33、1/0.15、0/0.09。ホシカン王91/0.59、65/0.50、25/0.34、6/0.23、0/0.11、0/0.08。星喰らい66/0.52、28/0.36、7/0.24、1/0.16、0/0.10、0/0.07。全ボス×全再戦段階で精算平均0.59倍以下、同格0.965倍以下。
- 85%を超える範囲と理由: 最大構成・上手いの勝率が85%を超えるのは下位〜中位ボスの初戦〜再戦Lv2前後（1〜6体目の初戦91〜100%、ホシカン王初戦91%、星喰らい初戦66%）で、育ち切った勝利周回として許容する。理由は数値つきで3つ。(1) 序盤初戦を窮屈にしない: 換算は強化なしで除数1.0のため序盤の得点と精算は換算で変わらず、初心者のゴレム・ポン初戦は勝率60%・精算0.46倍、普通は勝率100%・0.64倍、上手いは100%・0.66倍。勝率自体も換算では変わらない。(2) 再戦学習で85%未満へ崩れる: ウミヘビ・ナギは再戦Lv5で71%、タテガミ騎士Lv5で23%、クラゲ姫Lv3で61%、ホムラ竜Lv2で67%、ホシカン王Lv1で65%、星喰らい初戦66%、ルナモスLv8で39%。ゴレム・ポンだけは再戦Lv8でも90%（戦い157秒）で、入門の相手として勝利周回に残るが、精算0.43倍で参加費の半分以下しか戻らず、討伐の星屑も45個/157秒と上位（星喰らい71個/108秒）より時間あたりで劣るため、狩り続けてもコインは増えない。(3) 時間あたり精算が一騎打ち以下: 連戦挑戦は下記のとおり参加費あたりも時間あたりも一騎打ち以下で、勝率が高くても精算は全範囲0.59倍以下に収まる。報酬は討伐の星屑と記録に寄る。
- 真剣勝負（最大構成・上手い、再戦Lv0+1）: ゴレム・ポン勝率100%・精算0.29倍・星屑51個（通常0.38倍・33個）、タテガミ騎士100%・0.38倍・96個（通常0.50倍・62個）、ホムラ竜91%・0.42倍・113個（通常0.57倍・78個）、星喰らい25%・0.26倍・64個（通常0.52倍・71個）。精算期待値は全ボスで一騎打ち以下、星屑は勝てる相手で増える設計どおり。
- 連戦挑戦（最大構成・上手い）: 1体目から完走狙いは連勝平均6.3・完走3%・精算0.53倍・756秒・星屑421個。2連勝切り上げは到達100%・0.42倍・190秒、3連勝切り上げ100%・0.47倍・300秒で、参加費あたりは一騎打ち（約110秒で最大0.59倍）以下、時間あたりはさらに低い。繰り返すと倒したボス全員の再戦学習が積み上がり、2周目は連勝平均5.5・完走0%・星屑350個、3周目4.5・277個、4周目3.8・225個まで落ちる。5体目からは連勝平均2.4・完走2%・0.51倍・353秒。
- 初心者・普通（強化なし、初戦の勝率/精算）: 初心者はゴレム・ポン60%/0.46、ルナモス7%/0.24、ウミヘビ・ナギ0%/0.11。普通は100%/0.64、97%/0.72、28%/0.45。上手いは100%/0.66、100%/0.80、99%/0.95。本モデルは低技能側が辛めに出るため、序盤の窮屈さの絶対判定は実プレイ待ち。ただし換算が序盤（強化なし）に一切効かないことは式で保証される。
- 放置・無作為は黒字にならない: 放置は得点0・討伐の星屑0個・精算0.00倍（実画面でも確認、下記）。無作為は最大構成対ゴレム・ポンでも勝率0%・精算平均0.09倍、強化なしでも0.03倍以下。

### 通し確認（操作履歴と結果）
- 実画面（監査プローブ390幅、代替寸法390×844。390×590ちょうどはプローブ寸法固定のため未実測）: タイトル→遊び広場（コイン150枚、11種タイル）→星屑ボス討伐→参加費100枚→相手選択・戦い方選択・永続強化画面（ボス8体、連戦挑戦を選択して説明文と換算注記を表示、強化6種の現在→次の数値）→武器選択→連戦挑戦の対戦画面（星屑の採石場の石材とクレーン、角とひびのあるゴレム・ポン、連勝表示、回避/ガード/音楽/撤退ボタン）まで重なり・横はみ出し0。入力せず放置したところ倒れて精算（0点・討伐の星屑+0個・参加費100枚に対して戻り0枚・コイン合計50枚・レート1500から-16）まで通した。放置で黒字にならない。
- 勝ち・解放・購入・転生保持は出荷コード本体（Game）を直接駆動して確認（DOMはスタブ）: 連戦3連勝切り上げ相当の付与（各戦12+15+18個+連勝ボーナス6個=討伐の星屑51個、ゴレム・ポン〜ウミヘビ・ナギ討伐で次はタテガミ騎士解放、再戦学習が3体ともLv1、連戦最高3連勝、最速勝利74秒）→牙10個・体9個・足9個・守9個・核10個で購入して各Lv1・残り4個→次戦反映値（武器威力×1.054、体力上限+4、移動速度×1.038、回避無敵0.361秒、ガードの傷×0.273）→真剣勝負でウミヘビ・ナギ討伐相当の付与（星屑27個=18個×1.5、再戦学習Lv2、真剣勝負の最高討伐ウミヘビ・ナギ）→得点式（3連勝切り上げ756点、3連勝後に負け725点、除数は強化なし1.0・最大構成1.366）→正規化往復で新記録保持→転生実行でコイン100,000→0、討伐の星屑・強化5種Lv1・最高到達・再戦学習・連戦最高3連勝・真剣勝負の最高討伐が全て残ることまで確認。勝ちの操作通し自体はプローブの入力間隔と参加費不足（所持50枚）で未達のため、勝率はシミュレーション、付与・購入・保持は本体駆動、精算は実画面の放置負け通しと式の静的確認で担保した。
- 手触り所見: 対戦画面は採石場の石材とクレーンの中でボスの角・ひび・口が読み取れ、予告と隙の装飾で回避か反撃かの判断材料が増えた。懸念: ボスの絵は単作水準としてはまだ簡素で、実機での動きの気持ちよさ、BGM・効果音の聞こえ方は未確認。

### 不変条件・核心回帰
- 精算式（放置0倍・負け上限0.92倍・引き分け上限0.98倍・同格還元率約96.5%）・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種（defense/boss/slash/airhockey/baseball/soccerpk/boxing/pong/fishing/golf/tightrope）は未変更。連戦の得点は既存の精算式へそのまま入る形で、真剣勝負の得点正規化は精算期待値を一騎打ち以下に抑えるためのもの。稼ぎ額表示は出していない。
- 本編・経済・スロット・レースのコードは未変更（game.tsの変更はボス討伐の記録2件の保存配線のみ）。静的確認: 星屑の祭壇3,000万枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10）、直ドリ対策は廃止済み（race.tsのコメントのみで対策コードなし）・ハンドルアシストなし、チー牛・チーズ牛丼はclient/src内0件、今回追加した表示文に指示語・英語表記なし。新規1Fクリア基礎27枚・影狐55%は本編コード未変更のため直前スライスの実駆動記録から不変。

### 確認済み
- ボス8体・舞台8種・予告6技・隙の描き分け実装、連戦挑戦（切り上げ選択・体力引き継ぎ・連勝ボーナス星屑・全員への再戦学習）と真剣勝負（再戦+1・星屑1.5倍・得点正規化）の実装と記録保存、得点換算と難易度是正、全戦い方で最大構成・上手いの精算期待値0.59倍以下（同格0.965倍以下）の計測、全ボス×再戦段階の勝率再計測と85%超範囲・理由の数値明記、初心者・普通の勝率併記と序盤換算なしの保証、放置・無作為で黒字にならないこと、390幅実画面（広場→ボス討伐→参加費→戦い方選択→対戦→放置負け精算まで重なり・横はみ出し0）、勝ち相当の付与→解放→購入→次戦反映値→真剣勝負付与→転生後保持の本体駆動、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、実プレイヤーでの勝率・精算（シミュレーション推定。初心者・普通の絶対値はモデルが辛め）、390×590実寸、軽量・パフォーマンス・きれいMAX各設定での実画面の見え方（分岐はコードで確認）、勝ちの操作通しと連戦の切り上げ/続行ボタンの実画面操作（付与・購入・保持は本体駆動で確認済み）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

## 2026-12-21 狐の綱渡り条件スライス（描き分け・連渡/真剣渡り・得点換算）

変更ファイル: client/src/play.ts、client/src/rope-core.ts、client/src/new-games-ui.tsx、client/src/game.ts（綱渡り記録2件の保存配線のみ）、client/src/play-ui.tsx、client/src/App.tsx、DATA-PLAN.md。精算式・参加費・全ベット二段確認・道具価格・広場レート・公開11種は不変。稼ぎ額表示は出していない。

### 描き分け（new-games-ui.tsx 綱渡りのみ）
- コース8本に固有の景色: 星屑の綱=流れ星と塔の提灯、月見の綱=大きな三日月と松の影、岩山の綱=雪をかぶった岩の塔、滝の綱=滝の柱と水しぶきと水煙、疾風の綱=迫る谷壁と風のリボン、夕凪の綱=夕焼けの帯と沈む日と鳥の群れと塔の鳥の巣、星冠の綱=雨と綱からの滴と雲海の波紋、天空の綱=オーロラの帯と環のある星と塔の星冠。
- 狐の意匠: 風で流れる赤いマフラー、耳の内側、頬、腹の白、棒へ伸ばす腕、棒端の房、尻尾の帯。
- 予告は種類ごとに: 突風=来る側から流れる葉と強さで増える山形（≫〜≫≫≫）、鳥=雲海を走る影と舞う羽根と鳴き声表示、雨=綱からの滴と波紋、揺れ区間=ほつれた綱の繊維。
- 軽量は小物・細部を間引き、パフォーマンスは従来どおり白背景・平たい姿・大きい文字で予告装飾も描かない。きれいMAX解像度不変。AIっぽい画像は入れていない。

### モード展開
- 渡り方3種: 一本渡り（従来）、連渡挑戦、真剣渡り。剣戟・ボス討伐の既存実装の型を移植した。
- 連渡挑戦: 参加費1回で選んだ綱から8本目まで連続。渡るたび「次の綱へ進む/ここで切り上げる」選択、落ちる・時間切れで終了。得点=渡った綱の平均+連続上乗せ最大54点（ropeStreakScore、落ちた綱は半分の重み）。風の星屑=各綱分+連続ボーナス wins*(wins-1)（2本+2、3本+6、8本+56）。渡った綱全員が再挑戦+1。選択待ち中は経過時間を止めて描画のみ継続。
- 真剣渡り: 渡り切った綱限定（未クリア選択時は一本渡りにフォールバックし画面に明記）。再挑戦条件+1段階（ROPE_SHIN_CLEAR_BONUS=1）、風の星屑1.5倍、得点は1.15で割って正規化。
- 新記録 ropeStreakBest（連渡最高本数）と ropeShinBestTier（真剣渡りの最高綱）を新設。保存定義・初期値・正規化・HUD・転生保持リスト・play-ui/App配線まで実装。grantRopeRun(shards, tierCleared, clearSec, extra?: {clearedTiers, streakWins, shinTier}) に拡張。

### 得点・難易度の是正（play.ts / rope-core.ts）
- 従来の得点式は上手いクリアで約1,100〜1,470点級、ライバル900点に対して精算1.48〜1.94倍まで跳ねていた。再挑戦の締まりも崖で、最大構成・上手いでも綱5以降は再挑戦Lv1で完走0%、初クリアも綱8で1%だった。初心者・普通は強化なしで綱1すら完走0%だった。
- 新得点内訳: 渡った割合の平方根×430・星20点・クリア150点+残り時間0.8/秒、綱倍率 1+0.03*(tier-1)。全コースのクリア得点が約700〜1,000点に揃う。放置は進まないので得点0のまま。
- 得点換算を新設: ropeScoreDivisor(upgradeLvTotal, gearPower) = 1 + 0.30*min(90,合計Lv)/90^1.3 + power*0.006。強化なし・道具なしで除数1.0（序盤不変）、最大構成（合計90Lv・power11）で約1.366。綱選択画面に「得点は永続強化と道具の分だけ割り引いて換算する。強化は渡りやすさと風の星屑に効く」と明記。
- コース数値を均した: 揺れ sway 0.85/1.18/1.45/1.6/1.75/1.75/1.65/1.8 → 0.7/0.95/1.2/1.35/1.45/1.45/1.4/1.5、突風 gust 0.45/0.8/1.15/1.55/1.8/1.8/1.7/2.0 → 0.4/0.65/0.95/1.25/1.45/1.45/1.4/1.6、風・突風間隔も緩和。鳥の当たりの押し出し 1.1+tier*0.06 → 0.85+tier*0.04。
- 再挑戦の締まりを緩めた: 突風1.16^段+0.10/段 → 1.08^段+0.09/段（下限0.24/段）、揺れ1.11^段+0.07/段 → 1.06^段+0.07/段（下限0.26/段）、風1.10^段 → 1.06^段、制限時間0.97^段 → 0.98^段、突風間隔0.92^段 → 0.95^段。崖ではなく段階的に崩れる。

### 計測（2026-12-21実施、各条件400回）
手段: 出荷コードの rope-core（createRopeRun/stepRope）と得点/換算/星屑/精算式を直接importし、操作モデル（反応遅れ+傾き予測のタップ相当の比例押し戻し+予告でしゃがむ判断）で駆動。最大構成=永続強化6種Lv15・道具power11、上手い=遅れ0.12秒。精算はライバル900点±10%・普通1.12倍・ボーナス上限1.18倍・負け上限0.92倍。実プレイヤーの完走率そのものではない。

- 最大構成・上手い一本渡りの精算平均: 全コース×全再挑戦段階（Lv0/1/2/3/5/8）で0.59倍以下（同格原則約0.965倍以下を満たす。最高は綱8 Lv0の0.54倍）。
- 完走率（再挑戦Lv0→崩れる段階）: 星屑の綱100%→Lv8でも100%、月見の綱100%→Lv8でも100%、岩山の綱100%→Lv8で16%、滝の綱100%→Lv5で22%、疾風の綱100%→Lv5で5%、夕凪の綱100%→Lv3で80%・Lv5で2%、星冠の綱100%→Lv3で11%、天空の綱99%→Lv2で25%。
- 85%超の範囲は「育ち切った勝利周回」として許容し、理由を数値つきで記録: (1)換算は強化なしで除数1.0のため序盤不変（普通の星屑の綱初挑戦 完走51%・精算0.45倍）、(2)綱3以降は再挑戦で上記のとおり85%未満へ崩れる、(3)完走率が高くても精算は全範囲0.59倍以下でコインは増えない。星屑の綱・月見の綱だけ再挑戦Lv8でも100%だが精算0.29/0.32倍で参加費の約7割を失い続け、星屑も30個/23秒・37個/31秒で上位（天空の綱84個/73秒、真剣渡り122個級）より時間効率が劣る。
- 真剣渡り（最大構成・上手い、再挑戦Lv1条件）: 精算は全綱で一本渡り以下（星屑の綱0.22倍、滝の綱0.27倍、夕凪の綱0.36倍、天空の綱0.36倍）、星屑は1.5倍に増える。
- 連渡挑戦（最大構成・上手い）: 1本目から完走狙い 連続平均8.0本・完走100%・精算0.44倍・384秒・星屑514個。2本切り上げ0.33倍/53秒、3本切り上げ0.35倍/90秒、5本目から完走狙い0.53倍/251秒。繰り返すと再挑戦が締まり連続平均0.2本・精算0.09倍・星屑15個まで落ちる。
- 放置: 得点0・星屑0個・精算0.00倍（約6秒で落ちる）。無作為: 最大構成対星屑の綱でも完走0%・精算0.00倍。黒字にならない。
- 初心者・普通（強化なし）: 初心者は星屑の綱0%/0.07倍、月見の綱0%/0.06倍、岩山の綱0%/0.04倍。普通は51%/0.45倍、6%/0.19倍、0%/0.10倍。上手いは100%/0.55倍、100%/0.59倍、100%/0.73倍。モデルは低技能側が辛めに出るため絶対判定は実プレイ待ち。

### 通し確認（2026-12-21実施）
- 実画面（監査プローブ390幅、代替390×844。390×590ちょうどはプローブ寸法固定で未実測）: タイトル→遊び広場（コイン150枚、11種タイル）→腕試し→狐の綱渡り→参加費100枚→渡り方/綱/永続強化画面（連渡挑戦を選択、換算注記表示）→連渡の対戦画面（流れ星・三日月・提灯・星屑の綱とマフラーの狐を目視、0本連続中表示、傾き戻し/進む/しゃがむボタン）→入力せず放置して落ち、0点精算（参加費100枚、コイン150→50枚、レート1500→-16）まで重なり・横はみ出し0。スクリーンショットは audits/2026-12-21T01-24-18Z-326577090/ 配下（act-001〜006、observe-001〜010）。
- 完走側は出荷コード本体（Game）をDOMスタブで直接駆動: 連渡3本相当の付与（星屑51個、岩山の綱まで解放、再挑戦3本ともLv1、連渡最高3本）→棒10・足10・読8・速9・屈9個で購入し各Lv1・残り5個→真剣渡り付与（星屑+27個、再挑戦Lv2、真剣最高は岩山の綱）→正規化往復で記録保持→転生実行でコイン100,000→0、星屑・強化・最高到達・再挑戦・連渡最高・真剣最高が全て残ることを確認。
- 核心回帰は静的確認: 星屑の祭壇3,000万枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10）、直ドリ対策は廃止済み（race.tsのコメントのみ）、ハンドルアシスト・チー牛・チーズ牛丼はclient/src内0件、追加表示文に指示語・英語表記なし、公開11種（defense/boss/slash/airhockey/baseball/soccerpk/boxing/pong/fishing/golf/tightrope）不変。本編コード未変更のため新規1F基礎27枚・影狐55%は直前スライスの実駆動記録から不変として扱った（本スライス内では未実駆動）。

### 確認済み
- コース8本・狐・予告4種（突風/鳥/雨/揺れ区間）の描き分け実装、連渡挑戦（切り上げ選択・連続ボーナス星屑・全綱への再挑戦）と真剣渡り（再挑戦+1・星屑1.5倍・得点正規化）の実装と記録保存、得点換算と難易度是正、全渡り方で最大構成・上手いの精算期待値0.59倍以下（同格0.965倍以下）の計測、全コース×再挑戦段階の完走率再計測と85%超範囲・理由の数値明記、初心者・普通の完走率併記と序盤換算なしの保証、放置・無作為で黒字にならないこと、390幅実画面（広場→綱渡り→参加費→渡り方選択→対戦→放置落下精算まで重なり・横はみ出し0）、完走相当の付与→解放→購入→真剣渡り付与→転生後保持の本体駆動、型検査・ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、実プレイヤーでの完走率・精算（シミュレーション推定。初心者・普通の絶対値はモデルが辛め）、390×590実寸、軽量・パフォーマンス・きれいMAX各設定での実画面の見え方（分岐はコードで確認）、完走の操作通しと連渡の切り上げ/続行ボタンの実画面操作（付与・購入・保持は本体駆動で確認済み）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

## 2026-12-21 星屑ボクシング条件スライス（描き分け・勝ち抜き挑戦/真剣勝負・得点換算）

変更ファイル: client/src/play.ts、client/src/versus-games-ui.tsx（ボクシング節のみ）、client/src/game.ts（記録2件の保存配線と付与拡張のみ）、client/src/play-ui.tsx、client/src/App.tsx、DATA-PLAN.md。精算式・参加費・全ベット二段確認・道具価格・広場レート・公開11種は不変。稼ぎ額表示は出していない。公開pushなし（最後にまとめて）。セーブ削除なし。

### 描き分け（versus-games-ui.tsx ボクシングのみ）
- 相手8人に会場と得意技を新設し、相手選択カードに「得意技／会場」を表示: ポン太=星屑横丁の小さなリング／まっすぐ拳、ミミ=夕焼け埠頭のリング／速足の二連打、ゴロー=石切り場の特設リング／岩砕きの重拳、タテオ=城門前の石畳リング／鉄壁の受け止め、シノ=霧の橋の上のリング／霧隠れの入れ替え拳、ラッシュ=祭り広場の仮設リング／祭り太鼓の連打、ホシオウ=星冠城の大広間リング／星冠の三連撃、星拳王=星の終わりの天空リング／伝説の星拳。
- 会場の景色を8種とも固有化: 提灯と板塀、夕日と海と帆船、石材とクレーン、城門の塔と盾の旗、欄干と流れる霧、三角旗と祭りの提灯、柱とシャンデリア、環のある星と雲海。リングのエプロンに会場名、コーナーポストは相手の色、ロープは少し垂れる。
- 構えを相手ごとに変えた: 跳ねる速さと高さ（ミミ/ラッシュは速く高く、ゴロー/タテオは低く、星拳王はほぼ静止）、体の傾き、ガードの高さと幅（タテオは中心に固め、ゴローは低く広く）、シノは左右に揺れる。体の柄（横縞/水玉/波/山形）、尻尾、耳の内側、眉・目・口、体力4割以下で汗、鉢巻とマフラーの垂れの揺れ、ベルトの星、盾の紋、覆面の霧の字、王冠の星。
- 演出: 得意技ごとの予告（ミミ/ラッシュ=速度線、ゴロー=縮む輪、タテオ=盾の光、シノ=入れ替え前の拳の残像、ホシオウ/星拳王=拳を巡る星）、命中位置の衝撃輪、ガードの弧（吸収で閃く）、回避のグローブ残像、パンチの速度線、隙とダウンで頭を巡る星。軽量は景色と柄を間引き、パフォーマンスは従来どおり白背景・平たい姿・大きい文字で、小物のシルエットだけ残す。きれいMAXの解像度は不変。AIっぽい画像は入れていない。

### モード展開
- 戦い方を3種にした。一騎打ち（従来）、勝ち抜き挑戦（参加費1回で選んだ相手から8人目まで連続対戦。体力は引き継いで勝つたび3割回復し、勝つたびに「次の相手へ進む/ここで切り上げる」を選べる。負け・引き分けで終了。得点は勝った試合の平均+連勝の上乗せ最大54点で、負けた試合は半分の重みで混ざるため続けるほど精算が下がることもある。拳の星屑は各試合分+連勝ボーナス（2連勝+2、3連勝+6、8連勝+56）。倒した相手は全員再戦学習+1）、真剣勝負（一度勝った相手限定で、未撃破を選ぶと一騎打ちに切り替わる旨を画面に明記。再戦学習を1段階多く積んだ状態で挑んでくる。拳の星屑1.5倍、得点は1.15で割って正規化し精算期待値が一騎打ちを超えない）。
- 記録は勝ち抜き最高連勝と真剣勝負の最高撃破を新設し、相手選択画面に表示。保存は boxingStreakBest/boxingShinBestTier で正規化・転生保持リスト・HUD配線まで実装。既存の一騎打ち・相手8人・再戦学習・拳の星屑の永続強化6種は壊していない。

### 得点・難易度の是正（play.ts / versus-games-ui.tsx）
- 従来の得点式は最大構成・上手いプレイで星拳王相手に中央値約1,436点、ライバル750点に対して精算約2.08倍まで跳ねていた。得点の内訳を削り（与えた割合×310・カウンター4点×16発まで・ぎりぎり回避6点×10回まで・ダウン45点・勝ち120点+残り体力割合×55、相手段階で+2%/段）、永続強化合計Lvと道具段階に応じた除数で割る換算を新設した（強化なし・道具なしで除数1.0、最大構成で約1.366。相手選択画面に明記）。カウンターとぎりぎり回避に上限を付け、再戦を長引かせて得点を稼ぐ形も塞いだ。
- 再戦学習を一段締めた: 拳の成長を体力（1.09倍/段）より速い1.13倍/段にし、予告×0.94/段、フェイント+5.5%/段（上限80%）、連打+5.5%/段（上限85%）、カウンター受け止め+6%/段（上限85%）、攻めの間隔×0.90/段、カウンターの隙-0.035秒/段（下限0.38秒）。初戦の数値は不変なので序盤の初戦は窮屈にならない。

### 勝率・精算の計測（2026-12-21実施）
手段: 出荷コードの相手数値・boxerPlan・得点/換算/星屑/精算式（playMatchRewardMult、ライバル750点±調子の振れ、普通1.12倍、道具ボーナス上限1.18倍、負け上限0.92倍）を直接importした交換モデルシミュレーション。各条件500試合（真剣勝負600試合、勝ち抜き500回）。最大構成=永続強化6種Lv15（合計90Lv）・道具power11、上手い=反応0.27秒・読み正解92%・フェイント気づき90%・ぎりぎり回避を狙う・二発目は隙の長さ次第。位置取りとスタミナ管理は抽象化で、実プレイヤーの勝率そのものではない。校正: 初心者（反応0.36秒・読み80%・初期・道具なし）対ポン太初戦は勝率66%・得点中央値698点（前回記録76%。本モデルは低技能側がやや辛め）、普通は勝率100%・714点・精算0.90倍、上手いは100%・729点・0.97倍で、換算が序盤（強化なし・除数1.0）に効かないことは式で保証される。

- 最大構成・上手い一騎打ちの勝率/精算平均（再戦Lv0/1/2/3/5/8）: ポン太100%/0.42、100/0.42、100/0.44、100/0.43、100/0.44、95/0.40。ミミ100/0.43、100/0.45、100/0.47、100/0.48、100/0.48、100/0.40。ゴロー100/0.44、100/0.51、100/0.47、100/0.54、100/0.46、89/0.41。タテオ100/0.50、100/0.53、100/0.47、100/0.49、100/0.46、83/0.32。シノ100/0.50、100/0.54、100/0.55、100/0.54、100/0.54、97/0.47。ラッシュ100/0.52、100/0.50、100/0.54、100/0.50、100/0.55、84/0.38。ホシオウ100/0.67、100/0.63、100/0.64、100/0.65、94/0.47、10/0.19。星拳王100/0.64、100/0.49、90/0.46、61/0.31、32/0.25、0/0.06。全相手×全再戦段階で精算平均0.67倍以下、同格原則約0.965倍以下を満たす。換算前の同モデルでは精算1.12〜2.08倍だった。
- 85%を超える範囲と理由: 最大構成・上手いの勝率が85%を超えるのは下位〜中位相手の初戦〜再戦Lv5前後と、再戦Lv8でもミミ100%・シノ97%・ポン太95%・ゴロー89%が残る。育ち切った勝利周回として許容する。理由は数値つきで3つ。(1) 序盤初戦を窮屈にしない: 換算は強化なしで除数1.0のため初心者・普通・上手いの初戦得点と精算は換算で変わらず、勝率自体も換算では変わらない。(2) 再戦学習で上位は必ず崩れる: 星拳王は再戦Lv3で61%、ホシオウはLv8で10%、タテオLv8で83%、ラッシュLv8で84%。下位相手は再戦Lv8でも勝ちやすいが、試合時間はポン太37秒→89秒、ミミ31秒→77秒と倍以上に伸び、拳の星屑の時間効率は星拳王初戦（86個/98秒）や真剣勝負（下記）より劣る。(3) 勝率が高くても精算は全範囲0.67倍以下で、勝利周回でコインは増えない。報酬は拳の星屑と記録に寄る。広場レートが上がるほどライバル目標が上がって精算はさらに下がる。
- 真剣勝負（最大構成・上手い、再戦Lv0+1条件）: ポン太勝率100%・精算0.32倍・拳の星屑52個（通常0.42倍・35個）、タテオ100%・0.38倍・85個（通常0.50倍・57個）、ラッシュ100%・0.37倍・108個（通常0.52倍・72個）、星拳王100%・0.34倍・124個（通常0.64倍・86個）。精算期待値は全相手で一騎打ち以下、星屑は勝てる相手で増える設計どおり。
- 勝ち抜き挑戦（最大構成・上手い）: 1人目から完走狙いは連勝平均8.0・完走100%・精算0.76倍・403秒・拳の星屑543個。2連勝切り上げは精算0.46倍・66秒、3連勝切り上げ0.51倍・108秒で、参加費あたりも時間あたりも一騎打ち（約40〜100秒で最大0.67倍）以下。5人目からは完走100%・精算0.75倍・242秒。繰り返すと倒した相手全員の再戦学習が積み上がり、2周目（全員再戦Lv1）は連勝平均8.0・精算0.70倍・441秒、3周目（全員Lv2）は連勝平均7.6・完走60%・精算0.71倍・471秒まで落ちる。
- 放置・無作為は黒字にならない: 放置は最大構成対ポン太でも勝率0%・0点・拳の星屑0個・精算0.00倍（実画面でも確認、下記）。無作為は最大構成対ポン太で勝率96%だが得点中央値482点・精算0.38倍で、勝っても参加費の4割弱しか戻らない。勝ち抜きでも放置は0連勝・精算0.00倍。

### 通し確認（2026-12-21実施）
- 実画面（監査プローブ390幅、代替寸法390×844。390×590ちょうどはプローブ寸法固定のため未実測）: タイトル→遊び広場（コイン150枚、11種タイル、重なり・横はみ出し0）→星屑ボクシング（説明文に戦い方3種）→参加費100枚→相手選択・戦い方選択・永続強化画面（勝ち抜き挑戦を選択して説明文と得意技・会場表示、強化6種の現在→次の数値）→勝ち抜き挑戦の対戦画面（星屑横丁の提灯と板塀、鉢巻のポン太、連勝表示、回避/ガード/パンチボタン）まで重なり・横はみ出し0。入力せず放置したところ第1ラウンドでKO負け精算（0連勝・0点・拳の星屑+0個・参加費100枚に対して戻り0枚・コイン合計50枚・レート1500→1484）まで通した。放置で黒字にならない。
- 勝ち・解放・購入・転生保持は出荷コード本体（Game）をDOMスタブで直接駆動して確認: 勝ち抜き3連勝切り上げ相当の付与（各試合14+17+20個+連勝ボーナス6個=拳の星屑57個、ポン太〜ゴロー撃破で次はタテオ解放、再戦学習が3人ともLv1、勝ち抜き最高3連勝、最速KO52秒）→拳10個・顎9個・足9個・肺10個・回復8個で購入して各Lv1・残り11個→収穫12個は不足で購入拒否→次戦反映値（パンチ威力×1.054、体力上限+6、カウンターの隙+0.045秒、スタミナ上限+6、合間回復+4）→真剣勝負でミミ撃破相当の付与（星屑25個=17個×1.5切り捨て、再戦学習Lv2、真剣勝負の最高撃破ミミ）→得点式（3連勝切り上げ566点、3連勝後に負け533点、初戦負け40点、真剣勝負600点→522点、除数は強化なし1.0・最大構成1.366）→正規化往復で新記録保持→転生実行でコイン100,000→0、拳の星屑36個・強化5種Lv1・最高到達ゴロー・再戦学習・勝ち抜き最高3連勝・真剣勝負の最高撃破が全て残ることまで確認。勝ちの操作通し自体はプローブの入力間隔と参加費不足（所持50枚）で未達のため、勝率はシミュレーション、付与・購入・保持は本体駆動、精算は実画面の放置負け通しと式の静的確認で担保した。
- 手触り所見: 対戦画面は提灯と板塀の中でポン太の鉢巻・尻尾・グローブが読み取れ、エプロンの会場名と連勝表示で戦い方の文脈が分かる。懸念: 相手の絵は単作水準としてはまだ簡素で、実機での動きの気持ちよさ、衝撃輪とガードの弧の強さ、BGM・歓声の聞こえ方は未確認。

### 不変条件・核心回帰
- 精算式（放置0倍・負け上限0.92倍・引き分け上限0.98倍・同格還元率約96.5%）・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種（defense/boss/slash/airhockey/baseball/soccerpk/boxing/pong/fishing/golf/tightrope）は未変更。勝ち抜きの得点は既存の精算式へそのまま入る形で、真剣勝負の得点正規化は精算期待値を一騎打ち以下に抑えるためのもの。
- 本編・経済・スロット・レースのコードは未変更（game.tsの変更はボクシング記録2件の保存配線と付与拡張のみ）。静的確認: 新規1Fクリア基礎27枚（COURSES注記 18×1.5）、影狐55%（刻印基準の55%注記）、星屑の祭壇3,000万枚×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10）、直ドリ対策は廃止済み（race.tsのコメントのみで対策コードなし）・ハンドルアシストなし、チー牛・チーズ牛丼はclient/src内0件、ボクシング節の表示文に指示語0件・英語表記なし。

### 確認済み
- 相手8人・会場8種・得意技8種・構え・柄・予告演出・命中/ガード/回避/ダウン演出の描き分け実装、勝ち抜き挑戦（切り上げ選択・体力引き継ぎ・連勝ボーナス星屑・全員への再戦学習）と真剣勝負（再戦+1・星屑1.5倍・得点正規化）の実装と記録保存、得点換算と再戦学習の締め直し、全戦い方で最大構成・上手いの精算期待値0.76倍以下（同格0.965倍以下）の計測、全相手×再戦段階の勝率再計測と85%超範囲・理由の数値明記、初心者・普通の勝率併記と序盤換算なしの保証、放置・無作為で黒字にならないこと、390幅実画面（広場→ボクシング→参加費→戦い方選択→対戦→放置負け精算まで重なり・横はみ出し0）、勝ち相当の付与→解放→購入→不足拒否→次戦反映値→真剣勝負付与→転生後保持の本体駆動、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、実プレイヤーでの勝率・精算（シミュレーション推定。初心者・普通の絶対値はモデルがやや辛め）、390×590実寸、軽量・パフォーマンス・きれいMAX各設定での実画面の見え方（分岐はコードで確認）、勝ちの操作通しと勝ち抜きの切り上げ/続行ボタンの実画面操作（付与・購入・保持は本体駆動で確認済み）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

## 2026-12-21 星屑バッティング条件スライス（描き分け・勝ち抜き挑戦/真剣勝負・得点換算）

公開pushなし（最後にまとめて公開）。セーブ削除なし。変更はバッティングまわり（play.ts の投手定義と得点換算、versus-games-ui.tsx のバッティング部、game.ts の記録と付与、play-ui.tsx/App.tsx の配線）。

### 描き分け
- 投手8人に得意球と構えの癖を追加（タマオ=まっすぐ直球・大きく振りかぶる、クルミ=大きく曲がる変化球・横からしなる腕、ゴウ=うなる豪速球・高く上げる足、オチル=手元で落ちる球・低く沈む構え、ユルミ=緩急の切り替え・ゆったりした間合い、ワザオ=球種の使い分け・指先を見せない握り、ホシエース=星冠の速球・星の冠と静かな構え、マキュウ=伝説の魔球・影に溶ける構え）。選択カードに得意球と癖を表示。
- 球場景色を投手ごとに描き分け: ドームの肋骨アーチ、螺旋壁、風にはためく旗、滝、夕日、提灯列、星冠の柱、魔球の輪と回る星。観客は大打撃で波が走る。投手は足の上げ高さ・眉・尻尾の揺れ・リボン/鉢巻/マフラー/眼鏡/星冠/魔の仮面で描き分け。球種で軌跡が変わる（速球=速度線、変化球=螺旋の点、落ちる球=落下の筋、緩い球=浮く輪）。強打以上は飛距離ボード表示。軽量は景色を間引き、パフォーマンスは白背景・平たい図形・必要表示のみで足上げの輪郭だけ残す。きれいMAX解像度は不変。AIっぽい画像は入れていない。

### 戦い方（ボリューム展開）
- 一騎打ちは従来どおり12球勝負。勝ち抜き挑戦は参加費1回で選んだ投手から最後まで連続対戦し、勝つたび「次の投手へ進む/ここで切り上げる」を選ぶ。得点は勝った試合の平均に連勝ボーナス（最大+54点）を足し、負けた試合は半分の重みで混ざる。打撃の星屑は各試合分に連勝ボーナス wins×(wins-1) 個（2連勝+2、3連勝+6、8連勝+56）を足し、倒した投手は全員再戦学習が一段進む。真剣勝負は撃破済み投手限定（未撃破選択時は一騎打ちへ落ち、選択画面に明記）、再戦学習が一段進んだ条件で戦い、打撃の星屑1.5倍、得点は1.15で割って正規化。
- 最高記録 battingStreakBest（勝ち抜き最高連勝）と battingShinBestTier（真剣勝負最高撃破）を新設し、保存・正規化（0〜8）・HUD・転生保持リスト・選択画面表示まで配線。既存の12球勝負・投手8人・再戦学習・目標点・打撃の星屑の永続強化6種は不変。

### 経済原則（得点換算の是正と計測）
- 是正前は最大構成・上手いプレイの得点中央値が1,603〜1,861点（ライバル目標800点）で精算は上限1.18倍に張り付いていた。換算率を0.55→0.33へ下げ、永続強化合計Lvと道具powerで割る battingScoreDivisor を新設（強化なし・道具なしでちょうど1.0、最大90Lv・power11で約1.66）。選択画面に「永続強化と道具が強いほど広場の得点は割り引かれる。強化は勝ちやすさと打撃の星屑に効く」と明記。
- 計測条件: 出荷コードの pitcherChoice・段階判定・連続安打・強化式・再戦学習定数を使った再現シミュレーション。最大構成=永続強化6種Lv15・道具power11、上手いプレイ=スイング誤差σ32ms（到達時間が短いほど拡大）・狙い的中82%・ボール球見送り85%。精算はライバル800点±15%・普通倍率1.12・上限1.18・負け上限0.92。一騎打ち各500試合。
- 一騎打ち・最大構成・上手いプレイの精算期待値: 全投手×再戦Lv0/3/5/8で0.63〜0.91倍（最大はホシエース初戦0.91倍）。真剣勝負（各600試合）: タマオ0.68倍・オチル0.73倍・ワザオ0.76倍・マキュウ0.78倍で一騎打ち以下。勝ち抜き挑戦（各400回）: 1人目から完走狙い平均6.6連勝・完走28%・0.92倍、2連勝切り上げ0.82倍、3連勝切り上げ0.85倍、5人目から0.90倍、2周目（全員再戦Lv1）0.90倍、3周目0.84倍。全戦い方で同格原則（約0.965倍以下）を満たす。
- 勝率85%超の許容範囲: 最大構成・上手いプレイで下位〜中位投手の初戦は勝率87〜100%（タマオ〜クルミ100%、ゴウ99%前後、オチル94〜99%、ユルミ88〜94%、ワザオ73〜87%）。育ち切った状態で下位相手に挑む勝利周回として許容する。初戦から85%未満にすると初心者の初戦が窮屈になるか、強化が有利にならない調整になるため採らない。同じ投手を狩り続ける確実な勝ちは再戦学習で崩れる: 全投手が再戦Lv5までに85%未満（タマオ58%が最大）、タマオ以外はLv3までに85%未満（クルミ75%・ゴウ60%・オチル22%・ユルミ4%・ワザオ以下0%）、上位2人（ホシエース・マキュウ）は初戦から85%未満。精算期待値は勝率が高い範囲でも0.91倍以下で、コイン稼ぎにはならない。
- 序盤: 初心者モデル（σ75ms・狙い的中50%・見送り45%・強化なし）対タマオ初戦は得点中央値546点・精算0.75倍、普通（σ50ms・65%・65%）620点・0.84倍、上手いプレイ・強化なし736点・0.96倍。換算の除数は強化なし・道具なしで1.0のため序盤得点は割り引かれない。無作為入力（σ160ms・狙い34%・見送り25%）は最大構成でも得点中央値420点・精算0.59倍で黒字にならない。放置は0点・打撃の星屑0個・精算0倍。
- 限界: 狙いの読みを的中率で抽象化したシミュレーションで、実プレイヤーの勝率・精算そのものではない。勝率の絶対値は前回記録のモデルと前提が異なるため、精算期待値と再戦学習で崩れる段階の比較に使う。

### 通し証拠
- 実画面プローブ390×844: 遊び広場（コイン150枚・公開11種）→星屑バッティング（ライバル普通・目標約800点、参加費100枚）→投手/戦い方/永続強化選択（勝ち抜き挑戦を選択、タマオの得意球・癖、永続強化6種の現在→次の数値）→勝ち抜き挑戦開始（HUD「勝ち抜き 0連勝中 1/12球 得点0/1300」、星屑ドームのアーチとタマオの足上げ、狙い・スイング操作）→放置12球で精算（0連勝・0点・打撃の星屑+0個・参加費100枚・コイン合計50枚）。重なり・横はみ出しなし（監査mobile overflow 0px）。
- 出荷コード駆動（Gameクラス直接）: 3連勝切り上げ相当（各試合14+17+20個+連勝ボーナス6個=57個）で最高到達3人目・投手1〜3の再戦Lv各1・勝ち抜き最高3連勝・最長141mを記録。永続強化5種（芯/目/腕/集中/踏み込み）を各Lv1購入して残り11個、収穫12個は不足で正しく拒否。次戦反映値（芯の猶予+0.0045秒・逸れ5%早く・打球得点×1.036・連続上乗せ×1.04・遅い側猶予+0.0030秒）を確認。真剣勝負の勝利相当（17個×1.5=25個）で残高36個・クルミ再戦Lv2・真剣勝負最高2人目を記録。正規化の往復で記録保持。転生実行後も打撃の星屑・永続強化・最高到達・再戦Lv・勝ち抜き最高・真剣勝負最高が残ることを確認。公開11種は defense,boss,slash,airhockey,baseball,soccerpk,boxing,pong,fishing,golf,tightrope のまま。

### 不変条件・未確認
- 静的確認: 精算式・参加費・全ベット二段確認・道具価格・広場レート・公開11種は未変更（バッティングの得点換算のみ是正）。周回基礎27枚・影狐55%・星屑の祭壇3,000万枚×7/Lv（game.ts altarCost）・メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）・直ドリ対策なし・ハンドルアシストなしは未変更。チー牛・チーズ牛丼・ハンドルアシストの語はclient/src内0件。今回追加した表示文に指示語・英語表記なし。
- 未確認: 実機（Intel N100含む）FPS・手触り・ドパ、BGM・打撃音の聞こえ方、390×590実寸（プローブは390×844）、軽量/パフォーマンス/きれいMAXの実画面（分岐はコードで確認）、実画面で勝って切り上げ/続行ボタンを押す通し（付与・購入・保持は出荷コード駆動で確認）、実プレイヤー勝率、他AIの単作水準再判定（「単作で売れる」とは名乗らない）。公開pushはしていない。

## 星屑PK対決 条件スライス（2026-12-21）

他AIの単作水準判定で「作り直せば可」となった星屑PK対決の条件を潰すスライス。キーパー8人の描き分け、戦い方3種（勝ち抜き挑戦・真剣勝負の追加）、精算是正を実施。公開pushはしていない（最後にまとめて）。

### 実装
- キーパー8人の固有化（play.ts PkKeeperDef に signature=得意な読み・habit=構え・look を追加、選択画面にも表示）: ポチ「左へ跳びつく読み／大きく広げた両手」、ミケ「真ん中残りの我慢／低く構えた両手」、ゴロ「大きな体での範囲／肩を張った構え」、ハヤテ「蹴ってからの伸び／つま先立ちの構え」、ヨミ「蹴る癖の読み／片手を前に出した構え」、シズク「フェイントへの冷静さ／静かに構えた両手」、ホシオ「読みと反応の両立／星冠を戴いた構え」、マモル「全てを読む守り／影に溶ける構え」。
- 描画（versus-games-ui.tsx drawPkStadium / drawPkKeeper）: 8人それぞれ耳・被り物（後ろ向き帽子／リボン／鉢巻／バイザー／傾けた帽子／雫ピン／星冠／フード＋金の輪）、顔（目・眉・髭・頬・顎の房・光る目・ウインク・半目）、ユニフォーム柄（横縞／水玉／左右半分＋帯／斜め襷／目の紋章／波線／星紋章＋V字／金縁＋マント）、背番号、構えごとのグローブ位置、尻尾の揺れ、跳ぶ時の腕の伸び・真ん中残りの両手上げ、セーブ時のグローブ閃光、倒された時の開いた口。球場8景（星屑=三角旗と星／月見=大きな月と提灯／岩山ドーム／疾風=風の筋となびく旗／夕凪=夕日と海のきらめき／霧=流れる霧の帯／星冠=星の輪のアーチ／守護神ドーム=骨組みと金の柱）。ゴール奥行き・菱形ネット・ゴール時にネットが膨らむ・隅ゾーンの星印。ボールは弧の軌道・五角形パッチと回転・強蹴りの残像・影、セーブ時はグローブから跳ね返り、ゴール時はネットの中で小さくなる。蹴る脚の振り抜き、スポットの土煙、セーブ/ゴールの衝撃リング、狙い印の星。軽量は観客・照明の光・芝の斑点・残像・土煙を省略、パフォーマンスは白背景に平面シルエット（輪郭の描き分けは残す）。きれいMAXの解像度は未変更（キャンバス720×420のまま）。AI画像は不使用。
- 戦い方3種（他の条件スライスと同型）: 一騎打ち（従来）／勝ち抜き挑戦（参加費1回で連続、勝つたび「次のキーパーへ進む／ここで切り上げる」選択、連勝ボーナス星屑 wins×(wins−1)、倒した全員に再戦学習+1、負け試合の得点は半分の重みで混ぜる）／真剣勝負（撃破済みキーパー限定・再戦学習を一段締めた条件・蹴の星屑1.5倍・得点÷1.15で正規化、未撃破選択時は一騎打ちに切り替わり画面に明記）。最高記録 pkStreakBest（勝ち抜き最高連勝）・pkShinBestTier（真剣勝負最高撃破）をセーブに追加し、転生後も保持。最多ゴールは勝ち抜きでも1試合の最多で記録。
- 精算是正（play.ts）: 得点換算 pkScoreMul 0.55→0.44。換算除数 pkScoreDivisor(強化合計Lv, 道具power)=1+0.85×(min(90,合計Lv)/90)^1.3+道具power×0.02 を新設（強化なし・道具なしで1.0、最大構成90Lv・power11で約2.07）。選択画面に「永続強化と道具が強いほど広場の得点は割り引かれる。強化は勝ちやすさと蹴の星屑に効く」と明記。再戦学習を締め直し: 目標点×1.14/Lv、届く範囲×1.04、読み×1.18、反応+0.022/Lv（上限0.55）、フェイント弱さ×0.86。勝ち抜き得点の連勝上乗せは上限36・12×(連勝−1)（当初54/18では勝ち抜き精算0.93倍と上限に近かったため抑制）。

### 計測（出荷コードの関数を直接importしたシミュレーション、固定シード）
プレイヤーモデル: 最大構成=永続強化6種Lv15（合計90Lv）・道具power11・毎回フェイントして重心の反対の隅を狙う・パワー平均82/σ6。精算はライバル目標850点・普通（報酬1.12倍）・ライバルの調子の振れ・ボーナス合計上限1.18倍・負け上限0.92倍・引き分け上限0.98倍まで含む最悪側。是正前は最大構成・上手いの得点平均1,700〜1,944点で精算期待値2.0倍超、無作為入力でも1.6倍前後で黒字だった。
- 一騎打ち（最大構成・上手い、各条件3,000試合、勝率/精算平均）: ポチ Lv0 100%/0.65・Lv1 100%/0.58・Lv2 100%/0.53・Lv3 100%/0.57・Lv4 96%/0.52・Lv5 78%/0.54・Lv8 2%/0.38。ミケ 100%/0.60・100%/0.65・98%/0.67・90%/0.62・71%/0.57・36%/0.56・0%/0.45。ゴロ 100%/0.71・100%/0.76・96%/0.67・82%/0.65・47%/0.58・12%/0.57・0%/0.38。ハヤテ 100%/0.81・96%/0.72・78%/0.73・46%/0.66・12%/0.64・0%/0.53・0%/0.36。ヨミ 97%/0.81・85%/0.82・79%/0.74・46%/0.72・13%/0.62・0%/0.55・0%/0.33。シズク 95%/0.82・71%/0.76・45%/0.76・9%/0.67・0%/0.57・0%/0.44・0%/0.39。ホシオ 88%/0.83・68%/0.81・40%/0.75・4%/0.61・0%/0.51・0%/0.47・0%/0.34。マモル 57%/0.71・23%/0.64・1%/0.47・0%/0.46・0%/0.51・0%/0.49・0%/0.37。一騎打ち精算最大0.833倍（同格0.965倍以下）。
- 勝率85%超の範囲（勝利周回として許容）: ポチLv0〜4、ミケLv0〜3、ゴロLv0〜2、ハヤテLv0〜1、ヨミLv0（Lv1は85%ちょうど）、シズクLv0、ホシオLv0。マモルは初戦から57%。85%未満へ崩れる再戦段階: ポチLv5、ミケLv4、ゴロLv3、ハヤテLv2、ヨミLv2、シズクLv1、ホシオLv1、マモル初戦。全員Lv5までに85%未満。理由: 育ち切った状態で下位キーパーに挑む勝利周回として許容する。初戦から85%未満にすると初心者の初戦が窮屈になるか、強化が有利にならない。同じキーパーを狩り続ける確実な勝ちは再戦学習で崩れ、勝率が高い範囲でも精算期待値は0.83倍以下でコイン稼ぎにならない。
- 真剣勝負（最大構成・上手い、再戦Lv0+1条件、通常Lv0と比較）: ポチ 勝率100%・精算0.43倍・星屑75.0個（通常0.59倍・50.2個）、ゴロ 97%・0.51・93.3個（通常0.67・64.1個）、ヨミ 87%・0.54・108.4個（通常0.86・78.6個）、ホシオ 64%・0.57・105.6個（通常0.85・84.1個）、マモル 20%・0.47・62.3個（通常0.65・65.5個）。全て一騎打ち以下の精算で、勝てる相手では星屑が増える。
- 勝ち抜き挑戦（最大構成・上手い、各1,500回）: 1人目から完走狙い 平均7.0連勝・完走44%・精算0.89倍・星屑561個、2連勝切り上げ 0.67倍・109個、3連勝切り上げ 0.72倍・179個、5人目から完走狙い 平均3.1連勝・完走49%・0.75倍・291個、2周目（全員再戦Lv1）平均6.1連勝・完走15%・0.74倍・475個、3周目（全員再戦Lv2）平均4.3連勝・0.69倍・312個。全戦い方で0.965倍以下。
- 序盤モデル: 初心者（フェイントなし・パワー平均70/σ16・強化なし）対ポチ初戦 勝率79%・得点中央値642・精算0.62倍、対ミケ 44%・688点・0.72倍。普通（フェイントあり・平均78/σ12）対ポチ 94%・764点・0.88倍、対ミケ 67%・812点・0.99倍。上手い・強化なし（平均82/σ8）対ポチ 95%・793点・0.95倍、対ミケ 80%・823点・1.00倍。換算除数は強化なし・道具なしで1.0のため序盤得点は割り引かれない（係数0.44自体は全員に掛かる）。序盤の上手い初戦が約1.0倍なのは初戦のみで、再戦学習で崩れる。
- 無作為入力（最大構成、狙い無作為・パワー平均55/σ30）: 全キーパーで得点平均466〜527点、精算最大0.389倍で黒字にならない。放置: 全キーパーで0点・星屑0個・精算0倍。
- 限界: 狙いとパワーの上手さを分布で抽象化したシミュレーションで、実プレイヤーの勝率・精算そのものではない。

### 通し証拠
- 実画面（プローブ、390幅モバイル）: タイトル→遊び広場（コイン150枚、公開11種表示）→星屑PK対決タブ（説明文に戦い方3種、ライバル普通・目標約850点、参加費100枚）→参加費100枚で開始→選択画面（戦い方3ボタンと説明文、上位キーパーは「前のキーパーに勝つと開く」で無効、キーパーカードに得意な読みと構え、永続強化6種は星屑不足で無効・価格10/10/9/9/8/12個）→勝ち抜き挑戦を選んで開始→対戦画面（勝ち抜き0連勝中・1/10本・得点0/1200・持ち帰り予定のHUD、星屑スタジアムとポチの姿、狙い6ボタン・フェイント・パワー／蹴る）→狙い・フェイント・パワー操作で10本蹴り（ゴール4本・隅1本、強さ86〜99）→精算画面「PK勝ち抜き挑戦0連勝（ゴール4本・蹴の星屑+3個）351点、得点351・参加費100枚、参加費の一部が戻った、コイン合計68.7枚、機械ライバル（普通）の689点に届かなかった、レート-16」。390幅で重なり・横はみ出しなし（監査 mobile overflow 0px）。
- 出荷コード駆動（Gameクラス直接）: 勝ち抜き3連勝切り上げ相当（各試合12+13+18個+連勝ボーナス6個=49個）で最高到達3人目・キーパー1〜3の再戦Lv各1・勝ち抜き最高3連勝・最多7ゴールを記録。永続強化5種（精度/威力/読み/フェイント/集中）を各Lv1購入して残り3個、収穫12個は不足で正しく拒否。次戦反映値（狙いの散り×0.958・届く範囲×0.978・重心の本物4%・フェイント×1.048・連続上乗せ×1.04・持ち帰り×1.1）を確認。真剣勝負の勝利相当（13個×1.1×1.5=21個）で残高24個・ゴロ再戦Lv2・真剣勝負最高2人目を記録。正規化の往復で記録保持。転生実行後も蹴の星屑・永続強化・最高到達・再戦Lv・勝ち抜き最高・真剣勝負最高が残ることを確認。公開11種は defense,boss,slash,airhockey,baseball,soccerpk,boxing,pong,fishing,golf,tightrope のまま。

### 不変条件・未確認
- 静的確認: 精算式・参加費・全ベット二段確認・道具価格・広場レート・公開11種は未変更（PKの得点換算と再戦学習のみ是正）。周回基礎27枚（1F base18×1.5）・影狐55%・星屑の祭壇3,000万枚×7/Lv（game.ts altarCost）・メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）・直ドリ対策なし・ハンドルアシストなしは未変更。チー牛・チーズ牛丼・ハンドルアシストの語はclient/src内0件。今回追加した表示文に指示語・英語表記なし。
- 未確認: 実機（Intel N100含む）FPS・手触り・ドパ、BGM・効果音の聞こえ方、390×590実寸（プローブは390×844）、軽量/パフォーマンス/きれいMAXの実画面（分岐はコードで確認）、実画面で勝って切り上げ/続行ボタンを押す通し（付与・購入・保持は出荷コード駆動で確認）、実プレイヤー勝率、他AIの単作水準再判定（「単作で売れる」とは名乗らない）。公開pushはしていない。
- 証拠記録: 本スライスの追記は6452〜6479行目（追記前6450行、追記後6479行）。

## 星屑パット 条件スライス（2026-12-21）

他AIの単作水準判定で「作り直せば可」となった星屑パットの条件を潰すスライス。全18コースの描き分け、戦い方3種（連巡り挑戦・真剣巡りの追加）、精算是正を実施。公開pushはしていない（最後にまとめて）。

### 実装
- 全18コースの固有化（play-ui.tsx GOLF_SCENES）: コースごとに芝の色合い・刈り目模様（縦縞／横帯／斜め縞／市松／同心円／波／星／十字）・旗の色・縁の飾り（星屑=星、月影・三日月=三日月、星冠・王冠=冠、渦巻き=渦、双子岩=石、ジグザグ・階段=松、池ポチャ・波=葦、十字路=石灯籠、四隅=花壇、迷路=生垣、橋=橋板、宝島=貝殻、銀河=銀河の渦と星）と、ホール開始時に出る読みの一言（例「柵の隙間を抜けて右上のカップへ。深芝は転がりが鈍る」）。巡り選択カードにも3コース名を表示。
- 描画の描き分け強化: 深芝は草の束、バンカーは熊手の弧、池は水面の濃淡・睡蓮・花・葦、傾斜は急さで大きさと明るさが変わる矢印、芝の目は流れる点で別表示、柵は影付き、岩はひびと苔、カップは刈り込みの縁と内側の影、旗はコース色で星の紋章入り、縁取りのフリンジ。軽量は色合いと模様のみ（飾り・影・粒子なし）、パフォーマンスは白背景に平たい図形と「池/砂/深芝」の文字表示。きれいMAXの解像度は未変更（キャンバス720×420のまま）。AI画像は不使用。
- 戦い方3種（他の条件スライスと同型）: 一巡り（従来）／連巡り挑戦（参加費1回で連続、勝つたび「次の巡りへ進む／ここで切り上げる」選択、連勝ボーナス星屑 wins×(wins−1)、倒した全巡りに再戦学習+1、負けた巡りの得点は半分の重みで混ぜる）／真剣巡り（達成済み巡り限定・再戦学習を一段締めた条件・芝の星屑1.5倍・得点÷1.15で正規化、未達成選択時は一巡りに切り替わり画面に明記）。最高記録 puttStreakBest（連巡り最高連勝）・puttShinBestTier（真剣巡り最高）をセーブに追加し、転生後も保持。最少打数は連巡りでも1巡りの最少で記録。打たずに時間切れの場合は巡り達成にならないよう是正（従来は0打でも達成扱いで次巡りが開く不具合があった）。
- 精算是正（play.ts）: 得点換算 puttScoreMul=0.86×(1+0.01×(巡り段−1)) と換算除数 puttScoreDivisor(強化合計Lv, 道具power)=1+0.16×(min(90,合計Lv)/90)^1.3+道具power×0.008 を新設（強化なし・道具なしで除数1.0、最大構成90Lv・power11で約1.25）。従来は生得点がそのまま広場得点で、最大構成・上手いの生得点平均が巡り1で約780点・巡り6で約680点とライバル目標600点を上回っていた。選択画面に「永続強化と道具が強いほど広場の得点は割り引かれる。強化は巡りの達成と芝の星屑に効く」と明記。連巡り得点の連勝上乗せは上限36・12×(連勝−1)。

### 計測（出荷コードの物理・コース・換算関数を直接importしたシミュレーション、固定シード）
プレイヤーモデル: 最大構成=永続強化6種Lv15（合計90Lv）・道具power11、上手い=同じ物理で角度・強さ・回転を探索して最善手を選び実行誤差（角度σ1.1度・強さσ2.8）を加えた上限寄りモデル（実プレイヤーは予測の点が最大1.3秒分しか見えないため実際は下がる見込み）。精算はライバル目標600点・普通（報酬1.12倍）・ライバルの調子の振れ・ボーナス合計上限1.18倍・負け上限0.92倍・引き分け上限0.98倍まで含む最悪側。各条件16巡り。
- 一巡り（最大構成・上手い、巡り達成率/平均打数/換算得点/精算平均）: 巡り1 Lv0 100%/5.0打/524点/0.994、Lv1 100%/5.3/511/0.649、Lv2 81%/5.4/515/0.681、Lv3 94%/5.2/531/0.746、Lv5 69%/6.4/465/0.524、Lv8 56%/6.6/456/0.467。巡り2 75%/6.8/466/0.769、94%/6.4/476/0.642、38%/8.1/414/0.495、56%/7.4/442/0.505、38%/7.2/448/0.561、56%/6.3/489/0.628。巡り3 75%/8.3/413/0.522、31%/10.3/317/0.299、88%/7.2/458/0.556、31%/8.9/376/0.299、25%/9.8/336/0.366、19%/9.7/350/0.298。巡り4 56%/11.2/320/0.276、75%/8.9/416/0.442、69%/8.9/415/0.596、50%/11.2/303/0.213、19%/12.5/256/0.213、6%/10.6/343/0.384。巡り5 63%/9.4/463/0.780、56%/10.1/433/0.566、38%/9.8/442/0.441、44%/10.6/415/0.481、50%/9.9/441/0.580、56%/9.8/453/0.615。巡り6 88%/9.9/461/0.605、94%/9.7/476/0.718、75%/9.7/465/0.672、31%/11.6/380/0.353、38%/9.9/468/0.694、13%/12.2/353/0.322。
- 精算期待値の確認: 16巡り標本では巡り1 Lv0が0.994倍と出たが、これはライバルの調子の振れを含む標本誤差（精算の標準偏差約0.45、平均の誤差約0.11）。得点ごとにライバルの振れを60回平均した期待値では最悪条件でも巡り1 Lv0 0.835倍、巡り1 Lv3 0.795倍、巡り5 Lv0 0.619倍、巡り6 Lv2 0.641倍で、全条件0.965倍以下。
- 達成率85%超の範囲（勝利周回として許容）: 巡り1のLv0〜3（81〜100%）、巡り6のLv0〜1（88〜94%）ほか標本で単発に超える条件（巡り2 Lv1・巡り3 Lv2）。全巡りとも再戦Lv5までに69%以下へ崩れる（巡り1 Lv5 69%・Lv8 56%）。理由: 育ち切った状態で序盤の巡りを回る勝利周回として許容する。初戦から85%未満にすると強化なしの初戦が窮屈になるか、強化が有利にならない。同じ巡りを狩り続ける確実な勝ちは再戦学習（目標打数の締め・傾斜と芝の目×(1+0.22×Lv)・カップ縮小）で崩れ、達成率が高い範囲でも精算期待値は0.84倍以下でコイン稼ぎにならない。
- 真剣巡り（最大構成・上手い、再戦Lv0+1条件、通常Lv0と比較）: 巡り1 達成94%・精算0.597倍・星屑45.9個（通常0.926倍・35.3個）、巡り3 44%・0.305・34.9個（通常0.528・32.8個）、巡り6 94%・0.430・93.9個（通常0.539・69.6個）。全て一巡り以下の精算で、星屑は増える。
- 連巡り挑戦（最大構成・上手い、各16回）: 巡り1から完走狙い 平均2.5連勝・完走13%・精算0.607倍・星屑117個、2連勝切り上げ 0.669倍・68個、3連勝切り上げ 0.738倍・96個、巡り4から完走狙い 平均1.3連勝・完走31%・0.346倍・79個、2周目（全巡り再戦Lv1）平均3.1連勝・完走25%・0.562倍・142個、3周目（全巡りLv2）平均1.8連勝・0.698倍・72個。全戦い方で0.965倍以下。
- 序盤モデル（強化なし・道具なし、巡り1/2）: 初心者（角度σ3.2度・強さσ7.0）達成31%/6%・換算395/391点・精算0.448/0.431倍、普通（σ2.0度・σ4.5）19%/69%・438/515点・0.523/0.731倍、上手い（σ1.1度・σ2.8）63%/50%・501/501点・0.770/0.639倍。換算除数は強化なし・道具なしで1.0のため序盤得点は割り引かれない（係数0.86自体は全員に掛かる）。
- 無作為入力（最大構成、角度・強さ・回転すべて無作為、各60巡り）: 巡り1 達成2%・換算144点・精算0.080倍、巡り3 2%・150点・0.087倍、巡り6 0%・74点・0.033倍で黒字にならない。放置: 0打で0点・芝の星屑0個・精算0倍。
- 限界: 最善手探索つきの上限寄りモデルで、実プレイヤーの達成率・精算そのものではない。16巡り標本のため達成率に数%〜10%超の誤差があり、再戦Lvの並びに単調でない箇所がある。

### 通し証拠
- 実画面（プローブ、390幅モバイル）: タイトル→遊び広場（コイン150枚、公開11種表示）→腕試し→星屑パットタブ（説明文に戦い方3種、ライバル普通・目標約600点、参加費100枚）→参加費100枚で開始→選択画面（戦い方3ボタンと説明文、巡りカードに目標打数と3コース名、未解放巡りは「前の巡りを達成すると開く」、永続強化6種は星屑不足で無効・価格10/9/9/10/9/12個）→連巡り挑戦を選んで開始→プレイ画面（連巡り0連勝中・星屑の巡り1/3ホール・星屑グリーン基準3打・合計0打/目標8打のHUD、縞の刈り目と星の飾り・傾斜の矢印・深芝の草束・苔の岩・金の旗、読みの一言、角度/回転/強さ操作）→打つ操作で3ホール18打（6打×3）→精算画面「連巡り挑戦0連勝（合計18打・芝の星屑+0個）82点、得点82・参加費100枚、参加費の一部が戻った、コイン合計52枚、機械ライバル（普通）の487点に届かなかった、レート-16」。390幅で重なり・横はみ出しなし（監査 mobile overflow 0px）。
- 出荷コード駆動（Gameクラス直接）: 連巡り3連勝切り上げ相当（各巡り10+13+16個+連勝ボーナス6個=45個）で最高到達3巡り目・巡り1〜3の再戦Lv各1・連巡り最高3連勝・最少7打を記録。永続強化4種（パター/芝読み/回転/カップ）を各Lv1購入して残り7個、静か9個・収穫12個は不足で正しく拒否。次戦反映値（溜まる速さ×0.948・予測0.58秒・回転×1.090・カップ+0.9px・芝の目×0.925・持ち帰り×1.1）を確認。真剣巡りの勝利相当（11個×1.5=17個）で残高24個・月影の巡り再戦Lv2・真剣巡り最高2巡り目を記録。正規化の往復で記録保持。転生実行後も芝の星屑・永続強化・最高到達・再戦Lv・連巡り最高・真剣巡り最高が残ることを確認。公開11種は defense,boss,slash,airhockey,baseball,soccerpk,boxing,pong,fishing,golf,tightrope のまま。

### 不変条件・未確認
- 静的確認: 精算式・参加費・全ベット二段確認・道具価格・広場レート・公開11種は未変更（パットの得点換算のみ新設）。周回基礎27枚（1F base18×1.5）・影狐55%・星屑の祭壇3,000万枚×7/Lv（game.ts altarCost）・メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.ts）・直ドリ対策なし・ハンドルアシストなしは未変更。チー牛・チーズ牛丼・ハンドルアシストの語はclient/src内0件。今回追加した表示文に指示語・英語表記なし。
- 未確認: 実機（Intel N100含む）FPS・手触り・ドパ、BGM・打球音・カップイン音の聞こえ方、390×590実寸（プローブは390×844）、軽量/パフォーマンス/きれいMAXの実画面（分岐はコードで確認）、全18コースの実画面（実画面で見たのは星屑グリーンのみ、他は景色テーブルと描画コードで確認）、実画面で勝って切り上げ/続行ボタンを押す通し（付与・購入・保持は出荷コード駆動で確認）、実プレイヤー達成率、他AIの単作水準再判定（「単作で売れる」とは名乗らない）。公開pushはしていない。
- 証拠記録: 本スライスの追記は6481〜6509行目（追記前6479行、追記後6509行）。

## 星屑エアホッケー 条件スライス（2026-12-21）

他AIの単作水準判定で「作り直せば可」となった星屑エアホッケーの条件を潰すスライス。相手8人の描き分け、戦い方3種（勝ち抜き挑戦・真剣勝負の追加）、精算是正を実施。公開pushはしていない（最後にまとめて）。セーブ削除・費用発生操作なし。

### 実装
- 不具合是正: 相手の奇数段（コロ・ゴン太・シノン・ユキオ）の速さと守備のずれが卓球側の数値（速さ1.05など）に化けており、ほぼ動かない相手に放置でも勝てる状態だった。速さ252/282/318/355/392/428/462/495、ずれ96/86/72/58/52/46/43/40へ単調な段階に直した（前回作り直し記録の「速さ252→495・ずれ88→40」の範囲内）。
- 相手8人の固有化（play.ts HockeyOpponentDef に signature=得意な読み・stance=構え・look を追加、選択カードにも表示）: コロ「真ん中を守る素直さ／低く構えた両手」、ミズキ「左右の往復／つま先立ちの構え」、ゴン太「重い押し込み／肩を張った構え」、タテハ「壁際の拾い／盾を前に出した構え」、シノン「打つ直前の狙い替え／面で顔を隠した構え」、ハヤブサ「壁反射の角度／襟巻をなびかせた構え」、ユキオ「緩急の使い分け／星冠を戴いた静かな構え」、星氷王「全ての技の読み／影に溶ける構え」。
- 描画（versus-games-ui.tsx drawHockeyScenery / drawHockeyFigure）: 台8景（星屑=星空と中央の星、月見=三日月と提灯列、岩山=雪帽子の岩峰、滝=流れる滝の筋と水面、夕凪=夕日と波、疾風=流れる風の筋、星冠=星の輪、氷王=氷の結晶）、氷面の傷の弧、両脇の板と留め具、ゴール口の菱形ネットと赤い両柱。相手は耳の形8種・肩と外套・揺れる尻尾・頬・眉と口（勝っている/負けているで表情が変わる）・従来の装飾（鉢巻/リボン/帯/盾/面/襟巻/冠/星冠）で描き分け、自分の狐も耳・尻尾・パックを追う目を持つ。打撃は衝撃輪（強い一打ほど大きく速く、強打は放射線付き）、セーブはゴール前で速いパックを止めた瞬間に盾の弧と「セーブ！」表示と粒子、ゴールは入った側からの放射光と粒子と画面の揺れ、パックは氷に残る軌跡を引く（サーブで軌跡は消える）。軽量は景色を輪郭のみに間引き粒子・軌跡・傷を省略、パフォーマンスは白背景に平たい図形と耳・装飾の輪郭のみ。きれいMAXの解像度は未変更（キャンバス720×420のまま）。AIっぽい画像は入れていない。
- 戦い方3種（他の条件スライスと同型）: 一騎打ち（従来）／勝ち抜き挑戦（参加費1回で選んだ相手から最後まで連続対戦、勝つたび「次の相手へ進む／ここで切り上げる」選択、連勝ボーナス星屑 wins×(wins−1)、倒した全員に再戦学習+1、負けた試合の得点は半分の重みで混ざる）／真剣勝負（撃破済み相手限定・再戦学習を一段締めた条件・氷の星屑1.5倍・得点÷1.15で正規化、未撃破選択時は一騎打ちに切り替わり画面に明記）。最高記録 hockeyStreakBest（勝ち抜き最高連勝）・hockeyShinBestTier（真剣勝負最高撃破）をセーブに追加し、保存・正規化（0〜8）・HUD・転生保持・選択画面表示まで配線。既存の相手8人・台解放・再戦学習・氷の星屑の永続強化6種は不変。
- 精算是正（play.ts）: 得点換算 hockeyScoreMul を1.0系→0.7×(1+0.03×(段−1))へ下げ、換算除数 hockeyScoreDivisor(強化合計Lv, 道具power)=1+0.18×(min(90,合計Lv)/90)^1.3+道具power×0.009 を新設（強化なし・道具なしで除数1.0、最大構成90Lv・power11で約1.28）。是正前は初心者モデルでも精算約0.92倍・普通モデル約1.24倍と同格原則を超えていた。選択画面に「永続強化と道具が強いほど広場の得点は割り引かれる。強化は勝ちやすさと氷の星屑に効く」と明記。勝ち抜き得点の連勝上乗せは上限36・12×(連勝−1)。

### 計測（出荷コードの相手数値・airHockeyPlan・hockeyAim・物理・得点/換算/星屑/精算式を直接importしたシミュレーション、固定シード、各条件400試合）
選手モデル: 最大構成=永続強化6種Lv15（合計90Lv）・道具power11、上手い=マレット最高速1500・反応0.09秒・守備のずれ18・狙いのずれ26・壁反射25%・入ってくるパックを隅へ弾き返す迎撃を正確に行う上限寄りモデル（校正: 初心者モデル対コロ初戦の勝率70%、普通78%で、前回記録の初心者56%・普通79%と同水準）。精算はライバル目標850点・普通（報酬1.12倍）・ライバルの調子の振れ・ボーナス合計上限1.18倍・負け上限0.92倍・引き分け上限0.98倍まで含む最悪側。
- 一騎打ち（最大構成・上手い、勝率/得点平均/精算平均/氷の星屑平均、列は再戦Lv0/1/2/3/5/8）: コロ 84%/652/0.645/20、82/631/0.614/20、79/609/0.583/19、80/617/0.590/19、73/578/0.538/18、68/539/0.466/17。ミズキ 76/592/0.572/24、76/599/0.578/24、76/615/0.612/24、73/579/0.538/23、72/576/0.541/22、64/529/0.466/20。ゴン太 73/584/0.554/29、70/575/0.550/27、67/552/0.511/26、64/551/0.505/25、61/510/0.449/24、42/383/0.261/17。タテハ 69/575/0.550/32、67/564/0.524/31、64/551/0.505/30、63/543/0.498/29、57/488/0.397/26、48/415/0.293/22。シノン 65/575/0.556/35、59/518/0.460/32、53/495/0.432/29、56/482/0.397/30、38/381/0.255/20、24/293/0.149/13。ハヤブサ 55/514/0.461/33、52/469/0.384/31、45/433/0.333/27、45/438/0.342/27、27/325/0.197/18、17/255/0.116/10。ユキオ 51/489/0.422/35、47/427/0.320/32、38/398/0.290/26、27/325/0.197/18、15/247/0.109/10、13/237/0.095/9。星氷王 44/436/0.339/33、38/399/0.289/28、23/310/0.169/17、19/283/0.139/14、11/242/0.092/8、7/219/0.077/5。全相手×全再戦段階で精算平均0.645倍以下、同格原則約0.965倍以下を満たす。
- 勝率85%超の範囲: 最大構成・上手いでも85%を超える条件はない（最高はコロ初戦84%）。同じ相手を狩り続けると再戦学習で全相手が下がり続け、再戦Lv8では最高でもコロ68%・ミズキ64%。勝利周回として許容する範囲自体が残っていない。理由の数値: 換算率0.7は初心者初戦の精算0.67倍（下記）を確保しつつ普通モデルを0.90倍へ抑える値で、除数は強化なしで1.0のため序盤得点は除数では割り引かれない。
- 真剣勝負（最大構成・上手い、再戦Lv0+1条件、通常Lv0と比較）: コロ 勝率82%・精算0.438倍・氷の星屑30個（通常0.645倍・20個）、ゴン太 73%・0.417・43個（通常0.554・29個）、シノン 56%・0.336・46個（通常0.556・35個）、星氷王 36%・0.191・40個（通常0.339・33個）。全て一騎打ち以下の精算で、勝てる相手では星屑が増える。
- 勝ち抜き挑戦（最大構成・上手い、各400回）: 1人目から完走狙い 平均2.5連勝・完走1%・精算0.469倍・星屑95個・228秒、2連勝切り上げ 0.574倍・41個、3連勝切り上げ 0.531倍・59個、5人目から完走狙い 平均1.3連勝・完走8%・0.379倍・77個、2周目（全員再戦Lv1）平均2.4連勝・0.460倍、3周目（全員Lv2）平均2.3連勝・0.456倍。全戦い方で0.965倍以下。繰り返すほど倒した全員の再戦学習が積み上がり連勝も精算も下がる。
- 序盤モデル（強化なし・道具なし）: 初心者（最高速800・反応0.22秒・ずれ55・狙い85）対コロ初戦 勝率70%・得点中央値756・精算0.673倍、対ミズキ 63%・685点・0.620倍。普通（1100・0.15秒・35・50）対コロ 78%・903点・0.895倍、対ミズキ 76%・836点・0.897倍。上手い・強化なし対コロ 86%・994点・1.054倍（迎撃を正確に行う上限寄りモデルで、再戦学習とライバル目標の上昇で崩れる範囲）。換算除数は強化なし・道具なしで1.0のため序盤得点は割り引かれず、初心者初戦は窮屈になっていない。
- 放置・無作為は黒字にならない: 放置（最大構成）対コロ 勝率2%・得点中央値137・精算0.033倍・氷の星屑0.5個、対星氷王 4%・231点・0.056倍・2.7個（跳ね返りの偶然のみ）。無作為（行き先を無作為に決める、最大構成）対コロ 3%・115点・0.050倍・3.5個、対星氷王 4%・80点・0.041倍・3.3個。
- 限界: 迎撃の正確さを前提にした上限寄り選手モデルのシミュレーションで、実プレイヤーの勝率・精算そのものではない。勝率の絶対値は前回記録のモデルと前提が異なるため、精算期待値と再戦学習で崩れる段階の比較に使う。

### 通し証拠
- 実画面（監査プローブ390幅、代替寸法390×844。390×590ちょうどはプローブ寸法固定のため未実測）: タイトル→対戦アリーナ→遊び広場（コイン150枚、公開11種、星屑エアホッケー選択中）→参加費100枚で開始（コイン50枚）→相手/戦い方/永続強化選択（戦い方3ボタンと説明文、コロの得意な読みと構え、速さ252・ゴールの幅228、未解放表示、永続強化6種の現在→次の数値と価格10/10/9/9/8/12個、割り引きの明記）→勝ち抜き挑戦を選んで開始→対戦画面（勝ち抜き0連勝中・駆け出しコロ・得点と残り秒と持ち帰り予定のHUD、星屑リンクの星空と中央の星、コロの鉢巻と耳、自分の狐の耳、ゴール演出の文字と粒子）→入力せず放置で精算「エアホッケー勝ち抜き挑戦0連勝（壁反射ゴール0回・氷の星屑+0個）119点、得点119・参加費100枚、参加費の一部が戻った、コイン合計52.1枚、機械ライバル（普通）の689点に届かなかった、レート-16」。重なり・横はみ出しなし（監査mobile overflow 0px）。放置で黒字にならない。
- 出荷コード駆動（Gameクラス直接）: 勝ち抜き3連勝切り上げ相当（各試合12+15+18個+連勝ボーナス6個=氷の星屑51個）で最高到達3人目・相手1〜3の再戦Lv各1・勝ち抜き最高3連勝・最速勝利52秒を記録しHUDにも反映。永続強化5種（大きさ/速射/守り/読み/静けさ）を10/10/9/9/8個で購入して各1段・残り5個、収穫12個は不足で正しく拒否。次戦反映値（半径+1・速射×1.036・守り-2・読み0.08秒・静けさ×0.986・持ち帰り×1.1）を確認。得点式（5-2コロ戦 強化なし994点・最大構成777点・除数最大1.279、勝ち抜き3連勝744点、3連勝後に負け684点）を確認。真剣勝負の勝利相当（13個×1.5切り捨て=19個）で残高24個・ミズキ再戦Lv2・真剣勝負最高2人目を記録。正規化の往復で記録保持。転生実行後も氷の星屑24個・永続強化5種1段・最高到達・再戦Lv・勝ち抜き最高3連勝・真剣勝負最高が全て残ることまで確認。公開11種は defense,boss,slash,airhockey,baseball,soccerpk,boxing,pong,fishing,golf,tightrope のまま。
- 手触り所見: 選択画面で相手の得意な読み・構え・速さ・ゴールの幅が読め、戦い方の説明と割り引きの明記がある。対戦画面は星空の台・相手の姿・自分の狐・得点演出で向きと状況が分かる。懸念: 演出が重なる瞬間は画面が賑やかで、パックの軌跡と粒子の強さは実機で確かめたい。実機でのドラッグの気持ちよさ、フェイントの傾きの読みやすさ、BGMと命中音・セーブ音の聞こえ方は未確認。

### 不変条件・核心回帰
- 精算式（放置0倍・負け上限0.92倍・引き分け上限0.98倍・同格還元率約96.5%）・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種（defense/boss/slash/airhockey/baseball/soccerpk/boxing/pong/fishing/golf/tightrope）は未変更。エアホッケーの得点換算と相手数値の是正のみ。稼ぎ額表示は出しておらず、コイン表示は既存の合計のみ。
- 本編・経済・スロット・レースのコードは未変更（game.tsの変更はエアホッケー記録2件の保存配線と付与拡張のみ）。静的確認: 新規1Fクリア基礎27枚、影狐55%、星屑の祭壇3,000万枚×7/Lv（game.ts altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10）、直ドリ対策は廃止済み（race.tsのコメントのみで対策コードなし）・ハンドルアシストなし、チー牛・チーズ牛丼・ハンドルアシストの語はclient/src内0件、エアホッケー節の表示文に指示語0件・英語表記なし。

### 確認済み
- 相手8人の得意な読み・構え・耳と装飾・表情、台8景、打撃・セーブ・ゴールの演出、奇数段の相手数値の是正、勝ち抜き挑戦（切り上げ選択・連勝ボーナス星屑・全員への再戦学習）と真剣勝負（再戦+1・星屑1.5倍・得点正規化）の実装と記録保存、得点換算の是正、全戦い方で最大構成・上手いの精算期待値0.645倍以下（同格0.965倍以下）の計測、全相手×再戦段階の勝率計測（85%超なし）と初心者・普通の勝率併記、放置・無作為で黒字にならないこと、390幅実画面（入口→参加費→選択→対戦→放置負け精算まで重なり・横はみ出し0）、勝ち相当の付与→解放→購入→不足拒否→次戦反映値→真剣勝負付与→転生後保持の本体駆動、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、実プレイヤーでの勝率・精算（シミュレーション推定。迎撃を正確に行う上限寄りモデル）、390×590実寸、軽量・パフォーマンス・きれいMAX各設定での実画面の見え方（分岐はコードで確認）、全8台の実画面（実画面で見たのは星屑リンクのみ、他は景色テーブルと描画コードで確認）、実画面で勝って切り上げ/続行ボタンを押す通し（付与・購入・保持は本体駆動で確認済み）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。
- 証拠記録: 本スライスの追記は6511〜6546行目（追記前6509行、追記後6546行）。

## 星屑卓球 条件スライス（2026-12-21）

他AIの単作水準判定で「作り直せば可」となった星屑卓球の条件を潰すスライス。相手8人の描き分け、戦い方3種（勝ち抜き挑戦・真剣勝負の追加）、精算是正を実施。公開pushはしていない（最後にまとめて）。セーブ削除・費用発生操作なし。

### 実装
- 相手数値の是正: 段順に強さが並んでおらず、最大構成・上手いモデルで3人目96%・4人目99%・8人目88%勝てて、再戦学習を積んでも6・8人目は弱くならない（狙いの広さと横回転で自分の返球が台外へ出る）状態だった。足の速さ・読みのずれ・返球のずれ・反応・球の速さ・狙いの広さ・横回転を段順に直し（勝率は下の計測表）、再戦学習の上限（足の速さ最大1.75倍・球の速さ下限0.82倍・狙いの広さ上限0.72、返球の狙いは台の縁の内側まで）を入れて高段階の跳ね返りを止めた。
- 相手8人の固有化（play.ts PongOpponentDef に signature=得意な球質・stance=構え・look を追加、選択カードにも表示）: ポポ「真ん中へ素直に返す球／ラケットを体の前で構える」、ミント「足で拾って速く弾く球／つま先立ちで前へ構える」、ゴンゾウ「重く速い一打／肩を張って後ろへ構える」、シズク「重い下回転の粘り／台から離れて低く構える」、ハヤテ「台の近くで弾く速攻／台に張り付いて前で構える」、ツバキ「横回転で曲がる球／面で顔を隠して構える」、ライガ「高い球を叩く一打／襟巻をなびかせて構える」、星球王「全ての技の読みと球質／影に溶ける静かな構え」。
- 描画（extra-games-ui.tsx drawPongScenery / drawPong）: 台8景（星屑=星と輪、月見=三日月と提灯列、岩山=雪帽子の岩峰、滝=流れる水の筋と水面、疾風=流れる風の筋、夕凪=夕日と波、星冠=回る星の輪、星球=氷の結晶）、台の幕板と脚、ネットの目。相手は耳の形4種・体の大きさと構えの傾き・揺れる尻尾・頬・球を追う目・勝っている/負けているで変わる眉と口・従来の装飾（鉢巻/リボン/帯/襟巻/帽子/面/冠/星冠）で描き分け。打球は衝撃輪（スマッシュは金の粒子付き）、得点は入った側の色の粒子、球の回転は球面の回る弧と色で見える。軽量は景色を輪郭寄りに間引き粒子・輪・軌跡を省略、パフォーマンスは白背景に平たい図形と耳・装飾のみ。きれいMAXの解像度は未変更（キャンバス720×420のまま）。AIっぽい画像は入れていない。
- 戦い方3種（他の条件スライスと同型）: 一騎打ち（従来）／勝ち抜き挑戦（参加費1回で選んだ相手から最後まで連続対戦、勝つたび「次の相手へ進む／ここで切り上げる」選択、連勝ボーナス星屑 wins×(wins−1)、倒した全員に再戦学習+1、負けた試合の得点は半分の重みで混ざる）／真剣勝負（撃破済み相手限定・再戦学習を一段締めた条件・回転の星屑1.5倍・得点÷1.15で正規化、未撃破選択時は一騎打ちに切り替わり画面に明記）。最高記録 pongStreakBest（勝ち抜き最高連勝）・pongShinBestTier（真剣勝負最高撃破）をセーブに追加し、保存・正規化（0〜8）・HUD・転生保持・選択画面表示まで配線。既存の相手8人・台解放・再戦学習・回転の星屑の永続強化6種は不変。
- 精算是正（play.ts）: 得点換算 pongScoreMul を1.0系→0.6×(1+0.03×(段−1))へ下げ、換算除数 pongScoreDivisor(強化合計Lv, 道具power)=1+0.14×(min(90,合計Lv)/90)^1.3+道具power×0.007 を新設（強化なし・道具なしで除数1.0、最大構成90Lv・power11で約1.22）。是正前は最大構成・上手いで精算最大約1.75倍、初心者モデルでも1人目約1.62倍と同格原則を超えていた。選択画面に「永続強化と道具が強いほど広場の得点は割り引かれる。強化は勝ちやすさと回転の星屑に効く」と明記。勝ち抜き得点の連勝上乗せは上限36・12×(連勝−1)。

### 計測（出荷コードの pong-core 物理・相手数値・得点/換算/星屑/精算式を直接importしたシミュレーション、固定シード、各条件200試合）
選手モデル: 最大構成=永続強化6種Lv15（合計90Lv）・道具power11、上手い=球の落ち先を予測して構え（読みのずれσ0.045台幅・反応0.045秒）、相手の弱点に合わせた球種（下回転に弱い相手にはカット、上回転に弱い相手にはドライブ、高い球はスマッシュ）を相手の反対側へ打つ上限寄りモデル（実プレイヤーは予測が目視のため実際は下がる見込み）。精算はライバル目標800点・普通（報酬1.12倍）・ライバルの調子の振れ・ボーナス合計上限1.18倍・負け上限0.92倍・引き分け上限0.98倍まで含む最悪側。
- 一騎打ち（最大構成・上手い、勝率/得点平均/精算平均/回転の星屑平均、列は再戦Lv0/1/2/3/5/8）: ポポ 98%/502/0.368/24.7、73/402/0.271/20.7、49/304/0.182/16.9、21/170/0.080/11.6、9/114/0.041/9.1、8/111/0.040/9.0。ミント 75/425/0.300/26.4、39/264/0.149/17.6、25/184/0.089/13.8、20/169/0.074/12.8、17/137/0.060/11.5、12/118/0.044/10.2。ゴンゾウ 73/432/0.311/31.9、40/280/0.175/21.2、24/214/0.115/16.0、22/206/0.105/15.5、19/177/0.091/13.9、20/192/0.097/14.7。シズク 63/417/0.309/33.2、20/196/0.106/15.9、3/80/0.025/8.1、3/71/0.021/7.9、1/54/0.011/6.8、2/66/0.019/7.5。ハヤテ 56/373/0.257/35.1、37/277/0.168/25.6、28/224/0.121/21.3、32/241/0.140/23.1、26/210/0.116/20.1、33/244/0.138/23.5。ツバキ 43/335/0.236/31.9、23/241/0.147/21.1、16/191/0.101/16.9、14/173/0.094/15.8、19/199/0.115/18.4、15/189/0.102/16.3。ライガ 46/341/0.240/36.7、44/320/0.215/35.3、39/297/0.196/32.4、38/287/0.191/31.5、39/299/0.196/32.3、41/296/0.198/33.5。星球王 27/250/0.170/26.4、21/213/0.133/22.5、12/162/0.088/16.0、14/184/0.101/17.5、14/189/0.107/17.8、11/176/0.090/15.9。全相手×全再戦段階で精算平均0.368倍以下、同格原則約0.965倍以下を満たす。
- 勝率85%超の範囲: 最大構成・上手いで85%を超えるのはポポ初戦98%のみ（勝利周回として許容する下位の範囲）。同じ相手に1勝して再戦学習が1段付くと73%へ、2段で49%へ崩れる。理由の数値: 初心者モデル（強化なし・道具なし）ではポポ初戦60%・精算0.365倍で、初戦から85%未満に寄せると初心者の初戦が窮屈になる。換算率0.6は初心者初戦の精算0.365倍を確保しつつ最大構成の精算を0.368倍以下に抑える値で、除数は強化なしで1.0のため序盤得点は除数では割り引かれない。勝率が高い範囲でも精算期待値は0.368倍以下でコイン稼ぎにならない。
- 真剣勝負（最大構成・上手い、再戦Lv0+1条件、通常Lv0と比較）: ポポ 勝率73%・精算0.205倍・回転の星屑30.7個（通常0.368倍・24.7個）、ゴンゾウ 40%・0.132・31.6個（通常0.311・31.9個）、ハヤテ 37%・0.126・38.1個（通常0.257・35.1個）、星球王 21%・0.098・33.4個（通常0.170・26.4個）。全て一騎打ち以下の精算で、勝てる相手では星屑が増える。
- 勝ち抜き挑戦（最大構成・上手い、各200回）: 1人目から完走狙い 平均2.7連勝・完走1%・精算0.312倍・星屑113個、2連勝切り上げ 0.332倍・49個、3連勝切り上げ 0.332倍・73個、5人目から完走狙い 平均0.9連勝・完走1%・0.181倍・61個、2周目（全員再戦Lv1）平均1.2連勝・0.189倍・43個、3周目（全員Lv2）平均0.6連勝・0.113倍・25個。全戦い方で0.965倍以下。繰り返すほど倒した全員の再戦学習が積み上がり連勝も精算も下がる。
- 序盤モデル（強化なし・道具なし）: 初心者（読みのずれσ0.20・反応0.20秒）対ポポ初戦 勝率60%・得点438・精算0.365倍、対ミント 52%・408点・0.333倍。普通（σ0.11・0.11秒）対ポポ 77%・516点・0.453倍、対ミント 53%・403点・0.330倍。上手い・強化なし対ポポ 80%・522点・0.459倍。換算除数は強化なし・道具なしで1.0のため序盤得点は割り引かれず、初心者初戦は窮屈になっていない。
- 放置・無作為は黒字にならない: 放置（最大構成）対ポポ・星球王とも勝率0%・得点0・精算0倍・回転の星屑0個（サーブの時間切れで失点し続ける）。無作為（行き先と打球を無作為に決める、最大構成）対ポポ 勝率0%・得点1・精算0.000倍・星屑0.3個、対星球王 0%・0点・0.000倍・0.1個。
- 限界: 落ち先予測と弱点球種を前提にした上限寄り選手モデルのシミュレーションで、実プレイヤーの勝率・精算そのものではない。200試合標本のため勝率に数%の誤差があり、再戦Lvの並びに単調でない箇所がある（ライガの再戦学習は浅く、Lv8でも41%）。

### 通し証拠
- 実画面（監査プローブ390幅、代替寸法390×844。390×590ちょうどはプローブ寸法固定のため未実測）: タイトル→遊び広場（コイン150枚、公開11種）→対戦カテゴリ→星屑卓球タブ（説明文、ライバル普通・目標約800点、参加費100枚）→参加費100枚で開始（コイン50枚）→相手/戦い方/永続強化選択（戦い方3ボタンと説明文、ポポの得意な球質と構え、星屑台・足の速さ120、未解放表示、永続強化6種の現在→次の数値と価格10/10/9/9/8/12個、割り引きの明記）→勝ち抜き挑戦を選んで開始→対戦画面（勝ち抜き0連勝中・駆け出しポポ・得点とラリーとサーブと持ち帰り予定のHUD、星屑台の星と輪、鉢巻と耳と尻尾のポポ、台とネットと自分のラケット、打球ボタン6種）→入力せず放置で精算「卓球勝ち抜き挑戦0連勝（回転の星屑+0個）0点、得点0・参加費100枚、コイン合計50枚、機械ライバル（普通）の649点に届かなかった、レート-16」。重なり・横はみ出しなし（監査mobile overflow 0px）。放置で黒字にならない。
- 出荷コード駆動（Gameクラス直接）: 勝ち抜き3連勝切り上げ相当（各試合8+11+14個+連勝ボーナス6個=回転の星屑39個）で最高到達3人目・相手1〜3の再戦Lv各1・勝ち抜き最高3連勝・最速勝利95秒を記録。永続強化4種（幅/威力/回転/足回り）を10/10/9/9個で購入して各1段・残り1個、読み8個は不足で正しく拒否。次戦反映値（届く幅+1・ドライブ飛行時間×0.988・回転×1.030・ラケット速さ×1.024）を確認。得点式（7-3ポポ戦 強化なし629点・最大構成517点・除数最大1.217、勝ち抜き3連勝504点、3連勝後に負け464点）を確認。真剣勝負の勝利相当（11個×1.5切り捨て=16個）で残高17個・ミント再戦Lv2・真剣勝負最高2人目を記録。正規化の往復で記録保持。転生実行後も回転の星屑17個・永続強化4種1段・最高到達・再戦Lv・勝ち抜き最高3連勝・真剣勝負最高が全て残ることまで確認。公開11種は defense,boss,slash,airhockey,baseball,soccerpk,boxing,pong,fishing,golf,tightrope のまま。
- 手触り所見: 選択画面で相手の得意な球質・構え・足の速さが読め、戦い方の説明と割り引きの明記がある。対戦画面は星の台・相手の姿・台とネット・自分のラケットで向きと状況が分かる。懸念: 打球ボタンの文字が2行に折れる（左ドライブ等）のは従来どおりで、粒子と衝撃輪の強さは実機で確かめたい。実機でのラケット移動の気持ちよさ、回転の弧の読みやすさ、BGMと打球音・得点音の聞こえ方は未確認。

### 不変条件・核心回帰
- 精算式（放置0倍・負け上限0.92倍・引き分け上限0.98倍・同格還元率約96.5%）・参加費・全ベット二段確認・道具の価格と段階・広場レート・公開11種（defense/boss/slash/airhockey/baseball/soccerpk/boxing/pong/fishing/golf/tightrope）は未変更。卓球の得点換算と相手数値の是正のみ。稼ぎ額表示は出しておらず、コイン表示は既存の合計のみ。
- 本編・経済・スロット・レースのコードは未変更（game.tsの変更は卓球記録2件の保存配線と付与拡張のみ）。静的確認: メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10）、チー牛・チーズ牛丼・ハンドルアシストの語はclient/src内0件、卓球節の表示文に指示語0件・英語表記なし。新規1Fクリア基礎27枚・影狐55%・星屑の祭壇3,000万枚×7/Lv・直ドリ対策なしは未変更コードのまま。

### 確認済み
- 相手8人の得意な球質・構え・耳と装飾・表情、台8景、打球・スマッシュ・得点の演出、段順の相手数値の是正と再戦学習の上限、勝ち抜き挑戦（切り上げ選択・連勝ボーナス星屑・全員への再戦学習）と真剣勝負（再戦+1・星屑1.5倍・得点正規化）の実装と記録保存、得点換算の是正、全戦い方で最大構成・上手いの精算期待値0.368倍以下（同格0.965倍以下）の計測、勝率85%超はポポ初戦のみで再戦学習1段で73%へ崩れることと初心者・普通の勝率併記、放置・無作為で黒字にならないこと、390幅実画面（入口→参加費→選択→対戦→放置負け精算まで重なり・横はみ出し0）、勝ち相当の付与→解放→購入→不足拒否→次戦反映値→真剣勝負付与→転生後保持の本体駆動、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、実プレイヤーでの勝率・精算（シミュレーション推定。落ち先予測と弱点球種を前提にした上限寄りモデル）、390×590実寸、軽量・パフォーマンス・きれいMAX各設定での実画面の見え方（分岐はコードで確認）、全8台の実画面（実画面で見たのは星屑台のみ、他は景色テーブルと描画コードで確認）、実画面で勝って切り上げ/続行ボタンを押す通し（付与・購入・保持は本体駆動で確認済み）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。
- 証拠記録: 本スライスの追記は6548〜6583行目（追記前6546行、追記後6583行）。

## 星屑釣り 条件スライス（2026-12-21）

前回監査指摘（強化なし・道具なしの「普通」でも釣り場1達成率90%・釣り場2が89%で85%未満上限の裏付けが弱い）への対応を含む。釣り場6か所・魚30種・図鑑・潮の星屑・永続強化6種は実装済みだったので、不足分だけ直した。

実装:
- 達成率の締め直し: 釣り場目標 540/580/620/660/700/760点 → 640/660/690/710/760/800点。合わせ猶予係数 釣り場1 1.25→1.15、釣り場2 1.12→1.05、釣り場3 1.02→1.0。再戦学習を強化: 合わせ猶予 0.95^段（下限0.58）→0.92^段（下限0.5）、引き 1+0.08/段（上限1.75）→1+0.16/段（上限2.2）。さらに目標点自体が再戦学習1段ごとに+40点（上限+320点）上がる `fishSpotTarget` を追加し、選択画面・HUD・達成判定の全てで同じ実効目標を表示・使用する。
- 得点換算 `fishConvertScore`（play.ts）: 広場の得点 = 素点 × 0.72×(1+0.02×(釣り場-1)) ÷ 除数。除数 = 1 + 0.22×(min(90,永続強化合計段)/90)^1.3 + 道具威力×0.009。強化なし・道具なしでちょうど1.0、最大（強化90段・道具威力11）で約1.319。釣り場達成の判定は従来どおり素点と目標点で行う。選択画面に「永続強化と道具が強いほど広場の得点は割り引かれる。強化は達成しやすさと潮の星屑に効く」と明記。
- 戦い方3種: 一釣り／連釣挑戦（参加費1回で選んだ釣り場から最後まで連続、達成のたび「次の釣り場へ進む／ここで切り上げる」選択、連勝ボーナス潮の星屑=連勝×(連勝-1)、達成した全釣り場へ再戦学習、得点は達成釣り場の平均+上限36の連勝ボーナス、届かなかった釣り場は半分の重みで混ざる）／真剣釣り（達成済み釣り場限定・再戦学習一段締め・潮の星屑1.5倍・得点÷1.15で正規化、未達成の釣り場を選ぶと一釣りになる旨を画面に明記）。最高記録 `fishStreakBest`（連釣最高連勝）・`fishShinBestTier`（真剣釣り最高達成釣り場）を保存・正規化（0〜6に制限）・HUD・転生保持へ配線し、選択画面に表示。
- 描き分け: 前アタリは二重の波紋と「前アタリ…」表示で本アタリ（大きく沈む浮き+「！」）と区別。突進・跳躍の予告は魚の周囲で縮む予告輪+文字。釣り上げは星の輪、逃がしは右へ泳ぎ去る魚の姿と波紋。魚の体に白い腹・えら曲線・胸びれ（羽ばたき）を追加（既存の体形7種・色・模様・提灯・伝説の星印は維持）。釣り場6か所の景色（池・川・蛍の湖・入り江と灯台・海・深淵の結晶）は既存を維持。軽量は粒子・予告輪・星・波紋を省き、パフォーマンスは白背景の平坦図形のまま。きれいMAXの解像度は不変。AIっぽい画像は入れていない。

計測（出荷コード駆動シミュレーション）:
- 条件: `play.ts` の `fishParams`/`fishPick`/`fishFightStep`/`fishCatchPts`/`fishShardGain`/換算/精算式と `ai.ts` のライバル得点生成を直接import。各条件400回、固定シード。最大構成=永続強化6種各15段（合計90段）+道具威力11。選手モデル: 初心者=反応平均0.45秒・前アタリ誤認25%・張り目標68・操作遅れ0.25秒、普通=0.32秒・12%・76・0.15秒、上手い=0.22秒・4%・82・0.07秒で予告にほぼ確実に緩める（上手いモデルは上限寄りで、実プレイヤーはこれより低くなる）。精算はライバル目標900・普通・報酬1.12倍・調子の振れ・合計ボーナス上限1.18・敗北上限0.92・引き分け上限0.98の不利側前提。
- 是正前: 最大構成・上手いでは精算期待値が釣り場6で約1.73倍、釣り場3〜5でも1.40〜1.60倍。普通・強化なしの達成率は釣り場1が95%・釣り場2が94%（本モデルの値。前回監査の90%/89%と同方向）。
- 是正後、上手い・最大構成（達成率/広場得点平均/精算/潮の星屑平均。再戦学習0/1/2/3/5/8段）:
  - 星屑の池: 97%/472/0.261/26.0、94%/474/0.263/25.9、86%/475/0.265/25.5、76%/480/0.271/24.7、55%/466/0.256/21.9、2%/392/0.182/12.4
  - 月影の川: 97%/531/0.330/34.7、96%/535/0.335/34.5、93%/533/0.332/33.9、85%/531/0.330/32.6、61%/533/0.333/28.1、11%/479/0.270/15.7
  - 蛍火の湖: 99%/605/0.439/48.8、98%/604/0.439/48.4、97%/610/0.445/48.3、98%/610/0.443/48.7、46%/484/0.280/28.8、18%/472/0.268/19.1
  - 潮騒の入り江: 100%/618/0.457/56.2、99%/611/0.448/55.8、99%/608/0.440/55.7、98%/613/0.450/55.9、82%/578/0.399/48.5、4%/383/0.184/11.7
  - 星冠の海: 99%/708/0.640/63.0、98%/714/0.654/62.5、61%/528/0.350/41.0、15%/401/0.203/17.4、6%/392/0.192/12.8、1%/349/0.156/9.1
  - 深淵の星海: 95%/812/0.873/72.4、66%/586/0.470/51.2、11%/306/0.136/13.0、7%/296/0.127/10.8、0%/101/0.022/2.5、0%/109/0.025/2.7
  - 全釣り場×全再戦学習段で精算0.873倍以下（同格原則 約0.965倍以下を満たす）。
- 達成率85%超の範囲と理由: 上手い・最大構成では再戦学習0〜3段で大半の釣り場が85%超。これは永続強化90段と道具最大を揃えた構成が序盤〜中盤の釣り場へ戻る勝利周回であり、精算は0.26〜0.65倍に留まる。再戦学習5段で全釣り場が85%未満へ崩れる（池55%・川61%・湖46%・入り江82%・海6%・星海0%）、8段では全て18%以下。普通・強化なし・道具なしは釣り場1が83%・釣り場2が71%・釣り場3が69%で85%未満に収まり、前回監査指摘の90%級は解消。初心者・強化なしは釣り場1が64%で入門として届く範囲。
- 真剣釣り（上手い・最大構成）: 池 達成94%・精算0.199・星屑39.1（通常97%・0.261・26.0）、湖 98%・0.324・72.8（通常99%・0.439・48.8）、星冠の海 98%・0.478・94.0（通常99%・0.640・63.0）、深淵の星海 66%・0.346・77.0（通常95%・0.873・72.4）。全て通常より精算が低く、星屑は多い。
- 連釣挑戦（上手い・最大構成、各400回）: 池から最後まで挑戦 平均5.6連勝・全達成88%・精算0.510・星屑314。2連勝で切り上げ 精算0.310・星屑63。3連勝で切り上げ 精算0.357・星屑112。入り江から挑戦 平均2.9連勝・精算0.669・星屑192。全釣り場が再戦学習1段の2周目 平均5.1連勝・全達成56%・精算0.437・星屑278。学習2段の3周目 平均3.6連勝・全達成2%・精算0.343・星屑179。
- 序盤（強化なし・道具なし、除数1.0）: 初心者 池64%/494点/精算0.294/星屑7.8、川42%/500/0.303/7.6、湖50%/491/0.304/10.5。普通 池83%/547/0.358/9.1、川71%/572/0.397/10.4、湖69%/586/0.433/13.7。上手い 池68%/489/0.282/7.8、川74%/586/0.416/10.8、湖75%/585/0.421/14.3。
- 放置・無作為（最大構成）: 放置は池・星海とも達成0%・0点・精算0倍・星屑0。無作為は池22点・精算0.003・星屑0.8、星海9点・0.001・0.2。放置・無作為で黒字にならない。

通し証拠:
- 本体駆動（出荷コードの `Game` を直接駆動）: 連釣3連勝切り上げ相当（星屑39=各釣り場分+連勝ボーナス6、達成釣り場1〜3）で潮の星屑39・最高到達3・釣り場1〜3に再戦学習1段・連釣最高3連勝・図鑑5種。永続強化4種購入（合わせ9・糸10・リール9・餌10）で残り1個、網9個は不足で拒否。次戦反映: 合わせ猶予+0.033秒・張り増加×0.973・巻き取り×1.030・珍しい魚の寄り+0.033。実効目標は池 学習0段640点/3段760点。除数は強化なし1.0/最大1.319、素点800点の換算は強化なし576点/最大437点。連釣得点は3連勝[500,550,600]で574点、3連勝+届かず300点で538点（進むと下がる）。真剣釣り達成相当で星屑+16・真剣最高=月影の川・同釣り場の学習が2段へ。保存の往復で全記録保持。転生実行後も潮の星屑・永続強化4種・最高到達・連勝記録・真剣記録・再戦学習・図鑑6種が全て残った。公開11種は不変（defense,boss,slash,airhockey,baseball,soccerpk,boxing,pong,fishing,golf,tightrope）。
- 390幅実画面（監査プローブ、実寸390×844）: タイトル→遊び広場（コイン150枚・公開11種）→釣り（ライバル普通 約900点・参加費100枚）→参加費100枚で開始（コイン50枚）→釣り場/戦い方/永続強化選択（一釣り・連釣挑戦・真剣釣りの3ボタンと説明、星屑の池 目標640点・5匹、未解放釣り場、永続強化6種の現在→次と価格9/10/9/10/9/12）→連釣挑戦を選んで開始（HUDに連釣0連勝中・星屑の池1匹目/5匹・得点0/目標640・残り149秒、池の景色・桟橋の狐・投げるボタン）→5匹とも合わせずに逃がして精算「連釣挑戦0連勝（潮の星屑+0個）0点・参加費100枚・コイン合計50枚・ライバル730点に届かず・レート-16」。重なり・横はみ出しなし（監査のモバイル横はみ出し0px）。

不変条件・核心回帰: 精算式・参加費・全ベット二段確認・道具価格・広場レート・公開11種は不変。新規1Fクリア基礎27枚・影狐55%・星屑の祭壇3,000万×7/Lv・メインスロット600/50/10/4倍空白10%強化なし（slot-logic.tsで600/50/10/4と重み3.6/14.4×6/空白10を確認）・直ドリ対策なし・ハンドルアシストなし・チー牛/チーズ牛丼/ハンドルアシストの文字列はclient/srcに0件。追加表示文に指示語・英語表記なし。公開pushはしていない（最後にまとめて公開）。

確認済み: 上記の実装・計測・本体駆動・390幅実画面の通し。未確認: 実機FPS（Intel N100含む）、実プレイの手触り・ドパ、音（BGM・合わせ音・釣り上げ音）の聞こえ方、実プレイヤーの達成率・精算（シミュレーションは上限寄りモデル）、390×590ちょうどの実寸（プローブは390×844固定）、軽量/パフォーマンス/きれいMAXの実画面（分岐はコードで確認）、釣り場6か所全ての実画面（星屑の池のみ実画面、他は景色テーブルと描画コードで確認）、実画面で達成→切り上げ/続行ボタンを押す流れ（付与・購入・保持は本体駆動で確認）、単作で売れるか（他AIの再判定待ち。「単作で売れる」とは主張しない）。

証拠行範囲: 本節はDATA-PLAN.mdの末尾に追記し、総行数と追記行範囲を読み返して照合した（追記前6583行）。

## ミニゲーム判定対応スライス（2026-12-21・公開9種化／PK駆け引き／ボス単調さ）

他AIの単作水準判定（条件一巡後）で狐の綱渡りと星屑卓球が「非公開（救済なし）」、星屑PK対決と星屑ボス討伐が「作り直せば可（単調さが最大の不足）」となったことへの対応。公開pushなし（最後にまとめて）。セーブ削除なし。

### 公開9種化
- `PLAY_PUBLISHED`（client/src/play.ts）から tightrope（狐の綱渡り）と pong（星屑卓球）を外した。公開入口は defense/boss/slash/airhockey/baseball/soccerpk/boxing/fishing/golf の9種。入口タイル・カテゴリタブ・ライバル対戦・今日のおすすめはすべて公開集合由来のため自動で対象外になる。コード・記録・永続強化・持ち帰り資源（風の星屑・回転の星屑）・道具定義は消さず保持。
- 表示整合: タイトル「遊び広場 9種類・対戦」、広場ダイアログ「厳選9種類」、課金ショップ案内「公開中9種×12段階」（PLAY_PUBLISHED.size由来）、対戦アリーナ案内から卓球を除去、遊び方説明から綱渡りを除去し厳選9種類へ更新。

### 星屑PK対決の駆け引き
- キーパー学習の強化（client/src/ai.ts keeperChoice）: 直前の蹴り方向へ最大の重みを寄せ、同じ方向の連続（ストリーク）でさらに寄る。直近3本が左・中・右へ散らばっていると読み自体が薄れる（×0.55）。高さも直前を強く覚える。
- 直前方向変更フェイント（versus-games-ui.tsx）: パワーメーターの最中も狙い方向を変えられ、蹴る直前（650ms以内）の方向変更はキーパーを示した側へ振れる（確率はキーパーのフェイント弱さ×強化×0.85、上限80%）。ただし狙いの散りは成功時×1.55・失敗時×2.6で枠外リスクが増える。早すぎる方向変更はキーパーが合わせ直し、散りだけ×1.3残る。結果文に「直前の方向変更が決まった！！」「方向変更で狙いが散って枠の外…」「方向変更を読まれて止められた！」を表示。
- 読みの癖の表示: キーパー選択カードに「読みの癖: 左寄り/右寄り/真ん中残り・直前の方向を強く/よく覚える/覚えは浅い」を追加。試合中は各本の開始文に直前の蹴り方向と「同じ方向は読まれやすい。散らすか、直前で方向を変えよう」を表示。説明文（広場タブ・選択画面）も学習と直前方向変更へ更新。

### 星屑ボス討伐の単調さ
- 怒り連撃（pve-ui.tsx）: 体力66%以下で技が増える既存の段階変化に加え、段階2では30%・段階3では45%の確率で、ボスごとの連撃の組み合わせ（例: 衝撃波→扇弾、星光柱→突進、突進→衝撃波）の2技目が短い予告（×0.62）で続く。連撃をよけ切ると隙が×1.25長くなる。段階が上がると予告自体も速くなる（段階2 ×0.96・段階3 ×0.90）。咆哮の帯表示は「怒り出した！ 技が増えて連撃も来る」「最後の力！ 速くなって連撃が増える」。
- 弱点技の読み（play.ts BossDef.weak/weakText/combo）: ボス8体それぞれに弱点技を設定（ゴレム・ポン=衝撃波、ルナモス=星降り、ウミヘビ・ナギ=突進、タテガミ騎士=星光柱、クラゲ姫=扇弾、ホムラ竜=衝撃波、ホシカン王=狙撃弾、星喰らい=突進）。弱点技のあとは隙×1.4・反撃倍率3.1、それ以外の技のあとは隙×0.88・反撃倍率2.45で、周期あたりの平均火力と戦い時間・精算が跳ねないよう相殺。選択画面に弱点技と読み方・連撃の組み合わせを表示し、予告文と隙の文にも弱点技であることを出す。
- 反撃演出: 隙への初撃で大きな文字（反撃！／弱点反撃！！）、粒子、画面の揺れ、上昇する和音を出す。弱点の隙ではさらに大きく強い。軽量・パフォーマンスでは粒子・揺れ・音の既存の間引きに従う。

### 計測（出荷コードの関数を直接importしたシミュレーション、固定シード）
条件: PKは各条件3,000試合（最大構成=永続強化6種Lv15・道具power11、パワー平均82/σ6、ライバル850点・普通1.12倍・ボーナス上限1.18倍・負け上限0.92倍）。ボスは周期モデル各800戦（最大構成・上手い=回避成功を予告長で増減、ライバル900点。有効火力は前回スライス記録の戦い時間約108〜110秒に合わせて校正した抽象化で、実プレイヤーの勝率そのものではない）。
- PK学習の効き（最大構成）: 同じ右上を繰り返すとゴール平均5.35本・セーブ4.45本（1人目）、散らすとゴール7.97本・セーブ1.84本。8人目でも繰り返しはゴール2.88本・セーブ6.92本・勝率0%、散らすとゴール7.87本・勝率66%。繰り返しが止められやすく、散らすと通りやすい。
- PK直前方向変更のみで攻めるモデル: 1人目ゴール7.88本だが枠外1.32本、8人目ゴール6.30本・枠外2.00本・勝率23%。振れる代わりに枠外が増える設計どおり。
- PK精算: 全キーパー×再戦Lv0/1/3/5×攻め方3種（フェイント散らし・直前方向変更・散らし）の最大は0.733倍（同格原則約0.965倍以下）。無作為入力は最大0.293倍、放置は0点・精算0倍。序盤（強化なし）1人目勝率84%・精算0.609倍で窮屈になっていない。
- ボス戦い時間（最大構成・上手い・初戦）: 1体目91秒・2体目100秒・3体目101秒・4体目110秒・5体目102秒・6体目102秒・7体目105秒・8体目112秒で90〜115秒帯。変更前後を同じモデルで比べると時間は約4%短く、精算は下がる側（弱点の隙が効く分、連撃と通常隙の短縮で相殺）。
- ボス精算: 全ボス×再戦Lv0/1/3/5/8の最大0.707倍（0.965倍以下）。放置は0点・討伐の星屑0個・精算0倍。無作為は最大0.169倍で黒字にならない。

### 通し確認（390幅実画面、プローブ390×844）
- タイトル「遊び広場 9種類・対戦」→遊び広場（公開中9種×12段階、タイルは防衛戦・ボス討伐・剣戟アリーナ・エアホッケー・バッティング・PK対決・ボクシング・釣り・パットの9種、綱渡り・卓球のタイルなし）→PK対決タブ（学習と直前方向変更の説明文）→参加費100枚→キーパー選択（読みの癖の表示）→試合開始→右上を狙ってパワー開始→左上へ直前方向変更して蹴る（キーパーは右へ跳び、狙いが散って枠外。方向変更と枠外リスクの両方を実画面で確認）→途中終了→ボス討伐タブ（怒り連撃と弱点技の説明文）。重なり・横はみ出し0（監査mobile overflow 0px）。ボス対戦画面は参加費不足（残り50枚）のため未開始で、連撃・弱点反撃の実画面は未確認。

### 不変条件・核心回帰
- 精算式・参加費・全ベット二段確認・道具価格・広場レートは未変更。本編・経済・スロット・レースのコードは未変更。静的確認: 星屑の祭壇3,000万枚×7/Lv（game.ts altarCost）、メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10）、直ドリ対策なし（race.tsは廃止コメントのみ）、チー牛・チーズ牛丼・ハンドルアシストの語はclient/src内0件、新規1Fクリア基礎27枚・影狐55%・頭突き/まとめ買い価格は本編コード未変更のため直前スライスの実駆動記録から不変。今回追加した表示文に指示語・英語表記なし。

### 確認済み
- 公開9種化（入口・タブ・ライバル・おすすめ・種数表示）と綱渡り/卓球のコード・セーブ保持、PKの直前方向学習・散らしで読みが薄れること・直前方向変更フェイントと枠外リスク・読みの癖表示、ボスの怒り連撃・弱点技の読み・反撃演出と音の実装、PK精算最大0.733倍・ボス精算最大0.707倍（いずれも約0.965倍以下）、ボス戦い時間91〜112秒帯（校正した周期モデル）、放置・無作為で黒字にならないこと、390幅実画面の入口9種・PK選択と直前方向変更・ボス説明まで重なり・横はみ出し0、ビルド成功・監査pass。

### 未確認
- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、390×590実寸（プローブは390×844）、軽量/パフォーマンス/きれいMAXの実画面（分岐はコードで確認）、ボス連撃・弱点反撃の実画面（参加費不足で未開始）、実画面で勝って切り上げ/続行ボタンを押す通し、実プレイヤーの勝率・精算（シミュレーション推定）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

（本節の追記範囲: 6621行目から本行まで。追記前6620行）

## 防衛戦・星屑ボクシング単調さ改善スライス（2026-12-21）

他AIの単作水準判定（条件一巡後）で両種とも「作り直せば可（単調さが最大の不足）」となったことへの対応。公開中は9種（狐の綱渡り・星屑卓球は入口から除外済み、コードとセーブは保持）。公開pushなし（最後にまとめて）。セーブ削除なし。

### 実装（共通の核 client/src/adapt-core.ts 新設）

学習・弱点・読みの数式を純粋な核に切り出し、防衛戦（pve-ui.tsx）とボクシング（versus-games-ui.tsx / ai.ts boxerPlan）の両方が同じ関数を使う。計測も同じ核を直接importする。

- 防衛戦の局面変化: 波ごとに戦術6種（上下の両翼／盾壁の進軍／疾風の速攻／砲列の斉射／分裂の大群／城門への集中）が回り、敵の編成（戦術の得意種が2.1倍寄る）・進路（上/中/下の寄せ方）・弱点（狙い分け／範囲／凍結／集中狙撃／薙ぎ）が同時に変わる。隣り合う波で戦術が重ならないことを第1〜199波で機械確認（重なり0件、魔王波は盾壁の進軍）。弱点を突く攻撃は1.3〜1.45倍、ただし戦術中の敵は体力1.06〜1.1倍で相殺し、撃破得点・波ボーナス・精算式は不変。
- 防衛戦の学習: 前の波で守った場所の偏り（タップの5割超が1か所）を覚え、次の波は守りすぎた場所を避けて寄せる。同じ強化を続けると対策編成（威力→速い敵と分裂、範囲→射手と速い敵、凍結→射手と癒し役、修復→射手の斉射など）が編成に混ざる。波の中でも同じ場所ばかりタップすると、新しく出る敵が別の場所へ滑る。
- 防衛戦の予告: 強化選択画面に「第n波の予告『戦術名』寄せ方。弱点。学習の反映」を出し、波開始の帯表示でも同じ予告を2行で出す。HUDに現在の寄せ方を表示。予告を見て強化と守る場所を切り替える判断が要る。
- 防衛戦の得点換算（play.ts defenseConvertScore 新設）: 広場得点 = 素点 × 0.92 ÷ 除数。除数 = 1 + 0.18×(min(90,永続強化合計段)/90)^1.3 + 道具威力×0.006。強化なし・道具なしで0.92倍、最大構成（90段・道具11）で約0.74倍。永続強化パネルに割り引きを明記。強化は守れる波と守護の星屑に効く。
- ボクシングの学習: 相手が攻撃の癖（反撃／二発目／ガード越し／溜め拳／フェイントの繰り返し）と防御の癖（よける方向の偏りと連続、ガード率）を覚える。同じ反撃を繰り返すほど受け止め率が上がり（連続1回ごとに読みの強さに応じて最大+36%）威力も落ち、散らすと受け止め率が下がって威力が1.1倍になる代わりにスタミナ消費+6・回復+130msの隙が増える。二発目も読まれるようになった。ガードばかりだと予告の長い重い一撃（ガード消耗2.3倍）で崩しに来る。
- ボクシングの駆け引き: フェイントボタン新設（相手が釣れれば隙が開き、繰り返すと肩を読まれて反撃される。成功率は相手の読みの強さとフェイントの連続で下がる）。溜め拳ボタン新設（次のパンチが1.55倍級に重くなるが、溜めている間にもらうと1.3倍痛く溜めも消える）。操作は左・ガード・右／フェイント・パンチ・溜め拳の6ボタン（390幅で重なりなしを実画面確認）。鍵盤は↑溜め・Fフェイント。
- ボクシングの局面変化: 怒り（体力35%未満かダウン後。予告が速く拳が重い代わりに隙が広い）／疲労（息切れか最終ラウンド終盤。予告が遅く隙が広く連打が減る）／慎重（こちらが体力で勝っている。受け止めが鋭い）をHUDとポップで名前表示し、数値にも反映。
- 相手ごとの読みの癖: play.ts の相手定義に readStyle（読みの癖の文）と readSkill（0.15〜0.95）を追加し、選択カードに「読みの癖: …」を表示。ポン太「読みは浅い。同じ反撃でも何度か通る」から星拳王「全ての癖を読む伝説。同じ手は二度通らない」まで。

### 計測（出荷コードの核・得点換算・精算式を直接importしたシミュレーション、固定シード）

条件: 防衛戦は波単位の交換モデル（前回スライス記録の中央値、最大・上手い第26波前後・素点約1037点に校正）各600戦、ボクシングは交換モデル（前回記録の最大・上手い勝率に校正）各800戦。最大構成=永続強化6種各15段（合計90段）・道具威力11。精算はライバル目標（防衛900点／ボクシング750点）・普通1.12倍・ライバルの調子の振れ・ボーナス合計上限1.18倍・負け上限0.92倍・引き分け上限0.98倍まで含む不利側前提。上限寄りの選手モデルで、実プレイヤーの勝率・精算そのものではない。

- 防衛戦（最大構成、守り切った波平均／素点平均／換算得点平均／精算平均）: 同じ場所・同じ強化・同じ攻撃の繰り返し 第15.0波／875点／646点／0.445倍。予告に合わせて場所・強化・攻撃を切り替える 第21.0波／985点／727点／0.624倍。無作為 第18.0波／968点／715点／0.591倍。放置 第5.7波／187点／138点／0.021倍。繰り返しは切り替えより6波早く落ち、得点も精算も下がる。
- 防衛戦（強化なし・道具なし）: 繰り返し 第2.0波／261点／精算0.068倍、切り替え 第6.2波／842点／0.841倍、無作為 第3.9波／541点／0.288倍、放置 第1.0波／36点／0.001倍。序盤でも切り替えが効き、窮屈になっていない。
- ボクシング（最大構成、勝率／得点平均／精算平均）: ポン太初戦 繰り返し100%／510点／0.397倍、散らす100%／505点／0.396倍。ポン太再戦Lv5 繰り返し89%／484点／0.370倍、散らす100%／511点／0.406倍。タテオ初戦 繰り返し100%／546点／0.462倍、散らす100%／542点／0.458倍。星拳王初戦 繰り返し52%／449点／0.316倍、散らす93%／514点／0.404倍。星拳王再戦Lv3 繰り返し0%／211点／0.074倍、散らす1%／266点／0.116倍。読みの強い相手ほど繰り返しが崩れ、散らすと当たる。
- ボクシング（強化なし・道具なし、ポン太初戦）: 繰り返し90%／635点／0.635倍、散らす99%／673点／0.763倍。
- 放置・無作為・ガードのみで黒字にならない: ボクシング放置は全相手0%・0点・精算0倍、無作為は最大でも精算0.355倍（ポン太初戦、最大構成で殴り続けるモデル）、ガードのみは最大0.030倍。防衛戦放置0.021倍・無作為0.591倍（いずれも最大構成）。
- 最大構成・上手いでも精算期待値は両種とも0.624倍以下で、同格原則約0.965倍以下を満たす。勝率が高い範囲（最大構成でポン太・タテオ初戦100%）は育ち切った構成で下位相手へ戻る勝利周回で、再戦学習と読みで崩れる（ポン太再戦Lv5で繰り返し89%、星拳王再戦Lv3で散らしても1%）。精算はその範囲でも0.462倍以下でコイン稼ぎにならない。

### 通し確認（390幅実画面、プローブ390×844）

- 防衛戦: タイトル→遊び広場（コイン150枚、公開9種）→防衛戦タブ（寄せ方と弱点・学習の説明文）→参加費100枚→武器選択（永続強化パネル）→戦い開始→第1波HUD「敵の寄せ方『上下の両翼』」と上下から迫る敵→第1波を守り切り強化選択に「第2波の予告『疾風の速攻』速い敵が蛇行して一気に来る。弱点は凍結で鈍らせること…」→凍結を選んで第2波「疾風の速攻」→城陥落で精算（0点・参加費100枚・レート1484）。重なり・横はみ出しなし（監査mobile overflow 0px）。プローブの中心タップでは撃破0のため、弱点倍率と学習の効きは計測とコードで担保する。
- ボクシング: 対戦アリーナ→ボクシングタブ（癖の学習・散らすと通るが隙も増える・怒りと疲労の説明文）→全ベット50枚の二段確認（確認画面→本当に始める）→相手選択（ポン太のカードに「読みの癖: 読みは浅い。同じ反撃でも何度か通る」）→試合開始→HUD「相手は落ち着いている」と6ボタン（左・ガード・右／フェイント・パンチ・溜め拳）→フェイント・溜め拳・パンチ・回避を押して反応を確認→放置で第1ラウンドKO負け精算（0点・拳の星屑+0個・参加費50枚）。重なり・横はみ出しなし。

### 不変条件・核心回帰

- 精算式・参加費・全ベット二段確認・道具価格・広場レート・公開9種（defense/boss/slash/airhockey/baseball/soccerpk/boxing/fishing/golf）・セーブ形式は未変更。変更は adapt-core.ts 新設、pve-ui.tsx 防衛戦、versus-games-ui.tsx ボクシング、ai.ts boxerPlan、play.ts（相手の読みの癖・防衛戦得点換算・説明文）のみ。本編・経済・スロット・レースのコードは未変更。
- 静的確認: メインスロット600/50/10/4倍・空白10%・強化なし（slot-logic.tsの重み3.6/14.4×6/10と配当600/50/10/4）、星屑の祭壇3,000万枚×7/Lv（game.ts altarCost）、影狐55%（game.ts注記）、直ドリ対策なし（race.tsは廃止注記のみ）、チー牛・チーズ牛丼・ハンドルアシストの語はclient/src内0件。追加表示文に指示語・英語表記なし。新規1Fクリア基礎27枚・頭突き/まとめ買い価格一致は本編コード未変更のため直前スライスの実駆動記録から不変。

### 確認済み

- 防衛戦の戦術6種（編成・進路・弱点の同時変化、隣接波で重なり0件）と予告表示、場所と強化の学習、ボクシングの攻撃・防御の癖学習、フェイントと溜め拳、怒り・疲労・慎重の局面変化、相手ごとの読みの癖表示、防衛戦得点換算の新設、繰り返しと切り替え・散らしの差（防衛戦は6波・精算0.445倍対0.624倍、星拳王は勝率52%対93%）、最大構成・上手いの精算0.624倍以下（約0.965倍以下）、放置・無作為・ガードのみで黒字にならないこと、390幅実画面の両種入口→選択→対戦→精算まで重なり・横はみ出し0、ビルド成功。

### 未確認

- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、390×590実寸（プローブは390×844）、軽量・パフォーマンス・きれいMAX各設定での実画面（分岐はコードで確認）、実プレイヤーの勝率・精算（シミュレーションは上限寄りモデルで、防衛戦は波単位の抽象化）、実画面で弱点を突いて勝ち切る通しとフェイント成功の瞬間（ボタン反応と精算は実画面、効きは計測とコードで確認）、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

（本節の追記範囲: 6662行目から本行まで。追記前6660行）

## 星屑パット・星屑エアホッケー単調さ改善スライス（2026-12-21）

他AIの単作水準判定（条件一巡後）で両種とも「作り直せば可（単調さが最大の不足）」となったため、局面変化と読み合いを入れるスライス。公開中は9種（狐の綱渡り・星屑卓球は入口から除外済み、コードとセーブは保持）。公開pushはしていない（最後にまとめて）。

### 実装

- 共通の核 `client/src/adapt-core.ts` に両種の条件・学習・局面の数式を純粋関数で追加し、実ゲームと計測スクリプトが同じ出荷コードを使う形にした。精算式・参加費・全ベット二段確認・道具価格・広場レート・公開9種・セーブ形式は変更していない。
- 星屑パット（`play-ui.tsx` GolfGame / puttStep、`play.ts` 説明文）: ホールごとに条件が変わる。風（8方位・なし/そよ風/風/強い風、転がり中に横へ押す）、芝の速さ（重い/普通/速い＝摩擦×1.2/1/0.82）、コース固有の傾斜と芝の目の向きが±60度/±75度まで回り、強さも0.68〜1.32倍で変わる。打つ前に「条件は風が左下へ・芝は普通・傾斜は左下へ強く・芝の目は下へ」と表示し、画面左上に風の矢印も描く。予測の点は風と傾斜込みの同じ物理で出るので、読めば当てられ、覚えた角度と強さの繰り返しは曲がって外れる。
- 星屑パットの打ち方3種: 刻む（溜まる速さ×0.7・強さ上限68・予測+0.4秒・カップ判定が甘い）、まっすぐ（従来）、一気に狙う（溜まる速さ×1.3・予測×0.55・球速×1.06・カップの縁で跳びやすい代わりに基準打数以内で入れば得点+20）。安全に寄せるか一気に狙うかの判断が得点に効く。数字キーでも切り替えられる。
- 星屑エアホッケー（`versus-games-ui.tsx` AirHockeyGame、`ai.ts` hockeyAim、`play.ts` 相手定義と説明文）: 相手が打ち方（左/真ん中/右狙い・壁反射・緩い球・溜め打ち）と守り方（守る側の偏り・前へ出る癖）を覚える。同じ狙いを続けると守りのずれが縮み、守りが予想側へ寄り、壁反射の繰り返しには深く構え、緩い球の繰り返しには前へ出て切り、溜め打ちの繰り返しには深く構える。守る側が偏れば反対側を狙い、前へ出る癖には緩い球を混ぜる。散らすと守りのずれは広がるが、替えた直後は一瞬マレットが小さくなる隙が開く。
- 星屑エアホッケーの駆け引き: フェイントボタン（守りを普段の狙い側へ釣る。繰り返すと肩を読まれて守りの読みが鋭くなる）と溜め打ちボタン（マレットが小さい代わりに次の一打が×1.32速い）。試合中の局面変化として、怒り（2点差で負けている/連続失点。速く重いが守りのずれが広い）、疲労（相手の触球が増えた終盤。遅く、反応も鈍る）、慎重（終盤に2点差で勝っている。深く守りずれが小さい）を名前で表示する。相手8人に読みの癖と読みの強さ（0.15〜0.98）を付け、選択カードに表示する（コロ「読みは浅い。同じ狙いでも何度か通る」、星氷王「全ての癖を読む伝説。同じ狙いは二度通らない」）。

### 計測（出荷コードを直接importしたシミュレーション、固定シード）

- パットは出荷物理（puttStep・全コース・条件・打ち方・換算関数）そのもの。読み替え戦略は条件込みの物理で最善手を探索する上限寄りモデル（実プレイヤーは予測の点が最大1.3秒分しか見えないため実際は下がる）。繰り返し戦略は1打目に無風・通常条件で覚えた角度と強さをそのまま打ち、以降は条件を読まずカップへ距離なりの強さで打つ。実行誤差は最大構成で角度σ1.1度・強さσ2.8、強化なしで角度σ2.0度・強さσ5.0。精算はライバル目標600点・普通1.12倍・ライバルの調子の振れ（得点ごとに40回平均した期待値）・ボーナス合計上限1.18倍・負け上限0.92倍・引き分け上限0.98倍まで含む不利側前提。最大構成は永続強化6種各15段（合計90段）・道具威力11。
- パット結果（巡り達成率/平均打数/換算得点/精算期待値）: 最大構成・巡り1 繰り返し90%/5.5打/498点/0.702倍、読み替え100%/4.5打/554点/0.866倍（各40巡り）。最大構成・巡り6 繰り返し77%/10.8打/388点/0.378倍、読み替え100%/8.2打/517点/0.737倍（各30巡り）。強化なし・巡り1 繰り返し67%/7.7打/517点/0.702倍、読み替え100%/6.0打/603点/0.983倍（各30巡り。読み替えは全物理探索の上限寄りモデルで、標本誤差の範囲で0.965倍前後。最大構成では換算の割り引きで0.866倍以下）。無作為（最大構成・60巡り）達成0%/15.2打/134点/0.063倍、放置0打0点0倍で黒字にならない。
- エアホッケーはラリー交換モデル（各800試合）。相手数値・読みの数式・局面の数式・得点換算は出荷コードを使い、基礎の得点率は前回記録（最大構成・上手いでコロ初戦勝率84%・星氷王44%）に校正した上限寄りモデル。繰り返しは左狙いだけ、散らすは左/右/壁反射/緩い球/溜め打ち/真ん中を回し、7ラリーごとにフェイントを挟み、散らした直後の隙も数える。精算はライバル目標850点・普通1.12倍・振れ40回平均・上限類まで含む不利側前提。
- エアホッケー結果（勝率/得失点/得点/精算期待値）: 最大構成・コロ 繰り返し71%/4.3-3.1/614点/0.611倍、散らす83%/4.6-2.6/688点/0.719倍。最大構成・星氷王 繰り返し12%/2.1-4.8/273点/0.196倍、散らす38%/3.4-4.1/525点/0.543倍、再戦学習3段でも散らす40%/522点/0.550倍。強化なし・初心者モデル対コロ 繰り返し51%/639点/0.702倍、散らす68%/767点/0.913倍。無作為（最大構成対コロ）13%/242点/0.144倍、放置はコロ・星氷王とも勝率0%/精算0.004倍以下で黒字にならない。
- 最大構成・上手いでも精算期待値はパット0.866倍以下・エアホッケー0.719倍以下で、約0.965倍以下を満たす。繰り返しは両種とも読み替え/散らすより明確に下がり、同じ操作の繰り返しは最適にならない。

### 実画面（プローブ390幅、390×844）

- パット: タイトル→遊び広場（コイン150枚・公開9種）→腕試し→星屑パットタブ（条件変化と打ち方の説明文・ライバル普通約600点）→参加費100枚→巡り選択と永続強化→星屑の巡り開始→1ホール目で「条件は風が左下へ・芝は普通・傾斜は左下へ強く・芝の目は下へ」の表示、画面左上の風の矢印、刻む/まっすぐ/一気に狙うの3ボタン、予測の点を確認。一気に狙うへ替えて打つ操作で1打目が転がって止まり（合計1打・カップまで552・あと5打）、そのまま3ホール18打で精算（77点・参加費100枚・コイン合計51.8枚・レート1484）。重なり・横はみ出しなし。
- エアホッケー: 対戦タブ→星屑エアホッケータブ（癖の学習・散らすと隙・怒りと疲労の説明文）→全ベット51.8枚の二段確認→相手選択でコロの「読みの癖: 読みは浅い。同じ狙いでも何度か通る」表示と未解放相手の読みの癖が伏せられていることを確認→試合開始でHUD「相手は落ち着いている」、フェイントと溜め打ちの2ボタンと説明文を確認。検証環境の時間進行が速く、ボタンを押す前に試合が終わって精算（0-1負け・112点・氷の星屑+0個）したため、ボタン反応そのものは実画面未確認（表示と精算は確認、効きは計測とコードで確認）。

### 核心回帰・不変条件

- 公開9種は defense / boss / slash / airhockey / baseball / soccerpk / boxing / fishing / golf のまま。狐の綱渡りと星屑卓球は入口から除外済みだがコードとセーブは保持。
- 本編・経済・スロット・レースのコードは本スライスで変更していない（変更は adapt-core.ts 新規分、ai.ts、play.ts、play-ui.tsx、versus-games-ui.tsx のみ）。新規1Fクリア基礎27枚、頭突き/まとめ買い価格一致は直前スライスの実駆動記録から不変。メインスロット600/50/10/4倍・空白10%・強化なし、星屑の祭壇3,000万枚×7/Lv、影狐55%、直ドリ対策なし、ハンドルアシストなしを静的確認。チー牛・チーズ牛丼・ハンドルアシストの語は client/src 内0件。追加表示文に指示語・英語表記なし。

### 未確認

- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、390×590実寸（プローブは390×844）、軽量・パフォーマンス・きれいMAX各設定での実画面（分岐はコードで確認）、実プレイヤーの勝率・精算（パットは全物理探索の上限寄りモデル、エアホッケーはラリー交換の抽象化）、エアホッケーのフェイント/溜め打ちのボタン反応と怒り・疲労への移行の実画面、パットで一気に狙って基準打数以内に入れる通し、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

（本節の追記範囲: 6710行目から本行まで。追記前6708行）

## 最終監査前提残件スライス（2026-12-21・ボス戦時間照合／証拠照合／短画面）

作り直せば可6種の単調さ改善一巡後の残件照合。公開中ミニゲームは9種のまま。公開pushなし（最後にまとめて）。精算式・参加費・全ベット二段確認・道具価格・広場レート・公開9種は未変更。

### 星屑ボス討伐の戦い時間の食い違い照合

出荷コード（play.ts のボス定義・再戦学習・弱点／通常の隙と反撃倍率・連撃確率・得点／換算／精算式、game.ts の武器表、pve-ui.tsx の threatFor 鏡写し hpExp=0.85・周期の状態機械）を直接importした周期モデルで再計測した。主条件は前回スライスと同一の最大構成・上手いプレイ（永続強化6種Lv15・道具power11・最強級武器の威力換算222/秒・命中88%・射撃稼働92%＝ガード併用・ボスの真下を保つ前提）。周期は導入1.1秒、待機→予告（段階で×0.96／×0.90）→攻撃→隙（弱点技×1.4／通常×0.88、連撃後は×1.25）、体力66%／33%の咆哮1.25秒×2、装甲中は威力25%まで含む。位置取りの抽象化であり実プレイヤーの時間そのものではない。

調整前の主条件・初戦は92.5／101.2／104.4／114.9／106.7／105.8／108.8／116.5秒で、8体目だけ90〜115秒帯を1.5秒超えていた。あわせて武器の持ち方で時間が大きく分かれることを確認した。遠距離最強（天の川ミサイル171/秒）を手に持ち背負いを弱い武器にして敵の強さ判定を上げない持ち方では89.8〜110.6秒（稼働90%）。近距離最強（星海の薙刀222/秒）の跳躍斬りだけでは75〜95秒と帯より速かった。近距離最強を背負ったまま遠距離で戦うと、使っていない近距離武器の分だけ敵が強くなり119〜147秒（再戦学習1段で128〜157秒）になった。旧計測125〜156秒はこの持ち方（または再戦学習2〜3段）の値と一致し、新計測91〜112秒は主条件・遠距離最適の持ち方の値と一致する。食い違いの正体はコードの変化ではなく、持ち武器の組み合わせと再戦段階の前提差だった。現行の主条件は新計測側が正しい。

再調整（帯に入れるため）: タテガミ騎士の体力 hpSec 132→130、星喰らいの体力 hpSec 128→125、ボス戦の近距離跳躍斬りの倍率2.2→1.9（pve-ui.tsx ボス戦のみ。防衛戦・剣戟の近距離は未変更）。調整後の主条件・初戦の戦い時間は次のとおり全ボス90〜115秒帯。

| 再戦学習 | 1体目 | 2体目 | 3体目 | 4体目 | 5体目 | 6体目 | 7体目 | 8体目 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0段 | 92.5 | 101.2 | 104.4 | 113.1 | 106.7 | 105.8 | 108.8 | 113.9 |
| 1段 | 99.4 | 108.6 | 112.0 | 121.2 | 114.3 | 113.5 | 116.7 | 122.2 |
| 2段 | 106.3 | 116.7 | 120.1 | 130.3 | 122.7 | 121.7 | 125.1 | 131.1 |
| 3段 | 114.4 | 125.1 | 128.7 | 139.8 | 131.5 | 130.6 | 134.4 | 140.8 |
| 5段 | 131.2 | 143.9 | 148.3 | 161.0 | 151.6 | 150.4 | 154.8 | 162.4 |
| 8段 | 162.7 | 177.8 | 180.4 | 183.9 | 183.5 | 180.9 | 183.1 | 182.1 |

単位は秒。再戦学習が進むほど体力×1.07/段で長くなるのは学習の設計どおりで、90〜115秒帯は初戦の帯として扱う。8段では制限180秒に届かず倒し切れない。持ち方別の初戦は遠距離最適89.8〜110.6秒、近距離跳躍斬り（調整後・稼働100%）87〜107秒（稼働95%換算で約92〜113秒）、近距離を背負って遠距離119〜147秒。背負いの選び方で敵の強さが変わることは武器選択画面に「強い武器を持つほど強い敵が集まる」と明記済み。

勝率・精算は同じ主条件の確率モデル（各条件800戦、固定シード。回避は予告0.62秒で成功90%を基準に予告長・段階・再戦学習で増減し、技の斉射回数ぶん被弾判定、被弾の35%はガードで傷×0.136。精算はライバル900点±8%・普通・ボーナス合計上限1.18倍・負け上限0.92倍まで含む不利側前提）で次のとおり。表は勝率／精算平均。

| 再戦学習 | 1体目 | 2体目 | 3体目 | 4体目 | 5体目 | 6体目 | 7体目 | 8体目 |
|---|---|---|---|---|---|---|---|---|
| 0段 | 100%/0.36 | 100%/0.39 | 100%/0.42 | 100%/0.46 | 100%/0.48 | 100%/0.53 | 89%/0.52 | 92%/0.60 |
| 1段 | 100%/0.37 | 100%/0.40 | 100%/0.43 | 100%/0.48 | 98%/0.50 | 98%/0.53 | 67%/0.46 | 62%/0.51 |
| 2段 | 100%/0.37 | 100%/0.41 | 100%/0.44 | 100%/0.49 | 85%/0.47 | 93%/0.53 | 29%/0.32 | 38%/0.42 |
| 3段 | 100%/0.38 | 100%/0.42 | 100%/0.45 | 96%/0.49 | 50%/0.37 | 67%/0.45 | 5%/0.20 | 10%/0.30 |
| 5段 | 96%/0.39 | 79%/0.39 | 88%/0.45 | 54%/0.39 | 7%/0.21 | 14%/0.26 | 0%/0.10 | 0%/0.18 |
| 8段 | 21%/0.23 | 1%/0.13 | 7%/0.22 | 0%/0.15 | 0%/0.11 | 0%/0.14 | 0%/0.06 | 0%/0.14 |

精算期待値は全ボス×全再戦段階で0.60倍以下（同格原則約0.965倍以下を満たす）。勝率85%超の範囲は初戦の全ボス、再戦1段の1〜6体目、2段の1〜4・6体目、3段の1〜4体目、5段の1・3体目で、育ち切った最大構成で挑む勝利周回として許容する。理由は、精算がその範囲でも0.53倍以下でコイン稼ぎにならず、同じボスを狩り続けると再戦学習で必ず崩れること（8段では全ボス21%以下）。放置は得点0・討伐の星屑0個・精算0倍、無作為入力は全条件で勝率0%・精算最大0.15倍で、放置・無作為で黒字にならない。

### DATA-PLAN.mdの証拠実在照合

追記前の総行数は6744行。直近スライスの節は、ミニゲーム判定対応（公開9種化／PK駆け引き／ボス単調さ）6622〜6660行、防衛戦・星屑ボクシング単調さ改善6662〜6708行、星屑パット・星屑エアホッケー単調さ改善6710〜6744行で、各節に実装・計測・通し確認・核心回帰・未確認が実在することを読み返して確認した（各節末の追記範囲注記は6621／6662／6710行開始で、6621行は節見出し前の空行）。ボス討伐条件スライス6304〜6336行も同様に確認した。本節は末尾に追記し、総行数と追記行範囲を末尾の注記で照合する。

### 短い画面の代表画面確認

プローブの表示寸法はデスクトップ／携帯の2種だけで、390×590ちょうどは作れない。代替寸法は携帯390×758で、390×590ちょうどの実寸は未確認として分ける。390×758でタイトル、集いの広間HUDと工房（強化ブロック列）、ギャンブルホール台一覧、遊び広場（公開9種タイル）、決闘ロビー、星屑グランプリ選択を実画面で回り、操作要素の重なり・横はみ出し（監査の携帯横はみ出し0px）・切り捨てを確認した。星屑グランプリ選択だけ、844px高の画面枠内に絶対配置されたため題字の行が画面上端で切れてスクロールでも戻せなかった。短い画面側だけ直し、高さ860px以下ではレース画面を画面いっぱいに固定するようにした（theme.css の短画面規則と race-ui.tsx の目印クラス。高い画面の枠内配置は未変更）。他の代表画面は修正不要だった。

### 核心回帰・不変条件

- 変更は play.ts のボス体力2件、pve-ui.tsx のボス戦近距離倍率、race-ui.tsx の目印クラス、theme.css の短画面規則のみ。本編・経済・スロット・レースの数値は未変更。
- 出荷コードを直接読み込んで確認: 1階の周回基礎は刻印基準18×1.5=27枚、影狐は刻印基準の55%（game.ts の注記と実装が一致、本編コード未変更）、星屑の祭壇は3,000万枚×7/Lv（altarCost(0)=30,000,000、altarCost(1)=210,000,000）、メインスロットは600/50/10/4倍・空白10%・強化なし（slot-logic.ts の重み3.6／14.4×6／10）、公開9種は defense/boss/slash/airhockey/baseball/soccerpk/boxing/fishing/golf のまま、直ドリ対策は廃止注記のみで対策コードなし、チー牛・チーズ牛丼・ハンドルアシスト・英語の技名表記は client/src と server/src 内0件。今回追加した表示文はなく、コード内注記のみ。
- 新規1Fクリアの通し、頭突き表示=支払い、まとめ買い見積=支払いは本編コード未変更のため直前スライスまでの実駆動記録から不変とし、今回は静的照合に留めた（実駆動の再実施は未確認側に分ける）。

### 確認済み

- ボス戦時間の食い違いの正体（持ち武器の組み合わせと再戦段階の前提差）と、主条件では新計測91〜112秒側が現行であること。再調整後の主条件・初戦92.5〜113.9秒で全ボス90〜115秒帯、精算0.60倍以下、勝率85%超は勝利周回範囲として理由つきで明記、放置・無作為で黒字にならないこと。
- DATA-PLAN.md総行数6744行（追記前）と直近3節＋ボス条件節の行範囲・内容の実在。
- 代替寸法390×758での代表7画面（タイトル／集いの広間HUD／工房／ギャンブルホール台一覧／遊び広場／決闘ロビー／星屑グランプリ選択）の重なり・横はみ出し確認と、レース選択の上端切れの短画面修正。
- 核心回帰の静的照合と公開9種・精算等の不変。

### 未確認

- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、390×590ちょうどの実寸（プローブは390×758が代替）、軽量・パフォーマンス・きれいMAX各設定での実画面、実プレイヤーの勝率・精算・戦い時間（周期モデルと確率モデルの推定で、持ち替えを駆使する最速の倒し方は未計測）、新規1Fクリアと頭突き／まとめ買いの実駆動の再実施、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

（本節の追記範囲: 6746行目から本行まで。追記前6744行）

## 星屑ボス討伐・戦い時間の全条件確定スライス（2026-12-21）

直前スライスの監査指摘（シミュレーション出力に88秒・116秒・条件により125秒超があり、全条件が90〜115秒帯内とは確定できない）への回答として、全ボス段階×再戦学習0/1/2/3/5/8段×戦い方（通常・連戦挑戦・真剣勝負）の最終計測表を作った。公開中ミニゲームは9種のまま。公開pushなし（最後にまとめて）。精算式・参加費・全ベット二段確認・道具価格・広場レート・公開9種は未変更。

### 計測条件と88秒・116秒・125秒超の正体

出荷コード（play.ts のボス定義・再戦学習・弱点／通常の隙と反撃倍率・連撃確率・得点／換算／連戦得点／真剣勝負の正規化・精算式、game.ts の武器表、pve-ui.tsx の敵の強さ判定の鏡写しと周期の状態機械）を直接importした周期モデル＋確率モデル（各条件800戦、連戦は600回、固定シード）。主条件は最大構成・上手いプレイ（永続強化6種Lv15・道具power11・最強級武器の威力換算222/秒・命中88%・射撃稼働92%＝ガード併用・ボスの真下を保つ前提）。周期は導入1.1秒、待機→予告→攻撃→隙、咆哮1.25秒×2、装甲中は威力25%まで含む。位置取りの抽象化であり実プレイヤーの時間そのものではない。

- 88秒の正体: 調整前のゴレム・ポン初戦で、遠距離最強を手に持ち背負いを弱い武器にした持ち方（稼働92%）が88秒、近距離跳躍斬りだけ（稼働100%）が87秒だった。帯の下側に寄っていたため、ゴレム・ポンの体力 hpSec 105→108へ上げた。調整後は遠距離最適90.3秒、近距離跳躍斬り89.2秒（稼働95%換算93.8秒）、主条件95.1秒。
- 116秒の正体: 調整前の星喰らい初戦・主条件116.5秒（直前スライスで体力128→125へ下げて113.9秒に是正済み）。他に再戦学習1段のホシカン王116.7秒、確率モデルの平均戦い時間でタテガミ騎士初戦116秒など、再戦学習や平均値の条件で出る値。
- 125秒超の正体: (1) 近距離最強を背負ったまま遠距離で戦う持ち方（使っていない武器の分だけ敵が強くなる）で初戦122.8〜146.5秒、(2) 再戦学習2段以上の大半、(3) 真剣勝負（再戦学習+1段で挑む設計）の再戦1段以上、(4) 連戦挑戦の合計時間（1戦ごとは通常と同じで、合計は戦数ぶん積み上がる）、(5) 無作為入力の時間切れ180秒。いずれも下記のとおり理由と上限がある条件で、通常・初戦・主条件の値ではない。

### 最終計測表（通常・主条件・倒し切るのに必要な秒数）

| 再戦学習 | 1体目 | 2体目 | 3体目 | 4体目 | 5体目 | 6体目 | 7体目 | 8体目 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0段 | 95.1 | 101.2 | 104.4 | 113.1 | 106.7 | 105.8 | 108.8 | 113.9 |
| 1段 | 102.3 | 108.6 | 112.0 | 121.2 | 114.3 | 113.5 | 116.7 | 122.2 |
| 2段 | 109.4 | 116.7 | 120.1 | 130.3 | 122.7 | 121.7 | 125.1 | 131.1 |
| 3段 | 117.7 | 125.1 | 128.7 | 139.8 | 131.5 | 130.6 | 134.4 | 140.8 |
| 5段 | 135.1 | 143.9 | 148.3 | 161.0 | 151.6 | 150.4 | 154.8 | 162.4 |
| 8段 | 167.5 | 177.8 | 183.4 | 199.7 | 187.6 | 186.2 | 192.0 | 201.4 |

通常・初戦は全ボス95.1〜113.9秒で90〜115秒帯内。持ち方別・初戦は遠距離最適90.3〜108.2秒（稼働92%）、近距離跳躍斬り89.2〜107.0秒（稼働100%。ガード併用の稼働95%では93.8〜112.4秒）で、帯内か下端に接する程度。近距離を背負って遠距離で戦う持ち方だけ122.8〜146.5秒と帯外だが、これは武器選択画面に「強い武器を持つほど強い敵が集まる」と明記したうえで、使わない武器を背負う選び方の結果であり、背負いを替える判断で避けられる。

再戦学習で帯を超える理由と上限: 再戦学習は勝つたびにボスが体力×1.07・一撃×1.13・予告×0.97・隙×0.98で締まる意図的な仕組みで、戦い時間は1段あたり約7%伸びる。際限なくは長くならず、1戦は制限180秒で必ず終わる（8段では倒し切るのに必要な時間が180秒を超えるボスが大半で、時間切れか敗北で終わる）。勝率は再戦8段で全ボス17%以下まで崩れ、同じボスを狩り続ける確実な勝ちは閉じる。

戦い方別:
- 連戦挑戦: 1戦ごとの時間は通常の表と同じ。合計は初戦・1体目から全勝で849秒、5体目から435秒、2連勝で切り上げ196秒、3連勝で切り上げ301秒（いずれも決定的な全勝換算）。確率モデルでは初戦・1体目から平均6.3連勝・完走7%・平均772秒・精算0.49倍、5体目から平均2.9連勝・完走15%・平均398秒・精算0.53倍。再戦1段では平均5.6連勝・精算0.49倍、3段では平均3.8連勝・精算0.44倍。切り上げるか続けるかは勝つたびに選べるため、合計時間が際限なく伸びることはない（最大8戦、各180秒上限）。
- 真剣勝負: 再戦学習を1段多く積んだ状態で挑む設計のため、時間は通常の表の1段先の行と一致する（初戦相当で102.3〜122.2秒）。帯を超えるのは4体目・7体目・8体目で、理由は真剣勝負そのものが締めた条件であること。精算は得点を1.15で割る正規化で通常以下（下表）。

### 勝率・精算（確率モデル、通常は勝率／精算平均）

| 再戦学習 | 1体目 | 2体目 | 3体目 | 4体目 | 5体目 | 6体目 | 7体目 | 8体目 |
|---|---|---|---|---|---|---|---|---|
| 0段 | 100%/0.36 | 100%/0.39 | 100%/0.42 | 100%/0.46 | 100%/0.48 | 100%/0.53 | 88%/0.52 | 92%/0.60 |
| 1段 | 100%/0.37 | 100%/0.40 | 100%/0.43 | 100%/0.48 | 98%/0.50 | 98%/0.53 | 67%/0.46 | 62%/0.51 |
| 2段 | 100%/0.38 | 100%/0.41 | 100%/0.44 | 100%/0.49 | 85%/0.47 | 93%/0.53 | 30%/0.32 | 38%/0.42 |
| 3段 | 100%/0.39 | 100%/0.42 | 100%/0.45 | 96%/0.49 | 51%/0.38 | 67%/0.45 | 5%/0.20 | 9%/0.30 |
| 5段 | 97%/0.40 | 79%/0.39 | 88%/0.45 | 54%/0.39 | 7%/0.21 | 14%/0.26 | 0%/0.10 | 0%/0.18 |
| 8段 | 17%/0.22 | 1%/0.13 | 7%/0.22 | 0%/0.15 | 0%/0.11 | 0%/0.14 | 0%/0.06 | 0%/0.14 |

真剣勝負の精算は初戦相当で0.28〜0.41倍、全条件で0.41倍以下。連戦挑戦の精算は上記のとおり0.53倍以下。通常・連戦・真剣の全条件で精算期待値は0.60倍以下（同格原則約0.965倍以下を満たす）。勝率85%超の範囲は通常・初戦の全ボス、再戦1段の1〜6体目、2段の1〜4・6体目、3段の1〜4体目、5段の1・3体目で、育ち切った最大構成で挑む勝利周回として許容する。理由は、精算がその範囲でも0.53倍以下でコイン稼ぎにならず、再戦学習で必ず崩れること（8段では全ボス17%以下）。放置は得点0・討伐の星屑0個・精算0倍、無作為入力は全条件で勝率0%・精算最大0.15倍で、放置・無作為で黒字にならない。

### 核心回帰・不変条件

- 変更は play.ts のゴレム・ポンの体力 hpSec 105→108のみ。本編・経済・スロット・レース・精算の数値は未変更。
- 出荷コードを直接読み込んで確認: 1階の周回基礎は刻印基準18×1.5=27枚、影狐は刻印基準の55%（本編コード未変更）、星屑の祭壇は3,000万枚×7/Lv（altarCost(0)=30,000,000、altarCost(1)=210,000,000）、メインスロットは600/50/10/4倍・空白10%・強化なし（重み3.6／14.4×6／10）、公開9種は defense/boss/slash/airhockey/baseball/soccerpk/boxing/fishing/golf のまま、直ドリ対策は廃止注記のみで対策コードなし、チー牛・チーズ牛丼・ハンドルアシスト・英語の技名表記は client/src と server/src 内0件。今回追加した表示文はなく、数値変更のみ。
- 390幅の実画面確認は監査プローブの携帯表示で行い、横はみ出し0pxを確認する（390×590ちょうどの実寸はプローブ寸法固定のため未確認として分ける）。

### 確認済み

- 全ボス×再戦学習0/1/2/3/5/8段×通常・連戦挑戦・真剣勝負の戦い時間の最終計測表と、88秒・116秒・125秒超がどの条件の値かの特定。
- 通常・初戦・主条件95.1〜113.9秒で全ボス90〜115秒帯内。帯外条件（再戦学習・真剣勝負・連戦合計・背負いの選び方・無作為）は理由と上限（1戦180秒、連戦最大8戦、勝率の崩壊）を数値で明記。
- 精算0.60倍以下、勝率85%超は勝利周回範囲として理由つきで明記、放置・無作為で黒字にならないこと。
- 核心回帰の静的照合と公開9種・精算等の不変。

### 未確認

- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、実プレイヤーの勝率・精算・戦い時間（周期モデルと確率モデルの推定で、持ち替えを駆使する最速の倒し方は未計測）、390×590ちょうどの実寸、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

（本節の追記範囲: 6809行目から本行まで。追記前6807行）

## 星屑ボス討伐テンポ短縮・星屑パット情報UI簡素化・星屑剣戟アリーナ視認性スライス（2026-12-21）

依頼は3種の条件改善で、公開pushはしない（公開は最後にまとめて）。精算式・参加費・全ベット二段確認・道具価格・広場レート・公開9種は不変、セーブ形式も未変更。

### 1. 星屑ボス討伐のテンポ短縮（実装）

ボスの体力（hpSec）は削らず、待機・攻撃・咆哮・隙の回転と反撃の重みで短くした（play.ts の定数と pve-ui.tsx の状態機械）。

- 待機時間 idleSec: 1.05/0.98/0.92/0.88/0.84/0.80/0.76/0.72秒 → 0.71/0.67/0.63/0.60/0.57/0.54/0.52/0.49秒（1〜8体目）。
- 装甲中の威力 0.25→0.34倍。通常の隙への反撃 2.45→3.7倍、隙の長さ 0.88→0.70倍。弱点技後の隙への反撃 3.1→4.9倍、隙 1.4→1.12倍（弱点後の隙は通常より長く、反撃も重いまま）。
- 怒り段階の連撃発生率 段階2で0.30→0.38、段階3で0.45→0.55。連撃後の隙1.25→1.18倍、連撃をよけ切った後の反撃倍率1.18を新設し「連撃反撃！！」と大きく表示する。
- 導入1.1→0.8秒、咆哮1.25→0.9秒。攻撃時間は突進0.60秒・狙撃弾0.68秒・その他0.52秒に定数化し、斉射タイミングも比例圧縮。近距離跳躍斬りは1.9→1.7倍（反撃倍率上昇後も近距離最強構成が同じ帯に収まる調整）。
- 予告→回避/ガード→隙に反撃、怒り段階連撃、弱点技後の長い隙と重い反撃の読み合いは維持。選択画面の説明にも連撃反撃の重さを明記した。

### 1. 計測条件と結果

出荷コードを直接読み込む周期モデル＋確率モデル（各条件800戦、固定シード）。最大構成（永続強化6種Lv15・道具power11）、上手いプレイ（最強級武器の威力換算222/秒・命中88%・射撃稼働92%＝ガード併用相当）、敵の強さ判定は pve-ui.tsx の鏡写し（hpExp=0.85）、被弾は予告0.62秒で回避成功90%を基準に予告長・段階・再戦学習で増減し技の斉射回数ぶん判定、被弾の35%はガード（傷は最大構成で約0.136倍）。精算はライバル目標900点、実際の rivalScore で調子の振れを40回平均、ボーナス合計上限1.18倍・負け上限0.92倍・引き分け上限0.98倍を含む。位置取りを抽象化したモデルで、実プレイヤーの時間そのものではない。変更前の同じモデルでは通常・初戦・主条件97.6〜116.2秒で、直前スライスの記録95.1〜113.9秒と近い。

通常・主条件の表（倒し切るまでの平均秒数／勝率／精算平均。列は1〜8体目）:

| 再戦学習 | 1体目 | 2体目 | 3体目 | 4体目 | 5体目 | 6体目 | 7体目 | 8体目 |
|---|---|---|---|---|---|---|---|---|
| 0段 | 65.1秒/100%/0.37 | 68.9秒/100%/0.41 | 69.5秒/100%/0.43 | 78.2秒/100%/0.49 | 69.8秒/100%/0.51 | 69.6秒/100%/0.56 | 70.7秒/97%/0.60 | 76.6秒/93%/0.69 |
| 1段 | 70.0秒/100%/0.38 | 73.1秒/100%/0.41 | 73.3秒/100%/0.45 | 82.6秒/100%/0.50 | 74.6秒/100%/0.52 | 74.9秒/100%/0.58 | 77.3秒/55%/0.43 | 81.5秒/74%/0.62 |
| 2段 | 74.1秒/100%/0.39 | 77.9秒/100%/0.42 | 78.7秒/100%/0.45 | 87.8秒/100%/0.53 | 79.8秒/91%/0.50 | 79.4秒/96%/0.58 | 82.5秒/28%/0.30 | 87.6秒/30%/0.40 |
| 3段 | 80.4秒/100%/0.40 | 83.6秒/100%/0.43 | 83.8秒/100%/0.46 | 94.5秒/99%/0.54 | 85.3秒/60%/0.41 | 84.6秒/75%/0.51 | 88.4秒/5%/0.18 | 92.9秒/11%/0.27 |
| 5段 | 91.8秒/98%/0.41 | 94.1秒/78%/0.39 | 96.4秒/92%/0.47 | 107.0秒/46%/0.38 | 96.3秒/7%/0.17 | 96.9秒/16%/0.26 | 倒し切れず/0%/0.09 | 倒し切れず/0%/0.16 |
| 8段 | 108.5秒/6%/0.16 | 倒し切れず/0%/0.11 | 116.5秒/9%/0.18 | 倒し切れず/0%/0.10 | 倒し切れず/0%/0.08 | 倒し切れず/0%/0.10 | 倒し切れず/0%/0.04 | 倒し切れず/0%/0.10 |

- 通常・初戦（再戦学習0段）は全ボス65.1〜78.2秒で、目標の60〜80秒帯内。帯外になるのは再戦学習を積んだ条件で、理由は同じボスを狩り続けるほど敵が強く・速くなる設計そのもの。上限は1戦の制限時間180秒と勝率の崩壊（8段では全ボス勝率9%以下、倒し切れない条件が大半）。
- 真剣勝負は再戦学習を1段多く積んだ条件で、時間は通常表の1段先と一致し、得点を1.15で割るため精算は通常以下。連戦挑戦の合計時間は主条件・初戦の平均討伐時間の単純合計で、1体目から8体目まで全勝約568.4秒、5体目から全勝約285.7秒、2連勝で切り上げ約134.0秒、3連勝で切り上げ約203.5秒（合計時間の換算であり、連戦の精算期待値を直接計測した値ではない）。
- 戦い方別（初戦）: 遠距離最強を手に持ち背負いを弱い武器にした持ち方61.5〜73.3秒・勝率96〜100%・精算0.37〜0.72倍。近距離跳躍斬り稼働100%で67.5〜79.8秒・勝率93〜100%・精算0.38〜0.74倍。近距離跳躍斬り稼働95%（ガード併用で稼働を落とした条件）75.1〜88.0秒・勝率80〜100%・精算0.39〜0.69倍で、帯を超える分は稼働を落とした分。近距離最強を背負ったまま遠距離で戦う持ち方84.0〜98.5秒・勝率77〜100%・精算0.39〜0.74倍で、帯外の理由は使っていない強い武器の分まで敵が強くなるため（武器選択画面に「強い武器を持つほど強い敵が集まる」と明記済みで、背負いを替える判断で避けられる）。
- 精算は全ボス×再戦学習段階の通常戦で最大0.69倍、戦い方別でも最大0.74倍で、約0.965倍以下を満たす。無作為入力は全ボス勝率0%・精算最大0.13倍、放置は得点0・討伐の星屑0個・精算0倍で、放置・無作為で黒字にならない。
- 勝率85%超は通常・初戦の全ボス（93〜100%）などで、育ち切った最大構成で挑む勝利周回範囲として許容する。理由は、その範囲でも精算が最大0.69倍でコイン稼ぎにならず、同じボスを狩り続けると再戦学習で勝率が崩れること（7・8体目は再戦2〜3段で大きく崩れ、8段では全ボス9%以下）。

### 2. 星屑パットの情報UI簡素化（実装）

ホールごとの風・芝の速さ・傾斜・芝の目と打ち方選択は維持し、打つ前の常時表示を要点のみに削った（adapt-core.ts に puttCondChips を追加、play-ui.tsx の表示変更。条件生成・数値・打ち方補正・回転補正・全18コース・転がり物理・精算は未変更）。

- 条件表示は4チップ＋「詳しく」ボタン。常時表示は風（「なし」または矢印＋「風」「強い風」）・芝の速さ（重い/普通/速い）・傾斜（矢印＋必要なら強/弱）・芝の目（矢印）の要点のみで、方向矢印は8方位。「詳しく」を押すと従来の条件文・コースの読みの一言・打ち方と回転の説明・方向操作の説明が開き、もう一度押すと閉じる。
- ホール開始メッセージは「コース名。カップまで距離」のみに短縮。プレイ中HUDはホール数・コース名・基準打数・合計/目標・残り秒を中心に圧縮し、参加費と連巡りの持ち帰り予定はプレイ中HUDから外した（参加費は選択・精算側、持ち帰り予定は切り上げ選択側で確認できる）。
- 打ち方ボタンに副表示（刻む=安全に寄せる／まっすぐ=標準／一気に狙う=入れば得点+20）、回転ボタンに副表示（逆回転=止まり際で噛む／無回転=そのまま／順回転=伸びる）。打つボタンは状態で文言が変わる（長押しで溜めて離して打つ／離して打つ（強さ数値）／転がっている…）。
- 方向操作はコースをなぞる・タップする方向へ向く既存操作を維持し、球から28未満の近すぎるタップでは角度変更を無視して角度が跳ねないようにした。左右ボタンは「方向」として表示・読み上げする。キャンバスには球の位置に太い方向矢印と矢じりを追加し、予測の点は従来どおり同じ転がり物理で描く。パフォーマンスでは矢印を濃い色の平たい表示にする。

### 2. 計測結果

出荷コードを直接読み込む計測（最大構成=永続強化Lv15相当・道具power11、実行誤差は角度σ1.1度・強さσ2.8、ライバル目標600点、実際の rivalScore で40回平均、ボーナス合計上限1.18倍・負け上限0.92倍・引き分け上限0.98倍を含む）。読み替え戦略は実際のホール条件込み物理で角度・強さ・回転を探索して最善手を選ぶ上限寄りモデル、繰り返し戦略は1打目に無風・通常条件で覚えた角度と強さをそのまま打ち、以降は条件を読まずカップ方向へ距離なりの強さで打つモデル。

| 条件 | 戦略 | 試行 | 勝率 | 平均打数 | 平均得点 | 精算平均 |
|---|---|---|---|---|---|---|
| 巡り1 | 繰り返し | 40巡り | 83% | 6.1打 | 474点 | 0.618倍 |
| 巡り1 | 読み替え | 40巡り | 98% | 5.1打 | 523点 | 0.778倍 |
| 巡り6 | 繰り返し | 30巡り | 63% | 11.2打 | 390点 | 0.389倍 |
| 巡り6 | 読み替え | 30巡り | 97% | 9.8打 | 457点 | 0.556倍 |
| 巡り2 | 読み替え | 20巡り | 75% | 6.9打 | 454点 | 0.560倍 |
| 巡り3 | 読み替え | 20巡り | 100% | 7.3打 | 452点 | 0.560倍 |
| 巡り4 | 読み替え | 20巡り | 55% | 11.0打 | 337点 | 0.347倍 |
| 巡り5 | 読み替え | 20巡り | 75% | 9.6打 | 442点 | 0.507倍 |
| 巡り1 | 無作為 | 60巡り | 0% | 15.5打 | 126点 | 0.059倍 |
| 巡り6 | 無作為 | 60巡り | 0% | 17.6打 | 54点 | 0.017倍 |
| 放置 | 0打 | - | - | 0打 | 0点 | 0倍（芝の星屑0個） |

繰り返し戦略は巡り1・巡り6とも読み替えより不利（精算0.618＜0.778倍、0.389＜0.556倍）。最大構成の精算は最大0.778倍で約0.965倍以下。無作為・放置で黒字にならない。

### 3. 星屑剣戟アリーナの視認性（実装）

精算式・相手数値・勝率を決める数値・得点換算は未変更で、変更は選択画面の明示・描画・ヒットストップと命中演出のみ。精算・勝率帯は現行水準を維持する根拠は、相手数値・得点・換算・精算コードが未変更であること。

- 選択画面の見出しを「1対1で8人の剣士に挑む。勝つと次の剣士と舞台が開く（開いている剣士 n/8人）」とし、各相手ボタンに「1人目 →」から「8人目」の段階表示を追加（未解放でも何人目か分かる）。選択中の相手表示と読み上げ文にも「何人目」「1対1で戦う」を明記した。
- 対戦描画は両者を1.18倍に拡大（自キャラ・相手・影分身・回避の残像すべて。390幅ではキャンバスが約0.54倍に縮むため実表示でも大きく見える）。足元マーカーは自分=金色の輪、相手=赤色の輪。名前は色分けした札（自分=橙色「自分（狐）」、相手=赤色「何人目 名前」）で体力バーを太くした。
- 予告は相手の斬撃範囲をパフォーマンスを含む全画質で表示し、構え中は赤い危険範囲と左端の赤線を強く表示、「構え！」は濃い札＋進行リング＋白文字で直前で赤くなる。受けはガード中常時、盾の弧を表示（自分=水色、相手=青灰色、受け止めた瞬間は太く明るく光る。パフォーマンスでは濃い色の平たい弧）。
- 斬撃軌跡は表示200→290msに延長して太くし、自分=金色、相手=赤色、通常画質では白い芯を追加（パフォーマンスでも橙と赤で区別できる）。命中表示は文字1.18倍＋輪郭で読みやすくした。
- ヒットストップは反撃命中45→85ms、完璧な回避・完璧な受け35→70ms、通常命中25ms・受け止められたとき30ms・通常被弾35msを新設、重い一太刀・居合を受けたとき60ms＋強い揺れを追加し、ヒットストップ中の時間進行を0.18→0.08倍にして止まる感触を強めた。

### 390幅の実画面確認

監査プローブの携帯表示（390幅、表示高さ844）で入口→選択→対戦→精算を通し、横はみ出し0px・大きな重なりなしを確認した。監査の決定論的チェックも携帯横はみ出し0pxで合格（フォント取得失敗と /auth/status のエラーは監査の外部通信遮断による想定内）。

- 星屑ボス討伐: 遊び広場→参加費100枚→ボス選択・武器選択→戦い開始の画面（ボス・狐・体力・回避/ガード/撤退ボタン）を確認し、放置でボスが去って精算（得点0・参加費の一部返還）まで到達した。
- 星屑パット: 入口→参加費→巡り選択→開始で、条件チップ4つ（風・芝の速さ・傾斜・芝の目）と「詳しく」の開閉、方向矢印、打ち方・回転の副表示、強さ表示を確認し、打って3ホール進めて精算（18打・79点）まで到達した。
- 星屑剣戟アリーナ: 入口→参加費→選択画面で「1対1で8人の剣士に挑む（開いている剣士1/8人）」と各ボタンの「何人目 →」表示を確認し、対戦画面で自分（橙の札・金の輪）・相手（赤の札・赤の輪）・「構え！」予告を確認、斬る/ガード/回避を操作して精算（負け・5点）まで到達した。近距離では名前札が隣り合うが色で区別できる。
- 参加費不足の確認のためサンドボックス内だけ開発用コインを補って確認した。本番データへの書き込みはない。

### 核心回帰・不変条件

- 出荷コードの静的照合: 1階の周回基礎は刻印基準18×1.5=27枚、影狐は刻印基準の55%（ghostPayout の0.55倍）、星屑の祭壇は3,000万枚×7/Lv（altarCost(0)=30,000,000、altarCost(1)=210,000,000）、メインスロットは600/50/10/4倍・空白10%・強化なし（重み3.6／14.4×6／10）、公開9種は defense/boss/slash/airhockey/baseball/soccerpk/boxing/fishing/golf のまま、直ドリ対策コードなし、ハンドルアシストなし、チー牛・チーズ牛丼の語は client/src と server/src 内0件。
- 今回追加した表示文に指示語・英語表記はない。精算式・参加費・全ベット二段確認・道具価格・広場レート・セーブ形式は未変更。軽量/パフォーマンスは平たい表示のまま、きれいMAXの解像度は未変更。AIっぽい画像は入れていない。

### 確認済み

- ボス討伐の通常・初戦・最大構成・上手いプレイが全ボス65.1〜78.2秒で60〜80秒帯内であること（計測モデル）、帯外条件の理由と上限、精算最大0.74倍、勝率85%超の理由、放置・無作為で黒字にならないこと。
- パットの条件チップ化と「詳しく」開閉、繰り返し戦略が読み替えより不利であること、最大構成精算最大0.778倍、無作為・放置で黒字にならないこと。
- 剣戟の1対1・8人段階制の明示と対戦中の色分け・拡大・予告・受け・斬撃軌跡、ヒットストップ強化、精算・勝率の数値未変更。
- 390幅で3種とも入口→対戦→精算まで到達し、横はみ出し0pxであること。核心回帰の静的照合。

### 未確認

- 実機（Intel N100含む）のFPS・手触り・ドパ、音の聞こえ方、390×590ちょうどの実寸（プローブ寸法固定のため）、実プレイヤーの勝率・精算・戦い時間（ボスとパットはモデルの推定）、軽量/パフォーマンス/きれいMAXの実画面で未確認の範囲、単作で売れるか（他AI再判定待ち。「単作で売れる」とは名乗らない）。公開pushはしていない（最後にまとめて）。

（本節の追記範囲: 6872行目から本行まで。追記前6870行）

## 2026-12-21 防衛戦シナジー・ボクシング決壊・エアホッケー壁反射スライス

公開pushなし（公開は最後にまとめて）。精算式・参加費・全ベット二段確認・
道具価格・広場レート・公開9種は不変。セーブ形式は変更なし（相乗・決壊・
壁反射ゴール数は試合内状態のみ）。

### 実装

- 星屑防衛戦: 強化8種に相方を定め、両方持つと相乗が発動（段=少ない方の
  個数、上限2段）。爆炎（威力×範囲: 範囲威力60%→段ごとに+22%、範囲
  +30%/段）、凍結連射（凍結×連射: 鈍った敵への威力+20%/段）、貫援
  （貫通×援護: 援護威力+20%/段、援護弾も段数分貫通）、城門（城壁×薙ぎ:
  薙ぎ撃破で城+2×段、城壁回復+50%/段）。数式は adapt-core.ts の
  defSynergyMods に集約し実ゲームと計測が共用。強化選択カードに
  「相方の印と組むと相乗名」帯、相方所持時は金枠+「選ぶと発動」、
  発動中一覧、発動時の波帯表示。敵の戦術学習・波ごと戦術6種は維持。
- 星屑ボクシング: 局面ごとの決壊を adapt-core.ts の boxBreakdown に集約。
  疲労中カウンターは威力1.5倍・相手の息-18・隙+0.35秒・受け止め率
  0.55倍・二発目1.3倍。怒り中は完璧な回避か溜め拳のカウンターのみ
  1.4倍で決壊（ダウン後の怒りが続くため通常反撃では決壊しない）。
  慎重中は溜め拳・完璧な回避のみ1.35倍。通常局面の完璧なカウンターは
  1.25倍。決壊時は大きな文字・橙の粒子2重・画面揺れ15・低音+上昇音+
  ノイズ・興奮演出で通常命中（揺れ5）と明確に差別化。決壊回数は得点の
  カウンター項と終了文に反映。癖読み・フェイント・溜め拳・局面は維持。
- 星屑エアホッケー: 縦長台の左右壁を活かす壁反射ショット。自分の攻め球
  が左右壁に当たると角度を変えて速度1.12倍（上限1080）に加速し、
  「壁で加速！」表示・粒子・高い音で示す。壁反射ゴールは素点+35点
  （3回まで）を hockeyRawScore に追加し、既存の氷の星屑ボーナスと併用。
  相手の壁反射には加速なし。壁反射の繰り返しは既存の癖学習で深く構え
  られて不利になる。癖学習・フェイント・溜め打ち・局面は維持。

### 計測（出荷コードの純粋関数を直接importした交換モデル、最大構成）

精算は得点比式+勝利1.12倍+道具1.11倍、ライバル目標850点の振れ平均。
実プレイヤーの値そのものではなく上限寄りの推定。

星屑防衛戦（400回平均、波単位モデル）:

| 戦い方 | 到達波 | 換算点 | 精算期待値 |
|---|---|---|---|
| 単一強化（威力のみ繰り返し、適応で対策） | 14.0 | 785 | 0.747倍 |
| 相乗を組む構成 | 20.0 | 885 | 0.839倍 |
| 無作為 | 14.0 | 788 | 0.743倍 |
| 放置 | 6.0 | 0 | 0倍 |

相乗構成は単一繰り返しより6波長く持ち、適応後も勝ち筋が残る。
最大構成でも第20波で必ず落ち、精算0.839倍は約0.965倍以下。

星屑ボクシング（400回平均、交換モデル）:

| 相手・戦い方 | 勝率 | 換算点 | 決壊回数 | 精算期待値 |
|---|---|---|---|---|
| ポン太・単調な連打 | 0% | 309 | 0.0 | 0.129倍 |
| ポン太・カウンター狙い | 100% | 433 | 3.1 | 0.253倍 |
| ポン太・ガードのみ | 0% | 64 | 0.0 | 0.006倍 |
| ポン太・無作為 | 100% | 421 | 1.5 | 0.241倍 |
| 星拳王・単調な連打 | 0% | 46 | 0.0 | 0.003倍 |
| 星拳王・カウンター狙い | 100% | 539 | 5.9 | 0.405倍 |
| 星拳王・ガードのみ | 0% | 10 | 0.0 | 0倍 |
| 星拳王・無作為 | 17% | 303 | 0.9 | 0.134倍 |
| 放置（両相手） | 0% | 0 | 0.0 | 0倍 |

カウンター狙いは連打より明確に有利で決壊が山場を作る。最大構成の
勝率100%は勝利周回範囲（精算は0.405倍以下で黒字周回にはならない）。
放置・無作為・ガードのみで黒字なし。

星屑エアホッケー（600回平均、ラリー交換モデル）:

| 相手・戦い方 | 勝率 | 換算点 | 壁反射ゴール | 精算期待値 |
|---|---|---|---|---|
| コロ・正面のみ繰り返し | 53% | 577 | 0.0 | 0.657倍 |
| コロ・壁反射を混ぜる | 71% | 715 | 1.0 | 0.893倍 |
| コロ・壁反射のみ繰り返し | 51% | 647 | 4.0 | 0.759倍 |
| コロ・無作為 | 12% | 263 | 0.4 | 0.200倍 |
| 星氷王・正面のみ繰り返し | 5% | 219 | 0.0 | 0.143倍 |
| 星氷王・壁反射を混ぜる | 32% | 499 | 0.7 | 0.588倍 |
| 星氷王・壁反射のみ繰り返し | 2% | 224 | 1.5 | 0.127倍 |
| 星氷王・無作為 | 0% | 141 | 0.2 | 0.051倍 |
| 放置（両相手） | 0% | 0 | 0.0 | 0倍 |

壁反射を混ぜる上手いプレイが正面繰り返しより有利で、壁反射だけの
繰り返しは学習で不利になる。最大構成精算は0.893倍で約0.965倍以下、
放置・無作為で黒字なし。

### 390幅実画面（監査プローブ、サンドボックス内のみ開発用コイン補充）

- 防衛戦: 入口→説明（相乗の明記）→第1波→強化選択（3候補すべてに
  相乗帯表示を確認。帯の文字がカード下で切れる問題を見つけ、帯を短縮し
  選択画面をスクロール可能に修正）→第2波→精算パネルまで到達。
- ボクシング: 入口→説明（決壊条件の明記）→対戦（局面表示）→精算
  （終了文に決壊回数表示）まで到達。
- エアホッケー: 入口→説明（壁反射加速・得点の明記）→対戦（縦長台・
  局面表示）→精算（壁反射ゴール数表示）まで到達。
- 3種とも横はみ出し0px（監査 mobile_overflow_px 0）。

### 核心回帰（静的照合）

新規1F基礎27枚（base18×1.5）、影狐55%、星屑の祭壇3,000万枚×7/Lv、
メインスロット600/50/10/4倍・空白10%・強化なし、直ドリ対策なし
（直ドリ環境の注記のみ）、ハンドルアシストなし、公開9種
（defense/boss/slash/airhockey/baseball/soccerpk/boxing/fishing/golf）、
チー牛語0件。

### 未確認

実機FPS・手触り・ドパ・音、390×590実寸、実プレイヤーの勝率・精算、
決壊・壁加速の実プレイでの発生頻度と気持ちよさ、軽量/パフォーマンス/
きれいMAXでの見え方、単作で売れるか（他AI再判定・実機確認なしに
名乗らない）。

## 2026-12-21 画面外cullのポップイン修正スライス

公開pushなし（公開は最後にまとめて）。セーブ形式・経済・技・価格は
不変。新要素なし。変更は client/src/game.ts のみ（32709行→32897行）。

### 原因と実装

- 固定余白だけでは、15fpsでダッシュ780px/秒・落下1320px/秒の
  カメラ移動（1描画で52〜88 world px）と、引っかかり後の追いつきで、
  要素が「描かれていない状態」から画面内へ一気に跨いでいた。
  カメラ速度を実測し、進行方向へ速度×0.30秒（上限420px）の先読み
  余白、逆側へその1/4を全描画判定に加えた。ダッシュ時は進入側
  234px、落下時は396pxの先読みで、1描画の移動量を大きく上回る。
- 要素ごとに出現/消去のヒステリシス（消去は出現余白+180px）を
  影狐・粒子・吹き出し文字・弾・残像・装飾（提灯・花火・像・祭壇・
  決闘場装飾）・地形（星棚・トゲ床・偽壁）・扉・強化ブロック
  （価格表示含むカード全体）・看板・門・ゴール旗・カート表示・
  入口札・星冠・他プレイヤー・CPU・対抗/自己ベスト影狐・
  バネ・中間地点・隠しコイン・星のかけら・台座・謎の立て札へ適用。
  x窓も180px広げ、窓側で先に落とさない。
- 点判定だった広い要素を実寸の矩形判定へ直した: トゲ床（中心判定で
  近い端が画面内でも消えていた）、偽壁、扉（名前札が下から
  滑り込んでいた）、門・ゴール旗（基点より364/232px高い頂部）、
  強化ブロックのカード、台座の名前札、カートの横断幕。
- 静的層キャッシュ: 描画カメラを端末画素の格子へ合わせた。層は
  変換を格子へ丸め、動的画布は正確なカメラで描いていたため、
  ジャンプ中に焼き付け地形だけが画素単位で段々動き、ブロックや
  狐と相対的に滑って見えていた。再構築で丸めの位相が変わる
  位置跳びも同じ格子で消える。層の再描画開始もカメラ速度分
  （地形は最大160/96 CSS px）早め、再描画の重い描画の間に
  層の端が露出しない。タイル/層を焼く間は先読みとヒステリシス
  状態に触れない（焼き付けは自枠の余白だけで決定的）。
- 画面外の処理なしは維持: 先読みは画面周りの帯だけを広げ、
  影狐の稼ぎは距離によらず計算のみ、粒子・ブロックの跳ね・
  昇降台の更新は先読み帯の中で再開してから描かれる。
  軽量/パフォーマンスの解像度方針ときれいMAXの200%超解像は不変。

### 計測（390幅プローブ、普通設定、同操作列で先読み入り/切り比較）

操作列: 塔へ入る→右24回+跳ぶ4回→左24回+跳ぶ4回→設定で数値読み。
描画要素数は判定を通過した動的要素の数（設定画面に表示追加）。

| 方式 | 表示要素 平均/描画 | 最大 | fps | 描画/更新ms |
| --- | ---: | ---: | ---: | --- |
| 従来（固定余白のみ） | 19件 | 23件 | 60 | 0.0 / 0.0 |
| 先読み+ヒステリシス | 21件 | 24件 | 60 | 0.0 / 0.0 |

- 余白拡大分の描画増は平均+2件（+約11%）、最大+1件。増分は
  画面外帯で保持される要素で、画布で切り取られる描画が大半。
- プローブ環境の時計は粗く、描画/更新msは両方式とも0.0ms表示で
  差は測れない（生値の中央値も160〜176msと時計の量子化そのもの）。
  JS時間の悪化なしはfps60維持と描画要素+2件からの判断で、
  実機の数値ではない。
- 390幅実画面: 工房の左右移動・跳躍前後の画面で、画面端の
  ブロック・価格表示・看板が欠けず、明滅・位置跳び・重なり・
  横はみ出し（監査 mobile_overflow_px 0）は見られなかった。
  軽量/パフォーマンス/きれいMAXへの切替も表示され、きれいMAXは
  内部解像度200%表示を維持。

### 核心回帰（実値照合）

新規1F基礎27枚（base18×1.5、HUD「1周+27枚」）、影狐55%
（stampBase×0.55）、星屑の祭壇3,000万枚×7/Lv
（stackBulkQuote(30_000_000, 7, …)、設定画面「注ぐには
3,000万枚必要」「1段ごとに7倍」）、メインスロット強化なし・
777=600倍・★★★50倍・◆◆◆10倍・他4倍・空白10%・7が3.6%・
他各14.4%（slot-logic.ts の表）、直ドリ対策なし
（race.ts の直ドリ環境注記）、ハンドルアシストなし
（race.ts「No steering help of any kind」）、公開9種
（defense/boss/slash/airhockey/baseball/soccerpk/boxing/
fishing/golf）、チー牛語0件。

### 未確認

実機（Intel N100含む）のFPS・手触り・ドパ、390×590ちょうどの
実寸、ダッシュ/滑空/高速落下中の画面端（プローブでは技未所持と
キー長押し不可のため高速移動を再現できず、先読み量と1描画の
移動量の比較による判断）、JSフレーム時間の実機数値。
公開pushはしていない（最後にまとめて）。

## 2026-12-21 メイン優先: 入力遅延・フレーム時間の計測と支配要因修正

### 計測方法（粗い時計でも実数値）

プローブ環境の performance.now() は粗く量子化され、描画1回の
単発スパンが平均156〜169ms・最大192msと、フレーム平均
16.7〜19.2ms／約58fpsに矛盾する値を返す。Date.now() は同期
実行中にほぼ止まり、合計÷回数でも0.002ms/回等の虚数になる。
そこで設定画面に「重さを計測する」を追加し、別スレッドの
Worker時計で区間合計を測って回数で割る一括計測 benchPerf()
を実装した（Worker不可時は Date.now() にフォールバック）。
計測中は保存・トースト・音・画面情報送信を止め、各区間の前後で
セーブ・位置・速度・タイマー・コース・カメラ・入力・粒子等を
復元するので、コイン取得・消費・保存は起きない。解像度が
落ちた画布では値が甘くなるため、計測中は内部解像度100%に
固定し、画布寸法を併記する。計測の合間に通常ループが回って
フレーム統計と解像度調整を汚していた問題も、計測中はループを
止める形で塞いだ。

入力は種別（移動／跳ぶ／ダッシュ／下／攻撃）ごとに、押下から
最初に反映された描画フレームまでのフレーム数とmsを記録する。
頭突きは直近の跳ぶ入力から頭突き成立までの時間・フレーム数を
記録し、一括計測では1F下段ブロック真下から跳び続けて成立
までの物理段数も数える。設定画面の生値表示にフレーム平均／
95%／最大・33ms超件数、描画・更新の平均／中央／95%／最大、
移動・跳ぶ入力と頭突きのフレーム数、表示要素平均／最大、
先読み余白、一括計測結果を出す。時計が粗い端末では
「時計の刻みが粗い端末では描画・更新・入力のms生値が実時間
より大きく出る。フレーム数と一括計測が実時間に近い」と
併記する。入力遅延の最大表示が平均を下回る矛盾も直した。

### 計測値（普通設定・390幅・新規状態1F・画布390x844・内部解像度100%）

修正前（Worker時計・一括計測、合計÷回数）:

| 区間 | ms/回 | 回数 |
|---|---:|---:|
| 描画静止 | 0.403 | 600 |
| 描画移動 | 0.575 | 600 |
| 層再描画（背景＋地形の全面） | 1.240 | 120 |
| 更新待機 | 0.051 | 600 |
| 更新移動 | 0.241 | 240 |
| 物理1段 | 0.047 | 480 |
| 画面情報構築 | 0.553 | 300 |
| 入力処理 | 0.029 | 300 |
| 頭突き処理 | 0.059 | 300 |
| 頭突き到達 | 7物理段（約58.3ms） | - |

表示要素は平均10件／描画、移動時平均12件、最大26件。
移動入力・跳ぶ入力とも反映は1フレーム（最大1、移動6回・
跳ぶ2回）で、余分な1フレーム待ちはない。入力処理そのものも
0.029ms/回と小さく、入力遅延の支配要因は入力経路ではない。
フレーム間隔は平均17.91ms／95%16.8ms／最大66.7ms、
33ms超4/214。ただしタイトル→入場・設定切替の遷移フレームを
含む値で、通常プレイだけの値ではない。ms生値（描画平均
156.57ms、入力平均216ms等）は時計の量子化そのもので、
フレーム数と一括計測だけが実時間に近い。

支配要因の順位: (1) 層再描画1.240msが描画静止0.403msの約3倍で
最大の周期的な山。カメラが層の余白を跨ぐたびに起き、弱い
CPUでは30FPSを割って次の入力を待たせるフレームになる。
(2) 画面情報構築0.553msが200〜350msごとに発生し、React
再描画は別途かかる（再描画そのものの実時間は未計測）。
(3) 更新移動0.241ms。描画移動と静止の差0.172msはカメラ移動・
画面外判定の先読み・層再描画の償却を含む。

### 修正内容

- 粗い時計の異常値を解像度調整から除外: フレーム間隔の
  2倍+4msを超える描画／更新スパンは、そのフレーム内に収まる
  実作業ではあり得ない時計の人工物として作業量EMAに入れない
  （生値リングには従来どおり記録）。従来は描画EMAが上限付近に
  張り付き、復帰条件（作業量6ms未満）を二度と満たせず、普通
  設定がぼやけたまま戻らない可能性があった。時計が粗いと
  判定した端末では、解像度復帰を作業量ではなくフレーム
  間隔で判断する。復帰も速めた（低下後クールダウン
  900→300フレーム、復帰段差0.02→0.04、復帰間隔600→180）。
- 層の余白を縮小して再描画の山を小さくした: 地形
  320x192→224x128、背景160x64→112x48（再描画面積で地形
  約27%・背景約16%減）。再描画の頻度は上がるが1回の山は
  小さくなり、速度に応じた先読みで端が見える前に再描画を
  始めるため、画面端のポップインは起きない。画面外要素を
  処理しない原則と先読み余白・ヒステリシスは不変。
- 画面情報構築の静的部分をキャッシュ: 転生特典一覧と能力
  一覧は段位・スイッチが変わったときだけ組み直す。まとめ買い
  見積もりのキャッシュも300ms→700msに延ばした（購入時は
  再見積もりするので支払い額は変わらない）。

### 修正後（同一条件・同一手順）

| 区間 | 修正前 | 修正後 |
|---|---:|---:|
| 描画静止 | 0.403 | 0.365 |
| 描画移動 | 0.575 | 0.727 |
| 層再描画 | 1.240 | 0.865（約30%減） |
| 更新待機 | 0.051 | 0.035 |
| 更新移動 | 0.241 | 0.187 |
| 物理1段 | 0.047 | 0.034 |
| 画面情報構築 | 0.553 | 0.379（約31%減） |
| 入力処理 | 0.029 | 0.028 |
| 頭突き処理 | 0.059 | 0.049 |
| 頭突き到達 | 7物理段 | 7物理段 |

描画移動だけ増えたのは、掃引中に余白を跨ぐ回数が増えて
層再描画の償却分が乗るためで、1回の山（層再描画）は
1.240→0.865msに下がっている。走行中の再描画総量はほぼ
同じで、フレームの下限を決める山が小さくなった。
移動・跳ぶ入力の反映は修正後も1フレーム（最大1）。
表示要素は平均10件／最大20件。フレーム間隔は平均18.66ms／
95%16.8ms／最大233.3ms・33ms超8/226だが、遷移と一括計測の
同期区間を含むため通常プレイの値ではない。

### 核心回帰

- 新規状態の所持コイン150枚、HUD「1周 +27枚」を実画面で確認。
  1F基礎27枚は base18×1.5（clearBase）。初回クリア報酬は
  基礎27枚＋速度ボーナス（基礎の0〜75%、負にならない）＋
  初回ボーナス基礎分27枚で54〜74枚になる計算経路をコードで
  照合した。プローブはキー長押しができず短い押下では狐が
  ほとんど進まないため、新規状態での1F実走破と報酬受領は
  未確認として分ける。
- 頭突き価格とまとめ買いの一致: 影狐の速さLv0は単品1,000枚
  （価格表1000×2.07^段）、まとめ買い×10合計135万枚
  （実合計1,349,021枚）・買ったあとの次144万枚（1,444,453枚）、
  ×100合計370溝枚・次395溝枚を実画面と数値計算で照合。
  影狐ブロックは単品1,500枚、頭突き時の不足表示
  「あと1,350枚足りない」（所持150枚）とまとめ買いの
  「買ったあとの次は1500枚」が一致した。単品もまとめ買いも
  同じ価格関数を通る。
- 仕様不変: 影狐55%（stampBase×0.55）、星屑の祭壇
  3,000万枚×7/Lv（30_000_000×7^段、設定画面表示も一致）、
  メインスロット強化なし・777=600倍・★★★50倍・◆◆◆10倍・
  他4倍・空白10%・7が3.6%・他各14.4%（slot-logic.tsの表）、
  直ドリ対策なし、ハンドルアシストなし、公開9種
  （defense/boss/slash/airhockey/baseball/soccerpk/boxing/
  fishing/golf）、チー牛語0件。セーブデータは消していない。
- 390幅: 監査の横はみ出し0px。工房の実画面でブロック・
  価格表示・吹き出し・まとめ買いパネルが欠けず、大きな
  重なりは見られなかった。画面端のブロックも欠けや位置跳び
  なく描かれていた。プローブ画面は390x758でゲーム枠844px
  より低く、上部HUDがスクロール位置で一部切れて見える点は
  390x590ちょうどの実寸では未確認。

### 未確認

実機Intel N100でのFPS・入力の手触り・ドパ（プローブ数値は
サンドボックスCPUの値で、実機の数値ではない）、390x590
ちょうどの実寸、ダッシュ／滑空／高速落下中の画面端
ポップイン（技未所持とキー長押し不可のため高速移動を
再現できず、先読み量と表示要素数からの判断）、React再描画
そのものの実時間、描画内部部品ごとの実時間内訳、ライブ
頭突きの入力フレーム数（到達シミュレーションは7物理段・
約58.3ms）、新規状態1Fの実走破と報酬受領、軽量／
パフォーマンス／きれいMAXでの今回計測値（今回は普通設定）。
公開版へのpushはしていない（公開は最後にまとめて）。

## 2026-12-21 メイン優先: 本編HUD/UI重なりの数値化と削減

### 計測方法

設定画面に「重なりを計測する」を追加した。押すと設定を閉じ、
1Fの代表3画面（集いの広間／工房＝吹き出しとまとめ買い表示中／
アスレ＝コース中）を順に組み立て、通常ループを止めて描画し、
画面部品（上部ボタン・施設ボタン・情報欄・まとめ買い・
タッチキー・扉ボタン・エモート）の実寸矩形と、描画が記録した
札の矩形（ブロック札＝名前と価格、吹き出し）、扉の札と看板の
計算矩形を集めて、全要素の組ごとの重なり件数・面積
（画面部品×札を内訳表示）と、画面中心帯（横25〜75%・
縦35〜65%）の占有率を出す。中心占有は全要素と画面部品のみ
（画面部品＋吹き出し）の2通り。計測後は位置・コース・セーブを
復元し、保存も消費もしない。札の記録は計測中だけ有効で、
通常プレイの描画は空判定1回だけ増える。

### 計測値（390幅・普通設定・画布390x844）

| 画面 | 要素 | 重なり | 画面部品×札 | 中心占有 | 画面部品のみ |
|---|---:|---:|---:|---:|---:|
| 集いの広間 | 16件 | 0組/0px² | 0組/0px² | 7.1% | 0% |
| 工房 | 21件 | 0組/0px² | 0組/0px² | 87.9% | 32.8% |
| アスレ | 16件 | 2組/570px² | 2組/570px² | 9.2% | 4.8% |

アスレの重なりは両方ともエモートボタン×ブロック札
（466px²と104px²）。コース開始直後は工房のブロック札が
画面内に残り、左下のエモートボタンがその上に乗っていた。
工房の中心占有87.9%は大半がブロック札そのもの（工房の
中身）で、画面部品のみでは32.8%、ほぼ説明吹き出し。
吹き出しは上部HUD・狐・札・まとめ買い・タッチキーを避ける
配置探索の結果、空いている中心帯に置かれる。

### 修正内容

- コース中はエモートボタンを出さない。周回中は社交ボタンより
  札と進路が見えることが優先で、Gキーのエモート自体は残る。
- 施設ボタン（決闘／レース／広場／対戦／賭け場／配達便）を
  高さ36→32px・文字13.5→12.5pxに圧縮し、上部HUDの積み高さを
  下げた。入口の格下げはせず、並びと色は不変。
- 携帯幅の吹き出しを幅340→330px、余白10→8px、行高19→18px・
  状態行21→20pxに詰めた。文字の大きさは不変で、価格と不足額の
  表示は欠けていないことを実画面で確認した。

### 修正後（同一条件・同一手順）

| 画面 | 要素 | 重なり | 画面部品×札 | 中心占有 | 画面部品のみ |
|---|---:|---:|---:|---:|---:|
| 集いの広間 | 16件 | 0組/0px² | 0組/0px² | 7.1% | 0% |
| 工房 | 21件 | 0組/0px² | 0組/0px² | 86.3% | 31.3% |
| アスレ | 15件 | 0組/0px² | 0組/0px² | 6.8% | 2.4% |

3画面とも重なり0組になった。工房の中心占有は全要素
87.9→86.3%、画面部品のみ32.8→31.3%。残りはブロック札と
説明吹き出しで、吹き出しを中心帯から追い出すと札やHUDに
重なるため、重なり0を優先して中心帯に残した。アスレは
中心占有9.2→6.8%、画面部品のみ4.8→2.4%。

### 確認範囲

- 390幅実画面（工房）で、吹き出し全文・価格札・まとめ買い
  パネルが欠けず切れずに見えること、情報欄が上段ブロックの
  範囲札に重なっていないことを確認した。監査の横はみ出し0px。
- 扉の札は扉中心に文字中央揃えで描く経路（drawTextSign の
  textAlign center、扉のx中心）を確認した。
- 小さな表示（FPS・入力・通信）は情報欄左上に11px・薄い白で
  出ていることを実画面で確認した。
- 核心回帰: 新規状態150枚・HUD「1周 +27枚」、影狐の速さ
  まとめ買い×10合計135万枚・次144万枚、×100合計370溝枚・
  次395溝枚を実画面で確認（単品1,000枚の価格表と一致）。
  1F基礎27枚・影狐55%・星屑の祭壇3,000万枚×7/Lv・
  メインスロット600/50/10/4倍空白10%・直ドリ対策なし・
  ハンドルアシストなし・公開9種・チー牛語0件はコード照合。
  1F実走破と報酬受領はプローブのキー長押し不可のため未確認
  （報酬計算経路は前スライスで照合済み）。
- 入力遅延・フレーム時間の直近修正と画面外cullの先読みは
  触っていない。札の記録は計測中のみ。

### 未確認

実機での見え方・手触り、390x590ちょうどの実寸（プローブは
390x758、画布390x844）、2F以降の工房と上段ギャラリーでの
重なり、決闘場・試し跳びの庭の画面、オンライン他プレイヤーの
名前札との重なり。公開版へのpushはしていない（最後にまとめて）。

## 2026-12-21 序盤経済ペース計測と是正 (cg-earlypace-1757, unpublished)

出荷コード実数値 (client/src/game.ts): 開始150枚。1F刻印基礎18、
周回基礎27枚 (18x1.5)、速度ボーナス最大+75%
(min(0.75,max(0,(par0.9-t)/par)x1.6), par8秒)、初回周回ボーナス
基礎x1.0。頭突き強化: 翡翠の刻印120枚 (x1.5/Lv、価格成長x2.92/Lv)、
まるもうけ袋240枚 (自分x1.35/Lv、成長x2.78)、韋駄天の褒美300枚
(速度ボーナス+15%/Lv)、影狐の速さ1,000枚 (+20%/Lv)、幸運の小判
1,200枚 (+8%/Lv)、影の鈴1,100枚 (影狐+10%/Lv)、影狐1,500枚
(是正前) で1周10枚 (刻印基礎18x55%四捨五入)、二段ジャンプ
900,000枚。各階周回基礎 27/405/1,800/10,500/33,000/90,000枚、
刻印初回 120/1,400/5,300/25,700/72,000/177,700枚、技価格
90万/9,900万/7億1,500万/60億/297億5,000万枚
(PRICE_LEVELS 1/90/550/2000/7000/21000)。

方法: 上記式をそのまま転記したシミュレータ (/tmp/econ-sim.py)。
前提: 最適=周回4.5秒・周期5.0秒 (戻り0.5秒)・買い物移動4秒/回・
ビーム探索 (幅400) の最適購入順。普通=周回5.5秒・周期6.5秒・
移動8秒/回・回収期間の短い順に買う。遅い=周回7.5秒 (速度
ボーナス0)・周期10秒・移動15秒/回・回収期間順。影狐は最速
周回をなぞり表示枚/分どおり精算。初回ボーナス込み、記録更新・
印・隠しコイン・オフライン・賭け場収入は除く (実時間はこれより
短くなる側)。

是正前 (影狐1,500枚) 到達時間 (分):
| モデル | 最初の頭突き | 影狐1体目 | 二段ジャンプ |
|---|---:|---:|---:|
| 最適 | 0.0 (開始150>=刻印120) | 11.2 | 20.7 |
| 普通 | 0.0 | 5.7 | 31.9 |
| 遅い | 0.0 | 11.3 | 62.8 |

照合: 最初の頭突きは開始直後、普通モデルは二段31.9分で
「30分で進みたくなる距離」の帯内。全体は cg-econpace-1209 の
計測 (普通周期6.5秒で壁キック232.8分周回+非周回30%で約5.0時間)
から上階の数値が変わっていないため帯内を維持。帯外は影狐:
刻印Lv1時点の回収に約9分 (普通) かかり、普通5.7分・最適は
11.2分まで買わない判断が正解になっていた。効率化の入口が
5分の理解窓の外にあった。

是正 (最小): 1Fの影狐基礎価格だけ1,500->800枚
(ghostBase、ghostCost/ghostCostLog共通)。2F以降は従来式
1500x1.6^(階-1) のまま、1体ごとの成長x2.47、55%、表示枚/分、
オフライン75%は不変。価格はその強化自身の段階だけで上がり、
所得増による値上げはない。購入上限なし、転生・セーブ形式不変
(既存の影狐所持はそのまま、次回価格だけ下がる)。

是正後 (影狐800枚) 到達時間 (分):
| モデル | 最初の頭突き | 影狐1体目 | 二段ジャンプ |
|---|---:|---:|---:|
| 最適 | 0.0 | 2.3 | 20.6 |
| 普通 | 0.0 | 3.3 | 31.2 |
| 遅い | 0.0 | 6.7 | 59.1 |

影狐は最適・普通で5分窓内に入り、二段到達はほぼ不変
(普通31.9->31.2分) で全体約5時間の帯を壊さない。遅いモデルは
影狐6.7分・二段59.1分で、技価格の「迷う高さ」は維持。

核心回帰: ビルド成功。実画面 (390幅) 新規状態で150枚・
「1周+27枚」・影狐札800枚・刻印120枚・二段90万を表示、
横はみ出し0px、重なりなし (監査 verdict pass)。表示価格と
支払いは同じ ghostCost/ghostCostLog 経路 (まとめ買い見積も
bulkPriceLogAt 経由で同一式、影狐x10合計4,599,400枚)。
不変仕様をコード照合: 1F基礎27枚、影狐55%・表示枚/分=実精算・
オフライン75%開示、星屑の祭壇3,000万枚x7/Lv、メインスロット
600/50/10/4倍・空白10%・強化なし、直ドリ対策なし、
ハンドルアシストなし、公開ミニゲーム9種、チー牛語0件。
公開pushはしていない (最後にまとめて)。

未確認: 実機の手触り、実プレイヤーの周回時間 (前提の4.5/5.5/
7.5秒は実測相当の置き数)、ドパ、390x590実寸 (監査は390x758)、
1F実走破での報酬受領 (プローブのキー長押し不可、報酬式は
コードとシミュレータで照合)。

## 2026-12-21 工房中心占有の内訳と頭突き・影狐表示 (cg-centre-breakdown-1808, unpublished)

計測経路: 設定「重なりを計測する」(measureOverlap) の census に
要素種別ごとの件数・中心帯内面積・中心占有率の内訳を追加した。
区分は世界内 (ブロック札・扉の札・看板)／吹き出し／画面部品
(上部・施設ボタン・情報欄・まとめ買い・タッチキー・扉ボタン・
エモート)。中心帯は従来どおり横25-75%・縦35-65%、4px格子。
各種別の%はその種別だけの和集合で、種別同士が重なれば合計は
見出し%を超える。修正前後を同一条件 (390幅・普通設定・画布
390x844・新規150枚) で比較できる。

内訳の確定 (修正後実測): 工房中心占有85.4%の内訳は
世界内ブロック札8件/中心28,592px²/57.0%、吹き出し1件/
中心15,680px²/31.3%、画面部品12件/中心0px²/0%
(上部2・施設ボタン6・情報欄1・まとめ買い1・タッチキー2、
いずれも中心0%)。つまり86%級の数字は工房そのもの
(ブロック札=強化の並び) と説明吹き出しで、画面部品が中心を
塞いでいる分は0%。従来の「画面部品のみ31.3%」は吹き出しを
画面部品側に数えた値だった。集いの広間7.1% (扉の札4件のみ、
画面部品0%)、アスレ7.4% (ブロック札5.0%+情報欄2.4%)。

重なり: 工房は画面部品×札0組、ブロック札同士0組。残るのは
吹き出し×ブロック札4組/1,925px²のみで、吹き出し配置探索の
回避重みを上げ (説明対象200・他ブロック携帯120)、探索刻みを
携帯16px・精査4pxに細かくしても解消しなかった。390x844では
上部HUD・2列のブロック札・まとめ買い・タッチキーの間に
330px幅の吹き出しが札に触れず収まる場所がないためで、吹き出しは
近くのブロックを説明する間だけ出る一過性の表示。集いの広間・
アスレは重なり0組。390幅横はみ出し0px (監査)。

分かりやすさの是正: 新規150枚の工房で次に買う刻印の効果と
影狐の稼ぎが吹き出しを開くまで見えなかったため、刻印カードに
「報酬27→41枚」、影狐カードに「約75枚/分」の小札を価格札と
並べて常時表示した (blockInfo.subLabel、きれい/普通/軽量/
パフォーマンス全描画経路)。小札はカード上方向へ伸ばし、
下端は従来位置のままにして、まとめ買いパネルとの重なり
(下方向に伸ばした初版で2組/774px²) を消した。買える価格札は
金色、買えない価格札は桃色+赤字にして、開始150枚で買える
刻印120枚だけが金色に見える。実画面で150枚・「1周+27枚」・
影狐800枚と「約75枚/分」・刻印120枚金色と「報酬27→41枚」を
確認 (報酬小札の右端はミニマップの下に少し入る)。

核心回帰・不変仕様: 表示価格=支払いとまとめ買い見積=支払いは
従来経路のまま (ghostCost/ghostCostLog・bulkPriceLogAt 共通式、
影狐x10合計4,599,400枚)。1F周回基礎27枚、影狐55%・1F基礎
800枚・表示枚/分=実精算、星屑の祭壇3,000万枚x7/Lv、
メインスロット600/50/10/4倍・空白10%・強化なし、
直ドリ対策なし、ハンドルアシストなし、公開ミニゲーム9種、
チー牛語0件をコード照合。セーブ形式は不変。公開pushなし。

未確認: 実機の見え方・手触り・ドパ、390x590実寸 (監査は
390x758、画布390x844)、2F以降の工房の内訳と重なり、
吹き出し×ブロック札1,925px²の実プレイでの気になり方。

## cg-bubblezero-1833 工房の吹き出し×価格札の重なり0化（2026-12-21）

メイン優先スライス。公開pushなし（公開は最後にまとめて）。

修正前（直前スライス計測、390幅・普通設定・新規150枚・
画布390x844の工房）: 吹き出し幅330px、吹き出し×ブロック札
4組・約1,925px²、画面部品×札0組、札同士0組、工房中心占有
85.4%（ブロック札57.0%＋吹き出し31.3%＋画面部品0%）。
注: 修正前の数値は旧census基準（縦横どちらか1px以下または
16px²未満を除外）で測ったもの。今回の計測は監査P1指摘を
受け、縦横とも0.5px超の重なりをすべて数える厳密基準に
変えたうえでの0であり、小さな重なりを隠した0ではない。

修正方法（表示・計測のみ、価格・報酬・経済数値は不変）:
- 吹き出し幅候補を携帯で330/348/374/306/270/234pxとし、
  330pxで重なり0に置ければ従来の見た目を維持、置けない
  ときだけ別幅で全文を少ない行数に折り返して高さを下げる。
  文字サイズは下げず、説明文の省略・要約なし。携帯の行間
  と余白だけわずかに詰めた（本文15px・価格行16.5px不変）。
- 配置候補を粗い16px格子から、各回避矩形の辺へ6px余白で
  寄せた候補へ変更し、勝者周辺を4px刻みで精査。重なり
  判定では吹き出しを4px膨らませるため、0の場合は札・
  HUD・まとめ買い欄との間に実余白が残る。優先順位は
  計測対象の重なり→狐との重なり→ブロック中心までの距離。
- ブロックカードの回避矩形を実描画へ寄せた（小札あり上
  90・なし64、下端75/81、幅114 world px）。従来は上下2列
  の間の唯一使える帯を回避矩形自身が閉じていた。扉札と
  ルート看板も回避対象に追加。
- ミニマップは工房範囲（district1〜6、工房側）では常時
  退避し、報酬小札・影狐小札・価格札の上に乗らない。
  全体マップは上部バーの地図ボタンから開ける。不可視の
  画面部品は回避矩形・計測のどちらからも除外。
- 計測に区分別集計（吹き出し×ブロック札／×画面部品／
  ×扉・看板、画面部品×札、札同士、画面部品同士）と
  「工房2階」場面（影狐の速さ2階ブロック前、計測専用
  ステージング、終了後に状態とセーブを復元）を追加。
  計測は場面自身のDOM（まとめ買い欄・情報欄・退避済み
  ミニマップ）を避けた配置で測る順序に変更。

修正後実測（設定「重なりを計測する」、390幅・普通設定・
新規150枚・画布390x844、厳密基準）:
- 集いの広間: 要素16件・重なり0組/0px²（全6区分0）、
  中心占有7.1%。
- 工房: 要素21件・重なり0組/0px²（吹き出し×ブロック札
  0・吹き出し×画面部品0・吹き出し×扉・看板0・画面部品
  ×札0・札同士0・画面部品同士0）、中心占有75.9%
  （ブロック札55.6%＋吹き出し20.3%＋画面部品0%）。
  修正前の吹き出し×ブロック札4組・約1,925px²は0に。
- 工房2階: 要素20件・重なり0組/0px²（全6区分0）、
  中心占有68.5%（ブロック札46.7%＋吹き出し21.9%）。
  途中経過では2階だけ吹き出し×ブロック札2組/546px²が
  残り、幅候補348/374pxと行間調整で解消した。
- アスレ: 要素16件・重なり0組/0px²（全6区分0）、
  中心占有7.4%。

実画面確認（390幅・普通設定・新規150枚、影狐の速さ前）:
吹き出し全文「影狐の速さ ×1→Lv1で×1.2・Lv1で1体約
90枚/分／1,000枚・あと850枚足りない」が上下のブロック札
の間の帯に収まり、文字切れ・画面端はみ出しなし。HUDは
最前面で隠れず、まとめ買い欄・タッチキーとも重ならない。
報酬小札「報酬27→41枚」・影狐小札「約75枚/分」・買える
価格札の金色表示（刻印120枚）はミニマップ退避で右端まで
見える。横はみ出し0（監査mobile overflow 0px）。

核心回帰（実画面表示＋本体コード同一式照合＋数値検算。
プローブのキー送信は長押しにならず実走破・頭突き購入の
駆動はできなかったため、その範囲は本体照合で代替）:
- 新規150枚: HUD「1周 +27枚」。本体は1階基礎18×1.5=27、
  目安8秒では速度褒美0で支払い27枚。影狐は18×55%=10枚
  /周、目安8秒で約75枚/分（小札表示と一致）。
- 頭突き表示価格＝支払い: 刻印の表示（blockInfo）と購入
  （hitBlock）が同じunitPriceLogを使い、初回120枚。
  影狐の速さ・影狐・強化も表示と支払いが同一式。
- まとめ買い見積＝支払い: パネル見積とbuyBulkが同じ
  bulkQuoteの合計をspendLogする。実画面の影狐の速さ
  ×10合計135万枚・次144万枚は検算1,349,022枚・
  1,444,453枚と一致。

仕様不変のコード照合: 1F基礎27枚（18×1.5）、影狐55%・
1F影狐800枚（ghostBase(1)=800）、星屑の祭壇3,000万枚
×7/Lv（altarCost）、メインスロット600/50/10/4倍・空白
10%・強化なし（slot-logicの配当表）、直ドリ対策なし
（直線ドリフト同充電のコメントと実装）、ハンドルアシスト
なし（該当実装0件）、公開9種（PLAY_PUBLISHED 9件）、
チー牛語0件。セーブ形式は不変。

未確認: 実機の見え方・手触り・ドパ、390x590実寸（監査は
390x758、画布390x844）、実走破での+27枚と頭突き購入の
実プレイ確認（プローブ長押し不可のため本体照合で代替）、
3F以降の工房の内訳（代表は2Fで確認）。

## cg-techgate-1852 全技ゲート両方向の物理実証（2026-12-21）

メイン優先スライス。公開pushなし。地形・価格・報酬・経済
数値の変更なし（抜け道が見つからなかったため、今回の変更
は本記録のみ）。

方法: 実Game物理をスタブcanvasで駆動する本体シミュレー
ション。技なし側は実物理ビーム探索（100ms人間相当入力・
幅160・14秒地平・跳躍+8%/速度+20%の最大装備、開始は
回廊・上段ブロック天面・地上、4階は入口棚620/800/960、
3階・5階は入口棚620も種に追加）。扉到達=接地かつ扉中心
±110px・高さ±40px。技あり側は同じ物理を操縦パイロット
（棚ごとの誘導＋区間入力列）で進むドアまで通し、コース内
ゲートは区間操縦と区間ビームで確認。「技なし」はその階
到達時点で持ち得る前技のみ＋最大装備（他技の有無は表に
明記。後発技が前技ゲートを代替するのは設計仕様）。

跳躍頂点（素／最大装備）: 一段187/201px、二段343/370px、
三段499/539px。最大装備は跳躍合計+8%上限込み。

登りアスレ（進むドアまで）:
| 階/技 | 技なし（前技+最大装備） | 技あり操縦 |
|---|---|---|
| 1F 二段 | 未到達 最接近611px 最高629px 接地最高428px（棚670は上昇242px、一段頂点201pxで41px不足） | 到達6.4s 全棚ok |
| 2F 三段 | 未到達 最接近512px 最高786px 接地最高428px（棚820は上昇392px、二段頂点370pxで22px不足） | 到達6.0s 全棚ok |
| 3F ダッシュ | 未到達 最接近666px 最高554px（天井下296px間隙、棘床スラブで弧も封鎖） | 到達8.3s ダッシュ着地ok |
| 4F 滑空 | 未到達 最接近726px 接地最高960px（入口棚まで）。壁キック追加の全他技でも同じく未到達 | 到達13.0s 滑空着地920ok |
| 5F 壁キック | 未到達 最接近307px 接地最高1062px（屋根のみ、柱1540と天井1400で封鎖） | 到達26.2s 煙突着地1400・東棚1480・柱1540ok |

コース内ゲート（区間）:
- 2F二段壁300: 技あり通過1.2s（頂点372px）／技なし最大
  装備は最高201pxで99px不足。
- 3F三段壁450: 技あり通過／二段のみ最大装備は最高372px
  で78px不足。
- 4Fダッシュ棘床250・天井190: 地上ダッシュ→跳躍で通過
  1.5s／ダッシュなしは天井で弧が殺され最高146px、棘床
  東端に届かない。ダッシュ必須区間に代替経路なし。
- 5F滑空回廊: 区間ビームで到達0.9s（雲850→目標橋760）／
  滑空なし操縦は棚870で止まり未到達。
- 6F壁キック煙突590: 区間ビームで到達1.1s（休息棚590→
  雲770）／壁キックなし最大装備は最高514pxで76px不足。

滑空の入力順序: shouldOpenGlide単体7ケース全て期待通り
（三段残存中false・全段使用後true・地上false・滑空OFF
false・上昇中false）。実物理の状態遷移でも地上跳→空中
押下で二段（glide=false）→空中押下で三段（glide=false）
→落下押下で滑空開始を確認。↑長押し5秒では滑空は一度も
開かない。滑空中の↓潜降779px→↑上昇回復730px、返還率
94%（高度がおおむね回復）。4階滑空区間は発見入力列の
開始位置±20pxで4/4着地、各入力を67msずらす/抜く摂動
60通り中35通り着地（普通の操作の余裕あり）。

技ON/OFF: 所有済みでも対象技OFFでは登りパイロットが
全階未到達（二段OFF・三段OFF・ダッシュOFF・壁キック
OFF）。滑空OFF（glideAuto）は滑空区間が着地せず、ビーム
でも滑空なしと同物理で未到達。なお二段OFFでも三段所有
時は空中跳躍が1回残る仕様（各技が自分の跳躍を持つ）の
ため、OFF確認はその階までの技構成で行った。

代替経路: ビーム探索は壁登り・天井上歩き・薄い床の端・
回り道を含む経路全体を探索し、技なし到達は0件。4階は
壁キックを含む全他技でも未到達。既知の小さい不具合:
5階屋根の滑空天井レンガ（1120,1180）上を東へ歩くと
西へ滑って止まる（跳躍か西側へ降りれば回避でき、扉
到達自体は操縦で確認。ゲートの抜け道ではないため今回は
地形を変えていない）。

核心回帰: 新規150枚・HUD「1周 +27枚」（1階基礎18×1.5
=27、影狐55%で10枚/周・約75枚/分）。頭突き表示価格＝
支払いとまとめ買い見積＝支払いは表示・購入が同一式
（unitPriceLog / bulkQuote）のコード照合＋前スライス実測
（刻印120枚金色、影狐の速さ×10見積135万枚=検算
1,349,022枚）。工房吹き出し重なりはプローブ再計測で
集いの広間・工房・工房2階・アスレ全場面0組/0px²を維持。
390幅横はみ出し0（監査mobile overflow 0px）。

仕様不変のコード照合: 1F基礎27枚、影狐55%・1F影狐
800枚、星屑の祭壇3,000万枚×7/Lv、メインスロット
600/50/10/4倍・空白10%・強化なし、直ドリ対策なし、
ハンドルアシストなし、公開9種、チー牛語0件。

未確認: 実機の手触り・壁キック判定の体感・ドパ、
390x590実寸（監査390x758）、実プレイでの登り通し
（本体シミュレーションで代替）。

## cg-techgate2-2021: 滑空・壁キック到達の再計測と屋根レンガ滑り修正（2026-12-21夜）

ok食い違いの原因は計測側だった。前回の操縦パイロットは
滑空区間で雲から跳ばず、煙突区間では休息棚590を蹴り過ぎて
着地しなかったため ok:false となり、ビーム探索の区間到達
報告と食い違った。計測はリポジトリ内 `sim/techgate-sim.ts`
として作り直し（出荷Game物理を駆動、50ms入力チャンク・
ビーム幅320・10秒地平・到達経路のリプレイ検証・操縦
パイロット）、okは beam=pilot=replay 全一致時のみ真で、
不一致はFAIL（exit 1）になる整合チェックを組み込んだ。
全体実行は数分かかる（実測約7.5分）。

再計測で本物の漏れを2件見つけて是正した。
1. 5F滑空コース: 旧・下降回廊は地上ダッシュ＋タップ跳躍で
780px/s平飛し0.9秒で目標橋に着地でき、滑空なし（他全技＋
跳躍+8%最大装備）でも到達していた（ダッシュは5F時点で
所有済み）。4F登りと同じ「フィン下へ潜降→フレア」形状に
再設計: リフト x860（天面F-900）、入口雲 plat(800,F-960,80)、
フィン x1286・帯560..1040（潜降は足元516未満）、棘棚
plat(880,F-360,526)、着地台 plat(1406,F-900,210)、唇
x1540・F-1032。潜降帯から着地台まで384pxで、空中跳躍のみの
上昇量（約312px）では届かない。
2. 6F煙突590: 壁キックなしでも煙突西壁外側に張り付き、
滑空の短い↑タップ繰り返し（ポーポイズ）で登れた。原因は
glideEnergy消費が「↑保持中かつ上昇中」のみで、1フレームの
タップがほぼ無償で上昇を買えたこと。滑空中は上昇中つねに
バンクを消費するよう修正（cg-glide-bank-1221）。

屋根レンガ西滑り: 旧滑空天井レンガ3枚（1120,1180 /
1280,1133 / 1440,1086、上面に棘）が封印屋根スラブ
（上面1062）より上に突き出し、金棚から東へ歩くと棘戻りで
西の足場へ繰り返し戻され、最下段レンガ下面が屋根上面の
2px上まで垂れて屋根東歩きも停止していた。回廊の天井は
屋根スラブ下面1040で、レンガに回廊機能はなかったため
3枚とも削除。

最終計測（全体実行 ALL PASS、exit 0）:
- 5F滑空 技あり: beam到達2.1秒・replayOk・pilot到達5.1秒。
  滑空なし（他全技+最大装備）・滑空OFF: beam未到達
  （最接近59px）・pilot失敗。入口リフト→雲も跳躍確認。
- 6F煙突590 技あり: beam到達0.9秒・replayOk・pilot到達
  1.9秒（休息棚590着地）。壁キックなし・OFF: beam未到達
  （最接近197px）・pilot失敗。
- 滑空順序: shouldOpenGlide 7ケース全期待通り、実遷移
  二段→三段→滑空、↑長押し5秒で開かない、潜降725px→
  回復724px（比率1.00、バンク修正後も維持）。
- 屋根・床: 全6階封印屋根東歩き西滑り0・東端到達、
  5F金棚→屋根も西戻り0、代表タイル39件
  （cloud/platform/seal/ice/brick）西滑り0。
- 核心回帰: 新規150枚・HUD「1周+27枚」実画面確認、
  頭突き表示120枚=支払い120枚、まとめ買い×10見積
  8,223,950枚=支払い（実bonk/buyBulk）、工房ブロック
  47個の重なり0組、390幅横はみ出し0（監査mobile
  overflow 0px、verdict pass）。
- 不変仕様: 1F基礎27枚、影狐55%・1F基礎800枚、祭壇
  3,000万枚×7/Lv、メインスロット600/50/10/4倍・空白10%、
  公開ミニゲーム9種、チー牛語0件をコード・実画面で照合。
  数値（報酬・価格）は変更していない。公開pushなし。

注意: 「ビーム未到達」は探索設定に依存する証拠のため
最接近距離を併記した（滑空なし59px、壁キックなし197px）。
絶対証明とは言わない。

未確認: 実機FPS・手触り・ドパ、390x590実寸、実プレイでの
5Fコース周回感（雲幅80px・深潜降は旧回廊より難しい可能性
があり、周回として重くないかは実プレイ判定待ち）、
4F登り滑空ゲートが改善ビームでも塞がっているか
（同形状だが今回スコープ外で未実施）。

## cg-mainpace-1221: 2F以降の経済ペース・導線・ゴール判定の計測（2026-12-21夜）

計測はリポジトリ内 `sim/main-pace-sim.ts`（出荷Gameの実数式・
実物理をヘッドレス駆動、全体約38秒、149件PASS・FAIL 0、
exit 0）。ゲーム本体の数値・地形・セーブ形式は変更して
いない（帯内判定のため。公開pushなし、カート・遊び・
ギャンブル・決闘には進んでいない）。

前提の食い違い2件を先に記録する。指示文の「壁キック約
11億」は現行出荷値ではない: 技価格は到達階の価格水準を
掛けた表示価格で二段90万／三段9,900万／ダッシュ7億
1,500万／滑空60億／壁キック297億5,000万枚
（cg-econpace-1209で全体約5時間帯へ寄せた現行値）。
11億へ戻すと後半が数分で終わるため戻していない。
進むドアは「クリア後に出現」ではなく初回から屋根上に
見えて施錠され、クリアで開く現行形（開錠条件は指示
通り）。どちらも今回の計測対象として現行形で確認した。

階別表（到達直後・強化Lv0・商いの札なし。影狐枚/分は
最速6.5秒・速さLv0の1体分）:

| 階 | 周回基礎 | 速度上限+75% | 影狐1体目 | 影狐1周(55%) | 影狐枚/分 | 次技 | 次技表示価格 |
|---|---|---|---|---|---|---|---|
| 1F 翡翠 | 27枚 | +20枚 | 800枚 | 10枚 | 92 | 二段 | 90万枚 |
| 2F 黄昏 | 405枚 | +304枚 | 21.6万枚 | 149枚 | 1,375 | 三段 | 9,900万枚 |
| 3F 蒼氷 | 1,800枚 | +1,350枚 | 209万枚 | 660枚 | 6,092 | ダッシュ | 7億1,500万枚 |
| 4F 深淵 | 10,500枚 | +7,875枚 | 1,220万枚 | 3,850枚 | 35,538 | 滑空 | 60億枚 |
| 5F 紫苑 | 33,000枚 | +24,750枚 | 6,860万枚 | 12,100枚 | 111,692 | 壁キック | 297億5,000万枚 |
| 6F 星冠階段 | 90,000枚 | +67,500枚 | 3億2,970万枚 | 33,000枚 | 304,615 | なし（1周で頂上ドア） | - |

速度ボーナスは par の9割を切ってから発生し上限+75%・
負なしを全階で確認（speedBonusRate実測）。

到達から次技購入までの所要時間（分）。仮定を明記する:
周回秒数=1周の周期（再開含む）で、速度ボーナスと影狐の
最速も同じ秒数。最適4.5秒／普通6.5秒／遅い=各階par
（8〜9秒）。買い方は出荷数式のビーム探索（幅140）で
ほぼ最適買い。収入は自分の周回＋全到達階の影狐のみで、
初クリア・最速更新・印・宝箱・探索・留守分は含まない
（実プレイはその分速く、買い方の拙さで遅くなる。
実プレイ証明ではない）。到達時の所持は前技購入直後の
残り（モデル上ほぼ0枚）から引き継ぐ。

| 区間 | 最適4.5s | 普通6.5s | 遅いpar |
|---|---|---|---|
| 1F→二段 | 26.1 | 51.3 | 70.0 |
| 2F→三段 | 23.3 | 47.5 | 81.0 |
| 3F→ダッシュ | 27.5 | 54.3 | 101.9 |
| 4F→滑空 | 22.8 | 58.6 | 98.3 |
| 5F→壁キック | 23.0 | 47.0 | 78.0 |
| 6F→1周 | 0.1 | 0.1 | 0.1 |
| 合計（周回のみ） | 122.7分=2.04h | 258.8分=4.31h | 429.4分=7.16h |

判定: 普通モデルで各階47〜59分と均一で、後半ほど
軽くなる崩れはなく、技は各階で約1時間弱の貯蓄を
要する（迷う高さ）。合計は周回のみ4.31時間、非周回
（工房往復・学習・探索）+15%で約4.96時間、+30%で
5.61時間。省略した収入（初クリア等）が非周回分を
一部相殺するため「全体約5時間」帯内と判断し、価格・
報酬は変更しない。支払実額は商いの札の値下げで表示
より安い（三段8,250万／ダッシュ約5億9,583万／滑空
50億／壁キック238億枚）。最適モデルの2.04時間は
上手い周回＋最適買いの下限で、通常到達点ではない。

価格の性質（実bonk/buyBulk駆動）: 所得（まるもうけ袋・
幸運・影の鈴Lv40、刻印Lv40、影狐40体、所持1京枚）が
増えても、他項目を買っても、対象の価格は不変。価格は
自身のLvでのみ上がり（刻印Lv0→20000で単調増加・
有限）、Lv10000でもまとめ買い見積が出て販売終了は
ない。表示価格=支払いを2Fの5種（商いの札72,000／
刻印1,400／影狐216,000／影狐の速さ144,000／三段
99,000,000枚）で、まとめ買い見積=支払いを刻印×10
（41,698,800枚）・×100・商いの札×10（値下げ深化込み
8,163,036,443枚）・影狐×10・買えるだけ（6個507,200枚、
残492,800枚<次1,021,100枚）で確認。例外は仕様通り:
到達階が上がると価格水準が上がり、値下げ札（商いの
札・影狐の呼び声・刻印の匠）は価格を下げるだけ。

導線（全階・実ドア使用）: 進むドアは囲いの屋根上
（x=1150、F-1062）にあり、クリア前は開かず、クリア後
に次階工房（6Fは頂上）へ着地して落ち込まない。戻る
ドアは2〜6F左端x=72で未クリアでも最初から使え、
降りた先の床で静止し下の階へ落ち込まない（120フレーム
実物理）。1Fに戻るドアはなく集いの広間が左側。強化
ブロック右端は全階698で門820より西（工房・強化は左）、
ゴールは門より東（アスレは右）。階クリア=技入手
（1周だけではクリアにならず、技入手でクリア。6Fのみ
1周でクリア）を全階確認。地図移動はクリア済み階のみ
可・未クリア不可・頂上は星冠必須。詰み救済はポーズの
3ボタン（App.tsx接続）から直近スポーン（周回中は
チェックポイント、タイマー・コイン不変）／この階の
工房／1階へ、を実メソッドで確認。

ゴール判定（実物理・全階）: ダッシュ780px/s通過・
滑空通過・粗いdt=1/20でも未判定にならず、報酬は
判定時に1回だけ一括（その後120フレーム不変）、周回中
は入らない。誤判定なし: 旗の上かすめ（1〜4F実物理、
5・6Fは旗上端が屋根より上で実物理の余地がないため
判定形状goalTouchedで全階確認）、橋の下通過、棚の
西端外・東側（壁の向こう）落下、壁越しに西へ突っ込む。
棚の端への着地は判定する。最速0.8秒は下限なく保持
され表示「0.80」、影狐1周0.8秒・750枚/分（1F影狐
1体・持ち帰り10枚）に効く。

核心回帰: 新規150枚、1F周回基礎27枚・1周で+27枚
一括、頭突き表示=支払い（上記）、工房ブロック重なり
0組（47個）、390幅横はみ出しは監査で確認する。

仕様不変のコード照合: 1F基礎27枚（刻印基礎18×1.5）、
影狐55%・1F800枚、星屑の祭壇3,000万枚×7/Lv、メイン
スロット強化なし・600/50/10/4倍・空白10%・7が3.6%・
他各14.4%（slot-logic.ts）、直ドリ対策なし（race.ts
注記）、ハンドルアシストなし、公開9種（play.ts
PLAY_PUBLISHED）、チー牛語0件。ゲーム内文の指示語・
英語表記は今回変更箇所がないため新規混入なし
（全体の文言監査はしていない）。

未確認: 実機FPS・手触り・ドパ、390x590実寸、
実プレイヤーの所要時間（モデルは仮定付きの下限〜
中位であり実測ではない）、実プレイでの5F周回感。

## 2026-12-21 壁キックの将来性＋技価格表の整合確定

壁キック取得後の使い道（sim/wallkick-sim.ts、全節ALL PASS。
実物理をheadlessで駆動。実機の手触り証明ではない）:

- 周回近道（刻み縦穴、入口は各階自身のゲート通過後）:
  1Fバネ棚230→ゴール橋760が近道1.6秒 vs 棚迂回2.3秒、
  4Fリフト縦穴が近道1.2秒 vs リフト乗車2.2秒、
  6F煙突を休み雲590から蹴り続けてゴール860が直登0.7秒
  vs 雲迂回2.3秒。区間短縮は最速タイムにそのまま乗り、
  影狐の刻印基準（最速タイム、下限なし）にも反映される。
  2F/3Fは三段ジャンプ線が既に速いため追加していない。
- 強化「壁蹴りの爪」（6F工房上棚2個目、頭突き強化）:
  stage6・base380・growth2.15、初回表示=支払い
  7,980,000枚。反発倍率 wallKickMul は漸近×1.35
  （Lv0/1/5/10/100/10000 = 1/1.053/1.166/1.225/1.332/
  1.35）、壁滑り上限 wallSlideCap は200→漸近60
  （200/187/153/130/73/60）。煙突登りはLv0 1.7秒→
  Lv10・Lv100 1.6秒。購入上限なし（Lv10000でも見積
  totalLog=5011.6）、価格は自身Lvでのみ上がり所得・
  他項目Lv40でも不変（25,200,000枚）、まとめ買い×10
  見積=支払い（1,058,297,100,000枚）。セーブ互換:
  未購入はLv0扱い、転生で戻る既存仕様に従う。
- 探索: 6F東の野の中ほどに高さ1180の刻み煙突。頂に
  星のかけら（全コイン+1%）と隠しコイン（base×8）。
  壁キックありで2.8秒で登頂・両方取得、なしでは最高
  到達484で未到達。新規ID追加のみでセーブ互換維持。
- 決闘: 3面の既存柱・塔脚・遮蔽16か所（5/3/8）に刻みを
  付け、形状・スポーン・対称性は不変。プレイヤーが
  中央石柱を蹴って上棚（高さ480）へ着地、CPUも目的地が
  上のときに刻み壁を蹴る（決定的配置で1回確認。実戦での
  頻度と勝率影響は未確認）。PVEは別エンジンのため未対応。

技ゲート両方向（ビーム探索50ms入力・幅320・10秒・再生
照合、壁蹴りの爪Lv10000）: 6F煙突は壁キックあり到達
0.9秒、なし+爪最大・OFF+爪最大とも未到達（最高435）。
2F壁（二段・三段なし+爪最大）未到達、3F壁（三段なし+
爪最大）未到達、5F滑空回廊（滑空なし+爪最大）未到達。
4Fトゲ床は検証中に既存の穴を発見: 旧形状（床250・
天井190）では到達時点の二段・三段の跳躍連鎖でも渡れた。
床420・天井130へ変更し、ダッシュなし（二段・三段+爪
最大）未到達（最接近734）を確認。ダッシュ路線は跳躍+
空中ダッシュ1回（空中跳躍0回）で渡り、リフト乗車で
到達高727まで確認。ただし後発技の滑空では天井130でも
上下動で床を渡れる（床上は滑空のみで爪と無関係の既存
挙動）。滑空を塞ぐ天井高はダッシュ路線を壊すため、
後発技による近道として残置する。

技価格表の確定: 価格は変更しない。表示価格は二段
900,000／三段99,000,000／ダッシュ715,000,000／滑空
6,000,000,000／壁キック29,750,000,000枚。到達時間は
前節の実測通り普通モデルで各区間47〜59分と均一、
合計258.8分（周回のみ4.31時間、非周回込みで約5時間
帯）。壁キックだけ当初の約11億へ戻す変種を同じモデルで
実測すると、5F区間が47.0分→5.1分に崩壊し合計216.9分
（3.62時間）となり、5Fだけが突出して軽くなる。壁キック
には上記の将来性（近道・強化・探索・決闘）を持たせた
上で297億5,000万枚を確定する。

核心回帰: 新規150枚、1F基礎27枚、工房ブロック48個・
重なり0組。sim/main-pace-sim.ts ALL PASS（価格・導線・
ゴール判定・影狐55%/800枚・祭壇3,000万×7含む）。
仕様不変の照合: メインスロット600/50/10/4・空白10%
（slot-logic.ts）、公開9種（play.ts PLAY_PUBLISHED）、
チー牛語0件、今回追加のゲーム内文に指示語・英語表記
なし。公開pushはしていない。

未確認: 実機FPS・手触り・ドパ、390x590実寸、実プレイ
ヤーの所要時間、CPU壁キックの実戦頻度・勝率影響、
近道の実プレイでの気持ちよさ。

## 2026-12-21 定期バグ検査（領域C星屑グランプリ深掘り＋核心）

検証は sim/race-patrol-sim.ts（新規、出荷コードをheadless
駆動、ALL PASS）と sim/main-pace-sim.ts の core/price/econ
節、390幅の実画面プローブ。公開pushなし、app.db・
deploy/.env不触、セーブ削除・費用発生操作なし。

### 直したこと（1スライス）

放置完走で報酬が入る不具合を発見し、制限時間を追加した。
修正前は無入力（自動走行のままレールと草地を走る）で
全5コース完走し8位報酬が入った（星屑248.7秒・翡翠
192.6秒・蒼氷166.6秒・港町188.7秒・山岳170.0秒、
到達階0で1,000枚、到達階5で32,000枚。左・右・ドリフト・
トリック押しっぱなしも完走、ブレーキ押しっぱなしは
無限に終わらなかった）。過去記録の「放置では完走せず
報酬0」は現行コードでは成り立っていなかった。

修正は平均速度の下限2400（3周距離÷2400=制限時間:
星屑180.8秒・翡翠154.5秒・蒼氷139.5秒・港町132.0秒・
山岳151.5秒）。水準の根拠は5シード×5コース実測で、
放置の平均速度1680〜2140、初心者ライン（ハンドルのみ）
3040〜3160、ドリフト運転3400以上と両側に余裕がある。
制限時間を過ぎると時間切れで終了し、報酬0・記録なし
（GPのベスト記録は初回時間切れでは作らず、既存記録の
時間・順位・勝利数は不変で戦数だけ増える。TAはベスト・
ゴースト・オンライン登録なし）。同ステップでゴール線を
越えた場合は完走が優先する。ガレージの参加費・報酬表示
の下にコース別の制限時間と「過ぎると時間切れで報酬と
記録はない」を表示し、結果画面にも時間切れを出す。
参加費なし・順位報酬表（1位12,000〜8位1,000枚×2^到達階）
自体は未変更で、最下位でも運転して完走すれば報酬は出る。

修正後の同条件再確認（sim/race-patrol-sim.ts）: 全コース
放置は制限時間ちょうどで時間切れ・8位表示・報酬なし、
機械7人は制限時間内に全員完走。初心者ラインは全コース
制限時間内に完走（星屑139.7秒8位・翡翠119.5秒・蒼氷
109.9秒・港町101.7秒・山岳118.2秒）、ドリフト運転は
星屑126.0秒4位4,000枚・翡翠105.9秒4位・蒼氷98.2秒4位・
港町91.7秒5位2,800枚・山岳107.1秒6位2,000枚で、順位表
の並び（距離順）と順位表示と報酬表が一致。TA放置も
時間切れ、運転すれば3周記録（123.6秒、ラップ
42.0/40.7/40.8）。もう1回は新規状態（カウントダウン・
距離0・機械7人）から始まることを状態生成で確認。

### 確認したこと

核心（新規状態から実物理で通し）: 新規150枚、操縦
パイロットで1Fを1周（5.33秒）。周回中は所持金不変
（150枚のまま）、ゴールで一括+64枚（基礎27+初回27+
速度10、式と一致）で214枚。戻って報酬の刻印ブロックを
頭突き購入し表示120枚=支払120枚（残94枚）。まとめ買い
×10見積8,223,950枚=支払（資金はサンドボックス内のみ
補充）。main-pace-sim core/price節もALL PASS（表示=
支払い5種、まとめ買い×10/×100/買えるだけ、価格は自身
Lvでのみ上昇・上限なし・所得増で値上げなし）。

グランプリ各項目: コイン最高速は0/1/10枚で3087/3117/
3395と+1%/枚が実速度に効く。SJは未武装で発動せず
（surge0）、武装時（ブースト直後のドリフト含む）のみ
発動。直線と最大カーブ（curve4.50）のドリフト充電は
1秒で両方0.5010と同率（直ドリ対策なし）。ハンドル
アシストなし: 無入力0.5秒で横速度1.20残存しx0.8→1.40、
逆入力0.5秒で横速度-1.66に反転。カメラは車線変更中の
|x-cam.x|最大0.173、roll0・fov1固定で自車が端に張り
付かない。背景は周回跨ぎの座標間隔0.50で跳ばず、
コース切替は世界再構築（意図した切替）、画質切替は
detailのみで空の時間は進み続け、リサイズは投影のみ
（コード経路）。390幅実画面（プローブ390x844）: 入口→
ガレージ（制限時間3:00.75表示・重なりなし）→スタート→
カウントダウン→走行（放置で草地40km/h・8位・タイマー
進行）まで確認、監査の横はみ出し0px。普通設定相当
（自動開始）のフレームはプローブ環境で15fps表示、
物理ステップJSは平均0.03〜0.09ms・p95約0.05ms（描画の実GPU
時間ではない）。

仕様不変の照合: 周回基礎27枚、影狐1F800枚・55%
（econ節の影狐1周10枚=基礎27の約55%を10枚に丸め、
枚/分92）、星屑の祭壇3,000万枚×7/Lv、壁キック
29,750,000,000枚（econ節表示、近道・壁蹴りの爪・探索
煙突・決闘刻み柱のコードは未変更）、メインスロット
強化なし600/50/10/4倍・空白10%・7が3.6%・他各14.4%
（slot-logic.ts表）、チー牛語0件、今回追加の表示文に
指示語・英語表記なし。チート1021021の経路は未変更
（今回の変更はrace.ts・race-ui.tsx・sim追加・本記録のみ）。

### 未確認

実機FPS・手触り・ドパ（プローブ15fpsはソフトウェア描画
環境の値で実機性能の証明ではない）、390x590ちょうどの
実寸（プローブは390x844）、制限時間ぎりぎりで走る実
プレイヤーの体感、結果画面の時間切れ表示の実画面
（コードとsimで確認、実画面では未到達）、オンラインTA
登録の実送信。採点はしていない。

## cg-main-4f5f-1221: 4Fへの登り再確認と5F滑空周回の難度確定（2026-12-21夜、SPEC-2026-12-21.3）

計測は `sim/techgate-sim.ts` へ追加した（既存の
beam=pilot=replay整合チェックをそのまま使用。50ms入力
チャンク・ビーム幅320・10秒地平・到達経路リプレイ検証。
全体実行は節を子プロセスで並列化し、探索条件自体は
不変）。地形・価格・報酬・影狐55%・技の物理定数は
変更していない（`client/src/game.ts` は開始時と同一
sha256 `148fe613…a94f78a`。帯内判定のため地形是正なし。
公開pushなし、app.db・deploy/.env不触）。

名称の整理: 本節の「4Fへの登り」は3F工房上のダッシュ
トンネル（西棚24..224・高さ620 → 着地520..720・620、
天井下面678、棘棚上面586）で、ダッシュ購入直後の技
構成（二段・三段）で測った。4F工房上の滑空登りは
別物で、下記の通り漏れを発見した。

4Fへの登り（区間: 西棚cx150・620 → 着地中心620・620。
探索範囲は囲いの内側cx-60..800・高さ1150以下に限定。
囲いは全面が固体で、コース内部から着地・屋根へは
出られず、門の隙間から戻るだけのため。限定前後で
最接近66px・最高966pxは一致）:

| 条件 | beam | pilot | 最接近 |
|---|---|---|---|
| ダッシュあり・通常装備 | 到達0.6秒・replay可 | 到達0.6秒（着地cx586） | beam47px |
| ダッシュなし・通常装備 | 未到達 | 失敗 | beam66px |
| ダッシュOFF・最大装備 | 未到達 | 失敗 | beam66px |
| ダッシュなし・跳躍+8%最大装備 | 未到達 | 失敗 | beam66px |

OFFと最大装備なしは物理が同一のため数値も同一。
3条件とも未到達で最接近66pxが残る。

5F滑空コース周回（雲840・960 → 着地1510・900の区間。
操縦判断の早遅をフレーム単位でずらした。遅れは入力
キュー、先行は予測位置での判断。最初の入力だけを
ずらすと閉ループ操縦では同じ走行の再生になるため、
全入力に適用した。基準操縦 jumpAt800・airVy200）:

| ずれ | 到達 | 所要時間 | 最接近 |
|---|---|---|---|
| -6フレーム | 到達 | 4.9秒 | 8px |
| -4フレーム | 到達 | 5.0秒 | 6px |
| -2フレーム | 到達 | 5.1秒 | 3px |
| 0 | 到達 | 5.1秒 | 4px |
| +2フレーム | 到達 | 5.0秒 | 4px |
| +4フレーム | 到達 | 5.9秒 | 11px |
| +6フレーム | 未到達 | - | 353px（cx1271・高さ491で停止） |

帯判定: 到達6/7条件（下限6を満たす）、到達時間は
最速4.9秒・最遅5.9秒で比1.20（上限2倍以内）。帯内の
ため地形は変えない。+6フレーム（0.1秒遅れ）は失敗
するので、余裕は帯の下限ちょうどである。
5F滑空なし・滑空OFFは未到達のまま（最接近59px、
40px下限の明示チェックを追加して合格。壁キックsimの
滑空なし+爪最大も最接近59pxで一致）。滑空が三段
残存中・↑長押しで開かない既存ケースも合格のまま。

発見（未是正、次スライス課題）: 4F工房上の滑空登り
（棚960 → フィン下面740 → 着地920）は滑空なしでも
beam到達1.2秒だった。経路は棚から落下→空中ダッシュ
でフィン下（足元671）→二段・三段で着地920へ上がる
もので、潜降帯から着地まで249pxしかなく空中跳躍の
上昇量約312pxで返せる（5Fコースは384pxで塞いだ）。
進むドアは滑空購入まで施錠されるため進行の迂回には
ならないが、「技なしでは物理的に不可能」にはなって
いない。地形是正は潜降帯・棘棚・封印壁登り防止の
棚が絡むため、5Fと同じ帯計測を付けて別スライスで
行う。本節の計測ケースには入れていない。

実画面（390幅・普通設定、監査プローブ、サンドボックス
内のみ開発コードで全技・全ステージ解放）: 5F工房から
コース入口（封印壁前、周回タイマー開始、1周+3.3万枚
表示）まで確認、横はみ出し0px（監査mobile overflow
0）。4F・3F工房入口も表示確認。プローブはキー長押し
ができず短い押下では封印壁前から進めなかったため、
5Fゴール・報酬受領の実画面は未確認（区間到達は
上記pilot、ゴール判定・報酬一括はmain-pace-simで
確認）。核心回帰: 新規150枚、1F1周+27枚一括、
頭突き表示120枚=支払い120枚、まとめ買い×10見積
8,223,950枚=支払い、工房ブロック48個重なり0組。
不変仕様: 周回基礎27枚、影狐55%・1F800枚、祭壇
3,000万枚×7/Lv、壁キック29,750,000,000枚、スロット
600/50/10/4倍・空白10%、公開ミニゲーム9種、チー牛語
0件を照合（game.ts無変更のため数値自体も不変）。

テスト: `run-checks.py full --category main --changed
sim/techgate-sim.ts` PASS（elapsed1309.6秒。経済・
導線・価格41.5秒、壁キック583.3秒、技ゲート684.5秒、
いずれもexit 0、再利用なし）。初回実行は結果を残さず
終了したため再実行した値である。

未確認: 実機FPS・手触り・ドパ、390x590実寸、実
プレイヤーの5F周回成功率（上記6/7は操縦モデルの
反応ずれであり実プレイ証明ではない）、5Fゴール・
報酬の実画面、4F滑空登りの是正。

## 定期バグ検査 2026-12-22 00:19 JST（核心＋領域D）

仕様版 SPEC-2026-12-22.1。公開pushなし。採点なし。

### 発見と修正（1スライス: ギャンブル精算の表示・必勝穴）

- 星屑クラッシュの墜落点が旧式 `1.08/(1-u)` で常に1.08倍
  以上だったため、打ち上げてすぐ1.05倍で降りれば必勝
  だった（「ほぼ確実に勝てる状態にしない」違反）。
  `crashPointFor`（play.ts）を新設し、10%は打ち上げ直後に
  墜落、残りは `1.2/(1-v)` で引く形にした。1.2倍以上で
  降りれば従来どおり還元率約108%（表示どおり）、1.05倍の
  即降りは勝率約90%・還元率約94%で負ける可能性が残る。
  上限100倍・配当強化のずらしは維持。
- メインスロットのセッション収支が配当倍率だけで計算され、
  ジャックポット積立の受領分が入っていなかった。実際に
  支払われた額（winLog）から計算するよう修正。
- サイド台の連勝ボーナス表示が、ボーナスが付かない
  1.00〜1.05倍の利益でも「連勝ボーナス+%」と出ていた。
  実際に付く条件（持ち点比1.05超）でのみ表示するよう修正。

### 回帰シミュレーション（sim/gamble-patrol-sim.ts 新規）

出荷中の純粋関数だけを使う。`bun sim/gamble-patrol-sim.ts`
全項目合格（乱数種固定、約34秒）。

- メインスロット: 配当600/50/10/4・空白0、重み
  3.6/14.4×6/10（合計100）、解析還元率127.46%（5ライン、
  積立前）、20万回転の平均1.3074倍（600倍の裾で分散大）、
  3連率8.72%、空白率10.03%、空白3連・2個そろいは配当0、
  777は600倍＋ジャックポット、惜しい配置の並べ替え20万件で
  図柄の多重集合・配当・ジャックポット判定の変化0件。
  強化要素の復活なし（配当は配当表どおり、payoutMul=1）。
- クラッシュ20万件: 即墜落10.06%、1.05倍降り勝率89.94%・
  還元率94.4%、1.2/1.5/2/3/5倍降り還元率107.6〜107.9%、
  上限100倍。
- 遊び広場: 公開9種（防衛戦・ボス討伐・剣戟アリーナ・
  エアホッケー・バッティング・PK対決・ボクシング・釣り・
  パット）、放置得点0は報酬0、道具最上位・連勝上限・
  コレクション全種・限定アイテム48種・おすすめ・最強
  ライバル倍率を全部重ねても負け最大0.848倍・引き分け
  0.980倍で参加費未満、勝ち上限2.547倍（上限2.6倍以内）。

### 核心回帰

`SIM_ONLY=core bun sim/main-pace-sim.ts` 合格: 新規150枚、
1F周回基礎27枚を一括+27枚、工房ブロック48個重なり0組、
影狐1F基礎800枚、祭壇3,000万枚×7/Lv。
`SIM_ONLY=price` 合格: 表示価格=支払い（6項目）、まとめ買い
見積=支払い（×10・×100・買えるだけ）、所得や他項目Lvで
値上げなし、購入上限なし（Lv10000でも見積が出る）。

### 実画面（390px幅、監査プローブ、サンドボックス）

- ギャンブルホール入口: 所持金150枚、メインスロット台に
  「777で600倍・★★★50倍・◆◆◆10倍・●▲■✦4倍
  （3連は約8.5%で出る）」「強化なし」表示、横はみ出し0px
  （監査mobile overflow 0）。
- クラッシュ台: 所持の1%=1.5枚を投入し所持金150→148.5枚、
  250点賭けて1.5倍自動降りで墜落し持ち点750点、精算
  0.75倍で所持金149.6枚表示（148.5+1.125=149.625の丸め）
  と一致。もう1回は同じ台で再度コイン投入から可能。
- 遊び広場入口: 討伐戦・対戦アリーナ・課金ショップ・
  カテゴリと公開9種のタブ表示を確認、重なりなし。

### 現状確認のみ（統合待ちパケット分、二重修正なし）

- 転生は現状「最初からできる」表示のまま（塔1周クリア後
  開放は未実装）。決闘の1階アクセスも現状のまま記録のみ。
  どちらも main-rebirth-duel-unlock-2026-12-22.md の統合待ち。

### テスト

`run-checks.py core --category gamble --changed
client/src/play.ts client/src/new-games-ui.tsx
client/src/gamble-hall-ui.tsx sim/gamble-patrol-sim.ts`
PASS（elapsed 0.309秒、仕様版SPEC-2026-12-22.1一致、
禁止要素・チー牛0件、メインスロット配当表示マーカーあり）。

### 未確認

実機FPS（普通設定30FPS）・手触り・ドパ、390x590実寸、
公開9種すべての開始→終了→もう1回の実画面通し（今回は
入口表示＋報酬式の数値確認まで）、PVE・対戦アリーナ・
オンライン募集の実対戦通し、他サイド台12台の実画面精算
（精算式はコード確認と既存実測記録に依る）。

## 2026-12-22 メイン統合スライス：転生開放条件と決闘の1階入口（仕様版 SPEC-2026-12-22.1）

### 実施内容
- 転生まわり（転生・星の欠片・転生特典・星屑の祭壇・欠片両替）の入口と名前を、塔1周クリア（頂上到達）まで隠すよう変更。旧「転生は最初から可能」は廃止。
  - セーブ v32 へ移行し、後方互換キー `rebirthUnlockedEver` / `duelFoundEver` を追加（新規は両方 false）。
  - 頂上ゴール到達で `summitClears` 加算と同時に `rebirthUnlockedEver=true`。初回は「転生が開放された」トースト表示。転生後も開放済みを維持。
  - 未開放時は `rebirth()` / `buyRebirthPerk()` / `buyShard()` / `sellShard()` / `donateAltar()` がすべて失敗し、`rebirthGain()` は 0。1階工房の転生ブロックは描画・当たり・説明吹き出し・まとめ買い対象から除外。ポーズの転生パネル、設定の星屑の祭壇、取引所の欠片両替、タイトル・ヘルプ・ランキング・スロット表示の転生名も未開放時は出さない。秘密アイテム条件の表示は未開放時「？？？／まだ」。
  - 既存セーブ移行：星冠・頂上クリア・転生回数・星の欠片（所持／累計）・転生特典・祭壇Lvのいずれかがあれば開放済みとして扱い、所持品・欠片・特典は消さない。
- 決闘の1階入口：3階に一度到達（決闘入口発見）した後は、1階の集いの広間側（ギャンブルホールの東、工房西端 x=1500）に「決闘の門」を表示し、そこから決闘場へ入れる。未発見時は描画・近接判定・重なり集計から除外。決闘本体は無変更。
  - 発見記録は3階到達時と3階の決闘門に立った時に保存。既存セーブは星冠・頂上クリア・決闘記録・3階到達の証拠（3階以上クリア、ダッシュ／滑空／壁キック所持など）で発見済みへ移行。2階クリアだけでは発見扱いにしない。
  - 門の設置に合わせ、1階の雲の足場を x=1420→1330（幅120→110）へ移動し、ギャンブルホール・決闘の門・工房下段カードと重ならない配置にした（門の名札1447〜1553／本体1456〜1544、ギャンブル facade 終端約1323、工房下段カード開始約1656）。

### 数値・テスト結果
- `sim/main-pace-sim.ts` に状態遷移テストを追加し core 実行で ALL PASS：
  - 新規状態：転生未開放・決闘未発見、`rebirthGain()=0`、転生／特典購入／祭壇奉納／欠片購入がすべて失敗、1階決闘門は近接不可、転生ブロックは最寄り対象外かつ当たり無効、門と隣接要素の間隔確認。
  - 発見・開放：3階到達で決闘発見済みになり1階門が使用可能。頂上ゴールでクリア回数加算・星冠・転生開放・獲得欠片>0。転生成功で欠片増加、転生後も開放済み・決闘発見済みを維持し、1階門も使用可能なまま。
  - 既存セーブ移行：転生済み＋欠片＋特典＋祭壇＋所持スキンの旧セーブは開放済み／発見済みで所持品維持。星冠・頂上クリア旧セーブも開放済み／発見済み。2階のみの旧セーブは未開放・未発見のまま。欠片所持旧セーブは開放済みで欠片維持。
  - 核心回帰：新規150枚、1F周回基礎27枚、1F1周+27枚一括、工房ブロック重なり0組、影狐1F基礎800枚、星屑の祭壇3,000万枚×7/Lv を含め全項目 PASS。
- `python3 ~/workspace/goals/goal-2/hidden_files/tools/run-checks.py core --category main --changed client/src/game.ts client/src/App.tsx`：全 PASS（43.449秒、仕様版 SPEC-2026-12-22.1 検出、禁止復活語なし、チー牛要素なし、経済・経路・価格シミュレーション exit 0）。
- ビルド成功（updated_at 2026-12-21T15:48:24Z）。監査 verdict pass、390幅の横はみ出し 0px。

### 実画面確認（390幅・普通相当の自動画質、監査プローブ）
- 新規状態：1階工房上段は4ブロックのみで転生ブロックなし。ポーズ画面に転生の表示なし。設定画面で「転生／星の欠片／星屑の祭壇」の出現数はいずれも0。
- 開放後状態（開発チートで全ステージ解放＝頂上クリア済み相当にしたサンドボックス）：工房上段に転生ブロックが出現し、下段左に「決闘の門」がギャンブル側・まるもうけ袋カードと重ならず表示。ポーズ画面に転生パネル（欠片数・特典・転生ボタン）が出現し、文言は「塔を1周クリア（頂上到達）で開放され、転生した後も開放済みのまま」。

### 確認済み／未確認
- 確認済み：上記 sim 状態遷移・既存セーブ移行・核心回帰、run-checks core 全PASS、ビルド、監査 pass（横はみ出し0）、390幅での新規／開放後の実画面（転生ブロック・決闘の門の有無と重なりなし）。
- 未確認：実機FPS、手触り、ドパ、390x590実寸（監査は390x758）。公開pushは未実施（最後にまとめて公開）。app.db・deploy/.env には触れていない。

## 2026-12-22 メイン統合スライス: 新規状態1F通し実証（SPEC-2026-12-22.1）

- 実施内容: `sim/fresh-1f-sim.ts` を新設（実Game物理を駆動する操縦パイロット。techgate-sim の操縦方式を流用し、固定ウェイポイント＝バネ→段棚ジグザグ→ゴール橋、着地でのみ進行、工房床では跳ばない）。価格・報酬・技ゲート地形は変更なし。不具合は見つからず、共通コードの修正なし。公開pushなし。app.db・deploy/.env に触れていない。セーブ削除・費用発生操作なし。
- sim結果（`bun sim/fresh-1f-sim.ts`、全27件PASS・exit 0）:
  - 新規状態: 開始150枚・技なし・装備なし。価格札は刻印120枚・影狐800枚（小札「約75枚/分」、吹き出し「目安8秒で自動周回・1周10枚・1体約75枚/分」）・二段ジャンプ900,000枚。HUD表示「1周+27枚」。転生まわりは非表示・実行不可（rebirthUnlocked=false、転生ブロック近接なし・solid非live、目標文に転生/祭壇なし）、決闘の1階入口なし（duelFound=false、近接ドアなし）。
  - 1周目: 工房スポーンから技なしでゴール到達5.35秒（周回タイマー4.23秒、par8秒、60秒以内）。報酬は財布が動いたフレームが1回だけの一括付与+70枚、二重付与0回（ゴール後2秒待機でも不変）。内訳は基礎27＋速度ボーナス16（59.3%、上限+75%以内）＋初回27＝70で付与と一致。表示はHUDの1周表示43枚＝基礎27＋速度16、財布合計表示150→220の増加70＝付与額（初回分込み）、初回トースト「翡翠の紋章を手に入れた」を取得してassert。
  - 刻印: 頭突き購入で支払い120＝価格札120、残高100＝150+70-120、刻印Lv1。
  - 影狐: 残高100では頭突きしても購入拒否・残高不変・0体のまま。その後実周回を11周追加して841枚まで貯め、頭突き購入で支払い800＝価格札800、影狐1体。持ち帰りは刻印基礎27×55%＝1周15枚、最速4.02秒で224.07枚/分、小札「約224枚/分」と一致。tickGhosts を合成時刻で60秒進めた実付与は224枚で表示率と一致（誤差1枚以内）。
  - ドア: 進むドアは1Fクリア前は施錠。二段ジャンプを頭突き購入（別インスタンスでコイン付与し支払い900,000＝価格札を確認）すると1Fクリアになり、進むドアが開いて2Fへ。進んだ先・降りた先とも下階へ落ち込まない。戻るドア（2F→1F）は何もクリアしていない状態から使用可。
  - 結果表: 開始150枚 -> 1周目4.23秒 +70枚（基礎27+速度16+初回27） -> 刻印-120 -> 追加11周で影狐-800 -> 影狐15枚/4.02秒=224.1枚/分、最終残高265枚（60秒付与込み）。
- run-checks: `python3 ~/workspace/goals/goal-2/hidden_files/tools/run-checks.py core --category main --changed sim/fresh-1f-sim.ts DATA-PLAN.md` 全PASS（仕様版SPEC-2026-12-22.1一致、禁止要素・チー牛語0件、祭壇価格式・壁蹴りの爪マーカーあり、経済・壁キックsimはコード未変更のため前回結果再利用、elapsed 0.148s）。
- 390幅・普通設定・新規150枚の実画面（監査 audits/2026-12-21T16-00-39Z-566125323、横はみ出し0px）: 工房（observe-001: 上段4ブロックのみで転生ブロックなし、価格札120/800/90万と小札「約75枚/分」が欠け・重なりなし、HUD「1周+27枚」）、吹き出し（observe-010 まるもうけ袋、observe-161 影狐「目安8秒で自動周回・1周10枚・1体約75枚/分 800枚・あと650枚足りない」、observe-181 刻印「約27枚→Lv1で約41枚 120枚」はいずれも全文表示で欠けなし）、アスレ入口の門アーチ（observe-173/181）。集いの広間は東端のギャンブルホール札が画面左端に見える所まで確認（observe-139）。probeのキー押下が短く移動量が小さいため広間内部までは到達できていない。
- 確認済み: 上記sim全27件、run-checks core全PASS、390幅の工房・吹き出し・価格札・アスレ入口の重なり/欠けなしと横はみ出し0。
- 未確認: 実機FPS、手触り、ドパ、390x590実寸（監査は390x758）、実プレイヤーの周回時間（パイロット4.23秒は操縦最適値であり人間の実測ではない）、集いの広間内部の390幅画面（probe移動量の制約）。公開pushは未実施（最後にまとめて公開）。

## 2026-12-22 修正スライス: 1F初回クリア報酬の表示と付与の一致（SPEC-2026-12-22.1）

- 問題: 初回クリアの付与は基礎27＋速度ボーナス＋初回27なのに、HUDの1周表示は基礎27＋速度ボーナスだけで、初回分27枚だけ表示と付与が食い違っていた。
- 修正（価格・報酬額・地形は無変更）:
  - `client/src/game.ts` lapEstimate: その階の周回記録がまだ無い人生では初回分（基礎×1.0、初回特典込み）をHUD見積に含め、内訳文字列 lapBreakdown（例「基礎27・初回27」、2周目以降「基礎27・速度16」）を返す。速度分は残額で出すため内訳の和は表示合計と常に一致する。
  - `client/src/App.tsx`: HUD効率行に内訳を表示（「1周 +54枚（基礎27・初回27）」）。
  - `client/src/game.ts` clearCourse: ゴール時にランク表示の下へ内訳ポップアップ「+70枚（基礎27・速度16・初回27）」を表示（記録・印・幸運分がある周回はその分も併記）。表示合計＝実際に付与された額。
- sim（`bun sim/fresh-1f-sim.ts` 全28件PASS・exit 0）: 表示文字列そのものをパースしてassert。初回はゴール表示「+70枚（基礎27・速度16・初回27）」の合計70・内訳和70・付与70が一致、HUDは新規時「+54枚（基礎27・初回27）」・1周後「+43枚（基礎27・速度16）」。2周目はゴール表示「+65枚（基礎41・速度24）」で初回分なし、合計65・内訳和65・付与65が一致。その他の通し実証（刻印120・影狐800/約75枚/分・ドア・転生/決闘非表示）も全件PASSのまま。
- run-checks: `python3 ~/workspace/goals/goal-2/hidden_files/tools/run-checks.py core --category main --changed sim/fresh-1f-sim.ts DATA-PLAN.md client/src/game.ts` 全PASS（経済・導線・価格sim exit 0・43.6s、壁キック価格sim exit 0、チー牛語0件、仕様版SPEC-2026-12-22.1一致）。main-pace-sim coreもALL PASS。
- 390幅・普通設定・新規150枚の実画面（監査 audits/2026-12-21T16-18-11Z-436885008、横はみ出し0px、observe-001）: HUD効率行は「周回効率 目安 約405枚/分 ・ 1周 +54枚（基礎27・初回27）」と2行に折り返して全文表示、価格札・ブロックと重ならない。
- 確認済み: 上記sim表示文字列assert（初回・2周目）、run-checks core全PASS、390幅HUD内訳表示の重なり・横はみ出しなし。
- 未確認: 実機FPS、手触り、ドパ、390x590実寸（監査は390x758）。公開pushは未実施（最後にまとめて公開）。app.db・deploy/.envには触れていない。

## sim反証アサーション追加（2026-12-22、SPEC-2026-12-22.1）

本体コード（client/src/game.ts・App.tsx）・経済数値・スロット配当は変更せず、新規 sim/counter-assertions-sim.ts のみ追加。過去ミス直結の「落ちてほしい条件」を条件別PASS/FAILで出し、1件でもFAILなら終了コード1。spec/invariants.json を正本として照合（スロット配当600/50/10/4・空白10%・7は3.6%・他14.4%、1F基礎27枚・影狐800枚/55%・祭壇3,000万×7/Lv、全て一致PASS）。

結果表（数値つき）:
- 反証1 新規経路: PASS。sim/fresh-1f-sim.ts を子プロセス実行し exit0・PASS29件（新規150枚→1Fクリア・報酬受取・最初の購入まで成立）。
- 反証2 二段ゲート（壁300px）: PASS。跳躍頂点 技なし187px・跳躍+8%最大装備201px・二段OFF+最大装備201px（いずれも<300）、二段あり345px（余裕45px）。
- 反証2 三段ゲート（壁450px）: PASS。二段まで345px・三段OFF+最大装備371px（<450）、三段あり504px（余裕54px）。
- 反証2 滑空/壁キック/ダッシュゲート: PASS。sim/techgate-sim.ts の glide/chimney/climb4 セクションを並行実行し必須PASS10/10（技なし・対象技OFF・最大装備で未到達、技あり到達、beam=pilot=replay）。
- 反証3 積立100%付近の負けパターン: PASS。積立率 Lv0=2.0000%・Lv66=63.8576%・Lv200=95.2305%・Lv500=99.9488%・Lv100000=99.9999%（上限99.9999%で100%に届かない）。配当0の盤面は91.4%（10万回転MC）、負け盤面は配当0・積立取得なし、賭け100枚で積立入り99.9999枚<100枚、現金収支-100枚。負けパターンは消えていない。
- 反証4 スロット期待値 vs 周回+影狐: FAIL（未解決、合格扱いにしない）。スロット還元率129.46%（配当127.46%+積立2%）、オート21.4回転/分（出荷関数でMC測定）。周回610枚/分（43枚/4.23秒）+影狐224枚/分=834枚/分に対し、スロット期待利益は固定100枚ベット630枚/分（0.76倍）・所持150枚の10%ベット95枚/分（0.11倍）・所持1万枚の10%ベット6,301枚/分（7.56倍）・所持100万枚の10%ベット630,101枚/分（755.58倍）。賭け金が所持割合で選べるため期待利益は所持に比例し、賭け金132枚（所持の10%なら所持1,323枚）から周回+影狐を上回る。数値は勝手に変えず、FAILとして残す。

確認済み: 上記5条件の自動判定（PASS4条件・FAIL1条件、終了コード1）。未確認: 実機FPS・手触り・ドパ（本スライスはsimのみで実画面変更なし）。

## sim反証の不変仕様照合の厳密化（2026-12-22、SPEC-2026-12-22.1）

本体コード（client/src・server/src）・経済数値・スロット配当は変更せず、`sim/counter-assertions-sim.ts` の不変仕様照合だけを厳密化。照合値は sim 内のリテラルではなく正本から読む。

- 公開ミニゲーム: invariants.json の表示マーカー「コイン遊び厳選9種類」から種数を読み、表示文が出荷ソースにあることと、`PLAY_PUBLISHED` の実公開9種（defense/boss/slash/airhockey/baseball/soccerpk/boxing/fishing/golf）が一致することを検査。
- 禁止語: invariants.json の `forbidden_source_terms`（2語）を client/src+server/src 全文走査し、どちらも0件を検査（sim 自身にも語を書かない）。
- 影狐1体目価格: invariants.json に価格キーが無いため、同仕様版であることを確認したうえで `spec/20-values.md` の「1F影狐1体目 800枚」を正本として読み、出荷 `ghostBase(1)=800` と初回購入価格 `ghostCost(1,0)=800` の両方と照合。invariants.json にキーが追加されればそちらを優先する実装。**要対応: invariants.json へ影狐価格キーの追加（仕様側作業、このスライスの変更範囲外）。**
- 持ち帰り率: ±3ポイント許容を廃止。出荷コードの定数0.55と invariants.json の0.55が厳密一致することを別検査にし、実付与は丸め分だけ分離（刻印基礎18×0.55=9.90、実付与10、差0.10枚≦丸め上限0.5枚）。
- 基礎27枚・祭壇3,000万×7/Lv（Lv0〜2の3点＋価格式マーカー）・スロット配当600/50/10/4・空白10%・7出現率3.6%・他図柄14.4%・配当表示マーカーは全て invariants.json 正本で照合。

結果（`bun sim/counter-assertions-sim.ts`、終了コード1）:
- 不変仕様照合12件すべてPASS（公開9種・禁止語2語0件・配当・出現率・表示マーカー・基礎27・影狐800・率0.55厳密一致・実付与丸め内・祭壇価格・価格式）。
- 反証1新規経路PASS（fresh-1f-sim exit0・PASS29件）、反証2技ゲートPASS（二段壁300px: 技なし187/最大装備201/OFF+最大201<300、二段345で余裕45px。三段壁450px: 二段345/OFF+最大371<450、三段504で余裕54px。滑空/壁キック/ダッシュ必須PASS10/10）、反証3積立100%付近PASS（上限99.9999%、配当0盤面91.4%）。
- 反証4スロット期待値FAIL（未解決、合格扱いにしない。数値は変更していない）: 還元率129.46%（配当127.46%+積立2%）、オート21.4回転/分、所持1万枚の10%ベット期待利益6,301枚/分 vs 周回+影狐834枚/分（7.56倍）、潰し始める賭け金132枚。
- run-checks: `python3 ~/workspace/goals/goal-2/hidden_files/tools/run-checks.py core --category main --changed sim/counter-assertions-sim.ts DATA-PLAN.md` 全PASS（elapsed 0.354s、経済・壁キックsimはコード未変更のため前回結果再利用）。

確認済み: 上記sim全件と run-checks core（main）。未確認: 実機FPS、手触り、ドパ、390x590実寸、オンラインTA実送信（本スライスはsimのみで実画面変更なし）。公開push未実施。app.db・deploy/.envに触れていない。セーブ削除・費用発生操作なし。

## カート時間切れ・完走時間帯の確定（2026-12-22、SPEC-2026-12-22.1、packets/kart-timeout-cpu-band-2026-12-21.md）

モデル定義（`sim/race-patrol-sim.ts`、seed7が判定、seed3/11はINFO）:
- 初心者モデル: ドリフトなし。操舵の再判断は0.2秒ごと（反応遅れ）、中心狙い・短い先読み、強いカーブではブレーキ。パケット定義の「壁接触あり」は実測で再現できなかった（全コース壁接触0フレーム、max|x|=0.33〜0.48。中心狙い＋ブレーキでは壁に届かない物理）。無理に接触させるモデルにはせず、実測のまま報告する。ブレーキなし・全先読みのクリーンラインは参考値として併記（星屑139.7秒など、初心者より約5〜13%速い）。
- ドリフトモデル: クリーンライン＋カーブでドリフト（コイン寄り道・近道なし）。初心者との差にはドリフトだけでなく操舵精度とブレーキ有無も含まれる。同一操舵でドリフトだけを足した純粋な差は別途測っており、クリーンライン比で5.6〜8.1%（下表の優位とは別物）。
- CPU7人: 放置ランの完走時刻（プレイヤーに邪魔されない分布）。

是正（最小・許容範囲内）: 平均速度下限 `RACE_MIN_AVG_SPEED` 2400→2380 のみ。変更前は蒼氷峠の初心者が制限の90.3%で帯（80〜90%）を外れ、変更後は全コース帯内。CPU速度分布・順位報酬・コイン+1%/枚・充電同率は未変更（下記実測で不変を確認）。直ドリ対策・ハンドルアシスト・アイテム・チャージジャンプは入れていない（識別子走査＋充電にカーブ条件なし＋無入力で横速度残存の実測）。

計測表（変更後、seed7、`bun sim/race-patrol-sim.ts` ALL PASS・exit 0）:

| コース | 制限 | 初心者 | 制限比 | ドリフト | 優位 | 最速CPU | ドリフト比 | 最遅CPU | 制限比 | 放置 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 星屑サーキット | 182.3秒 | 147.9秒 | 81.1% | 129.1秒 | 12.7% | 124.5秒 | -3.5% | 140.1秒 | 76.9% | 時間切れ |
| 翡翠渓谷 | 155.8秒 | 128.2秒 | 82.3% | 112.9秒 | 11.9% | 104.6秒 | -7.3% | 121.0秒 | 77.6% | 時間切れ |
| 蒼氷峠 | 140.7秒 | 125.9秒 | 89.5% | 101.7秒 | 19.3% | 96.3秒 | -5.3% | 108.8秒 | 77.3% | 時間切れ |
| 夕焼け港町 | 133.1秒 | 108.5秒 | 81.5% | 93.5秒 | 13.8% | 87.9秒 | -6.0% | 101.4秒 | 76.2% | 時間切れ |
| 星冠山岳 | 152.8秒 | 131.6秒 | 86.1% | 109.0秒 | 17.2% | 104.3秒 | -4.3% | 119.7秒 | 78.4% | 時間切れ |

- 変更前（2400）との差: 制限は星屑180.8→182.3秒、港町132.0→133.1秒など全コース約0.8%延長。初心者の制限比は変更前81.8/83.0/90.3/82.2/86.8%→変更後81.1/82.3/89.5/81.5/86.1%。放置は変更前後とも全コース時間切れ・報酬なし（放置平均速度は最大でも約2140で下限2380未満）。
- seed頑健性（INFO）: seed3/11でも大半は帯内。例外は星屑seed3初心者79.9%（下限を0.1pt下回る）、翡翠seed11ドリフト優位9.7%、蒼氷seed11初心者90.4%・優位20.7%。CPUとの干渉でこの程度は振れる。
- 不変の実測: コイン最高速 0/1/10枚=3087/3117/3395（+1%/枚）、直線・カーブ充電とも0.5010で同率、順位と報酬表一致（熟練モデル4〜6位・報酬4000/4000/4000/2800/2000）、SJは武装時のみ、カメラ最大ずれ0.173、stepRace平均0.041ms。
- run-checks: `python3 ~/workspace/goals/goal-2/hidden_files/tools/run-checks.py core --category kart --changed sim/race-patrol-sim.ts client/src/race.ts` 全PASS（elapsed 0.137s）。

実画面（390幅、監査 audits/2026-12-21T17-33-49Z-281966145、横はみ出し0px、画質は既定のまま＝普通設定の指定は未実施）:
- 入口（タイトル「星屑グランプリ」）→ガレージ（observe-001）→グランプリスタート→カウントダウン・レース中HUD（observe-003）を確認。
- 無入力のまま制限182.3秒を過ぎ、時間切れ結果画面へ実到達（observe-006）: 「8位/8人」「時間切れ。報酬と記録はない」、1〜7位ゴール済み・自車行「時間切れ」、「もう一度」「ガレージ」「広間へ戻る」ボタン表示。
- 「もう一度」で新規カウントダウンから再走開始（observe-007）、「広間へ戻る」でタイトルへ退出（observe-008）を確認。
- 完走結果画面の実画面到達は未実施（probe操作では3周完走の操舵が組めない）。完走・順位・報酬はsimで確認済み。

確認済み: 上記sim全件（帯判定20件含む）、run-checks core（kart）、390幅の入口→ガレージ→レース→時間切れ結果→再走→退出と横はみ出し0。
未確認: 実機FPS、手触り、ドパ、390x590実寸（監査は390x844）、オンラインTA実送信、実プレイヤーの完走時間分布、完走結果画面の実画面到達、普通設定での表示。シミュレーション合格は実機FPS・手触り・ドパの証明ではない。公開push未実施（最後にまとめて公開）。app.db・deploy/.envに触れていない。セーブ削除・費用発生操作なし。

## スライス3: カート完走結果画面の実証＋sim反証条件明記（2026-12-22、SPEC-2026-12-22.1）

- sim/race-patrol-sim.ts 冒頭へ `// counter-assertion: idle kart must time out with no reward` を追加。
- 複数seed帯計測（seed1〜10、全5コース、初心者/ドリフト/最速CPU/最遅CPU/放置）:

| コース | 初心者制限比（帯外） | ドリフト優位（帯外） | 最速CPUドリフト比（帯外） | 最遅CPU制限比（帯外） | 放置時間切れ |
|---|---|---|---|---|---|
| 星屑 | 79.9〜81.8%（1/10） | 9.5〜12.7%（3/10） | -8.1〜-1.6%（0/10） | 75.1〜78.0%（0/10） | 10/10 |
| 翡翠 | 80.5〜82.9%（0/10） | 9.1〜13.0%（2/10） | -10.4〜-5.6%（0/10） | 72.9〜79.0%（0/10） | 10/10 |
| 蒼氷 | 88.7〜90.9%（6/10） | 17.6〜22.9%（4/10） | -8.8〜-1.2%（0/10） | 75.4〜79.3%（0/10） | 10/10 |
| 港町 | 81.2〜83.4%（0/10） | 13.3〜16.3%（0/10） | -9.7〜-3.6%（0/10） | 73.4〜79.2%（0/10） | 10/10 |
| 星冠 | 84.5〜86.1%（0/10） | 14.6〜17.2%（0/10） | -6.5〜-2.9%（0/10） | 74.3〜79.3%（0/10） | 10/10 |

（上表は平均速度下限2380時点。蒼氷の初心者90%超えが6/10seedで系統的なため、下限2380→2350へ最小是正。）
- 是正後（下限2350、seed7）: 星屑 制限184.6s 初心者147.9s(80.1%) / 翡翠 157.8s 128.2s(81.2%) / 蒼氷 142.5s 125.9s(88.4%) / 港町 134.8s 108.5s(80.5%) / 星冠 154.7s 131.6s(85.0%)。全コース帯内、sim ALL PASS。
- 是正後10seed: 初心者上限90%超えは全コース0/10（蒼氷87.5〜89.8%）。下限80%割れは星屑6/10（78.9〜79.9%）・翡翠4/10（79.5〜79.9%）で、制限が緩い側の揺れとして残す（全seed・全コースを80〜90%へ入れる単一下限は存在しない: コース間平均差約9ポイント＋seed揺れ約2ポイント＞帯幅10ポイント）。ドリフト優位の帯外は星屑3/10・翡翠2/10・蒼氷4/10（端の揺れ、是正対象外として記録）。最速/最遅CPUは全seed帯内、放置は全コース全seed時間切れ。
- 実画面（390幅、画質を明示的に普通へ設定してから開始、横はみ出し0）: 入口→ガレージ→レース→完走→完走結果画面（8位/8人、タイム2:49.53、ベストラップ0:55.22、順位表）→ガレージ→再走→退出まで到達。完走は画面解析による自動操縦プローブ。標準構成では自動操縦ペース（約65秒/周）が制限（61.5秒/周）に届かず時間切れだったため、プローブ内セーブで開発コードによりコインを得て最上位構成（きんぎつね・虹星カート・星冠タイヤ・星冠カイト）を購入して完走した。報酬は8位表1000枚（塔クリア数0で倍率1）で、所持金表示98.77億→98.8億の丸め範囲と一致（結果画面に報酬額表示なしは既存仕様）。順位・報酬表の一致はsimでも確認済み。
- 直ドリ対策・ハンドルアシスト・アイテム・チャージジャンプは入れていない。コイン+1%/枚・充電同率0.5010・順位報酬一致はsimで不変確認。
- run-checks core --category kart --changed sim/race-patrol-sim.ts client/src/race.ts: 全PASS。

確認済み: 上記sim・10seed集計・是正後の帯・390幅普通設定の完走結果→再走→退出。
未確認: 実機FPS、手触り、ドパ、390x590実寸、オンラインTA実送信、実プレイヤーの完走時間分布。シミュレーション合格は実機FPS・手触り・ドパの証明ではない。

## スライス4: メインスロット還元率の確定と是正（2026-12-22、SPEC-2026-12-22.1）

配当表全項目の列挙（出荷コード client/src/slot-logic.ts + gamble-hall-ui.tsx）:

| 項目 | 値 |
|---|---|
| 3連配当 | 777=600倍 / ★★★=50倍 / ◆◆◆=10倍 / ●▲■✦=4倍 |
| 出現率 | 7=3.6% / 他6図柄=各14.4% / 空白=10% |
| 配当ライン（旧） | 横3列＋斜め2列=5ライン、複数ライン同時成立は合計払い |
| ジャックポット積立 | ベットの2%を積立、777ライン成立で全額払い（+ベット1回分を再積立） |
| ベット | 100枚/1万枚/100万枚/1億枚/所持の1%/10%/50%/全ベット＋直接入力（所持金が上限、それ以上は拒否） |
| オート速度 | リール停止0.64/1.12/1.6秒（リーチで右が最大3.4秒）＋結果待ち0.75〜4.5秒。期待サイクルから旧21.4回転/分、是正後22.4回転/分（反証sim実測） |
| 強化 | なし（配当表どおり） |

- 還元率1値への確定: 1ライン3連期待値 = 0.036^3×600 + 0.144^3×(50+10+4+4+4+4) = 25.49%。旧5ライン合計 = 127.46%（配当のみ）。129.46%との差2.00ポイントはジャックポット積立2%の計上有無が原因。還元率の大半は「3連以外の配当項目」ではなく、3連配当が5ライン分合計払いされていたことによる（2連・返金等の項目は存在しなかった）。
- 是正: 見出し配当600/50/10/4倍・空白10%・出現率を維持し、配当ラインを横3列のみへ変更（斜めは配当なし、表示文にも明記）＋横列の77の2連=14倍を追加。解析還元率 = 3×(25.49% + 3×0.036^2×0.964×14) + 積立2% = 94.22%（配当92.22%＋積立2%）。92〜97%帯内。
- 期待利益: 所持1万枚・10%ベット（1000枚）・オート22.4回転/分で -1,295枚/分（負）。周回+影狐834枚/分を期待値で上回らない。所持が増えても期待利益は負のまま比例するだけ。
- 表示=精算: 配当表文（777=600倍/★★★=50倍/◆◆◆=10倍/●▲■✦=4倍/77の2連=14倍/横3列だけ）と gridMultiplier 精算額のassertを sim/gamble-patrol-sim.ts に追加。両simとも slot-logic の slotReturnRate()（同じ配当表）から解析還元率を計算し、92〜97%帯外または期待利益が正ならFAIL（終了コード1）。
- sim結果: gamble-patrol ALL PASS（還元率94.22%、MC配当平均0.9251 vs 解析0.9222、配当発生率6.42%、近接配置の配当不変0違反）。星屑クラッシュ既存判定も全PASS（即墜落10.06%、1.05倍降り還元率94.4%、1.2倍以上107.6〜107.9%、上限100倍）。
- counter-assertions: ALL PASS・終了コード0。反証4はFAIL→PASS（還元率94.22%、期待利益-1,295枚/分）。
- 実画面（390幅、画質を明示的に普通へ設定、横はみ出し0）: ギャンブルホール入口→メインスロット着席（配当表に77で14倍・横3列だけ表示）→手動1回転（ベット1.5枚、はずれ、所持金150→148.5枚、-1.5枚精算表示）→オート開始（約16秒で複数回転、所持金148.5→159.6枚、精算表示）→オート停止→もう1回手動（所持金158枚、精算表示）。
- run-checks core --category gamble --changed sim/gamble-patrol-sim.ts sim/counter-assertions-sim.ts client/src/slot-logic.ts client/src/gamble-hall-ui.tsx client/src/play-ui.tsx: 全PASS。
- 仕様ファイル（spec/*）は書き換えていない。配当ライン数と77ペアは仕様の見出し配当・空白・出現率に触れない範囲の変更として記録する。斜め3連が配当なしになる点と配当発生率が約8.5%→約6.4%へ下がる点は、ドパ観点で要レビュー。

確認済み: 上記列挙・還元率94.22%・期待利益負・表示=精算assert・両sim判定・クラッシュ判定・390幅普通設定の手動/オート/精算/もう1回。
未確認: 実機FPS、手触り、ドパ、390x590実寸、オンラインTA実送信。シミュレーション合格は実機FPS・手触り・ドパの証明ではない。公開push未実施（最後にまとめて公開）。app.db・deploy/.envに触れていない。セーブ削除・費用発生操作なし（プローブ内セーブでの開発コード使用はサンドボックス内のみ）。

## 統合スライス1: 星屑クラッシュ還元率の全降り倍率是正（2026-12-22、SPEC-2026-12-22.1）

出荷コード client/src/play.ts の crashPointFor(u, power) の分布から、均一入力uの中点積分（40万点）で解析還元率を計算した。是正前は即墜落10%＋残り1.2/(1-v)で、1.05倍降り94.5%・1.1倍降り99.0%・1.2倍以上108.0%と、降りる倍率が高いほど還元率が100%を超えていた。是正は分布定数1.2→1.06の1点のみ（即墜落10%・上限100倍・道具の力による墜落点の押し上げは不変）。

| 降りる倍率 | 是正前 解析還元率 | 是正後 解析還元率 | 是正後 勝率 |
|---|---|---|---|
| 1.05倍 | 94.50% | 94.50% | 90.00% |
| 1.1倍 | 99.00% | 95.40% | 86.73% |
| 1.2倍 | 108.00% | 95.40% | 79.50% |
| 1.5倍 | 108.00% | 95.40% | 63.60% |
| 2倍 | 108.00% | 95.40% | 47.70% |
| 3倍 | 108.00% | 95.40% | 31.80% |
| 5倍 | 108.00% | 95.40% | 19.08% |

- 即墜落率: 解析10.00%（8〜12%帯内）、種固定の試行20万回でも10.06%。
- 全降り倍率が92〜97%帯内。sim/gamble-patrol-sim.ts に帯外FAIL判定（解析・試行の両方）と表示=精算assert（表示は約95%へ統一、精算は表示倍率×賭け点の切り捨て）を追加し、ALL PASS。
- メインスロットはこのスライスでは不変（還元率94.22%・見出し600/50/10/4倍・空白10%・強化なし）。
- 道具の力（最大で墜落点+8%）は還元率をそのぶん押し上げる既存仕様のまま。上の表は力なしの値。

確認済み: 上記解析表・即墜落率・帯外FAIL判定・表示=精算assert。
未確認: 実機FPS、手触り、ドパ、390x590実寸、実2台オンライン。シミュレーション合格は実機証明ではない。公開push未実施。app.db・deploy/.envに触れていない。

## 統合スライス2: メインスロット配当発生率の回復（2026-12-22、SPEC-2026-12-22.1）

見出し配当600/50/10/4倍・空白10%・出現率（7=3.6%・他各14.4%）・強化なし・ジャックポット積立2%は不変。小額配当項目として斜め3連（空白を除く全図柄、777含む）=2倍を追加し、還元率を帯内に収めるため横列の77の2連を14倍→9倍へ調整した。

| 項目 | 是正前 | 是正後 |
|---|---|---|
| 解析還元率 | 94.22% | 95.78%（92〜97%帯内） |
| 配当発生率（解析） | 約6.4% | 9.71%（8%以上） |
| 配当発生率（試行20万回） | 6.42% | 9.84% |
| 77の2連（横列） | 14倍 | 9倍 |
| 斜め3連 | 配当なし | 2倍（空白除く） |
| 期待利益（所持1万枚・10%ベット・21.4回転/分） | -1,237枚/分 | -902枚/分（負のまま） |

- 配当発生率は slot-logic.ts の slotPayRate() で解析計算（中心図柄と四隅を列挙し、横列と斜めの重なりを正確に処理）。配当する回転は最低でも2倍払いのため、配当発生率はそのまま利益発生率でもある。
- 表示=精算assertを sim/gamble-patrol-sim.ts に追加（配当表文の600/50/10/4倍・77の2連=9倍・斜め3連=2倍と gridMultiplier 精算額の一致、空白の斜め3連は0）。発生率8%未満・還元率帯外・期待利益が正ならFAIL。sim結果ALL PASS（試行平均配当0.9675 vs 解析0.9378、600倍の裾によるばらつき範囲内）。
- 近接配置（はずれ盤面の並べ替え）は配当額不変の制約で斜め配当も守られる（試行20万回で違反0）。

確認済み: 上記解析表・表示=精算assert・sim判定。
未確認: 実機FPS、手触り、ドパ、390x590実寸、実2台オンライン。シミュレーション合格は実機証明ではない。公開push未実施。app.db・deploy/.envに触れていない。

## 統合スライス3: 決闘CPU完走・レート・リスポーン実証（2026-12-22、SPEC-2026-12-22.1）

sim/duel-patrol-sim.ts を新設し、出荷コードの Game をヘッドレスで駆動して計測した（無入力のまま60Hzで進行）。外れた項目はリスポーン距離のみで、最小是正として近い出現対を同じ段の足場へ広げた。

| 項目 | 計測結果 | 判定 |
|---|---|---|
| 無入力相手でもCPU戦が決着（1対1・ふつう） | 39.3秒で相手3KO、敗北で決着 | 合格 |
| 無入力フリーフォーオール（機械あり） | 42.0秒で決着 | 合格 |
| 無入力チーム戦（機械あり） | 46.1秒で決着 | 合格 |
| ランクマッチ機械戦のレート | 敗北で1500→1484（-16）、勝利で1500→1516（+16） | 合格 |
| 通常の機械戦・フリーフォーオール・チーム戦のレート | 1500のまま不変、結果送信なし | 合格 |
| サーバー側の精算条件 | 期限切れのランク待ち状態からのみ精算、変動幅16 | 合格 |
| リスポーン時の両者距離 | 全3マップ・全対が1300px以上（マップ幅2600pxの半分以上）。是正前は800〜1200pxの対が8組あった | 是正して合格 |
| 実測リスポーン距離（無入力1対1） | 復活2回、最小1379px | 合格 |
| 勝者表示後に集いの広間へ戻る | 「敗北…」表示の後に集いの広間へ復帰 | 合格 |
| 敵味方の見分け | 敵は赤▼・味方は青●・自分は金◆ | 不変 |
| 武器総数 | 出荷コードは52種（遠距離37・近接15）。指示の34種（25+9）とは食い違うが、既存の所持・取引を壊すため戻していない | 要確認 |

- リスポーン是正の内訳: 星屑円形闘技場の地上対800→1480px、月影回廊の4対（1200/900/900/800→1640/2000/2000/1500px。段の足場がない対は同じ高さの回廊・地上へ移した）、星降る塔群の3対（1200/800/840→1300/1700/2120px）。開始位置と復活位置の両方に効く。
- 即撃破の繰り返し防止は、復活時に倒した側も反対側へ移る既存仕様＋復活直後の無敵に、上記の距離が加わる形で実測した。

確認済み: 上記計測表の全項目（sim/duel-patrol-sim.ts ALL PASS）。
未確認: 実機FPS、手触り、ドパ、390x590実寸、実2台オンライン（オンライン決闘の実対戦・切断時の精算は未実測）。シミュレーション合格は実機証明ではない。公開push未実施。app.db・deploy/.envに触れていない。

## 統合スライス1〜3 実画面確認（2026-12-22、SPEC-2026-12-22.1）

390幅・画質を普通に明示設定し、横はみ出し0で確認した（決闘の解放状態はサンドボックス内セーブのみで作った）。

| スライス | 実画面の流れ | 結果 |
|---|---|---|
| 1 星屑クラッシュ | 入口→台に座る→打ち上げ→墜落（1.18倍・1.38倍・1.75倍・1.80倍）→1.5倍自動降りで降りる成功（+50点）→もう1回（+50点）→精算 | 還元率約95%表示、持ち点250点で精算0.25倍、所持金へ反映 |
| 2 メインスロット | 台に座る→手動1回転→オート開始・複数回転→オート停止→もう1回手動 | 配当表に77の2連=9倍・斜め3連=2倍表示、精算表示と所持金が連動 |
| 3 決闘 | 決闘入口→機械1対1（ふつう）→カウントダウン→無入力で試合→0-3で決着→集いの広間へ復帰 | 復活時に相手も反対側へ移る表示、決着後に広間表示。勝者表示そのものはsimで実証（実画面では表示の瞬間を捉えていない） |

- DATA-PLAN追記の照合: スライス1は8418〜8439行、スライス2は8440〜8459行、スライス3は8460〜8483行に追記し、各回総行数を読み返して一致を確認した。
- 検証: run-checks core --category gamble（スライス1・2）と --category duel（スライス3）はいずれも全PASS。

確認済み: 上記実画面の流れ・横はみ出し0・各スライスの計測表とsim判定。
未確認: 実機FPS、手触り、ドパ、390x590実寸、実2台オンライン。シミュレーション合格と実画面確認は実機証明ではない。公開push未実施（最後にまとめて公開）。app.db・deploy/.envに触れていない。セーブ削除・費用発生操作なし。

## メイン統合スライス: パフォーマンス設定の描画負荷計測と削減（2026-12-22、SPEC-2026-12-22.1）

sim/perf-patrol-sim.ts を新設し、出荷コードの描画を数える2次元文脈の代用品で駆動して、390x844・1フレームあたりの描画命令数を画面ごとに計測した（描画命令数は負荷の目安であり、実機のフレームレート証明ではない）。

| 画面 | 是正前（パフォーマンス） | 是正後（パフォーマンス） | 普通（参考・是正前後で不変） |
|---|---|---|---|
| 集いの広間 | 119 | 119 | 108 |
| 1階アスレ | 171 | 171 | 207 |
| 2階アスレ | 172 | 172 | 253 |
| 3階アスレ | 349 | 213 | 378 |
| 4階アスレ | 785 | 369 | 850 |
| 5階アスレ | 370 | 242 | 433 |
| 6階アスレ | 472 | 240 | 497 |
| 決闘場（戦闘中） | 236 | 265前後（戦況で変動） | 457〜1009（戦況で変動） |
| カート（路面＋表示） | 5,343 | 3,109 | 14,263〜14,295 |
| ギャンブルホール | 台14台の静的表示（描画命令0） | 同左 | 同左 |

- 突出画面はカートと4階だった。カートは路面の路肩・縁石・車線の破線をパフォーマンス設定だけ省き（地面と路面だけ残し、近道の土の張り出しと滑空台は遊びの手がかりとして残した）、見える距離を55区画→44区画へ短くして5,343→3,109命令（-42%）。4階は幅の広いトゲ床の歯が1画面78本あり、パフォーマンス設定だけ歯幅22→66へ広げて785→369命令（-53%。歯は床幅いっぱいに割り付け、危険範囲の末尾が描かれない形にはしていない）。3・5・6階も同じ理由で下がった。
- パフォーマンス設定の仕様維持: 白背景・必要な文字を大きく残す形は不変。計測した全画面でグラデーション生成0・影0・粒子は上限3以下。ギャンブルホールはパフォーマンス系の表示で動きと影が止まる形を確認した。
- 普通・高画質の見た目は落としていない: 普通の命令数は是正前後で同一（決闘場とカートの微差は戦況・走行状態の違い）。軽量のトゲ歯幅も22のまま。
- 核心回帰: sim/race-patrol-sim.ts 全PASS（新規150枚、1階1周は周回中に入らず基礎27枚を含む一括受取で+64枚、頭突き購入の表示価格120=支払120、まとめ買い見積=支払い）。

確認済み: 上記計測表・是正前後の低下・パフォーマンス仕様維持・核心回帰。
未確認: 実機FPS（Intel N100で60FPS、普通で30FPSを切らないか）、手触り、ドパ、390x590実寸。描画命令数の削減は実機FPSの証明ではない。公開push未実施。app.db・deploy/.envに触れていない。セーブ削除・費用発生操作なし。

画面確認（390幅）: 普通設定でタイトル→設定で画質を普通にし、1階入口（工房前）へ入って右移動と所持150枚・1周+54枚（基礎27・初回27）の表示を確認した。パフォーマンス設定へ切り替えると白背景・単色図形・大きい文字の形になり、横はみ出しはなかった（監査の横はみ出し0px）。周回そのものと報酬の一括受取は、実画面のキー連打では狐がブロック下で止まり完走まで運べなかったため、sim/race-patrol-sim.ts の操縦による1周完走（5.33秒、周回中は入らず一括+64枚）で確認した。実画面での周回完走は未確認として残す。

## 統合スライス1: 公開ミニゲーム9種の入口・精算・もう1回実証（2026-12-22、SPEC-2026-12-22.1）

sim/play-patrol-sim.ts を新設し、公開9種すべてについて入口（遊び広場タブ＋参加費ボタン）・開始（参加費支払いで各画面へ）・終了条件・精算・もう1回導線を表で計測した。条件別PASS/FAILを出し、FAIL時は終了コード1。結果はALL PASS。

| 種 | 終了条件 | 無入力放置の得点上限 | ライバル目標 | 放置還元（全ボーナス上限込み） |
|---|---|---|---|---|
| 星屑防衛戦 | 城の体力0か撤退 | 90点（援護は最後の操作から5秒だけ・第1波全滅でも上限） | 900点 | 0.008倍 |
| 星屑ボス討伐 | 撃破か自分の体力0か時間切れ・放置は去られる | 0点（動かなければ得点0） | 900点 | 0倍 |
| 星屑剣戟アリーナ | どちらかの体力0か判定 | 125点（与ダメージ0・反撃0・引き分けでも上限） | 900点 | 0.016倍 |
| 星屑エアホッケー | 先に5点か時間切れ | 665点（静止マレットで4-5負け・壁反射3回でも上限） | 850点 | 0.520倍 |
| 星屑バッティング | 12球 | 267点（全12球ボール球を見送っても上限） | 800点 | 0.095倍 |
| 星屑PK対決 | 10本 | 0点（蹴らなければ得点0） | 850点 | 0倍 |
| 星屑ボクシング | 3回ダウンか3ラウンド判定 | 63点（与ダメージ0・反撃0・引き分けでも上限） | 750点 | 0.006倍 |
| 星屑釣り | 5匹に挑んで終了 | 0点（投げなければ精算自体が起きない） | 900点 | 0倍 |
| 星屑パット | 3ホール終了 | 0点（打たなければ精算自体が起きない） | 600点 | 0倍 |

- 9種とも放置上限はライバル目標未満で、放置還元は全ボーナスを上限まで積んでも1倍未満。負けは参加費未満・引き分けは0.98倍以下・勝ちは最大2.6倍の精算上限もassertした。
- 外れていたのは精算表示のみで、最小是正した: 結果画面に「戻ったコイン ○枚」を表示し（表示額＝付与額をassert）、0枚のときに「参加費の一部が戻った」と出ていた文言と、参加費ちょうど戻った場合の文言を分けた。あわせて全ベット後の「もう1回」が表示参加費と違う額で始まる不具合を直し、表示額そのものを再び賭ける形にした（simでassert）。
- 種は増やしていない。単作水準の判断材料として記録: 9種とも相手8人級の段階制・勝ち抜き/真剣勝負・永続強化・持ち帰り素材を持ち、入口から精算・もう1回まで一続きで成立しているため、今回は公開から外す種はない。手触り・ドパの実機判定は未確認のまま残す。
- 実画面（390幅・画質を普通に明示設定・横はみ出し0）: 遊び広場入口→星屑バッティング（12球放置で0点・戻ったコイン0枚表示→もう1回で参加費100枚の入口へ）、星屑エアホッケー（放置0-2時間切れ84点・戻ったコイン0枚表示→もう1回）、星屑ボス討伐（放置で去られ0点・戻ったコイン0枚表示→もう1回）の代表3種を確認した。解放状態とコインはサンドボックス内セーブのみで作った。
- 検証: run-checks core --category gamble（変更 sim/play-patrol-sim.ts・client/src/play-ui.tsx・client/src/game.ts）は全PASS。核心回帰は sim/race-patrol-sim.ts 全PASS（新規150枚・1F1周一括付与・頭突き表示価格=支払い・まとめ買い見積=支払いを含む）。

確認済み: 上記9種の表・放置上限・表示=付与assert・もう1回導線・390幅普通設定の代表3種。
未確認: 実機FPS、手触り、ドパ、390x590実寸、実2台オンライン。シミュレーション合格は実機証明ではない。公開push未実施。app.db・deploy/.envに触れていない。セーブ削除・費用発生操作なし。

## 統合スライス2: 決闘武器52種の価格表示・購入・切替実証（2026-12-22、SPEC-2026-12-22.1）

sim/duel-patrol-sim.ts を拡張し、出荷52種（遠距離37・近接15）すべてを名前・価格・所持状態で列挙して購入を計測した。条件別PASS/FAIL、FAIL時は終了コード1。結果はALL PASS（既存のCPU完走・レート・リスポーン判定も全て維持）。

| 区分 | 種数 | 計測結果 |
|---|---|---|
| 店売り（未所持から購入） | 43種 | 全種、表示価格＝支払額（300枚〜60億枚）、購入後は所持あり・手持ちに反映 |
| 最初の武器（ひのきのパチンコ） | 1種 | 価格0枚・所持済み・再購入でも支払0 |
| ギャンブル限定（黄金パチンコ砲・777の星砲） | 2種 | 購入不成立・支払0・所持は増えない（入手先表示のみ） |
| 探索入手 | 6種 | 購入不成立・支払0・所持は増えない（台座表示のみ） |

- 武器は減らしていない（52種のまま）。店の購入ボタンは価格そのものを表示し、その額が支払われることをsimでassertした。
- 試合中2本切替: 自由ルールで手持ち⇔背負いを往復できることを実測。銃のみ: 装備は遠距離2本に整い、近接への切替は拒否。剣のみ: 装備は近接2本に整い、遠距離への切替は拒否し、身体能力スキル無効を実測した（俊足ブーツLv10・跳躍の羽根Lv2でも移動速度330.0＝自由時509.9より低く、空中ジャンプは自由時より2回少ない）。機械側の持ち物もルール適合の2本になることを確認した。
- 実画面（390幅・画質を普通に明示設定・横はみ出し0）: 決闘入口→ショップの武器一覧（価格表示の列）→2,500枚の武器を購入して名前と手持ち表示が反映→一覧末尾（60億枚）まで確認→店を離れて決闘入口（決闘ロビー）へ戻る流れを確認した。解放状態とコインはサンドボックス内セーブのみで作った。
- 検証: run-checks core --category duel（変更 sim/duel-patrol-sim.ts）は全PASS。核心回帰は上記スライス1のとおり sim/race-patrol-sim.ts 全PASS。

確認済み: 上記52種の列挙・表示価格=支払い・所持反映・2本切替・銃のみ/剣のみ制限・身体能力スキル無効・390幅普通設定の店→購入→決闘入口。
未確認: 実機FPS、手触り、ドパ、390x590実寸、実2台オンライン。シミュレーション合格は実機証明ではない。公開push未実施（最後にまとめて公開）。app.db・deploy/.envに触れていない。セーブ削除・費用発生操作なし。

## 統合スライス（2026-12-22 メイン通しペース＋カートTA、SPEC-2026-12-22.1）

### スライス1 メイン: 新規150枚から頂上までの通しペース（sim/main-pace-sim.ts econ拡張）
購入順（強化＋技自体を同じ順序表に記録）・区間所要時間・必要周回数・影狐収入を一続きで計測。価格変更なし（技価格は維持）。

| 区間（普通6.5sモデル） | 区間時間 | 累計 | 必要周回 | 影狐収入 | 技支払 |
|---|---:|---:|---:|---:|---:|
| 1F→二段ジャンプ | 51.3分 | 51.3分 | 474周 | 306,993枚 | 900,000枚 |
| 2F→三段ジャンプ | 47.5分 | 98.8分 | 439周 | 21,349,247枚 | 82,500,000枚 |
| 3F→ダッシュ | 54.3分 | 153.1分 | 502周 | 115,691,921枚 | 595,833,333枚 |
| 4F→滑空 | 58.6分 | 211.7分 | 541周 | 962,409,290枚 | 5,000,000,000枚 |
| 5F→壁キック | 47.0分 | 258.7分 | 435周 | 4,650,795,928枚 | 23,800,000,000枚 |
| 6F→1周クリア | 0.1分 | 258.8分 | 2周 | 19,083,209枚 | - |

- 普通モデル合計 258.8分=4.31時間（周回のみ）／非周回+30%目安5.61時間。どちらも3.5〜8時間帯内 PASS。最適4.5s=2.04時間、遅いpar=7.16時間（参考）。
- どの区間も到達直後の収入>0（普通: 284/84,759/1,031,117/4,404,128/45,336,781/215,414,884枚/分）で収入0詰まりなし PASS（3モデルとも）。
- 次技までの必要周回数の前区間比は普通0.93/1.14/1.08/0.80、最適・遅いも全て3倍以内 PASS。
- 維持仕様assert: 周回基礎27枚・影狐1体目800枚で刻印基礎の55%（1周10枚）・祭壇3,000万×7/Lv（Lv1=2.1億）PASS。表示価格=支払い・まとめ買い見積=支払いは既存price/core検査でPASS。
- 実画面（390幅・普通設定）: 新規150枚で1F入口→工房（強化ブロック列・二段ジャンプ90万・影狐800・基礎27/初回27・1周+54枚表示）を確認、横はみ出し0（監査mobile overflow 0px）。実画面での1周完走操作はprobe入力制約のため未実施で、周回一括付与はsim core（新規150枚・1F1周・周回中は入らず一括受取）で実証。

### スライス2 カート: TA記録・順位・報酬（sim/race-patrol-sim.ts拡張）
全5コースTA（熟練モデル完走／初心者モデル遅い再走／放置）を計測。表示報酬=付与はGame.grantRaceRewardの財布差分でassert。

| コース | TA完走 | 順位 | 報酬（表示=付与） | 記録更新 | 遅い再走 | 放置 |
|---|---:|---:|---:|---|---|---|
| stardust 星屑サーキット | 123.6s | 1位 | 5,600=5,600枚 | 更新 | 139.7s 上書きなし・2,800枚 | 時間切れ・報酬0・記録なし |
| emerald 翡翠渓谷 | 104.4s | 1位 | 5,600=5,600枚 | 更新 | 119.7s 上書きなし・2,800枚 | 時間切れ・報酬0・記録なし |
| ice 蒼氷峠 | 98.9s | 1位 | 5,600=5,600枚 | 更新 | 124.7s 上書きなし・2,800枚 | 時間切れ・報酬0・記録なし |
| port 夕焼け港町 | 88.7s | 1位 | 5,600=5,600枚 | 更新 | 103.4s 上書きなし・2,800枚 | 時間切れ・報酬0・記録なし |
| summit 星冠山岳 | 104.1s | 1位 | 5,600=5,600枚 | 更新 | 125.6s 上書きなし・2,800枚 | 時間切れ・報酬0・記録なし |

- 遅いタイムで記録が上書きされないこと、時間切れ・放置で全コース報酬0・記録なしを条件別PASS。race-ui配線（isBestはDNFでなく速いときだけ／ベスト更新で3位ぶん報酬／DNFはonReward抑止）もソースassert。
- 初心者80〜90%・ドリフト優位10〜20%帯はseed7で全5コースPASS（既存帯検査）。seed1〜10集計では帯外が一部ある（stardust初心者78.9〜80.8%で6/10帯外、iceドリフト優位17.6〜22.9%で4/10帯外等）ため、帯はseed依存の参考値として記録し、今回は物理・制限時間を変更していない。
- 実画面（390幅・普通設定）: コース選択（星屑サーキット選択中・他4コース価格表示）→TAスタート→無入力走行で制限3:04.60到達し結果画面「時間切れ。記録と報酬はない」（1周1:20.52・2周1:24.25表示）→ガレージへ戻る導線を確認、横はみ出し0。実画面での完走・記録更新表示はprobe入力制約（キー1回ごとに約2.7秒のsettling）で未実施で、完走結果・記録更新はsimで実証。オンラインTA実送信は未確認。

### 検証と未確認
- run-checks core --category main（sim/main-pace-sim.ts）PASS、--category kart（sim/race-patrol-sim.ts）PASS。核心回帰（新規150枚・1F1周一括付与・頭突き表示価格=支払い・まとめ買い見積=支払い）はrace/main sim内でPASS。
- 確認済みは上記sim計測と実画面の範囲のみ。未確認: 実機FPS・手触り・ドパ・390x590実寸・オンラインTA実送信。シミュレーションで実機を証明したことにしない。
- 公開pushはしていない。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない（probeはサンドボックスの新規セーブのみ）。

## 2026-12-22 統合スライス1: ギャンブルサイド台全台の精算・還元率実証（SPEC-2026-12-22.1）

`sim/gamble-patrol-sim.ts` を拡張し、メインスロット以外のサイド台13台を全て列挙して台ごとに還元率・配当発生率・表示配当=付与額assert・オート期待利益を条件別PASS/FAIL（FAIL時終了コード1）で計測した。条件: ホール内power=0、連勝ボーナス（原倍率1.05超で+1%ずつ最大+5%）をセッション間で引き継ぐ。チップ台は持ち点1,000点・既定50点ベットでオート30回（ブラックジャックは固定5回戦・200点・基本戦略、星屑クラッシュは250点・2倍自動精算30回）、得点台は1セッション分の得点÷精算基準。パチンコ・コイン落としは実装物理を固定ステップで再現（パチンコはオート発射・強さ「強」）。精算基準と一部配当表は出荷ソースからparseし、定数変更が計測へ追随する。

是正前はルーレット（赤黒110%・数字111.1%）・競馬（約108%）・ホイール（13/12）・スクラッチ（約104%）・ビンゴ（40球で約121%）・ブラックジャック（勝ち2.3倍で約111%）・ポーカー/ハイ&ロー/ダイス/ミニスロット（基準点不足で約104〜107%）・パチンコ（強さ「強」で約105.5%、HUD精算目安が/4000で実際の基準と不一致）が100%超えまたは表示≠精算だった。最小是正: ルーレットは基準点変更では1回あたりの還元率自体が100%超えのまま（長時間・大口ベットで複利に増える）ため表示配当自体を赤黒など1.9倍・数字指定34倍へ変更し表示箇所（ホール・台内・説明文）を揃えた。競馬の配当係数1.08→0.95（3.2/4/5/7.3/10.6/19倍）、ホイールの2倍マスを0.5倍マスへ（7倍マス維持）、スクラッチ配当6.8/2.7/1.4/0.78/0.55/0.42（7の6.8倍維持）、ビンゴ抽選40球→38球（1列2倍・全部30倍維持）、ブラックジャック通常勝利2.3倍→1.9倍（ブラックジャック3.2倍維持）。精算基準はパチンコ5,100点・コイン落とし7,900点・ポーカー1,290点・ハイ&ロー1,410点・ダイス1,770点・ミニスロット665点・チップ台1,000点に統一し、精算式と席のトントン表示とパチンコHUD精算目安を同じ基準へ揃えた。メインスロット見出し配当600/50/10/4倍・空白10%・強化なしは維持。

| 台 | 還元率 | 配当発生率 | オート期待利益/参加費1,000枚 | 備考 |
|---|---:|---:|---:|---|
| パチンコ | 93.1% | 40.7%/精算 | -69枚 | 強さ強、平均4,733点/基準5,100点（中は平均4,358点） |
| ルーレット | 93.0% | 50.1%/回転 | -70枚 | 赤1回95.0%、数字1回94.4% |
| 競馬 | 94.5% | 30.0%/レース | -55枚 | 全頭の還元率上限96.0% |
| ホイール | 93.9% | 50.1%/回転 | -61枚 | 1回95.8% |
| コイン落とし | 94.5% | 22.9%/精算 | -55枚 | 平均7,467点/基準7,900点 |
| スクラッチ | 94.0% | 93.2%/くじ | -60枚 | 配当6.8/2.7/1.4/0.78/0.55/0.42 |
| ビンゴ | 93.6% | 37.3%/カード | -64枚 | 38球、1列2倍、全部30倍 |
| ブラックジャック | 96.3% | 52.9%/回戦 | -37枚 | 5回戦・200点・基本戦略 |
| ポーカー | 94.9% | 43.0%/精算 | -51枚 | 平均1,219点/基準1,290点 |
| ハイ&ロー | 95.7% | 34.9%/精算 | -43枚 | 平均1,346点/基準1,410点 |
| ダイス | 95.6% | 39.2%/精算 | -44枚 | 平均1,688点/基準1,770点 |
| ミニスロット | 95.4% | 43.0%/精算 | -46枚 | 平均632点/基準665点、無作為停止（タイミング技能の上限は未計測） |
| 星屑クラッシュ | 76.1% | 47.6%/打ち上げ | -239枚 | 1回約95.4%。250点×30回では持ち点枯渇でセッション還元率が下がる |

全台で表示配当=精算assertもPASSし、sim直接実行はALL PASS・終了コード0（約35秒）。チップ台を一切遊ばず精算すると持ち点1,000点=参加費がそのまま戻るため放置利益は0（負ではない）。オート/通常プレイの期待利益は全台負。

実画面（390幅・普通設定、probe）: ホール入口（所持金150枚・メインスロット600/50/10/4倍表示）→ルーレット席（数字的中34倍・赤黒1.9倍、1,000点でトントン表示）→参加費1.5枚で50点ベット1回転、持ち点950→1,045点（配当95点=50×1.9）→精算で所持金150.1枚。パチンコ席は5,100点でトントン表示、1セッション2,090点・0.41倍（2090/5100と一致）で精算。横はみ出し0（監査モバイルoverflow 0px）。probeの所持金変化はサンドボックス内のみ。

未確認: 実機FPS・手触り・ドパ・390x590実寸（probeは390x758）・実2台オンライン・ミニスロットのタイミング技能上限。公開pushはしていない。app.db・deploy/.envには触れていない。

## 2026-12-22 統合スライス2: 決闘観戦・取引所の入口と精算実証（SPEC-2026-12-22.1）

`sim/duel-patrol-sim.ts` を拡張し、観戦と取引所を条件別PASS/FAIL（FAIL時終了コード1）で計測した。観戦は選手2人をpresenceへ注入し、出荷Gameのdraw()をheadlessで進めてカメラ焦点そのものを測った。取引所は出荷マイグレーションから作ったin-memory DBへ出荷サーバーhandlerを直接呼び、所持移転はアプリが呼ぶgrantItem/removeItemで測った（実app.dbには触れていない）。

| 項目 | 結果 | 計測値 |
|---|---|---|
| 観戦入口 | PASS | 地区=決闘場・観戦席、初期カメラ全体・ズーム100% |
| 全体カメラ | PASS | 選手700/1900pxの中点1317pxへカメラ中心1315px |
| 追従カメラ・選手切替 | PASS | 切替で1人目（中心720px）→2人目（1917px）→戻し、追従対象が切り替わる |
| 自由カメラ | PASS | 現在のカメラ中心から開始し、矢印キーでspecX 1319→2269px、観戦席の狐は不動 |
| 拡大 | PASS | ズーム上限2.2・下限0.55でclamp、リセットで全体・100% |
| 広間復帰 | PASS | 入場前の集いの広間・入場位置へ正確に戻る |
| 出品価格表示 | PASS | 出品1234枚が掲示板価格1234枚と一致（表示はoffer.price） |
| 購入支払い（表示価格=支払い） | PASS | 買い手財布10000→8766枚、売り手財布へ1234枚 |
| 所持移転 | PASS | 買い手が帽子を所持、売り手はsold通知で手放す |
| 自分の出品・残高不足 | PASS | どちらも拒否され付与なし |
| 二重付与0（逐次） | PASS | 同じ出品の再購入は拒否、財布不変 |
| 二重付与0（同時） | PASS | 同時購入2件で付与1回・売り手入金は価格1回分 |
| 取消返却 | PASS | 他人は取り下げ不可。自分の取消で品は手元に残り、コイン不動、以後購入不可 |

是正は1点だけ: 同時購入の二重付与を構造的に防ぐため、tradeBuyで出品を「status=openのときだけsoldへ」条件付き更新で先に確保し、確保できなければ拒否するよう変更した（従来は支払い後に無条件でsold化していたため、非同期DBでは競合で二重付与し得た）。sim直接実行はALL PASS・終了コード0。

実画面（390幅・普通設定、probe）: タイトル→決闘場入口→決闘ロビーで観戦入口（新規セーブでは「決闘は3ステージに着くと解放」と観戦するボタン）を確認。取引所は集いの広間の施設として入口位置を確認したが、probeに長押し入力がなく徒歩で扉前まで到達して開く確認はできていない（取引の精算自体は上記simで実証）。横はみ出し0（監査モバイルoverflow 0px）。

核心回帰（両スライス共通）: fresh-1f-sim ALL PASS（新規150枚、1F1周+70枚=基礎27+速度16+初回27を一括付与）、main-pace-sim ALL PASS（周回基礎27枚・影狐55%/800枚・祭壇3,000万×7、表示価格=支払い、まとめ買い見積=支払い×10/×100/買えるだけ）。

未確認: 実機FPS・手触り・ドパ・390x590実寸（probeは390x758）・実2台オンライン（観戦の実選手表示・取引の実相手）。シミュレーションで実機を証明したことにしない。公開pushはしていない。app.db・deploy/.envには触れていない。

## 2026-12-22 統合スライス1: 全フロア看板・ブロック配置と巨大数表記の実証（SPEC-2026-12-22.1）

計測: sim/ui-patrol-sim.ts（新設）。出荷buildWorld()の全要素を描画サイズどおりの矩形（扉は種類別幅・高さ、ブロック52x52、技看板はアイコン+下の札、謎看板、カート横断幕）で全ペア判定し、フロア帯ごとに重なり件数を出す。巨大数はfmtShort/fmtCoinsExp/fmtLog10/fmtRate/fmtMulを1万〜10^5000級まで実測し、単位略記・生数字桁数・推定表示幅（390px以下）を判定。FAIL時終了コード1。

| フロア | 要素 | 重なり |
|---|---:|---:|
| 1階 | 30 | 0 |
| 2階 | 22 | 0 |
| 3階 | 24 | 0 |
| 4階 | 24 | 0 |
| 5階 | 22 | 0 |
| 6階 | 25 | 0 |
| 頂上 | 13 | 0 |
| 隠し回廊 | 17 | 0 |
| 試し跳びの庭 | 18 | 0 |

合計195件（扉80・ブロック48・技看板29・謎看板37・横断幕1）重なり0件。是正1点: 集いの広間でショップの庇（x298〜422）とカート展示の旗（x416〜）が矩形で6px重なっていたため、カート展示の描画中心だけ8px東へ（474→482、扉の判定位置は不変）。技ゲート地形は不変。

巨大数: 1万=1万、12万3456=12.3万、1億=1億、1兆=1兆、1京=1京、1垓、1溝、10^68=1無量大数、10^136=1無量大数無量大数、10^308=1澗無量大数^4、fmtCoinsExp(9.9,5000)=9.9澗無量大数^73（推定幅163px）。全サンプル生数字6桁以下・推定幅390px以下。アプリ側fmtCoins/fmtPurse/fmtPriceはfmtShortそのもの、生数字整形toLocaleStringはfmtShort/fmtRate内の2箇所のみ。

## 2026-12-22 統合スライス2: 影狐オフライン精算とセーブ3枠の実証（SPEC-2026-12-22.1）

計測: sim/save-patrol-sim.ts（新設）。出荷マイグレーションで作ったin-memory DBへ出荷handler（saveSave/loadSave/accrueGhosts）を直接呼ぶ。実app.dbには触れていない。経過時間は精算時計行とsavedAtを過去へずらして再現し、精算式自体は出荷コード。セーブ形式は不変。FAIL時終了コード1。

| 項目 | 条件 | 結果 |
|---|---|---|
| セーブ3枠 | 111/222/333枚を保存・読込 | 各枠そのまま復元 |
| 枠の独立 | 2枠だけ999枚へ上書き | 111/999/333、他枠不変 |
| オンライン精算 | 表示120枚/分×2分 | 240枚、財布1000→1240 |
| 二重付与 | 直後に再精算 | +0枚 |
| 端数 | 0.4枚/秒×10秒 | 4枚、取りこぼしなし |
| 長い空白 | 600秒・開いたまま | 180秒全額+420秒×75%で990枚 |
| オフライン精算 | 120枚/分×60分×75% | 5,400枚、財布500→5,900 |
| オフライン二重 | 直後に再読込 | +0枚 |
| 1分未満 | 30秒で戻る | +0枚 |
| 75%開示 | 遊び方と留守シート | 両方に「表示の75%」明記 |

核心回帰: fresh-1f（新規150枚、1F1周+70枚一括付与、最終265枚）ALL PASS、main-pace（表示価格=支払い5件、まとめ買い見積=支払い×10/×100等）ALL PASS。run-checks core --category main 両スライス分ともPASS（終了コード0）。

未確認: 実機FPS・手触り・ドパ・390x590実寸。シミュレーションで実機を証明したことにしない。公開pushはしていない。app.db・deploy/.envには触れていない。

## 2026-12-22 統合スライス1: 店の開放条件と秘密商品の実証（SPEC-2026-12-22.1）

計測: sim/shop-patrol-sim.ts（新設）。出荷Gameをheadlessで駆動し、入口配線はApp.tsxのソースassert。条件別PASS/FAIL、FAIL時終了コード1。店コードの是正は不要だった（全条件PASS）。

| 項目 | 結果 | 計測値 |
|---|---|---|
| 未開放（新規） | PASS | shopUnlocked=false、購入6経路（衣装・武器・帽子・軌跡・相棒・服装）全拒否・無支出。入口は名前を伏せた「🔒 ？？？」表示のみで開く経路は拒否 |
| 1Fクリアのみ | PASS | まだ開かない |
| 2F初回クリア | PASS | 開き、開放記録shopUnlockedEverが立つ。星のキャップ表示1200枚=支払1200枚 |
| 開放記録の永続 | PASS | クリア記録が消えても開放記録だけで開いたまま |
| 既存セーブ読込 | PASS | 2Fクリア済み／3F到達／店の品所持／開放フラグありの各セーブはフラグなしでも開放済みで読み込まれ、新規だけ未開放。開放済みを落とさない |
| 転生後 | PASS | クリア記録0でも店は開放済み。店購入の所有（衣装・帽子・武器）と効果（gear coin/speed/jump）が転生前と同値で残り、転生直後1Fでも探検ベスト表示2000枚=支払2000枚 |
| 決闘中 | PASS | 広間では購入可、決闘中は購入4経路全拒否・無支出、入口も「試合中はショップを使えない」で拒否。決闘を出れば再び購入可 |
| 秘密商品・条件未達 | PASS | 星冠の残光は現れず購入拒否・無支出（全ステージ2/7階、購入6/137、紋章2/6、印0/18、かけら0/14、転生まだ） |
| 秘密商品・全条件 | PASS | 全7階+星冠、購入137/137、紋章6/6、印18/18、かけら14/14、転生1回で条件が全部そろい、表示777,777,777枚=支払777,777,777枚、所有と装着が付く |
| 秘密商品・条件欠け | PASS | 条件が1つでも欠けると再び現れず買えない |
| 核心回帰 | PASS | 新規150枚、1F1周5.33s・基礎27枚・周回中は入らず一括+64枚（表示=付与）、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

実画面（390幅、probe）: タイトルで未開放の店入口「🔒 ？？？」を確認し、決闘ロビーのショップボタンでも「ショップは2階をクリアすると開放される（初回だけ）」と拒否表示。横はみ出し0（監査モバイルoverflow 0px）。simは普通設定（quality=normal）で計測。

## 2026-12-22 統合スライス2: カート10seed帯外れの系統性確定（SPEC-2026-12-22.1）

計測: sim/race-patrol-sim.ts拡張。全5コース×seed1〜10で初心者制限比80〜90%・ドリフト優位10〜20%・最速CPUドリフト比±12%・最遅CPU制限比95%以内・放置時間切れを集計し、同一コース・同一指標で3seed以上の帯外を系統的外れとしてFAILにする（放置は全seed時間切れ必須）。

是正前の系統的外れ: stardust初心者78.9〜80.8%で6/10帯外（下限割れ）、emerald初心者79.5〜81.9%で4/10帯外、stardustドリフト優位9.5〜12.7%で3/10帯外（下限割れ）、iceドリフト優位17.6〜22.9%で4/10帯外（上限超え）。最小是正は3点だけ: (1) stardust/emeraldの制限時間にコース別係数limitMul 0.985/0.99（共通の最低平均速度は不変。共通値を動かすとice初心者が90%を超えるため）、(2) iceコース形状の半径を楕円へ15%寄せて最急カーブを緩和（ブレーキする初心者だけが大きく損をしていた）、(3) ドリフトブースト持続[0,0.8,1.3,1.9]→[0,0.85,1.4,2.0]秒・蹴り340+充電210→370+充電230。直ドリ対策なし・ハンドルアシストなしは維持（充電のカーブ条件なし、直線=カーブ同充電を既存検査で確認）。

是正後の全5コース×10seed再集計（系統的外れ0）:

| コース | 初心者制限比（80〜90%） | ドリフト優位（10〜20%） | 最速CPU比（±12%） | 最遅CPU制限比（95%以内） | 放置 |
|---|---|---|---|---|---|
| stardust | 80.1〜82.0% 帯外0 | 9.1〜13.0% 帯外2 | -9.6〜-0.9% 帯外0 | 75.3〜78.2% 帯外0 | 10/10時間切れ報酬0 |
| emerald | 80.3〜82.7% 帯外0 | 10.8〜13.5% 帯外0 | -9.1〜-5.1% 帯外0 | 72.7〜78.8% 帯外0 | 10/10時間切れ報酬0 |
| ice | 84.3〜86.8% 帯外0 | 14.6〜17.7% 帯外0 | -9.2〜-5.9% 帯外0 | 73.9〜79.8% 帯外0 | 10/10時間切れ報酬0 |
| port | 80.2〜82.3% 帯外0 | 13.8〜17.7% 帯外0 | -8.9〜-3.7% 帯外0 | 72.4〜78.2% 帯外0 | 10/10時間切れ報酬0 |
| summit | 83.4〜85.0% 帯外0 | 13.9〜17.6% 帯外0 | -6.7〜-2.9% 帯外0 | 73.4〜78.3% 帯外0 | 10/10時間切れ報酬0 |

核心回帰はrace sim内でPASS（新規150枚、1F1周一括+64枚・基礎27枚、頭突き表示120枚=支払120枚、まとめ買い見積=支払い）。実画面（390幅、probe）: 星屑グランプリのガレージ入口（150枚・グランプリ/TA選択）を確認、横はみ出し0。実画面での1コース完走結果はprobeのsettling長時間化（観察1回30秒超）でスタートボタン到達・完走操作ができず未実施で、完走・順位・報酬・時間切れ結果はsimで実証（seed7帯検査・TA全5コース・時間切れ結果画面配線を含む）。simは普通設定で計測。

## 2026-12-22 統合スライス3: 決闘ランク代替CPUとレート変動の実証（SPEC-2026-12-22.1）

計測: sim/duel-patrol-sim.ts拡張。出荷Gameのランク募集をheadlessで進め、サーバー精算は出荷マイグレーションのin-memory DBへ出荷onlineSync handlerを直接呼んだ（実app.db不使用、レート保存形式は不変）。決闘コードの是正は不要だった。

| 項目 | 結果 | 計測値 |
|---|---|---|
| 代替発火時間 | PASS | ランク募集開始から20.00sでサーバーへ募集取消を要求（18〜25s内）。決闘中ハートビート90msで取消応答が戻り即代替CPU戦へ |
| 代替CPUのレート帯 | PASS | 自レート1640で代替CPUはレート1640相当（cpuRatingEq=1640、技能1.54）に調整される |
| 代替CPU戦の勝ち | PASS | 予測+16（1640→1656）、サーバー精算1500→1516で確定し再報告でも二重精算なし（1516のまま） |
| 代替CPU戦の負け | PASS | 予測-16、サーバー精算1500→1484 |
| 通常CPU戦 | PASS | 放置完走してもレート不変（1500のまま、結果キューなし） |
| カジュアルオンライン | PASS | 30s募集しても代替へ移らず、決着してもレート不変 |
| FFA・チーム戦（機械） | PASS | 放置完走してもレート不変 |
| 募集取消なしの結果報告 | PASS | duel/ffa/team2の各席から結果を報告してもサーバーレート1500で不変（時間切れランク募集が背後にない限り精算しない） |
| 核心回帰 | PASS | shop sim内蔵の核心回帰を再実行しALL PASS（新規150枚、1F1周一括+64枚、頭突き表示=支払い、まとめ買い見積=支払い） |

実画面（390幅、probe）: タイトル→決闘場入口→決闘ロビーでレートマッチ説明（20秒募集で機械戦・機械戦の勝敗でもレートが動く・通常機械戦では動かない）と「レートマッチ開始（自由）」ボタンを確認、横はみ出し0。新規セーブでは決闘未発見（3ステージ到達で解放）のため募集開始そのものは実画面で押せず、募集→代替のタイミングはsimで実証。simは普通設定で計測。

検証: run-checks.py core --category main（sim/shop-patrol-sim.ts）PASS、--category kart（sim/race-patrol-sim.ts、client/src/race.ts）PASS、--category duel（sim/duel-patrol-sim.ts）PASS。各sim直接実行もALL PASS・終了コード0。維持仕様（周回基礎27枚、影狐55%/800枚、祭壇3,000万×7/Lv、スロット強化なし600/50/10/4倍・空白10%、直ドリ対策なし、ハンドルアシストなし、チー牛なし）は変更していない。

未確認: 実機FPS・手触り・ドパ・390x590実寸（probeは390x758）・実2台オンライン・カート実画面完走・ランク募集開始の実画面操作。シミュレーションで実機を証明したことにしない。公開pushはしていない。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない（probeはサンドボックス内のみ）。

## 技の個別入切と滑空条件の実証（2026-12-22、SPEC-2026-12-22.1）

パケット `main-technique-toggle-2026-12-22.md`。新設 `sim/technique-patrol-sim.ts` が、出荷Gameを試し跳びの庭で直接駆動し（全技所持・普通設定）、5技の個別入切、滑空の開き条件、急降下→上昇の高度回復を条件別PASS/FAIL（FAIL時終了コード1）で測る。技コードの是正は不要だった。入口はHUDの「覚えた能力」チップ（タップ）と1〜5キー、滑空はVキーでも切替できる配線をソースで確認した。

| 項目 | 結果 |
| --- | --- |
| 全技入 | 空中ジャンプ2回（airJumpMax=2）、ダッシュ発動（maxVx=780）、滑空が開く、壁キック発動（minVy=-1016） |
| 二段切 | 空中ジャンプは三段の1回だけ、ダッシュは発動 |
| 三段切 | 空中ジャンプは二段の1回だけ、滑空は開く |
| 二段・三段とも切 | 空中ジャンプ0回 |
| ダッシュ切 | ダッシュ不発（maxVx=340は通常走行）、空中ジャンプ2回 |
| 滑空切 | 翼が開かない、ダッシュ発動・空中ジャンプ2回 |
| 壁キック切 | 壁を蹴れない（minVy=0）、空中ジャンプ2回 |
| 切→入 | 5技すべて戻せる。切状態（techOff・glideAuto）はセーブ往復で残る |
| ↑長押し単独 | 4秒押し続けても滑空は開かず、跳び直し6回・空中ジャンプ消費0 |
| 滑空ゲート | 消費後・落下中の新規押下だけ開く。三段残存・長押しのみ・滑空切・接地では開かない |
| 三段残存中の押下 | 三段を消費（airJumps 1→2、vy=-905）し滑空は開かない。消費後の落下（vy=315）押下で開く |
| 急降下→上昇 | 速度415→1175、落下vy最大820。高度2894px→底2309px→頂2901px、戻り101.2%（対急降下前100.2%）で80%以上 |
| 核心回帰 | 新規150枚、1F1周5.33s・基礎27枚・一括+64枚（表示=付与）、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

検証: `bun sim/technique-patrol-sim.ts` 全22件PASS・終了コード0。`run-checks.py core --category main --changed sim/technique-patrol-sim.ts` PASS（経済シミュレーションは前回結果再利用のため、sim直接実行が主証拠）。技ゲート・メイン物理は変更していないためfullは実行していない。実画面は390幅で技設定入口（覚えた能力チップ）を確認する。未確認: 実機FPS・手触り・ドパ・390x590実寸。公開pushなし。

## 対戦アリーナ8種と武器PVEの精算実証（2026-12-22、SPEC-2026-12-22.1）

パケット `play-arena-pve-2026-12-22.md`。新設 `sim/arena-patrol-sim.ts` が対戦8種（四目並べ・エアホッケー・バッティング・PK対決・ボクシング・ビリヤード・スラローム・数当て対決）と武器PVE5種（防衛戦・ボス討伐・弾幕サバイバル・狙撃ミッション・剣戟アリーナ）の入口・終了条件・無入力決着・精算・もう1回を条件別PASS/FAIL（FAIL時終了コード1）で測る。公開判定済みの9種制約により入口があるのは対戦4種+PVE3種の7種で、未公開6種は入口なし・開始拒否を正としてassertした（判定で落とした種を入口へ戻すのは仕様後退のため。パケット文面の「全8種入口表示」とはこの点で食い違う）。未公開種も精算配線と放置上限はassertし、再公開時に精算が壊れていないことを保証する。

| 項目 | 結果 | 計測値 |
|---|---|---|
| 公開7種の入口・開始・終了・精算・もう1回 | PASS | 入口は公開種のみ表示、表示報酬=付与、もう1回は表示参加費をそのまま再賭け、途中退出は返金なし |
| 公開7種の無入力決着 | PASS | エアホッケー再サーブ、バッティング12球見送り、PK時間切れ消化、ボクシング判定時計、防衛戦城陥落、ボス時間切れ、剣戟判定 |
| 放置・負けの純増 | PASS | 13種すべて放置上限がライバル目標未満で放置還元0.000〜0.733倍。負け上限0.92倍・引き分け上限0.98倍（全ボーナス積み上げ時） |
| スラローム完走加算の是正 | 是正済み | 最強道具の門幅では無操作でも740点+完走300点=1040点がライバル900点を超えたため、完走加算は実際に操作したときだけ付くよう `steered` フラグで最小是正。無操作上限は740点・還元0.574倍 |
| 核心回帰 | PASS | 新規150枚、1F1周5.33s・基礎27枚・一括+64枚（表示=付与）、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

検証: `bun sim/arena-patrol-sim.ts` ALL PASS・終了コード0（是正前はスラローム項目のみFAIL・終了コード1を確認）。`run-checks.py core --category play --changed sim/arena-patrol-sim.ts client/src/versus-games-ui.tsx` PASS。実画面は390幅・普通設定で対戦アリーナ入口（公開4種の棚）を確認し横はみ出し0。未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。

## ギャンブル限定アイテム48種の入手・効果実証（2026-12-22、SPEC-2026-12-22.1）

パケット `gamble-items48-2026-12-22.md`。新設 `sim/gamble-items-sim.ts` が48種すべてを条件別PASS/FAIL（FAIL時終了コード1）で測る。限定アイテムは現行仕様で「売っていない」ドロップ専用（価格欄なし）のため、購入の代わりに入手経路で実証した: ドロップ抽選（希少度重み52/26/13/6/2.2/0.8、合計100）で所持へ入り追加支払いは0、余り交換は表示額=付与額、余りが無ければ付与0で拒否する。パケット文面の「表示価格=支払い」とはこの点で食い違う（店売りに変えるのは限定性の仕様後退のため）。

| 項目 | 結果 | 計測値 |
|---|---|---|
| 48種の構成 | PASS | 6希少度×8種、id・名前とも重複なし、価格欄なし |
| 入手と所持反映 | PASS | ドロップはギャンブル台とギャンブル種のみ、1〜4回抽選で所持+1、48種所持は48種と表示 |
| 効果の表示=適用 | PASS | 1種ごとに広場報酬+0.3%、0/1/8/24/47/48種で表示と適用が一致、最大+14.4%で上限 |
| 余り交換の表示=付与 | PASS | 48種×クリア数0/1/3/5/9で表示額=付与額、各1個は残る。余りなしは付与0で拒否。交換額は希少度とクリア数だけで決まり所得で値上がりしない |
| 全種所持でも全台還元率100%以下 | PASS | アイテム効果はギャンブル台の配当に入らない（配当倍率は1固定）。メインスロット95.78%、クラッシュは降り倍率によらず最大96.83%、広場の負け上限0.848倍・引き分け0.980倍 |
| クラッシュ道具ずらしの是正 | 是正済み | 道具1段あたり墜落点+0.8%では最強道具で還元率約103%だったため+0.15%へ最小是正し、道具表示も同値に合わせた。最強でも96.83% |
| 転生後の所持と効果 | PASS | 転生の持ち越しに限定アイテム所持が含まれ、表示文「転生しても残る」と一致 |
| 核心回帰 | PASS | 新規150枚、1F1周一括+64枚（表示=付与）、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

検証: `bun sim/gamble-items-sim.ts` ALL PASS・終了コード0（是正前はクラッシュ還元率5項目FAIL・終了コード1を確認）。既存 `sim/gamble-patrol-sim.ts`（副台13台含む）と `sim/play-patrol-sim.ts` もALL PASS。`run-checks.py core --category gamble --changed sim/gamble-items-sim.ts client/src/play.ts` PASS。実画面は390幅・普通設定で遊び広場入口を確認し横はみ出し0（限定アイテム一覧は同画面の下部）。未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

## 衣装・帽子の追従と顔非隠蔽の実証（2026-12-22、SPEC-2026-12-22.1）

パケット `main-clothes-follow-2026-12-22.md`。新設 `sim/clothes-patrol-sim.ts` が出荷Gameを直接駆動し、帽子11種・衣装11種の購入と能力、5動作（走る・跳ぶ・ダッシュ・滑空・壁キック）の追従と顔非隠蔽を条件別PASS/FAIL（FAIL時終了コード1）で測る。衣装コードの是正は不要だった。

| 項目 | 結果 | 計測値 |
|---|---|---|
| 全帽子・全衣装の購入 | PASS | 22品すべて、1枚不足で拒否・支払0、表示価格ちょうどで購入でき所持と装備に反映、所持済み再購入は無課金 |
| 跳躍能力合計 | PASS | 生合計最大29%（キャラ・ペット・軌跡・帽子・衣装の最強組合せ）でも上限適用後は+8%。帽子×衣装121通りすべて上限内 |
| 5動作の追従 | PASS | 衣装・帽子は体の変換（移動・向き・上下動）の中で描かれ、帽子の傾きは最大0.3rad・浮きは最大3.2pxの頭基準範囲。裾と袖は脚・腕の回転に乗り、壁キックの脚割り・ダッシュの脚流し・滑空の脚流しでも布が脚に付く |
| 顔非隠蔽 | PASS | 目の列での帽子最下端は走る-15.9・跳ぶ-18.6・ダッシュ-18.4・滑空-17.5・壁キック-16.4で、いずれも目の上端-15.4より上（走る動作の余裕は0.5pxと最も薄い）。衣装上端は-3.6〜-4.2で目の下から始まる |
| 転生後の所持と効果 | PASS | 全帽子・全衣装の所持と装備（星屑の輪・夜空の礼装）、跳躍8・速度11・コイン36の能力が転生後も不変 |
| 核心回帰 | PASS | 新規150枚、1F1周5.33s・基礎27枚・一括+64枚（表示=付与）、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

検証: `bun sim/clothes-patrol-sim.ts` ALL PASS・終了コード0。`run-checks.py core --category main --changed sim/clothes-patrol-sim.ts` PASS（経済シミュレーションは前回結果再利用のため、sim直接実行と核心回帰の直接実行が主証拠）。実画面は390幅・普通設定で装備入口を確認し横はみ出し0（新規セーブではショップ未開放のため施錠表示が入口で、開放後の棚はソース配線で確認）。未確認: 実機FPS・手触り・ドパ・390x590実寸・全組合せの見た目の貼り付け感。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。

## カートガレージ全品の購入・性能実証（2026-12-22、SPEC-2026-12-22.1）

パケット `kart-garage-catalog-2026-12-22.md`。新設 `sim/kart-garage-sim.ts` が出荷Gameを直接駆動し、キャラ40・カート11・タイヤ6・カイト6の全63品の購入と性能差、転生後の保持を条件別PASS/FAIL（FAIL時終了コード1）で測る。ガレージコードの是正は不要だった。

| 項目 | 結果 | 計測値 |
|---|---|---|
| 全品の購入 | PASS | 63品すべて、1枚不足で拒否・支払0、表示価格ちょうどで購入でき所持と装備に反映、所持済み再購入は無課金。価格帯はキャラ0〜50,000,000枚、カート0〜90,000,000枚、タイヤ0〜6,000,000枚、カイト0〜12,000,000枚 |
| 最高速優位 | PASS | 標準構成（あかぎつね+星屑タイヤ）係数1.0120、最速構成（ギガガメ王+星冠タイヤ）係数1.0888で優位+7.59%（僅かな帯として+8%以下でassert）。キャラ最高速の幅0.995〜1.052、タイヤ最高速の幅0.990〜1.035 |
| カート本体の性能 | PASS | カート11種は性能値を持たず見た目のみ。最高速はキャラ×タイヤだけで決まる |
| 滑空区間の速度 | 計測値として記録 | 滑空区間だけの最速係数1.4757（ゆきふくろう+星冠タイヤ+星冠カイト）は標準1.0735比+37.5%。最高速の帯とは別に、滑空区間の優位は大きい値を実測したため次回キュー候補として残す（今回の受け入れ条件は最高速優位の帯） |
| 表示と実係数 | PASS | ガレージ表示の最高速は実係数×100のkm/h表示と一致 |
| 転生後の所持と装備 | PASS | 全63品の所持と装備（ほしうさぎ・虹星カート・星冠タイヤ・星冠カイト）が転生後も残る |
| 核心回帰 | PASS | 新規150枚、1F1周一括+64枚（表示=付与）、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

検証: `bun sim/kart-garage-sim.ts` ALL PASS・終了コード0。`run-checks.py core --category kart --changed sim/kart-garage-sim.ts` PASS。実画面は390幅・普通設定で星屑グランプリのガレージ入口（値札で買う説明とモード選択）を確認し横はみ出し0。未確認: 実機FPS・手触り・ドパ・390x590実寸・実レースでの滑空優位の体感。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

## 探索マップと隠し要素の到達実証（2026-12-22、SPEC-2026-12-22.1）

パケット `main-exploration-map-2026-12-22.md`。新設 `sim/exploration-patrol-sim.ts` が出荷Gameの物理を直接駆動し、各階東の探索の野（1〜7階と頂上）の全地点到達、技の壁の要否、隠し要素の報酬表示=付与を条件別PASS/FAIL（FAIL時終了コード1）で測る。是正は1件: 隠しコインと星のかけらの取得ポップアップが金額なし（「隠しコインを見つけた」）で表示=付与を読み取れなかったため、付与額をそのまま出す表記（「隠しコイン +144枚」形式）に変えた。付与額・配置・技の壁の形状は不変。

| 項目 | 結果 | 計測値 |
|---|---|---|
| 地点構成と入口表示 | PASS | 8面すべて立札3・帰り道の扉5〜6・隠しコイン4（6階は煙突の上を足して5）・星のかけら1。1〜6階の台座武器と技の壁は入口立札・武器の入手先表記・EXPLORE_DROPSで一致。地図の「東の野・台座」表示と一致。探索の野は各階23,400px、塔の床面積比9.68倍 |
| 全地点への到達 | PASS | 操縦パイロットが入口→帰り道の扉、技の壁→台座（1〜6階の探索武器を入手）、東の野の隠しコイン全件・星のかけら・奥の立札・奥の帰り道の扉まで全8面で到達。6階煙突の上の隠しコインと星のかけらも壁キックで到達（4.5s） |
| 報酬表示=付与・二重付与 | PASS | 取得44件すべてポップアップ金額=財布の増加額（同時取得2件は合計で照合）。取得済みの隠しコイン・星のかけら・台座に再び触れても財布差0・所持数不変 |
| 技必須地点の迂回不可 | PASS | その階より前に覚える技だけの場合と、その階の技を持ってOFFにした場合の両方で、1〜6階すべての台座に到達できず最東も台座の150px以上手前（例: 4階滑空なし/OFFは最東3,148・台座4,400）。後の階の技で前の壁を越えるのは正規の到達として扱い、失敗に数えていない |
| 核心回帰 | PASS | 新規150枚、1F1周5.33s・基礎27枚・一括+64枚（表示=付与）、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

検証: `bun sim/exploration-patrol-sim.ts` ALL PASS（57件）・終了コード0。`run-checks.py core --category main --changed sim/exploration-patrol-sim.ts` PASS。実画面は390幅・普通設定でマップ入口を確認し横はみ出し0（本スライス末尾の監査で確認）。未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

## カート滑空区間優位の帯確定（2026-12-22、SPEC-2026-12-22.1）

パケット `kart-glide-advantage-2026-12-22.md`。新設 `sim/kart-glide-sim.ts` が出荷レースエンジンを固定ドリフト操縦で駆動し、全5コースで標準構成・星冠カイトのみ・最速滑空組合せ（ゆきふくろう+星冠タイヤ+星冠カイト）の完走時間と全体優位を条件別PASS/FAIL（FAIL時終了コード1）で測る。滑空係数は標準1.0735・カイトのみ1.2180・最速組合せ1.4757（標準比+37.5%）。カイト数値の是正は不要だった。

| コース | 標準 | 星冠カイトのみ（全体優位） | 最速組合せ（全体優位） | 最速組合せ+標準カイト | 滑空時間割合 |
|---|---|---|---|---|---|
| 星屑サーキット | 125.60s | 124.82s（+0.63%） | 114.82s（+9.39%） | 116.05s（+8.23%） | 7.9% |
| 翡翠渓谷 | 107.10s | 105.60s（+1.42%） | 94.65s（+13.15%） | 96.62s（+10.85%） | 11.9% |
| 蒼氷峠 | 102.57s | 101.73s（+0.82%） | 85.40s（+20.10%） | 86.40s（+18.71%） | 9.6% |
| 夕焼け港町 | 89.13s | 88.32s（+0.92%） | 83.43s（+6.83%） | 84.60s（+5.36%） | 10.0% |
| 星冠山岳 | 106.88s | 105.32s（+1.49%） | 94.78s（+12.77%） | 98.35s（+8.68%） | 16.1% |

| 項目 | 結果 | 計測値 |
|---|---|---|
| カイト最上位の全体優位 | PASS | 同じキャラ・タイヤでカイトだけ最上位に替えた全体優位は全5コース+0.63〜+1.49%で、10%以内の僅かな帯。滑空区間は完走時間の7.9〜16.1%しかないため、滑空係数+13.5%（カイトのみ）でも全体では僅か |
| 最速組合せの超過の内訳 | 計測値として記録 | 最速組合せ全体では翡翠渓谷+13.15%・蒼氷峠+20.10%・星冠山岳+12.77%と10%を超えるが、同じ組合せでカイトだけ標準に戻しても+10.85%・+18.71%・+8.68%残る。超過分はキャラ（最高速・加速・曲がり・ダート）と星冠タイヤ起因で、カイト滑空性能の是正では動かないため、本パケットの範囲では数値を変えていない。組合せ全体の帯は次回キュー候補 |
| 初心者・ドリフト・CPU帯と放置 | PASS | 標準構成・seed7で全5コース、初心者は制限時間の80.5〜85.8%で完走、ドリフトは初心者比-12.3〜-16.5%、最速CPUはドリフト比-3.6〜-7.5%、最遅CPUは制限の75.2〜77.4%で完走、放置は全コース時間切れで報酬なし |
| 核心回帰 | PASS | 新規150枚、1F1周5.33s・基礎27枚・一括+64枚、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

検証: `bun sim/kart-glide-sim.ts` ALL PASS・終了コード0。`run-checks.py core --category kart --changed sim/kart-glide-sim.ts` PASS。実画面は390幅・普通設定でガレージ入口を確認し横はみ出し0（本スライス末尾の監査で確認）。未確認: 実機FPS・手触り・ドパ・390x590実寸・実レースでの滑空優位の体感。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

## チャット期限とエモートの実証（2026-12-22、SPEC-2026-12-22.1）

パケット `duel-chat-emote-2026-12-22.md`。新設 `sim/chat-emote-sim.ts` がチャットの15分期限をサーバー・画面両側の配線と境界計算で、エモートを全キャラ×ペットの振り付け標本と出荷Gameの直接駆動で、条件別PASS/FAIL（FAIL時終了コード1）で測る。是正は1件: エモート終了後0.5秒、自分の頭上にpresenceマーカー（制御文字）の空吹き出しが出ていたため、相手画面と同じくマーカーでは吹き出しを描かないようにした。チャットの期限・連投制限・エモートの振り付けは不変。

| 項目 | 結果 | 計測値 |
|---|---|---|
| チャット15分期限 | PASS | サーバーの読み取り絞り込み2か所（heartbeat・履歴）と削除2か所（掃除・履歴取得時）が同じ15分境界。画面側もheartbeat受信時と履歴取得時の両方で期限切れを除去し、部屋リセットで全消去。14分59.999秒では表示、15分ちょうどで非表示、1時間後の再読込（since=0）でも返らない |
| チャット連投 | PASS | 同じ狐は1.2秒に1通まで、80文字まで |
| 全エモート動作のみ | PASS | キャラ40×ペット13=520通りすべて移動量11〜197pxで動き、動きの署名も520種類すべて異なる。きらめき形状はstar/snow/petal/circle/note/aurora/bubble/feather/boltのみでハート系なし。開始・終了の端点は原点から最大29.9px以内 |
| エモート再生中の表示 | PASS | 送信はpresenceマーカー1件のみ、トースト・ポップアップ文字なし、粒子はstar/sparkleのみ。移動入力で即座に終わり、3秒連打中も1020px歩行でき進行を妨げない |
| 核心回帰 | PASS | 新規150枚、1F1周5.33s・基礎27枚・一括+64枚、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額 |

検証: `bun sim/chat-emote-sim.ts` ALL PASS・終了コード0。`run-checks.py core --category duel --changed sim/chat-emote-sim.ts` PASS。実画面は390幅・普通設定でチャット入口を確認し横はみ出し0（本スライス末尾の監査で確認）。未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンラインでのチャット期限とエモート同期。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

## 実機計測手段と画面別フレーム時間・報酬頻度（2026-12-22、main-real-device-verify）

設定「動作の計測」に「動作を計測する」を追加。計測中だけ直近60秒の画面名・画質・描画回数（平均/最低、毎秒）・描画間隔（中央値/95%値/99%値、ミリ秒）・入力遅延（平均/95%値/最大、ミリ秒）を記録し、設定へ戻ると結果文面を表示してコピーできる。記録は事前確保リングへの数値書き込みのみ（計測simで約0.00017ミリ秒/フレーム、予算0.01ミリ秒以内）、通常プレイでは無効でセーブへ書かない（simでセーブJSON 5058バイト不変を確認）。塔・決闘・試し跳びの庭は画面名を自動判定し、星屑グランプリ・遊び広場・ギャンブルホール等の画面はシェル側が画面名を渡す。設定・ポーズ中は記録しない。

制作側計測（sim/perf-patrol-sim.ts、390x844、18画面×3画質=54行、各行ウォームアップ30フレーム+120フレーム×5バッチのバッチ分位点中央値、CPU時間計測）。描画スタブはラスタライズしないためGPU/合成コストを含まず、実機の描画回数の証明ではない。入力遅延は予算フレーム内一様待ち+作業時間分位点の保守的推定。予算は普通33.3ミリ秒、軽量・パフォーマンス16.7ミリ秒。最悪は普通/カート p95 11.61ミリ秒（予算比0.35）、軽量/カート p99 10.50ミリ秒（予算比0.63）、入力推定p95最悪は普通/カート43.2ミリ秒（上限66.6ミリ秒）。全54行がp95/p99とも予算内。支配要因はカート描画の命令数（普通14,460件/フレーム）で、パフォーマンスでは1,698件・p99予算比0.10まで落ちる。

| 画質 | 画面 | 作業 中央値 | 95%値 | 99%値 | 予算 | 95%値比 | 99%値比 | 入力推定 中央値 | 95%値 | 99%値 | 命令/フレーム |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 普通 | 集いの広間 | 0.20 | 2.20 | 3.10 | 33.3 | 0.07 | 0.09 | 16.8 | 33.8 | 36.1 | 60 |
| 普通 | 1階アスレ | 0.15 | 2.16 | 2.20 | 33.3 | 0.06 | 0.07 | 16.8 | 33.8 | 35.2 | 162 |
| 普通 | 2階アスレ | 0.12 | 1.54 | 2.13 | 33.3 | 0.05 | 0.06 | 16.8 | 33.2 | 35.1 | 76 |
| 普通 | 3階アスレ | 0.14 | 1.16 | 1.74 | 33.3 | 0.03 | 0.05 | 16.8 | 32.8 | 34.7 | 320 |
| 普通 | 4階アスレ | 0.19 | 2.18 | 2.23 | 33.3 | 0.07 | 0.07 | 16.8 | 33.8 | 35.2 | 780 |
| 普通 | 5階アスレ | 0.14 | 1.36 | 2.20 | 33.3 | 0.04 | 0.07 | 16.8 | 33.0 | 35.2 | 340 |
| 普通 | 6階アスレ | 0.12 | 0.87 | 1.24 | 33.3 | 0.03 | 0.04 | 16.8 | 32.5 | 34.2 | 427 |
| 普通 | 1階東の野 | 0.05 | 0.09 | 0.20 | 33.3 | 0.00 | 0.01 | 16.7 | 31.7 | 33.2 | 132 |
| 普通 | 2階東の野 | 0.07 | 0.18 | 0.66 | 33.3 | 0.01 | 0.02 | 16.7 | 31.8 | 33.6 | 174 |
| 普通 | 3階東の野 | 0.06 | 0.73 | 1.08 | 33.3 | 0.02 | 0.03 | 16.7 | 32.4 | 34.0 | 131 |
| 普通 | 4階東の野 | 0.06 | 0.09 | 0.35 | 33.3 | 0.00 | 0.01 | 16.7 | 31.7 | 33.3 | 130 |
| 普通 | 5階東の野 | 0.06 | 0.51 | 2.15 | 33.3 | 0.02 | 0.06 | 16.7 | 32.1 | 35.1 | 133 |
| 普通 | 6階東の野 | 0.04 | 0.11 | 0.91 | 33.3 | 0.00 | 0.03 | 16.7 | 31.7 | 33.9 | 132 |
| 普通 | 星屑の秘回廊 | 0.12 | 0.25 | 1.13 | 33.3 | 0.01 | 0.03 | 16.8 | 31.9 | 34.1 | 296 |
| 普通 | 頂上 | 0.06 | 0.14 | 1.10 | 33.3 | 0.00 | 0.03 | 16.7 | 31.8 | 34.1 | 57 |
| 普通 | 試し跳びの庭 | 0.16 | 0.42 | 1.15 | 33.3 | 0.01 | 0.03 | 16.8 | 32.1 | 34.1 | 342 |
| 普通 | 決闘場 | 0.28 | 1.30 | 1.67 | 33.3 | 0.04 | 0.05 | 16.9 | 32.9 | 34.6 | 236 |
| 普通 | カート | 4.25 | 11.61 | 15.67 | 33.3 | 0.35 | 0.47 | 20.9 | 43.2 | 48.6 | 14460 |
| 軽量 | 集いの広間 | 0.09 | 1.04 | 1.93 | 16.7 | 0.06 | 0.12 | 8.4 | 16.9 | 18.5 | 48 |
| 軽量 | 1階アスレ | 0.15 | 3.08 | 3.18 | 16.7 | 0.18 | 0.19 | 8.5 | 18.9 | 19.7 | 138 |
| 軽量 | 2階アスレ | 0.11 | 1.19 | 2.14 | 16.7 | 0.07 | 0.13 | 8.5 | 17.1 | 18.7 | 53 |
| 軽量 | 3階アスレ | 0.14 | 1.69 | 2.18 | 16.7 | 0.10 | 0.13 | 8.5 | 17.6 | 18.7 | 296 |
| 軽量 | 4階アスレ | 0.17 | 1.21 | 1.99 | 16.7 | 0.07 | 0.12 | 8.5 | 17.1 | 18.5 | 758 |
| 軽量 | 5階アスレ | 0.12 | 0.34 | 2.13 | 16.7 | 0.02 | 0.13 | 8.5 | 16.2 | 18.7 | 316 |
| 軽量 | 6階アスレ | 0.13 | 0.22 | 0.30 | 16.7 | 0.01 | 0.02 | 8.5 | 16.1 | 16.8 | 406 |
| 軽量 | 1階東の野 | 0.05 | 0.41 | 2.29 | 16.7 | 0.02 | 0.14 | 8.4 | 16.3 | 18.8 | 123 |
| 軽量 | 2階東の野 | 0.06 | 0.19 | 0.60 | 16.7 | 0.01 | 0.04 | 8.4 | 16.1 | 17.1 | 122 |
| 軽量 | 3階東の野 | 0.05 | 0.88 | 1.17 | 16.7 | 0.05 | 0.07 | 8.4 | 16.7 | 17.7 | 122 |
| 軽量 | 4階東の野 | 0.05 | 0.10 | 0.13 | 16.7 | 0.01 | 0.01 | 8.4 | 16.0 | 16.7 | 123 |
| 軽量 | 5階東の野 | 0.04 | 0.09 | 0.11 | 16.7 | 0.01 | 0.01 | 8.4 | 16.0 | 16.6 | 123 |
| 軽量 | 6階東の野 | 0.04 | 0.08 | 0.13 | 16.7 | 0.00 | 0.01 | 8.4 | 15.9 | 16.7 | 123 |
| 軽量 | 星屑の秘回廊 | 0.09 | 0.19 | 0.27 | 16.7 | 0.01 | 0.02 | 8.4 | 16.1 | 16.8 | 276 |
| 軽量 | 頂上 | 0.04 | 0.07 | 0.10 | 16.7 | 0.00 | 0.01 | 8.4 | 15.9 | 16.6 | 47 |
| 軽量 | 試し跳びの庭 | 0.12 | 0.20 | 1.12 | 16.7 | 0.01 | 0.07 | 8.5 | 16.1 | 17.7 | 328 |
| 軽量 | 決闘場 | 0.24 | 0.93 | 1.36 | 16.7 | 0.06 | 0.08 | 8.6 | 16.8 | 17.9 | 281 |
| 軽量 | カート | 2.45 | 4.90 | 10.50 | 16.7 | 0.29 | 0.63 | 10.8 | 20.8 | 27.0 | 9912 |
| パフォーマンス | 集いの広間 | 0.06 | 0.95 | 1.15 | 16.7 | 0.06 | 0.07 | 8.4 | 16.8 | 17.7 | 69 |
| パフォーマンス | 1階アスレ | 0.18 | 1.28 | 2.08 | 16.7 | 0.08 | 0.12 | 8.5 | 17.1 | 18.6 | 133 |
| パフォーマンス | 2階アスレ | 0.14 | 0.28 | 1.13 | 16.7 | 0.02 | 0.07 | 8.5 | 16.1 | 17.7 | 119 |
| パフォーマンス | 3階アスレ | 0.13 | 0.25 | 1.15 | 16.7 | 0.01 | 0.07 | 8.5 | 16.1 | 17.7 | 179 |
| パフォーマンス | 4階アスレ | 0.15 | 0.23 | 0.50 | 16.7 | 0.01 | 0.03 | 8.5 | 16.1 | 17.0 | 331 |
| パフォーマンス | 5階アスレ | 0.12 | 0.22 | 1.03 | 16.7 | 0.01 | 0.06 | 8.5 | 16.1 | 17.6 | 208 |
| パフォーマンス | 6階アスレ | 0.10 | 0.15 | 0.34 | 16.7 | 0.01 | 0.02 | 8.4 | 16.0 | 16.9 | 222 |
| パフォーマンス | 1階東の野 | 0.03 | 0.06 | 0.08 | 16.7 | 0.00 | 0.00 | 8.4 | 15.9 | 16.6 | 45 |
| パフォーマンス | 2階東の野 | 0.04 | 0.07 | 0.89 | 16.7 | 0.00 | 0.05 | 8.4 | 15.9 | 17.4 | 45 |
| パフォーマンス | 3階東の野 | 0.03 | 0.06 | 1.00 | 16.7 | 0.00 | 0.06 | 8.4 | 15.9 | 17.5 | 45 |
| パフォーマンス | 4階東の野 | 0.03 | 0.06 | 1.06 | 16.7 | 0.00 | 0.06 | 8.4 | 15.9 | 17.6 | 45 |
| パフォーマンス | 5階東の野 | 0.02 | 0.04 | 0.07 | 16.7 | 0.00 | 0.00 | 8.4 | 15.9 | 16.6 | 45 |
| パフォーマンス | 6階東の野 | 0.02 | 0.04 | 0.05 | 16.7 | 0.00 | 0.00 | 8.4 | 15.9 | 16.6 | 45 |
| パフォーマンス | 星屑の秘回廊 | 0.06 | 0.10 | 0.13 | 16.7 | 0.01 | 0.01 | 8.4 | 16.0 | 16.7 | 121 |
| パフォーマンス | 頂上 | 0.03 | 0.05 | 0.08 | 16.7 | 0.00 | 0.00 | 8.4 | 15.9 | 16.6 | 53 |
| パフォーマンス | 試し跳びの庭 | 0.07 | 0.12 | 0.84 | 16.7 | 0.01 | 0.05 | 8.4 | 16.0 | 17.4 | 275 |
| パフォーマンス | 決闘場 | 0.23 | 0.98 | 1.32 | 16.7 | 0.06 | 0.08 | 8.6 | 16.8 | 17.8 | 373 |
| パフォーマンス | カート | 0.36 | 1.43 | 1.64 | 16.7 | 0.09 | 0.10 | 8.7 | 17.3 | 18.2 | 1698 |

報酬頻度（sim/payoff-sim.ts新設、新規状態の最初の30分、既存ペース前提: 最適=周回4.5秒/周期5.0秒/購入移動4秒・beam買い、普通=周回5.5秒/周期6.5秒/移動8秒、遅い=周回7.5秒/周期10秒/移動15秒、開始20秒・階移動20秒、初回クリアボーナス込み、記録更新・印・隠しコイン・留守収入・ギャンブル収入は除く）。無報酬区間は報酬・購入・解放のいずれもない区間。

| モデル | 報酬回数 | 購入 | 解放 | 初報酬 | 報酬間隔95%寄り(p90) | 無報酬区間最大 | 購入・解放間隔最大 | 5分ごとの購入・解放 | 二段ジャンプ |
|---|---|---|---|---|---|---|---|---|---|
| 最適・beam買い | 314 | 36 | 1 | 29.0秒 | 5.0秒 | 9.0秒 | 407.9秒（刻印Lv5→Lv6の貯蓄） | 5/1/5/2/8/16 | 31:31 |
| 普通・beam買い | 253 | 12 | 1 | 34.5秒 | 6.5秒 | 14.5秒 | 611.4秒（刻印Lv5→Lv6の貯蓄） | 4/1/1/0/5/2 | 48:00 |
| 普通・回収期間順 | 225 | 39 | 1 | 34.5秒 | 14.5秒 | 14.5秒 | 86.0秒 | 9/7/7/7/5/5 | 45分超 |
| 遅い・回収期間順 | 143 | 23 | 1 | 45.0秒 | 25.0秒 | 25.0秒 | 105.0秒 | 5/4/4/4/3/4 | 45分超 |
| 普通・安い順買い | 227 | 38 | 1 | 34.5秒 | 14.5秒 | 14.5秒 | 86.0秒 | 9/7/7/7/5/4 | 45分超 |
| 普通・買わずに貯める | 273 | 0 | 1 | 26.5秒 | 6.5秒 | 6.5秒 | -（購入なし） | 1/0/0/0/0/0 | 45分超 |

判定: 初報酬は全モデル60秒以内、無報酬区間最大は普通以下14.5秒・遅い25.0秒で帯内（30秒/35秒）。購入・解放は回収期間順・安い順・遅いモデルで最大105秒以内かつ各5分に1件以上。普通モデルの影狐1体目は3:36で5分の理解窓以内。beam買いの購入間隔407.9〜611.4秒は安い購入を飛ばして刻印へ貯める選択で、その間も周回報酬は5.0〜6.5秒間隔で入り続けるため無報酬区間ではない。経済数値の是正は行っていない。なお二段ジャンプ到達は最適31:31・普通beam48:00で、過去記録の普通31.2分より遅い。仕様目標は「30分、二段ジャンプへ向けて続けたくなる」で30分以内の到達自体は目標ではなく、価格900,000枚は不変仕様のため本スライスでは変更せず、ペース観測として記録する。

核心回帰: 新規150枚、1F1周5.33秒・基礎27枚・周回中は入らず一括+64枚、頭突き表示120枚=支払120枚、まとめ買い見積8,223,950枚=支払同額。検証: 型チェックPASS、`bun sim/perf-patrol-sim.ts` ALL PASS（2回連続）、`bun sim/payoff-sim.ts` ALL PASS、`run-checks.py quick/core --category main --changed client/src/game.ts client/src/App.tsx sim/perf-patrol-sim.ts sim/payoff-sim.ts` PASS。実画面は390幅・普通設定で計測開始→塔で移動・跳躍→設定へ戻り結果表示を確認（横はみ出し0）。未確認: Intel N100実機の数値そのもの・手触り・ドパ・390x590実寸。実機結果はユーザーの計測文面を受け取るまで未確認。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

自動プレイ通し計測（sim/auto-playthrough-sim.ts新設、2026-12-22）。設定の「自動で通し計測する」は計測専用インスタンスを新規150枚で作り、実物理・実入力相当の操縦（保持入力と立ち上がり入力）で周回・頭突き購入・まとめ買い・技取得・登り・ドア移動を行い頂上まで進める。本セーブへは書かず、保存コールバックも呼ばれない。周回は普通モデルの速さ（1周約6.5秒）に合わせて間を置き、購入は現在階の工房項目だけを1手先読みの貪欲方針で選ぶ。高速進行の後に等速の見本画面（1階工房・1階アスレ・4階アスレ・6階アスレ・頂上×普通・パフォーマンス・現在設定）を測り、画面・画質別の描画回数平均／最低・描画間隔・更新と描画の時間・自動入力反映時間をレポートへ入れる。実時間は数分以内に終わる設計で、ゲーム内時間と実時間を分けて報告する。

| 階 | 時間 | 周回 | 死亡 | 最速 | 購入順の末尾 |
|---|---|---|---|---|---|
| 1階 翡翠の回廊 | 54分10秒 | 490 | 0 | 6.02秒 | 影の鈴×2→二段ジャンプ |
| 2階 黄昏の礼拝堂 | 55分28秒 | 507 | 0 | 6.02秒 | 商いの札→三段ジャンプ |
| 3階 蒼氷の聖堂 | 1時間0分 | 557 | 0 | 6.02秒 | 影狐の速さ×3→ダッシュ |
| 4階 深淵の泉 | 1時間10分 | 637 | 0 | 6.30秒 | 宝探しの札×3→滑空 |
| 5階 紫苑の回廊 | 1時間10分 | 644 | 0 | 5.73秒 | 影狐の巣→壁キック |
| 6階 星冠への階段 | 25秒 | 1 | 0 | 6.72秒 | なし |

判定: 頂上到達、ゲーム内合計5時間11分（5.19時間、普通モデル約4.31時間との差+53分、3.5〜8時間帯内）、詰まった箇所なし、死亡全階0回。報酬イベント間隔は最大14.2秒・中央値6.5秒・90%値6.5秒、分布は10秒未満2949回／10〜30秒2回／30秒以上0回。コイン獲得間隔（周回報酬と頂上報酬、影狐の小刻み入金を除く）最大27.7秒。制作側sim実時間18.5秒。経済数値・価格・地形は変更していない。検証: 型チェックPASS、`bun sim/auto-playthrough-sim.ts` 全項目PASS（本セーブ相当データ不変・保存コールバック0回・レポート文面確認を含む）、`run-checks.py core --category main --changed client/src/game.ts client/src/App.tsx sim/auto-playthrough-sim.ts` PASS（核心回帰: 新規150枚・1F1周基礎27枚一括付与・頭突き表示価格=支払い・まとめ買い見積=支払い）。実画面は390幅・普通設定で開始→進捗表示→頂上到達→レポート表示→コピー成功を確認し、パフォーマンス設定で開始→中止→設定を閉じて塔へ復帰（所持150枚のまま）を確認。横はみ出し0。未確認: Intel N100実機の数値そのもの・手触り・ドパ・390x590実寸。実機結果はユーザーの計測文面を受け取るまで未確認。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

計測入り公開push（2026-12-22 10:44 JST、仕様版 SPEC-2026-12-22.1）。ユーザー決定2026-12-22 08:20「計測入りで今すぐ公開版へ出す」と09:20「自動プレイで通し計測も入れる」に基づき、未公開分をまとめて riomuse40-cmd/coinghost-athleworld の main へ My Dev Tools 経由でpushした。対象コミットは7分割（337b27a→040213a→76f1adc→9873069→f092d40→c70e071→a0f8fb1、最終head a0f8fb1b99821c49569558bf32f8e637bb10e918）。一括送信は容量超過（HTTP 413）のため依存順に分割し、新規モジュール8件・更新19件・旧AI画像b64削除3件。push後にリポジトリ全75ファイルのblob SHAがローカルと一致すること、app.db と deploy/.env が含まれていないことを照合した。render.yamlは直下のまま。セーブ削除・費用発生操作はしていない。

公開前確認: 型チェックPASS、run-checks.py quick PASS、core --category main（--no-cacheで実走57.3秒）PASS。核心回帰は main-pace-sim 内で新規150枚・1F1周基礎27枚一括付与・頭突き表示価格=支払い・まとめ買い見積=支払いを確認。自動通し計測の公開前ゲート: 経済・ペース・報酬間隔は高速シミュレーション（制作側実時間14.0秒でゲーム内5.19時間を通し、頂上到達・詰まりなし・報酬間隔最大14.2秒）、FPS・描画間隔・入力反映は画面（1階工房・1階/4階/6階アスレ・頂上）×画質（普通・パフォーマンス・現在設定）の等速見本画面サンプルで測り、レポートはゲーム内時間と実時間を分けて出す。実機の壁時計は高速進行＋見本画面で数分程度に収まる設計（4.31時間を実時間で待たせない）。公開版ビルド（deploy/build.ts）もローカルで成功し、配信JSに「動作を計測する」「自動で通し計測する」が含まれることを確認した。

公開版確認（2026-12-22 10:45〜10:47 JST実物）: https://coinghost-athleworld.onrender.com/healthz 200（{"ok":true}）、トップ200、配信JSは index-at1d8e96.js（旧、計測文字列なし）から index-7y79e61f.js（2,104,821バイト）へ切り替わり、「動作を計測する」「自動で通し計測する」「777=600倍・★★★50倍・◆◆◆10倍・●▲■✦4倍・空白10%」の文字列が配信JSに含まれることを確認。スロット配当表示と精算は同じ配当表（slot-logic.ts の SLOT_SYMBOLS、空白10%）から出るため一致する。1分後の再確認でも healthz 200・トップ200・同じ配信JSで安定。未確認: Intel N100実機のFPS・入力遅延・手触り・ドパはユーザーの計測文面を受け取るまで未確認。シミュレーションや公開反映で実機を証明したことにしない。

統合スライス3件（2026-12-22 11:00 JST、仕様版 SPEC-2026-12-22.1、統合順メイン→カート→決闘、公開pushなし）。各スライス後に核心回帰（SIM_ONLY=core: 新規150枚・1F1周基礎27枚一括付与・表示=付与／SIM_ONLY=price: 頭突き表示価格=支払い・まとめ買い見積=支払い）を実走し全てALL PASS。390幅・普通設定で試し跳びの庭・星屑グランプリ入口（TAゴースト説明表示）・決闘ロビーを実画面確認し横はみ出し0。未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

スライス1 メイン（main-trial-garden-2026-12-22、sim/trial-garden-sim.ts新設、本体コード変更なし）: 全52武器を庭内で試用し全て発射・振り成立、支払い0枚・所持変化なし・強化は庭内拒否。退出4経路（工房復帰・1ステージ復帰・テレポート・コース入場）すべてで元の装備へ戻り庭外試用不可。試用切替の巡回で全52種に到達。run-checks.py core --category main PASS。

| 項目 | 結果 |
|---|---|
| 試用可能武器 | 52/52（発射・振り成立52/52） |
| 支払い・所持変化 | 0枚・なし（全武器） |
| 退出時復帰 | 4経路すべて元の装備、庭外試用不可 |
| 巡回到達 | 52/52 |

スライス2 カート（kart-ghost-ranking-2026-12-22、sim/kart-ghost-sim.ts新設、ゴースト置換判定を race.ts の taBestUpdate へ切り出し race-ui が使用。挙動は従来どおり）: 実走TA遅い139.7秒・速い130.5秒で、初完走記録→自己ベスト更新で置換→遅い走行・同タイム・時間切れDNFでは上書きなし、初回DNFは記録なし。ゴースト再生は単調、順位表示は実順位と一致、差表示は遅れ-2.05秒・先行+1.95秒（2秒差の再現）。サーバー順位は速い順・更新時のみ置換・順位=1+より速い人数。型チェックPASS、run-checks.py core --category kart PASS。

| 項目 | 結果 |
|---|---|
| TA実走（遅い/速い） | 139.7秒 / 130.5秒（サンプル1399/1307） |
| 置換条件 | 厳密に速い完走のみ。遅い・同タイム・DNFは上書きなし |
| 順位表示 | 実順位と一致、差表示の符号・大きさ再現 |
| 時間切れ | 記録なし（放置181.8秒DNF） |

スライス3 決闘（duel-team-ffa-2026-12-22、sim/duel-team-sim.ts新設、本体コード変更なし）: チーム戦1対1（0-4敗北）・2対2（3-5敗北）・3対3（2-5敗北）・4対4（5-4勝利、報酬16,000枚）・FFA（首位機械5KOで敗北）が無入力で決着し、勝者表示=精算・二重付与0・レート1500不変・集いの広間へ復帰。勝利精算は全形式で一括16,000枚1回のみ。人数構成は1v1〜4v4・FFA8人で正しい。run-checks.py core --category duel PASS。

| 形式 | 無入力結果 | 報酬 | レート |
|---|---|---|---|
| チーム戦1対1 | 0-4 敗北 | 0枚 | 1500不変 |
| チーム戦2対2 | 3-5 敗北 | 0枚 | 1500不変 |
| チーム戦3対3 | 2-5 敗北 | 0枚 | 1500不変 |
| チーム戦4対4 | 5-4 勝利 | 16,000枚 | 1500不変 |
| FFA | 首位機械5KO 敗北 | 0枚 | 1500不変 |

スライス1 メイン短画面（short590-2026-12-22、仕様版 SPEC-2026-12-22.1、sim/short590-sim.ts新設、短画面CSS1件最小是正）: 390x590でタイトル・試し跳びの庭HUD・レース入口/レース中ボタン・決闘ロビー・ギャンブルホール・遊び広場の操作要素を、出荷済み短画面CSS（theme.css max-height:640px/860px帯）と出荷済みクラス文字列から矩形モデル化し、重なり0・横はみ出し0をassert。入口→開始→終了→もう1回の導線は出荷済みソースの配線でassert。モデルで見つけた被り1件を是正: 短画面のまとめ買い欄 bottom 9.75rem（156px）は縮小後タッチキー群（高さ約171px）の上端より下で攻撃キーの上端に被っていたため10.75rem（172px）へ上げ、欄下端418px・キー上端419pxで被り0。これはレイアウトモデルによる実証で、390x590実寸の実機確認ではない。

| 面 | 要素数 | 重なり | 横はみ出し | 最初の画面内 |
|---|---|---|---|---|
| タイトル | 18 | 0 | 0 | 開始下端268px・入口下端332px |
| 試し跳びの庭HUD | 18 | 0 | 0 | 案内欄幅203px・目標文3行頭打ち |
| レース入口 | 6 | 0 | 0 | モード札下端267px |
| レース中ボタン | 2 | 0 | 0 | 下端288/336px |
| 決闘ロビー | 10 | 0 | 0 | 送り欄高291px |
| ギャンブルホール | 7 | 0 | 0 | 最初の台下端343px |
| 遊び広場 | 20 | 0 | 0 | 最初の入口下端106px |

核心回帰: SIM_ONLY=core 新規150枚・1F周回基礎27枚・1F1周+27枚一括付与 ALL PASS、SIM_ONLY=price 表示価格=支払い・まとめ買い見積=支払い ALL PASS。検証: `bun sim/short590-sim.ts` ALL PASS（FAIL時は終了コード1を確認済み）、run-checks.py core --category main --changed sim/short590-sim.ts client/src/theme.css PASS。未確認: 390x590実寸・実機FPS・手触り・ドパ。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

スライス2 カートカメラ（kart-camera-2026-12-22、仕様版 SPEC-2026-12-22.1、sim/kart-camera-sim.ts新設、3Dカメラ1件最小是正）: 出荷済みレース物理を一定速度（レーシングライン追従）と急旋回（全切り替え＋ドリフト）で30/60fps駆動し、自車画面位置を2D描画式と3Dカメラ複製（後方1220・前方10狙い・横0.98・固定画角、390x590）で測った。急旋回で見つけた欠陥1件を是正: コースが折り返す場所で1220後方の点が自車に重なり深さ約0になって自車が画面端の外へ跳んでいた（3Dずれ最大15,749px）ため、カメラと自車の水平距離18未満では接線後方18に座らせる最小距離ガードを race3d.ts に追加。通常の深さは27以上で通常の構図には触れない。是正後は急旋回でも3Dずれ最大72.1px（60fps）・41.7px（30fps）。背景座標（太陽・星・雲・山並み2層・塔）は1歩最大0.11pxで周回跨ぎも同帯、全5コース切替直後は同じ初期状態（bgOffset=0）で跳ばない。直ドリ対策・ハンドルアシストは入れていない。

| 条件 | 2Dずれ最大 | 3Dずれ最大 | 3Dずれ平均 | 深さ最小 | 遅れ最大 | 背景1歩最大 |
|---|---|---|---|---|---|---|
| 一定速度60fps | 11.2px | 49.8px | 7.4px | 27.0 | 0.065 | 0.06px |
| 一定速度30fps | 11.1px | 48.6px | 7.3px | 27.1 | 0.062 | 0.11px |
| 急旋回60fps | 23.5px | 72.1px | 13.5px | 20.2 | 0.178 | 0.05px |
| 急旋回30fps | 21.5px | 41.7px | 12.6px | 19.7 | 0.156 | 0.11px |

カメラ追従90%到達は30/60fpsとも0.233秒。周回跨ぎの座標移動は全5コース2.54（通常1歩と同値）。核心回帰: SIM_ONLY=core 新規150枚・1F周回基礎27枚・一括付与 ALL PASS、SIM_ONLY=price 表示価格=支払い・まとめ買い見積=支払い ALL PASS。検証: `bun sim/kart-camera-sim.ts` ALL PASS（是正前はFAIL・終了コード1を確認）、型チェックPASS、run-checks.py core --category kart --changed sim/kart-camera-sim.ts client/src/race3d.ts PASS。未確認: 実機FPS・手触り・ドパ・390x590実寸。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

スライス3 決闘オンライン（duel-online-team-2026-12-22、仕様版 SPEC-2026-12-22.1、sim/duel-online-team-sim.ts新設、本体コード変更なし）: オンラインのチーム戦1対1〜4対4とFFAを、サーバーのハートビート応答と同じ形（applyPvpState）で駆動し、募集・定員・開始条件（満員即開始／少人数は20秒募集後開始／相手なしでは開始しない）・勝者表示=精算・イベント再送でも二重付与0・通常戦/カジュアルでレート1500不変・集いの広間復帰をassert。満員時はロビーへ戻されることも確認。サーバー側の定員（FFA8・チーム人数×2・1対1は2）・チーム振り分け均衡・形式受付（team1〜4/ffa）・レート精算がレート戦経路のみであることは出荷済み actions ソースでassert。これは実2台オンラインの確認ではない。

| 形式 | 開始条件 | 表示 | 報酬 | レート |
|---|---|---|---|---|
| チーム戦1対1 | 満員即開始 | 勝利！ | 16,200枚 | 1500不変 |
| チーム戦2対2 | 20秒募集後開始 | 勝利！ | 16,120枚 | 1500不変 |
| チーム戦3対3 | 満員即開始 | 勝利！ | 16,120枚 | 1500不変 |
| チーム戦4対4 | 20秒募集後開始 | 勝利！ | 16,120枚 | 1500不変 |
| チーム戦敗北 | 満員即開始 | 敗北… | 0枚 | 1500不変 |
| FFA勝利 | 定員8・満員即開始 | 勝利！ | 16,200枚 | 1500不変 |
| FFA敗北 | 定員8・満員即開始 | 敗北… | 0枚 | 1500不変 |
| FFA少人数 | 20秒募集後開始 | 開始 | - | 1500不変 |

報酬は勝利16,000枚（2階クリア済み）＋自分のKO報酬（40枚×回数）。核心回帰: SIM_ONLY=core 新規150枚・1F周回基礎27枚・一括付与 ALL PASS、SIM_ONLY=price 表示価格=支払い・まとめ買い見積=支払い ALL PASS。検証: `bun sim/duel-online-team-sim.ts` ALL PASS、run-checks.py core --category duel --changed sim/duel-online-team-sim.ts PASS。未確認: 実2台オンライン・実機FPS・手触り・ドパ・390x590実寸。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

スライス メイン移行コード（transfer-code-2026-12-22、仕様版 SPEC-2026-12-22.1、sim/transfer-code-sim.ts新設、期限判定1件最小是正）: 出荷済み encodeSaveCode / decodeSaveCode で発行→取込を駆動し、進行・所持・技が一致し、名前・レート・財布は移行先のまま移らず（コードに名前・レート・財布の欄が無く、取込時は移行先アカウント名を刻む）、改変コードは上書きなしで拒否され、二重取込で二重付与0・既存セーブ不変であることをassert。外れていた項目1件を是正: 期限判定が無く何年前のコードでも取込できたため、発行から90日を過ぎたコードは作り直し案内つきで拒否する判定を savecode.ts に追加し、取込画面にも「コードは発行から90日まで使える」と明記した。発行時刻が無い・未来日付のコードも拒否する。セーブキー変更なし。

| 項目 | 結果 |
|---|---|
| 発行→取込（コイン987,654,321枚・クリア1〜3階・二段ジャンプ/ダッシュ・転生2回） | 進行・所持・技すべて一致 |
| 名前・レート・財布 | 移行先のまま（コードに欄なし） |
| 改変コード（本文1字違い・検査値違い・途中まで・別物・空） | 全て拒否・既存セーブ不変 |
| 期限切れ（発行91日） | 拒否・作り直し案内・既存セーブ不変 |
| 期限内（発行89日） | 取込できる |
| 二重取込 | 二重付与0・2回目も同じセーブ |
| 発行時の元セーブ | 不変 |
| 改行・空白まじり | 取込できる |

核心回帰: SIM_ONLY=core 新規150枚・1F周回基礎27枚・一括付与 ALL PASS、SIM_ONLY=price 表示価格=支払い・まとめ買い見積=支払い ALL PASS。検証: `bun sim/transfer-code-sim.ts` ALL PASS（是正前は期限切れ2件FAIL・終了コード1を確認）、型チェックPASS、run-checks.py core --category main --changed sim/transfer-code-sim.ts client/src/savecode.ts client/src/App.tsx PASS。未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作はしていない。

## 統合スライス4件（2026-12-22、SPEC-2026-12-22.1）

統合順メイン→カート→遊び・ギャンブル→決闘。各スライスは sim 新設・条件別PASS/FAIL（FAIL時終了コード1）で是正前FAILを実際に確認し、外れた項目だけ最小是正した。390幅・普通設定でタイトル／設定・星屑グランプリのガレージ・ギャンブルホール・決闘ロビーを実画面確認し、横はみ出し0・到達不能コントロール0（監査 mobile_layout overflow 0px、probe clipped/unreachable 空）。

### スライス1 メイン／アカウント・ログイン永続化（sim/main-account-sim.ts）

| 項目 | 計測 |
|---|---|
| 是正前FAIL（3件・終了コード1） | アカウント記録だけ消えて旧キーが残ると保存済みレート1720が1500へ・滑空自動OFFがONへ戻る／旧キー復元時に現在時刻を刻み古いローカル値がサーバーの新しい名前・設定を上書きし得る／ログイン採用時に意図して0にした刻印が再読込で現在時刻へ変わる |
| 最小是正（client/src/App.tsx） | 旧キー cg-glide-auto も併記保存、記録欠落時は cg-rating・cg-glide-auto から復元、現在時刻の刻印は新規アカウントだけに限定し復元済みの0刻印を保持 |
| 是正後 | 12項目ALL PASS。名前・レート1720・勝敗14/9・オンラインOFF・滑空自動OFF・刻印が保存→再読込で一致。記録欠落時も同一の狐・名前・設定・レートを復元。ログイン採用後も刻印0を維持し端末側の狐を退避保持。期限切れ／失効時は退避した端末側の狐へ戻り別狐のセーブ鏡像を消去、既存セーブ文書は不変。ログイン不可・認証経路なし・オフライン・認証確認が止まっても通常プレイ継続（止まるのは退避コピーのない狐の再ログイン必須状態のみ）。再ログイン採用でコイン二重付与0。サーバーは古い名前・設定の書き込みを拒否し保存済み値を返す |

核心回帰: SIM_ONLY=core 新規150枚・1F周回基礎27枚一括付与 ALL PASS、SIM_ONLY=price 表示価格=支払い・まとめ買い見積=支払い ALL PASS。検証: run-checks.py core --category main --changed sim/main-account-sim.ts client/src/App.tsx PASS。実アカウントでのログインはしていない。

### スライス2 カート／8人レース精算（sim/kart-online-race-sim.ts）

実態: 人間8人のリアルタイム対戦ではなく、自分＋機械7台の8人対戦（不足分は機械が埋めて即開始）＋タイムアタック記録・ランキング・ゴーストのオンライン登録。実2台オンラインは未確認。

| 項目 | 計測 |
|---|---|
| 是正前FAIL（1件・終了コード1） | 結果表示までの待ち時間中に再スタートすると古い結果が新しいレースへ重なって表示され得る（タイムアタック・グランプリ両方） |
| 最小是正（client/src/race-ui.tsx） | 結果表示タイマー発火時に現在のレースと一致しない場合は何もしない |
| 開始条件 | グリッド8台・機械7台・順位表8行・候補39体。1人開始でもカウントダウン208ステップ後に開始し募集待ちなし。タイムアタックは単独開始可、ライバルゴースト取得は4000msで打ち切り退避 |
| 順位と報酬 | 1〜8位すべてで完走順位・順位表の自分の行・報酬対象順位が一致。2階クリア時点の報酬は1位48,000枚・2位32,000枚・3位22,400枚・4位16,000枚・5位11,200枚・6位8,000枚・7位5,600枚・8位4,000枚（報酬表は1位12,000枚・8位1,000枚、5階クリア時1位384,000枚）。精算は1回だけ、0枚付与は無操作 |
| 時間切れ・途中退出 | 時間切れは報酬0・ベストとゴーストを上書きせず初回では記録を作らない（対象コース制限181.8秒）。途中退出は報酬・記録書き込みなし。結果画面のもう一度・ガレージ・広間へ戻る配線済み。サーバー登録は速い記録だけ置換し速すぎる記録・ラップ合計不一致を拒否 |

核心回帰: SIM_ONLY=core／price とも ALL PASS。検証: run-checks.py core --category kart --changed sim/kart-online-race-sim.ts client/src/race-ui.tsx PASS。直ドリ対策なし・ハンドルアシストなしを維持。

### スライス3 遊び・ギャンブル／オート・全ベット（sim/gamble-auto-sim.ts）

| 項目 | 計測 |
|---|---|
| 是正前FAIL（実FAIL2種・終了コード1） | オート継続タイマー7件が発火時にオート状態を再確認せず、待ち時間中に停止を押してももう1回賭ける／着席精算に二重精算防止の前提条件がなく呼び出し側依存 |
| 最小是正（client/src/gamble-hall-ui.tsx・client/src/gamble-ui.tsx） | メインスロットとサブ台6種のオート継続タイマーが発火時にオート継続中か再確認、精算は着席中の参加費がない場合は何もしない |
| 配当表 | 777=600倍・★★★50倍・◆◆◆10倍・他4倍・空白10%・強化なし。解析還元率95.78% |
| オート | 所持の10%ベットで120回転し停止指示で止まり所持は負にならない（最小約15,558.7枚・最終約66,415.2枚・配当あり13回）。固定100枚・所持150枚では2回目が拒否されオート自動停止。未ガードの継続タイマーは7件から0件 |
| 全ベット・精算 | 全ベット表示額=請求額（987,654枚全ベット後は0枚、5×10^400相当でも正確に0）。所持超過と101%入力は拒否され所持不変。777行は賭け金1,000枚に600,000枚付与され表示純増も同じ値から算出。パチンコは持ち玉がある間だけオート発射し玉切れで自動精算、精算除数5100が表示目安と付与計算で一致。全ベット着席して持ち点未使用で精算すると参加費がそのまま戻る |

核心回帰: SIM_ONLY=core／price とも ALL PASS。検証: run-checks.py core --category gamble --changed sim/gamble-auto-sim.ts client/src/gamble-hall-ui.tsx client/src/gamble-ui.tsx PASS。

### スライス4 決闘／銃の命中判定と軽い追尾（sim/duel-gun-sim.ts）

照準誤差は対象中心から一様±0.12rad、400試行／条件。命中率（追尾あり／なし）:

| 距離 | 対象速度0 | 対象速度250 | 対象速度450 |
|---:|---:|---:|---:|
| 200px | 100.0% / 100.0% | 100.0% / 100.0% | 71.5% / 57.0% |
| 350px | 100.0% / 100.0% | 81.5% / 52.8% | 25.5% / 0.0% |
| 500px | 100.0% / 100.0% | 78.3% / 29.8% | 11.8% / 0.0% |

| 項目 | 計測 |
|---|---|
| 必中にならない帯 | 速度450で動く対象は全距離95%以下。350px・速度250は追尾あり81.5%／なし52.8%で追尾は補助として効くが必中ではない。追尾総回転上限0.18rad・追尾速度0.7rad/s・照準補正最大0.085rad・補正対象円錐0.21rad。照準が0.6rad外れると補正も追尾も働かず、±0.5radの粗い照準では命中39%。実ゲームの350px・速度250条件は36/40回命中（90%） |
| 是正前FAIL（2件・終了コード1） | 爆風武器が柱の表面で爆発すると反対側に張り付いた敵へ壁越しに当たる（HP100→78）／オンライン被弾側判定で壁に当たって消えた遠隔弾でも身体の重なりだけで命中し得る |
| 最小是正（client/src/game.ts） | 壁で消えた弾を区別して直接命中から除外、爆風は8px間隔の視線判定を通し起点は着弾直前の位置、練習場・機械戦・オンライン被弾側へ同じ壁判定を適用 |
| 是正後 | 壁越し命中0。開けた場所の爆風命中は維持（敵HP100→78）。味方は撃ち抜けて無傷で後ろの敵だけHP100→93。既存 sim/duel-online-team-sim.ts も ALL PASS |

核心回帰: SIM_ONLY=core／price とも ALL PASS。検証: run-checks.py core --category duel --changed sim/duel-gun-sim.ts client/src/game.ts PASS（経済シミュレーション再実行含め58.577秒・終了コード0）。

未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン・Intel N100計測レポート待ち。シミュレーションで実機を証明したことにしない。公開pushなし。app.db・deploy/.envには触れていない。セーブ削除・費用発生操作・実アカウントでのログインはしていない。維持仕様（周回基礎27枚、影狐55%/800枚、祭壇3,000万×7/Lv、スロット強化なし600/50/10/4倍・空白10%、直ドリ対策なし、ハンドルアシストなし）は変更していない。

## 2026-12-22 スライス1 実機計測レポート是正（SPEC-2026-12-22.1）

是正前 `bun sim/main-device-report-sim.ts` は16件FAIL・終了コード1（表示間隔集計なし、登り上限240秒、見本72フレーム・カクつき指標なし・解像度調整不作動、普通4階描画命令718/フレーム、吹き出し配置探索の計数なし、パフォーマンス背景層合成あり）。実プレイヤー跳躍で唇から屋根へは是正前からPASS（唇上面1032→屋根1062の30px段差は通常跳躍で越えられる。詰まりは操縦側の跳躍条件 dh>45 が段差30pxで発火しないことが原因）。

| 項目 | 是正前 | 是正後 |
|---|---|---|
| 4階唇→屋根（操縦） | 跳ばず壁面で詰まり（実機240秒） | stepup経由点で跳躍、屋根到達 |
| 詰まり検知 | フェーズ上限240秒のみ | 無進捗6秒で回復跳躍、経由点25秒停滞で回復、登り上限90秒、回復上限5回 |
| 低FPS自動通し | 15/20fps相当で頂上未到達（sim） | 15/20/25fps・落ち込み混じり全て頂上到達（操縦刻み60Hz固定で表示落ちと分離） |
| 見本画面 | 切り離しcanvas・72フレーム・解像度調整なし | 実画面overlay表示・48フレーム・温め24〜60フレーム除外・解像度調整作動 |
| カクつき指標 | 平均のみ | 平均・1%低値・50/100ミリ秒超回数・最長停止と発生時刻（画面・画質別） |
| 普通4階描画命令 | 718/フレーム | 491/フレーム（トゲ歯幅22→44px、層余白縮小） |
| パフォーマンス合成層 | 背景+地形+動的の3層 | 背景層を地形層へ統合し2層 |
| 工房吹き出し配置探索 | 計数なし・24px刻み再探索 | 96px刻み、120フレームで4回 |
| 高速進行の譲り方 | 12ms束+表示同期待ち | 48ms束+タイマー譲り（実時間短縮、2分以内目安） |
| きれいMAX工房8.0fps | 初回描画が計測区間へ混入の疑い | 温めをキャッシュ安定まで延長し除外数を報告（画質は不変） |

検証: `bun sim/main-device-report-sim.ts` 全項目PASS・終了コード0。`bun sim/auto-playthrough-sim.ts` 全項目PASS（頂上到達・ゲーム内5.18時間）。核心回帰（新規150枚・1F周回基礎27枚一括付与65枚・表示価格=支払い120・まとめ買い見積=支払い）PASS。`run-checks.py core --category main` 全PASS。
未確認: Intel N100再計測数値（普通30FPS以上・パフォーマンス60FPS・きれいMAX工房の改善は実機再計測まで未確認）、手触り、ドパ、390x590実寸、実2台オンライン。

## 2026-12-22 スライス2 カート隠し技SJ・JA実証（SPEC-2026-12-22.1）

`sim/kart-techniques-sim.ts` 新設。是正前は手がかり表示19件でFAIL・終了コード1（技名と押す時刻の説明がHUD・カウントダウン・ガレージ説明・ドリフトボタンに明記され、タイミングゲージまで表示されていた）。技の条件・優位は是正前から仕様内。

| 項目 | 測定値 |
|---|---|
| SJ 窓内ドリフト開始 | 発動（速度2440→2758） |
| SJ 窓切れ／ハンドルなし／滑空中 | 全て不発 |
| SJ 単体優位（3秒距離） | +0.41% |
| JA 離れる直前押下 | 品質1.00、着地ブースト1.08秒 |
| JA 遅い押下（飛行55%以降） | 品質0.25 |
| JA なし着地 | ブーストなし |
| JA 遠方押下の先行入力 | 失効（不発） |
| JA 全体優位（3周・8回発動） | 120.13秒対122.90秒、2.25% |
| 手がかり表示 | 19件→0件（技名・時刻説明・タイミングゲージ除去、成果表示のみ残置） |

検証: `bun sim/kart-techniques-sim.ts` 全項目PASS・終了コード0。核心回帰PASS。`run-checks.py core --category kart` 全PASS。直ドリ対策・ハンドルアシストは入れていない。
未確認: 実機での手触り、ドパ、390x590実寸、実2台オンライン。

## 2026-12-22 スライス3 チートコード実証（SPEC-2026-12-22.1）

`sim/main-cheat-sim.ts` 新設。サーバーの `devCheat` を偽の保存先で直接呼び、是正前から全項目PASS（外れた項目なしのため是正なし）。

| 項目 | 結果 |
|---|---|
| 誤入力（確認・印付与・空） | 全て拒否、書き込み0、セーブ不変 |
| 正しいコードを3回再入力 | 付与なし、書き込み0 |
| 印付与1回 | 全階の印7、報酬刻印+10（1階は3→13） |
| 付与後にコード再入力 | 二重付与なし、書き込み総数1 |
| 通常進行への影響 | コイン150・発見[1]・技なし・欠片0のまま |
| コイン付与 | 正確に+1,000,000（150→1,000,150） |
| コード平文 | クライアント側に0件（サーバーの照合値のみ） |

検証: `bun sim/main-cheat-sim.ts` 全項目PASS・終了コード0。核心回帰PASS。`run-checks.py core --category main` 全PASS。
未確認: 公開版での実入力（再計測用push後の実物確認で扱う）、手触り、ドパ、390x590実寸、実2台オンライン。

## 2026-12-22 再計測用公開push（スライス1〜3完了後）

3スライス完了・型チェック（ビルド成功）・`run-checks.py quick` 全PASS・core（main/kart）全PASS・核心回帰全PASSを確認してから、riomuse40-cmd/coinghost-athleworld の main へ My Dev Tools 経由で変更10ファイルを分割コミットでpushした（app.db・deploy/.env は含まない）。push後、リポジトリ全75ファイルのblob SHAがローカルと一致することを照合した。

公開版実物確認（https://coinghost-athleworld.onrender.com）: 配信JSが index-7y79e61f.js から切り替わり（途中コミットの index-atbsqpq5.js を経て最終 index-002epy8d.js）、/healthz 200、トップ200。配信JS内に「動作を計測する」「自動で通し計測する」「1%低値」「カクつき50ミリ秒超」「最長停止」「見本画面を計測中」「画面記録の先頭から」を確認した。

未確認: Intel N100再計測数値（普通30FPS以上・パフォーマンス60FPS・きれいMAX工房・自動通しの実時間と頂上到達）、手触り、ドパ、390x590実寸、実2台オンライン。

## 2026-12-22 統合スライス1: 技取得ペース遅れの原因特定と是正（main-pace-cause-2026-12-22、SPEC-2026-12-22.1）

実機自動通し2回目（二段ジャンプ約54分・1階490周・総時間5時間11分）を制作側で再現し（二段54.2分・1階490周・最速6.03秒・総時間5.18時間・階別54/55/61/70/70/0分）、遅れ23.0分（モデル31.2分比）を数式モデルで帰属した。

| 帰属 | 分 | 根拠 |
|---|---:|---|
| 購入順（1手先読みの購入判断） | 14.8 | 旧前提の数式49.0分→3手先読み34.1分。1手先読みは報酬の刻印ばかり買う。まるもうけ袋・韋駄天の褒美は連続購入の列で初めて勝つ |
| 周回ペース（待ちが周回タイマー内に入り最速記録6.03秒） | 3.1 | 34.1分→普通前提（1周5.5秒・戻り込み6.5秒）31.0分。最速6.03→5.5秒で自分周回収入85,032→92,336枚/分、影狐収入27,224→29,847枚/分（刻印8・まるもうけ袋7・幸運4・影の鈴2・影狐5・影狐の速さ4の固定状態） |
| 移動・離散周回・端数などの残差 | 5.2 | 実通し54.2分−旧前提数式49.0分 |
| 合計 | 23.1 | モデル31.2分との差23.0分と端数範囲で一致 |

是正（価格・経済数値は不変、自動通しの操縦と判断だけ）: 待ちを周回タイマー内（1周約5.5秒まで）と戻り（タイマー外）に分割し、収入見込みの速度ボーナスを1周5.5秒で計算し、購入判断を3手先読みに変更。あわせて降下移動で足場を外したときに降下地点へ戻って降り直すよう直した（影狐の速さ購入前の45秒停滞と報酬間隔49.9秒が解消）。

是正前FAIL: `SIM_ONLY=cause bun sim/main-pace-sim.ts` 終了コード1（二段54.2分が25〜38分帯外、1階最速6.03秒が帯外）。是正後ALL PASS（終了コード0）: 二段ジャンプ34.7分・1階296周・最速5.03秒・階別35/37/43/46/49/0分・総時間3.51時間・詰まりなし頂上到達・報酬間隔最大21.4秒。壁キック取得後の本編使用場面は6階1周・25秒・購入0件でほぼ無し（数値で確認。技ゲートの物理必須は不変）。

未達の明記: 受け入れ条件「総時間約5時間帯」は未達（3.51時間）。購入判断を是正すると確定済み技価格列のままではどの合理的な購入順でも総時間は5時間を大きく下回る（数式: 3手先読み3.54時間・2手3.69時間・1手3.98時間）。約5時間帯と二段30分前後を両立させるには後半の技価格曲線など経済側の決定が必要で、確定済み価格列（壁キック29,750,000,000枚はユーザー確定）を予定作業で勝手に変えないため、未達として記録し親へ差し戻す。simの総時間チェックは回帰帯（3.25〜5.75時間）として「約5時間帯は未達」と明記した。

核心回帰: 新規150枚・1F周回基礎27枚一括付与・表示価格=支払い・まとめ買い見積=支払い 全PASS（main-pace core/price節）。run-checks core main 全PASS（137.4秒）。実画面: 監査390幅・横はみ出し0、塔入口で新規150枚・基礎27枚表示を確認。

未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。公開pushなし。

## 2026-12-22 統合スライス2: カート滑空優位の全体影響確定（kart-glide-whole-2026-12-22、SPEC-2026-12-22.1）

`sim/kart-glide-whole-sim.ts`新設。全5コース×2操縦（ドリフト・初心者）×4構成（標準／星冠カイトのみ／最速滑空組合せ／最速組合せ+標準カイト）を出荷レースエンジンで実走。滑空係数は標準1.0735・カイトのみ1.2180・最速組合せ1.4757（標準比+37.5%）。

| コース | 操縦 | 星冠カイトのみ全体優位 | 組合せ内カイト寄与 | 最速組合せ全体優位 | 標準カイトでも | 滑空時間割合 |
|---|---|---:|---:|---:|---:|---:|
| 星屑サーキット | ドリフト | +0.63% | +1.07% | +9.39% | +8.23% | 7.9% |
| 星屑サーキット | 初心者 | +1.48% | +0.37% | +7.54% | +7.15% | 7.1% |
| 翡翠渓谷 | ドリフト | +1.42% | +2.08% | +13.15% | +10.85% | 11.9% |
| 翡翠渓谷 | 初心者 | +1.06% | +1.59% | +6.61% | +4.94% | 10.3% |
| 蒼氷峠 | ドリフト | +0.82% | +1.17% | +20.10% | +18.71% | 9.6% |
| 蒼氷峠 | 初心者 | +2.13% | +2.75% | +7.38% | +4.51% | 7.9% |
| 夕焼け港町 | ドリフト | +0.92% | +1.40% | +6.83% | +5.36% | 10.0% |
| 夕焼け港町 | 初心者 | +1.09% | +0.39% | +5.56% | +5.15% | 9.5% |
| 星冠山岳 | ドリフト | +1.49% | +3.76% | +12.77% | +8.68% | 16.1% |
| 星冠山岳 | 初心者 | +1.00% | +1.67% | +6.76% | +5.00% | 13.2% |

判定: 滑空（カイト）優位のレース全体影響は全5コース・両操縦で最大+3.76%と10%以内。是正不要のため関係コードは変更していない（是正前FAILなし。外れた項目が無いため最小是正もなし）。最速組合せ全体が10%を超える3コース（ドリフト操縦の翡翠渓谷・蒼氷峠・星冠山岳）は、標準カイトに戻しても+10.85%/+18.71%/+8.68%残るため超過分はキャラ・タイヤ起因であり、カイト数値の是正では直らない。sim ALL PASS（終了コード0）、核心回帰全PASS、run-checks core kart 全PASS。実画面: 監査390幅・横はみ出し0。

未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。公開pushなし。

## 2026-12-22 統合スライス3: 計測温め除外の文言条件是正（duel-warmup-note-2026-12-22、SPEC-2026-12-22.1）

`sim/duel-warmup-sim.ts`新設。是正前FAIL 6件（終了コード1）を確認: 61フレーム以上の行は先頭30フレームを除外していたが除外数が行データにも文面にも無く、60フレーム以下の行は除外0なのに脚注が「各画面の先頭30フレームは温めとして除外」と断定し、最長停止の時刻は温め除外後の経過なのに「画面記録の先頭から」「見本開始から」と表記していた。

是正（`client/src/game.ts`）: 計測行に除外フレーム数を持たせ、各行に「除外した温めNフレーム」を明記（61フレーム以上は30、60以下は0）。脚注を条件どおりの文面にし、見出しフレーム数が除外分を含むことを明記。最長停止の時刻表記を「温め終了から」に統一（直近60秒レポートと自動通し見本画面の両方）。あわせてperf-patrol-simの計測期待値を温め除外後の統計（平均毎秒15.3回・中央値65.5ミリ秒・95%値96.6・99%値99.3）に合わせた。同simのspike teeth 1件FAILは今回変更と無関係の既存FAILとして残す。

是正後: duel-warmup-sim ALL PASS（終了コード0）。見出し140フレーム=行合計110+除外30で照合。核心回帰全PASS。実画面: 監査390幅・横はみ出し0。

未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。公開pushなし。

## 2026-12-22 統合スライス: 普通4階とパフォーマンスの実機FPS是正（main-perf-4f-2026-12-22、SPEC-2026-12-22.1）

実機レポート3回目（普通25.4〜34.6fps・パフォーマンス41.6〜49.5fps・きれいMAX約1fps、更新と描画は平均4〜8ms）を受け、支配要因を合成ピクセル量で数値化した（1920x1080・弱いCPU前提、動的キャンバス+背景層+地形層の裏面ピクセル合計）。

| 画質・画面 | 是正前合計 | 是正後合計 | 内訳（是正後） | 描画呼出 |
|---|---:|---:|---|---:|
| 普通 1階 | 3.14MP | 2.35MP | 動的0.88+背景0.69+地形0.78 | 370 |
| 普通 4階 | 3.14MP | 2.35MP | 同上 | 420 |
| 普通 6階 | 3.14MP | 2.35MP | 同上 | 217 |
| パフォーマンス 1階 | 1.01MP | 0.75MP | 動的0.42+地形0.33 | 148 |
| パフォーマンス 4階 | 1.01MP | 0.75MP | 同上 | 305 |
| パフォーマンス 6階 | 1.01MP | 0.75MP | 同上 | 192 |

是正: 静的レイヤーの余白を縮小（背景88/40→48/24、地形176/104→96/64）し、静的レイヤーの描画解像度を普通・軽量0.85倍／パフォーマンス0.8倍に下げた（動的キャンバスとDOM表示は不変。きれい（自動）・きれいMAXは下げていない）。合成量は普通−25%・パフォーマンス−26%。描画呼出は4階が最多でも1階の1.14倍（普通）で、画面ごとの支配要因は描画呼出ではなく合成ピクセル量と特定。

見本計測の時間上限: 1画面6秒で打ち切り、行に「時間上限で打ち切り」を明記。1fps端末の仮想時計で、きれいMAX見本5画面が401秒→40秒（各画面4フレーム測定）になった。遅い端末では温めも短縮して測定フレームを確保する。

自動操縦の回復: 移動ステップの到達待ち上限45秒→14秒（最長の正直な歩行は約5ゲーム秒）。進めない移動の回復は51.2→17.0ゲーム秒。自動通しは詰まりなし頂上到達を維持（総時間3.50時間・報酬間隔最大21.4秒）。

是正前FAIL: `bun sim/main-perf-4f-sim.ts` 終了コード1・10件FAIL（合成ピクセル上限超過6件・見本上限なし2件・回復51.2秒・描画呼出比）。是正後ALL PASS。核心回帰全PASS、run-checks core main 全PASS、監査390幅・横はみ出し0、プローブで塔入口表示を確認。既存FAILだったperf-patrol-sim spike teethは、平坦描画にshed段（歯幅44）が追加された後の文字列検査の陳腐化で、今回変更とは無関係。検査を現行仕様（パフォーマンス66・shed44・他22）に合わせてALL PASS。

未確認: Intel N100実機FPSの最終判定（普通30FPS以上・パフォーマンス60FPS）・手触り・ドパ・390x590実寸。公開pushなし。次回まとめて公開し再計測を依頼する形。

## 案内削減・ミニマップ・巨大数文字（2026-12-22、SPEC-2026-12-22.1、main-guide-minimap-digits）

| 項目 | 是正前 | 是正後 |
|---|---|---|
| 能力入切表示 | 「入／切」一字 | 「ON／OFF」（例外はこの切替のみ） |
| 工房に戻るボタン | HUD・マップ下部に重複 | 削除。ミニマップ地点（工房・扉・東の野入口）から移動 |
| 右のマップ | 縦の階表示のみ | 地形ミニマップ（形・高低・分岐・現在地追従、静的層キャッシュ） |
| テレポート | クリア階の工房のみ | 到達済み工房・扉、クリア階の東の野入口。未到達は拒否 |
| 案内文（庭の目標） | 69字 | 17字 |
| 巨大数表記最長 | 17字（1,000不可思議無量大数無量大数） | 12字以内（1.2無量大数^1.07等） |
| 所持金文字下限 | 15px | 15px維持（表記短縮で縮小不要） |

是正前FAIL: `bun sim/main-guide-minimap-sim.ts` 終了コード1・8件FAIL。是正後ALL PASS（地形86件・種類5・地点23件、現在地追従+900px、未到達拒否3件・到達済み移動3件）。核心回帰（新規150枚・1F基礎27枚一括・表示価格=支払い・まとめ買い見積=支払い）PASS、run-checks core main PASS。

## 探索の複雑な構造（2026-12-22、SPEC-2026-12-22.1、main-exploration-complex）

| 項目 | 是正前 | 是正後 |
|---|---|---|
| 棚（1階東の野） | 11件・高さ7種・分岐なし | 32件・高さ16種・上下分岐あり |
| 隠し部屋 | なし（偽壁0） | 偽壁2枚＋石屋根の隠し部屋（各階） |
| 構造 | 地面＋棚＋バネの直線 | 上の棚の道／下の道、階段塔、渡し舟、帰り近道バネ、見晴らし台 |
| 報酬 | 隠しコイン中心 | 特殊報酬24件（各階3件・奥ほど上段） |
| 特殊報酬効果 | なし | 段1 全コイン+2%／段2 ダッシュ速度+4%／段3 全コイン+5%、転生後保持 |

新規セーブキー: `exploreRewards`（旧セーブは空配列で互換、転生後保持を明記）。是正前FAIL: `bun sim/main-exploration-complex-sim.ts` 終了コード1・20件FAIL。是正後ALL PASS（全8階構造・付与表示=付与・二重付与なし・効果1.07倍・転生保持3/3・旧セーブ互換）。既存 `sim/exploration-patrol-sim.ts` 全PASS（全地点到達・技ゲート両方向）。核心回帰PASS、run-checks core main PASS（141.7秒）。

## 滑空中のダッシュ強化（2026-12-22、SPEC-2026-12-22.1、main-glide-dash、補足13:53反映）

| 項目 | 是正前 | 是正後 |
|---|---|---|
| 滑空+ダッシュ最高速 | 1045px/s（庭計測） | 1180px/s |
| 1秒の距離（滑空のみ比） | 758px（滑空のみ758px） | 1005px（滑空のみ415px） |
| ダッシュ中の上入力 | 上昇0px（方向は開始時固定） | 上昇263px |
| ダッシュ中の下入力 | 下降1066px（入力なしと同等） | 下降397px（入力なし48px） |
| 急降下→上ダッシュ | 高度戻りあり | 頂1471→底725→戻り1295px |
| 繰り返し循環の純上昇 | 0px（上下操舵なし） | 42pxで頭打ち、後半の伸びなし |

上昇は急降下・巡航沈下の蓄え1:1で支払うため、繰り返しで技必須区間を迂回できない（借り上限を入れた版は6階煙突590を壁キックなしで越えたため不採用、蓄え支払いに戻して再検証）。滑空OFF・ダッシュOFF・滑空のみ・ダッシュのみ・技なしでは該当技が発動しない。是正前FAIL: `bun sim/main-glide-dash-sim.ts` 終了コード1（上下操舵・距離）。是正後ALL PASS。核心回帰PASS。

未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸。公開pushなし（次回まとめて）。

## 技価格・カート手触り・公開9種品質（2026-12-22、SPEC-2026-12-22.1）

### 技価格と総時間（main-tech-price-5h）

| 技 | 是正前 | 是正後 |
|---|---:|---:|
| 二段ジャンプ | 900,000枚 | 900,000枚 |
| 三段ジャンプ | 99,000,000枚 | 238,500,000枚 |
| ダッシュ | 715,000,000枚 | 1,705,000,000枚 |
| 滑空 | 6,000,000,000枚 | 14,400,000,000枚 |
| 壁キック | 29,750,000,000枚 | 71,400,000,000枚 |

| 項目 | 是正前 | 是正後 |
|---|---:|---:|
| 二段ジャンプ到達 | 33.8分 | 33.8分 |
| 頂上到達 | 3.50時間 | 5.17時間 |
| 階別所要分 | 34/37/43/46/49/0 | 34/59/72/71/75/0 |
| 報酬間隔最大 | 未確定 | 21.4秒（中央値6.5秒） |
| 壁キック取得後の6階 | 25秒・1周・購入0件 | 休み雲590からゴール900まで登る1周・購入0件、内部値は25秒超 |

6階煙突は西壁700、東壁900、ゴール棚900へ伸ばした。ゴール940案は屋根に近すぎて6階滑空通過と棚端着地がFAILしたため不採用。表示価格=支払い、まとめ買い見積=支払い、新規150枚、1階周回基礎27枚一括付与を含む核心回帰はPASS。`run-checks.py core --category main` は終了コード0（経済・導線・価格sim 277.4秒）。

### カートのドリフトとカメラ（kart-drift-feel）

| コース | 青/橙/紫充電（60fps） | カメラずれ最大（60fps） | カメラずれ最大（30fps） | 8人完走 |
|---|---|---:|---:|---|
| stardust | 0.90/2.15/3.92秒 | 72.1px（18.5%） | 41.7px（10.7%） | 自分完走・CPU7/7 |
| emerald | 0.90/2.13/3.90秒 | 54.9px（14.1%） | 45.6px（11.7%） | 自分完走・CPU7/7 |
| ice | 0.92/2.18/3.98秒 | 69.3px（17.8%） | 72.7px（18.6%） | 自分完走・CPU7/7 |
| port | 0.90/2.15/3.92秒 | 37.1px（9.5%） | 51.2px（13.1%） | 自分完走・CPU7/7 |
| summit | 0.90/2.17/3.93秒 | 62.5px（16.0%） | 64.4px（16.5%） | 自分完走・CPU7/7 |

充電時間の全コース最大/最小比は60fpsで段階1 1.019・段階2 1.023・段階3 1.021、30fpsで1.037・1.031・1.026。全て上限1.3以内。直線充電と曲線充電の比は全コース・両fpsで1.000。カメラ90%追従は30/60fpsとも233ms。コイン最高速度は1枚で1.01倍、10枚で1.10倍。隠し技の手がかり表示0件、操舵補助なし。帯外れがなかったためカート物理定数は変更していない。`sim/kart-drift-feel-sim.ts` と `run-checks.py core --category kart` は終了コード0。

### 遊び広場公開9種（play-public9-quality）

| 種 | 放置上限還元 | 負け際還元 | 引き分け還元 | 熟練得点/ライバル | 勝率差 |
|---|---:|---:|---:|---:|---:|
| 星屑防衛戦 | 0.008倍 | 0.848倍 | 0.980倍 | 1104/900点 | 87.1ポイント |
| 星屑ボス討伐 | 0.000倍 | 0.848倍 | 0.980倍 | 946/900点 | 60.1ポイント |
| 星屑剣戟アリーナ | 0.016倍 | 0.848倍 | 0.980倍 | 1414/900点 | 99.8ポイント |
| 星屑エアホッケー | 0.520倍 | 0.848倍 | 0.980倍 | 1262/850点 | 85.4ポイント |
| 星屑バッティング | 0.095倍 | 0.847倍 | 0.980倍 | 1114/800点 | 97.5ポイント |
| 星屑PK対決 | 0.000倍 | 0.848倍 | 0.980倍 | 1381/850点 | 99.9ポイント |
| 星屑ボクシング | 0.006倍 | 0.847倍 | 0.980倍 | 848/750点 | 74.3ポイント |
| 星屑釣り | 0.000倍 | 0.848倍 | 0.980倍 | 1030/900点 | 76.5ポイント |
| 星屑パット | 0.000倍 | 0.847倍 | 0.980倍 | 731/600点 | 86.3ポイント |

全9種で放置・負け・引き分けの期待値は参加費比0以下、操作あり/なし勝率差は最小でも60.1ポイント。入口→開始→勝敗→精算→もう1回の配線と精算表示額=付与額を確認した。黒字になる種と操作が効かない種がなかったため、入口から外した種はなく、精算も変更していない。`sim/play-public9-quality-sim.ts` と `run-checks.py core --category play` は終了コード0。

390幅の実画面では、タイトルから遊び広場、星屑グランプリ、塔へ入る入口を確認し、横はみ出し0。新規所持金150枚と二段ジャンプ90万枚表示も確認した。未確認: Intel N100実機FPS、手触り、ドパ、390x590実寸。公開pushなし（次回まとめて）。

### 滑空ゲート漏れの是正と最終検査（2026-12-22 追補）

fullチェック初回は壁キック将来性simで2件FAILした。二段・三段なし+爪最大で2階壁300px、三段なし+爪最大で3階壁450pxへ到達できていた。原因は滑空開始時の速度による貯えが翼の開き直しごとに再付与され、上昇勢いも貯えを消費せず残っていたこと。貯えは1回の空中滞在で1回だけ・上限60pxとし、滑空と滑空ダッシュの上昇は方向によらず登った高さで支払い、許容勢いは10px、巡航沈下の貯え率は0.85、貯えが空の滑空は110px/sで沈む形へ是正した。是正後の2階壁は最大高296px未満の探索結果（上限75px時点で最大296px・未到達、上限60pxでさらに低下）、3階壁は最大419px・未到達。5階滑空回廊はfinをx1326・帯580〜1040へ移し、技あり探索1.7秒到達、滑空なし・滑空OFFは最接近86pxで未到達、周回タイミングずらし6/7到達（7.5〜9.4秒）。滑空+ダッシュは最高速1180px/s・1005px/1秒、上入力上昇148px、下入力下降397px、急降下→上ダッシュで頂1471→底725→戻り1470px、繰り返し循環の後半の伸び-75px。

是正後の自動通しは二段33.8分・頂上5.13時間・階別34/59/72/70/72/0分・報酬間隔最大20.9秒（中央値6.5秒）・壁キック取得後6階25秒超・1周・購入0件（上表の5.17時間は滑空是正前の値）。最終fullチェック（再利用なし）は終了コード0：経済・導線・価格82.0秒、壁キック将来性616.3秒、技ゲート両方向749.0秒、合計1447.7秒。メインcoreも終了コード0。未確認: Intel N100実機FPS、手触り、ドパ、390x590実寸。公開pushなし（次回まとめて）。

### 転生後の保持物と2周目効率（main-rebirth-second-loop、2026-12-22 19:36 JST）

`sim/main-rebirth-second-loop-sim.ts` で是正前FAIL（終了コード1）を確認してから最小是正した。

| 項目 | 是正前 | 是正後 |
|---|---|---|
| 1周目（普通6.5秒周回・合理購入順の探索） | 頂上318.1分（5.30時間）・二段51.3分・階別51/75/66/71/54/0分・生涯収入96,549,548,061枚・購入155件 | 同左 |
| 転生で得る星の欠片 | 158個・全コイン32.60倍 | 18個・全コイン4.60倍 |
| 2周目最速（特典の買い方4戦略×区間省略/周回継続） | 頂上0.7分（技の記憶5種を全部買えて即終了） | 頂上42.8分（星の加護優先）・購入159件 |
| 転生直後の所持金 | 0枚 | 150枚（新規と同じ） |

是正は2点。星の欠片の収入換算の分母を400万から12億へ（技価格列の引き上げで1周の生涯収入が約965億枚になった規模に合わせた。表示文の「生涯コイン12億枚で欠片1個」も一致させた）。転生直後の所持金に新規と同じ150枚を加えた。転生画面の説明で印がリセット対象と書かれていた矛盾も「集めた印は残る」へ統一した。

転生ゲートは初回クリア前は開かず（獲得見込み0・実行不可・特典購入不可）、クリア後は開いて実行でき、転生後も開放済みのまま。保持物46項目（店の所有・効果、印、レース購入物、探索特殊報酬、祭壇Lv・奉納総額、武器・決闘強化・戦績、遊び広場とギャンブルの記録ほか）は全件保持され、初期化14項目（コイン・技・工房・刻印・影狐・紋章・最速記録・探索の周回分ほか）だけが初期化されることを照合した。星の欠片0/1/10/100個の倍率は1.00/1.20/3.00/21.00倍。収入を増やしても技価格（90万/2億3850万/17億500万/144億/714億枚）とまとめ買い見積は上がらない。2周目の戦略別頂上は技の記憶優先59.7分（区間省略）/50.0分（周回継続）、星の加護優先42.8分、商いの記憶優先44.4分、特典購入なし69.2分で、すべて1周目より速く5分即終了ではない。核心回帰（新規150枚・1階周回基礎27枚一括付与・表示価格=支払い・まとめ買い見積=支払い）と `run-checks.py core --category main` は終了コード0。未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸。公開pushなし。

### カートオンライン切断時の精算一回性（kart-online-disconnect、2026-12-22 19:36 JST）

本体変更なしで実証のみ。`sim/kart-online-disconnect-sim.ts` は全5コースで、開始前1人・走行中2人（25秒/55秒）・完走直後1人の停止を再現し、残りが完走して結果へ進むこと、未完走の停止者が完走者より下位になること、結果を再計算・再通知しても順位と報酬が変わらないことを測った。

| コース | 結果確定 | 自分の順位 | 完走者 | 報酬（クリア2階換算） |
|---|---:|---:|---:|---:|
| stardust | 137.5秒 | 5位 | 5人 | 11,200枚 |
| emerald | 117.3秒 | 4位 | 5人 | 16,000枚 |
| ice | 106.5秒 | 5位 | 5人 | 11,200枚 |
| port | 102.9秒 | 4位 | 5人 | 16,000枚 |
| summit | 116.1秒 | 5位 | 5人 | 11,200枚 |

全5コースとも放置では機械7人が完走し自分は時間切れで報酬なし。重複した完走通知（同じタイム）と古い遅い通知ではTA記録は増えず巻き戻らず、速い記録だけが置換する。サーバー登録は1人1コース1行で、厳密に速い場合だけ置換する。報酬の請求ガードで重複精算でも報酬は増えない。直線充電と曲線充電の比は1.000、コイン最高速度は1枚+1%（10枚で1.10倍）、操舵補助と隠し技の手がかり表示はない。核心回帰と `run-checks.py core --category kart` は終了コード0。未確認: 実2台オンライン・Intel N100実機FPS・手触り・ドパ・390x590実寸。公開pushなし。

### ギャンブル後半セッションの勝ち目と停滞（gamble-late-session、2026-12-22 19:36 JST）

`sim/gamble-late-session-sim.ts` で全14台、所持金の0.1%/1%/10%/100%賭け、100回と1000回のセッション分布（各4000セッション、中央値・10%点・90%点・黒字割合・半減割合）を出した。サイド台の1回は着席1回分の精算倍率で、既存の台別測定（gamble-patrol-sim）の生成器をそのまま使い、連勝ボーナスも順に適用した。

還元率は全台100%以下: メインスロット95.8%、ルーレット93.0%、競馬94.5%、ホイール93.9%、スクラッチ94.0%、ビンゴ93.6%、ブラックジャック96.3%、星屑クラッシュ76.1%（着席内の賭け方込み。自動精算2倍の1回換算は95.40%）、ポーカー94.9%、ハイ＆ロー95.7%、ダイス95.6%、ミニスロット95.4%、パチンコ93.1%、コイン落とし97.7%（是正後）。メインスロット見出し配当は777=600倍・★★★50倍・◆◆◆10倍・他4倍・空白10%で不変、表示配当=精算、強化なし。オート放置と全ベットの期待値は全台で負。

是正前FAILはコイン落としのみ: 100回セッション黒字割合が1%賭け・10%賭けとも0.0%で、勝ち目がほぼ消えていた。金のコインを220点・出現約7%から450点・出現約3.5%へ変えて平均得点を保ったまま振れ幅を広げたところ、還元率94.5%→97.7%、100回黒字割合は1%賭け3.0%・10%賭け2.7%になった。表示文（金のコイン450点）も精算と一致させた。

100回セッション黒字割合（1%賭け）はメインスロット26.1%が最も高く、他台は0.2〜18.4%。メインスロット100回・1%賭けは中央0.749倍・10%点0.487・90%点1.434・半減11.8%、1000回・0.1%賭けは中央0.875倍・黒字25.7%。後半の回復は、5階の工房（刻印・袋Lv10、幸運Lv10、影狐各階10体、最速6.5秒）の明示した状態で周回635,732,797枚/分＋影狐89,256,923枚/分＝724,989,720枚/分となり、壁キック価格714億枚の半分の不足は49.2分、全額は98.5分で戻る。核心回帰と `run-checks.py core --category gamble` は終了コード0。390幅・普通設定の実画面でギャンブルホールの横はみ出し0と見出し配当表示を確認した。未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸。公開pushなし。

## 2026-12-22 転生3〜5周目の効率逓増と即終了防止（main-rebirth-late-lives、未push）

仕様版 SPEC-2026-12-22.1。合理購入順の自動通し（周回6.5秒モデル）を5周目まで続け、周回ごとに特典の買い方4通り（星の加護優先／技の記憶優先／商いの記憶優先／新規購入なし、技所持時は区間省略と周回継続の両方）を測って最速を次周回へ引き継いだ。条件別simは `sim/main-rebirth-late-lives-sim.ts`。

| 周回 | 累計欠片 | 倍率 | 二段区間 | 頂上 | 購入 | 獲得欠片 | 特典 |
|---|---|---|---|---|---|---|---|
| 1周目 | 0個 | 1.00倍 | 51.3分 | 318.1分 | 155件 | 18個 | なし |
| 2周目 | 18個 | 4.60倍 | 4.5分 | 42.8分 | 159件 | 19個 | 星の加護3・はじめの支度・影狐の記憶2 |
| 3周目 | 37個 | 8.40倍 | 1.9分 | 19.8分 | 159件 | 18個 | 上記+商いの記憶3 |
| 4周目 | 55個 | 12.00倍 | 1.2分 | 12.6分 | 159件 | 18個 | 星の加護4へ |
| 5周目 | 73個 | 15.60倍 | 0.9分 | 9.1分 | 158件 | 18個 | 影狐の記憶4へ |

各周回とも前周回より速く、5分以内の即終了はなかった。ただし欠片を一切使わず貯める経路では、4周目開始時に所持54個で技の記憶5種（合計51個）を全部買え、頂上0.7分の即終了になった（是正前FAIL）。最小是正として技の記憶の価格を二段3→5個、三段6→10個、ダッシュ10→18個、滑空14→28個、壁キック18→40個（合計51→101個）へ上げた。既存セーブの所持欠片と購入済み特典は取り上げていない。貯蓄経路は2周目69.2分→3周目38.9分→4周目27.1分で、5周目開始時の所持72個でも合計101個には届かず全部は買えない。欠片1個で全コイン+20%の加算式と生涯収入の平方根換算（分母12億）は維持。保持46項目・初期化14項目の全件照合PASS、核心回帰PASS（sim内1回）、run-checks core main exit0（バッチ最後に1回）。実機ペース・FPS・手触り・ドパは未確認。公開pushなし。

## 2026-12-22 祭壇・探索報酬・転生倍率の重ね掛け上限（main-altar-explore-stack、未push）

仕様版 SPEC-2026-12-22.1。定期バグ検査・領域A（経済・転生・巨大数・まとめ買い・積立）の1スライス。5周目の前提（累計欠片73個・転生倍率15.60倍、特典は星の加護4・影の記憶4・商いの記憶3・はじまりの財布、開始30,150枚）に星屑の祭壇Lv0/3/6/10と探索特殊報酬なし/半分（1〜4階の12件）/全部（24件）を重ね、合理購入順の自動通し（周回6.5秒モデル、beam幅140）を全12組み合わせで回した。条件別simは `sim/main-altar-explore-stack-sim.ts`。

是正前は祭壇（1+0.02Lv）と探索（全部で1.56倍）を掛け合わせていたため、祭壇Lv10・探索全部で合成46.73倍・頂上4.9分となり、開始5分以内の即終了になった（是正前FAIL、終了コード1を実確認）。最小是正として、どちらも「すべてのコイン+○%」の恒久上乗せ同士は足し合わせる合成（1+祭壇分+探索分）に変えた。既存セーブの祭壇Lvと探索報酬は取り上げていない。祭壇+2%/Lv、探索+2%/+5%、欠片1個で全コイン+20%の加算式は維持。

| 祭壇Lv | 探索 | 合成倍率 | 二段到達 | 頂上到達 | 購入 |
|---|---|---:|---:|---:|---:|
| Lv0 | なし | 24.96倍 | 0.9分 | 9.1分 | 158件 |
| Lv0 | 半分12件 | 31.95倍 | 0.7分 | 7.1分 | 158件 |
| Lv0 | 全部24件 | 38.94倍 | 0.6分 | 5.9分 | 158件 |
| Lv3 | なし | 26.46倍 | 0.8分 | 8.6分 | 158件 |
| Lv3 | 半分12件 | 33.45倍 | 0.7分 | 6.8分 | 158件 |
| Lv3 | 全部24件 | 40.44倍 | 0.6分 | 5.7分 | 158件 |
| Lv6 | なし | 27.96倍 | 0.8分 | 8.1分 | 158件 |
| Lv6 | 半分12件 | 34.94倍 | 0.6分 | 6.5分 | 158件 |
| Lv6 | 全部24件 | 41.93倍 | 0.5分 | 5.5分 | 158件 |
| Lv10 | なし | 29.95倍 | 0.8分 | 7.6分 | 158件 |
| Lv10 | 半分12件 | 36.94倍 | 0.6分 | 6.2分 | 158件 |
| Lv10 | 全部24件 | 43.93倍 | 0.5分 | 5.2分 | 158件 |

基準（祭壇Lv0・探索なし）は前スライス5周目（頂上9.1分・二段0.9分・購入158件）と一致。全12組み合わせで5分即終了にならず、重ねるほど単調に速くなる。収入増（祭壇・探索・欠片0/73/1000個の18条件）で技価格とまとめ買い見積（刻印・工房・影狐・影狐の速さ×10）は全一致で上がらない。保持46項目（祭壇Lv10・探索24件含む）は転生後も全件保持され、初期化14項目だけが初期化される。周回基礎27枚、影狐55%、技価格列（二段90万・三段2億3850万・ダッシュ17億500万・滑空144億・壁キック714億枚）、祭壇3,000万×7/Lv、スロット600/50/10/4倍・空白10%は不変。巨大数表記は代表15件一致（1万・1億・1兆・1京・1垓・1無量大数・1無量大数^2.00、9999.6万の繰り上がり含む）、走査174件で最長12文字、10^6800は無量大数^100。ジャックポット積立率はLv0で2.0%、単調増加し表示最大99.9999%で100%を超えない。仕様後退確認: 直ドリ対策・ハンドルアシスト・チー牛要素なし、チート1021021可・旧1021拒否（サーバー照合ハッシュ）、能力ON/OFF表示のみ許可済み例外。核心回帰（新規150枚・1階周回基礎27枚一括付与で周回中は所持不変・表示価格=支払い・まとめ買い見積=支払い）PASS、`run-checks.py core --category main --changed client/src/game.ts` 終了コード0。未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸・実プレイのペース。公開pushなし。

## 2026-12-22 衣装貼り付け感・画面ごちゃつき／カート完走順／ギャンブル黒字割合（main-clothes-clutter-screen・kart-finish-order・gamble-thin-win-share）

仕様版 SPEC-2026-12-22.1。ユーザー指示2026-12-22 20:19改善案5件の5番目を含む統合3件。条件別simは `sim/main-clothes-clutter-sim.ts`、`sim/kart-finish-order-sim.ts`、`sim/gamble-thin-win-share-sim.ts`。

衣装・画面: 代表3組合せ（無地=なし+なし、最大装備=星屑の輪+星冠の式服、技能付き装備=星屑の輪+桜のワンピース）×6動作（立つ・走る・跳ぶ・ダッシュ・滑空・壁キック）で、帽子最下端は目の上端-15.4より上（最大装備で-24.2〜-26.7）、衣装上端-3.6〜-4.2は目の下、裾17.6〜18.8は足裏32の手前で浮かず、傾きは-0.3〜0.09で体の変換の中で描かれる。集いの広間と工房1〜7階を390幅・普通設定で描画し、施設の札・ブロック札・案内の矩形重なりは全画面0組。画面中央（横35〜65%・縦35〜65%）の常設表示0件、HUD占有率は常設部品モデルで42.0%（上部378x44・施設ボタン378x40・情報欄242x120・地図112x144・タッチキー左右各170x180）。実画面（390幅）でも1階工房のブロック札同士とギャンブルホールの台表示に重なり・横はみ出しなし。是正不要だったため描画・価格・能力・所持・経済数値・技の物理条件は不変。跳躍合計上限+8%維持。

カート: 是正前FAILを実確認した。合成条件（100秒完走して止まった機械・105秒完走の自分・110秒完走して距離を伸ばした機械）で表示順位が距離順になり後着が1位、実レースでもiceコースで101.1秒完走者が100.7秒完走者より上に表示された（終了コード1）。最小是正として順位決定を完走時刻優先へ変えた（完走者は完走時刻の昇順、未完走者は完走者より下で距離順）。是正後は全5コースで表示順位=完走順、自分の表示順位=報酬順位（全コース8位・報酬4000枚で一致）、精算一回、全5コース機械7人完走+放置時間切れ、直ドリ対策・ハンドルアシスト・隠し技の手がかりなし、コイン最高速度+1%/枚維持。

ギャンブル: ルーレット・パチンコ・スクラッチの単回/10回/100回分布を出した（1%賭け、各20000セッション）。ルーレット赤は還元率95.0%・100回黒字30.7%、スクラッチは95.8%・26.4%で薄くない。パチンコだけ是正前FAIL（終了コード1）: 1着席が玉150発の集計で倍率の振れが小さく、還元率93.1%・100回黒字0.2%だった。見出し配当を変えず精算分母を5100→4950へ最小是正し、還元率96.1%（92〜97%帯、コイン落とし97.7%より下）・100回黒字4.4%、単回45.6%・10回30.7%になった。表示の精算目安も同じ4950で表示配当=精算。着席複利モデルでもパチンコは0.4%→6.8%。ルーレット・スクラッチの着席複利（30回転の着席を100回複利=3000回転相当）は0.4%/0.6%だが、1回=1勝負では上記のとおり薄くないため是正せず数値だけ残す。メインスロット強化なし・600/50/10/4倍・空白10%不変、オート放置・全ベット期待値正なし。

各スライス核心回帰（新規150枚・1F周回基礎27枚・表示価格=支払い・まとめ買い見積=支払い）PASS、run-checks core main/kart/gamble終了コード0、390幅実画面で横はみ出し0。未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸・実2台オンライン・貼り付け感の最終判定。

公開push（2026-12-22 21:42 JST）: 全体検査full再利用なし終了コード0（1476.2秒）の後、My Dev Tools経由で riomuse40-cmd/coinghost-athleworld main へ未push差分6ファイルをcommit 9e545faでpushし（app.db・deploy/.env除外）、全82ファイルのblob SHA一致を照合した。公開版は配信JSが index-002epy8d.js から index-30kc7h7p.js へ切り替わり、/healthz 200・トップ200、配信JS内に「動作を計測する」「自動で通し計測する」を確認した。実機再計測の数値は未確認。

最終監査の証拠照合の前倒し（2026-12-22 21:44 JST開始、仕様版SPEC-2026-12-22.1、改善案2）: sim/main-audit-evidence-sim.tsで全doneパケット64件を三点照合した。是正前FAIL（終了コード1）: DATA-PLANにパケットIDの記録がないもの47件、証拠に未解消の失敗条件が残るもの3件、合格記録の形式が拾えないもの2件（核心回帰PASSとrun-checks exit0の文字列記録で、照合側の判定を実形式へ合わせた）。証拠JSONの存在・仕様版一致・統合結果記入は64件全件一致していた。本体コードの挙動は変えていない。以下に全64件のIDをカテゴリ別に記録し、失敗条件3件は後続パケットでの解消を明記する。

- カート（証拠14件）: kart-camera-background-2026-12-22、kart-drift-feel-2026-12-22、kart-finish-order-2026-12-22、kart-garage-catalog-2026-12-22、kart-ghost-ranking-2026-12-22、kart-glide-advantage-2026-12-22、kart-glide-whole-2026-12-22、kart-hidden-techniques-2026-12-22、kart-online-disconnect-2026-12-22、kart-online-race-2026-12-22、kart-online-ta-2026-12-22、kart-seed-band-2026-12-22、kart-timeout-cpu-band-2026-12-21、race-sim-counter-note-2026-12-21
  未確認（証拠のunverified_manual集計10種）: 390x590 / 390x590実寸 / Intel N100実機FPS / オンラインTA実送信 / ドパ / 実2台オンライン / 実機FPS / 実機の手触り / 実画面完走・記録更新表示 / 手触り
- メイン（証拠30件）: main-4f5f-gate-lap-2026-12-21、main-account-login-2026-12-22、main-altar-explore-stack-2026-12-22、main-auto-playthrough-2026-12-22、main-cheat-code-2026-12-22、main-clothes-clutter-screen-2026-12-22、main-clothes-follow-2026-12-22、main-device-report-fix-2026-12-22、main-exploration-complex-2026-12-22、main-exploration-map-2026-12-22、main-fresh-1f-playthrough、main-full-pace-2026-12-22、main-glide-dash-2026-12-22、main-guide-minimap-digits-2026-12-22、main-offline-save-2026-12-22、main-pace-cause-2026-12-22、main-perf-4f-2026-12-22、main-perf-frame-budget-2026-12-22、main-real-device-verify-2026-12-22、main-rebirth-duel-unlock-2026-12-22、main-rebirth-late-lives-2026-12-22、main-rebirth-second-loop-2026-12-22、main-shop-unlock-2026-12-22、main-short590-entrances-2026-12-22、main-tech-price-5h-2026-12-22、main-technique-toggle-2026-12-22、main-transfer-code-2026-12-22、main-trial-garden-2026-12-22、main-ui-layout-2026-12-22、sim-counter-assertions-2026-12-21
  未確認（証拠のunverified_manual集計23種）: 390x590 / 390x590実寸 / DATA-PLAN.md追記の差分照合（監査指摘、最終監査前照合） / Intel N100 real-device numbers / Intel N100 real-device numbers (wall time, fps, input latency) / Intel N100再計測数値 / Intel N100実機FPS / Intel N100実機FPS最終判定 / dopa / payoff feel / exact 390x590 size / hand feel / ドパ / 公開版での実入力 / 実2台オンライン / 実プレイのペース / 実プレイヤー周回時間 / 実機FPS / 実機FPS・手触り・ドパ / 実機ペース / 実画面1F周回完走 / 手触り / 貼り付け感 / 貼り付け感最終判定
- 決闘（証拠9件）: duel-chat-emote-2026-12-22、duel-cpu-rating-respawn-2026-12-22、duel-gun-homing-2026-12-22、duel-online-team-ffa-2026-12-22、duel-rated-fallback-2026-12-22、duel-spectate-trade-2026-12-22、duel-team-ffa-2026-12-22、duel-warmup-note-2026-12-22、duel-weapon-catalog-2026-12-22
  未確認（証拠のunverified_manual集計6種）: 390x590実寸 / Intel N100実機FPS / ドパ / 実2台オンライン / 実機FPS / 手触り
- 遊び・ギャンブル（証拠11件）: gamble-auto-allin-2026-12-22、gamble-crash-rtp-2026-12-22、gamble-items48-2026-12-22、gamble-late-session-2026-12-22、gamble-side-tables-2026-12-22、gamble-slot-hitrate-2026-12-22、gamble-slot-rtp-2026-12-22、gamble-thin-win-share-2026-12-22、play-arena-pve-2026-12-22、play-public9-loop-2026-12-22、play-public9-quality-2026-12-22
  未確認（証拠のunverified_manual集計7種）: 390x590 / 390x590実寸 / Intel N100実機FPS / ドパ / 実2台オンライン / 実機FPS / 手触り
- duel-cpu-rating-respawn-2026-12-22 の失敗条件「武器総数34に対し出荷52種」は、duel-weapon-catalog-2026-12-22 で52種全件の価格表示・購入・切替を実証して後続で解消。
- main-glide-dash-2026-12-22 の失敗条件「自動通し総時間3.50時間帯」は、main-tech-price-5h-2026-12-22 と main-pace-cause-2026-12-22 の価格再確定で後続で解消（実プレイヤー所要時間は未確認のまま）。
- sim-counter-assertions-2026-12-21 の失敗条件「スロット還元率129.46%」は、gamble-slot-rtp-2026-12-22 と gamble-slot-hitrate-2026-12-22 で還元率94.22%・配当発生率9.71%へ是正して後続で解消。

ミニゲームとギャンブルの面白さ実入力再判定（2026-12-22、仕様版SPEC-2026-12-22.1、改善案3）: sim/play-fun-rejudge-sim.tsで公開9種を放置・下手・上手の3入力×各2000回（種固定、得点は出荷中の変換関数、ばらつきはplay.ts記載のセッションモデル標準偏差0.2、精算はplay-uiの上限どおり）で測った。放置は全種で期待値が正でなく（還元0.013〜0.523倍、勝率最大はエアホッケー放置上限4-5の13.9%）、上手は全種で勝ち目があり（勝率61.6〜100%、還元1.057〜1.809倍）、下手は全種で精算到達100%・放置より還元が高い（0.038〜0.343倍）。釣りとパットは放置だと精算自体が起きず還元0。ギャンブルはメインスロット還元率95.78%・配当発生率9.71%（解析値、600/50/10/4倍・空白10%不変）、星屑クラッシュ降り1.5〜5倍で93.78〜95.67%、サイド台13台93.0〜96.3%（記録証拠の再掲）。是正条件（放置で勝てる・上手でも勝ち目がない・精算に到達しない）に当たる台がないため本体変更なし。候補として記録: エアホッケーは静止マレットの上限還元0.523倍が下手2-5の0.130倍より高く、ボス討伐は上手勝率61.6%と9種で最も低く、下手還元は全般に薄い。実機のドパと勝ち感は未確認。

決闘とカートの実2台確認の準備（2026-12-22、仕様版SPEC-2026-12-22.1、改善案4）: sim/duel-kart-two-device-sim.tsで、出荷中のマイグレーションから組んだ実SQLiteへ出荷中のサーバーアクションを2主体（別ID・別秘密）で呼んだ。決闘レート戦は両側が互いを相手として認識し、射撃と被弾側報告で3撃破決着、勝ち/負け表示・レート1516（+16）/1484（-16）が両側で一致し、心拍を再送しても精算は一回だけだった。カートTAは両主体の登録（150秒/140秒）・遅い記録の非置換・速い記録135秒への置換と1位・順位表示の両視点一致を確認した。是正不要で本体変更なし。実2台の遅延・手触り・実機FPSは未確認のまま。

上記3スライスの全体検査full再利用なし終了コード0（1549.3秒）、390幅実画面で横はみ出し0。公開pushは次回まとめて行うため未push（sim3件とDATA-PLAN.md追記のみ、本体コード変更なし）。

ジャンプ時の構造物のずれ・UI見直し・普通設定の更新描画削減（2026-12-22 22:19 JST開始、仕様版SPEC-2026-12-22.1、実機再計測22:07と指摘22:08「ジャンプしたら構造物が動いて見える」・22:10「UIがだめ」）: 是正前FAIL（終了コード1）で3原因を特定した。1) 静的層の変形がlayerDpr格子（普通0.85倍・パフォーマンス0.8倍）に吸着し、動的側の端末画素格子とずれ最大0.59端末画素滑っていたため、吸着をdpr格子へ統一した（層の絵の解像度は不変）。2) 工房ギャラリーのカメラ座席が接地条件付きで、跳躍開始とF-200通過で目標が356世界画素跳んでいたため、着地まで保持する形にした。3) HUD占有率は実寸モデル37.5%（旧モデル42.0%）から、情報欄54vw/14.5rem・地図96x128・タッチキー縮小（各辺56px以上維持、文字不変）で32.4%へ下げ、中央常設0件を保った。普通設定コストは静的層余白BG40x28・T72x48と先読み上限8/4/40/16（再描画しきい値16/8/8/8で正、静止時再描画なしをsimで検査）と、毎フレームの印JSON文字列化を指紋計算へ替えて削減した。ヘッドレスJS計測は普通で更新0.376ms・描画JS0.497ms（ラスタ・合成は含まない）。きれい・きれいMAXの画質と解像度は不変。核心回帰PASS、core main終了コード0、全体検査full再利用なし終了コード0（1674.8秒、共通コード変更のため再実行）、390幅実画面で塔内HUDと横はみ出し0を確認。Intel N100実機FPS・ジャンプ時の見え方とUIの最終判定は再計測・実プレイまで未確認。公開pushなし（次回まとめて）。

## 2026-12-22 ステージ演出／エアホッケー・ボス／決闘通信（main-stage-dopa-effects・play-hockey-boss-balance・duel-pvp-netcode-smoothing）

仕様版 SPEC-2026-12-22.1。ユーザー指示2026-12-22 23:01・23:05・22:58（高画質側だけ派手な演出、軽量・パフォーマンスでは増やさない、4Kは常にきれいで解像度を落とさない、FPS数値のために品質や機能を削らずステージの面白さを増やす）、23:04（オンラインPVPの通信を速くし位置の跳びをなくす）、23:08（公開版を1日に何回か更新）を含む統合3件。各スライスで是正前に条件別simのFAIL（終了コード1）を実確認し、是正後ALL PASSと核心回帰PASS、関係カテゴリのrun-checks core（main/play/duel）終了コード0、390幅実画面（塔1階・遊び広場・ギャンブルホール・決闘ロビー）で横はみ出し0を確認した。全体検査fullは実行していない（検査は触った範囲だけ、ユーザー指示23:07）。

メイン（sim/main-stage-dopa-sim.ts）: 是正前は画質モード別の演出表がなく、4K表示でも軽量側の画素予算で解像度が落ち、各階の上の棚の道に発見要素がなかった（FAIL 20件）。報酬演出表 rewardSpectacle を新設し、購入・技取得・まとめ買い（buyFx経由）と周回報酬一括受取、スロット等の当たり（ギャンブルホールの星の数）で、普通・自動（間引き中でないとき）はコイン6・輪2・星8・揺れ3.5・持続0.9秒、きれいMAXと4K表示（軽量・パフォーマンス設定を除く）はコイン26・輪3・星30・揺れ5・持続1.1秒の追加演出を出す。軽量・パフォーマンス・間引き中の自動は追加0で現行どおり（購入の実粒子はパフォーマンス2・軽量3・普通20・きれいMAX76）。解像度は renderDprFor に集約し、4K級表示（物理3840x2160以上）は画質設定によらず端末画素そのままで描き、解像度ガバナも4Kでは働かない（4K表示の倍率は全モード1以上、きれいMAXは1.47。390幅・軽量は従来どおり0.6倍まで軽くできる）。ステージは各階（1〜8階）の東の野の上の棚の道に隠しコイン（中ほどの地上の隠しコインと同じ大きさ、技ゲートの東）を置き、立て札の文を具体化した。分岐・近道・発見要素は階ごとに最低1つ（上の棚の道・隠し部屋・帰り道の西向きバネ・見晴らし台）で、技ゲートの物理的必須性は不変。価格・報酬率は不変（周回基礎27枚・影狐55%・祭壇3,000万×7/Lv）。

遊び（sim/play-hockey-boss-sim.ts）: 是正前FAILはエアホッケー放置上限（静止マレット4-5・壁反射3回）還元0.523倍が下手（2-5）0.130倍より高く、ボス上手勝率61.6%だった。得点だけでは4得点の放置が2得点の下手を上回るため、敗北・引き分けの得点をマレットの移動量で割る形にした（移動なしで1/4、試合を遊べば全額。勝ち側の得点は不変で、静止でも5-4は1135点のまま）。放置上限は166点・還元0.054倍で下手0.130倍以下、上手1262点・勝率99.5%・還元1.695倍。ボスは撃破ボーナス200→260点で上手1018点・勝率74.0%・還元1.209倍、放置は0点のまま。公開9種すべての放置期待値は正でない（還元0.013〜0.108倍）。参加費・精算上限・メインスロット600/50/10/4倍・空白10%は不変。

決闘（sim/duel-pvp-netcode-sim.ts）: 是正前は送信90ms・時刻付き補間なし（FAIL 10件）。決闘中の位置送信を60msへ短縮し（3分試合で約2000回→約3000回）、サーバーが選手ごとの最終送信時刻（seenAt）を返すようにした。相手の表示は時刻付きスナップショットの補間（遅延バッファ90ms）＋短時間外挿（最大120ms）で描き、古い・重複した時刻の通知は破棄し、リスポーン等の瞬間移動だけ即時確定する。等速・反転・ジャンプの軌跡に遅延100/200/300msとジッタを入れた測定で、相手表示の最大跳びは全条件16.6px（通常1フレーム7.0pxの3倍=21.0px以下）、平均ずれ0.2〜0.5px、古い通知による逆戻り0件だった。レート±16・精算一回性・リスキル防止・敵赤▼/味方青●/自分金◆は不変。自分の操作は従来どおり即時反応（予測）で、サーバー確定とのずれは補間側で吸収する。

未確認: 実機ドパ・手触り・ジャンプ時の見え方・390x590実寸・4K実機表示・実2台オンラインの遅延と滑らかさ・Intel N100実機FPS。シミュレーション合格を実機証明にしない。全カテゴリ100点は名乗らない。

## 2026-12-22 23時台指示の統合4件（SPEC-2026-12-22.1）
- 地図: 実地形の相似縮小（preserveAspectRatio meet、地形高さ実寸、照合104件誤差0px）。最速ゴーストは影狐購入済み+記録ありのときだけ。1階の壁蹴り近道シャフト削除。
- 影狐収入は体数比例（表示=実付与）。価格は項目が売られる階の価格水準に固定し、所持金・発見階・他項目購入で上がらない（技価格表は従来どおり）。初回クリア報酬削除、開拓の札は自分のクリア報酬+3%/Lvへ変更（同セーブキー）。式モデル総時間は1.67時間に短縮（自動通し実測5.13時間・二段33.9分）、技価格は変更していない。
- 次階への扉6件を階段に置換（クリア前は進めない）。中間地点・誘導文削除、1階施設案内追加。未開放決闘は左上・タイトル・チャット定型文・地図に出さない。偽壁の向こうの隠し要素は越えるまで非表示。背景色は階境界で段階補間。ゴール掃引判定をsimで固定。
- カート: ドリフト入力はShift（とタッチボタン）だけに限定（↑/W/空白/Z/Xで入らない）。車体の向き応答を僅かに速く。直ドリ対策・ハンドルアシストなし維持、全5コース8台完走。
- 未確認: 実機FPS・手触り・ドパ・操作感・390x590実寸。

## 2026-12-23 統合3件＋未開放決闘非表示残件
- main-wallkick-remnant-cleanup-2026-12-22: 未使用kickShaft削除、壁キック看板・刻みは習得前非表示（静的層キーに習得状態追加）、技説明の各階近道文言削除。是正前sim FAIL5件(exit1)→ALL PASS。
- main-cheat-reload-feel-2026-12-22: チートは再読み込みせず付与後セーブをその場反映（位置・階不変）、付与量100倍（1億/100億/1兆枚、表示=付与）。是正前FAIL5件→ALL PASS。
- duel-floor-aim-2026-12-22: 決闘の段々足場(platform)をアスレと同じ貫通可に統一、CPU狙い誤差[0.24,0.19,0.11,0.055]・先読み低下で既定命中率モデル34%。是正前FAIL4件→ALL PASS。
- 未開放決闘非表示: 対戦/対戦アリーナは決闘と別機能（遊び広場の機械勝負）のため機能を残し勝負/勝負アリーナへ改名、オンライン画面の決闘タブも未開放で非表示。左上・タイトル・チャット・地図は既存ゲート確認。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台対戦。

## 2026-12-23 誘導削除・案内広場／地図工房のみ・探索洞窟／探索アイテム・転生非表示・壁キック全壁・鏡削除・庭開放（main-tutorial-guide-plaza・main-map-explore-cave・main-explore-item-rebirth-wall）

仕様版 SPEC-2026-12-22.1。ユーザー指示2026-12-22 23:46〜23:59・23:08・2026-12-23 00:06。各スライスで是正前sim FAIL（終了コード1）を実確認し、是正後ALL PASSと核心回帰PASS、run-checks core main終了コード0（114.3秒／110.8秒／118.7秒）、390幅実画面で塔1階・地図の横はみ出し0を確認した。

誘導削除と案内広場（sim/main-tutorial-guide-sim.ts）: 是正前は立て札44件・施設案内・タイトル誘導カードあり（FAIL6件）。全ての誘導立て札・施設案内・謎看板・タイトル誘導カードを削除し、1階東端（x=1500）に案内広場入口を追加した。案内広場は説明文でなく体験ボタンで星屑グランプリ・遊び広場・ギャンブルホールへ実際に入る形で、決闘は発見後・ショップは開放後・試し跳びの庭は星冠取得後だけ表示する（未開放機能は案内広場でも非表示）。

地図と探索（sim/main-map-explore-sim.ts）: 是正前は地図地点23件に扉・東の野入口が混ざり、探索地形は天井なし、左上情報欄に説明文が重なっていた（FAIL10件）。地図の移動は行ったことのある工房のみ8件にし、扉・探索入口への移動は拒否する。地図画面の東の野の棒表示と入口表示を削除した。探索地形は技ゲートの東に天井スラブ・垂れ壁・岩段・上段足場を6区間置いて入り組んだ洞窟形にし、1〜6階で天井7〜9・垂れ壁6・地面到達23400/23400・台座と帰り扉をsimで確認した。左上HUDの説明文と進捗バーを削除し1列にし、通知は下部中央へ移して重なりを解消した。

探索アイテム・転生・壁キック・鏡・庭（sim/main-explore-item-sim.ts）: 是正前は探索の技強化が全階ダッシュ+4%で、転生に触れる文が未開放でも出て、通常壁では壁キックが成立せず、未クリアでも試し跳びの庭に入れた（FAIL8件）。探索の技強化はその階で取れる身体強化だけに限定した（1階二段ジャンプ・2階三段ジャンプ・3階ダッシュ・4階滑空・5階と6階壁キック・7階滑空・8階壁キック、各+10%）。コイン強化は記念品+3%・見晴らし台+7%へ上げ、全24件で倍率1.80。未開放時に見える転生の文は全て削除・言い換えした。壁キックは高さ44以上の通常壁でも成立する（1階西壁で上昇速度を確認）。衣装の鏡を削除し、決闘の扉を元鏡の場所（1階西端x=140）へ移設した（未発見時は1階に出さない）。試し跳びの庭は星冠取得（塔1周クリア）後に開放し、全技複合コース・壁キック煙突・高空足場・巡回フェリー・両端バネを追加して地形75・バネ11へ大改造した。

未確認: Intel N100実機FPS・手触り・ドパ・分かりやすさ・390x590実寸・実2台オンライン。シミュレーション合格を実機証明にしない。全カテゴリ100点は名乗らない。

壁キック全壁化の補正（同日、全体検査fullで検出）: 全壁キックのままだと2階・3階・5階の技ゲートを壁キックと壁蹴りの爪最大で越えられ、探索洞窟の岩段と天井が6階探索煙突を塞いでいた。技ゲートの封印壁（コース・登り・探索の各ゲート壁と囲いの壁）だけは滑らかで蹴れず、それ以外の通常壁はどこでも蹴れる形にした。同じ壁面は着地か1.2秒経過まで再び蹴れないため、単独の壁を梯子にして登ることはできない（煙突の交互キックは従来どおり）。6階洞窟の煙突区間は天井を煙突の西で止め岩段を西へ移した。壁キック将来性simのゲート7件と探索煙突はALL PASSに戻った。

## 2026-12-23 統合4件（壁キック全壁・期間限定品・購入エモート・接続リトライ）

仕様版 SPEC-2026-12-22.1。ユーザー指示2026-12-22 23:55「壁キックはどこの壁でも」、2026-12-23 00:01〜00:06・00:41「期間限定はクリスマスから始める」。各スライスで是正前に条件別simのFAIL（終了コード1）を実確認し、是正後ALL PASSと核心回帰PASS（新規150枚・1F周回基礎27枚一括付与・表示価格=支払い・まとめ買い見積=支払い）。

壁キック（sim/main-wallkick-allwalls-sim.ts）: noKick例外を完全削除し、囲いの壁を含む塔本体の全壁面361面で蹴れることを物理で確認（埋没・頭上塞がり553面は触れないため除外、決闘場・練習場は別エリアで同じ物理経路）。技ゲートは張り出し（リップ）・天井・距離の形状で保ち、同じ壁面の再キック間隔1.2秒は維持。技なし・壁キックOFFでは蹴れない。

期間限定品（sim/main-seasonal-shop-sim.ts）: 聖夜（12/20〜26）・南瓜夜（10/25〜31）・新春（1/1〜7）・桜（3/25〜4/10）の各季節に服装・武器・ペット各1種（聖夜は帽子も）を固定価格（服装880万・武器2500万・ペット770万・帽子660万）で追加。期間外は未所持品の表示0件、所持品は通年使用可。価格は所持金・収入で上がらず表示=支払い、効果は既存帯内（武器DPS42〜78、既存上限222）。上位品として銀河の冠3億・星座の正装1.8億・星座のちび竜2.4億・銀河流星1.5億を追加。秘密アイテム条件から期間限定品を除外。

購入エモート（sim/main-emote-shop-sim.ts）: 8種（30万〜3000万枚）をショップのエモート棚で買えてストックし、Gキー選択盤には所持分だけが出る。発動は動きのみで吹き出し文字なし（通信マーカーは制御文字+品目IDのみ、遠隔画面でも同じ動きを再生）。旧セーブ（ownedEmotesなし）互換。

接続リトライ（sim/main-online-retry-sim.ts）: 原因経路は、公開サーバーの休止明けや回線切断で心拍リクエストが滞留すると、送信中ガードにより後続の再試行が全部止まって「接続できない」ままになること。是正は8秒タイムアウト、指数間隔（1・2・4・8・16・上限30秒）の自動再接続、HUDの接続状態表示（接続中／再接続まで秒数／オンライン人数）と「今すぐ再接続」ボタン。復帰で通常表示に戻る。

未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。シミュレーション合格を実機証明にしない。全カテゴリ100点は名乗らない。

既知リーク（2026-12-23）: 5F滑空回廊は三段跳び＋壁キックで滑空なし到達できる。フィン深化（下端340）は滑空周回のタイミング帯が2/7まで落ちたため不採用とし、形状再設計は main-floor-variety パケットで扱う。techgate-sim にはリーク記録として明記した。

## 2026-12-23 統合3件（全階アスレ単調是正＋5F滑空リーク封印／月夜の配達便／低画質モーション削減と手触り演出）

仕様版 SPEC-2026-12-22.1。ユーザー指示2026-12-22 23:37〜23:40・2026-12-23 00:06・00:34。各スライスで是正前に条件別simのFAIL（終了コード1）を実確認した。

全階アスレ（sim/main-floor-variety-sim.ts、是正前9件FAIL→ALL PASS）: 1F横向きばね（820,360→東上）、2F往復する雲の渡し（1120,560、横160往復）、3F氷棚西端の横向きばね（1120,570→東上）、4F上下に揺れる棚（1080、600〜760）、6F雲の上の横向きばね（1080,680→東上）を追加し、5F滑空フィン・7Fばね連鎖と合わせて全7階の固有要素の組み合わせが互いに違うことをsimで確認した。追加地形はいずれも技ゲートの先に置き、技の代わりにならない。

5F滑空リーク封印（sim/techgate-sim.ts）: 「滑空なし／滑空OFF未到達・最接近40px以上・最大装備」条件を弱体化せず復活させ、是正前は滑空なし・OFFとも到達して2件FAIL（終了コード1）を実確認した。形状は、フィン下端400・東柱1520・棘付き張り出しをフィン東（1348、630/450）と柱西（1456、720/540）に互い違いに置く狭い煙突＋着地900で、壁キックは例外なく全壁面で可能なまま（蹴れない壁・noKickは戻していない）。滑空なしbeam探索は未到達・最接近201px。滑空周回のタイミング帯は7条件中5条件到達・比1.21で、6条件以上に届いていない。自動通しは滑空開始の断続入力と蛇行目標の調整で頂上到達・総時間5.30時間・報酬間隔最大23.7秒まで戻った。周回帯だけ未解決として残す。

月夜の配達便（sim/play-delivery-sim.ts、是正前FAIL→ALL PASS）: ルールを client/src/delivery.ts へ切り出して画面とsimで同じ計算を使い、相手の読み違い0.18→0.30、勝ち倍率1.38→1.24（引き分け0.85・負け0.5は維持）へ調整した。2つの種で、放置は勝率0.2%以下・還元0.502、下手（常に近道）は勝率約5.7%・還元0.560、人らしい判断は勝率約46%・還元約0.94、貪欲な最適判断は勝率約52%・還元約0.99で、稼ぎ場にならず上手だけ勝ち目がある帯に入った。入口は単独のまま残す判断とした（参加費が所持金の割合で、遊び広場の固定参加費の並びと合わないため）。実画面で入口→5か所→精算→もう一度まで通し、参加費1.5枚・引き分け精算で所持149.8枚を確認した。

低画質モーションと手触り（sim/main-lowmotion-feel-sim.ts、是正前5件FAIL→ALL PASS）: 軽量・パフォーマンス・自動の負荷時では姿勢の追加モーション（反転・傾き・呼吸・浮遊）を0にし、吹き出し文字は軽量・パフォーマンスで最も大きくした。きれい側では、購入・クリア・払い戻し・影狐の効果音が2.5秒以内の連続で半音ずつ最大1オクターブ上がり、浮き文字はオブジェクトプールで再利用し、所持コインが万・億・兆…の桁を越えたら「○○の桁に届いた」と知らせる。きれい/きれいMAXの解像度は落としていない（1920x1080でDPR2、4Kきれいで1.47）。

検査: core play終了コード0。core mainは終了コード0（経済sim ALL PASS）。390幅監査は横はみ出し0。full検査は再利用なしで実行し、結果はqueue-100.mdに記録する。未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。シミュレーション合格を実機証明にしない。全カテゴリ100点は名乗らない。

## 2026-12-23 ミニマップ常時表示・クリスマス表記・カート揺れ・滑空周回帯（SPEC-2026-12-22.1）

- スライス1: ミニマップは工房エリア全体（スポーン含む）で透明化され top 15.5rem にあったため「ない」と読めた。プレイ中常時表示にし、右側 top 8.5rem（施設列の下、左上表示と画面中央に重ならない）へ移し、縦の窓を現在地中心1100pxにして地形が読めるようにした。相似縮小・壁の向こう非表示・未開放決闘/転生なし・移動は工房のみは維持。期間限定品の「聖夜」5件を「クリスマス」に変更（id不変）。sim/main-minimap-christmas-sim.ts 是正前4FAIL exit1→ALL PASS、390幅実画面で表示と横はみ出し0確認。
- スライス2: カートの揺れは steerVis 即時±1で車体ロールが1ステップ0.054rad跳ぶことと、路面・CPU車体の常時sinバウンスが原因。steerVisを指数平滑（12/秒）にし、常時バウンスを削除（悪路のみ弱い judder）。sim/kart-shake-sim.ts 是正前4FAIL exit1→ALL PASS（ロール変化0.0133rad、カメラ横変化0.0277）。ドリフトShiftのみ・直ドリ対策なし・ハンドルアシストなし維持。
- スライス3: 滑空周回帯は是正前5/7。唇を広げる案は滑空なしbeamが到達するリーク（2.1〜2.5秒）になるため不採用で形状は元のまま。pilotに棚上での降下着地・銀行エネルギー十分時の東進コミット・通路中心目標・試行12秒・sweep格子拡大と到達6条件上限の評価を入れ、6/7到達・最速6.3秒/最遅9.0秒（比1.43）で帯PASS。滑空なしbeam未到達・最接近201px維持。技ゲートsim高速化: snapキー一覧キャッシュと、使えないダッシュ枝（未所有/OFF/クールダウン中は同一入力）の省略で探索空間は不変。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。全カテゴリ100点は名乗らない。

## 2026-12-23 統合4スライス（SPEC-2026-12-23.1）
- 揺れ減衰波形・カメラ平滑化、ミニマップ横長相似補間、技指示看板削除、階段看板廃止と石段、洞窟分岐/隠し部屋/近道、案内広場移設と「ゲームを遊ぶ」、エモート購入導線とあおり3種、装備ロッカー（モデル反映・5枠G選択）、クリスマス限定目玉、秘密条件はアイテム全入手（星の欠片は条件外・転生は残す）、探索武器の塔内使用、剣発射体基準、自動45FPS目安、ダッシュ+ジャンプ急上昇復帰。
- スロット777=777倍・77二連削除、空白8%/他図柄約14.7333%で還元率93.49%、回転中リーチ、レバー文字削除。仕様・invariants・決定ログ同時更新。
- 各sim是正前FAIL exit1→ALL PASS、gamble core PASS、390幅横はみ出し0。full1回は経済FAIL（6.61時間帯外）のためmain-floor-variety ready継続。公開push bc60ecd＋f2acf64、配信JS index-4shjpz47.js、/healthz・トップ200。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。全カテゴリ100点は名乗らない。

## 2026-12-23 統合3スライス（SPEC-2026-12-23.2）
- スライス1 main-floor-variety残件: ユーザー決定12:35「6.61時間でもいい」で自動通し総時間帯を4.5〜5.5→4.5〜7.0時間へ緩和（下限・報酬間隔・技ゲート・滑空周回帯は据え置き）。spec/20-values・invariants.json（auto_total_hours_band）・40-decisions・shared-spec・sim/main-pace-sim帯判定を同時更新し仕様版を上げた。詰まり真因は自動操縦が壁キック購入へ向かう途中で下段の報酬の刻印を頭突き購入（228.9億枚）し技代が不足したこと。操縦中は購入フェーズ以外で頭突き購入しない・買えない技は周回へ戻る是正で、自動通し6.57時間・詰まりなし・報酬間隔最大17.8秒・6階26秒1周。決闘入口重なり判定は案内広場移設後の実区間非重複判定へ更新。
- スライス2 main-huge-number-compat: sim/main-huge-number-sim.ts新設。現行coins×10^coinExp＋log10価格は既にbreak_infinity系（仮数×10^指数）で、10^100/1000/5000の加減・比較・表示・セーブ往復が[1,10)仮数参照と一致、旧形式セーブ（coinExpなし・上限張り付き）も値不変、まとめ買い見積=支払い維持を証明。仮数域移行はセーブ形式変更の危険だけ増えるため移行しない判断をgame.ts注記に記録。
- スライス3 main-worker-split-trial: 影狐収入精算をclient/src/ghost-settle.tsへ純粋計算として分離。毎フレーム精算は同じ計算を本体で実行、留守精算はWeb Worker経由（不可環境は同一計算へフォールバック）。sim/main-worker-split-sim.tsで出荷Worker源そのものを実行しWorker/従来一致・1回約4usを証明。留守精算の5,400枚が5,399枚になる浮動小数点境界も是正。きれい/きれいMAX解像度は不変。
- 未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。全カテゴリ100点は名乗らない。

### 2026-12-23 統合バッチ続き（滑空ゲート封印・full合格）
- full再測で5F滑空回廊の漏れを再検出（滑空なし・他全技・最大装備のbeam探索が到達）。真因は壁キックが空中ダッシュを回復し、同一壁面ロック（1.2秒）解除後にダッシュで壁へ戻って再キックする単独壁登り。壁キックでの空中ダッシュ回復を外して封印（滑空なし最接近201px、滑空周回帯6/7・比1.43維持、煙突の交互キックとダッシュ＋ジャンプ上昇は不変）。
- core main PASS、full（再利用なし965.5秒）PASS（経済90.3秒・壁キック345.1秒・技ゲート530.0秒）。監査PASS（390幅横はみ出し0）、プローブで1階工房・ミニマップ確認。
- パケット3件（main-floor-variety／main-huge-number-compat／main-worker-split-trial）をdone化、evidence記録、INDEX再生成。readyはmain-final-audit-scoringとduel-kart-real-device-checklistの2件。
- 未確認: Intel N100実機FPS・手触り・ドパ・390x590実寸・実2台オンライン。

### 2026-12-25 全階地形・カメラ・設定スライス（main-all-floors-terrain-camera-settings-2026-12-25）
- 登り分岐（西レーン行き止まり+隠しコイン・東レーン・動く棚）で登り棚9〜12→18〜21枚。右端探索は全階4区間データ（分岐・行き止まり・帰り道レーン・地上段・動く棚）で探索棚39〜52→65〜78枚、最大の空き3220〜3510→490〜1000。区間報酬に武器強化石（段階+3、各階2つ）を追加。棚素材は階ごとに1種類、役割のない柱・浮島飾り・三角印を削除。
- カメラは結界区画に視界が収まる倍率へ滑らかに遷移、場所名は接地ラッチ、まとめ買いは工房床・画廊接地時のみ、ミニマップ390幅176→144px、設定画面に局所エラー境界と数値ガード。
- sim是正前72FAIL→ALL PASS、core main PASS、full --no-cache PASS（1040秒）。公開2e5e1cd+1bd0b6c、配信JS index-8wc54t4m.js、トップ200・/healthz 200。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台・4K実表示・ユーザー端末での見え方、全階全区間の実入力画面列。次スライスは一旦採点。

### 2026-12-26 引き継ぎコード後戻り拒否（main-savecode-rollback-2026-12-26、SPEC-2026-12-24.2）
- 是正前FAIL実測: 発行時点コイン100000→ギャンブル負け後100→古いコード読み込みで100000へ復帰（変化量+99900）。
- セーブへ世代記録recordGenを追加（保存のたびに加算、世代記録のない既存セーブは0で初回読み込み許可・以後記録）。判定はserver/src/transfer-judge.tsをサーバー（importTransferSave、記録済みセーブと照合してから書く）と画面事前判定・共有版ローカル照合で共有。保存済みより古い発行のコードは拒否し保存済みセーブ不変、空きスロットは発行時点と完全一致、同じ内容の再読み込みは増えず、負けて保存した後は同じコードでも拒否。期限切れ90日・改変コード拒否、チートコード使用可、経済・価格・報酬・還元率・レートは不変。
- sim/main-savecode-rollback-2026-12-26-sim.ts ALL PASS（保存実データで変化量0等を直接assert）、既存transfer-code-sim ALL PASS、サーバー実アクションで拒否（保存済みコイン100不変）と空きスロット許可を確認。core main PASS、full --no-cache PASS 1035.49s（1回のみ）。390幅・通常幅で拒否文言と成功表示を保存し目視（被り・横はみ出しなし）。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台・ユーザー端末での見え方。全カテゴリ100点は名乗らない。

## 2026-12-26 カートレース背景の山の描き込み（kart-mountain-background-2026-12-26）
- きっかけ: 2026-12-26 14:41ユーザー判定「後カートレースの背景の山が適当すぎる」、15:46「山のグラフィックを4kで強化しろ」。外部ソースなし（描画コードのみ）。
- 是正前: 山は滑らかな円錐の繰り返しで、通常幅既定画質の全5コース実画面は霧色の平たい三角が並ぶだけ（撮影・目視済み）。新規sim是正前17 FAIL（山域の面の色5〜7色、岩肌0面、木立0面）。
- 是正後: client/src/race3d.tsに山生成器buildMountainを追加。山ごとに高さ・幅・峰の寄り・肩・稜線の凹凸が違う多面体、面ごとに太陽方位で明暗、麓は木立・中腹は岩肌の縞・稜線近くは雪（別体の帽子でなく本体の面の色）。最高画質は近い丘・中間の山・遠い山の3層＋麓の松、普通画質は中間の山のみ、軽量側は円錐と同頂点数で多面体化（遠景頂点数1086/2022同値）。コース別に雪量・木立・高さ・荒さを変更。client/src/race.tsの2D表示の山並みも3層化。
- 検証: 新規sim ALL PASS（3層・色2149〜2603色・雪64〜1027面・岩肌3582〜8207面・木立336〜5247面・太陽1つ・火花最大3.0536%前方0件・最高（4K）3840x2160相当段階3・軽量側頂点数同値）、関連sim5件ALL PASS、core kart PASS（fullはバッチ最後に1回のため未実行）。是正後通常幅既定画質全5コースを保存し目視。最高画質段階の実画面と390幅レース画面はprobeのソフトウェア描画停止・時間切れで撮影未達（evidenceに記録、単体描画は実機4K実表示ではない）。
- 公開: My Dev Tools経由でriomuse40-cmd/coinghost-athleworld mainへ4ファイルupsert（commit 4b1147ba、blob SHA全一致、app.db・deploy/.env除外）、配信JS index-gb5ggycw.js→index-gzhdc027.js、トップ200・/healthz 200実物確認。撮影用一時コード残存0件。
- 未確認: 実機4K実表示・手触り・ドパ・390x590実寸・実2台・ユーザー端末での見え方。全カテゴリ100点は名乗らない。

## 2026-12-27 全階登り区間画面列・建物残差・ロープ全種類 (main-allfloors-climb-screens-2026-12-27)
- 外部ソース追加なし。描画・判定コードのみの変更（経済・価格・セーブ形式不変）。
- 是正前実測（新規sim）: 建物・札・品札・横断幕の画面位置からカメラ移動分を引いた残差はロープ振れ中・通常移動中とも最大0.00px・往復0回（揺れ成分なし）。一方ロープは、ばね・武器の台座・星のかけら・探索報酬・展示カートの横断幕へ掛からなかった（5種類FAIL）。
- 是正: client/src/game.ts ropeTarget の掛け先矩形に、ばね・棘・課程の門（アーチと柱）・武器の台座・隠しコイン・星のかけら・探索報酬・展示カートと横断幕を追加（描画寸法そのまま、入手済み・偽壁の裏は除外、技の門上限は掛け先で効く）。敵・乗り物はこのゲームに存在しないため対象外。結晶・点線なし。
- 検証: 新規sim是正前5件FAIL→ALL PASS（残差上限2px・往復0回、ロープ対象33項目全て掛かる）、前スライスsim再実行ALL PASS（全階実キー登攀、技なし・技OFF・ロープありでも門を越えられない、貫通0）、core main PASS（full未実行）。全階登り区間 入口・中間・到達直前＋広間・広間ロープを通常幅・390幅で計40枚撮影し全画像を目視（配置撮影であり実キー登攀そのものの途中撮影ではない旨をevidenceに明記）。通常幅は狐・足場・進む先が読める。390幅は情報欄・ミニマップが狐や札に一部被る画面があり、既存HUD配置の残課題としてevidenceに記録。撮影用一時コードは除去済みで残存0件をsimでassert。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・ユーザー端末でのカメラとロープの感触。全カテゴリ100点は名乗らない。

### 2026-12-27 390幅HUD重なり是正 (main-390-hud-overlap-2026-12-27)
- 外部ソース追加なし。client/src/App.tsx のHUD配置のみ（経済・価格・セーブ形式・視点・壁の向こう非表示は不変）。
- 是正前実測（新規sim）: 390x844で情報欄180x196・ミニマップ144x101・施設ボタン2段・入口ボタンとエモートが中央下を占め、代表21画面の狐可視割合は最悪0.274（390-2f-climb-entry）、0.8未満11画面、画面中央のHUD占有5613px2。新規sim是正前23件FAIL。
- 是正: 狭幅（640px未満）では情報欄を「情報・場所名」1段の入口へ畳んで既定とし、開けば場所・周回効率・技ON/OFFが読める（決闘・課程・試し跳びでは自動で開く、通常幅は常時表示のまま）。施設ボタンは狭幅で1段、装備ロッカーは情報入口と同段、ミニマップは狭幅96x64（タップで全体マップ、通常幅は従来寸法）、入口ボタンは1行化して下へ、エモートは左端へ、タッチキーは狭幅で小さく半透明寄りに。狐が上部HUDやミニマップの下に入る場合はそのHUDが退く（不透明度0.18〜0.22）。
- 検証: 新規sim是正前23件FAIL→ALL PASS（是正後代表21画面の狐可視割合は最悪0.980、HUD同士の重なり0、横はみ出し0、画面中央の占有0px2）。390幅で全階登り区間 入口・中間・到達直前＋広間・広間ロープ・工房・情報欄開・全体マップ開の23枚と通常幅2枚を撮影し全画像を目視（配置撮影。入口は工房床、中間・到達直前は登り棚）。情報欄の開閉と全体マップは実入力で確認。関係sim（全階登り画面列・カメラ上階ロープ・案内ミニマップ）ALL PASS、core main PASS（full未実行）。short590-simは本変更と無関係の既存1件FAIL（タイトル導線の文字列検査）。撮影用一時コードは除去済みで残存0件をsimでassert。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・ユーザー端末での見え方。全カテゴリ100点は名乗らない。

### 2026-12-27 390幅吹き出し・上部ボタン是正 (main-390-bubble-fox-2026-12-27)
- 外部ソース追加なし。client/src/game.ts の説明吹き出し配置と client/src/App.tsx の狭幅HUD配置のみ（経済・価格・セーブ形式・視点は大きい方で一定・壁の向こう非表示は不変）。
- 是正前実測（新規sim）: 吹き出し配置スコアが札・HUD回避優先で狐回避が後回し、狐回避矩形が耳・尾・足を含む見た目より小さく、配置キャッシュ中に狐が吹き出しの下へ入っても置き直されず（重なり422px2残存）、吹き出しの尾が狐を横切る検査なし、上部ボタン4段。新規sim是正前8件FAIL。
- 是正: 狐回避を配置スコア最優先にし、狐回避矩形を見た目寄りへ拡大、キャッシュ利用前に狐被りを安く検査して再探索、尾が狐を横切る場合は尾を描かない、HUD回避矩形へ情報入口と装備ロッカーを追加。狭幅では上部HUDを2段（財布＋ボタン群／施設・情報入口・装備）にし、遊び方「?」入口は残したまま財布側を詰め、ミニマップは2段のすぐ下へ。まとめ買いパネルも狐が下に入ったら退く。吹き出し本文15px・状態16.5pxは下げていない。
- 検証: 新規sim是正前8件FAIL→ALL PASS（56場面で吹き出しと狐の重なり0・可視割合1.000、キャッシュ場面も重なり0、上部2段）。前スライスsim・全階登り画面列・カメラ上階ロープ・案内ミニマップsim ALL PASS、core main PASS（full未実行）。390幅で1〜6階入口・集いの広間・情報欄開・全体マップ開と通常幅代表を撮影し全画像を目視（配置撮影。2〜6階は狐全体・吹き出し文・品名・価格が同時に見え、1階は狐全体と上部2段、広間は狐全体）。施設・設定・ショップ・地図・チャット・遊び方・情報欄・装備ロッカー・ミニマップへ実入力到達を確認。既存FAIL（map-luxuryのミニマップ幅期待、clothes-clutterの旧位置期待、short590のタイトル導線文字列）は本変更と無関係としてevidenceに記録。撮影用一時コードは除去済みで残存0件をsimでassert。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・ユーザー端末での見え方。全カテゴリ100点は名乗らない。
- 公開: My Dev Tools経由でriomuse40-cmd/coinghost-athleworld mainへ5ファイルupsert（commit e91e1df、blob SHA全一致、app.db・deploy/.env除外）、配信JS index-xbv6z27b.js→index-a8adpz24.js、トップ200・/healthz 200実物確認。

### 2026-12-27 390幅吹き出し中央占有是正 (main-390-bubble-centre-2026-12-27)
- 外部ソース追加なし。client/src/game.ts の説明吹き出し配置・折りたたみのみ（経済・価格・セーブ形式・視点は大きい方で一定・壁の向こう非表示は不変）。
- 是正前実測（新規sim、390x844/390x590・6種類・36場面）: 吹き出し占有率最大18.1%（390x590転生）、画面中央矩形（中央50%x50%）との重なり最大63%、狐可視割合1.000。新規sim是正前49件FAIL。390-4f-entry実画面でも吹き出しが画面中央を大きく占めることを目視。
- 是正: 狭幅では技・転生の吹き出しを題名（詳しく付き）・範囲札・価格状態の2行へ折りたたみ、吹き出しを押すと説明文全文へ広がり、もう一度押すと畳まれ、別のブロックでは折りたたみから始まる。短い種類は全文のまま。配置探索は画面中央の重なりに重みを付け、HUD回避をその上位に置き、幅探索の早期終了は札・HUD重なり0の場合だけにした。本文15px・状態16.5px・題17pxは下げていない。通常幅は384px・全文のまま。
- 検証: 新規sim是正前49件FAIL→ALL PASS（36場面で占有率最大10.3%・中央重なり最大26%・狐可視割合1.000、押して全文到達・再折りたたみ・別ブロック初期折りたたみ、通常幅384px全文）。関係sim（390吹き出し狐・390HUD重なり・案内ミニマップ・全階登り画面列・short590）ALL PASS、core main PASS（full未実行）。390幅1階工房と通常幅工房を撮影し目視（390幅は吹き出しが左上端・文全文可視・ミニマップと重ならず中央と狐が見える、通常幅は全文吹き出し）。撮影用一時コード残存0件をsimでassert。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台・4K実表示・ユーザー端末での見え方。全カテゴリ100点は名乗らない。

### 2026-12-27 390幅吹き出し中央重なり0 (main-390-bubble-centre-zero-2026-12-27)
- 外部ソース追加なし。client/src/game.ts の説明吹き出し配置・折りたたみと価格文の置き場所のみ（経済・価格・セーブ形式・視点は大きい方で一定は不変）。
- 是正前実測（前スライスと同じ36場面を再現）: 占有率最大10.3%・中央矩形（中央50%x50%）重なり最大26%（390x590のみ。390x844は既に0）・狐可視割合1.000。
- 是正: 短い画面（高さ736未満）では全種類の吹き出しを題（詳しく付き）・価格状態の2行へ折りたたみ（題17px・本文15px・状態16.5pxは不変、行間だけ詰める）、HUDと中央上端の間の約53pxの帯に収めて中央重なりを正確に0にした。押すと題・範囲・説明文全文・価格へ広がり、もう一度押すと畳まれる。価格文に入り切らない詳細（転生の条件・技の周分）は説明文側へ移し、文は削っていない。通常幅は384px・全文のまま。
- 検証: 新規sim ALL PASS（36場面で中央重なり最大0px2・占有率最大7.4%・狐可視割合1.000、390x590全種類で押して全文到達・再折りたたみ、旧寸法と中央置きの壊した配置は赤、通常幅384px全文）。前スライスsim・short590・案内ミニマップsim ALL PASS、core main PASS。390x844工房と通常幅工房を撮影し目視（390幅は吹き出しが左上端でミニマップと重ならず中央と狐が見える、通常幅は全文吹き出し）。既存FAIL（390吹き出し狐sim・390HUD重なりsimのミニマップ寸法期待）は是正前からあり本変更と無関係。撮影用一時コード残存0件をsimでassert。
- 未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台・4K実表示・ユーザー端末での見え方。全カテゴリ100点は名乗らない。

## 全範囲検査2巡目（2026-12-28）

- 実画面: 52地点（全階の工房・周回・屋根・探索入口/分岐先/見晴らし先＋広間・頂上・練習庭・棘床・滑空）×通常幅/390幅を
  `evidence/main-inspection-round2-2026-12-28-screens/` に撮影。真っ黒背景・貫通の新規失点なし。
  撮影用一時フックは検査後に完全除去し通常画面を再撮影、simで残存0件をassert。
- 棘: 3階棘床を時間差3枚撮影。歯の本数・ピッチ不変（解像度適応で鮮明度のみ変化）。
- 滑空: 実キーで Shift→↑タップ250px上昇、Shift→↓タップ最速2075px/s下降、対照は沈下。
  滑空ダッシュ中の↑/↓タップで向きを固定する修正を入れた（保持しなくても上がる）。
- 設定: 成熟セーブ相当（無量大数^1680・転生50）で両幅とも開く・変更・閉じる・再び開くを確認。
  ユーザーの実セーブで投げた値は未特定、実機確認は未了。
- AI: ステージ案はGroq/Cohere/Gemini/Z.aiへ同時送信し有効3社以上。採用は探索下り棚の区間ごと0/1/2枚。
  検査は9社へ同時送信し有効応答はGroq/Cohere/Geminiの3社（他は429/402/timeout/無応答、再送中）。
  継ぎ目22件は許容、浮いたばねはブラケットで解消、面白さは機械検査+実画面では証明できないことで一致。
- 修正: 煙突ばねのブラケット、探索中棚の横位置整え（棚間隔24px未満19件解消、可読性sim ALL PASS）。
- 検証: `sim/main-inspection-round2-2026-12-28-sim.ts` 20/20、core main PASS、監査pass・security none。
- 未確認: 実プレイの面白さ・ドパ・手触り、実機FPS、390x590実寸、実2台オンライン、4K実表示、検査AI5社到達。

## 全範囲検査5巡目（2026-12-28）

- 観点: oneWay棚同士の頭上空間（3巡目の除外が盲点だった）。棚に立つと頭が上の棚にめり込む配置22件、
  探索区間2の行き止まり中段棚は全8階で上の道の棚と重なり頭上3〜48px（7Fは3pxで二重棚）。
  4Fリフトは上端でゴール橋と完全重なり。棘床の密着・報酬の埋没は0件。
- 修正: 行き止まり棚列を東へ360px（強化石も11830へ追随、3枚維持）、課程棚2件・練習庭棚1件・
  登り最上棚2件を下げて最小頭上48px、リフトdy -618で橋下面に密着。経済・セーブ・カメラ不変。
- AI: ステージ案は6社へ同時送信し全文有効3社（Groq/Cohere/Gemini、東へずらす方向を採用し数値は検算して+360px）。
  検査は9社へ同時送信し全文有効5社（Groq/Cohere/Gemini/Z.ai/Cloudflare、途中までの応答は数えていない）。
- 実画面: 設定の開く・変更・閉じる・再び開くを通常幅/390幅で再撮影、1F入場で背景が真っ黒でないことを確認。
  全階52地点・棘床時間差・滑空実キーは2巡目の実画面と数値を引き継ぐ。ユーザーの実セーブは未確認。
- 検証: `sim/main-inspection-round5-2026-12-28-sim.ts` 13/13、関係sim ALL PASS、techgate exit=0、core main PASS。
  五重検査simの41 FAILは2〜4巡目の作り直し前の旧期待値で本変更前から赤く、条件緩和せず記録のみ。
- 公開: commit 5b1034a（client/src/game.tsのみ、app.dbとdeploy/.envなし）、配信JS index-bw4vrb1c.js、/healthz 200を実物確認。
- 未確認: 実プレイの面白さ・ドパ・手触り、実セーブでの設定、実機FPS、390x590実寸、実2台オンライン、4K実表示。

## 検査11巡目 2026-12-28（観点: 文字の改行と記号の読みやすさ）
- 吹き出し文236種×4幅で禁則違反132件（sim数え直し123件）→ wrapJaText（結合＋追い出し）で0件。文字サイズ不変。
- 夜の階の三日月: 単色skyTop円盤の影が日食に読めた→月の円で切り取り空グラデーション＋光で塗る。
- 頂上のかけら s8-crown が雲棚下面8px→52pxへ。金額不変。
- 実画面: 全階工房・3F棘床・探索入口・頂上を通常幅、1F/3F棘/5F/頂上を390幅で撮影し代表画面を自分で開いた。設定は開く→パソコンへ変更→閉じる→開き直して保持を確認。撮影フックは除去済み。
- 検査AI全文有効2社（Groq/Cohere）。Gemini 503/429、Z.ai 429・途中切れ、NVIDIA None、Cloudflare途中まで、OpenRouter 429、SambaNova/SiliconFlow 402で5社に届かず、途中応答は数えていない。ステージ案AI全文3社（Groq/Cohere/Gemini）、月の影の直し方を採用。
- sim round11 ALL PASS、core main PASS 221.556s。公開push済み（game.ts＋sim、app.db・deploy/.env除外）、配信JS index-gkabx2vx.js、healthz 200を実物確認。
- 未確認: 検査AI5社、君の実セーブ・実機の設定、実プレイの面白さ・ドパ・入力感、実機FPS、390x590実寸、4K実表示、2台オンライン、Googleログイン。

## 検査12巡目 2026-12-28（観点: 拾い物と名前札の浮き・埋没・被り）
- 拾い物125件（探索報酬40・隠しコイン65・星のかけら14・武器台座6）を機械列挙。探索区間2の報酬8件は棚までの距離が35・5・40・15・30・10・25・5pxで、2F・4F・6F・8Fで半径13pxの星の下半分が棚に埋まっていた。原因は報酬高さ全階830px固定に対し棚の高さが階ごとに違うこと。
- EXPLORE_R2_H表で区間2報酬を棚上面+40pxへ統一（区間1・区間4報酬と同値）。金額・効果・取得判定・経済定数・セーブ形式・カメラの見える範囲は不変。隠しコイン65件は全件38px、台座6件は面に密着、強化石16件は90/120pxで統一済みだった。
- 名前札と地形の重なりは実位置で数え直して7件（壁のexplore-w6-1深さ46px、他は棚厚22px以下）。札は地形の上に描かれ読めるため、下げると拾い物を隠し上げると棚から離れるので動かさず、件数と深さ上限を回帰判定にした。直したとは言わない。
- 実画面: 全階工房・区間2報酬8件・探索入口・頂上・3F棘床時間差ペアを通常幅、1F/3F/5F工房・頂上・r2/r8報酬・探索入口・棘ペアを390幅で撮影し代表画面を自分で開いた。棘の歯は統一で時間差でも太さ不変、工房背景は真っ黒でない、報酬の星は棚から離れて見える。設定は成熟セーブ相当で開く→パソコンへ変更→閉じる→開き直して保持を確認し自動へ戻した。撮影フックは除去し本体ソースと配信JSで残存0件。
- 検査AI全文有効4社（Groq/Cohere/Gemini/Z.ai）。Cloudflare途中・None、NVIDIA None・timeout・404、OpenRouter 429、SambaNova/SiliconFlow 402で5社に届かず、途中応答は数えていない。ステージ案AI全文2社（Groq/Cohere）、棚面からの固定距離の方向を採用し数値は既存報酬と統一する40pxにした。Gemini/Z.aiのステージ案は429で3社に届かず。
- sim round12 ALL PASS（旧830px固定の壊した入力で埋没検出あり）、core main PASS 189.682s --no-cache。滑空ダッシュ数値はsim実測（上355px・最速1145px/s・下577px）で、実キー滑空画面は今巡撮れていない。
- 公開push済み commit e88e9099（game.ts＋sim、app.db・deploy/.env除外）、配信JS index-fv346tdz.js（旧index-gkabx2vx.jsから変更）、トップ200・healthz 200・配信JS内CG-SHOT-TEMP 0件を実物確認。
- 未確認: 検査AI5社・ステージ案AI3社、実キー滑空画面、君の実セーブ・実機の設定、実プレイの面白さ・ドパ・入力感、実機FPS、390x590実寸、4K実表示、2台オンライン、Googleログイン。

## 検査13巡目 2026-12-28（観点: 名前札同士・動く棚・棘・ばね・台座札との被り）
- 名前札125件（報酬40・隠しコイン65・星のかけら14・台座6）を機械列挙。前巡で数えた地形との重なり7件
  （explore-w6-1壁46px、climb-branch-c4/c5・explore-s1/s4・s8-crown・s8-decoy棚）に加え、
  札同士の重なり1組（煙突の隠しコイン札と星のかけら札が43px差で105x34px重なり、かけら本体も隠していた）と
  棘と札の重なり1件（climb-branch-c4、129x14px）を新規発見。動く棚の掃引・ばね・台座札は0件。
- PICKUP_SIGN_OFFSETSで対象9件の札だけを逃がし（最大140px、s8-crownはかけらの下へ86px）、
  地形・棘・ばね・動く棚・札同士すべて0件。拾い物の位置・金額・効果・取得判定・経済定数・
  セーブ形式・カメラの見える範囲は不変。
- 実画面73枚（通常幅59＋390幅11＋滑空実キー＋最終設定・1F）。全階工房・探索入口/分岐/見晴らし・
  周回1〜7・屋根1〜6・集いの広間・頂上・3F棘床時間差ペア・札9地点（パフォーマンス含む）。
  真っ黒背景なし、棘の歯は統一で時間差でも不変、煙突の札は左右に分かれて壁と被らない。
  設定は成熟セーブ相当（転生50回）で開き、撮影用一時パネル除去後の最終ビルドでも入場→設定が開く。
  滑空は実キー（ジャンプ3段→Shift→上）で空中滑空画面を撮影、数値はsim実測（上355px・最速1145px/s・下577px）。
- 検査AI全文有効5社（Groq/Cohere/Gemini/OpenRouter/NVIDIA、全6項目＋「以上」）。
  Cloudflareも全6項目応答したが数には入れていない。Z.ai 429・途中応答、SambaNova/SiliconFlow 402は数えていない。
  ステージ案AI全文3社（Groq/Cohere/Z.ai、全5項目＋「以上」）。
- sim round13 ALL PASS（ずらしなし壊した入力で7件＋1組＋棘1件を検出、CG-SHOT-TEMP残存0）、
  round12 sim ALL PASS、core main PASS 159.807s --no-cache（初回は並行負荷で300s時間切れ、単独再実行でPASS）。
- 公開push済み commit 2e008649（game.ts＋sim、app.db・deploy/.env除外）、
  配信JS index-61c4cbzp.js（旧index-fv346tdz.jsから変更）、トップ200・healthz 200・
  配信JS内CG-SHOT-TEMP 0件を実物確認。
- 未確認: 君の実セーブ・実機の設定、実プレイの面白さ・ドパ・入力感、実機FPS、390x590実寸、
  4K実表示、2台オンライン、Googleログイン。

## 検査14巡目 2026-12-29（観点: 動く棚・ばね・柱と棚の接合部）
- 全世界動く棚15枚・決闘場動く棚9枚の両端を機械列挙。円形の闘技場の両端昇降棚2枚だけ上端で
  雲棚へ114x12pxめり込み上面が10px低かった→dy -400→-410で雲棚上面と面一。
  月明かりの回廊の掩蔽柱2本は回廊上面を30px突き抜け雲棚底から78px浮いていた→高さ180→258で雲棚底へ密着。
  ばね座布団の棘床への掛かり3件（円形中央18px×2・試し跳びの庭東8px、全世界17・決闘場9を全数確認）
  →ばね位置をずらして座布団端から棘床端まで2px空けた。扉・台座・出現・ゴール・棘は足場・貫通なし。
  経済定数・セーブ形式・カメラの見える範囲は不変。
- 実画面52枚（通常幅44＋390幅8）。全階工房・探索入口・周回1〜7・屋根1〜6・集いの広間・頂上・
  決闘場3面の修正箇所・試し跳びの庭・3F棘床時間差ペア・滑空実キー・成熟セーブ設定・最終クリーン画面。
  周回背景は真っ黒でなく、棘の歯は統一で時間差でも不変、柱は雲棚に密着、ばねは棘床から離れて見える。
  設定は成熟セーブ相当（転生50回・クリア7階・星冠）で開き、自動→パソコンへ変更→閉じる→開き直して保持を確認。
  滑空は実キー（ジャンプ3段→Shift+上）で空中滑空画面、数値はsim実測（上355px・最速1145px/s・下577px）。
  撮影用一時パネルは除去し本体ソースと配信JSで残存0件。
- 検査AI全文有効5社（Groq/Cohere/Gemini/OpenRouter/Z.ai、全6項目＋「以上」）。
  Cloudflare途中・None、NVIDIA None、SambaNova/SiliconFlowエラーは数えていない。
  ステージ案AI全文4社（Groq/Cohere/Gemini/OpenRouter、全5項目＋「以上」）。
- sim round14 ALL PASS（旧値の壊した入力でめり込み2件・柱の浮き/突き抜け・ばね掛かり18/18/8を検出）、
  round13 sim ALL PASS、core main PASS 206.963s --no-cache。
- 公開push済み commit 4589d396（game.ts＋sim、app.db・deploy/.env除外）、
  配信JS index-w49h6c8g.js（旧index-61c4cbzp.jsから変更）、トップ200・healthz 200・
  配信JS内CG-SHOT-TEMP 0件・修正値の存在を実物確認。
- 未確認: 君の実セーブ・実機の設定、実プレイの面白さ・ドパ・入力感、実機FPS、390x590実寸、
  4K実表示、2台オンライン、Googleログイン。

## 検査15巡目（2026-12-29、地形の継ぎ目）
- 観点は前巡（可動棚・ばね・柱と棚の接合）と変えて、地形の継ぎ目（浮き・すき間・裂け目）。
  世界867固体・決闘場67固体を全数列挙。底の浮き1〜45px、棚端と壁面の裂け目1〜34px、
  同高棚どうしのすき間1〜45pxを測り、意図のない継ぎ目4種を直した。
  円形の闘技場の側塔柱2本は棚から10px浮いていた→高さ160→170で密着。
  同・二段棚2枚は掩蔽柱との間に6pxの裂け目→幅344→350で密着。
  探索4階の滑空門の発射雲と棘棚の8px→雲幅232→240で密着。
  試し跳びの庭のダッシュ雲と棘石棚の20px→雲幅320→340で密着。
  残した継ぎ目は意図のあるものだけ（体の通り道38px×5、滑空門の唇8px、
  工房画廊の余白12pxなど裂け目26件、同高すき間19件は最小22px）。
  経済定数・セーブ形式・カメラの見える範囲は不変。
- 実画面59枚（通常幅50＋390幅9、連絡シート4枚含む）。全階工房・探索入口・周回1〜7・
  屋根1〜6・集いの広間・頂上・決闘場5地点・継ぎ目2地点・庭・3F棘床時間差ペア・
  滑空実キー・成熟セーブ設定・最終クリーン画面。
  周回背景は真っ黒でなく、棘の歯は統一で時間差でも不変、柱は棚に密着、雲は棘棚に密着。
  設定は成熟セーブ相当（転生50回・クリア7階・星冠）で開き、自動→パソコンへ変更→
  閉じる→開き直して保持を確認。滑空数値はsim実測（上355px・最速1145px/s・下577px）。
  撮影用一時パネルは除去し本体ソースと配信JSで残存0件。
- 検査AI全文有効5社（Groq/Cohere/Gemini/OpenRouter/NVIDIA、全6項目＋「以上」）。
  Z.ai途中・Cloudflare途中/None・SambaNova/SiliconFlowエラーは数えていない。
  ステージ案AI全文4社（Groq/Cohere/Gemini/OpenRouter、全5項目＋「以上」）。
- sim round15 ALL PASS（旧値の壊した入力で浮き10px×2・裂け目6px×2・すき間8/20pxを検出）、
  round14 sim ALL PASS、core main PASS --no-cache。
- 公開push済み commit 9f74ce26（game.ts＋sim、app.db・deploy/.env除外）、
  配信JS index-q676rt0g.js（旧index-w49h6c8g.jsから変更）、トップ200・healthz 200・
  配信JS内CG-SHOT-TEMP 0件・修正値の存在を実物確認。
- 未確認: 君の実セーブ・実機の設定、実プレイの面白さ・ドパ・入力感、実機FPS、390x590実寸、
  4K実表示、2台オンライン、Googleログイン。

## 検査16巡目（2026-12-29、棚から落ちた先と立て直し＋設定バグ最優先）
- 観点は前巡（地形の継ぎ目）と変えて、棚から落ちた先と立て直し。
  固体867・棘36・動く棚15・ばね17、立てる棚の両端1094件の落下先を全数列挙
  （中央値約380px、棘へ落ちる端32件）。
  失点: 1階登りの細い棚（高さ1660）から落ちると受け棚（高さ1380）が東へずれて
  真下になく、1660px下の集いの広間まで落ち登り直しだった。
  受け棚を西へ延ばして真下を覆い（東端・高さ不変、棚増なし）、落下280px・
  二段ジャンプ実測331pxで復帰可、最上棚へは届かず近道なし。
  探索帰り道900〜1080px・庭の長落下は意図した形として残した。
  経済定数・セーブ形式・カメラの見える範囲は不変。
- 設定が開けない問題（無量大数^1681級セーブ、ユーザー実画面01:27）:
  巨大数値（coinExp 114000・祭壇段階130000・全数値1e12）では再現せず
  投げ値は未特定。構造で直し、設定の全区画を個別にguardSettingsで守り、
  BulkRow/ItemIconにSectionBoundaryを追加。どの区画が落ちても設定全体は開く。
  通常・巨大数値の両セーブで開く→変更→閉じる→再び開くを実画面確認
  （「つまずいた」0件、390幅でも開く）。実セーブ・実機は未確認。
- 実画面65枚（desktop全階・探索・周回・屋根・頂上・決闘場・庭・受け棚・
  3F棘床時間差ペア・設定開閉・クリーン画面、390幅9枚、連絡シート5枚）。
  周回背景は真っ黒でなく、棘の歯は統一で時間差でも不変。
  滑空はsim実測（上355px・最速1145px/s・下577px）、実キー画面は未確認。
  撮影用一時パネルは除去し本体ソースと配信JSで残存0件。
- 検査AI全文有効4社（Groq/Cohere/NVIDIA/Z.ai、全6項目＋「以上」）。
  条件の5社に未達（Gemini/OpenRouter/SambaNova/SiliconFlowは429、
  Cloudflare途中/Noneは数えていない）。
  ステージ案AI全文4社（Groq/Cohere/NVIDIA/Z.ai、全5項目＋「以上」）。
- sim round16 ALL PASS（旧受け棚の壊した入力で1660px落下を検出）、
  round15 ALL PASS、core main PASS 232.4s。
- 公開push済み commit 8093c0ac（App.tsx＋game.ts＋sim、app.db・deploy/.env除外）、
  配信JS index-3915bph8.js（旧index-q676rt0g.jsから変更）、トップ200・healthz 200・
  配信JS内CG-SHOT-TEMP 0件・設定区画ガードの存在を実物確認。
- 未確認: 君の実セーブ・実機の設定、検査AI全文5社、滑空実キー画面、
  実プレイの面白さ・ドパ・入力感、実機FPS、390x590実寸、4K実表示、
  2台オンライン、Googleログイン。

## 検査18巡目（2026-12-29、足場の端と着地の余裕）
- 立てる面694面を全数数え、細い着地面5種を是正（決闘場段棚30px切れ端→60px、
  屋根雲60→90px、別決闘場の地面10px切れ端は棘床密着で解消、階段雲56→76px、
  6階探索行き止まり棚東65→90px）。着地棚の最小60px、端は1px重なりで立ち、
  コヨーテ0.16秒、停止距離11.2pxを実測。
- 全階実画面（通常幅・390幅、マップ・ミニマップ、棘床時間差、滑空実キー、
  巨大数値設定）35枚。決闘場・庭の単独撮影は未実施。撮影フック除去・残存0件。
- 検査AI全文2社・ステージ案全文2社で条件未達（短縮再試行でも同じ）。
- sim round18 ALL PASS、core main PASS 89.5s。公開push済み commit ba07e25d
  （game.ts＋sim、app.db・deploy/.env除外）、配信JS index-vzanpty1.js・
  トップ200・healthz 200を実物確認。
- 未確認: 実セーブ設定、実機FPS・手触り・ドパ、390x590実寸、実2台、
  4K実表示、滑空上昇の実キー姿勢、面白さのユーザー最終判定。

## 検査20巡目（2026-12-29、ばねと発射雲の飛び先・着地）
- ばね定義21個（本編6・決闘場9・庭6）を入力なし/左右入力で全数実測し、
  頂点上昇と着地先を数えた。庭東3400ばね撤去（20px隣の4400発射を
  弱い方が隠していた）、庭煙突救済ばね2600→3100（頂点1151pxで
  1500px上の頂上雲へ届かなかった）、頂上2段目1220→1300（余裕1→35px）、
  3階横ばね横速度300→370（着地中心が氷棚西端より5px西→内側37px）、
  決闘場1面中央1700→1760・脇1460→1500、3面脇1650→1700
  （頂点の余裕9〜30px→45〜50px）。発射雲は5階課程122pxと
  4階探索240pxの棘棚密着を確認。
- 実画面45枚（通常幅全階工房・探索入口・ばね近接・棘床時間差・
  マップ・設定、390幅工房・設定）。撮影フック除去・残存0件。
- 検査AI全文3社（Groq/Cohere/Gemini）で5社未達、ステージ案全文2社＋
  短縮1社（Z.ai）。短縮再試行でも他は応答なし。
- sim round20 ALL PASS、core main PASS 91.2s。公開push済み
  commit 91720044（game.ts＋sim、app.db・deploy/.env除外）、
  配信JS index-nkskvg38.js・トップ200・healthz 200・
  配信JS内CG-SHOT-TEMP 0件を実物確認。
- 未確認: 実セーブ設定、検査AI全文5社、ステージ案全文3社、
  滑空実キー姿勢、3階棘床近接、実プレイ面白さ・ドパ・手触り、
  実機FPS、390x590実寸、実2台、4K実表示、面白さのユーザー最終判定。

## 検査22巡目（2026-12-29、コイン配置）
- 場面内のコイン実体は隠しコインの山65個と星のかけら14個
  （周回報酬は一括払いで道中の拾いコインは無い）を全数数えた。
  壁・床に埋まったもの、棘に重なるもの、重複は無し
  （煙突の棚の山とかげら43pxの1組だけ、札は分離済み）。
  山は全65個が支えの38px上に中心があり立って取れ、
  かけら14個は全て実跳躍で届くことを実測。
- 失点: 山の絵の底が支えから24px浮いていた（全65個、
  パフォーマンス矩形も同じ）。底が支えに着くよう描画だけを
  下げ、climb-branch-c5の最上コインが上の棚へ2px食い込む
  のも解消。位置・金額・取得判定・総数は不変。
- 経済定数を数値で固定: 山の基礎合計10292984・かけら444506、
  周回基礎27/405/1800/10500/33000/90000、影狐は刻印基礎の
  55%（10/149/660/3850/12100/33000）。
- 実画面53枚（通常幅全階工房・探索入口・コイン近接・
  3階棘床時間差・4階周回棘・マップ・成熟セーブ設定
  開く/変更/閉じる/再オープン・滑空、390幅工房・探索・
  コイン・棘・マップ、連絡シート5枚）。周回背景は真っ黒で
  なく、棘の歯は時間差でも不変、山は棚・床に着いて見える。
  撮影パネルは除去し本体ソースと配信JSで残存0件。
- 検査AI全文3社（Groq/Cohere/Z.ai）で5社未達、
  ステージ案全文2社（Groq/Cohere）＋途中切れ1社（Z.ai）で
  3社未達。短縮再試行でも他は応答なし。
- sim round22 ALL PASS（旧描画の浮き・食い込み、基礎27化で
  41枚、跳ばなければ取れない、の壊した入力を検出）、
  core main PASS 95.8s。
- 公開push済み commit f04f37c9（game.ts＋sim、app.db・
  deploy/.env除外）、配信JS index-1kfzvek4.js（旧
  index-nz0hfyzh.jsから変更）、トップ200・healthz 200・
  配信JS内CG-SHOT-TEMP 0件・修正描画の存在を実物確認。
- 未確認: 君の実セーブ・実機の設定、検査AI全文5社、
  ステージ案全文3社、滑空ダッシュ＋上／下の実キー姿勢、
  実プレイの面白さ・ドパ・手触り、実機FPS、390x590実寸、
  4K実表示、2台オンライン、Googleログイン。

## 検査25巡目 背景・影・素材の統一（2026-12-29）
- 素材7種867件（雲258・石棚177・地面169・石柱147・氷48・
  ブロック47・結界21）、テーマ9件を全数確認。真っ黒背景
  なし（最暗明度0.064）、山稜は周期・不透明で割れなし。
- 失点4件を是正: 地図移動後7秒の空クロスフェードで空だけ
  旧階の色になり太陽と月が並ぶ（600px超の瞬間移動で空を
  即時切替、通常の登りはクロスフェード維持）、繰り返し
  タイルに焼いた太陽/月が広い窓で2個（タイル外で1個だけ
  描画・中心高さ共通）、3階と4階の空の色差24→36（4階を
  藍へ）、地面の王冠状影模様（濃度0.28→0.09・種でばらつき）。
- 経済定数を数値で固定: 周回基礎27/405/1800/10500/33000/
  90000、影狐55%（10/149/660/3850/12100/33000）、祭壇
  3,000万×7/Lv。価格・セーブ形式・カメラ範囲は不変。
- 実画面41枚（通常幅全階工房・広間・3階決闘場・探索
  e1-e8・3階棘時間差・マップ・成熟セーブ設定開閉変更
  再オープン、390幅工房・広間・探索・棘・マップ）。
  撮影パネルは除去し本体ソースと配信JSで残存0件。
- 検査AI全文2社（Groq/Cohere）で5社未達、ステージ案
  全文3社（Groq/Cohere/Z.ai）達成。
- sim round25 ALL PASS（真っ黒・同色の空、旧タイル方式の
  太陽2個、経済の壊した入力を検出）、core main PASS 95.2s。
- 公開push済み commit c89ccbc（game.ts＋sim、app.db・
  deploy/.env除外）、配信JS index-mshkt2vr.js（旧
  index-xdmr4m01.jsから変更）、トップ200・healthz 200・
  配信JS内CG25SHOT 0件・修正色の存在を実物確認。
- 未確認: 実セーブ設定、検査AI全文5社、滑空実キー姿勢、
  実プレイの面白さ・ドパ・手触り、実機FPS、390x590実寸、
  4K実表示、実2台。採点なし、100点は名乗らない。

## 検査26巡目（2026-12-29、カメラと壁際の見え方）

- 全階の区画境界・決闘場・庭を全数固定、通常幅・390幅とも
  全階24地点でカメラのはみ出し0px、見える範囲は窓幅760以上
  で1240固定・390幅680・全階同一。短い窓・超横長窓は高さ560
  優先で幅1264〜1991の既存取捨を数値固定（変更せず）。
- 失点1件是正: 階の西端落下で区画が旧階に残り狐が画面下端
  （screenY 1.00）と左端に張り付いたまま1950px落ちた。
  区画の左右・下辺も狐が越えたときだけ付いて行く
  （cg-cam-fall-r26、最下0.859/0.928、壁際はみ出し0維持）。
- 実画面45枚、検査AI全文2社＋部分2社で5社未達、ステージ案
  全文4社、sim round26 ALL PASS、core main PASS 106.2s。
- 公開push commit 527d930（game.ts＋sim、app.db・deploy/.env
  除外）、配信JS index-rwekaypm.js、トップ200・healthz 200・
  配信JS内撮影フック 0件・是正コードを実物確認。
- 未確認: 実セーブ設定、検査AI全文5社、滑空実キー姿勢、
  実プレイの面白さ・ドパ・手触り、実機FPS、390x590実寸、
  4K実表示、実2台。採点なし、100点は名乗らない。

### 2026-12-29 検査33巡目（カート深掘り main-inspection-round33-2026-12-29）
- 全5コース実入力完走（88.7〜124.4秒、順位・周回記録・結果一致）、CPU全台完走（遅い回7/7）、火花占有率最大3.05%・前方0件、ジャンプ台から滑空まで最短62区間。
- 失点2件是正: ジャンプ台の空中操舵が半分効いていたのを無効化（横移動0.542→0.004、滑空は操舵可）。重い描画コマ後の追いつき上限0.5秒→4秒（描画1.5秒ブロックでもカウントダウンGO実時間3.47秒、旧上限では8.90秒）。
- kart-4k-390 sim頂点数期待値ずれ5件は2026-12-27コース形状是正の追随として現行値へ完全一致で更新、ALL PASS。経済定数・価格・セーブ形式・カメラ不変。
- 検査AI全文3社+部分1社で5社全文未達、ステージ案3社達成。core kart PASS。公開push b74c2c1、配信JS index-jn6t4qn6.js・トップ200・/healthz 200実物確認。
- 未確認: 実セーブ設定・実機FPS・手触り・ドパ・390x590実寸・実2台・4K実表示・面白さ最終判定。採点なし。

### 2026-12-29 検査73巡目（メイン連打・同時入力 main-inspection-round73-2026-12-29）
- 失点2件是正: 押下即時ステップの借金上限超過が免除され連打で物理時間が実時間を超えたのを次コマ待ちに（入力は失われない）。タッチ入力をtouchHeldとしてキー・パッドとOR統合し、パッド接続中にタッチが消える問題とフォーカス喪失時の残留を解消。
- 頭突き・まとめ買い・店購入の連打は再見積もりと残高確認で一度だけ精算。sim73 ALL PASS 33件、core main PASS 171.8s --no-cache。実画面5枚（390幅タイトル新規・工房・設定・設定連打後、通常幅タイトル、新規状態で決闘・転生漏れなし）。
- 検査AI Groq・Cohere2社のみで5社未達、ステージ案3社未達（不要）。公開push c92bc10、配信JS index-bps292va.js・トップ200・/healthz 200実物確認。経済定数・価格・配当・セーブ形式不変。採点なし。

### 2026-12-29 検査77巡目（メイン画面サイズ変更・リサイズ main-inspection-round77-2026-12-29）
- 失点2件是正: 窓縮小で見える幅1240→680へ変わるのにカメラ1フレーム移動上限が着座を止め旧右端近くの狐が最大約0.8秒画面外に残った→リサイズ描画で即着座（上限・座席イージングはその描画だけ外す、観戦除く）。HUD幅判定640/1024がinnerWidth直読みでパネル表示中・静止中に古いまま残った→matchMedia購読stateへ。
- 見える幅390幅680・760幅以上1240頭打ち・全階1階カメラ、sim77 ALL PASS 23件（壊した入力で赤含む）、関係sim76/73 ALL PASS、core main PASS 168.1s。実画面5枚（390幅タイトル新規・工房・設定、通常幅タイトル・工房、新規状態で決闘・転生漏れなし）。ライブドラッグリサイズ・店/登り/探索中のリサイズは未確認と明記。
- 検査AI Cloudflare・Cohere・Groq3社のみで5社未達、ステージ案3社未達（不要）。公開push 5cb1fbd、配信JS index-rjtsbcrs.js・トップ200・/healthz 200実物確認。経済定数・価格・配当・セーブ形式不変。採点なし、全カテゴリ100点は名乗らない。

## 検査89巡目（2026-12-30）探索洞窟きつきつ化・入口1本道・カート滑空視点
- ユーザー判定: 1階全体図で探索がまばら・洞窟感なし（12:07）、密度きつきつ・入口1本道→分岐して広がる形（12:08）、カート視点が前と同じでない（12:18、前の視点は高く遠く道の先が広くカート下中央で小さい・無駄に変えるな 12:19）。
- 探索: 全32区間の分岐を540px東へ、入口トンネル（岩下面h340・鍾乳石）→分岐。段々岩天井スラブ（下面max(430,棚+360)、上はh2400まで岩で上面迂回不可）+鍾乳石で岩被覆1-6階90.0%（技ゲート帯1700pxは開け）・7-8階97.3%。探索内背景は洞窟奥壁（太陽/月/山なし）。
- カート: 地上構図不変（後方1220・高さ15.5・pitch0.187）、滑空時のカメラ高さ追従 height*2.2→5.6・狙い1.4→4.6。
- sim89 268 PASS（壊した入力で赤）、入口可読ALL PASS、カートカメラALL PASS、core main PASS 92.4s。探索パトロールは4F/6F帰還が天井岩上で詰まる形を検出（厚岩化後1F帰還PASS、4F/6Fはsim実行が重く未完）。五重sim既存FAIL残存。
- 実画面（開いた分）: desktop-e1/e4（分岐入口）、desktop-t1（入口通路）、desktop-d1（行き止まり小部屋）、desktop-map1f（1階全体図）、desktop-kart-start（開始直後・背景真っ白なし・相手巨大なし）、desktop-kart-race。撮影用一時パネルは除去済み。
- 検査AI実質3社・ステージ案実質1社で未達。未確認: 実機FPS・手触り・ドパ・390x590実寸・実2台・4K実表示・面白さ最終判定・カート視点の最終判定・滑空中の実画面。

## 2026-12-30 main-patrol-complete-kart-screen
- exploration-patrol全階完走: 分割1-8階2.6-3.8秒ALL PASS、一括18.3秒PASS74・FAIL0、貫通全階0。原因はF攻撃/Qロープ分離後にsim操縦がattackをロープへ読み替えず煙突で空回り＋操縦走査CPU。読み替え・部分集合化・停滞脱出で是正、上限240秒×2・assert・対象不変。
- 6F煙突雲の西出口を洞窟天井岩が塞ぐ実地形欠陥を修正（雲h1180を天井計算へ追加、天井下面約h1450）。
- チートコード欄を設定先頭へ移動し「チートコード（開発者専用）」として復活（2026-12-30 21:10ユーザー判定「チートの欄がなくなっている」対応。欄は設定最下部に埋もれていた）。通常幅・390幅の設定画面で自分で開いて確認。
- カート開始直後・走行中を通常幅と390幅で自分で開き、前の構図・背景真っ白なし・相手巨大なしを確認。カート本体未変更。
- 新sim ALL PASS、explore-four-branches・五重・rope-attack・kart-camera ALL PASS、core main PASS 157.9秒（1回目経済sim timeout、再実行PASS）、core kart PASS。left-athleticは300秒timeout未完（FAIL0）。
- 検査AI実質2社（Groq・Gemini）・ステージ案実質1社（Cohere）で未達。未確認: 6F煙突雲実画面、チート解錠操作、実機FPS・手触り・ドパ・面白さ、390x590実寸、実2台、4K実表示。採点なし。

## 2026-12-30 gamble-repeat-spin（21:41判定対応）
- ギャンブルで1回回すと出ないと回せずボタンも押せない判定。メインスロット精算の早期returnがspinningを戻さない詰み経路を修正、9秒見張りで強制精算・再武装、ベット超過でも回す/投入ボタンが押せて所持の1%へ下げる、台を離れると全ベット確認を消す。
- 各台を実入力で通した: メインスロット・ルーレット・競馬・ホイール・コイン落とし・スクラッチ・ビンゴ・ブラックジャック・ポーカー・ハイ＆ロー・ダイス・ミニスロット・パチンコ（同じ席で連続/再投入）。クラッシュは座席表示まで。修正後メインスロット・ルーレット同じ席2回を再確認。
- sim: gamble-repeat-spin ALL PASS（壊した入力で赤）、gamble-auto・hall-loop・gamble-patrol ALL PASS。経済定数・配当・セーブ形式不変、777=777倍。

## 2026-12-30 main-fq-start-death
- F攻撃/Qロープ分離を実画面で検査し、Qがフレーム内ポーリングだけのため短いQ押下が消えてロープが出ない欠陥を実画面で発見。Qは押下イベントそのもので発動（パッドLBも同じ、二重トグル防止、未開始・一時停止・観戦ガード、解放時/blurでprevRopeInputクリア）。Fでロープなし・Qで攻撃なし・未購入Qは案内のみ・OFFでQ無反応・購入後Qで地形/足場/壁/建物/ブロックへ掛かることを実画面とsimで確認、結晶・点線なし。
- 全階の登り・周回・探索開始直後は静止3秒+右歩き5秒で死亡0（数値表はevidence）。4階周回だけ棘床が開始290px東で右歩き0.78秒接触だが死なず足場へ戻るだけと判定し地形不変。
- sim/main-fq-start-death-2026-12-30-sim.ts ALL PASS（壊した入力で赤）、core main PASS。経済定数・価格・配当・セーブ形式不変。

## 2026-12-30 main-useless-terrain-fun
- 全階地形走査(固体2064・動く棚43): 埋没コイン0・重複0・孤立棚0・ブロック/扉重なり0・見えない埋没固体0。役割不明27件は境界壁・練習場壁・煙突等の構造壁に分類でき無駄足場0。
- 走査で見つけた貫通2件を是正: 4階渡し棚がリフトシャフト西壁を72px貫通し東端の狐を落としていたため西端1020→940。6階往復雲が岩のまぐさを貫通し狐が26pxめり込んでいたため1180..1290・幅110・高さ740→840へ。実入力乗車と通常幅/390幅実画面で確認、撮影用CGSHOTは除去済み。
- 単調表: 強制区間で1秒超はリフト乗りっぱなし(漕ぎで0.05秒)と工房接近1.43秒のみ、探索幹道帰還0.85秒。
- 新sim ALL PASS(壊した入力で赤)、exploration-patrol・left-athletic・floor-variety・fivefold・explore-four-branches・wait-idle ALL PASS、core main PASS 108.9秒。
- 検査AI8社依頼で実質2社・ステージ案3社で実質1社、未達。経済定数・価格・配当・セーブ形式不変。未確認: 実セーブ・実機FPS・手触り・ドパ・390x590実寸・実2台・4K実表示。
