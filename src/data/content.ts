export const company = {
  name: "Bharati Advance Systems",
  parent: "Bharati Defence and Infrastructure Limited",
  product: "SENTINEL",
  productFull: "SENTINEL ACUS",
  tagline:
    "Remote operation and 360° awareness for in-service armoured vehicles. One modular kit. Commanded from standoff.",
  email: "info@bharatidefence.com",
  phone: "+91 22 2883 0262",
  website: "https://bharatiadvance.com",
  parentWebsite: "https://bharatidefence.com",
} as const;

export const nav = [
  { label: "SENTINEL", href: "/#top" },
  { label: "Modules", href: "/#modules" },
  { label: "Platforms", href: "/#platforms" },
] as const;

/** Hero badges: value (large) / label (beneath). */
export const heroBadges = [
  { value: "Remote", label: "Standoff vehicle control" },
  { value: "360°", label: "All-round awareness" },
  { value: "Modular", label: "Kit-based retrofit" },
] as const;

/** Corner marks on the home hero — logos + short labels. */
export const credibility = [
  {
    id: "idex",
    label: "Developed under iDEX",
    caption: "Innovations for Defence Excellence",
    src: "/images/badges/idex.png",
    side: "left" as const,
  },
  {
    id: "make-in-india",
    label: "Make in India",
    caption: "Atmanirbhar Bharat",
    src: "/images/badges/make-in-india.png",
    side: "right" as const,
  },
] as const;

export const promise = {
  eyebrow: "Modular by design",
  headline: "Built around the platform. Commanded by the operator.",
  body: "SENTINEL brings remote mobility control, 360° awareness and digital mission systems into the vehicle's existing architecture. Each installation is engineered to the host platform. Manual control is always retained, and every weapon decision stays with a human operator.",
  badges: [
    { value: "Tailored", label: "Platform-specific installation" },
    { value: "Operator-led", label: "Human in the loop" },
    { value: "Reversible", label: "Manual control retained" },
  ],
} as const;

/** Compatible platforms — naming matches the SENTINEL PPT. */
export const platforms = [
  {
    id: "t72",
    name: "T-72",
    meta: "Main battle tank",
    image: "/images/platform-t72.jpg",
  },
  {
    id: "t90",
    name: "T-90",
    meta: "Main battle tank",
    image: "/images/platform-t90.jpg",
  },
  {
    id: "bmp",
    name: "BMP-II",
    meta: "Infantry combat vehicle",
    image: "/images/platform-bmp.jpg",
  },
  {
    id: "arjun",
    name: "Arjun MBT",
    meta: "Main battle tank",
    image: "/images/platform-arjun.jpg",
  },
] as const;

export const platformsCopy = {
  eyebrow: "Platform agnostic",
  headline: "Compatible platforms",
  body: "SENTINEL is a wrap-around autonomous kit engineered for quick install on T-72, T-90, BMP-II and Arjun MBT — no permanent modification to the host vehicle.",
} as const;

export const contact = {
  eyebrow: "Contact",
  headline: "Bring SENTINEL to your fleet.",
  body: "Talk to Bharati Defence about configuring SENTINEL for your platform and operational requirements.",
  emailLabel: "Email Bharati Defence",
  callLabel: "Call Bharati Defence",
} as const;
