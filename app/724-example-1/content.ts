/** Facts and wording from 724development.com, December 2026. */

export const PHONE = "903-920-1847";
export const PHONE_HREF = "tel:+19039201847";
export const EMAIL = "david@724development.com";
export const SITE = "https://www.724development.com";
const PORTFOLIO = `${SITE}/portfolio-collections/portfolio`;
const photo = (name: string) => `/724/photos/${name}.webp`;

/** One line at a time over the film: shown from the first frame to the last. */
export const LINES: { from: number; to: number; text: string }[] = [
  { from: 0, to: 13, text: "Day one" },
  { from: 18, to: 58, text: "Slab" },
  { from: 66, to: 106, text: "Framing" },
  { from: 114, to: 146, text: "Roof" },
  { from: 154, to: 200, text: "Brick" },
  { from: 250, to: 296, text: "Brickhaven, finished" },
  { from: 414, to: 456, text: "Gather around the fire." },
  { from: 518, to: 560, text: "Socialize in the kitchen." },
  { from: 650, to: 722, text: "Entertain outside." },
  { from: 812, to: 868, text: "Brick all around." },
  { from: 938, to: 984, text: "Welcome home" },
];

/** The first one takes over from the film: same house, same spot, for real. */
export const HOMES = [
  {
    name: "Brickhaven",
    href: `${PORTFOLIO}/the-brickhaven-project`,
    src: photo("brickhaven"),
    alt: "A photo of the finished Brickhaven home: brick gables behind an oak tree in fall",
  },
  {
    name: "Madison Crossing",
    href: `${PORTFOLIO}/12392-madison-crossing`,
    src: photo("madison-crossing"),
    alt: "White board-and-batten farmhouse with dark timber posts under a sunset sky",
  },
  {
    name: "Lakeside",
    href: `${PORTFOLIO}/lakeside`,
    src: photo("lakeside"),
    alt: "Open white kitchen and living space with dark wood floors",
  },
  {
    name: "Madison",
    href: `${PORTFOLIO}/madison-project`,
    src: photo("madison"),
    alt: "Blue gabled home with pale stone and a fresh green lawn",
  },
] as const;

export const BUILDS = [
  { name: "Custom homes", src: photo("madison-crossing"), alt: "White farmhouse with dark timber posts under a sunset sky", at: "50% 60%" },
  { name: "Spec homes", src: photo("madison-door"), alt: "Front door of a new home in pale stone and blue siding", at: "50% 50%" },
  { name: "Commercial", src: photo("commercial"), alt: "Steel warehouse going up on a graded lot", at: "40% 60%" },
  { name: "Investment", src: photo("investment"), alt: "Stone clubhouse behind a resort pool", at: "52% 50%" },
  { name: "Concrete pools" },
] as const;

export const SOCIALS = [
  ["Facebook", "https://www.facebook.com/profile.php?id=61567071899940"],
  ["Instagram", "https://www.instagram.com/724development/"],
  ["TikTok", "https://www.tiktok.com/@davidrob55"],
] as const;

/** Required by the licence of the vehicle models in the film (CC BY 4.0). */
export const MODEL_CREDIT =
  "Includes 3D models by thesidekick (Hyundai Excavator), EddyNL (Caterpillar Skid Steer Loader), chimeracreations (JCB Backhoe Loader 3CX), andrej.grave (Cement Mixer) and i.aleksey.yakovlev (Wheelbarrow), from Sketchfab, CC BY 4.0. Modified.";
