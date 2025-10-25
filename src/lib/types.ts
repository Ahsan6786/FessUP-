

import type { Timestamp } from 'firebase/firestore';

export interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  photoURL?: string;
  audioURL?: string;
  isPremium?: boolean;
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
    premiumBadge?: string;
    premiumStartDate?: Timestamp;
    premiumEndDate?: Timestamp;
    referredBy?: string | null;
    referralEarnings?: number;
    upiId?: string;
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

export interface ChatMessage {
  id: string;
  text: string;
  createdAt: Timestamp;
  senderId: string;
  senderPhotoURL?: string;
  senderEmail?: string;
  senderCollegeId?: string;
  senderName?: string | null;
  isPremium?: boolean;
  premiumBadge?: string;
}

export interface PayoutRequest {
  id: string;
  userId: string;
  amount: number;
  upiId: string;
  status: 'pending' | 'completed';
  requestedAt: Timestamp;
  completedAt?: Timestamp;
}

export interface VideoCall {
    id: string;
    startTime: Timestamp;
    endTime?: Timestamp;
    duration?: number;
}

export interface RandomChatQueueEntry {
    id: string;
    userId: string;
    status: 'waiting' | 'matched';
    createdAt: Timestamp;
    chatId?: string;
    matchedAt?: Timestamp;
    matchedUserId?: string;
}

