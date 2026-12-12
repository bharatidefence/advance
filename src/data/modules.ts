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
    headline: "Teleoperation for armoured vehicles.",
    body: "SENTINEL adds remote steering, braking, throttle and gear selection to the vehicle's existing driving controls.",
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
    headline: "Real-time diagnostics at the operator console.",
    body: "HPMS digitises key vehicle sensor signals so remote operators can monitor vehicle health in real time.",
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
    headline: "All-around visibility. Day and night.",
    body: "Day and thermal camera feeds combine into a continuous panoramic view at the operator console. Onboard AI processes imagery locally without a cloud connection. An optional upward-facing sensor extends coverage above the vehicle.",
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
    headline: "Armoured vehicle protection against aerial threats.",
    body: "The remotely operated NSVT supports protection against small and medium aerial threats. The operator retains firing authority, with manual override and an automatic safe state on link loss.",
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
    body: "The vehicle-launched ISR drone extends situational awareness beyond the crew's line of sight. It provides aerial surveillance, supports threat alerts and serves as an airborne communications relay. It is available as standard or optional equipment, depending on the platform configuration.",
    callouts: [
      "Aerial ISR · Extended awareness",
      "Threat alerts · Early warning",
      "Data relay · Airborne network extension",
    ],
  },
];
