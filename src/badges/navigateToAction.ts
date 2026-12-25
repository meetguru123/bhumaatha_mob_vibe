import { BadgeAction } from './definitions';

/** Where each locked badge's "Start" button takes the user. `nav` is any navigation object (calls bubble up). */
export function navigateToAction(nav: any, action: BadgeAction) {
  const discover = (initialTab: string) => nav.navigate('Tabs', { screen: 'Discover', params: { screen: 'DiscoverScreen', params: { initialTab } } });
  switch (action) {
    case 'shareSeed': return nav.navigate('ShareSeed');
    case 'volunteer': return nav.navigate('Volunteer');
    case 'registerFarm': return nav.navigate('RegisterFarm');
    case 'myListings': return nav.navigate('MyListings');
    case 'events': return discover('events');
    case 'farms': return discover('farms');
    case 'forests': return discover('forest');
    case 'community': return nav.navigate('Tabs', { screen: 'Community' });
  }
}
