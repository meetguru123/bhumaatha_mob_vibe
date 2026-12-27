import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  AppStackParams, MainTabParams, HomeTabParams, DiscoverTabParams, MarketplaceTabParams, CommunityTabParams, ProfileTabParams,
} from './types';
import { FloatingTabBar } from './FloatingTabBar';

// Only the first screen is imported eagerly. Every other screen is required the first
// time it is opened (getComponent), so its code does not run during app start-up.
import { HomeScreen } from '../screens/home/HomeScreen';
import { BadgeCelebration } from '../components/badges/BadgeCelebration';
import { ToastHost } from '../components/shop/Toast';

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
    <HomeStack.Screen name="FarmProfile" getComponent={() => require('../screens/discover/FarmProfileScreen').FarmProfileScreen} />
    <HomeStack.Screen name="ForestSpaceDetail" getComponent={() => require('../screens/discover/ForestSpaceDetailScreen').ForestSpaceDetailScreen} />
  </HomeStack.Navigator>
);

const DiscoverNavigator = () => (
  <DiscoverStack.Navigator screenOptions={stackOptions}>
    <DiscoverStack.Screen name="DiscoverScreen" getComponent={() => require('../screens/discover/DiscoverScreen').DiscoverScreen} />
    <DiscoverStack.Screen name="FarmProfile" getComponent={() => require('../screens/discover/FarmProfileScreen').FarmProfileScreen} />
    <DiscoverStack.Screen name="ForestSpaceDetail" getComponent={() => require('../screens/discover/ForestSpaceDetailScreen').ForestSpaceDetailScreen} />
    <DiscoverStack.Screen name="EventDetail" getComponent={() => require('../screens/events/EventDetailScreen').EventDetailScreen} />
    <DiscoverStack.Screen name="SeedDetail" getComponent={() => require('../screens/seeds/SeedDetailScreen').SeedDetailScreen} />
  </DiscoverStack.Navigator>
);

const MarketplaceNavigator = () => (
  <MarketplaceStack.Navigator screenOptions={stackOptions}>
    <MarketplaceStack.Screen name="MarketplaceScreen" getComponent={() => require('../screens/marketplace/MarketplaceScreen').MarketplaceScreen} />
    <MarketplaceStack.Screen name="ProductList" getComponent={() => require('../screens/shop/ProductListScreen').ProductListScreen} />
    <MarketplaceStack.Screen name="Search" getComponent={() => require('../screens/shop/SearchScreen').SearchScreen} options={{ animation: 'fade' }} />
    <MarketplaceStack.Screen name="ProductDetail" getComponent={() => require('../screens/marketplace/ProductDetailScreen').ProductDetailScreen} />
    <MarketplaceStack.Screen name="FarmShop" getComponent={() => require('../screens/shop/FarmShopScreen').FarmShopScreen} />
  </MarketplaceStack.Navigator>
);

const CommunityNavigator = () => (
  <CommunityStack.Navigator screenOptions={stackOptions}>
    <CommunityStack.Screen name="CommunityScreen" getComponent={() => require('../screens/community/CommunityScreen').CommunityScreen} />
    <CommunityStack.Screen name="PostDetail" getComponent={() => require('../screens/community/PostDetailScreen').PostDetailScreen} />
    <CommunityStack.Screen name="CreatePost" getComponent={() => require('../screens/community/CreatePostScreen').CreatePostScreen} />
  </CommunityStack.Navigator>
);

