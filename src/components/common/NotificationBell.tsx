import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, Shadow } from '../../constants/theme';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { useNotificationStore } from '../../store/useNotificationStore';
import { PressableScale } from './PressableScale';

/** Bell with a live unread count. Opens the Alerts screen. */
export const NotificationBell: React.FC<{ style?: StyleProp<ViewStyle>; color?: string }> = ({ style, color = Colors.primaryDark }) => {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const unread = useNotificationStore(s => s.unread);
  return (
    <PressableScale
      style={[styles.bell, style]}
      onPress={() => nav.navigate('Notifications')}
      accessibilityRole="button"
      accessibilityLabel={t('nt.bell', { count: unread })}>
      <Icon name={unread ? 'bell-badge-outline' : 'bell-outline'} size={24} color={color} />
      {unread > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unread > 99 ? '99+' : unread}</Text>
        </View>
      )}
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  bell: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  badge: { position: 'absolute', top: 4, right: 3, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: Colors.error, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },
});
