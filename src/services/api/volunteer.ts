import { VolunteerListing } from '../../types';
import { mockVolunteer } from '../mock/volunteer';

const delay = (ms: number) => new Promise<void>(r => { setTimeout(r, ms); });

export const fetchVolunteerListings = async (): Promise<VolunteerListing[]> => {
  await delay(500);
  return mockVolunteer;
};
