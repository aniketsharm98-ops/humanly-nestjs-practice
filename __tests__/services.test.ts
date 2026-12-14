import {
  authService, commentsService, communitiesService, membershipsService,
  notificationsService, postsService, searchService, usersService,
} from '../src/services/api';
import { demoData } from '../src/data/demoData';
import { getCoverImageUri } from '../src/utils/images';
import {
  validateComment, validateCommunity, validateLogin, validateNewPassword,
  normalizeUsername, validatePasswordReset, validatePost, validateProfile, validateSignUp, validateUsername,
} from '../src/services/validation';

test('demo authentication validates credentials and creates private account records', () => {
  expect('error' in authService.login(demoData, 'alex@example.com', 'wrong')).toBe(true);
  const signedIn = authService.login(demoData, 'alex@example.com', 'welcome123');
  expect('data' in signedIn && signedIn.data.currentUserId).toBe('you');

  const registered = authService.register(demoData, 'New Person', 'new@example.com', 'password123');
  expect('data' in registered).toBe(true);
  if ('data' in registered) {
    expect(registered.data.users.find(user => user.email === 'new@example.com')).not.toHaveProperty('password');
    expect(registered.data.accounts.find(account => account.email === 'new@example.com')?.password).toBe('password123');
  }
});

test('post and community changes persist in the app data model', () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(1730000000000);
  const postResult = postsService.create(demoData, 'A fresh thought', '');
  expect('data' in postResult).toBe(true);
  if ('data' in postResult) {
    expect(postResult.data.posts[0].text).toBe('A fresh thought');
    const secondPost = postsService.create(postResult.data, 'Another thought', 'https://example.com/photo.jpg');
    expect('data' in secondPost).toBe(true);
    if ('data' in secondPost) {
      expect(secondPost.data.posts.slice(0, 2).map(post => post.id)).toEqual([
        secondPost.data.posts[0].id,
        postResult.data.posts[0].id,
      ]);
      expect(new Set(secondPost.data.posts.slice(0, 2).map(post => post.id)).size).toBe(2);
      expect(secondPost.data.posts[0]).toMatchObject({
        text: 'Another thought',
        image: 'https://example.com/photo.jpg',
        userId: 'you',
      });
    }
    const unliked = postsService.toggleLike(postResult.data, 'post-1');
    expect(unliked.posts.find(post => post.id === 'post-1')?.likes).not.toContain('you');
    const likedAgain = postsService.toggleLike(unliked, 'post-1');
    expect(likedAgain.posts.find(post => post.id === 'post-1')?.likes).toContain('you');
    const saved = postsService.toggleSave(likedAgain, 'post-1');
    expect(saved.savedPosts).toContain('post-1');
    const unsaved = postsService.toggleSave(saved, 'post-1');
    expect(unsaved.savedPosts).not.toContain('post-1');
    const edited = postsService.update(unsaved, 'post-1', 'Updated story', 'https://example.com/image.jpg');
    expect(edited.posts.find(post => post.id === 'post-1')).toMatchObject({ text: 'Updated story', image: 'https://example.com/image.jpg' });
    const deleted = postsService.delete(edited, 'post-1');
    expect(deleted.posts.some(post => post.id === 'post-1')).toBe(false);
  }
  now.mockRestore();

  const left = communitiesService.toggleMembership(demoData, 'community-1');
  expect(left.joinedCommunities).not.toContain('community-1');
  const joined = communitiesService.toggleMembership(left, 'community-1');
  expect(joined.joinedCommunities).toContain('community-1');
  expect(joined.communities.find(item => item.id === 'community-1')?.members).toContain('you');
  const createdCommunity = communitiesService.create(demoData, 'Test circle', 'Music', 'A friendly test community');
  expect(createdCommunity.communities[0]).toMatchObject({
    name: 'Test circle', category: 'Music', ownerId: 'you',
  });
  expect(createdCommunity.joinedCommunities).toContain(createdCommunity.communities[0].id);

  const joinedPlan = membershipsService.toggle(demoData, 'membership-sam');
  expect(joinedPlan.memberships.find(item => item.id === 'membership-sam')?.memberIds).toContain('you');
  expect(joinedPlan.membershipHistory[0].action).toBe('joined');
  const cancelledPlan = membershipsService.toggle(joinedPlan, 'membership-sam');
  expect(cancelledPlan.memberships.find(item => item.id === 'membership-sam')?.memberIds).not.toContain('you');
  expect(cancelledPlan.membershipHistory[0].action).toBe('cancelled');
});

