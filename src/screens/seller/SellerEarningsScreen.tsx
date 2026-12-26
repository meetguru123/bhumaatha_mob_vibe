import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { fetchEarnings, fetchMySeller } from '../../services/shop/api';
import { formatINR } from '../../utils/money';

type Props = NativeStackScreenProps<AppStackParams, 'SellerEarnings'>;

export const SellerEarningsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['seller', 'earnings'], queryFn: fetchEarnings });
  const meQ = useQuery({ queryKey: ['seller', 'me'], queryFn: fetchMySeller });
  const s = meQ.data?.summary;

  return (
    <View style={styles.root}>
      <TopBar title={t('shop.seller.earningsTitle')} onBack={() => navigation.goBack()} />
      <FlatList
        data={q.data?.entries ?? []}
        keyExtractor={e => e.id}
        contentContainerStyle={[styles.pad, { paddingBottom: 40 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); meQ.refetch(); }} tintColor={Colors.primary} colors={[Colors.primary]} />}
        ListHeaderComponent={
          <View>
            {s && (
              <View style={styles.summary}>
                {([['earned', s.earned], ['pendingPayout', s.pending_payout], ['paidOut', s.paid_out]] as const).map(([k, v]) => (
                  <View key={k} style={styles.sumCell}>
                    <Text style={styles.sumValue}>{formatINR(v)}</Text>
                    <Text style={styles.sumLabel}>{t(`shop.seller.dashboard.${k}`)}</Text>
                  </View>
                ))}
              </View>
            )}
            {q.data && <Text style={styles.note}>{t('shop.seller.earningsSub', { rate: q.data.commission_rate })}</Text>}
          </View>
        }
        ListEmptyComponent={q.isLoading
          ? <View>{[0, 1, 2].map(i => <SkeletonBox key={i} width="100%" height={84} borderRadius={Radius.md} style={styles.mb} />)}</View>
          : <Text style={styles.empty}>{q.isError ? (q.error as Error).message : t('shop.seller.noEarnings')}</Text>}
        renderItem={({ item: e }) => (
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.orderNo}>#{e.order_display_id} · {t(`shop.orders.shipment.${e.status}`)}</Text>
              <Text style={styles.muted}>{formatINR(e.item_subtotal)} − {formatINR(e.commission_amount)}</Text>
              {!!e.payout_reference && <Text style={styles.muted}>{t('shop.seller.ref', { ref: e.payout_reference })}</Text>}
            </View>
            <View style={styles.right}>
              <Text style={styles.amount}>{formatINR(e.payout_amount)}</Text>
              <Text style={[styles.status, e.payout_status === 'paid' ? styles.paid : styles.due]}>{t(`shop.seller.payoutStatus.${e.payout_status}`)}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mb: { marginBottom: 10 },
  summary: { flexDirection: 'row', backgroundColor: Colors.primaryDark, borderRadius: Radius.md, padding: 16 },
  sumCell: { flex: 1, alignItems: 'center' },
  sumValue: { fontSize: FontSize.lg, fontWeight: '900', color: '#fff' },
  sumLabel: { fontSize: 11, color: '#B9D8C4', marginTop: 2, fontWeight: '700', textAlign: 'center' },
  note: { fontSize: 12, color: Colors.textMuted, marginVertical: 14, lineHeight: 18 },
  empty: { textAlign: 'center', color: Colors.textMuted, padding: Spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14, marginBottom: 10, ...Shadow.sm },
  orderNo: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  muted: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  right: { alignItems: 'flex-end' },
  amount: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  status: { fontSize: 11, fontWeight: '900', marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.full, overflow: 'hidden' },
  paid: { backgroundColor: '#E3F6EA', color: Colors.success },
  due: { backgroundColor: '#FFF4E0', color: '#A66300' },
});
