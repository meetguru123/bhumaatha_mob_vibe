import React from 'react';
import { NatureStar } from '../../services/api/natureStars';
import { BadgeMedal } from './BadgeMedal';

/** A Nature Star drawn as its medal. `size` matches the old emoji size; the medal is a little larger. */
export const StarIcon: React.FC<{ star: Pick<NatureStar, 'badge' | 'imageUrl' | 'shape' | 'finish' | 'color' | 'symbol'>; size: number }> = ({ star, size }) => (
  <BadgeMedal badge={star} size={Math.round(size * 1.35)} />
);
