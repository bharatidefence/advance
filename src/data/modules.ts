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
    headline: "Drive from afar.",
    body: "Electric motors gently move the tank’s existing controls — so an operator can steer, shift, and aim without sitting inside.",
    callouts: ["Remote drive", "No permanent rebuild", "Safe distance"],
  },
  {
    id: "hmps",
    index: 2,
    short: "Health",
    name: "Health Monitoring",
    headline: "Know every vital.",
    body: "Thirteen live readings — heat, fuel, pressure, speed, location — stream to the remote console the moment something drifts.",
    callouts: ["13 live vitals", "Instant alerts", "Digital gauges"],
  },
  {
    id: "aware",
    index: 3,
    short: "360°",
    name: "360° Awareness",
    headline: "See through armour.",
    body: "Day, night, and thermal cameras wrap the vehicle. Onboard AI flags drones, aircraft, and ground threats in every direction.",
    callouts: ["Full surround view", "AI threat tags", "Works offline"],
  },
  {
    id: "nsvt",
    index: 4,
    short: "Targeting",
    name: "NSVT",
    headline: "Lock on. You fire.",
    body: "When AI spots a drone, the roof gun swings onto it in under two seconds. A human must confirm — twice — before a single round leaves.",
    callouts: ["Under 2 seconds", "Human in the loop", "Full audit trail"],
  },
  {
    id: "isr",
    index: 5,
    short: "ISR",
    name: "ISR Drone",
    headline: "Eyes over the hill.",
    body: "A reusable quadcopter lifts off the tank, streams day and night video back, and shares the picture with the whole squadron.",
    callouts: ["5 km reach", "45 min flight", "Day + thermal"],
  },
];