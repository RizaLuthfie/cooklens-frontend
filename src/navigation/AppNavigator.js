import React from 'react';
import {View, Text, StyleSheet, Image} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useAuth} from '../context/AuthContext';

// Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import EmailVerificationScreen from '../screens/EmailVerificationScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import HomeScreen from '../screens/HomeScreen';
import CameraScreen from '../screens/CameraScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RecipeResultsScreen from '../screens/RecipeResultsScreen';
import RecipeDetailScreen from '../screens/RecipeDetailScreen';
import HistoryScreen from '../screens/HistoryScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const COLORS = {
  primary: '#FF6B35',
  primaryLight: '#FFF0EB',
  text: '#1F2937',
  textSecondary: '#6B7280',
  white: '#FFFFFF',
  background: '#F8FAFC',
};

const ICONS = {
  home: require('../assets/icons/ikon_home.png'),
  scan: require('../assets/icons/ikon_scan.png'),
  love: require('../assets/icons/ikon_love.png'),
  profile: require('../assets/icons/ikon_profile.png'),
};

const TabIcon = ({focused, icon, label}) => (
  <View style={styles.tabIconContainer}>
    <View style={[styles.iconWrapper, focused && styles.iconWrapperActive]}>
      <Image source={icon} style={[styles.tabIcon, focused && styles.tabIconActive]} resizeMode="contain" />
    </View>
    <Text style={[styles.tabLabel, focused && styles.tabLabelActive]} numberOfLines={1} ellipsizeMode="clip">
      {label}
    </Text>
  </View>
);

const TabNavigator = () => {
  const insets = useSafeAreaInsets();
  
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 60 + insets.bottom,
          backgroundColor: COLORS.white,
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          paddingTop: 8,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: -2},
          shadowOpacity: 0.1,
          shadowRadius: 4,
        },
      }}>
      <Tab.Screen name="Home" component={HomeScreen} options={{tabBarIcon: ({focused}) => <TabIcon focused={focused} icon={ICONS.home} label="Home" />}} />
      <Tab.Screen name="Scan" component={CameraScreen} options={{tabBarIcon: ({focused}) => <TabIcon focused={focused} icon={ICONS.scan} label="Scan" />}} />
      <Tab.Screen name="Favs" component={FavoritesScreen} options={{tabBarIcon: ({focused}) => <TabIcon focused={focused} icon={ICONS.love} label="Favs" />}} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{tabBarIcon: ({focused}) => <TabIcon focused={focused} icon={ICONS.profile} label="Profil" />}} />
    </Tab.Navigator>
  );
};

// Auth Stack
const AuthStack = () => (
  <Stack.Navigator screenOptions={{headerShown: false}}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
    <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />
    <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
  </Stack.Navigator>
);

// Main Stack
const MainStack = () => (
  <Stack.Navigator screenOptions={{headerShown: false}}>
    <Stack.Screen name="MainTabs" component={TabNavigator} />
    <Stack.Screen name="RecipeResults" component={RecipeResultsScreen} />
    <Stack.Screen name="RecipeDetail" component={RecipeDetailScreen} />
    <Stack.Screen name="History" component={HistoryScreen} />
    <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
  </Stack.Navigator>
);

const AppNavigator = () => {
  const {user, loading} = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background},
  loadingText: {fontSize: 16, color: COLORS.textSecondary},
  tabIconContainer: {alignItems: 'center', justifyContent: 'center', minHeight: 50, paddingVertical: 2, maxWidth: 80},
  iconWrapper: {width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent'},
  iconWrapperActive: {backgroundColor: COLORS.primaryLight},
  tabIcon: {width: 22, height: 22, opacity: 0.6},
  tabIconActive: {opacity: 1},
  tabLabel: {fontSize: 11, marginTop: 2, color: COLORS.textSecondary, textAlign: 'center', includeFontPadding: false, textAlignVertical: 'center'},
  tabLabelActive: {color: COLORS.primary, fontWeight: '600'},
});

export default AppNavigator;