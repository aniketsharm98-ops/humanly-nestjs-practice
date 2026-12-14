import { AppData, AppUser, Community, Post } from '../types';

export type ServiceResult<T> = { data: T } | { error: string };

export const API_BASE_URL = ''; // Set this when connecting a remote backend.

function result<T>(data: T): ServiceResult<T> {
  return { data };
}

export const authService = {
  login(data: AppData, email: string, password: string): ServiceResult<AppData> {
    const account = data.accounts.find(item => item.email.toLowerCase() === email.trim().toLowerCase());
    if (!account || account.password !== password) {
      return { error: 'That email and password combination was not found.' };
    }
    return result({ ...data, currentUserId: account.id });
  },
  register(data: AppData, name: string, email: string, password: string): ServiceResult<AppData> {
    if (data.accounts.some(item => item.email.toLowerCase() === email.trim().toLowerCase())) {
      return { error: 'An account with this email already exists.' };
    }
    const id = `user-${Date.now()}`;
    const user: AppUser & { password: string } = {
      id, name: name.trim(), username: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ''),
      email: email.trim().toLowerCase(), bio: 'Finding my people and sharing what I make.',
      category: 'Art & Design',
      avatar: `https://i.pravatar.cc/160?u=${id}`, cover: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=900',
      isCreator: false, followers: 0, password,
    };
    const { password: accountPassword, ...profile } = user;
    return result({
      ...data, accounts: [...data.accounts, { ...profile, password: accountPassword }], users: [...data.users, profile],
      currentUserId: id,
    });
  },
};

let postIdSequence = 0;

export const postsService = {
  create(data: AppData, text: string, image?: string, communityId?: string): ServiceResult<AppData> {
    if (!data.currentUserId) return { error: 'Sign in to create a post.' };
    let id = '';
    do {
      postIdSequence += 1;
      id = `post-${Date.now()}-${postIdSequence}`;
    } while (data.posts.some(post => post.id === id));
    const post: Post = {
      id, userId: data.currentUserId, text: text.trim(), image: image?.trim() || undefined,
      communityId, createdAt: new Date().toISOString(), likes: [], comments: [],
    };
    return result({ ...data, posts: [post, ...data.posts] });
  },
  toggleLike(data: AppData, postId: string): AppData {
    return { ...data, posts: data.posts.map(post => post.id !== postId ? post : {
      ...post, likes: post.likes.includes(data.currentUserId || '')
        ? post.likes.filter(id => id !== data.currentUserId)
        : [...post.likes, data.currentUserId || ''],
    }) };
  },
  toggleSave(data: AppData, postId: string): AppData {
    return {
      ...data,
      savedPosts: data.savedPosts.includes(postId)
        ? data.savedPosts.filter(id => id !== postId)
        : [postId, ...data.savedPosts],
    };
  },
  update(data: AppData, postId: string, text: string, image?: string): AppData {
    return {
      ...data,
      posts: data.posts.map(post => post.id === postId
        ? { ...post, text: text.trim(), image: image?.trim() || undefined } : post),
    };
  },
  delete(data: AppData, postId: string): AppData {
    return {
      ...data,
      posts: data.posts.filter(post => post.id !== postId),
      savedPosts: data.savedPosts.filter(id => id !== postId),
    };
  },
};

export const usersService = {
  update(data: AppData, userId: string, changes: Partial<AppUser>): AppData {
    const users = data.users.map(user => user.id === userId ? { ...user, ...changes } : user);
    const accounts = data.accounts.map(user => user.id === userId ? { ...user, ...changes } : user);
    return { ...data, users, accounts };
  },
  toggleFollow(data: AppData, userId: string): AppData {
    return { ...data, following: data.following.includes(userId)
      ? data.following.filter(id => id !== userId) : [...data.following, userId] };
  },
};

export const communitiesService = {
  toggleMembership(data: AppData, communityId: string): AppData {
    const joining = !data.joinedCommunities.includes(communityId);
    return {
      ...data,
      joinedCommunities: joining ? [...data.joinedCommunities, communityId] : data.joinedCommunities.filter(id => id !== communityId),
      communities: data.communities.map(community => community.id !== communityId ? community : {
        ...community,
        members: joining
          ? [...community.members, data.currentUserId || '']
          : community.members.filter(id => id !== data.currentUserId),
      }),
    };
  },
  create(data: AppData, name: string, category: string, description: string): AppData {
    const community: Community = {
      id: `community-${Date.now()}`, name: name.trim(), category, description: description.trim(),
      image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=700',
      ownerId: data.currentUserId || '', members: data.currentUserId ? [data.currentUserId] : [],
    };
    return { ...data, communities: [community, ...data.communities], joinedCommunities: [...data.joinedCommunities, community.id] };
  },
};

export const commentsService = {
  add(data: AppData, postId: string, text: string): ServiceResult<AppData> {
    if (!data.currentUserId) return { error: 'Sign in to comment.' };
    const comment = { id: `comment-${Date.now()}`, userId: data.currentUserId, text: text.trim(), createdAt: new Date().toISOString() };
    return result({ ...data, posts: data.posts.map(post => post.id === postId ? { ...post, comments: [...post.comments, comment] } : post) });
  },
};

export const membershipsService = {
  toggle(data: AppData, membershipId: string): AppData {
    const membership = data.memberships.find(item => item.id === membershipId);
    if (!membership || !data.currentUserId) return data;
    const userId = data.currentUserId;
    const joining = !membership.memberIds.includes(userId);
    return {
      ...data,
      memberships: data.memberships.map(item => item.id !== membershipId ? item : {
        ...item,
        memberIds: joining ? [...item.memberIds, userId] : item.memberIds.filter(id => id !== userId),
      }),
      membershipHistory: [{
        id: `membership-event-${Date.now()}`,
        membershipId, userId, action: joining ? 'joined' : 'cancelled', createdAt: new Date().toISOString(),
      }, ...data.membershipHistory],
    };
  },
};

export const notificationsService = {
  create(data: AppData, recipientId: string, kind: 'like' | 'comment' | 'follow' | 'community', actorId: string, text: string): AppData {
    const preference = kind === 'like' ? 'likes' : kind === 'comment' ? 'comments' : kind === 'follow' ? 'follows' : 'communities';
    if (!data.notificationPreferences[preference] || recipientId === actorId) return data;
    return {
      ...data,
      notifications: [{
        id: `notice-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: recipientId, kind, actorId, text, createdAt: new Date().toISOString(), read: false,
      }, ...data.notifications],
    };
  },
  markRead(data: AppData, userId: string, notificationId?: string): AppData {
    return {
      ...data,
      notifications: data.notifications.map(item =>
        item.userId === userId && (!notificationId || item.id === notificationId)
          ? { ...item, read: true } : item),
    };
  },
};

export const searchService = {
  creators(data: AppData, query: string): AppUser[] {
    const needle = query.trim().toLowerCase();
    return data.users.filter(user => user.isCreator && (!needle || `${user.name} ${user.username} ${user.bio}`.toLowerCase().includes(needle)));
  },
  communities(data: AppData, query: string): Community[] {
    const needle = query.trim().toLowerCase();
    return data.communities.filter(item => !needle || `${item.name} ${item.category} ${item.description}`.toLowerCase().includes(needle));
  },
  posts(data: AppData, query: string): Post[] {
    const needle = query.trim().toLowerCase();
    return data.posts.filter(item => !needle || item.text.toLowerCase().includes(needle));
  },
};
