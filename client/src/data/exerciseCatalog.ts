import { Exercise } from "../types";
import { withExerciseDemo } from "./exerciseDemos";
import { defaultExercises } from "./defaultGymData";

type CompactExerciseSpec = [
  id: string,
  name: string,
  category: "Chest" | "Back" | "Shoulders" | "Biceps" | "Triceps" | "Legs" | "Core",
  muscleGroup: string,
  equipment: string,
  difficulty: "Beginner" | "Intermediate" | "Advanced",
  description: string
];

const additionalSpecs: CompactExerciseSpec[] = [
  // CHEST (18+)
  ["decline-barbell-press", "Decline Barbell Bench Press", "Chest", "Lower Chest", "Barbell", "Intermediate", "Emphasizes the sternal head of the pectoralis major with reduced anterior deltoid demand."],
  ["decline-dumbbell-press", "Decline Dumbbell Press", "Chest", "Lower Chest", "Dumbbell", "Intermediate", "Allows independent arm path and deep lower pectoral stretch."],
  ["dumbbell-bench-press", "Flat Dumbbell Bench Press", "Chest", "Mid Chest", "Dumbbell", "Beginner", "Builds balanced horizontal pressing strength and shoulder stability."],
  ["dumbbell-fly", "Flat Dumbbell Fly", "Chest", "Pectoralis Major", "Dumbbell", "Beginner", "Single-joint horizontal adduction movement for chest hypertrophy."],
  ["incline-dumbbell-fly", "Incline Dumbbell Fly", "Chest", "Upper Chest", "Dumbbell", "Intermediate", "Targets clavicular chest fibers through a controlled wide arc."],
  ["incline-barbell-press", "Incline Barbell Bench Press", "Chest", "Upper Chest", "Barbell", "Intermediate", "Heavy compound upper-chest press performed on a 30-degree incline."],
  ["pec-deck-fly", "Pec Deck Machine Fly", "Chest", "Inner Chest", "Machine", "Beginner", "Guided machine isolation with constant resistance through peak contraction."],
  ["machine-chest-press", "Seated Machine Chest Press", "Chest", "Mid Chest", "Machine", "Beginner", "Fixed-path pressing for safe high-effort failure sets."],
  ["incline-machine-press", "Plate-Loaded Incline Press", "Chest", "Upper Chest", "Machine", "Beginner", "Converging plate-loaded press focused on upper chest."],
  ["low-to-high-cable-fly", "Low-to-High Cable Fly", "Chest", "Upper Chest", "Cable", "Intermediate", "Upward cable sweep aligning directly with clavicular pec fibers."],
  ["high-to-low-cable-fly", "High-to-Low Cable Crossover", "Chest", "Lower Chest", "Cable", "Beginner", "Downward cable arc targeting lower and outer chest."],
  ["svend-press", "Plate Svend Press", "Chest", "Inner Chest", "Other", "Beginner", "Isometric squeeze press reinforcing pectoral adduction tension."],
  ["weighted-push-ups", "Weighted Push-Up", "Chest", "Chest & Core", "Bodyweight", "Intermediate", "Progressive overload push-up variation using a weight plate or vest."],
  ["deficit-push-ups", "Deficit Push-Up", "Chest", "Pectoralis Major", "Bodyweight", "Intermediate", "Extended range-of-motion push-up on parallettes or dumbbells."],
  ["diamond-push-ups", "Close-Grip Diamond Push-Up", "Chest", "Inner Chest & Triceps", "Bodyweight", "Intermediate", "Narrow-hand push-up shifting load toward inner chest and triceps."],
  ["floor-press", "Barbell Floor Press", "Chest", "Mid Chest & Triceps", "Barbell", "Intermediate", "Partial-range press eliminating leg drive and overloading lockout."],
  ["smith-incline-press", "Smith Machine Incline Press", "Chest", "Upper Chest", "Machine", "Beginner", "Guided bar path ideal for controlled hypertrophy reps."],
  ["dumbbell-pullover", "Dumbbell Chest Pullover", "Chest", "Chest & Lats", "Dumbbell", "Intermediate", "Overhead extension stretching both lower pecs and lats."],

  // BACK (22+)
  ["pull-ups", "Bodyweight Pull-Up", "Back", "Latissimus Dorsi", "Bodyweight", "Intermediate", "Vertical pulling staple for upper-back width and arm strength."],
  ["weighted-pull-ups", "Weighted Pull-Up", "Back", "Latissimus Dorsi", "Bodyweight", "Advanced", "Added external load via dip belt for high-tension vertical pulling."],
  ["chin-ups", "Underhand Chin-Up", "Back", "Lats & Biceps", "Bodyweight", "Intermediate", "Supinated vertical pull maximizing biceps contribution and lower-lat stretch."],
  ["neutral-grip-pull-ups", "Neutral-Grip Pull-Up", "Back", "Lats & Brachialis", "Bodyweight", "Intermediate", "Shoulder-friendly parallel-grip vertical pull."],
  ["pendlay-row", "Pendlay Barbell Row", "Back", "Upper & Mid Back", "Barbell", "Advanced", "Explosive dead-stop row from the floor for upper-back power."],
  ["t-bar-row", "Chest-Supported T-Bar Row", "Back", "Rhomboids & Mid Traps", "Machine", "Intermediate", "Heavy horizontal row with chest support to isolate mid-back thickness."],
  ["single-arm-dumbbell-row", "Single-Arm Dumbbell Row", "Back", "Latissimus Dorsi", "Dumbbell", "Beginner", "Unilateral row allowing full scapular protraction and hip-pocket pull."],
  ["seated-cable-row", "Seated Cable Row (V-Bar)", "Back", "Mid Back & Lats", "Cable", "Beginner", "Controlled horizontal pull targeting rhomboids, traps, and lats."],
  ["wide-grip-cable-row", "Wide-Grip Seated Cable Row", "Back", "Upper Back & Rear Delts", "Cable", "Beginner", "Flared-elbow horizontal row hitting upper traps and rear deltoids."],
  ["straight-arm-pulldown", "Straight-Arm Cable Pulldown", "Back", "Latissimus Dorsi", "Cable", "Beginner", "Pure shoulder-extension lat isolation without biceps fatigue."],
  ["close-grip-lat-pulldown", "Close-Grip Neutral Lat Pulldown", "Back", "Lower Lats", "Cable", "Beginner", "Neutral-attachment pulldown emphasizing lower lat sweep."],
  ["single-arm-lat-pulldown", "Single-Arm Cable Pulldown", "Back", "Latissimus Dorsi", "Cable", "Intermediate", "Unilateral kneeling pulldown aligning directly with lat fibers."],
  ["meadows-row", "Landmine Meadows Row", "Back", "Upper Back & Lats", "Barbell", "Advanced", "Staggered landmine row giving deep scapular stretch."],
  ["rack-pull", "Barbell Rack Pull", "Back", "Traps & Erectors", "Barbell", "Advanced", "Elevated partial deadlift overloading upper-back and grip strength."],
  ["sumo-deadlift", "Sumo Barbell Deadlift", "Back", "Posterior Chain & Adductors", "Barbell", "Advanced", "Wide-stance deadlift reducing torso angle and emphasizing quads and glutes."],
  ["back-extension", "45-Degree Back Extension", "Back", "Erector Spinae", "Bodyweight", "Beginner", "Posterior-chain hinge strengthening spinal erectors and glutes."],
  ["inverted-row", "Bodyweight Inverted Row", "Back", "Mid Back & Rear Delts", "Bodyweight", "Beginner", "Horizontal bodyweight pull using a rack barbell or rings."],
  ["machine-high-row", "Plate-Loaded High Row", "Back", "Lats & Teres Major", "Machine", "Beginner", "Angled converging pull for upper-lat development."],
  ["renegade-row", "Dumbbell Renegade Row", "Back", "Back & Anti-Rotation Core", "Dumbbell", "Intermediate", "Plank-position unilateral row combining core stability with pulling."],
  ["kelso-shrug", "Incline Bench Kelso Shrug", "Back", "Mid Traps & Rhomboids", "Dumbbell", "Intermediate", "Scapular retraction isolation performed chest-down on an incline bench."],
  ["barbell-shrug", "Barbell Trap Shrug", "Back", "Upper Trapezius", "Barbell", "Beginner", "Heavy vertical scapular elevation for upper-trap thickness."],
  ["dumbbell-shrug", "Dumbbell Trap Shrug", "Back", "Upper Trapezius", "Dumbbell", "Beginner", "Natural-path shoulder shrug focusing on upper traps."],

  // SHOULDERS (18+)
  ["overhead-press", "Standing Barbell Overhead Press", "Shoulders", "Anterior & Medial Deltoid", "Barbell", "Intermediate", "Strict standing vertical press building total shoulder and core strength."],
  ["seated-dumbbell-press", "Seated Dumbbell Shoulder Press", "Shoulders", "Deltoids & Triceps", "Dumbbell", "Beginner", "High-stability vertical press allowing natural scapular plane alignment."],
  ["push-press", "Barbell Push Press", "Shoulders", "Full Deltoid & Power", "Barbell", "Advanced", "Explosive hip-assisted overhead press allowing supramaximal loads."],
  ["machine-shoulder-press", "Machine Overhead Press", "Shoulders", "Anterior Deltoid", "Machine", "Beginner", "Guided vertical press ideal for controlled volume."],
  ["cable-lateral-raise", "Single-Arm Cable Lateral Raise", "Shoulders", "Lateral Deltoid", "Cable", "Beginner", "Constant-tension lateral abduction from behind or across the body."],
  ["machine-lateral-raise", "Machine Lateral Raise", "Shoulders", "Lateral Deltoid", "Machine", "Beginner", "Isolates the medial deltoid with matched resistance curve."],
  ["upright-row-ez", "Wide-Grip EZ-Bar Upright Row", "Shoulders", "Lateral Delts & Traps", "Barbell", "Intermediate", "Shoulder-width pull targeting side delts without wrist strain."],
  ["front-dumbbell-raise", "Alternating Dumbbell Front Raise", "Shoulders", "Anterior Deltoid", "Dumbbell", "Beginner", "Controlled shoulder flexion isolating the front deltoid head."],
  ["cable-front-raise", "Rope Cable Front Raise", "Shoulders", "Anterior Deltoid", "Cable", "Beginner", "Continuous-tension anterior deltoid isolation."],
  ["reverse-pec-deck", "Reverse Pec Deck Fly", "Shoulders", "Posterior Deltoid", "Machine", "Beginner", "Dedicated machine horizontal abduction for rear delts."],
  ["bent-over-rear-delt-fly", "Chest-Supported Rear Delt Fly", "Shoulders", "Posterior Deltoid", "Dumbbell", "Beginner", "Eliminates lower-back momentum while isolating rear delts."],
  ["face-pulls", "Rope Cable Face Pull", "Shoulders", "Rear Delts & External Rotators", "Cable", "Beginner", "Essential shoulder-health horizontal pull with external rotation."],
  ["landmine-press", "Single-Arm Landmine Press", "Shoulders", "Front Deltoid & Upper Chest", "Barbell", "Intermediate", "Arced pressing path friendly to restricted overhead mobility."],
  ["lu-raise", "Full-Range Lu Raise", "Shoulders", "Complete Deltoids", "Dumbbell", "Intermediate", "Lateral raise continuing smoothly overhead to work traps and delts."],
  ["cuban-press", "Dumbbell Cuban Press", "Shoulders", "Rotator Cuff & Delts", "Dumbbell", "Intermediate", "Combines upright row, external rotation, and overhead press."],
  ["handstand-hold", "Wall Handstand Push-Up", "Shoulders", "Deltoids & Triceps", "Bodyweight", "Advanced", "Inverted bodyweight vertical press demanding balance and raw strength."],

  // BICEPS (16+)
  ["barbell-curl", "Standing Barbell Curl", "Biceps", "Biceps Brachii", "Barbell", "Beginner", "Classic bilateral elbow flexor builder for overall arm mass."],
  ["ez-bar-curl", "EZ-Bar Biceps Curl", "Biceps", "Biceps Brachii", "Barbell", "Beginner", "Angled grip reducing wrist and forearm strain during heavy curls."],
  ["incline-dumbbell-curl", "Incline Bench Dumbbell Curl", "Biceps", "Long Head Biceps", "Dumbbell", "Intermediate", "Places the shoulder in extension for a deep long-head biceps stretch."],
  ["hammer-curls", "Dumbbell Hammer Curl", "Biceps", "Brachialis & Forearms", "Dumbbell", "Beginner", "Neutral-grip curl building outer-arm thickness and brachioradialis."],
  ["preacher-curl-ez", "EZ-Bar Preacher Curl", "Biceps", "Short Head Biceps", "Barbell", "Beginner", "Bench-supported curl preventing body swing and isolating mid-range flexion."],
  ["machine-preacher-curl", "Machine Preacher Curl", "Biceps", "Biceps Brachii", "Machine", "Beginner", "Smooth resistance profile through full elbow flexion."],
  ["concentration-curl", "Seated Concentration Curl", "Biceps", "Biceps Peak", "Dumbbell", "Beginner", "Strict single-arm seated curl braced against the inner thigh."],
  ["spider-curl", "Chest-Supported Spider Curl", "Biceps", "Short Head Biceps", "Dumbbell", "Intermediate", "Incline-bench curl emphasizing peak contraction in the shortened position."],
  ["cable-curl", "Straight-Bar Cable Curl", "Biceps", "Biceps Brachii", "Cable", "Beginner", "Constant cable tension from bottom stretch to full contraction."],
  ["bayesian-cable-curl", "Bayesian Behind-Body Cable Curl", "Biceps", "Long Head Biceps", "Cable", "Intermediate", "Facing away from the pulley loads the biceps at maximum stretch."],
  ["rope-hammer-curl", "Cable Rope Hammer Curl", "Biceps", "Brachialis & Forearms", "Cable", "Beginner", "Neutral-grip cable curl with smooth resistance throughout."],
  ["zottman-curl", "Dumbbell Zottman Curl", "Biceps", "Biceps & Forearm Extensors", "Dumbbell", "Intermediate", "Supinated concentric curl paired with pronated eccentric lowering."],
  ["reverse-barbell-curl", "Reverse-Grip Barbell Curl", "Biceps", "Brachioradialis & Forearms", "Barbell", "Beginner", "Pronated curl targeting forearms and outer upper arm."],
  ["waiter-curl", "Two-Hand Dumbbell Waiter Curl", "Biceps", "Short Head Biceps", "Dumbbell", "Beginner", "Palm-under-plate grip maximizing supination focus."],
  ["cross-body-hammer-curl", "Cross-Body Hammer Curl", "Biceps", "Brachialis", "Dumbbell", "Beginner", "Alternating diagonal curl focusing on brachialis thickness."],
  ["wrist-curl", "Seated Barbell Wrist Curl", "Biceps", "Forearm Flexors", "Barbell", "Beginner", "Isolated wrist flexion building grip endurance and forearm size."],

  // TRICEPS (15+)
  ["tricep-pushdowns", "Rope Tricep Pushdown", "Triceps", "Lateral & Medial Head", "Cable", "Beginner", "Fundamental cable extension flaring the rope at bottom lockout."],
  ["vbar-pushdown", "V-Bar Tricep Pushdown", "Triceps", "Triceps Brachii", "Cable", "Beginner", "Rigid angled bar allowing heavier controlled pushdowns."],
  ["reverse-grip-pushdown", "Reverse-Grip Tricep Pushdown", "Triceps", "Medial Triceps Head", "Cable", "Beginner", "Underhand pushdown emphasizing medial head control."],
  ["skull-crushers", "EZ-Bar Skull Crusher", "Triceps", "Long & Lateral Heads", "Barbell", "Intermediate", "Lying barbell extension lowered behind the forehead for deep stretch."],
  ["dumbbell-skull-crusher", "Incline Dumbbell Skull Crusher", "Triceps", "Long Head Triceps", "Dumbbell", "Intermediate", "Independent dumbbell extension lowering past the ears."],
  ["overhead-cable-extension", "Overhead Cable Rope Extension", "Triceps", "Long Head Triceps", "Cable", "Beginner", "Full overhead shoulder flexion maximizing long-head hypertrophy."],
  ["single-arm-overhead-ext", "Single-Arm Dumbbell Overhead Extension", "Triceps", "Long Head Triceps", "Dumbbell", "Beginner", "Unilateral overhead stretch correcting left-right imbalances."],
  ["close-grip-bench", "Close-Grip Barbell Bench Press", "Triceps", "Triceps & Inner Chest", "Barbell", "Intermediate", "Heavy compound pressing movement loading all three triceps heads."],
  ["jm-press", "Barbell JM Press", "Triceps", "Triceps Brachii", "Barbell", "Advanced", "Hybrid close-grip press and extension for lockout strength."],
  ["tricep-dips", "Upright Parallel Bar Dips", "Triceps", "Triceps & Anterior Delts", "Bodyweight", "Intermediate", "Vertical torso bodyweight dip focusing on triceps extension."],
  ["bench-dips", "Elevated Bench Dip", "Triceps", "Triceps Brachii", "Bodyweight", "Beginner", "Accessible triceps bodyweight movement with feet elevated."],
  ["cable-kickback", "Single-Arm Cable Kickback", "Triceps", "Lateral & Long Heads", "Cable", "Beginner", "Zero-gravity-gap kickback aligning resistance at peak lockout."],
  ["katana-extension", "Dual Cable Katana Extension", "Triceps", "Long Head Triceps", "Cable", "Intermediate", "Crossed-cable overhead extension matching anatomical arm path."],
  ["tate-press", "Flat Dumbbell Tate Press", "Triceps", "Medial & Lateral Heads", "Dumbbell", "Intermediate", "Elbows-out dumbbell press targeting medial triceps stability."],
  ["machine-tricep-dip", "Seated Machine Tricep Dip", "Triceps", "Triceps Brachii", "Machine", "Beginner", "Controlled seated pressing machine isolating triceps without wrist strain."],

  // LEGS (28+)
  ["front-squat", "Barbell Front Squat", "Legs", "Quadriceps & Upper Back", "Barbell", "Advanced", "Upright torso squat placing heavy emphasis on quads and thoracic bracing."],
  ["goblet-squat", "Dumbbell Goblet Squat", "Legs", "Quadriceps & Core", "Dumbbell", "Beginner", "Front-loaded squat teaching upright depth and knee tracking."],
  ["hack-squat", "Machine Hack Squat", "Legs", "Quadriceps", "Machine", "Intermediate", "Back-supported sled squat maximizing safe quad knee flexion."],
  ["pendulum-squat", "Pendulum Squat Machine", "Legs", "Quadriceps", "Machine", "Intermediate", "Arced-path squat delivering extreme quad tension in deep flexion."],
  ["bulgarian-split-squat", "Dumbbell Bulgarian Split Squat", "Legs", "Quads & Glutes", "Dumbbell", "Intermediate", "Rear-foot-elevated unilateral squat correcting strength asymmetries."],
  ["walking-lunges", "Dumbbell Walking Lunge", "Legs", "Quads & Glutes", "Dumbbell", "Beginner", "Dynamic unilateral stride developing single-leg strength and balance."],
  ["reverse-lunge", "Barbell Reverse Lunge", "Legs", "Quads & Glutes", "Barbell", "Intermediate", "Knee-friendly backward step lunge loading front hip and quad."],
  ["step-ups", "Weighted Box Step-Up", "Legs", "Glutes & Quads", "Dumbbell", "Beginner", "Controlled single-leg ascent onto a knee-height box."],
  ["sissy-squat", "Weighted Sissy Squat", "Legs", "Rectus Femoris & Quads", "Bodyweight", "Advanced", "Extreme knee-flexion movement emphasizing distal quad stretch."],
  ["leg-extensions", "Seated Leg Extension", "Legs", "Quadriceps", "Machine", "Beginner", "Open-chain quad isolation hitting all four quadriceps heads."],
  ["romanian-deadlift", "Romanian Deadlift", "Legs", "Hamstrings & Glutes", "Barbell", "Intermediate", "Hip-hinge barbell pull loading hamstrings in a deep stretch."],
  ["dumbbell-rdl", "Dumbbell Romanian Deadlift", "Legs", "Hamstrings & Glutes", "Dumbbell", "Beginner", "Flexible-path hip hinge building posterior-chain control."],
  ["single-leg-rdl", "Single-Leg Dumbbell RDL", "Legs", "Hamstrings & Balance", "Dumbbell", "Intermediate", "Unilateral hinge challenging hip stability and hamstring length."],
  ["stiff-leg-deadlift", "Stiff-Legged Barbell Deadlift", "Legs", "Hamstrings", "Barbell", "Advanced", "Minimal-knee-bend floor pull targeting upper and mid hamstrings."],
  ["leg-curls", "Lying Leg Curl", "Legs", "Hamstrings", "Machine", "Beginner", "Prone knee-flexion machine isolating biceps femoris and semitendinosus."],
  ["seated-leg-curl", "Seated Leg Curl", "Legs", "Hamstrings", "Machine", "Beginner", "Flexed-hip knee curl putting hamstrings under greater stretch."],
  ["nordic-hamstring-curl", "Nordic Hamstring Curl", "Legs", "Eccentric Hamstrings", "Bodyweight", "Advanced", "Bodyweight eccentric knee flexion proven to reduce sprint hamstring strains."],
  ["hip-thrust", "Barbell Hip Thrust", "Legs", "Gluteus Maximus", "Barbell", "Intermediate", "Horizontal hip-extension lift maximizing glute load at lockout."],
  ["glute-bridge", "Single-Leg Glute Bridge", "Legs", "Glutes & Core", "Bodyweight", "Beginner", "Floor-based unilateral hip extension activating glute max."],
  ["cable-pull-through", "Cable Rope Pull-Through", "Legs", "Glutes & Hamstrings", "Cable", "Beginner", "Low-axial-load hip hinge teaching crisp glute lockout."],
  ["hip-abduction-machine", "Seated Hip Abduction Machine", "Legs", "Glute Medius", "Machine", "Beginner", "Targets lateral glutes for pelvic and running knee stability."],
  ["hip-adduction-machine", "Seated Hip Adduction Machine", "Legs", "Adductors", "Machine", "Beginner", "Strengthens inner thigh adductors critical for squat drive."],
  ["kettlebell-swing", "Russian Kettlebell Swing", "Legs", "Posterior Chain & Conditioning", "Other", "Intermediate", "Explosive hip snap building hamstring power and aerobic work capacity."],
  ["standing-calf-raise", "Standing Machine Calf Raise", "Legs", "Gastrocnemius", "Machine", "Beginner", "Straight-knee plantar flexion with full bottom pause."],
  ["seated-calf-raise", "Seated Calf Raise", "Legs", "Soleus", "Machine", "Beginner", "Bent-knee plantar flexion targeting the deep soleus muscle."],
  ["donkey-calf-raise", "Smith Machine Donkey Calf Raise", "Legs", "Gastrocnemius", "Machine", "Intermediate", "Hinged-hip calf raise maximizing ankle dorsiflexion stretch."],
  ["tibialis-raise", "Wall Bodyweight Tibialis Raise", "Legs", "Tibialis Anterior", "Bodyweight", "Beginner", "Dorsiflexion strength protecting runners from shin splints."],
  ["sled-push", "Heavy Prowler Sled Push", "Legs", "Quads & Conditioning", "Other", "Intermediate", "Concentric-only lower-body drive with minimal next-day soreness."],

  // CORE (20+)
  ["hanging-leg-raise", "Hanging Straight-Leg Raise", "Core", "Lower Abs & Hip Flexors", "Bodyweight", "Intermediate", "Strict hanging pelvic curl bringing toes smoothly toward the bar."],
  ["hanging-knee-raise", "Hanging Knee Raise", "Core", "Rectus Abdominis", "Bodyweight", "Beginner", "Controlled bar hang curling pelvis upward without swinging."],
  ["cable-crunch", "Kneeling Rope Cable Crunch", "Core", "Rectus Abdominis", "Cable", "Beginner", "Loadable spinal flexion allowing measurable progressive overload on abs."],
  ["plank", "Forearm Isometric Plank", "Core", "Deep Transverse Abdominis", "Bodyweight", "Beginner", "Full-body anti-extension brace holding ribs down and glutes tight."],
  ["side-plank", "Elevated Side Plank", "Core", "Obliques & Quadratus Lumborum", "Bodyweight", "Beginner", "Lateral core stability protecting the spine during unilateral running."],
  ["pallof-press", "Standing Cable Pallof Press", "Core", "Anti-Rotation Obliques", "Cable", "Beginner", "Anti-rotation press resisting horizontal cable pull."],
  ["russian-twist", "Weighted Plate Russian Twist", "Core", "Internal & External Obliques", "Other", "Beginner", "Controlled rotational trunk control with light plate or medicine ball."],
  ["decline-situp", "Weighted Decline Sit-Up", "Core", "Rectus Abdominis", "Bodyweight", "Intermediate", "Full-range trunk flexion on a decline bench."],
  ["dead-bug", "Contralateral Dead Bug", "Core", "Deep Core & Lumbar Control", "Bodyweight", "Beginner", "Supine limb extension keeping lower back glued to the floor."],
  ["hollow-body-hold", "Gymnastic Hollow Body Hold", "Core", "Anterior Core", "Bodyweight", "Intermediate", "Isometric posterior pelvic tilt holding legs and shoulders off the floor."],
  ["woodchopper", "High-to-Low Cable Woodchopper", "Core", "Obliques & Transverse Core", "Cable", "Intermediate", "Diagonal rotational power movement connecting hips and trunk."],
  ["l-sit-hold", "Parallel Bar L-Sit Hold", "Core", "Abs, Hip Flexors & Quads", "Bodyweight", "Advanced", "Unsupported isometric hold demanding strong abdominal compression."],
  ["dragon-flag", "Negative Dragon Flag", "Core", "Total Anterior Core", "Bodyweight", "Advanced", "Full-body lever lowering under strict spinal control."],
  ["bicycle-crunch", "Tempo Bicycle Crunch", "Core", "Obliques & Abs", "Bodyweight", "Beginner", "Slow alternating thoracic rotation avoiding neck pulling."],
  ["copenhagen-plank", "Copenhagen Adductor Plank", "Core", "Adductors & Lateral Core", "Bodyweight", "Advanced", "Bench-supported side plank strengthening groin and running stability."],
  ["bird-dog", "Quadruped Bird-Dog Hold", "Core", "Lumbar & Glute Stability", "Bodyweight", "Beginner", "Anti-rotation quadruped extension synchronizing glutes and lats."],
  ["suitcase-carry", "Single-Arm Heavy Suitcase Carry", "Core", "Obliques & Grip", "Dumbbell", "Beginner", "Loaded walking anti-lateral-flexion drill."],
  ["farmers-walk", "Heavy Dumbbell Farmer's Walk", "Core", "Traps, Grip & Core", "Dumbbell", "Beginner", "Full-body loaded carry building trunk stiffness and work capacity."],
  ["reverse-crunch", "Incline Bench Reverse Crunch", "Core", "Lower Abdominals", "Bodyweight", "Beginner", "Curved spinal flexion rolling hips smoothly off an incline bench."],
  ["vacuum-hold", "Diaphragmatic Stomach Vacuum", "Core", "Transverse Abdominis", "Bodyweight", "Beginner", "Deep abdominal wall activation training waist control."]
];

