export type ModuleId = "dbw" | "hmps" | "aware" | "nsvt" | "isr";

export type ModuleDef = {
  id: ModuleId;
  index: number;
  short: string;
  name: string;
  headline: string;
  body: string;
  callouts: string[];
};

export const modules: ModuleDef[] = [
  {
    id: "dbw",
    index: 1,
    short: "Drive",
    name: "Drive-by-Wire",
    headline: "Full mobility control from the operator console.",
    body: "Electromechanical actuators work the vehicle's existing steering, brake, throttle and gear controls on command from the console.",
    callouts: [
      "Steer + brake · Movement control",
      "Throttle + gears · Speed and gear control",
      "Start / stop · Remote engine control",
      "Optional autonomy · When configured",
    ],
  },
  {
    id: "hmps",
    index: 2,
    short: "Health",
    name: "Vehicle Health Monitoring",
    headline: "Know the vehicle's condition before it becomes a fault.",
    body: "HPMS converts analog engine and vehicle data into digital readings for real-time monitoring, enabling early fault detection and timely action. Available parameters vary by platform configuration.",
    callouts: [
      "Live · Real-time telemetry",
      "Engine + fuel · Critical readings",
      "Console · Operator display",
    ],
  },
  {
    id: "aware",
    index: 3,
    short: "360°",
    name: "360° Situational Awareness",
    headline: "Every direction. Day and night.",
    body: "Day and thermal cameras fuse into one continuous panoramic view at the console. Onboard AI detects and tracks ground and aerial activity at the edge, with no cloud link.",
    callouts: [
      "360° · Panoramic ground coverage",
      "Day + thermal · Day and night imaging",
      "Edge AI · Onboard detection and tracking",
      "Optional · Overhead coverage",
    ],
  },
  {
    id: "nsvt",
    index: 4,
    short: "NSVT Gun",
    name: "NSVT Remote Weapon Control",
    headline: "Lay the weapon from the console. The operator decides.",
    body: "Motorised actuation enables console-based NSVT gun positioning with human-in-the-loop firing control, automatic safe-state response on link loss, and full manual override.",
    callouts: [
      "Remote · Weapon laying",
      "Human in the loop · Operator authorisation",
      "Fail-safe · Safe state on link loss",
    ],
  },
  {
    id: "isr",
    index: 5,
    short: "ISR",
    name: "ISR Drone",
    headline: "Eyes beyond the next ridge.",
    body: "A vehicle-launched ISR drone enhances battlefield awareness through aerial surveillance, threat alerts, and airborne network relay. Availability depends on platform configuration.",
    callouts: [
      "Aerial ISR · Extended awareness",
      "Threat alerts · Early warning",
      "Data relay · Airborne network extension",
    ],
  },
];
