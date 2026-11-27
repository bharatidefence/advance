import type { ModuleId } from "./modules";

export type StatDef = {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
};

export type HighlightDef = {
  icon: "remote" | "bot" | "bolt" | "gauge" | "bell" | "plug" | "eye" | "moon" | "chip" | "zap" | "user" | "log" | "thermal" | "lock" | "home";
  title: string;
  text: string;
};

export type SpecTableDef = {
  title: string;
  columns: string[];
  rows: string[][];
};

export type ModuleStory = {
  id: ModuleId;
  /** Big one-line headline for the hero. */
  headline: string;
  lede: string;
  stats: StatDef[];
  /** Scroll-scrubbed paragraph. Wrap words in *asterisks* to accent them. */
  beat: string;
  highlights: HighlightDef[];
  specs: SpecTableDef[];
};

export const moduleStories: Record<ModuleId, ModuleStory> = {
  dbw: {
    id: "dbw",
    headline: "Drive from afar.",
    lede: "Small electric motors move the tank's own controls. Nobody has to sit inside.",
    stats: [
      { value: 0, label: "Wires cut" },
      { value: 24, suffix: " V", label: "Runs on the tank battery" },
      { value: 20, suffix: " s", label: "Engine shutdown" },
      { value: 60, prefix: ">", suffix: " km/h", label: "Phase 2 speed" },
    ],
    beat: "A driver pulls heavy levers and presses stiff pedals. SENTINEL gives them *electric hands* — so the crew stays *safe*, and the tank can even *drive itself*.",
    highlights: [
      { icon: "remote", title: "Remote drive", text: "Drive, shift, steer and aim from a safe distance." },
      { icon: "bot", title: "Self-driving ready", text: "Autonomous navigation software can take the wheel." },
      { icon: "bolt", title: "Bolt-on, not rebuilt", text: "Clamps onto the existing controls. No permanent change." },
    ],
    specs: [
      {
        title: "Actuation subsystem",
        columns: ["Control", "Actuator", "Travel", "Design note"],
        rows: [
          ["Engine start / stop", "4× PLA relays 24V/20A + DC servo 24V 100W", "0° → 800 RPM idle · shutdown 20 s", "Four relays: fuel, oil, transmission prime and starter-generator. Tapped from the driver panel socket. No wire cutting."],
          ["Clutch", "DC servo 24V/350W + worm gearbox 1:10", "0° → 65° · shaft 5 × 650 mm", "Spring-loaded lever, held steady by the worm gear."],
          ["Brake", "DC servo 24V/450W + worm gearbox 1:10", "0° → 75° · shaft 5 × 550 mm", "The strongest actuator in the kit."],
          ["Throttle", "DC servo 24V/100W + worm gearbox 1:10", "0° → 60° · shaft 5 × 750 mm", "Worm gear holds the throttle firm over rough ground."],
          ["Steering (L & R)", "2× DC servo 24V/250W + cam + worm gearbox", "0° → 90° per lever · shaft 5 × 900 mm", "Two independent actuators — one per track."],
          ["Gear selection", "Stepper 24V/200W + screw rod", "350 mm travel · 200 × 200 mm frame", "Encoder checks gear position. Engages only with the clutch fully pressed."],
          ["Main gun turret", "PMDC motor + rotation encoder", "Fine aim + rapid traverse", "PWM from the MCU. Elevation control built in."],
        ],
      },
    ],
  },

  hmps: {
    id: "hmps",
    headline: "Know every vital.",
    lede: "Old analog gauges only help the crew inside. SENTINEL turns thirteen of them into live digital data.",
    stats: [
      { value: 13, label: "Live parameters" },
      { value: 32, suffix: "-bit", label: "Pressure ADC" },
      { value: 2, label: "Alert destinations: console + BMS" },
    ],
    beat: "A tank's health is written on dials only the crew can read. SENTINEL *reads every one*, turns them into *digital data*, and warns the operator the *moment something drifts*.",
    highlights: [
      { icon: "gauge", title: "Analog to digital", text: "Every dial becomes a clean data stream." },
      { icon: "bell", title: "Instant alerts", text: "Timestamped warnings reach the console and the formation BMS." },
      { icon: "plug", title: "No wire cutting", text: "Signals are tapped from the driver panel sockets." },
    ],
    specs: [],
  },

  aware: {
    id: "aware",
    headline: "See through armour.",
    lede: "Cameras, LiDAR and radar wrap the vehicle. An onboard AI spots threats in every direction.",
    stats: [
      { value: 360, suffix: "°", label: "Continuous coverage" },
      { value: 90, prefix: ">", suffix: "%", label: "Classification accuracy" },
      { value: 5, prefix: "<", suffix: "%", label: "False alarm rate" },
      { value: 6, label: "Threat classes" },
    ],
    beat: "Inside a closed tank, the world shrinks to a few narrow slits. SENTINEL opens *every direction at once* — in the dark, in smoke, in dust — with an *AI that never blinks*.",
    highlights: [
      { icon: "moon", title: "Sees in the dark", text: "Thermal cameras and LiDAR work when eyes cannot." },
      { icon: "chip", title: "Works offline", text: "AI runs on an onboard edge computer. Jamming the radio does not blind it." },
      { icon: "eye", title: "Fails gracefully", text: "If the AI stops, every camera and sensor still works by hand." },
    ],
    specs: [
      {
        title: "Sensor suite",
        columns: ["Sensor", "Position", "Coverage", "Range", "Role"],
        rows: [
          ["CAM-01 EO/IR PTZ", "Commander's cupola", "360° continuous", "Long", "Long-range day and night watch. Auto-zooms on small FPV drones."],
          ["CAM-02 FLIR DVE", "Hull front, driver's compartment", "~60° forward", "Medium", "Night driving and obstacle avoidance."],
          ["CAM-03 Wide-angle ×4", "Front, rear, left and right of the hull", "~120° each", "Short", "Seamless 360° close-in bubble. AI reads all four feeds."],
          ["CAM-04 Zoom CCTV", "Turret / commander position", "Adjustable", "Medium", "Check a suspect target before engaging."],
          ["LiDAR", "Hull mount", "Full sphere", "Medium", "Obstacles and ranging in dust, smoke and darkness."],
          ["Radar (optional)", "Commander's cupola", "360°", "Wide", "All-weather air tracking. Cross-checks the cameras."],
        ],
      },
      {
        title: "Threat classes",
        columns: ["Class", "Examples", "Signature"],
        rows: [
          ["FPV drones", "Commercial and military FPV attack drones", "Small, fast, erratic path, motor heat"],
          ["Loitering munitions", "Switchblade-class, Shahed-class", "Slow sustained flight, distinctive wings"],
          ["Rotary-wing aircraft", "Attack and utility helicopters", "Rotor radar and thermal signature"],
          ["Fixed-wing aircraft", "Strike aircraft, UAVs", "Fast straight path, wing shape on EO/IR"],
          ["Ground vehicles", "Armoured and unarmoured", "Engine heat, shape on EO/IR"],
        ],
      },
      {
        title: "AI performance",
        columns: ["Parameter", "Specification"],
        rows: [
          ["Classification accuracy", "> 90% against a representative target set"],
          ["False alarm rate", "< 5% in representative environments"],
          ["Detection to weapon cue", "< 2 seconds (detection → NSVT slew complete)"],
          ["Tracking", "Multiple threats at once, real-time frame rates"],
          ["Conditions", "Day, night, dust, rain, heat haze, low contrast"],
          ["Compute", "Local NVIDIA-based edge computer. No datalink needed for detection."],
        ],
      },
    ],
  },

  nsvt: {
    id: "nsvt",
    headline: "Lock on. You fire.",
    lede: "The roof gun swings onto a drone in under two seconds. A human decides whether it fires.",
    stats: [
      { value: 2, prefix: "<", suffix: " s", label: "Detection to slew" },
      { value: 360, suffix: "°", label: "Continuous traverse" },
      { value: 2, label: "Steps to authorise fire" },
      { value: 5, label: "Safety layers" },
    ],
    beat: "FPV drones are small, fast and cheap. SENTINEL points the gun *before a human can blink* — then waits for a *person* to make the call.",
    highlights: [
      { icon: "zap", title: "Faster than reaction", text: "Lead-angle maths aims where the drone will be." },
      { icon: "user", title: "Human in the loop", text: "No autonomous discharge. Ever." },
      { icon: "log", title: "Everything logged", text: "Every engagement is recorded with time, target and operator." },
    ],
    specs: [
      {
        title: "Sensor-to-weapon handoff",
        columns: ["Step", "Process", "What happens"],
        rows: [
          ["1", "AI tracking", "Azimuth, elevation and angular rate from the PTZ tracker."],
          ["2", "Lead angle", "Ballistic lead computed from range, speed and predicted path."],
          ["3", "Motor drive", "Target solution becomes PWM commands for azimuth and elevation."],
          ["4", "Closed-loop servo", "Motor encoders keep the barrel locked on an evasive target."],
          ["5", "Operator display", "Bounding box, class, confidence, range, track vector. ACQUIRING / SLEWING / ON TARGET."],
          ["6", "Two-step authorisation", "Confirm the target. Then authorise fire."],
          ["7", "Engagement log", "Timestamp, target data, operator ID, authorisation, discharge confirmation."],
        ],
      },
      {
        title: "Gun drive",
        columns: ["Item", "Specification"],
        rows: [
          ["Azimuth motor", "PMDC geared motor, 24V / 350W / 10 RPM"],
          ["Traverse", "360° continuous"],
          ["Signal tap", "24-pin socket below the gunner's station · RC filter → ADC → MCU · back-EMF protection"],
          ["Installation", "External turret welding required"],
        ],
      },
    ],
  },

  isr: {
    id: "isr",
    headline: "Eyes over the hill.",
    lede: "The tank carries its own scout drone. Launch it from cover, see what is ahead, share it with the squadron.",
    stats: [
      { value: 5, suffix: " km", label: "Line-of-sight radius" },
      { value: 45, suffix: " min", label: "Flight per battery" },
      { value: 3, prefix: "~", suffix: " kg", label: "Fully loaded" },
      { value: 54, prefix: "IP", label: "Dust and splash rating" },
    ],
    beat: "Why drive into the unknown? Send a *scout* first. It flies ahead, sees by *day and night*, and shares the picture with *every tank* in the squadron.",
    highlights: [
      { icon: "thermal", title: "Day and thermal", text: "Full HD camera by day. Infrared camera by night." },
      { icon: "lock", title: "Jam resistant", text: "AES-256 encryption and 8-channel interference avoidance." },
      { icon: "home", title: "Always comes home", text: "Auto-return if the signal drops or the battery runs low." },
    ],
    specs: [
      {
        title: "Drone specifications",
        columns: ["Parameter", "Specification"],
        rows: [
          ["Platform", "Quadcopter"],
          ["Size", "~430 × 300 × 250 mm"],
          ["Weight", "~3 kg including payload"],
          ["Protection", "IP54 — dust-protected, splash-resistant"],
          ["Radius", "5 km line of sight"],
          ["Endurance", "45 minutes per sortie"],
          ["Navigation", "Autonomous waypoints + GPS/INS"],
          ["Failsafe", "Auto return to launch on signal loss or low battery"],
          ["EW resilience", "AES-256 encryption · 8-channel interference avoidance"],
          ["EO payload", "1920 × 1080 Full HD — daylight ISR and target ID"],
          ["IR payload", "640 × 480 — night ISR and thermal detection"],
          ["Gimbal", "Stabilised"],
          ["Datalink", "MANET mesh node — no separate ground terminal"],
          ["Recovery", "Recoverable and reusable"],
        ],
      },
    ],
  },
};
