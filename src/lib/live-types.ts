import type { Product } from "./data";
export type LiveSession = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  status: string;
  instagramUrl: string;
  facebookUrl: string;
  replay: { id: string; provider: string } | null;
  thumbnail: { id: string } | null;
  trailer: { id: string; provider: string } | null;
  products: { product: Product; timestamp: number | null }[];
};
