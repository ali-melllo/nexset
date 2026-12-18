export interface LearnItem { id: string; kind: "body" | "volleyball"; cat: string; title: string; level: "Beginner" | "Intermediate" | "Advanced"; minutes: number; blurb: string; steps: { t: string; d: string }[] }
const S = (...a: [string, string][]) => a.map(([t, d]) => ({ t, d }));

const RAW: Omit<LearnItem, "cat">[] = [
  { id: "b-jump", kind: "body", title: "Jump Power", level: "Beginner", minutes: 20, blurb: "Build the legs that put you above the net.", steps: S(
    ["Squat jumps", "3 x 12. Sit back, drive up, land softly on the balls of your feet."], ["Step-up jumps", "3 x 10 per leg on a sturdy bench. Explode up, control the way down."],
    ["Split squat jumps", "3 x 8 per leg. Keep your chest tall and switch legs in the air."], ["Calf raises", "3 x 20. Pause at the top for one second."], ["Wall sit", "3 x 40 seconds. Thighs parallel to the floor, back flat on the wall."]) },
  { id: "b-core", kind: "body", title: "Core and Rotation", level: "Beginner", minutes: 15, blurb: "A strong middle makes every swing and dig stronger.", steps: S(
    ["Plank", "3 x 40 seconds. Straight line from head to heels."], ["Russian twists", "3 x 20. Turn your shoulders, not just your arms."], ["Dead bug", "3 x 12. Keep your lower back pressed into the floor."],
    ["Side plank", "3 x 30 seconds per side. Stack your hips."], ["Mountain climbers", "3 x 30 seconds. Fast feet, steady hips."]) },
  { id: "b-shoulder", kind: "body", title: "Shoulder Armor", level: "Beginner", minutes: 15, blurb: "Protect your hitting shoulder and keep it healthy.", steps: S(
    ["Band external rotation", "3 x 15 per arm. Elbow tucked to your side."], ["Scapular push-ups", "3 x 12. Move only your shoulder blades."], ["Y-T-W raises", "2 x 10 each. Light weight, slow control."],
    ["Wall slides", "3 x 12. Keep forearms on the wall."], ["Thoracic rotation", "2 x 8 per side. Open your chest toward the ceiling."]) },
  { id: "b-legs", kind: "body", title: "Explosive Legs", level: "Intermediate", minutes: 25, blurb: "Plyometrics for a higher approach jump.", steps: S(
    ["Lateral bounds", "3 x 10. Land on one leg and hold for a second."], ["Broad jumps", "4 x 5. Jump far, stick the landing."], ["Single-leg RDL", "3 x 8 per leg. Hinge at the hips, flat back."],
    ["Jump lunges", "3 x 10. Land softly and switch quickly."], ["Depth jumps", "3 x 6 from a low box. Touch down and spring up immediately."]) },
  { id: "b-mobility", kind: "body", title: "Mobility and Recovery", level: "Beginner", minutes: 12, blurb: "Cool down, stretch and be ready for the next game.", steps: S(
    ["Hip flexor stretch", "2 x 40 seconds per side."], ["Hamstring stretch", "2 x 40 seconds per leg."], ["Ankle circles", "10 each direction, both feet."], ["Cat-cow", "10 slow reps, breathing deeply."], ["Child's pose", "Hold for one minute and relax."]) },

  { id: "v-serve", kind: "volleyball", title: "Serve Fundamentals", level: "Beginner", minutes: 25, blurb: "A reliable serve is the easiest point you can win.", steps: S(
    ["Consistent toss", "20 tosses with no swing. The ball should land in the same spot every time."], ["Float serve contact", "Hit the center of the ball with a firm palm and stop your hand."],
    ["Target zones", "Serve 10 balls to the deep corners, then 10 to the short zones."], ["Serve routine", "Same breath, bounce and toss before every serve."], ["Jump serve approach", "Practice a 3-step approach and toss before adding the jump."]) },
  { id: "v-pass", kind: "volleyball", title: "Passing (Platform)", level: "Beginner", minutes: 25, blurb: "Clean passes make everything else possible.", steps: S(
    ["Ready position", "Feet wider than shoulders, weight on the balls of your feet, arms low."], ["Platform", "Thumbs side by side, arms straight, shoulders over the ball."],
    ["Wall passes", "50 passes against a wall. Keep every ball at head height."], ["Partner passing", "30 passes to a partner's target hand, moving left and right."], ["Serve receive footwork", "Shuffle to the ball, stop, then pass to the setter's spot."]) },
  { id: "v-set", kind: "volleyball", title: "Setting", level: "Intermediate", minutes: 30, blurb: "Hands, footwork and tempo for the heart of the team.", steps: S(
    ["Hand shape", "Make a triangle with your fingers and thumbs above your forehead."], ["Wall setting", "50 sets against a wall, aiming for the same point."],
    ["Footwork to target", "Move to the pass, square your hips to the target, then set."], ["Back set", "Reach back over your head and keep your hips pushing forward."], ["Jump set", "Time your jump so you set at the top and land balanced."]) },
  { id: "v-attack", kind: "volleyball", title: "Attacking", level: "Intermediate", minutes: 30, blurb: "Approach, arm swing and shot selection.", steps: S(
    ["Four-step approach", "Left, right, left-right for right-handed hitters. Build speed on the last two steps."], ["Arm swing", "Pull your elbow high, snap through the ball, finish across your body."],
    ["Hit the high ball", "Contact the ball at full arm extension in front of your hitting shoulder."], ["Line and cross shots", "Alternate 10 hits down the line and 10 cross court."], ["Beat the block", "Practice hitting off the block's hands and deep corners."]) },
  { id: "v-defense", kind: "volleyball", title: "Blocking and Defense", level: "Advanced", minutes: 30, blurb: "Read the hitter, close the net and keep the ball alive.", steps: S(
    ["Block footwork", "Shuffle or cross-step along the net, then load and jump."], ["Block timing", "Jump slightly after the hitter starts their swing."], ["Dig position", "Low, balanced and platform angled to your target."],
    ["Read the hitter", "Watch the shoulders and approach to guess where the ball is going."], ["Transition", "After every touch, move quickly to your next role and call the ball."]) },

  { id: "v-foot", kind: "volleyball", title: "Footwork and Court Movement", level: "Beginner", minutes: 20, blurb: "Get to every ball one step earlier.", steps: S(
    ["Split step", "Small hop as the opponent contacts the ball, 30 reps."], ["Shuffle lines", "Side-to-side shuffles along the attack line, 4 x 30 seconds."], ["Crossover run", "Run to the corner and back, staying low and balanced."],
    ["Drop step", "Step back, turn and track a deep ball over your shoulder."], ["React drill", "A partner points a direction; you move there and set your feet."]) },
  { id: "v-receive", kind: "volleyball", title: "Serve Receive Patterns", level: "Intermediate", minutes: 30, blurb: "Organize the team so the first ball is always clean.", steps: S(
    ["W formation basics", "Learn the five-player W and who covers which zone."], ["Seam calls", "Practice calling 'mine' early for balls between two players."], ["Platform angle", "Angle your platform to the setter's target, not your feet."],
    ["Pass and approach", "Hitters pass, then immediately start their approach."], ["Pressure serves", "Receive 20 hard serves and count your good passes."]) },
  { id: "v-jserve", kind: "volleyball", title: "Jump Float and Spin Serves", level: "Advanced", minutes: 35, blurb: "Add pace and movement to your serve.", steps: S(
    ["Toss for a jump serve", "Toss in front of your hitting arm, 2 to 3 meters high."], ["Approach rhythm", "Three or four steps, timed so you jump as the ball peaks."], ["Jump float", "Hit through the center of the ball with a stiff wrist."],
    ["Topspin contact", "Roll your hand over the top of the ball for spin."], ["Serve under pressure", "Serve 10 in a row to a zone, restart after a miss."]) },
  { id: "b-balance", kind: "body", title: "Balance and Landing Control", level: "Beginner", minutes: 15, blurb: "Land safely and stay stable after every jump.", steps: S(
    ["Single-leg stand", "3 x 30 seconds per leg, eyes forward."], ["Soft landing drill", "10 small jumps, land on both feet and hold for 2 seconds."], ["Single-leg landing", "8 per leg, knee over toes, no wobble."],
    ["Bosu or pillow squats", "3 x 10 on an unstable surface if you have one."], ["Hop and stick", "Hop forward and sideways and freeze on each landing."]) },
  { id: "b-agility", kind: "body", title: "Speed and Agility Ladder", level: "Intermediate", minutes: 20, blurb: "Quick feet for defense and transition.", steps: S(
    ["Two feet in each box", "4 passes. Stay light and quick."], ["Lateral in-out", "4 passes each direction."], ["Icky shuffle", "4 passes. Keep your chest up."], ["Hurdle hops", "3 x 6 small hurdles, minimal ground contact."], ["Sprint and stop", "6 x 10 meter sprints, decelerate in three steps."]) },
  { id: "v-tactics", kind: "volleyball", title: "Rotations and Game Awareness", level: "Intermediate", minutes: 25, blurb: "Know where to stand and what to call.", steps: S(
    ["Rotation order", "Walk through all six rotations and say each player's job."], ["Overlap rules", "Learn which players must be in front of or behind others at the serve."], ["Calling the ball", "Practice loud, early calls: mine, out, short."],
    ["Reading the setter", "Watch the setter's hips to guess where the set goes."], ["Scout and adjust", "After each set, note the opponent's best hitter and adapt."]) },
];

const CAT: Record<string, string> = { "b-jump": "Strength", "b-core": "Strength", "b-shoulder": "Prevention", "b-legs": "Strength", "b-mobility": "Prevention", "b-balance": "Prevention", "b-agility": "Speed",
  "v-serve": "Serving", "v-pass": "Passing", "v-set": "Setting", "v-attack": "Attacking", "v-defense": "Defense", "v-foot": "Movement", "v-receive": "Passing", "v-jserve": "Serving", "v-tactics": "Tactics" };
export const LEARN: LearnItem[] = RAW.map((i) => ({ ...i, cat: CAT[i.id] ?? "General" }));

export function learnStats(rows: { item_id: string; done: number[] }[]) {
  let total = 0, done = 0, items = 0;
  for (const it of LEARN) {
    const n = Math.min(rows.find((r) => r.item_id === it.id)?.done.length ?? 0, it.steps.length);
    total += it.steps.length; done += n; if (n === it.steps.length) items++;
  }
  return { total, done, items, pct: total ? Math.round((done / total) * 100) : 0 };
}
