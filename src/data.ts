export type Category = "Print" | "Object";

export type PosterTheme =
  | "sun"
  | "tide"
  | "mono"
  | "nocturne"
  | "aperture"
  | "vessel"
  | "fold"
  | "silt";

export interface Product {
  id: string;
  name: string;
  price: number;
  category: Category;
  edition: string;
  description: string;
  code: string;
  medium: string;
  year: string;
  theme: PosterTheme;
  mark: string;
  micro: string;
}

export interface CartLine {
  id: string;
  qty: number;
}

export const CART_KEY = "kios-cart-v1";
export const SHIPPING_FLAT = 45_000;
export const MAX_QTY = 99;

const nf = new Intl.NumberFormat("id-ID");

export function formatIDR(value: number): string {
  return `IDR ${nf.format(value)}`;
}

export const PRODUCTS: Product[] = [
  {
    id: "heliograph",
    name: "Heliograph No. 1",
    price: 1_850_000,
    category: "Print",
    edition: "Edition of 30",
    description:
      "A low sun caught in four concentric rings. Warm ochre on heavy cotton rag.",
    code: "Lot 01",
    medium: "Archival pigment print · 50 × 70 cm",
    year: "2026",
    theme: "sun",
    mark: "SOL",
    micro: "HELIOGRAPH",
  },
  {
    id: "tidal-study",
    name: "Tidal Study II",
    price: 2_400_000,
    category: "Print",
    edition: "Edition of 25",
    description:
      "Two horizons and one patient tide, printed in a deep cobalt wash.",
    code: "Lot 02",
    medium: "Two-colour screenprint · 50 × 70 cm",
    year: "2026",
    theme: "tide",
    mark: "II",
    micro: "TIDAL",
  },
  {
    id: "monolith",
    name: "Monolith",
    price: 1_650_000,
    category: "Print",
    edition: "Edition of 40",
    description:
      "A single black form squared off against a bone field. Quiet, stubborn.",
    code: "Lot 03",
    medium: "Archival pigment print · 42 × 59 cm",
    year: "2025",
    theme: "mono",
    mark: "M",
    micro: "MONOLITH",
  },
  {
    id: "nocturne",
    name: "Nocturne in Amber",
    price: 2_950_000,
    category: "Print",
    edition: "Edition of 20",
    description:
      "Ink-black ground, one amber orbit, twenty copies and no more.",
    code: "Lot 04",
    medium: "Photopolymer intaglio · 56 × 76 cm",
    year: "2026",
    theme: "nocturne",
    mark: "N°7",
    micro: "NOCTURNE",
  },
  {
    id: "aperture",
    name: "Aperture",
    price: 1_150_000,
    category: "Print",
    edition: "Edition of 35",
    description:
      "An opening cut through paper, repeated until it loses its edge.",
    code: "Lot 05",
    medium: "Letterpress on Zerkall · 35 × 50 cm",
    year: "2025",
    theme: "aperture",
    mark: "AP",
    micro: "APERTURE",
  },
  {
    id: "brass-vessel",
    name: "Brass Ring Vessel",
    price: 2_200_000,
    category: "Object",
    edition: "Edition of 12",
    description:
      "Hand-raised brass with a flared ring lip. Fourteen centimetres tall.",
    code: "Lot 06",
    medium: "Hand-raised brass · 14 × 11 cm",
    year: "2026",
    theme: "vessel",
    mark: "R",
    micro: "BRASS / OBJECT",
  },
  {
    id: "bronze-tray",
    name: "Folded Bronze Tray",
    price: 1_480_000,
    category: "Object",
    edition: "Edition of 18",
    description:
      "A single sheet folded twice. For keys, ash, or nothing at all.",
    code: "Lot 07",
    medium: "Patinated bronze · 24 × 16 cm",
    year: "2026",
    theme: "fold",
    mark: "F",
    micro: "BRONZE / OBJECT",
  },
  {
    id: "silt-block",
    name: "Silt Candle Block",
    price: 640_000,
    category: "Object",
    edition: "Edition of 50",
    description:
      "Cast mineral wax in a clay-toned block. Roughly forty hours of light.",
    code: "Lot 08",
    medium: "Mineral wax · 9 × 9 × 12 cm",
    year: "2026",
    theme: "silt",
    mark: "S",
    micro: "SILT / OBJECT",
  },
];

export const COUNT_BY_CATEGORY = PRODUCTS.reduce<Record<Category, number>>(
  (acc, product) => {
    acc[product.category] += 1;
    return acc;
  },
  { Print: 0, Object: 0 },
);
