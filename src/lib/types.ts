
import type { Timestamp } from 'firebase/firestore';

export interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
}

export interface User {
    id: string;
    uid: string;
    email: string;
    name?: string;
    tokens: number;
    role?: 'user' | 'admin' | 'ambassador';
    status?: 'pending' | 'approved' | 'rejected';
    collegeId?: string;
    collegeName?: string;
    collegeLogo?: string;
    referredUsersCount?: number;
    createdAt?: Timestamp;
    photoURL?: string;
    isPremium?: boolean;
    premiumBadge?: string;
}

export interface FriendRequest {
    id: string;
    senderId: string;
    status: 'pending' | 'accepted' | 'rejected';
    createdAt: Timestamp;
}

export interface Comment {
    id: string;
    text: string;
    authorId: string;
    createdAt: Timestamp;
}
