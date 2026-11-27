/** Cache-bust so updated hover art is picked up after swaps. */
const V = "12";

export const images = {
  heroTank: `/images/hero-tank.png?v=${V}`,
  heroTankDbw: `/images/hero-tank-dbw.png?v=${V}`,
  heroTankHmps: `/images/hero-tank-hmps.png?v=${V}`,
  heroTankAware: `/images/hero-tank-aware.png?v=${V}`,
  heroTankNsvt: `/images/hero-tank-nsvt.png?v=${V}`,
  isrDrone: `/images/modules/isr-drone.webp?v=${V}`,
} as const;
