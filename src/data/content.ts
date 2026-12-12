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

/** Platform compatibility — three domain cards (replaces named vehicle tiles). */
export const platforms = [
  {
    id: "land",
    name: "Land",
    meta: "Armoured and tactical vehicles",
    image: "/images/platform-t72.jpg",
  },
  {
    id: "air",
    name: "Air",
    meta: "Aerial platforms",
    image: "/images/platform-arjun.jpg",
  },
  {
    id: "maritime",
    name: "Maritime",
    meta: "Surface vessels",
    image: "/images/platform-bmp.jpg",
  },
] as const;

export const platformsCopy = {
  eyebrow: "Platform compatibility",
  headline: "Land. Air. Maritime.",
  body: "One open, modular architecture, configured for land, air and maritime platforms. Each installation is engineered to the host platform's requirements.",
} as const;

export const contact = {
  eyebrow: "Contact",
  headline: "Bring SENTINEL to your fleet.",
  body: "Talk to Bharati Defence about configuring SENTINEL for your platform and operational requirements.",
  emailLabel: "Email Bharati Defence",
  callLabel: "Call Bharati Defence",
} as const;
