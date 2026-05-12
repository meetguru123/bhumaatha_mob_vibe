import { ForestSpace } from '../api/forestSpaces';

export const mockForestSpaces: ForestSpace[] = [
  {
    id: 'fs1',
    name: 'Nallamala Forest Reserve',
    areaInAcres: 120,
    images: ['https://images.unsplash.com/photo-1448375240586-882707db888b?w=600'],
    lat: 15.8333,
    lng: 79.1667,
    description: 'Ancient dry deciduous forest with rich biodiversity, home to tigers and endemic flora.',
    registeredBy: 'Forest Dept, AP',
  },
  {
    id: 'fs2',
    name: 'Araku Valley Community Forest',
    areaInAcres: 45,
    images: ['https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?w=600'],
    lat: 18.3272,
    lng: 82.8751,
    description: 'Tribal-managed community forest with coffee and pepper agroforestry systems.',
    registeredBy: 'Araku Tribal Council',
  },
  {
    id: 'fs3',
    name: 'Western Ghats Shola Patch',
    areaInAcres: 80,
    images: ['https://images.unsplash.com/photo-1425913397330-cf8af2ff40a1?w=600'],
    lat: 10.3528,
    lng: 76.5120,
    description: 'Protected shola grassland ecosystem in the nilgiris supporting endemic species.',
    registeredBy: 'Nature Foundation Kerala',
  },
];
