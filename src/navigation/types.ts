import { NavigatorScreenParams } from '@react-navigation/native';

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
  ProductDetail: { productId: string };
  AddProduct: undefined;
};

export type CommunityTabParams = {
  CommunityScreen: undefined;
  PostDetail: { postId: string };
  CreatePost: undefined;
};

export type ProfileTabParams = {
  ProfileScreen: undefined;
  EditPreferences: { fromProfile?: boolean };
  SeedDatabase: undefined;
  VolunteerListings: undefined;
  Settings: undefined;
};

export type MainTabParams = {
  Home: NavigatorScreenParams<HomeTabParams>;
  Discover: NavigatorScreenParams<DiscoverTabParams>;
  Marketplace: NavigatorScreenParams<MarketplaceTabParams>;
  Community: NavigatorScreenParams<CommunityTabParams>;
  Profile: NavigatorScreenParams<ProfileTabParams>;
};
