import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ProfileTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';

type Props = NativeStackScreenProps<ProfileTabParams, 'Settings'>;

export const SettingsScreen: React.FC<Props> = ({ navigation }) => (
  <View style={styles.flex}>
    <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
    <View style={styles.header}>
      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.back}>←</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Settings</Text>
      <View style={{ width: 30 }} />
    </View>
    <ScrollView>
      <View style={styles.comingSoon}>
        <Text style={styles.emoji}>⚙️</Text>
        <Text style={styles.heading}>Settings</Text>
        <Text style={styles.sub}>Notifications, privacy and more settings coming in the next update.</Text>
      </View>
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.md, paddingTop: 52, borderBottomWidth: 1, borderBottomColor: Colors.border },
  back: { fontSize: FontSize.xl, color: Colors.primary },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain },
  comingSoon: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, marginTop: 80 },
  emoji: { fontSize: 56, marginBottom: Spacing.lg },
  heading: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.textMain, marginBottom: Spacing.sm },
  sub: { fontSize: FontSize.md, color: Colors.textMuted, textAlign: 'center', lineHeight: 22 },
});
