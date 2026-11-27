export const company = {
  name: "Bharati Advance Systems",
  parent: "Bharati Defence and Infrastructure Limited",
  product: "SENTINEL",
  productFull: "SENTINEL ACUS",
  tagline: "Turn legacy armour into a smart combat node.",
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

export const platforms = [
  { id: "t72", name: "T-72", image: "/images/platform-t72.jpg" },
  { id: "t90", name: "T-90", image: "/images/India-OshoCorp-T90.jpg" },
  { id: "bmp", name: "BMP-II", image: "/images/platform-bmp.jpg" },
  { id: "arjun", name: "Arjun", image: "/images/platform-arjun.jpg" },
] as const;

export const promise = {
  eyebrow: "Wrap-around kit",
  headline: "One kit. Many platforms.",
  body: "SENTINEL bolts on without cutting the tank apart. Crew stays in charge of every lethal decision.",
} as const;
