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
  /** Signal path, shown when a tile is opened. */
  chain: string[];
  note: string;
};

/** The 13 monitored parameters from the SENTINEL design. Readings in the demo are simulated. */
export const healthParams: HealthParam[] = [
  { id: "coolant", n: 1, name: "Coolant temperature", icon: "thermo", unit: "°C", min: 78, max: 92, decimals: 0, limit: 105, chain: ["PT100 RTD sensor", "ADC", "MCU"], note: "Military-grade PT100 in a custom adaptor fitted to the T-72 coolant circuit." },
  { id: "oilt", n: 2, name: "Engine oil temperature", icon: "oil", unit: "°C", min: 86, max: 102, decimals: 0, limit: 125, chain: ["PT100 RTD sensor", "ADC", "MCU"], note: "Same PT100 sensor, machined adaptor on the engine oil circuit." },
  { id: "oilp", n: 3, name: "Engine oil pressure", icon: "gauge", unit: "bar", min: 4.2, max: 5.1, decimals: 1, chain: ["Bosch PR15-PA-016", "32-bit ADS1262 ADC", "MCU"], note: "A true analog sensor, read at 32-bit resolution." },
  { id: "transp", n: 4, name: "Transmission oil pressure", icon: "cog", unit: "bar", min: 9, max: 11, decimals: 1, chain: ["Bosch pressure sensor", "32-bit ADS1262 ADC", "MCU"], note: "Military-grade sensor with high-resolution pressure tracking." },
  { id: "rpm", n: 5, name: "Engine RPM", icon: "rpm", unit: "RPM", min: 820, max: 2050, decimals: 0, chain: ["AC signal from driver socket", "Filter", "Regulator", "ADC", "MCU"], note: "Tapped from the driver panel socket — no wire cutting." },
  { id: "speed", n: 6, name: "Vehicle speed", icon: "speed", unit: "km/h", min: 0, max: 46, decimals: 0, chain: ["24 V pulse, Pin 3", "1.2 kΩ resistor", "MCU timer", "km/h"], note: "The MCU maps pulse frequency to speed." },
  { id: "batt", n: 7, name: "Battery voltage", icon: "battery", unit: "V", min: 24.2, max: 27.4, decimals: 1, chain: ["Driver power socket", "Monitoring circuit (10 A bridge)", "ADC", "MCU"], note: "Watches the 24 V supply that also powers the whole kit." },
  { id: "hours", n: 8, name: "Engine operating hours", icon: "hours", unit: "h", min: 1204, max: 1204, decimals: 1, chain: ["RPM above 800", "MCU counter", "Persistent memory"], note: "Counts only while the engine is above 800 RPM." },
  { id: "fuel", n: 9, name: "Fuel level (L / R)", icon: "fuel", unit: "%", min: 62, max: 71, decimals: 0, chain: ["Digital fuel sensors ×2", "ADC", "MCU"], note: "Left and right tanks are read independently." },
  { id: "gps", n: 10, name: "GPS position & heading", icon: "gps", unit: "°", min: 40, max: 60, decimals: 0, chain: ["GPS M8N", "MPU-9250 compass", "Roof antenna"], note: "Plots the tank on the tactical map." },
  { id: "alerts", n: 11, name: "Emergency alerts", icon: "alert", unit: "", min: 0, max: 0, decimals: 0, chain: ["Threshold rules", "Operator console", "Formation BMS"], note: "Timestamped the instant any reading crosses its limit." },
  { id: "horn", n: 12, name: "Horn status", icon: "horn", unit: "", min: 0, max: 0, decimals: 0, chain: ["Horn push-switch", "PLA relay 24V/2A", "MCU"], note: "Tapped from the driver instrument panel." },
  { id: "sgs", n: 13, name: "Smoke generating system", icon: "smoke", unit: "", min: 0, max: 0, decimals: 0, chain: ["CFB/SGE toggle", "PLA relay 24V/10A", "MCU"], note: "Shows whether the smoke screen is active." },
];
