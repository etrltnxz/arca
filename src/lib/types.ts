export interface SystemSpecs {
  cpu: string;
  ram: string;
  gpu: string;
  storage: string;
}

export interface Game {
  id: string;
  slug: string;
  title: string;
  developer: string;
  genre: string;
  tags: string[];
  tagline: string;
  description: string;
  releaseDate: string;
  retailCents: number;
  saleCents: number;
  deluxeCents: number;
  discountPct: number;
  offerEnds: string | null;
  isWeeklyFree: boolean;
  badge: string | null;
  ratingPct: number;
  reviewCount: number;
  sizeGb: number;
  heroImage: string;
  coverImage: string;
  screenshots: string[];
  minSpecs: SystemSpecs;
  recSpecs: SystemSpecs;
  patchVersion: string;
  patchNotes: string;
}

export interface LibraryEntry {
  gameId: string;
  installed: boolean;
  favorite: boolean;
  collection: string;
  playtimeHours: number;
  lastPlayed: string;
  cloudSync: string;
  achievementsUnlocked: number;
  achievementsTotal: number;
  ownedEdition: "Standard" | "Deluxe";
}

export interface CartItem {
  id: string;
  gameId: string;
  edition: "Standard" | "Deluxe";
}

export interface Friend {
  id: string;
  handle: string;
  presence: string;
  gameTitle: string | null;
  actionType: "watch" | "join" | "none";
  accent: "volt" | "cyan" | "neutral";
  ownsSolaris: boolean;
}

export interface DownloadItem {
  id: string;
  gameId: string | null;
  title: string;
  subtitle: string;
  downloadedGb: number;
  totalGb: number;
  speedMbps: number;
  status: "downloading" | "paused" | "completed";
}

export interface Review {
  id: string;
  gameId: string;
  author: string;
  hoursPlayed: number;
  recommended: boolean;
  body: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  actor: string;
  verb: string;
  highlight: string;
  context: string;
  accent: "volt" | "cyan";
  timeAgo: string;
}

export interface OrderRecord {
  id: string;
  items: { gameId: string; title: string; edition: "Standard" | "Deluxe"; priceCents: number }[];
  promoCode: string | null;
  giftRecipient: string | null;
  paymentMethod: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  createdAt: string;
}

export interface NewsPost {
  id: string;
  gameSlug: string;
  category: "Patch Notes" | "Dev Dispatch" | "Community Event";
  title: string;
  summary: string;
  imageUrl: string;
  publishedAt: string;
  readTime: string;
}

export interface UserProfile {
  id: string;
  handle: string;
  level: number;
  status: string;
  avatarUrl: string;
  walletCents: number;
  storageFreeGb: number;
  storageTotalGb: number;
}

export interface KineticState {
  profile: UserProfile;
  games: Game[];
  library: LibraryEntry[];
  cart: CartItem[];
  wishlist: string[];
  friends: Friend[];
  downloads: DownloadItem[];
  reviews: Review[];
  activities: ActivityItem[];
  orders: OrderRecord[];
  news: NewsPost[];
}