test('comments, follows, notifications, and searches update the correct records', () => {
  const comment = commentsService.add(demoData, 'post-1', 'A thoughtful reply');
  expect('data' in comment).toBe(true);
  if ('data' in comment) {
    expect(comment.data.posts.find(post => post.id === 'post-1')?.comments.at(-1)?.text).toBe('A thoughtful reply');
    const notice = notificationsService.create(comment.data, 'jules', 'comment', 'you', 'replied to your post');
    expect(notice.notifications[0]).toMatchObject({ userId: 'jules', kind: 'comment', read: false });
  }
  const followed = usersService.toggleFollow(demoData, 'noor');
  expect(followed.following).toContain('noor');
  const notice = notificationsService.create(followed, 'noor', 'follow', 'you', 'started following you');
  expect(notice.notifications[0].userId).toBe('noor');
  const disabledNotifications = {
    ...followed,
    notificationPreferences: { ...followed.notificationPreferences, follows: false },
  };
  expect(notificationsService.create(disabledNotifications, 'noor', 'follow', 'you', 'started following you').notifications)
    .toHaveLength(demoData.notifications.length);
  const withOtherRecipient = {
    ...notice,
    notifications: [{ ...notice.notifications[0], id: 'notice-other', userId: 'jules', read: false }, ...notice.notifications],
  };
  const marked = notificationsService.markRead(withOtherRecipient, 'you');
  expect(marked.notifications.find(item => item.id === 'notice-2')?.read).toBe(true);
  expect(marked.notifications.find(item => item.id === 'notice-other')?.read).toBe(false);
  expect(searchService.creators(demoData, 'jules').map(user => user.id)).toContain('jules');
  expect(searchService.communities(demoData, 'clay').map(item => item.id)).toContain('community-2');
  expect(searchService.posts(demoData, 'playlist').map(post => post.id)).toContain('post-4');
});

test('auth, post, profile, community, password, and comment validation catches bad inputs', () => {
  expect(validateLogin('', '')).toBe('Enter your email and password.');
  expect(validateLogin('bad-address', 'password123')).toBe('Enter a valid email address.');
  expect(validateLogin('alex@example.com', 'welcome123')).toBeNull();
  expect(validateSignUp('', '', '', '')).toBe('Please enter your name.');
  expect(validateSignUp('Alex', 'bad', 'password123', 'password123')).toBe('Enter a valid email address.');
  expect(validateSignUp('Alex', 'alex2@example.com', 'short', 'short')).toContain('8 characters');
  expect(validateSignUp('Alex', 'alex2@example.com', 'password123', 'different1')).toBe('Your passwords don’t match.');
  expect(validateSignUp('Alex', 'alex2@example.com', 'password123', 'password123')).toBeNull();
  expect(validatePasswordReset('bad', 'password123', 'password123')).toBe('Enter the email address on your account.');
  expect(validateNewPassword('password123', 'different1')).toBe('Your passwords don’t match.');
  expect(validatePost(' ', '')).toContain('Write something');
  expect(validatePost('A story', 'not-an-image')).toContain('gallery');
  expect(validatePost('A story', 'file:///photo.jpg')).toBeNull();
  expect(validatePost('A story', 'content://media/external/images/media/123')).toBeNull();
  expect(validatePost('A story', '')).toBeNull();
  expect(validateProfile('', 'alex@example.com', '', '')).toContain('name');
  expect(validateProfile('Alex', '', '', '')).toBe('Email is required.');
  expect(validateProfile('Alex', 'alex@example.com', '', '')).toBeNull();
  expect(validateProfile('Alex', 'alex@example.com', 'content://media/profile.jpg', 'file:///cover.jpg')).toBeNull();
  expect(validateProfile('Alex', 'alex@example.com', 'not-an-image', '')).toContain('gallery');
  expect(normalizeUsername('  @Alex.Creates  ')).toBe('alex.creates');
  expect(validateUsername('a')).toContain('3 to 24');
  expect(validateUsername('bad nickname')).toContain('only letters');
  expect(validateUsername('alex.creates_1')).toBeNull();
  expect(validateCommunity('', 'Description')).toContain('name');
  expect(validateComment('  ')).toContain('comment');
});

test('cover images request high-resolution Unsplash assets without changing local gallery URIs', () => {
  expect(getCoverImageUri('https://images.unsplash.com/photo-example?w=900')).toBe(
    'https://images.unsplash.com/photo-example?auto=format&fit=crop&w=1800&q=90',
  );
  expect(getCoverImageUri('https://images.unsplash.com/photo-example?ixlib=rb-4.1&w=900&q=60#crop')).toBe(
    'https://images.unsplash.com/photo-example?ixlib=rb-4.1&auto=format&fit=crop&w=1800&q=90#crop',
  );
  expect(getCoverImageUri('content://media/external/images/media/123')).toBe(
    'content://media/external/images/media/123',
  );
});
