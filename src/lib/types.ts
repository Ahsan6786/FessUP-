import type { Timestamp } from 'firebase/firestore';

export interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
}
