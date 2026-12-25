import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppStackParams } from './types';

/** Navigate to app-wide screens (RegisterFarm, Volunteer, Saved…) from anywhere — the call bubbles up to the root stack. */
export const useAppNavigation = () => useNavigation<NativeStackNavigationProp<AppStackParams>>();
