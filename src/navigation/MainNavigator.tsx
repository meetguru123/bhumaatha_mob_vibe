import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { MainTabParams, HomeTabParams, DiscoverTabParams, MarketplaceTabParams, CommunityTabParams, ProfileTabParams } from './types';
import { Colors } from '../constants/theme';

import { HomeScreen } from '../screens/home/HomeScreen';
import { DiscoverScreen } from '../screens/discover/DiscoverScreen';
import { FarmProfileScreen } from '../screens/discover/FarmProfileScreen';
import { ForestSpaceDetailScreen } from '../screens/discover/ForestSpaceDetailScreen';
import { EventDetailScreen } from '../screens/events/EventDetailScreen';
import { SeedDetailScreen } from '../screens/seeds/SeedDetailScreen';
import { MarketplaceScreen } from '../screens/marketplace/MarketplaceScreen';
import { ProductDetailScreen } from '../screens/marketplace/ProductDetailScreen';
import { AddProductScreen } from '../screens/marketplace/AddProductScreen';
import { CommunityScreen } from '../screens/community/CommunityScreen';
import { PostDetailScreen } from '../screens/community/PostDetailScreen';
import { CreatePostScreen } from '../screens/community/CreatePostScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { SettingsScreen } from '../screens/profile/SettingsScreen';
import { SeedDatabaseScreen } from '../screens/seeds/SeedDatabaseScreen';
import { VolunteerScreen } from '../screens/volunteer/VolunteerScreen';
import { PreferencesScreen } from '../screens/onboarding/PreferencesScreen';

const Tab = createBottomTabNavigator<MainTabParams>();
const HomeStack = createNativeStackNavigator<HomeTabParams>();
const DiscoverStack = createNativeStackNavigator<DiscoverTabParams>();
const MarketplaceStack = createNativeStackNavigator<MarketplaceTabParams>();
const CommunityStack = createNativeStackNavigator<CommunityTabParams>();
const ProfileStack = createNativeStackNavigator<ProfileTabParams>();

const HomeNavigator = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="HomeScreen" component={HomeScreen} />
    <HomeStack.Screen name="FarmProfile" component={FarmProfileScreen} />
    <HomeStack.Screen name="ForestSpaceDetail" component={ForestSpaceDetailScreen} />
  </HomeStack.Navigator>
);

const DiscoverNavigator = () => (
  <DiscoverStack.Navigator screenOptions={{ headerShown: false }}>
    <DiscoverStack.Screen name="DiscoverScreen" component={DiscoverScreen} />
    <DiscoverStack.Screen name="FarmProfile" component={FarmProfileScreen} />
    <DiscoverStack.Screen name="ForestSpaceDetail" component={ForestSpaceDetailScreen} />
    <DiscoverStack.Screen name="EventDetail" component={EventDetailScreen} />
    <DiscoverStack.Screen name="SeedDetail" component={SeedDetailScreen} />
  </DiscoverStack.Navigator>
);

const MarketplaceNavigator = () => (
  <MarketplaceStack.Navigator screenOptions={{ headerShown: false }}>
    <MarketplaceStack.Screen name="MarketplaceScreen" component={MarketplaceScreen} />
    <MarketplaceStack.Screen name="ProductDetail" component={ProductDetailScreen} />
    <MarketplaceStack.Screen name="AddProduct" component={AddProductScreen} />
  </MarketplaceStack.Navigator>
);

const CommunityNavigator = () => (
  <CommunityStack.Navigator screenOptions={{ headerShown: false }}>
    <CommunityStack.Screen name="CommunityScreen" component={CommunityScreen} />
    <CommunityStack.Screen name="PostDetail" component={PostDetailScreen} />
    <CommunityStack.Screen name="CreatePost" component={CreatePostScreen} />
  </CommunityStack.Navigator>
);

const ProfileNavigator = () => (
  <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
    <ProfileStack.Screen name="ProfileScreen" component={ProfileScreen} />
    <ProfileStack.Screen name="EditPreferences" component={PreferencesScreen as any} initialParams={{ fromProfile: true }} />
    <ProfileStack.Screen name="SeedDatabase" component={SeedDatabaseScreen} />
    <ProfileStack.Screen name="VolunteerListings" component={VolunteerScreen} />
    <ProfileStack.Screen name="Settings" component={SettingsScreen} />
  </ProfileStack.Navigator>
);

export const MainNavigator = () => {
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.primaryBright,
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          backgroundColor: '#1C1C1E',
          borderTopWidth: 0,
          paddingBottom: 8,
          paddingTop: 8,
          height: 68,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.15,
          shadowRadius: 12,
          elevation: 10,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginTop: 2 },
        tabBarIcon: ({ color, size, focused }) => {
          const icons: Record<string, [string, string]> = {
            Home: ['home', 'home-outline'],
            Discover: ['compass', 'compass-outline'],
            Marketplace: ['storefront', 'storefront-outline'],
            Community: ['account-group', 'account-group-outline'],
            Profile: ['account-circle', 'account-circle-outline'],
          };
          const [active, inactive] = icons[route.name] ?? ['circle', 'circle-outline'];
          return <Icon name={focused ? active : inactive} size={size} color={color} />;
        },
      })}>
      <Tab.Screen name="Home" component={HomeNavigator} options={{ tabBarLabel: t('tabs.home') }} />
      <Tab.Screen name="Discover" component={DiscoverNavigator} options={{ tabBarLabel: t('tabs.discover') }} />
      <Tab.Screen name="Marketplace" component={MarketplaceNavigator} options={{ tabBarLabel: t('tabs.marketplace') }} />
      <Tab.Screen name="Community" component={CommunityNavigator} options={{ tabBarLabel: t('tabs.community') }} />
      <Tab.Screen name="Profile" component={ProfileNavigator} options={{ tabBarLabel: t('tabs.profile') }} />
    </Tab.Navigator>
  );
};
