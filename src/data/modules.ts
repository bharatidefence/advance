export type ModuleId = "dbw" | "hmps" | "aware" | "nsvt" | "isr";

export type ModuleDef = {
  id: ModuleId;
  index: number;
  short: string;
  name: string;
  headline: string;
  body: string;
  callouts: string[];
  /** Anchor point on the tank SVG (percent of viewBox). */
  tankPoint: { x: number; y: number };
  /** Label offset around the diagram. */
  labelOffset: { x: number; y: number };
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
    // Front hull / glacis (orange) — label parked in left gutter
    tankPoint: { x: 35, y: 63 },
    labelOffset: { x: 5, y: 63 },
  },
  {
    id: "hmps",
    index: 2,
    short: "Health",
    name: "Health Monitoring",
    headline: "Know every vital.",
    body: "Thirteen live readings — heat, fuel, pressure, speed, location — stream to the remote console the moment something drifts.",
    callouts: ["13 live vitals", "Instant alerts", "Digital gauges"],
    // Mid hull / engine deck — label raised so line clears Drive-by-Wire
    tankPoint: { x: 52, y: 46 },
    labelOffset: { x: 5, y: 22 },
  },
  {
    id: "aware",
    index: 3,
    short: "360°",
    name: "360° Awareness",
    headline: "See through armour.",
    body: "Day, night, and thermal cameras wrap the vehicle. Onboard AI flags drones, aircraft, and ground threats in every direction.",
    callouts: ["Full surround view", "AI threat tags", "Works offline"],
    tankPoint: { x: 61, y: 39 },
    labelOffset: { x: 95, y: 28 },
  },
  {
    id: "nsvt",
    index: 4,
    short: "Targeting",
    name: "NSVT",
    headline: "Lock on. You fire.",
    body: "When AI spots a drone, the roof gun swings onto it in under two seconds. A human must confirm — twice — before a single round leaves.",
    callouts: ["Under 2 seconds", "Human in the loop", "Full audit trail"],
    // Roof RWS (orange highlight on NSVT art)
    tankPoint: { x: 46, y: 21 },
    labelOffset: { x: 95, y: 11 },
  },
  {
    id: "isr",
    index: 5,
    short: "ISR",
    name: "ISR Drone",
    headline: "Eyes over the hill.",
    body: "A reusable quadcopter lifts off the tank, streams day and night video back, and shares the picture with the whole squadron.",
    callouts: ["5 km reach", "45 min flight", "Day + thermal"],
    tankPoint: { x: 68, y: 54 },
    labelOffset: { x: 95, y: 72 },
  },
];