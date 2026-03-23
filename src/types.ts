export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'client' | 'creator' | 'admin';
  category?: string;
  popularity?: number;
  city?: string;
  bio?: string;
  rating?: number;
  phone?: string;
  portfolioUrl?: string;
  socialHandle?: string;
  latitude?: number;
  longitude?: number;
}

export interface Pitch {
  id?: string;
  creatorId: string;
  clientId: string;
  briefId?: string;
  title: string;
  description: string;
  budget: number;
  status: 'pending' | 'accepted' | 'rejected' | 'countered';
  createdAt: any;
}

export interface AdTemplate {
  id: string;
  name: string;
  description: string;
  price: number;
  platform: 'Instagram' | 'TikTok' | 'YouTube' | 'Facebook' | 'Other';
  type: 'Video' | 'Post' | 'Story' | 'Reel';
}

export interface Booking {
  id?: string;
  clientId: string;
  creatorId: string;
  templateId: string;
  scheduledDate: any;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  paymentStatus: 'unpaid' | 'paid';
  amount: number;
  createdAt: any;
  notes?: string;
}

export interface Lead {
  id?: string;
  name: string;
  email: string;
  businessName: string;
  message?: string;
  createdAt: any;
  status: 'new' | 'contacted' | 'closed';
}

export interface CreatorApplication {
  id?: string;
  uid?: string;
  briefId?: string;
  name: string;
  email: string;
  phone: string;
  portfolioUrl: string;
  socialHandle: string;
  experience: string;
  city: string;
  createdAt: any;
  status: 'pending' | 'reviewed' | 'accepted' | 'rejected';
}

export interface Payment {
  id?: string;
  uid: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed';
  description: string;
  createdAt: any;
}

export interface CampaignBrief {
  id?: string;
  clientId: string;
  title: string;
  description: string;
  requirements: string;
  budget: number;
  status: 'active' | 'completed' | 'draft';
  createdAt: any;
  deadline: string;
  type: string;
  platform?: 'TikTok' | 'Instagram' | 'YouTube' | 'Blog' | 'Facebook' | 'Other';
}

export interface UGCExample {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  businessType: string;
}

export interface Notification {
  id?: string;
  uid: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: any;
  link?: string;
}

export interface Chat {
  id?: string;
  participants: string[];
  lastMessage?: string;
  lastMessageAt: any;
  briefId?: string;
}

export interface Message {
  id?: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: any;
  read: boolean;
}

export interface Block {
  id?: string;
  blockerId: string;
  blockedId: string;
  createdAt: any;
}

export interface Favorite {
  id?: string;
  userId: string;
  creatorId: string;
  createdAt: any;
}

export interface Task {
  id?: string;
  clientId: string;
  creatorId: string;
  title: string;
  description: string;
  deadline: string;
  budget: number;
  status: 'pending' | 'in-progress' | 'review' | 'completed' | 'cancelled';
  createdAt: any;
  campaignBriefId?: string;
}

export interface VideoReview {
  id?: string;
  businessId: string;
  creatorId: string;
  videoUrl: string;
  thumbnailUrl: string;
  rating: number;
  comment: string;
  createdAt: any;
}
