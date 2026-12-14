export type AppTab = 'Home' | 'Explore' | 'Communities' | 'Notifications' | 'Profile';

export type AppUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  bio: string;
  category?: string;
  avatar: string;
  cover: string;
  isCreator: boolean;
  followers: number;
};

export type DemoAccount = AppUser & { password: string };

export type Comment = {
  id: string;
  userId: string;
  text: string;
  createdAt: string;
};

export type Post = {
  id: string;
  userId: string;
  text: string;
  image?: string;
  createdAt: string;
  likes: string[];
  comments: Comment[];
  communityId?: string;
};

export type Community = {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
  ownerId: string;
  members: string[];
};

export type Membership = {
  id: string;
  creatorId: string;
  plan: string;
  price: string;
  benefits: string[];
  memberIds: string[];
};

export type MembershipEvent = {
  id: string;
  membershipId: string;
  userId: string;
  action: 'joined' | 'cancelled';
  createdAt: string;
};

export type NotificationItem = {
  id: string;
  userId: string;
  kind: 'like' | 'comment' | 'follow' | 'community';
  actorId: string;
  text: string;
  createdAt: string;
  read: boolean;
};

export type AppData = {
  users: AppUser[];
  accounts: DemoAccount[];
  posts: Post[];
  communities: Community[];
  memberships: Membership[];
  membershipHistory: MembershipEvent[];
  notifications: NotificationItem[];
  following: string[];
  joinedCommunities: string[];
  savedPosts: string[];
  currentUserId: string | null;
  darkMode: boolean;
  notificationPreferences: {
    likes: boolean;
    comments: boolean;
    follows: boolean;
    communities: boolean;
  };
  privacyPreferences: {
    privateProfile: boolean;
    emailDiscovery: boolean;
  };
};
