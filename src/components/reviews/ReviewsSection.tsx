import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { Review, ReviewTarget, deleteReview, fetchReviews, replyToReview, saveReview } from '../../services/api/reviews';
import { BottomSheet } from '../common/BottomSheet';
import { Button } from '../common/Button';
import { PhotoPicker } from '../common/PhotoPicker';
import { PressableScale } from '../common/PressableScale';
import { SmartImage } from '../common/SmartImage';
import { Avatar } from '../community/PostCard';

export const Stars: React.FC<{ n: number; size?: number; onPick?: (n: number) => void }> = ({ n, size = 14, onPick }) => (
  <View style={styles.stars}>
    {[1, 2, 3, 4, 5].map(i => {
      const icon = i <= Math.floor(n) ? 'star' : i - n < 1 && i - n > 0.25 ? 'star-half-full' : 'star-outline';
      const star = <Icon name={icon} size={size} color={i <= Math.ceil(n) ? '#F5A524' : Colors.separator} />;
      return onPick ? (
        <PressableScale key={i} onPress={() => onPick(i)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${i}`}>{star}</PressableScale>
      ) : (
        <React.Fragment key={i}>{star}</React.Fragment>
      );
    })}
  </View>
);

const shortDate = (s: string) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** Rating summary, the reviews, and a sheet to write one. Drop it into any detail screen. */
export const ReviewsSection: React.FC<{ type: ReviewTarget; id: string }> = ({ type, id }) => {
  const { t } = useTranslation();
  const userId = useAuthStore(s => s.user?.id);
  const queryClient = useQueryClient();
  const key = ['reviews', type, id, userId];
  const { data } = useQuery({ queryKey: key, queryFn: () => fetchReviews(type, id, userId) });
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);

  if (!data) return null;
  const { reviews, average, count, mine, canReview, isOwner } = data;
  const shown = all ? reviews : reviews.slice(0, 3);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['reviews', type, id] });

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.title}>{t('eg.rv.title')}</Text>
        {count > 0 && (
          <View style={styles.summary}>
            <Text style={styles.avg}>{average.toFixed(1)}</Text>
            <View>
              <Stars n={average} size={15} />
              <Text style={styles.count}>{count === 1 ? t('eg.rv.one') : t('eg.rv.many', { n: count })}</Text>
            </View>
          </View>
        )}
      </View>

      {isOwner ? (
        <Hint icon="message-reply-text-outline" text={t('eg.rv.own')} />
      ) : canReview || mine ? (
        <PressableScale style={styles.cta} onPress={() => setOpen(true)} to={0.98}>
          <Icon name={mine ? 'pencil-outline' : 'star-plus-outline'} size={20} color={Colors.primary} />
          <Text style={styles.ctaText}>{mine ? t('eg.rv.edit') : t('eg.rv.write')}</Text>
          <Icon name="chevron-right" size={20} color={Colors.primary} />
        </PressableScale>
      ) : userId && (type === 'event' || type === 'stay') ? (
        <Hint icon="information-outline" text={type === 'event' ? t('eg.rv.needAttend') : t('eg.rv.needStay')} />
      ) : null}

      {count === 0 && !mine ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{t('eg.rv.none')}</Text>
          {(canReview || !userId) && <Text style={styles.emptySub}>{t('eg.rv.beFirst')}</Text>}
        </View>
      ) : (
        shown.map(r => <ReviewItem key={r.id} r={r} mine={r.userId === userId} canReply={isOwner} onChanged={refresh} />)
      )}
      {reviews.length > 3 && (
        <PressableScale onPress={() => setAll(a => !a)} style={styles.more}>
          <Text style={styles.moreText}>{all ? t('eg.rv.showLess') : t('eg.rv.seeAll', { n: reviews.length })}</Text>
        </PressableScale>
      )}

      {userId && (
        <ReviewSheet
          visible={open}
          onClose={() => setOpen(false)}
          mine={mine}
          onSave={async (rating, body, photos) => {
            await saveReview(userId, type, id, rating, body, photos);
            refresh();
          }}
          onDelete={mine ? async () => { await deleteReview(mine.id); refresh(); } : undefined}
        />
      )}
    </View>
  );
};

const Hint: React.FC<{ icon: string; text: string }> = ({ icon, text }) => (
  <View style={styles.hint}>
    <Icon name={icon} size={18} color={Colors.textSecondary} />
    <Text style={styles.hintText}>{text}</Text>
  </View>
);

const ReviewItem: React.FC<{ r: Review; mine: boolean; canReply: boolean; onChanged: () => void }> = ({ r, mine, canReply, onChanged }) => {
  const { t } = useTranslation();
  const [replying, setReplying] = useState(false);
  const [text, setText] = useState(r.reply ?? '');
  const send = useMutation({
    mutationFn: () => replyToReview(r.id, text),
    onSuccess: () => { setReplying(false); onChanged(); },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });
  return (
    <View style={[styles.item, r.hidden && styles.itemHidden]}>
      <View style={styles.itemTop}>
        <Avatar name={r.author} uri={r.avatar} size={36} />
        <View style={styles.flex}>
          <Text style={styles.author}>{mine ? t('eg.rv.you') : r.author}</Text>
          <View style={styles.metaRow}>
            <Stars n={r.rating} size={13} />
            <Text style={styles.date}>{shortDate(r.createdAt)}</Text>
          </View>
        </View>
      </View>
      {r.hidden && <Text style={styles.hiddenNote}>{t('eg.rv.hiddenMine', { reason: r.hiddenReason ?? '' })}</Text>}
      {!!r.body && <Text style={styles.body}>{r.body}</Text>}
      {r.photos.length > 0 && (
        <View style={styles.photos}>
          {r.photos.slice(0, 4).map(p => <SmartImage key={p} uri={p} style={styles.photo} />)}
        </View>
      )}
      {!!r.reply && !replying && (
        <View style={styles.reply}>
          <Text style={styles.replyBy}>{r.replyByOwner ? t('eg.rv.ownerReply') : t('eg.rv.teamReply')}</Text>
          <Text style={styles.replyText}>{r.reply}</Text>
        </View>
      )}
      {canReply && !mine && (
        replying ? (
          <View style={styles.replyBox}>
            <TextInput style={styles.replyInput} value={text} onChangeText={setText} placeholder={t('eg.rv.replyPh')} placeholderTextColor={Colors.textMuted} multiline maxLength={1000} autoFocus />
            <View style={styles.replyBtns}>
              <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={() => { setReplying(false); setText(r.reply ?? ''); }} />
              <Button title={t('eg.rv.replySend')} size="sm" onPress={() => send.mutate()} loading={send.isPending} disabled={!text.trim()} />
            </View>
          </View>
        ) : (
          <PressableScale style={styles.replyLink} onPress={() => setReplying(true)}>
            <Icon name="reply" size={16} color={Colors.primary} />
            <Text style={styles.replyLinkText}>{r.reply ? t('eg.rv.editReply') : t('eg.rv.reply')}</Text>
          </PressableScale>
        )
      )}
    </View>
  );
};

const ReviewSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  mine?: Review;
  onSave: (rating: number, body: string, photos: string[]) => Promise<void>;
  onDelete?: () => Promise<void>;
}> = ({ visible, onClose, mine, onSave, onDelete }) => {
  const { t } = useTranslation();
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [body, setBody] = useState(mine?.body ?? '');
  const [photos, setPhotos] = useState<string[]>(mine?.photos ?? []);
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState(mine?.id);
  // Load the member's existing review when it arrives or changes.
  if (seen !== mine?.id) {
    setSeen(mine?.id);
    setRating(mine?.rating ?? 0);
    setBody(mine?.body ?? '');
    setPhotos(mine?.photos ?? []);
  }

  const save = async () => {
    setBusy(true);
    try {
      await onSave(rating, body, photos);
      onClose();
      if (!mine) Alert.alert(t('eg.rv.thanks'));
    } catch (e) {
      Alert.alert(t('common.error'), (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const remove = () =>
    Alert.alert(t('eg.rv.deleteAsk'), t('eg.cm.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('eg.cm.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await onDelete?.();
            setSeen(undefined);
            onClose();
          } catch (e) {
            Alert.alert(t('common.error'), (e as Error).message);
          }
        },
      },
    ]);

  return (
    <BottomSheet visible={visible} onClose={onClose} title={mine ? t('eg.rv.edit') : t('eg.rv.write')}>
      <Text style={styles.label}>{t('eg.rv.yourRating')}</Text>
      <View style={styles.pickRow}>
        <Stars n={rating} size={38} onPick={setRating} />
        <Text style={styles.pickLabel}>{rating ? t(`eg.rv.stars.${rating}`) : t('eg.rv.pickStars')}</Text>
      </View>
      <TextInput
        style={styles.bodyInput}
        value={body}
        onChangeText={setBody}
        placeholder={t('eg.rv.bodyPh')}
        placeholderTextColor={Colors.textMuted}
        multiline
        maxLength={2000}
        textAlignVertical="top"
      />
      <Text style={styles.label}>{t('eg.cm.addPhotos')}</Text>
      <PhotoPicker photos={photos} onChange={setPhotos} folder="reviews" max={4} />
      <View style={styles.sheetBtn}>
        <Button title={mine ? t('eg.rv.update') : t('eg.rv.post')} onPress={save} loading={busy} disabled={!rating} fullWidth size="lg" />
      </View>
      {onDelete && (
        <PressableScale style={styles.deleteBtn} onPress={remove}>
          <Text style={styles.deleteText}>{t('eg.rv.deleteMine')}</Text>
        </PressableScale>
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { marginTop: 24 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avg: { fontSize: 30, fontWeight: '900', color: Colors.textMain },
  count: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  stars: { flexDirection: 'row', gap: 1, alignItems: 'center' },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: `${Colors.primary}55`, backgroundColor: `${Colors.primary}0D`, marginBottom: 12 },
  ctaText: { flex: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.primary },
  hint: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surfaceSecondary, marginBottom: 12 },
  hintText: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 19 },
  empty: { paddingVertical: 14, alignItems: 'center' },
  emptyTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  emptySub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 3 },
  item: { padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.surface, marginBottom: 10, borderWidth: 1, borderColor: Colors.border },
  itemHidden: { borderStyle: 'dashed', opacity: 0.85 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  author: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  date: { fontSize: FontSize.xs, color: Colors.textMuted },
  hiddenNote: { fontSize: FontSize.sm, color: Colors.warning, marginTop: 8 },
  body: { fontSize: FontSize.md, color: Colors.textMain, lineHeight: 22, marginTop: 10 },
  photos: { flexDirection: 'row', gap: 6, marginTop: 10 },
  photo: { width: 72, height: 72, borderRadius: Radius.sm },
  reply: { marginTop: 10, padding: 10, borderRadius: Radius.md, backgroundColor: `${Colors.primary}0F`, borderLeftWidth: 3, borderLeftColor: Colors.primary },
  replyBy: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.primary },
  replyText: { fontSize: FontSize.sm, color: Colors.textMain, lineHeight: 20, marginTop: 2 },
  replyLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10, alignSelf: 'flex-start' },
  replyLinkText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primary },
  replyBox: { marginTop: 10 },
  replyInput: { minHeight: 70, padding: 10, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.background, fontSize: FontSize.md, color: Colors.textMain, textAlignVertical: 'top' },
  replyBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  more: { alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 16 },
  moreText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primary },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginTop: 6, marginBottom: 8 },
  pickRow: { alignItems: 'center', gap: 6, marginBottom: 14 },
  pickLabel: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textSecondary },
  bodyInput: { minHeight: 110, padding: 14, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontSize: FontSize.md, color: Colors.textMain, lineHeight: 22, marginBottom: 14 },
  sheetBtn: { marginTop: 18 },
  deleteBtn: { alignSelf: 'center', paddingVertical: 14 },
  deleteText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.error },
});
