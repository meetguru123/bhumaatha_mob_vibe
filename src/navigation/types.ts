import { NavigatorScreenParams } from '@react-navigation/native';
import type { Address, OrderIssue, Shipment, SortKey } from '../services/shop/types';

export type OnboardingStackParams = {
  Splash: undefined;
  Intro: undefined;
  Login: undefined;
  Signup: undefined;
  OTP: { phone: string; name?: string; role?: string };
  Preferences: { fromProfile?: boolean };
};

export type HomeTabParams = {
  HomeScreen: undefined;
  FarmProfile: { farmId: string };
  ForestSpaceDetail: { forestSpaceId: string };
};

export type DiscoverTabParams = {
  DiscoverScreen: { initialTab?: 'farms' | 'events' | 'seeds' | 'forest' } | undefined;
  FarmProfile: { farmId: string };
  EventDetail: { eventId: string };
  SeedDetail: { seedId: string };
  ForestSpaceDetail: { forestSpaceId: string };
};

export type MarketplaceTabParams = {
  MarketplaceScreen: undefined;
  ProductList: { title?: string; category?: string; farm?: string; q?: string; sort?: SortKey } | undefined;
  Search: undefined;
  ProductDetail: { handle: string };
  FarmShop: { handle: string };
};

export type CommunityTabParams = {
  CommunityScreen: undefined;
  PostDetail: { postId: string };
  CreatePost: undefined;
};

export type ProfileTabParams = {
  ProfileScreen: undefined;
  EditPreferences: { fromProfile?: boolean };
};

export type MainTabParams = {
  Home: NavigatorScreenParams<HomeTabParams>;
  Discover: NavigatorScreenParams<DiscoverTabParams>;
  Marketplace: NavigatorScreenParams<MarketplaceTabParams>;
  Community: NavigatorScreenParams<CommunityTabParams>;
  Profile: NavigatorScreenParams<ProfileTabParams>;
};

/** Top-level stack: the tabs plus screens any tab can open. */
export type AppStackParams = {
  Tabs: NavigatorScreenParams<MainTabParams> | undefined;
  RegisterFarm: { farmId?: string } | undefined;
  ShareSeed: { seedId?: string } | undefined;
  EditProfile: undefined;
  Volunteer: undefined;
  MyListings: undefined;
  Saved: undefined;
  About: undefined;
  Badges: undefined;
  Notifications: undefined;
  // Store
  Cart: undefined;
  Checkout: undefined;
  AddressForm: { address?: Address; useForCart?: boolean } | undefined;
  OrderSuccess: { orderId: string; displayId: number; total: number; farms: number };
  Orders: undefined;
  OrderDetail: { orderId: string };
  WriteReview: { productId: string; title: string; thumbnail?: string | null };
  ReportIssue: { orderId: string; shipment: Shipment; issues: OrderIssue[] };
  Wishlist: undefined;
  // Farm shop (sellers)
  SellerHome: undefined;
  SellerApply: { edit?: boolean } | undefined;
  SellerProductForm: { productId?: string } | undefined;
  SellerOrders: { tab?: 'new' | 'active' | 'shipped' | 'done' } | undefined;
  SellerEarnings: undefined;
  // Events
  MyEvents: undefined;
  HostEvent: { eventId?: string } | undefined;
  HostedEvents: undefined;
  ManageEvent: { eventId: string };
  // Farm stays
  Stays: undefined;
  StayDetail: { stayId: string; roomId?: string };
  BookStay: { stayId: string; roomId: string; checkIn: string; checkOut: string; guests: number; rooms: number };
  MyStayBookings: undefined;
  MyStays: undefined;
  HostStay: { stayId?: string } | undefined;
  ManageStay: { stayId: string };
  // Blog
  Blog: undefined;
  BlogPost: { id: string };
};
