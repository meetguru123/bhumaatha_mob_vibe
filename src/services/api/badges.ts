import { supabase } from '../../lib/supabase';
import { BadgeStats } from '../../badges/definitions';
import { NatureStar, STAR_SELECT, toNatureStar } from './natureStars';

const isMissingTable = (msg?: string) => !!msg && /(does not exist|could not find the table|schema cache)/i.test(msg);

/** Counts of the user's real activity on the server. Local activity (saved, visited) is added by the hook. */
export type ServerStats = Omit<BadgeStats, 'joined' | 'saved' | 'visitedFarms' | 'visitedForests'>;

export const fetchBadgeStats = async (userId: string): Promise<ServerStats> => {
  const [seeds, reservations, farms, volunteer, posts] = await Promise.all([
    supabase.from('seed_plant_hub').select('id', { count: 'exact', head: true }).eq('owner_id', userId),
    supabase.from('reservations').select('id', { count: 'exact', head: true }).eq('user_id', userId).neq('status', 'cancelled'),
    supabase.from('farms').select('verification_status, is_cattle, is_stay').eq('owner1', userId),
    supabase.from('volunteers').select('id, hours_contributed').eq('user_id', userId).maybeSingle(),
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('author_id', userId),
  ]);

  let volunteerEvents = 0;
  if (volunteer.data?.id) {
    const ve = await supabase.from('volunteer_events').select('id', { count: 'exact', head: true }).eq('volunteer_id', volunteer.data.id);
    volunteerEvents = ve.count ?? 0;
  }

  const farmRows = farms.data ?? [];
  const verified = farmRows.filter(f => f.verification_status === 'approved');

  return {
    seeds: seeds.count ?? 0,
    reservations: reservations.count ?? 0,
    farmsRegistered: farmRows.length,
    farmsVerified: verified.length,
    desiFarms: verified.filter(f => f.is_cattle).length,
    stayFarms: verified.filter(f => f.is_stay).length,
    volunteerEvents,
    volunteerHours: volunteer.data?.hours_contributed ?? 0,
    posts: posts.error && isMissingTable(posts.error.message) ? null : posts.count ?? 0,
  };
};

export type FarmRecognition = NatureStar;

/** Nature Stars the BHUMAATHA team awarded to a farm. */
export const fetchFarmNatureStars = async (farmId: string): Promise<FarmRecognition[]> => {
  const { data, error } = await supabase
    .from('nature_stars')
    .select(STAR_SELECT)
    .eq('recipient_farm_id', farmId)
    .eq('is_active', true);
  if (error) return [];
  return ((data ?? []) as unknown as Parameters<typeof toNatureStar>[0][]).map(toNatureStar);
};