function buildExerciseFromSpec(spec: CompactExerciseSpec): Exercise {
  const [id, name, category, muscleGroup, equipment, difficulty, description] = spec;
  const isCompound = equipment === "Barbell" || category === "Legs" || name.includes("Press") || name.includes("Row") || name.includes("Pull-Up");
  return {
    id,
    name,
    category,
    muscleGroup,
    equipment,
    difficulty,
    description,
    sets: isCompound ? 4 : 3,
    reps: difficulty === "Advanced" ? "6-8" : isCompound ? "8-10" : "10-15",
    restSeconds: isCompound ? 90 : 60,
    muscles: [muscleGroup, category],
    instructions: [
      `Set up with stable stance or bench posture for ${name}.`,
      `Perform the eccentric phase under control for 2 seconds, keeping tension on ${muscleGroup}.`,
      `Drive smoothly through the working range without losing spinal alignment.`
    ],
    tips: [
      "Log every working set weight and reps to track estimated 1RM progression.",
      "Keep breathing rhythm steady; brace core before initiating each rep."
    ],
    mistakes: [
      "Using excessive momentum instead of controlled muscular tension.",
      "Cutting range of motion short on heavier working sets."
    ]
  };
}

// Clean up any copy typos in defaultExercises and merge to 150+ unique exercises
const cleanedDefaults: Exercise[] = defaultExercises.map((ex) => ({
  ...ex,
  description: ex.description.replace("V-taper taper", "V-taper")
}));

