import React, { useState } from 'react';
import {
  View, Text, ScrollView, Image, StyleSheet, TouchableOpacity, StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';
import { fetchEventById } from '../../services/api/events';
import { SkeletonCard } from '../../components/common/SkeletonCard';

type Props = NativeStackScreenProps<DiscoverTabParams, 'EventDetail'>;

export const EventDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { eventId } = route.params;
  const { t } = useTranslation();
  const [registered, setRegistered] = useState(false);
  const { data: event, isLoading } = useQuery({ queryKey: ['event', eventId], queryFn: () => fetchEventById(eventId) });

  if (isLoading) return <View style={styles.flex}><SkeletonCard /></View>;
  if (!event) return <View style={styles.flex}><Text>Event not found</Text></View>;

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {event.image ? (
          <View style={styles.heroWrapper}>
            <Image source={{ uri: event.image }} style={styles.hero} resizeMode="cover" />
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.backArrow}>←</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.heroPlaceholder}>
            <TouchableOpacity style={[styles.backBtn, { position: 'relative', top: 0, left: 0 }]} onPress={() => navigation.goBack()}>
              <Text style={[styles.backArrow, { color: Colors.textMain }]}>←</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.body}>
          <Text style={styles.title}>{event.title}</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoItem}>📅 {event.date}  •  {event.time}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoItem}>📍 {event.location}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoItem}>👤 {t('events.organizer')}: {event.organizer}</Text>
          </View>

          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.description}>{event.description}</Text>

          {event.agenda && event.agenda.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>{t('events.agenda')}</Text>
              {event.agenda.map((item, i) => (
                <View key={i} style={styles.agendaItem}>
                  <Text style={styles.agendaDot}>•</Text>
                  <Text style={styles.agendaText}>{item}</Text>
                </View>
              ))}
            </>
          )}
          <View style={{ height: 80 }} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.registerBtn, registered && styles.registeredBtn]}
          onPress={() => setRegistered(r => !r)}>
          <Text style={styles.registerText}>
            {registered ? `✓ ${t('events.registered')}` : t('events.registerInterest')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  heroWrapper: { position: 'relative' },
  heroPlaceholder: { height: 60, paddingTop: 48, paddingLeft: 16, backgroundColor: Colors.background },
  hero: { width: '100%', height: 240 },
  backBtn: { position: 'absolute', top: 48, left: 16, backgroundColor: 'rgba(0,0,0,0.4)', width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 18 },
  body: { padding: Spacing.lg },
  title: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginBottom: Spacing.md, lineHeight: 32 },
  infoRow: { marginBottom: 6 },
  infoItem: { fontSize: FontSize.sm, color: Colors.textMuted },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  description: { fontSize: FontSize.md, color: Colors.textMain, lineHeight: 24 },
  agendaItem: { flexDirection: 'row', marginBottom: 6 },
  agendaDot: { color: Colors.primary, marginRight: 8, fontSize: FontSize.md },
  agendaText: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, lineHeight: 22 },
  footer: { padding: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface },
  registerBtn: { backgroundColor: Colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center' },
  registeredBtn: { backgroundColor: Colors.success },
  registerText: { color: '#fff', fontWeight: '700', fontSize: FontSize.lg },
});
