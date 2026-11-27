import { healthParams } from "./healthParams";
import type { ModuleId } from "./modules";

export type ExploreItem = {
  label: string;
  title: string;
  text: string;
  facts?: Array<[string, string]>;
};

export type ExploreDef = {
  eyebrow: string;
  title: string;
  hint: string;
  items: ExploreItem[];
};

export type AsideDef = {
  title: string;
  /** "list" renders numbered rows with a sentence each; "tags" renders a plain inline list. */
  kind: "list" | "tags";
  items: Array<{ title: string; text?: string }>;
};

export const explore: Record<ModuleId, ExploreDef> = {
  dbw: {
    eyebrow: "The controls",
    title: "Every control, motorised.",
    hint: "Select a control to see how it works.",
    items: [
      {
        label: "Engine",
        title: "Start and stop from the console.",
        text: "Relays and one servo motor start the engine. Signals come from the driver panel socket, so no wire is cut.",
        facts: [
          ["Actuator", "4 relays, 24 V / 20 A + DC servo 24 V / 100 W"],
          ["Result", "0 to 800 RPM idle · shutdown in 20 s"],
        ],
      },
      {
        label: "Clutch",
        title: "Held steady by a worm gear.",
        text: "A high-torque motor presses the spring-loaded lever. The worm gear holds it in place for a consistent engagement.",
        facts: [
          ["Actuator", "DC servo 24 V / 350 W + worm gearbox 1:10"],
          ["Travel", "0° to 65° · shaft 5 × 650 mm"],
        ],
      },
      {
        label: "Brake",
        title: "The strongest motor in the kit.",
        text: "It pulls the brake against its spring through the full range of travel.",
        facts: [
          ["Actuator", "DC servo 24 V / 450 W + worm gearbox 1:10"],
          ["Travel", "0° to 75° · shaft 5 × 550 mm"],
        ],
      },
      {
        label: "Throttle",
        title: "Smooth, even over rough ground.",
        text: "The worm gear locks the throttle in place when the tank vibrates, so engine speed stays steady.",
        facts: [
          ["Actuator", "DC servo 24 V / 100 W + worm gearbox 1:10"],
          ["Travel", "0° to 60° · shaft 5 × 750 mm"],
        ],
      },
      {
        label: "Steering",
        title: "Left and right tracks, separately.",
        text: "Two independent motors move the two steering levers through a cam mechanism.",
        facts: [
          ["Actuator", "2 × DC servo 24 V / 250 W + cam + worm gearbox"],
          ["Travel", "0° to 90° per lever · shaft 5 × 900 mm"],
        ],
      },
      {
        label: "Gears",
        title: "A gear only engages with the clutch down.",
        text: "A stepper motor and screw rod shift gears. An encoder confirms the position, and an interlock blocks a shift unless the clutch is fully pressed.",
        facts: [
          ["Actuator", "Stepper 24 V / 200 W + screw rod · 350 mm travel"],
          ["Phase 1", "4th and 5th gear · above 1,600 RPM · 45 km/h"],
          ["Phase 2", "6th and 7th gear · above 2,000 RPM · over 60 km/h"],
        ],
      },
      {
        label: "Turret",
        title: "Fast to turn. Fine to aim.",
        text: "A motor with a rotation encoder traverses the main gun turret. Elevation is controlled the same way.",
        facts: [
          ["Actuator", "PMDC motor + rotation encoder"],
          ["Control", "PWM signals from the microcontroller"],
        ],
      },
    ],
  },

  hmps: {
    eyebrow: "The readings",
    title: "Thirteen vitals. All digital.",
    hint: "Select a parameter to see how it is measured.",
    items: healthParams.map((p) => ({
      label: p.name,
      title: p.name,
      text: p.note,
      facts: [["Signal path", p.chain.join("  →  ")]] as Array<[string, string]>,
    })),
  },

  aware: {
    eyebrow: "The sensors",
    title: "Six sensors. One view.",
    hint: "Select a sensor to see what it covers.",
    items: [
      {
        label: "CAM-01 · EO/IR PTZ",
        title: "Long-range watch, day and night.",
        text: "Sits on top of the commander's cupola and zooms in on small FPV drones when the AI asks.",
        facts: [
          ["Position", "Commander's cupola"],
          ["View", "360°, continuous rotation"],
          ["Range", "Long"],
        ],
      },
      {
        label: "CAM-02 · FLIR driver vision",
        title: "See the road at night.",
        text: "A forward thermal view for the driver or remote operator through darkness, dust and smoke.",
        facts: [
          ["Position", "Hull front"],
          ["View", "About 60° forward"],
          ["Range", "Medium"],
        ],
      },
      {
        label: "CAM-03 · Wide-angle ×4",
        title: "A safety bubble all the way round.",
        text: "Four cameras stitch a continuous 360° view. The AI watches all four feeds at once.",
        facts: [
          ["Position", "Front, rear, left and right of the hull"],
          ["View", "About 120° each"],
          ["Range", "Short"],
        ],
      },
      {
        label: "CAM-04 · Zoom CCTV",
        title: "Look closer before acting.",
        text: "The operator zooms in to check a suspicious object before anything is engaged.",
        facts: [
          ["Position", "Turret"],
          ["View", "Adjustable zoom"],
          ["Range", "Medium"],
        ],
      },
      {
        label: "LiDAR",
        title: "Works when cameras cannot.",
        text: "Laser ranging gives a 3D picture and detects obstacles in total darkness, heavy smoke or dust.",
        facts: [
          ["Position", "Hull-mounted"],
          ["View", "Full sphere"],
          ["Range", "Medium"],
        ],
      },
      {
        label: "Radar · optional",
        title: "Wide, all-weather cover.",
        text: "Detects fast aerial targets in any weather and cross-checks them with the cameras.",
        facts: [
          ["Position", "Commander's cupola"],
          ["View", "360°"],
          ["Range", "Wide"],
        ],
      },
    ],
  },

  nsvt: {
    eyebrow: "The sequence",
    title: "From sighting to shot, in seven steps.",
    hint: "Select a step to see what happens.",
    items: [
      {
        label: "AI tracking",
        title: "The camera follows the drone.",
        text: "The roof camera works out the drone's direction, height and speed, all the time.",
        facts: [["Output", "Azimuth, elevation, speed"]],
      },
      {
        label: "Lead angle",
        title: "Aim where it will be.",
        text: "For fast targets, the computer predicts the drone's path so the rounds meet it.",
      },
      {
        label: "Motor drive",
        title: "Aim becomes motion.",
        text: "Target coordinates turn into electrical signals that move the gun sideways and up.",
        facts: [["Signal", "PWM, azimuth and elevation"]],
      },
      {
        label: "Closed loop",
        title: "Always locked on.",
        text: "Encoders on the motors report back, so the barrel keeps up with a drone that changes course.",
      },
      {
        label: "Operator display",
        title: "The operator sees everything.",
        text: "Target box, threat label, confidence, distance and flight path, with the weapon status shown.",
        facts: [["Status", "Acquiring · Slewing · On target"]],
      },
      {
        label: "Two-step authorisation",
        title: "Confirm. Then fire.",
        text: "The operator confirms the target on screen, then gives a separate fire command. The gun never fires on its own.",
      },
      {
        label: "Engagement log",
        title: "Every shot is on record.",
        text: "Time, target class, operator ID, authorisation and firing confirmation are stored onboard.",
      },
    ],
  },

  isr: {
    eyebrow: "The missions",
    title: "Five ways it helps the crew.",
    hint: "Select a mission to see what the drone does.",
    items: [
      {
        label: "Route reconnaissance",
        title: "Check the road before the tank takes it.",
        text: "The drone flies ahead of the column to spot mines, roadblocks, ambushes and anti-tank teams.",
      },
      {
        label: "Terrain assessment",
        title: "Find the crossing and the cover.",
        text: "It checks river and canal crossings, hidden firing positions and ground conditions, then draws them on the battlefield map.",
      },
      {
        label: "Beyond line of sight",
        title: "See what is behind the hill.",
        text: "It finds enemy armour and bunkers hidden by terrain, and AI on its video flags the threats.",
      },
      {
        label: "Battle damage assessment",
        title: "Confirm the hit without moving up.",
        text: "After fire, it inspects the target so the tank never has to expose itself to counter-fire.",
      },
      {
        label: "Squadron-wide vision",
        title: "One picture for every tank.",
        text: "Live footage reaches the formation commander and every SENTINEL tank on the mesh network.",
        facts: [["Network", "MANET mesh · up to 120 nodes"]],
      },
    ],
  },
};

export const aside: Partial<Record<ModuleId, AsideDef>> = {
  aware: {
    title: "It recognises six kinds of threat.",
    kind: "tags",
    items: [
      { title: "FPV drones" },
      { title: "Loitering munitions" },
      { title: "Helicopters" },
      { title: "Fixed-wing aircraft" },
      { title: "Armoured vehicles" },
      { title: "Unarmoured vehicles" },
    ],
  },
  nsvt: {
    title: "Five layers of safety.",
    kind: "list",
    items: [
      { title: "No autonomous discharge", text: "Hardware and software locks. The gun cannot fire without two-step human authorisation." },
      { title: "Emergency weapon safe", text: "One button on the ground control station overrides any queued command." },
      { title: "Comms-loss default", text: "If the radio link or the AI computer fails, the gun goes to a safe state." },
      { title: "Manual override", text: "The operator can take the joystick at any second." },
      { title: "Audit trail", text: "Every engagement is logged onboard, with timestamps and authorisation." },
    ],
  },
};