const ProfileNavigator = () => (
  <ProfileStack.Navigator screenOptions={stackOptions}>
    <ProfileStack.Screen name="ProfileScreen" getComponent={() => require('../screens/profile/ProfileScreen').ProfileScreen} />
    <ProfileStack.Screen name="EditPreferences" getComponent={() => require('../screens/onboarding/PreferencesScreen').PreferencesScreen} initialParams={{ fromProfile: true }} />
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
    <App.Screen name="RegisterFarm" getComponent={() => require('../screens/farmer/RegisterFarmScreen').RegisterFarmScreen} />
    <App.Screen name="ShareSeed" getComponent={() => require('../screens/farmer/ShareSeedScreen').ShareSeedScreen} />
    <App.Screen name="Volunteer" getComponent={() => require('../screens/volunteer/VolunteerScreen').VolunteerScreen} />
    <App.Screen name="EditProfile" getComponent={() => require('../screens/profile/EditProfileScreen').EditProfileScreen} />
    <App.Screen name="MyListings" getComponent={() => require('../screens/profile/MyListingsScreen').MyListingsScreen} />
    <App.Screen name="Saved" getComponent={() => require('../screens/profile/SavedScreen').SavedScreen} />
    <App.Screen name="About" getComponent={() => require('../screens/profile/AboutScreen').AboutScreen} />
    <App.Screen name="Badges" getComponent={() => require('../screens/profile/BadgesScreen').BadgesScreen} />
    <App.Screen name="Blog" getComponent={() => require('../screens/blog/BlogListScreen').BlogListScreen} />
    <App.Screen name="BlogPost" getComponent={() => require('../screens/blog/BlogPostScreen').BlogPostScreen} />
    <App.Screen name="Notifications" getComponent={() => require('../screens/profile/NotificationsScreen').NotificationsScreen} />
    <App.Screen name="Cart" getComponent={() => require('../screens/shop/CartScreen').CartScreen} />
    <App.Screen name="Checkout" getComponent={() => require('../screens/shop/CheckoutScreen').CheckoutScreen} />
    <App.Screen name="AddressForm" getComponent={() => require('../screens/shop/AddressFormScreen').AddressFormScreen} />
    <App.Screen name="OrderSuccess" getComponent={() => require('../screens/shop/OrderScreens').OrderSuccessScreen} options={{ animation: 'fade', gestureEnabled: false }} />
    <App.Screen name="Orders" getComponent={() => require('../screens/shop/OrderScreens').OrdersScreen} />
    <App.Screen name="OrderDetail" getComponent={() => require('../screens/shop/OrderScreens').OrderDetailScreen} />
    <App.Screen name="WriteReview" getComponent={() => require('../screens/shop/WriteReviewScreen').WriteReviewScreen} />
    <App.Screen name="ReportIssue" getComponent={() => require('../screens/shop/ReportIssueScreen').ReportIssueScreen} />
    <App.Screen name="Wishlist" getComponent={() => require('../screens/shop/WishlistScreen').WishlistScreen} />
    <App.Screen name="MyEvents" getComponent={() => require('../screens/events/MyEventsScreen').MyEventsScreen} />
    <App.Screen name="HostEvent" getComponent={() => require('../screens/events/HostEventScreen').HostEventScreen} />
    <App.Screen name="HostedEvents" getComponent={() => require('../screens/events/HostedEventsScreen').HostedEventsScreen} />
    <App.Screen name="ManageEvent" getComponent={() => require('../screens/events/ManageEventScreen').ManageEventScreen} />
    <App.Screen name="Stays" getComponent={() => require('../screens/stays/StaysScreen').StaysScreen} />
    <App.Screen name="StayDetail" getComponent={() => require('../screens/stays/StayDetailScreen').StayDetailScreen} />
    <App.Screen name="BookStay" getComponent={() => require('../screens/stays/BookStayScreen').BookStayScreen} />
    <App.Screen name="MyStayBookings" getComponent={() => require('../screens/stays/MyStayBookingsScreen').MyStayBookingsScreen} />
    <App.Screen name="MyStays" getComponent={() => require('../screens/stays/MyStaysScreen').MyStaysScreen} />
    <App.Screen name="HostStay" getComponent={() => require('../screens/stays/HostStayScreen').HostStayScreen} />
    <App.Screen name="ManageStay" getComponent={() => require('../screens/stays/ManageStayScreen').ManageStayScreen} />
    <App.Screen name="SellerHome" getComponent={() => require('../screens/seller/SellerHomeScreen').SellerHomeScreen} />
    <App.Screen name="SellerApply" getComponent={() => require('../screens/seller/SellerApplyScreen').SellerApplyScreen} />
    <App.Screen name="SellerProductForm" getComponent={() => require('../screens/seller/SellerProductFormScreen').SellerProductFormScreen} />
    <App.Screen name="SellerOrders" getComponent={() => require('../screens/seller/SellerOrdersScreen').SellerOrdersScreen} />
    <App.Screen name="SellerEarnings" getComponent={() => require('../screens/seller/SellerEarningsScreen').SellerEarningsScreen} />
  </App.Navigator>
  {/* Celebrates newly earned badges anywhere in the app */}
  <BadgeCelebration />
  <ToastHost />
  </>
);
