export type Language = 'en' | 'kn' | 'te' | 'hi';

export type CategoryKey =
  | 'PERMACULTURE'
  | 'FOREST_FARMING'
  | 'DESI_COW_REARING'
  | 'SEED_SAVING'
  | 'PALEKAR_NF'
  | 'REGENERATIVE'
  | 'NATURE_EXPLORATION'
  | 'WORKSHOPS_EVENTS'
  | 'MARKETPLACE_BUYING'
  | 'MARKETPLACE_SELLING'
  | 'VOLUNTEERING';

export type UserRole = 'farmer' | 'consumer' | 'volunteer' | 'explorer';

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  /** primary role (first of `roles`) */
  role: UserRole;
  /** everything the person identifies as — a farmer can also buy and volunteer */
  roles?: UserRole[];
  avatar?: string;
  location?: string;
  bio?: string;
  verificationBadge?: boolean;
}

export interface Farm {
  id: string;
  name: string;
  owner: string;
  location: string;
  lat: number;
  lng: number;
  methods: CategoryKey[];
  images: string[];
  description: string;
  verified: boolean;
  products?: Product[];
  distance?: string;
  ownerId?: string;
  phone?: string;
  isCattle?: boolean;
  isStay?: boolean;
  areaAcres?: number;
  /** practices the farmer declared (empty until migration 012 is applied) */
  practices?: CategoryKey[];
  status?: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
}

export interface Product {
  id: string;
  name: string;
  /** null when the store has no price yet — show "price on request", never ₹0 */
  price: number | null;
  unit: string;
  description: string;
  category: CategoryKey;
  farmName: string;
  farmId: string;
  location: string;
  images: string[];
  inStock: boolean;
  distance?: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  organizer: string;
  category: CategoryKey;
  image?: string;
  registered?: boolean;
  agenda?: string[];
  lat?: number;
  lng?: number;
  capacity?: number;
  parking?: boolean;
  petFriendly?: boolean;
}

export interface Seed {
  id: string;
  name: string;
  localName?: string;
  cropType: string;
  origin: string;
  grower: string;
  growerId: string;
  location: string;
  availability: 'available' | 'limited' | 'unavailable';
  description: string;
  category: 'heirloom' | 'open-pollinated' | 'desi';
  image?: string;
  exchangeType?: 'exchange' | 'free' | 'sale';
  price?: number | null;
  quantity?: number | null;
  uom?: string;
  growerPhone?: string;
  photos?: string[];
  isAvailable?: boolean;
}

export interface Post {
  id: string;
  author: User;
  content: string;
  image?: string;
  category: CategoryKey;
  likes: number;
  comments: Comment[];
  createdAt: string;
  liked?: boolean;
  /** extra photos (the old single `image` stays for older posts) */
  photos?: string[];
  pinned?: boolean;
  /** written by the BHUMAATHA team */
  announcement?: boolean;
  /** only the author ever sees their own hidden post */
  hidden?: boolean;
  hiddenReason?: string | null;
}

export interface Comment {
  id: string;
  author: User;
  text: string;
  createdAt: string;
}

export interface VolunteerListing {
  id: string;
  farmName: string;
  farmId: string;
  location: string;
  duration: string;
  skills: string[];
  accommodation: boolean;
  meals: boolean;
  description: string;
  startDate: string;
  image?: string;
}
