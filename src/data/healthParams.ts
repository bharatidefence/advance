export type HealthIcon =
  | "thermo" | "oil" | "gauge" | "cog" | "rpm" | "speed" | "battery"
  | "hours" | "fuel" | "gps" | "alert" | "horn" | "smoke";

export type HealthParam = {
  id: string;
  n: number;
  name: string;
  icon: HealthIcon;
  unit: string;
  /** Demo range for the simulated reading. */
  min: number;
  max: number;
  decimals: number;
  /** Reading above this is flagged (demo only). */
  limit?: number;
  /** Kept for internal wiring; not shown on the public site. */
  chain: string[];
  note: string;
};

/** The 13 monitored parameters. Readings in the demo are simulated. */
export const healthParams: HealthParam[] = [
  { id: "coolant", n: 1, name: "Coolant temperature", icon: "thermo", unit: "°C", min: 78, max: 92, decimals: 0, limit: 105, chain: [], note: "Live coolant temperature on the remote console." },
  { id: "oilt", n: 2, name: "Engine oil temperature", icon: "oil", unit: "°C", min: 86, max: 102, decimals: 0, limit: 125, chain: [], note: "Shows whether engine oil is running hot." },
  { id: "oilp", n: 3, name: "Engine oil pressure", icon: "gauge", unit: "bar", min: 4.2, max: 5.1, decimals: 1, chain: [], note: "Live oil pressure so the crew can act before damage." },
  { id: "transp", n: 4, name: "Transmission oil pressure", icon: "cog", unit: "bar", min: 9, max: 11, decimals: 1, chain: [], note: "Watches transmission health while the tank is under way." },
  { id: "rpm", n: 5, name: "Engine RPM", icon: "rpm", unit: "RPM", min: 820, max: 2050, decimals: 0, chain: [], note: "Engine speed, streamed live to the operator." },
  { id: "speed", n: 6, name: "Vehicle speed", icon: "speed", unit: "km/h", min: 0, max: 46, decimals: 0, chain: [], note: "Ground speed for remote driving and logging." },
  { id: "batt", n: 7, name: "Battery voltage", icon: "battery", unit: "V", min: 24.2, max: 27.4, decimals: 1, chain: [], note: "Tracks the vehicle electrical supply that powers the kit." },
  { id: "hours", n: 8, name: "Engine operating hours", icon: "hours", unit: "h", min: 1204, max: 1204, decimals: 1, chain: [], note: "Running time for maintenance planning." },
  { id: "fuel", n: 9, name: "Fuel level (L / R)", icon: "fuel", unit: "%", min: 62, max: 71, decimals: 0, chain: [], note: "Left and right tanks are read independently." },
  { id: "gps", n: 10, name: "GPS position & heading", icon: "gps", unit: "°", min: 40, max: 60, decimals: 0, chain: [], note: "Plots the tank on the tactical map." },
  { id: "alerts", n: 11, name: "Emergency alerts", icon: "alert", unit: "", min: 0, max: 0, decimals: 0, chain: [], note: "Timestamped the instant any reading crosses its limit." },
  { id: "horn", n: 12, name: "Horn status", icon: "horn", unit: "", min: 0, max: 0, decimals: 0, chain: [], note: "Shows whether the horn circuit is active." },
  { id: "sgs", n: 13, name: "Smoke generating system", icon: "smoke", unit: "", min: 0, max: 0, decimals: 0, chain: [], note: "Shows whether the smoke screen is active." },
];
