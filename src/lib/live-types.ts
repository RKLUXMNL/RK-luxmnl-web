import type { Product } from "./data";
import type { FacebookEmbed } from "./facebook";
export type LiveSession = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  status: string;
  instagramUrl: string;
  facebookUrl: string;
  facebookEmbed: FacebookEmbed | null;
  replay: { id: string; provider: string } | null;
  thumbnail: { id: string } | null;
  trailer: { id: string; provider: string } | null;
  products: { product: Product; timestamp: number | null }[];
};
