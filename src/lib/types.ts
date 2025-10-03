
import type { Timestamp } from 'firebase/firestore';

export interface Category {
  id: string;
  name: string;
}

export interface Confession {
  id:string;
  text: string;
  categoryId: string;
  createdAt: Timestamp;
  status: 'pending' | 'approved' | 'rejected';
}
