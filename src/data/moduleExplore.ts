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
    title: "Full mobility from the console.",
    hint: "Select a control group to see what the operator commands.",
    items: [
      {
        label: "Steer + brake",
        title: "Movement control.",
        text: "Electromechanical actuators work the vehicle's existing steering and brake controls on command from the console.",
      },
      {
        label: "Throttle + gears",
        title: "Speed and gear control.",
        text: "Throttle and gear selection follow console commands. Manual control overrides the system at any time.",
      },
      {
        label: "Start / stop",
        title: "Remote engine control.",
        text: "The operator can start and stop the engine from standoff. No original wiring is cut.",
      },
      {
        label: "Optional autonomy",
        title: "When configured.",
        text: "Autonomy can be enabled as an option, depending on platform configuration and mission requirements.",
      },
    ],
  },

  hmps: {
    eyebrow: "HPMS",
    title: "Condition before fault.",
    hint: "Select a reading group to see what reaches the console.",
    items: [
      {
        label: "Live telemetry",
        title: "Real-time at the console.",
        text: "HPMS converts analog engine and vehicle data into digital readings for real-time monitoring.",
      },
      {
        label: "Critical readings",
        title: "Engine and fuel.",
        text: "Coolant temperature, engine oil pressure, fuel level and battery voltage are among the readings available, depending on platform configuration.",
      },
      {
        label: "Operator display",
        title: "See problems early.",
        text: "Operators see problems early and act before the mission is at risk.",
      },
    ],
  },

  aware: {
    eyebrow: "The picture",
    title: "Every direction. Day and night.",
    hint: "Select a coverage layer.",
    items: [
      {
        label: "Panoramic coverage",
        title: "360° ground picture.",
        text: "Day and thermal cameras fuse into one continuous panoramic view at the console.",
      },
      {
        label: "Day + thermal",
        title: "Day and night imaging.",
        text: "Thermal imaging keeps the picture when daylight ends.",
      },
      {
        label: "Edge AI",
        title: "Onboard detection and tracking.",
        text: "AI detects and tracks ground and aerial activity at the edge, with no cloud link.",
      },
      {
        label: "Overhead coverage",
        title: "Optional sky cover.",
        text: "An optional upward-facing sensor extends coverage to the sky above the vehicle.",
      },
    ],
  },

  nsvt: {
    eyebrow: "NSVT Gun",
    title: "Lay. Authorise. Fail-safe.",
    hint: "Select a control principle.",
    items: [
      {
        label: "Remote laying",
        title: "From the console.",
        text: "Motorised actuation enables console-based NSVT gun positioning.",
      },
      {
        label: "Human in the loop",
        title: "Operator authorisation.",
        text: "Every firing decision requires a human operator.",
      },
      {
        label: "Fail-safe",
        title: "Safe state on link loss.",
        text: "Automatic safe-state response on link loss, with full manual override retained.",
      },
    ],
  },

  isr: {
    eyebrow: "The drone",
    title: "Beyond the next ridge.",
    hint: "Select a role.",
    items: [
      {
        label: "Aerial ISR",
        title: "Extended awareness.",
        text: "A vehicle-launched ISR drone enhances battlefield awareness through aerial surveillance.",
      },
      {
        label: "Threat alerts",
        title: "Early warning.",
        text: "It cues threat alerts for mechanised fleets.",
      },
      {
        label: "Data relay",
        title: "Airborne network extension.",
        text: "Airborne network relay. Availability depends on platform configuration.",
      },
    ],
  },
};

export const aside: Partial<Record<ModuleId, AsideDef>> = {
  nsvt: {
    title: "Operator in command.",
    kind: "list",
    items: [
      {
        title: "Human authorisation",
        text: "Every firing decision requires a human operator.",
      },
      {
        title: "Fail-safe on link loss",
        text: "On loss of link, the weapon returns to a safe state.",
      },
      {
        title: "Manual retained",
        text: "Full manual operation of the existing NSVT is retained.",
      },
    ],
  },
};
