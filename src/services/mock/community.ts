import { Post, User } from '../../types';

const mockUsers: User[] = [
  { id: 'u1', name: 'Ramesh Babu', phone: '9876543210', role: 'farmer', avatar: 'https://i.pravatar.cc/100?img=3' },
  { id: 'u2', name: 'Kavitha Reddy', phone: '9876543211', role: 'farmer', avatar: 'https://i.pravatar.cc/100?img=5', verificationBadge: true },
  { id: 'u3', name: 'Suresh Nair', phone: '9876543212', role: 'farmer', avatar: 'https://i.pravatar.cc/100?img=7' },
  { id: 'u4', name: 'Priya Mehta', phone: '9876543213', role: 'volunteer', avatar: 'https://i.pravatar.cc/100?img=9' },
  { id: 'u5', name: 'Arjun Sharma', phone: '9876543214', role: 'explorer', avatar: 'https://i.pravatar.cc/100?img=11' },
];

export const mockPosts: Post[] = [
  {
    id: 'post1',
    author: mockUsers[0],
    content: 'Just harvested my first batch of Sona Masuri using Jivamrit this season. The yield was 20% better than last year! Zero external inputs, pure ZBNF. Grateful to Subhash Palekar ji for this knowledge. 🌾',
    image: 'https://images.unsplash.com/photo-1500651230702-0e2d8a49d4e7?w=400',
    category: 'PALEKAR_NF',
    likes: 47,
    comments: [
      { id: 'c1', author: mockUsers[3], text: 'Amazing results! What was your Jivamrit dosage per acre?', createdAt: '2026-05-02T10:00:00Z' },
      { id: 'c2', author: mockUsers[1], text: 'Wonderful! We had similar results. The soil structure improved too.', createdAt: '2026-05-02T11:00:00Z' },
    ],
    createdAt: '2026-05-01T08:00:00Z',
  },
  {
    id: 'post2',
    author: mockUsers[1],
    content: 'Our permaculture design course this weekend was a beautiful experience. 25 participants from 8 different states came together. Sharing the guild planting design we finalised — nitrogen fixers, fruit trees, and herbs all working together.',
    image: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400',
    category: 'PERMACULTURE',
    likes: 83,
    comments: [
      { id: 'c3', author: mockUsers[4], text: 'I attended this! It was transformative. When is the next one?', createdAt: '2026-05-02T14:00:00Z' },
    ],
    createdAt: '2026-04-30T09:00:00Z',
  },
  {
    id: 'post3',
    author: mockUsers[2],
    content: 'Found this beautiful Malabar giant squirrel nest in our food forest today. When your farm becomes a habitat — that is when you know the ecosystem is healing. Nature\'s approval stamp!',
    image: 'https://images.unsplash.com/photo-1425913397330-cf8af2ff40a1?w=400',
    category: 'NATURE_EXPLORATION',
    likes: 124,
    comments: [],
    createdAt: '2026-04-29T15:00:00Z',
  },
  {
    id: 'post4',
    author: mockUsers[3],
    content: 'Spent 3 weeks volunteering at Vrindavan Natural Farm. Learned more in 3 weeks than I did in 3 years of reading! The farm runs entirely on cow-based inputs. Looking for more opportunities like this.',
    category: 'VOLUNTEERING',
    likes: 56,
    comments: [
      { id: 'c4', author: mockUsers[0], text: 'So glad you came Priya! You were a great help. We have another batch starting June.', createdAt: '2026-04-28T12:00:00Z' },
    ],
    createdAt: '2026-04-28T10:00:00Z',
  },
];
