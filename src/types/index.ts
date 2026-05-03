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
  role: UserRole;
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
}

export interface Product {
  id: string;
  name: string;
  price: number;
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
