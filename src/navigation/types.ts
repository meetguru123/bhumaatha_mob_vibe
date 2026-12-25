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
  MarketplaceScreen: { mode?: 'buy' | 'sell' } | undefined;
  ProductDetail: { productId: string };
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
  RegisterFarm: undefined;
  ShareSeed: undefined;
  Volunteer: undefined;
  MyListings: undefined;
  Saved: undefined;
  About: undefined;
  Badges: undefined;
};