const seenIds = new Set(cleanedDefaults.map((e) => e.id));
const generatedExtras: Exercise[] = [];
for (const spec of additionalSpecs) {
  if (!seenIds.has(spec[0])) {
    seenIds.add(spec[0]);
    generatedExtras.push(buildExerciseFromSpec(spec));
  }
}

// Add targeted machine/barbell/cable/kettlebell variants if needed to guarantee 150+ exercises
const extraVariants: CompactExerciseSpec[] = [
  ["smith-bench-press", "Smith Machine Flat Bench Press", "Chest", "Mid Chest", "Machine", "Beginner", "Fixed-barbell bench press for safe heavy pressing without a spotter."],
  ["smith-squat", "Smith Machine Squat", "Legs", "Quadriceps", "Machine", "Beginner", "Forward-foot vertical squat maximizing knee flexion on quads."],
  ["cable-shrug", "Low-Pulley Cable Shrug", "Back", "Upper Trapezius", "Cable", "Beginner", "Constant-tension shrugging movement with angled cable pull."],
  ["trap-bar-deadlift", "Trap Bar (Hex) Deadlift", "Legs", "Quads & Posterior Chain", "Barbell", "Intermediate", "Neutral-handle deadlift balancing knee and hip extension."],
  ["zercher-squat", "Barbell Zercher Squat", "Legs", "Quads, Glutes & Upper Back", "Barbell", "Advanced", "Elbow-crook barbell squat challenging anterior core and thoracic posture."],
  ["split-squat", "Stationary Dumbbell Split Squat", "Legs", "Quads & Glutes", "Dumbbell", "Beginner", "Grounded unilateral squat building single-leg knee stability."],
  ["landmine-rdl", "Landmine Single-Leg RDL", "Legs", "Hamstrings & Glutes", "Barbell", "Intermediate", "Guided-arc single-leg hinge minimizing balance drift."],
  ["cable-lateral-behind", "Behind-the-Back Cable Lateral Raise", "Shoulders", "Lateral Deltoid", "Cable", "Intermediate", "Increases stretch tension at the bottom of shoulder abduction."],
  ["arnold-seated", "Half-Kneeling Arnold Press", "Shoulders", "Deltoids & Core", "Dumbbell", "Intermediate", "Single-leg kneeling press integrating hip stability."],
  ["pin-press", "Rack Pin Bench Press", "Chest", "Mid Chest & Lockout", "Barbell", "Advanced", "Dead-stop barbell press from safety pins to build sticking-point power."],
  ["spoto-press", "Spoto Pause Bench Press", "Chest", "Pectoralis Major", "Barbell", "Advanced", "2-second pause 2 cm above chest eliminating bounce momentum."],
  ["seal-row", "Prone Barbell Seal Row", "Back", "Mid Back & Lats", "Barbell", "Intermediate", "Strict chest-supported horizontal row from an elevated bench."],
  ["pendulum-calf", "Leg Press Toe Press", "Legs", "Calves", "Machine", "Beginner", "High-rep calf extension performed on the 45-degree leg press sled."],
  ["cable-preacher-curl", "Cable Bench Preacher Curl", "Biceps", "Biceps Brachii", "Cable", "Beginner", "Pairs preacher arm support with smooth cable tension."],
  ["cross-cable-tricep", "Cross-Body Dual Cable Triceps Pushdown", "Triceps", "Lateral & Long Heads", "Cable", "Intermediate", "Unilateral angled cable pushdown matching natural elbow path."],
  ["goblet-curtsy-lunge", "Dumbbell Curtsy Lunge", "Legs", "Glute Medius & Quads", "Dumbbell", "Beginner", "Cross-behind lunge emphasizing lateral hip control."],
  ["ab-roller-standing", "Standing Ab Wheel Rollout", "Core", "Rectus Abdominis", "Bodyweight", "Advanced", "Full-length standing anti-extension rollout."],
  ["medicine-ball-slam", "Overhead Medicine Ball Slam", "Core", "Core & Conditioning", "Other", "Beginner", "Explosive full-body hinge slamming a dead-bounce ball."],
  ["box-jump", "Plyometric Box Jump", "Legs", "Explosive Power", "Bodyweight", "Intermediate", "Reactive triple-extension jump onto a sturdy plyo box."],
  ["sled-drag-reverse", "Backward Sled Drag", "Legs", "Quadriceps & Knee Health", "Other", "Beginner", "Low-impact concentric quad pump great for runners."],
  ["pallof-iso-hold", "Split-Stance Pallof Hold", "Core", "Obliques & Hip Stability", "Cable", "Beginner", "Timed anti-rotation isometric hold in a lunge stance."],
  ["seated-good-morning", "Seated Barbell Good Morning", "Back", "Erectors & Adductors", "Barbell", "Intermediate", "Seated hip hinge developing lower-back strength without hamstring limit."],
  ["paused-barbell-squat", "3-Second Paused Back Squat", "Legs", "Quads & Glutes", "Barbell", "Advanced", "Eliminates stretch reflex at the bottom to build raw concentric drive."],
  ["tempo-bench-press", "3-1-0 Tempo Bench Press", "Chest", "Pectoralis Major", "Barbell", "Intermediate", "Three-second controlled eccentric lowering for hypertrophy and technique."]
];

for (const spec of extraVariants) {
  if (!seenIds.has(spec[0])) {
    seenIds.add(spec[0]);
    generatedExtras.push(buildExerciseFromSpec(spec));
  }
}

export const FULL_EXERCISE_CATALOG: Exercise[] = [...cleanedDefaults, ...generatedExtras].map(withExerciseDemo).sort((a, b) =>
  a.name.localeCompare(b.name)
);
