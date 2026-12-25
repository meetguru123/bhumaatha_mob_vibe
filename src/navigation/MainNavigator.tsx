import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  AppStackParams, MainTabParams, HomeTabParams, DiscoverTabParams, MarketplaceTabParams, CommunityTabParams, ProfileTabParams,
} from './types';
import { FloatingTabBar } from './FloatingTabBar';

import { HomeScreen } from '../screens/home/HomeScreen';
import { DiscoverScreen } from '../screens/discover/DiscoverScreen';
import { FarmProfileScreen } from '../screens/discover/FarmProfileScreen';
import { ForestSpaceDetailScreen } from '../screens/discover/ForestSpaceDetailScreen';
import { EventDetailScreen } from '../screens/events/EventDetailScreen';
import { SeedDetailScreen } from '../screens/seeds/SeedDetailScreen';
import { MarketplaceScreen } from '../screens/marketplace/MarketplaceScreen';
import { ProductDetailScreen } from '../screens/marketplace/ProductDetailScreen';
import { CommunityScreen } from '../screens/community/CommunityScreen';
import { PostDetailScreen } from '../screens/community/PostDetailScreen';
import { CreatePostScreen } from '../screens/community/CreatePostScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { PreferencesScreen } from '../screens/onboarding/PreferencesScreen';
import { VolunteerScreen } from '../screens/volunteer/VolunteerScreen';
import { RegisterFarmScreen } from '../screens/farmer/RegisterFarmScreen';
import { ShareSeedScreen } from '../screens/farmer/ShareSeedScreen';
import { MyListingsScreen } from '../screens/profile/MyListingsScreen';
import { SavedScreen } from '../screens/profile/SavedScreen';
import { AboutScreen } from '../screens/profile/AboutScreen';
import { BadgesScreen } from '../screens/profile/BadgesScreen';
import { BadgeCelebration } from '../components/badges/BadgeCelebration';

const App = createNativeStackNavigator<AppStackParams>();
const Tab = createBottomTabNavigator<MainTabParams>();
const HomeStack = createNativeStackNavigator<HomeTabParams>();
const DiscoverStack = createNativeStackNavigator<DiscoverTabParams>();
const MarketplaceStack = createNativeStackNavigator<MarketplaceTabParams>();
const CommunityStack = createNativeStackNavigator<CommunityTabParams>();
const ProfileStack = createNativeStackNavigator<ProfileTabParams>();

const stackOptions = { headerShown: false, animation: 'fade_from_bottom' } as const;

const HomeNavigator = () => (
  <HomeStack.Navigator screenOptions={stackOptions}>
    <HomeStack.Screen name="HomeScreen" component={HomeScreen} />
    <HomeStack.Screen name="FarmProfile" component={FarmProfileScreen} />
    <HomeStack.Screen name="ForestSpaceDetail" component={ForestSpaceDetailScreen} />
  </HomeStack.Navigator>
);

const DiscoverNavigator = () => (
  <DiscoverStack.Navigator screenOptions={stackOptions}>
    <DiscoverStack.Screen name="DiscoverScreen" component={DiscoverScreen} />
    <DiscoverStack.Screen name="FarmProfile" component={FarmProfileScreen} />
    <DiscoverStack.Screen name="ForestSpaceDetail" component={ForestSpaceDetailScreen} />
    <DiscoverStack.Screen name="EventDetail" component={EventDetailScreen} />
    <DiscoverStack.Screen name="SeedDetail" component={SeedDetailScreen} />
  </DiscoverStack.Navigator>
);

const MarketplaceNavigator = () => (
  <MarketplaceStack.Navigator screenOptions={stackOptions}>
    <MarketplaceStack.Screen name="MarketplaceScreen" component={MarketplaceScreen} />
    <MarketplaceStack.Screen name="ProductDetail" component={ProductDetailScreen} />
  </MarketplaceStack.Navigator>
);

const CommunityNavigator = () => (
  <CommunityStack.Navigator screenOptions={stackOptions}>
    <CommunityStack.Screen name="CommunityScreen" component={CommunityScreen} />
    <CommunityStack.Screen name="PostDetail" component={PostDetailScreen} />
    <CommunityStack.Screen name="CreatePost" component={CreatePostScreen} />
  </CommunityStack.Navigator>
);

const ProfileNavigator = () => (
  <ProfileStack.Navigator screenOptions={stackOptions}>
    <ProfileStack.Screen name="ProfileScreen" component={ProfileScreen} />
    <ProfileStack.Screen name="EditPreferences" component={PreferencesScreen as any} initialParams={{ fromProfile: true }} />
  </ProfileStack.Navigator>
);

const Tabs = () => {
  const { t } = useTranslation();
  return (
    <Tab.Navigator tabBar={props => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeNavigator} options={{ tabBarLabel: t('tabs.home') }} />
      <Tab.Screen name="Discover" component={DiscoverNavigator} options={{ tabBarLabel: t('tabs.discover') }} />
      <Tab.Screen name="Marketplace" component={MarketplaceNavigator} options={{ tabBarLabel: t('tabs.marketplace') }} />
      <Tab.Screen name="Community" component={CommunityNavigator} options={{ tabBarLabel: t('tabs.community') }} />
      <Tab.Screen name="Profile" component={ProfileNavigator} options={{ tabBarLabel: t('tabs.profile') }} />
    </Tab.Navigator>
  );
};

export const MainNavigator = () => (
  <>
  <App.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <App.Screen name="Tabs" component={Tabs} />
    <App.Screen name="RegisterFarm" component={RegisterFarmScreen} />
    <App.Screen name="ShareSeed" component={ShareSeedScreen} />
    <App.Screen name="Volunteer" component={VolunteerScreen} />
    <App.Screen name="MyListings" component={MyListingsScreen} />
    <App.Screen name="Saved" component={SavedScreen} />
    <App.Screen name="About" component={AboutScreen} />
    <App.Screen name="Badges" component={BadgesScreen} />
  </App.Navigator>
  {/* Celebrates newly earned badges anywhere in the app */}
  <BadgeCelebration />
  </>
);
