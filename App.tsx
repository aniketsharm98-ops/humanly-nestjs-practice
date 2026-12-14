import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl,
  ScrollView, Share, StatusBar, StyleSheet, Switch, Text, TouchableWithoutFeedback, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import { BrandLockup } from './src/components/Brand';
import { ActionDialog, Avatar, Button, Card, CommunityRow, CreatorRow, DialogActionOption, EmptyState, Field, formatCount, formatTime, lightPalette, darkPalette, Palette, SectionTitle } from './src/components/UI';
import { categories, demoData } from './src/data/demoData';
import { authService, commentsService, communitiesService, membershipsService, notificationsService, postsService, searchService, usersService } from './src/services/api';
import { normalizeUsername, validateComment, validateCommunity, validateLogin, validateNewPassword, validatePasswordReset, validatePost, validateProfile, validateSignUp, validateUsername } from './src/services/validation';
import { loadAppData, saveAppData } from './src/storage/appStorage';
import { AppData, AppTab, AppUser, Community, Post } from './src/types';
import { radii, spacing } from './src/theme';
import { getCoverImageUri } from './src/utils/images';

type Page = AppTab | 'Welcome' | 'Creator' | 'Community' | 'Settings' | 'Saved' | 'Memberships' | 'Followers' | 'Following' | 'Help' | 'Privacy' | 'About';
type NavigationEntry = { page: Page; id: string; scrollY: number };
type ModalKind = 'compose' | 'editProfile' | 'createCommunity' | 'editCommunity' | 'comments' | 'login' | 'signup' | 'forgot' | 'password' | null;
type DialogConfig = { title: string; message?: string; actions: DialogActionOption[] };
type FormValues = { name: string; username: string; email: string; password: string; confirm: string; text: string; image: string; cover: string; category: string };

const emptyForm: FormValues = { name: '', username: '', email: '', password: '', confirm: '', text: '', image: '', cover: '', category: categories[1] };
const tabs: AppTab[] = ['Home', 'Explore', 'Communities', 'Notifications', 'Profile'];

function App() {
  const [data, setData] = useState<AppData>(demoData);
  const dataRef = useRef(data);
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState<Page>('Home');
  const [navigationStack, setNavigationStack] = useState<NavigationEntry[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [commentPostId, setCommentPostId] = useState('');
  const [modal, setModal] = useState<ModalKind>(null);
  const [dialog, setDialog] = useState<DialogConfig | null>(null);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [formError, setFormError] = useState('');
  const [editingPostId, setEditingPostId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [searchScope, setSearchScope] = useState<'Creators' | 'Communities' | 'Posts'>('Creators');
  const [refreshing, setRefreshing] = useState(false);
  const [feedPage, setFeedPage] = useState(1);
  const [storageError, setStorageError] = useState('');
  const keyboardVisible = useRef(false);
  const postSubmissionInProgress = useRef(false);
  const scrollToRef = useRef<((options: { y: number; animated: boolean }) => void) | null>(null);
  const scrollY = useRef(0);
  const tabScrollPositions = useRef<Partial<Record<AppTab, number>>>({});
  const pendingScrollRestore = useRef<number | null>(null);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => { keyboardVisible.current = true; });
    const hide = Keyboard.addListener('keyboardDidHide', () => { keyboardVisible.current = false; });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    loadAppData().then(saved => {
      dataRef.current = saved;
      setData(saved);
      setPage(saved.currentUserId ? 'Home' : 'Welcome');
      setReady(true);
    }).catch(error => {
      setStorageError(String(error));
      setPage('Welcome');
      setReady(true);
    });
  }, []);

  const commit = useCallback((updater: (current: AppData) => AppData) => {
    const next = updater(dataRef.current);
    dataRef.current = next;
    setData(next);
    saveAppData(next).then(() => setStorageError('')).catch(error => setStorageError(`Could not save your changes: ${String(error)}`));
  }, []);

  const palette = data.darkMode ? darkPalette : lightPalette;
  const currentUser = data.users.find(user => user.id === data.currentUserId) || null;
  const selectedUser = data.users.find(user => user.id === selectedId);
  const selectedCommunity = data.communities.find(item => item.id === selectedId);
  const unreadCount = data.notifications.filter(item => item.userId === currentUser?.id && !item.read).length;

  const navigate = (next: Page, id?: string) => {
    if (tabs.includes(next as AppTab)) {
      if (tabs.includes(page as AppTab)) tabScrollPositions.current[page as AppTab] = scrollY.current;
      setNavigationStack([]);
      setSelectedId('');
      pendingScrollRestore.current = tabScrollPositions.current[next as AppTab] || 0;
    } else {
      setNavigationStack(stack => [...stack, { page, id: selectedId, scrollY: scrollY.current }]);
      setSelectedId(id || '');
    }
    setPage(next);
  };
  const closeModal = useCallback(() => {
    if (postSubmissionInProgress.current) return;
    setModal(null);
    setFormError('');
    setEditingPostId('');
  }, []);
  const openDialog = useCallback((config: DialogConfig) => setDialog(config), []);

  const back = useCallback(() => {
    if (keyboardVisible.current) {
      Keyboard.dismiss();
      return;
    }
    if (dialog) {
      setDialog(null);
      return;
    }
    if (modal) {
      closeModal();
      return;
    }

    const previous = navigationStack[navigationStack.length - 1];
    if (previous) {
      setPage(previous.page);
      setSelectedId(previous.id);
      setNavigationStack(navigationStack.slice(0, -1));
      pendingScrollRestore.current = previous.scrollY;
      return;
    }
    if (page !== 'Home' && page !== 'Welcome') {
      setNavigationStack([]);
      setSelectedId('');
      setPage(currentUser ? 'Home' : 'Welcome');
      pendingScrollRestore.current = tabScrollPositions.current.Home || 0;
      return;
    }

    openDialog({
      title: 'Exit Fanmire?',
      message: 'Are you sure you want to leave the app?',
      actions: [
        { label: 'Stay', variant: 'secondary', onPress: () => {} },
        { label: 'Exit', variant: 'danger', onPress: () => BackHandler.exitApp() },
      ],
    });
  }, [closeModal, currentUser, dialog, modal, navigationStack, openDialog, page]);

  const openModal = (kind: ModalKind, values?: Partial<FormValues>) => {
    setForm({ ...emptyForm, ...values });
    setFormError('');
    setModal(kind);
  };

  const choosePhoto = async (field: 'image' | 'cover') => {
    setFormError('');
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        includeBase64: false,
      });
      if (result.didCancel) return;
      if (result.errorCode) {
        setFormError(result.errorMessage || 'Could not open the photo library.');
        return;
      }

      const uri = result.assets?.[0]?.uri;
      if (!uri) {
        setFormError('The selected photo could not be opened. Please choose another one.');
        return;
      }
      setForm(current => ({ ...current, [field]: uri }));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setFormError(`Could not open the photo library: ${detail}`);
    }
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => subscription.remove();
  }, [back]);

  const selectTab = (tab: AppTab) => {
    if (tab === page) return;
    if (tabs.includes(page as AppTab)) tabScrollPositions.current[page as AppTab] = scrollY.current;
    setNavigationStack([]);
    setSelectedId('');
    setPage(tab);
    pendingScrollRestore.current = tabScrollPositions.current[tab] || 0;
  };

  const userById = (id: string) => data.users.find(user => user.id === id);
  const applyService = (result: { data: AppData } | { error: string }) => {
    if ('error' in result) setFormError(result.error);
    else {
      commit(() => result.data);
      setFormError('');
      setModal(null);
      if (page === 'Welcome') {
        setNavigationStack([]);
        setPage('Home');
      }
    }
  };
  const requireUser = (action: () => void) => {
    if (!currentUser) openModal('login');
    else action();
  };

  const toggleLike = (postId: string) => requireUser(() => commit(current => {
    const post = current.posts.find(item => item.id === postId);
    const alreadyLiked = !!current.currentUserId && !!post?.likes.includes(current.currentUserId);
    const next = postsService.toggleLike(current, postId);
    return !alreadyLiked && post && current.currentUserId
      ? notificationsService.create(next, post.userId, 'like', current.currentUserId, 'appreciated your post')
      : next;
  }));
  const toggleFollow = (userId: string) => requireUser(() => commit(current => {
    const alreadyFollowing = current.following.includes(userId);
    const next = usersService.toggleFollow(current, userId);
    return !alreadyFollowing && current.currentUserId
      ? notificationsService.create(next, userId, 'follow', current.currentUserId, 'started following you')
      : next;
  }));
  const toggleSave = (postId: string) => requireUser(() => commit(current => postsService.toggleSave(current, postId)));
  const toggleJoin = (communityId: string) => requireUser(() => commit(current => {
    const alreadyJoined = current.joinedCommunities.includes(communityId);
    const community = current.communities.find(item => item.id === communityId);
    const next = communitiesService.toggleMembership(current, communityId);
    return !alreadyJoined && community && current.currentUserId
      ? notificationsService.create(next, community.ownerId, 'community', current.currentUserId, `joined ${community.name}`)
      : next;
  }));

  const deletePost = (postId: string) => openDialog({
    title: 'Delete this post?',
    message: 'This can’t be undone.',
    actions: [
      { label: 'Keep post', variant: 'secondary', onPress: () => {} },
      { label: 'Delete', variant: 'danger', onPress: () => commit(current => postsService.delete(current, postId)) },
    ],
  });
  const sharePost = async (post: Post) => {
    try {
      await Share.share({ message: `${post.text}\n\nShared from Fanmire` });
    } catch (error) {
      openDialog({
        title: 'Could not share',
        message: String(error),
        actions: [{ label: 'OK', variant: 'primary', onPress: () => {} }],
      });
    }
  };

  const submitPost = async () => {
    if (postSubmissionInProgress.current) return;
    const error = validatePost(form.text, form.image);
    if (error) {
      setFormError(error);
      return;
    }

    postSubmissionInProgress.current = true;
    setIsSubmitting(true);
    setFormError('');
    try {
      const current = dataRef.current;
      const result = editingPostId
        ? { data: postsService.update(current, editingPostId, form.text, form.image) }
        : postsService.create(current, form.text, form.image, page === 'Community' ? selectedId : undefined);
      if ('error' in result) {
        setFormError(result.error);
        return;
      }

      await saveAppData(result.data);
      dataRef.current = result.data;
      setData(result.data);
      setModal(null);
      setEditingPostId('');
      setFormError('');
    } catch (saveError) {
      const detail = saveError instanceof Error ? saveError.message : String(saveError);
      setFormError(`Could not save your post on this device. It has not been published. ${detail}`);
    } finally {
      postSubmissionInProgress.current = false;
      setIsSubmitting(false);
    }
  };

  const submitForm = () => {
    setFormError('');
    if (modal === 'login') {
      const error = validateLogin(form.email, form.password);
      if (error) return setFormError(error);
      return applyService(authService.login(dataRef.current, form.email, form.password));
    }
    if (modal === 'signup') {
      const error = validateSignUp(form.name, form.email, form.password, form.confirm);
      if (error) return setFormError(error);
      return applyService(authService.register(dataRef.current, form.name, form.email, form.password));
    }
    if (modal === 'forgot') {
      const error = validatePasswordReset(form.email, form.password, form.confirm);
      if (error) return setFormError(error);
      commit(current => ({
        ...current,
        accounts: current.accounts.map(account => account.email.toLowerCase() === form.email.trim().toLowerCase()
          ? { ...account, password: form.password } : account),
      }));
      setFormError('If an account exists for this email, its demo password has been updated on this device. No email was sent.');
      return;
    }
    if (modal === 'compose') {
      submitPost();
      return;
    }
    if (modal === 'editProfile') {
      const email = form.email.trim();
      const username = normalizeUsername(form.username);
      const usernameError = validateUsername(username);
      if (usernameError) return setFormError(usernameError);
      const error = validateProfile(form.name, email, form.image, form.cover);
      if (error) return setFormError(error);
      if (dataRef.current.accounts.some(account => account.id !== currentUser?.id && account.email.toLowerCase() === email.toLowerCase())) return setFormError('Another account already uses this email.');
      if (dataRef.current.users.some(user => user.id !== currentUser?.id && user.username.toLowerCase() === username)) return setFormError('That nickname is already in use.');
      if (currentUser) {
        commit(current => usersService.update(current, currentUser.id, {
          name: form.name.trim(), username, bio: form.text.trim(), email,
          avatar: form.image.trim() || currentUser.avatar, cover: form.cover.trim() || currentUser.cover,
        }));
        setModal(null);
      }
      return;
    }
    if (modal === 'editCommunity') {
      const community = dataRef.current.communities.find(item => item.id === selectedId);
      const error = validateCommunity(form.name, form.text);
      if (!community || error) return setFormError(error || 'Community not found.');
      commit(current => ({
        ...current,
        communities: current.communities.map(item => item.id === selectedId
          ? { ...item, name: form.name.trim(), category: form.category, description: form.text.trim() } : item),
      }));
      setModal(null);
      return;
    }
    if (modal === 'createCommunity') {
      const error = validateCommunity(form.name, form.text);
      if (error) return setFormError(error);
      commit(current => communitiesService.create(current, form.name, form.category, form.text));
      setModal(null);
      setPage('Communities');
      return;
    }
    if (modal === 'comments') {
      const error = validateComment(form.text);
      if (error) return setFormError(error);
      const post = dataRef.current.posts.find(item => item.id === commentPostId);
      const added = commentsService.add(dataRef.current, commentPostId, form.text);
      if ('error' in added) return setFormError(added.error);
      commit(current => notificationsService.create(added.data, post?.userId || current.currentUserId || '', 'comment', current.currentUserId || '', 'replied to your post'));
      setForm({ ...emptyForm });
      return;
    }
    if (modal === 'password') {
      const error = validateNewPassword(form.password, form.confirm);
      if (error) return setFormError(error);
      if (!currentUser) return setFormError('Sign in before changing your password.');
      commit(current => ({ ...current, accounts: current.accounts.map(account => account.id === currentUser.id ? { ...account, password: form.password } : account) }));
      setFormError('Your demo password was updated on this device.');
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAppData().then(saved => { dataRef.current = saved; setData(saved); }).catch(error => setStorageError(String(error))).finally(() => setRefreshing(false));
  };
  const refreshControl = <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.accent} />;

  const renderPost = (post: Post) => {
    const author = userById(post.userId);
    const liked = !!currentUser && post.likes.includes(currentUser.id);
    const saved = data.savedPosts.includes(post.id);
    const own = !!currentUser && post.userId === currentUser.id;
    return (
      <Card key={post.id} palette={palette} style={styles.postCard}>
        <View style={styles.postAuthor}>
          <Pressable onPress={() => navigate('Creator', post.userId)}><Avatar user={author} /></Pressable>
          <Pressable onPress={() => navigate('Creator', post.userId)} style={{ flex: 1 }}>
            <Text style={[styles.personName, { color: palette.text }]}>{author?.name || 'Fanmire member'}</Text>
            <Text style={[styles.metaText, { color: palette.muted }]}>@{author?.username || 'member'} · {formatTime(post.createdAt)}</Text>
          </Pressable>
          {own ? <Pressable onPress={() => openDialog({
            title: 'Post options',
            message: 'Choose what you’d like to do with your post.',
            actions: [
              { label: 'Edit post', variant: 'primary', onPress: () => { setEditingPostId(post.id); openModal('compose', { text: post.text, image: post.image || '' }); } },
              { label: 'Delete post', variant: 'danger', onPress: () => deletePost(post.id) },
              { label: 'Cancel', variant: 'secondary', onPress: () => {} },
            ],
          })}><Text style={[styles.overflow, { color: palette.muted }]}>•••</Text></Pressable> : null}
        </View>
        <Text style={[styles.postText, { color: palette.text }]}>{post.text}</Text>
        {post.image ? <Image source={{ uri: post.image }} resizeMode="cover" style={[styles.postImage, { backgroundColor: palette.soft }]} /> : null}
        <View style={styles.postStats}>
          <Text style={[styles.metaText, { color: palette.muted }]}>{formatCount(post.likes.length)} appreciations · {post.comments.length} replies</Text>
          {post.communityId ? <Pressable onPress={() => navigate('Community', post.communityId)}><Text style={{ color: palette.accent, fontSize: 12, fontWeight: '700' }}>View community</Text></Pressable> : null}
        </View>
        <View style={[styles.postActions, { borderTopColor: palette.border }]}>
          <Pressable style={styles.postAction} onPress={() => toggleLike(post.id)}><Text style={{ color: liked ? palette.highlight : palette.muted }}>{liked ? '♥' : '♡'} <Text style={[styles.actionText, { color: liked ? palette.highlight : palette.muted }]}>Appreciate</Text></Text></Pressable>
          <Pressable style={styles.postAction} onPress={() => { setCommentPostId(post.id); openModal('comments'); }}><Text style={{ color: palette.muted }}>◷ <Text style={[styles.actionText, { color: palette.muted }]}>Reply</Text></Text></Pressable>
          <Pressable style={styles.postAction} onPress={() => toggleSave(post.id)}><Text style={{ color: saved ? palette.accent : palette.muted }}>{saved ? '▣' : '▢'} <Text style={[styles.actionText, { color: saved ? palette.accent : palette.muted }]}>Save</Text></Text></Pressable>
          <Pressable style={styles.postAction} onPress={() => sharePost(post)}><Text style={{ color: palette.muted }}>↗</Text></Pressable>
        </View>
      </Card>
    );
  };

  const renderHome = () => (
    <>
      <View style={styles.greeting}>
        <View>
          <Text style={[styles.eyebrow, { color: palette.accent }]}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}</Text>
          <Text style={[styles.pageTitle, { color: palette.text }]}>A little inspiration.</Text>
        </View>
        <Pressable onPress={() => navigate('Notifications')} style={[styles.roundButton, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={{ color: palette.text, fontSize: 18 }}>♧</Text>
          {unreadCount ? <View style={[styles.badge, { backgroundColor: palette.highlight }]}><Text style={[styles.badgeText, { color: palette.accentOn }]}>{unreadCount}</Text></View> : null}
        </Pressable>
      </View>
      <Card palette={palette} style={styles.composePrompt}>
        <Avatar user={currentUser || undefined} size={38} />
        <Pressable onPress={() => requireUser(() => openModal('compose'))} style={{ flex: 1 }}>
          <Text style={{ color: palette.muted, fontSize: 14 }}>Share a thought with your people…</Text>
        </Pressable>
        <Pressable onPress={() => requireUser(() => openModal('compose'))}><Text style={{ color: palette.accent, fontSize: 21, fontWeight: '700' }}>＋</Text></Pressable>
      </Card>
      <SectionTitle title="Your people" action="Discover" onAction={() => navigate('Explore')} palette={palette} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 17, paddingBottom: 8 }}>
        {data.users.filter(user => user.isCreator).slice(0, 5).map(user => (
          <Pressable key={user.id} onPress={() => navigate('Creator', user.id)} style={styles.story}>
            <View style={[styles.storyRing, { borderColor: palette.accent }]}><Avatar user={user} size={52} /></View>
            <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 11, marginTop: 6, maxWidth: 67 }}>{user.name.split(' ')[0]}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <SectionTitle title="Made for you" action="＋ Post" onAction={() => requireUser(() => openModal('compose'))} palette={palette} />
      {data.posts.map(renderPost)}
      <Button title="Load more stories" onPress={() => {
        const pageNumber = feedPage + 1;
        const newId = `${Date.now()}-${pageNumber}`;
        const fresh = demoData.posts.filter(post => !data.posts.some(existing => existing.id === post.id)).map((post, index) => ({ ...post, id: `page-${newId}-${index}`, createdAt: new Date().toISOString() }));
        const additions = fresh.length ? fresh : demoData.posts.map((post, index) => ({ ...post, id: `page-${newId}-${index}`, createdAt: new Date().toISOString() }));
        setFeedPage(pageNumber);
        commit(current => ({ ...current, posts: [...current.posts, ...additions] }));
      }} palette={palette} variant="secondary" />
    </>
  );

  const renderExplore = () => {
    const creators = searchService.creators(data, search).filter(user => category === 'All' || user.category === category);
    const communities = searchService.communities(data, search).filter(item => category === 'All' || item.category === category);
    const posts = searchService.posts(data, search);
    return (
      <>
        <Text style={[styles.pageTitle, { color: palette.text, marginBottom: 15 }]}>Find your kind of people.</Text>
        <Field palette={palette} value={search} onChangeText={setSearch} placeholder="Search creators, posts, communities" returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()} />
        <View style={styles.segmentRow}>
          {(['Creators', 'Communities', 'Posts'] as const).map(item => (
            <Pressable key={item} onPress={() => setSearchScope(item)} style={[styles.segment, { backgroundColor: searchScope === item ? palette.accent : palette.surface, borderColor: palette.border }]}>
              <Text style={{ color: searchScope === item ? palette.accentOn : palette.muted, fontWeight: '700', fontSize: 12 }}>{item}</Text>
            </Pressable>
          ))}
        </View>
        {searchScope !== 'Posts' ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 44 }} contentContainerStyle={{ gap: 8, paddingVertical: 5 }}>
          {categories.map(item => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.categoryChip, { backgroundColor: category === item ? palette.accentSoft : palette.surface, borderColor: palette.border }]}><Text style={{ color: category === item ? palette.accent : palette.muted, fontSize: 12, fontWeight: '600' }}>{item}</Text></Pressable>)}
        </ScrollView> : null}
        <SectionTitle title={search ? `Results for “${search}”` : 'Recommended for you'} palette={palette} />
        {searchScope === 'Creators' ? creators.map(user => (
          <Card key={user.id} palette={palette} style={{ paddingVertical: 8 }}>
            <CreatorRow user={user} palette={palette} onPress={() => navigate('Creator', user.id)} trailing={
              <Button title={data.following.includes(user.id) ? 'Following' : 'Follow'} onPress={() => toggleFollow(user.id)} palette={palette} compact variant={data.following.includes(user.id) ? 'secondary' : 'primary'} />
            } />
          </Card>
        )) : null}
        {searchScope === 'Communities' ? communities.map(item => <Card key={item.id} palette={palette}><CommunityRow community={item} palette={palette} onPress={() => navigate('Community', item.id)} /></Card>) : null}
        {searchScope === 'Posts' ? posts.map(renderPost) : null}
        {((searchScope === 'Creators' && !creators.length) || (searchScope === 'Communities' && !communities.length) || (searchScope === 'Posts' && !posts.length))
          ? <EmptyState title="Nothing found yet" message="Try a different search or category to explore more of Fanmire." palette={palette} /> : null}
        <SectionTitle title="Popular communities" action="See all" onAction={() => navigate('Communities')} palette={palette} />
        {data.communities.slice(0, 2).map(item => <Card key={item.id} palette={palette}><CommunityRow community={item} palette={palette} onPress={() => navigate('Community', item.id)} /></Card>)}
      </>
    );
  };

  const renderCommunities = () => {
    const found = searchService.communities(data, search);
    return (
      <>
        <View style={styles.titleRow}><View style={{ flex: 1 }}><Text style={[styles.pageTitle, { color: palette.text }]}>Find your corner.</Text><Text style={[styles.subTitle, { color: palette.muted }]}>Good things grow together.</Text></View><Button title="＋ Create" onPress={() => requireUser(() => openModal('createCommunity'))} palette={palette} compact /></View>
        <Field palette={palette} value={search} onChangeText={setSearch} placeholder="Search communities" returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()} />
        <SectionTitle title="Your communities" palette={palette} />
        {data.communities.filter(item => data.joinedCommunities.includes(item.id)).map(item => <Card key={item.id} palette={palette}><CommunityRow community={item} palette={palette} onPress={() => navigate('Community', item.id)} /></Card>)}
        <SectionTitle title="Discover more" palette={palette} />
        {found.filter(item => !data.joinedCommunities.includes(item.id)).map(item => <Card key={item.id} palette={palette}><CommunityRow community={item} palette={palette} onPress={() => navigate('Community', item.id)} /></Card>)}
        {!found.length ? <EmptyState title="No communities found" message="Try another search, or create a new community." palette={palette} action="Create a community" onAction={() => requireUser(() => openModal('createCommunity'))} /> : null}
      </>
    );
  };

  const renderNotifications = () => {
    const items = data.notifications.filter(item => item.userId === data.currentUserId);
    return (
      <>
        <View style={styles.titleRow}><View><Text style={[styles.pageTitle, { color: palette.text }]}>Your activity</Text><Text style={[styles.subTitle, { color: palette.muted }]}>{unreadCount ? `${unreadCount} new updates` : 'You’re all caught up'}</Text></View>
          {currentUser && unreadCount > 0 ? <Pressable onPress={() => commit(current => notificationsService.markRead(current, currentUser.id))}><Text style={{ color: palette.accent, fontWeight: '700' }}>Mark all read</Text></Pressable> : null}
        </View>
        {items.length ? items.map(item => {
          const actor = userById(item.actorId);
          return <Pressable key={item.id} onPress={() => { if (currentUser) commit(current => notificationsService.markRead(current, currentUser.id, item.id)); if (item.kind === 'follow') navigate('Creator', item.actorId); }}
            style={[styles.notice, { backgroundColor: item.read ? palette.background : palette.accentSoft, borderColor: palette.border }]}>
            <Avatar user={actor} size={46} /><View style={{ flex: 1 }}><Text style={[styles.noticeText, { color: palette.text }]}><Text style={{ fontWeight: '800' }}>{actor?.name || 'A member'}</Text> {item.text}</Text><Text style={[styles.metaText, { color: palette.muted, marginTop: 5 }]}>{formatTime(item.createdAt)}</Text></View>
            {!item.read ? <View style={[styles.unreadDot, { backgroundColor: palette.accent }]} /> : null}
          </Pressable>;
        }) : <EmptyState title="A little quiet here" message="When your community has news to share, you’ll find it here." palette={palette} />}
      </>
    );
  };

  const renderProfile = () => {
    if (!currentUser) return <EmptyState title="Your space on Fanmire" message="Sign in to see your profile, saved posts, communities, and memberships." palette={palette} action="Sign in" onAction={() => openModal('login')} />;
    const ownPosts = data.posts.filter(post => post.userId === currentUser.id);
    return (
      <>
        <View style={styles.profileHero}>
          <Image source={{ uri: getCoverImageUri(currentUser.cover) }} style={[styles.coverImage, { backgroundColor: palette.soft }]} resizeMode="cover" />
          <View style={[styles.profileAvatarRing, { backgroundColor: palette.background }]}><Avatar user={currentUser} size={82} /></View>
        </View>
        <View style={styles.profileIntro}>
          <Text style={[styles.pageTitle, { color: palette.text }]}>{currentUser.name}</Text>
          <Text style={[styles.metaText, { color: palette.muted }]}>@{currentUser.username}</Text>
          <Text style={[styles.profileEmail, { color: palette.muted }]}>{currentUser.email}</Text>
          <Text style={[styles.bio, { color: palette.text }]}>{currentUser.bio}</Text>
          <View style={styles.profileNumbers}>
            <Pressable onPress={() => navigate('Followers')}><Text style={{ color: palette.text, fontWeight: '800' }}>{formatCount(currentUser.followers)} <Text style={{ color: palette.muted, fontWeight: '400' }}>followers</Text></Text></Pressable>
            <Pressable onPress={() => navigate('Following')}><Text style={{ color: palette.text, fontWeight: '800' }}>{data.following.length} <Text style={{ color: palette.muted, fontWeight: '400' }}>following</Text></Text></Pressable>
          </View>
          <Button title="Edit profile" onPress={() => openModal('editProfile', { name: currentUser.name, username: currentUser.username, email: currentUser.email, text: currentUser.bio, image: currentUser.avatar, cover: currentUser.cover })} palette={palette} variant="secondary" />
        </View>
        <View style={styles.quickLinks}>
          {[
            ['▣', 'Saved posts', 'Saved'], ['✳', 'My communities', 'Communities'], ['♡', 'Memberships', 'Memberships'],
          ].map(([icon, label, destination]) => <Pressable key={label} onPress={() => navigate(destination as Page)} style={[styles.quickLink, { backgroundColor: palette.surface, borderColor: palette.border }]}><Text style={{ color: palette.accent, fontSize: 18 }}>{icon}</Text><Text style={{ color: palette.text, fontSize: 12, fontWeight: '700', marginTop: 6 }}>{label}</Text></Pressable>)}
        </View>
        <SectionTitle title={`Your posts · ${ownPosts.length}`} action="＋ Create" onAction={() => requireUser(() => openModal('compose'))} palette={palette} />
        {ownPosts.length ? ownPosts.map(renderPost) : <EmptyState title="Your story starts here" message="Share your first thought with the community." palette={palette} action="Create a post" onAction={() => openModal('compose')} />}
      </>
    );
  };

  const renderCreator = (creator: AppUser) => {
    const posts = data.posts.filter(post => post.userId === creator.id);
    const membership = data.memberships.find(plan => plan.creatorId === creator.id);
    const subscribed = !!membership && !!currentUser && membership.memberIds.includes(currentUser.id);
    return (
      <>
        <View style={styles.profileHero}><Image source={{ uri: getCoverImageUri(creator.cover) }} style={[styles.coverImage, { backgroundColor: palette.soft }]} resizeMode="cover" /><View style={[styles.profileAvatarRing, { backgroundColor: palette.background }]}><Avatar user={creator} size={82} /></View></View>
        <View style={styles.profileIntro}>
          <Text style={[styles.pageTitle, { color: palette.text }]}>{creator.name}</Text><Text style={[styles.metaText, { color: palette.muted }]}>@{creator.username}</Text>
          <Text style={[styles.bio, { color: palette.text }]}>{creator.bio}</Text>
          <Text style={{ color: palette.muted, marginBottom: 14 }}>{formatCount(creator.followers + (data.following.includes(creator.id) ? 1 : 0))} followers</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title={data.following.includes(creator.id) ? 'Following' : 'Follow'} onPress={() => toggleFollow(creator.id)} palette={palette} variant={data.following.includes(creator.id) ? 'secondary' : 'primary'} style={{ flex: 1 }} />
            {membership ? <Button title={subscribed ? 'Member ✓' : `Join · ${membership.price}`} onPress={() => requireUser(() => commit(current => membershipsService.toggle(current, membership.id)))} palette={palette} variant="secondary" style={{ flex: 1 }} /> : null}
          </View>
        </View>
        {membership ? <Card palette={palette}><Text style={[styles.personName, { color: palette.text }]}>{membership.plan} · {membership.price}</Text><Text style={[styles.metaText, { color: palette.muted, marginTop: 5 }]}>{membership.benefits.join('  ·  ')}</Text><Button title="Membership details" onPress={() => navigate('Memberships')} palette={palette} variant="plain" compact /></Card> : null}
        <SectionTitle title="From the studio" palette={palette} />
        {posts.length ? posts.map(renderPost) : <EmptyState title="New stories soon" message="This creator hasn’t shared any posts yet." palette={palette} />}
      </>
    );
  };

  const renderCommunity = (community: Community) => {
    const joined = data.joinedCommunities.includes(community.id);
    const owner = currentUser?.id === community.ownerId;
    const posts = data.posts.filter(post => post.communityId === community.id);
    const members = community.members.map(userById).filter((user): user is AppUser => !!user);
    return (
      <>
        <Image source={{ uri: community.image }} style={[styles.communityHero, { backgroundColor: palette.soft }]} />
        <Text style={[styles.eyebrow, { color: palette.accent, marginTop: 18 }]}>{community.category.toUpperCase()}</Text>
        <Text style={[styles.pageTitle, { color: palette.text, marginTop: 4 }]}>{community.name}</Text>
        <Text style={[styles.bio, { color: palette.muted }]}>{community.description}</Text>
        <View style={styles.communityNumbers}><Text style={{ color: palette.muted }}>{community.members.length} members</Text><Text style={{ color: palette.muted }}>Created by {userById(community.ownerId)?.name || 'a member'}</Text></View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title={joined ? 'Leave community' : 'Join community'} onPress={() => toggleJoin(community.id)} palette={palette} variant={joined ? 'secondary' : 'primary'} style={{ flex: 1 }} />
          {joined ? <Button title="＋ Post" onPress={() => requireUser(() => openModal('compose'))} palette={palette} variant="secondary" /> : null}
        </View>
        {owner ? <Text style={[styles.metaText, { color: palette.accent, marginTop: 11 }]}>You’re the community owner · admin tools</Text> : null}
        <SectionTitle title="Members" palette={palette} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16 }}>
          {members.map(member => <Pressable key={member.id} onPress={() => navigate('Creator', member.id)} style={{ alignItems: 'center', width: 65 }}><Avatar user={member} size={48} /><Text numberOfLines={1} style={[styles.metaText, { color: palette.muted, marginTop: 5 }]}>{member.name.split(' ')[0]}</Text></Pressable>)}
        </ScrollView>
        <SectionTitle title="Community posts" action={owner ? 'Manage' : undefined} onAction={() => openDialog({
          title: 'Community controls',
          message: 'Manage your community.',
          actions: [
            { label: 'Edit details', variant: 'primary', onPress: () => openModal('editCommunity', { name: community.name, category: community.category, text: community.description }) },
            { label: 'Delete community', variant: 'danger', onPress: () => openDialog({
              title: 'Delete this community?',
              message: 'Its community posts will also be removed.',
              actions: [
                { label: 'Keep community', variant: 'secondary', onPress: () => {} },
                { label: 'Delete', variant: 'danger', onPress: () => { commit(current => ({ ...current, communities: current.communities.filter(item => item.id !== community.id), joinedCommunities: current.joinedCommunities.filter(id => id !== community.id), posts: current.posts.filter(post => post.communityId !== community.id) })); setNavigationStack([]); setSelectedId(''); setPage('Communities'); } },
              ],
            }) },
            { label: 'Cancel', variant: 'secondary', onPress: () => {} },
          ],
        })} palette={palette} />
        {posts.length ? posts.map(renderPost) : <EmptyState title="Start the conversation" message={joined ? 'Share the first post with your community.' : 'Join this community to see and share posts.'} palette={palette} action={joined ? 'Write a post' : undefined} onAction={() => openModal('compose')} />}
      </>
    );
  };

  const renderMemberships = () => (
    <>
      <Text style={[styles.pageTitle, { color: palette.text }]}>Creator memberships.</Text>
      <Text style={[styles.subTitle, { color: palette.muted, marginBottom: 13 }]}>Support the work you love. Demo memberships only—no payments are collected.</Text>
      {data.memberships.map(plan => {
        const creator = userById(plan.creatorId);
        const joined = !!currentUser && plan.memberIds.includes(currentUser.id);
        return <Card key={plan.id} palette={palette}>
          <CreatorRow user={creator || data.users[0]} palette={palette} onPress={() => navigate('Creator', plan.creatorId)} />
          <View style={styles.planTitle}><Text style={[styles.personName, { color: palette.text }]}>{plan.plan}</Text><Text style={{ color: palette.accent, fontWeight: '800' }}>{plan.price}</Text></View>
          {plan.benefits.map(benefit => <Text key={benefit} style={[styles.benefit, { color: palette.muted }]}>✦  {benefit}</Text>)}
          <Button title={joined ? 'Cancel membership' : 'Join membership'} onPress={() => requireUser(() => openDialog({
            title: joined ? 'Cancel membership?' : 'Join this membership?',
            message: 'This is a demo state. No payment method is collected.',
            actions: [
              { label: 'Not now', variant: 'secondary', onPress: () => {} },
              { label: joined ? 'Cancel membership' : 'Join', variant: joined ? 'danger' : 'primary', onPress: () => commit(current => membershipsService.toggle(current, plan.id)) },
            ],
          }))} palette={palette} variant={joined ? 'secondary' : 'primary'} />
        </Card>;
      })}
      <SectionTitle title="Your membership history" palette={palette} />
      {data.membershipHistory.filter(event => event.userId === currentUser?.id).length
        ? data.membershipHistory.filter(event => event.userId === currentUser?.id).map(event => {
          const plan = data.memberships.find(item => item.id === event.membershipId);
          const creator = plan ? userById(plan.creatorId) : undefined;
          return <View key={event.id} style={[styles.historyRow, { borderBottomColor: palette.border }]}><Text style={{ color: palette.text, fontWeight: '600' }}>{event.action === 'joined' ? 'Joined' : 'Cancelled'} · {plan?.plan || 'Membership'}</Text><Text style={[styles.metaText, { color: palette.muted }]}>{creator?.name || 'Creator'} · {formatTime(event.createdAt)}</Text></View>;
        })
        : <Text style={[styles.metaText, { color: palette.muted }]}>Your current and cancelled demo memberships stay saved on this device.</Text>}
    </>
  );

  const renderSettings = () => (
    <>
      <Text style={[styles.pageTitle, { color: palette.text }]}>Make it yours.</Text>
      <Text style={[styles.subTitle, { color: palette.muted, marginBottom: 15 }]}>A few little settings to make Fanmire feel like home.</Text>
      <Card palette={palette}>
        <Text style={[styles.personName, { color: palette.text, marginBottom: 6 }]}>Appearance</Text>
        <SettingRow label="Dark theme" detail="A softer look for evening scrolling" value={data.darkMode} onChange={value => commit(current => ({ ...current, darkMode: value }))} palette={palette} />
      </Card>
      <Card palette={palette}>
        <Text style={[styles.personName, { color: palette.text, marginBottom: 5 }]}>Notifications</Text>
        {([
          ['likes', 'Post appreciations'], ['comments', 'Comments and replies'], ['follows', 'New followers'], ['communities', 'Community updates'],
        ] as const).map(([key, label]) => <SettingRow key={key} label={label} value={data.notificationPreferences[key]} onChange={value => commit(current => ({ ...current, notificationPreferences: { ...current.notificationPreferences, [key]: value } }))} palette={palette} />)}
      </Card>
      <Card palette={palette}>
        {currentUser ? (
          <View style={[styles.settingsEmail, { borderBottomColor: palette.border }]}>
            <Text style={[styles.fieldLabel, styles.settingsEmailLabel, { color: palette.muted }]}>ACCOUNT EMAIL</Text>
            <Text style={[styles.personName, { color: palette.text }]}>{currentUser.email}</Text>
          </View>
        ) : null}
        <MenuRow label="Edit account details" onPress={() => currentUser ? openModal('editProfile', { name: currentUser.name, username: currentUser.username, email: currentUser.email, text: currentUser.bio, image: currentUser.avatar, cover: currentUser.cover }) : openModal('login')} palette={palette} />
        <MenuRow label="Change password" onPress={() => openModal('password')} palette={palette} />
        <MenuRow label="Privacy settings" onPress={() => navigate('Privacy')} palette={palette} />
        <MenuRow label="Help & support" onPress={() => navigate('Help')} palette={palette} />
        <MenuRow label="About Fanmire" onPress={() => navigate('About')} palette={palette} />
      </Card>
      <Button title={currentUser ? 'Log out' : 'Sign in'} onPress={() => {
        if (currentUser) openDialog({
          title: 'Log out of Fanmire?',
          message: 'Your posts and preferences stay saved on this device.',
          actions: [
            { label: 'Stay here', variant: 'secondary', onPress: () => {} },
            { label: 'Log out', variant: 'danger', onPress: () => { commit(current => ({ ...current, currentUserId: null })); setNavigationStack([]); setSelectedId(''); setPage('Welcome'); } },
          ],
        });
        else openModal('login');
      }} palette={palette} variant="secondary" />
      {!currentUser ? <Button title="Create an account" onPress={() => openModal('signup')} palette={palette} variant="plain" /> : null}
    </>
  );

  const renderOtherPage = () => {
    if (page === 'Saved') {
      const posts = data.posts.filter(post => data.savedPosts.includes(post.id));
      return <><Text style={[styles.pageTitle, { color: palette.text }]}>Saved for later.</Text>{posts.length ? posts.map(renderPost) : <EmptyState title="Keep a little inspiration" message="Save a post and it’ll be waiting here when you need it." palette={palette} action="Explore creators" onAction={() => setPage('Explore')} />}</>;
    }
    if (page === 'Memberships') return renderMemberships();
    if (page === 'Followers' || page === 'Following') {
      const people = page === 'Following' ? data.users.filter(user => data.following.includes(user.id)) : data.users.filter(user => user.id !== currentUser?.id && user.isCreator);
      return <><Text style={[styles.pageTitle, { color: palette.text }]}>{page === 'Followers' ? 'Your followers.' : 'People you follow.'}</Text>{people.map(user => <Card key={user.id} palette={palette}><CreatorRow user={user} palette={palette} onPress={() => navigate('Creator', user.id)} /></Card>)}</>;
    }
    if (page === 'Privacy') return <><Text style={[styles.pageTitle, { color: palette.text }]}>Your privacy.</Text><Text style={[styles.bio, { color: palette.muted }]}>Your demo profile and activity are stored locally on this device. This MVP does not send your data to a server.</Text><Card palette={palette}><SettingRow label="Private profile" detail="Only followers can see your posts" value={data.privacyPreferences.privateProfile} onChange={value => commit(current => ({ ...current, privacyPreferences: { ...current.privacyPreferences, privateProfile: value } }))} palette={palette} /><SettingRow label="Discoverable by email" detail="Let people find you using your email" value={data.privacyPreferences.emailDiscovery} onChange={value => commit(current => ({ ...current, privacyPreferences: { ...current.privacyPreferences, emailDiscovery: value } }))} palette={palette} /></Card></>;
    if (page === 'Help') return <><Text style={[styles.pageTitle, { color: palette.text }]}>We’re here to help.</Text><Text style={[styles.bio, { color: palette.muted }]}>Fanmire is a local-first demo. For account help, visit your settings or email hello@fanmire.example. No support request is sent from this demo.</Text><Button title="Back to settings" onPress={() => setPage('Settings')} palette={palette} variant="secondary" /></>;
    if (page === 'About') return <><Text style={[styles.pageTitle, { color: palette.text }]}>A place to belong.</Text><Text style={[styles.bio, { color: palette.muted }]}>Fanmire is an independent community for creators and the people who love what they make. Built with care, for the joy of making together.</Text><Card palette={palette}><Text style={{ color: palette.text, fontWeight: '700' }}>Version 1.0 · Community demo</Text><Text style={[styles.metaText, { color: palette.muted, marginTop: 6 }]}>No real payments or backend services are connected.</Text></Card></>;
    return null;
  };

  const renderWelcome = () => (
    <View style={styles.welcome}>
      <BrandLockup palette={palette} size={60} />
      <Text style={[styles.eyebrow, { color: palette.accent, marginTop: 25 }]}>A COMMUNITY FOR CREATORS</Text>
      <Text style={[styles.welcomeTitle, { color: palette.text }]}>Find your{'\n'}kind of people.</Text>
      <Text style={[styles.welcomeText, { color: palette.muted }]}>A little space to share what you make, meet the people who get it, and grow together.</Text>
      <Button title="Create your account" onPress={() => openModal('signup')} palette={palette} />
      <Button title="I already have an account" onPress={() => openModal('login')} palette={palette} variant="secondary" style={{ marginTop: 10 }} />
      <Button title="Explore as a guest" onPress={() => { setNavigationStack([]); setPage('Home'); }} palette={palette} variant="plain" compact style={{ marginTop: spacing.sm }} />
      <Text style={[styles.metaText, { color: palette.muted, textAlign: 'center', marginTop: 12 }]}>Demo account: alex@example.com · welcome123</Text>
    </View>
  );

  const titleForPage = () => page === 'Creator' ? selectedUser?.name || 'Creator' : page === 'Community' ? selectedCommunity?.name || 'Community' : page;

  const renderModalContent = () => {
    if (!modal) return null;
    const commentPost = data.posts.find(post => post.id === commentPostId);
    const comments = commentPost?.comments || [];
    const modalTitle: Record<Exclude<ModalKind, null>, string> = {
      compose: editingPostId ? 'Edit your post' : 'Share a story',
      editProfile: 'Your profile',
      createCommunity: 'Create a community',
      editCommunity: 'Edit your community',
      comments: 'Conversation',
      login: 'Welcome back',
      signup: 'Join Fanmire',
      forgot: 'Reset your password',
      password: 'Change password',
    };
    return (
      <Modal visible transparent animationType="slide" onRequestClose={back}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={Keyboard.dismiss} accessible={false} />
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <SafeAreaView edges={['bottom']} style={[styles.modalSheet, { backgroundColor: palette.background }]}>
            <View style={[styles.modalHandle, { backgroundColor: palette.border }]} />
            <View style={styles.modalHeader}><Text style={[styles.modalTitle, { color: palette.text }]}>{modalTitle[modal]}</Text><Pressable disabled={isSubmitting} onPress={closeModal}><Text style={{ color: palette.muted, fontSize: 23 }}>×</Text></Pressable></View>
            <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {modal === 'login' || modal === 'signup' ? <View style={styles.authBrand}><BrandLockup palette={palette} size={36} /></View> : null}
              {modal === 'comments' ? <>
                {comments.map(comment => {
                  const commenter = userById(comment.userId);
                  return <View key={comment.id} style={styles.commentRow}><Avatar user={commenter} size={35} /><View style={{ flex: 1 }}><Text style={[styles.personName, { color: palette.text }]}>{commenter?.name || 'Member'}</Text><Text style={[styles.metaText, { color: palette.muted, marginTop: 3 }]}>{comment.text}</Text></View></View>;
                })}
                {!comments.length ? <Text style={[styles.metaText, { color: palette.muted, marginBottom: 14 }]}>Be the first to add a thoughtful reply.</Text> : null}
                <Field palette={palette} label="Your reply" value={form.text} onChangeText={text => setForm(current => ({ ...current, text }))} placeholder="Write a kind comment…" multiline blurOnSubmit={false} returnKeyType="default" />
                <Button title="Post reply" onPress={submitForm} palette={palette} />
              </> : null}
              {modal === 'login' || modal === 'signup' || modal === 'forgot' ? <>
                {modal === 'signup' ? <Field palette={palette} label="YOUR NAME" value={form.name} onChangeText={name => setForm(current => ({ ...current, name }))} placeholder="How should we call you?" autoCapitalize="words" returnKeyType="next" /> : null}
                <Field palette={palette} label="EMAIL ADDRESS" value={form.email} onChangeText={email => setForm(current => ({ ...current, email }))} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" returnKeyType="next" />
                <Field palette={palette} label={modal === 'forgot' ? 'NEW PASSWORD' : 'PASSWORD'} value={form.password} onChangeText={password => setForm(current => ({ ...current, password }))} placeholder="At least 8 characters" secureTextEntry secureToggle returnKeyType={modal === 'login' ? 'done' : 'next'} onSubmitEditing={modal === 'login' ? submitForm : undefined} />
                {modal === 'signup' || modal === 'forgot' ? <Field palette={palette} label="CONFIRM PASSWORD" value={form.confirm} onChangeText={confirm => setForm(current => ({ ...current, confirm }))} placeholder="Type your password again" secureTextEntry secureToggle returnKeyType="done" onSubmitEditing={submitForm} /> : null}
                {modal === 'forgot' ? <Text style={[styles.metaText, { color: palette.muted, marginBottom: 10 }]}>This demo resets the password locally. It does not send an email.</Text> : null}
                {formError ? <Text style={[styles.formMessage, { color: formError.startsWith('If an account') ? palette.accent : palette.danger }]}>{formError}</Text> : null}
                <Button title={modal === 'login' ? 'Sign in' : modal === 'signup' ? 'Create account' : 'Update password'} onPress={submitForm} palette={palette} />
                {modal === 'login' ? <Pressable onPress={() => openModal('forgot')} style={styles.modalLink}><Text style={{ color: palette.accent, fontWeight: '700' }}>Forgot your password?</Text></Pressable> : null}
                {modal !== 'forgot' ? <Pressable onPress={() => openModal(modal === 'signup' ? 'login' : 'signup')} style={styles.modalLink}><Text style={{ color: palette.muted }}>{modal === 'signup' ? 'Already a member? Sign in' : 'New to Fanmire? Create an account'}</Text></Pressable> : null}
                <Text style={[styles.metaText, { color: palette.muted, textAlign: 'center', marginTop: 15 }]}>Local demo account: alex@example.com · welcome123</Text>
              </> : null}
              {modal === 'compose' ? <>
                <Field palette={palette} label="YOUR STORY" value={form.text} onChangeText={text => setForm(current => ({ ...current, text }))} placeholder="What’s on your mind? Share a little moment…" multiline blurOnSubmit={false} returnKeyType="default" maxLength={1000} editable={!isSubmitting} />
                {form.image ? <Image source={{ uri: form.image }} style={styles.composeImagePreview} resizeMode="cover" /> : null}
                <Button
                  title={form.image ? 'Choose a different photo' : 'Choose a photo from gallery · optional'}
                  onPress={() => choosePhoto('image')}
                  palette={palette}
                  variant="secondary"
                  compact
                  disabled={isSubmitting}
                />
                <Text style={[styles.metaText, { color: palette.muted, marginTop: 8, marginBottom: 12 }]}>Your story and selected photo are saved on this device.</Text>
                {formError ? <Text style={[styles.formMessage, { color: palette.danger }]}>{formError}</Text> : null}
                <Button title={isSubmitting ? 'Publishing…' : editingPostId ? 'Save changes' : 'Share with your people'} onPress={submitForm} palette={palette} loading={isSubmitting} />
              </> : null}
              {modal === 'editProfile' ? <>
                <Field palette={palette} label="NAME" value={form.name} onChangeText={name => setForm(current => ({ ...current, name }))} placeholder="Your name" returnKeyType="next" />
                <Field palette={palette} label="NICKNAME / USERNAME" value={form.username} onChangeText={username => setForm(current => ({ ...current, username }))} placeholder="yourname" autoCapitalize="none" returnKeyType="next" />
                <Field palette={palette} label="EMAIL" value={form.email} onChangeText={email => setForm(current => ({ ...current, email }))} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" returnKeyType="next" />
                <Field palette={palette} label="BIO" value={form.text} onChangeText={text => setForm(current => ({ ...current, text }))} placeholder="Tell people a little about you" multiline blurOnSubmit={false} returnKeyType="default" maxLength={180} />
                <View style={styles.profilePhotoRow}>
                  <Image source={{ uri: form.image || currentUser?.avatar }} style={styles.profilePhotoPreview} resizeMode="cover" />
                  <View style={styles.profilePhotoActions}>
                    <Text style={[styles.personName, styles.profilePhotoLabel, { color: palette.text }]}>Profile photo · optional</Text>
                    <Button title="Choose from gallery" onPress={() => choosePhoto('image')} palette={palette} variant="secondary" compact />
                  </View>
                </View>
                <Image source={{ uri: getCoverImageUri(form.cover || currentUser?.cover || '') }} style={styles.coverPhotoPreview} resizeMode="cover" />
                <Text style={[styles.personName, styles.coverPhotoLabel, { color: palette.text }]}>Cover photo · optional</Text>
                <Button title="Choose cover photo from gallery" onPress={() => choosePhoto('cover')} palette={palette} variant="secondary" compact style={styles.coverPhotoButton} />
                {formError ? <Text style={[styles.formMessage, { color: palette.danger }]}>{formError}</Text> : null}
                <Button title="Save profile" onPress={submitForm} palette={palette} />
              </> : null}
              {modal === 'createCommunity' || modal === 'editCommunity' ? <>
                <Field palette={palette} label="COMMUNITY NAME" value={form.name} onChangeText={name => setForm(current => ({ ...current, name }))} placeholder="Give your community a name" returnKeyType="next" />
                <Text style={[{ color: palette.muted }, styles.fieldLabel]}>CATEGORY</Text>
                <View style={styles.categoryWrap}>{categories.slice(1).map(item => <Pressable key={item} onPress={() => setForm(current => ({ ...current, category: item }))} style={[styles.categoryChip, { backgroundColor: form.category === item ? palette.accentSoft : palette.surface, borderColor: palette.border }]}><Text style={{ color: form.category === item ? palette.accent : palette.muted, fontSize: 12 }}>{item}</Text></Pressable>)}</View>
                <Field palette={palette} label="DESCRIPTION" value={form.text} onChangeText={text => setForm(current => ({ ...current, text }))} placeholder="What brings your community together?" multiline blurOnSubmit={false} returnKeyType="default" />
                {formError ? <Text style={[styles.formMessage, { color: palette.danger }]}>{formError}</Text> : null}
                <Button title={modal === 'editCommunity' ? 'Save changes' : 'Create community'} onPress={submitForm} palette={palette} />
              </> : null}
              {modal === 'password' ? <>
                <Text style={[styles.metaText, { color: palette.muted, marginBottom: 14 }]}>This updates the demo password saved on this device. It is not production authentication.</Text>
                <Field palette={palette} label="NEW PASSWORD" value={form.password} onChangeText={password => setForm(current => ({ ...current, password }))} placeholder="At least 8 characters" secureTextEntry secureToggle returnKeyType="next" />
                <Field palette={palette} label="CONFIRM PASSWORD" value={form.confirm} onChangeText={confirm => setForm(current => ({ ...current, confirm }))} placeholder="Type it again" secureTextEntry secureToggle returnKeyType="done" onSubmitEditing={submitForm} />
                {formError ? <Text style={[styles.formMessage, { color: formError.startsWith('Your demo') ? palette.accent : palette.danger }]}>{formError}</Text> : null}
                <Button title="Update password" onPress={submitForm} palette={palette} />
              </> : null}
            </ScrollView>
          </SafeAreaView>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    );
  };

  const renderPage = () => {
    if (page === 'Welcome') return renderWelcome();
    if (page === 'Home') return renderHome();
    if (page === 'Explore') return renderExplore();
    if (page === 'Communities') return renderCommunities();
    if (page === 'Notifications') return renderNotifications();
    if (page === 'Profile') return renderProfile();
    if (page === 'Creator') return selectedUser ? renderCreator(selectedUser) : <EmptyState title="Creator not found" message="This profile is no longer available." palette={palette} />;
    if (page === 'Community') return selectedCommunity ? renderCommunity(selectedCommunity) : <EmptyState title="Community not found" message="This community is no longer available." palette={palette} />;
    if (page === 'Settings') return renderSettings();
    return renderOtherPage();
  };

  if (!ready) {
    return <SafeAreaProvider><SafeAreaView style={[styles.loading, { backgroundColor: palette.background }]}><BrandLockup palette={palette} size={54} /><Text style={{ color: palette.muted, marginTop: 8 }}>Making room for your people…</Text></SafeAreaView></SafeAreaProvider>;
  }

  const topLevel = tabs.includes(page as AppTab);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.app, { backgroundColor: palette.background }]} edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar barStyle={data.darkMode ? 'light-content' : 'dark-content'} />
        {page !== 'Welcome' ? <View style={styles.topBar}>
          {topLevel ? <BrandLockup palette={palette} size={32} />
            : <Pressable onPress={back} style={styles.backButton}><Text style={{ color: palette.accent, fontSize: 17 }}>‹</Text><Text style={{ color: palette.accent, fontWeight: '700' }}>Back</Text></Pressable>}
          {topLevel ? <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={() => navigate('Settings')}
            style={styles.topSettings}
          >
            <Text style={[styles.topSettingsIcon, { color: palette.accent }]}>⚙</Text>
            <Text style={[styles.topSettingsText, { color: palette.accent }]}>Settings</Text>
          </Pressable>
            : <Text numberOfLines={1} style={[styles.topTitle, { color: palette.text }]}>{titleForPage()}</Text>}
        </View> : null}
        {!!storageError ? <Pressable onPress={() => setStorageError('')} style={[styles.storageNotice, { backgroundColor: palette.dangerSoft }]}><Text style={{ color: palette.danger, fontSize: 12 }}>{storageError}  ×</Text></Pressable> : null}
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView
            key={page}
            ref={instance => {
              scrollToRef.current = instance ? instance.scrollTo.bind(instance) : null;
            }}
            onContentSizeChange={() => {
              if (pendingScrollRestore.current !== null) {
                const y = pendingScrollRestore.current;
                pendingScrollRestore.current = null;
                scrollY.current = y;
                scrollToRef.current?.({ y, animated: false });
              }
            }}
            style={{ flex: 1 }}
            contentContainerStyle={[styles.pageContent, page === 'Welcome' && styles.welcomeContent]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            onScroll={event => {
              scrollY.current = event.nativeEvent.contentOffset.y;
              if (tabs.includes(page as AppTab)) {
                tabScrollPositions.current[page as AppTab] = scrollY.current;
              }
            }}
            scrollEventThrottle={16}
            refreshControl={topLevel && page === 'Home' ? refreshControl : undefined}
          >
            {renderPage()}
          </ScrollView>
        </TouchableWithoutFeedback>
        {topLevel ? <View style={[styles.tabBar, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
          {tabs.map((tab, index) => {
            const active = page === tab;
            const glyphs = ['⌂', '⌕', '✳', '♡', '◉'];
            return <Pressable key={tab} onPress={() => selectTab(tab)} style={styles.tabItem}>
              <View><Text style={{ color: active ? palette.accent : palette.muted, fontSize: 20, fontWeight: active ? '800' : '400' }}>{glyphs[index]}</Text>{tab === 'Notifications' && unreadCount > 0 ? <View style={[styles.tabBadge, { backgroundColor: palette.highlight }]} /> : null}</View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
                style={[
                  styles.tabLabel,
                  { color: active ? palette.accent : palette.muted, fontWeight: active ? '800' : '500' },
                ]}
              >
                {tab}
              </Text>
            </Pressable>;
          })}
        </View> : null}
        {renderModalContent()}
        <ActionDialog
          visible={!!dialog}
          title={dialog?.title || ''}
          message={dialog?.message}
          actions={dialog?.actions || []}
          palette={palette}
          onRequestClose={() => setDialog(null)}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function SettingRow({ label, detail, value, onChange, palette }: {
  label: string; detail?: string; value: boolean; onChange: (value: boolean) => void; palette: Palette;
}) {
  return <View style={[styles.settingRow, { borderBottomColor: palette.border }]}><View style={{ flex: 1, paddingRight: 10 }}><Text style={{ color: palette.text, fontWeight: '600' }}>{label}</Text>{detail ? <Text style={[styles.metaText, { color: palette.muted, marginTop: 3 }]}>{detail}</Text> : null}</View><Switch value={value} onValueChange={onChange} trackColor={{ false: palette.border, true: palette.accent }} thumbColor="#FFFFFF" /></View>;
}

function MenuRow({ label, onPress, palette }: { label: string; onPress: () => void; palette: Palette }) {
  return <Pressable onPress={onPress} style={[styles.menuRow, { borderBottomColor: palette.border }]}><Text style={{ color: palette.text, fontWeight: '600' }}>{label}</Text><Text style={{ color: palette.muted, fontSize: 21 }}>›</Text></Pressable>;
}

const styles = StyleSheet.create({
  app: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topBar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  topSettings: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: radii.pill },
  topSettingsIcon: { fontSize: 17 },
  topSettingsText: { fontWeight: '700', fontSize: 12 },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  topTitle: { fontSize: 15, fontWeight: '700', flex: 1, textAlign: 'right', marginLeft: 18 },
  pageContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl },
  welcomeContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.xl },
  storageNotice: { padding: 10, marginHorizontal: 18, borderRadius: 9 },
  greeting: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  eyebrow: { fontSize: 10, letterSpacing: 1.25, fontWeight: '800' },
  pageTitle: { fontSize: 25, letterSpacing: -0.75, fontWeight: '800' },
  subTitle: { fontSize: 14, marginTop: 5 },
  roundButton: { width: 44, height: 44, borderRadius: radii.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -3, right: -3, width: 17, height: 17, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 9, fontWeight: '800' },
  composePrompt: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12, marginBottom: 2 },
  story: { alignItems: 'center', width: 68 },
  storyRing: { borderWidth: 2, borderRadius: 30, padding: 3 },
  postCard: { paddingHorizontal: 15, paddingVertical: 14 },
  postAuthor: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  personName: { fontSize: 14, fontWeight: '700' },
  metaText: { fontSize: 12, lineHeight: 18 },
  overflow: { fontSize: 18, paddingHorizontal: 6 },
  postText: { fontSize: 14, lineHeight: 21, marginTop: 13, marginBottom: 10 },
  postImage: { width: '100%', aspectRatio: 1.58, borderRadius: radii.md },
  composeImagePreview: { width: '100%', aspectRatio: 1.58, borderRadius: radii.md, marginBottom: spacing.sm },
  postStats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 8 },
  postActions: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 11, marginTop: 3 },
  postAction: { paddingVertical: 3, minWidth: 43 },
  actionText: { fontSize: 11, fontWeight: '600' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  segmentRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  segment: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, borderWidth: 1 },
  categoryChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1 },
  profileHero: { alignSelf: 'stretch', marginHorizontal: -spacing.lg, marginTop: -spacing.md, marginBottom: 49 },
  coverImage: { width: '100%', aspectRatio: 2.35 },
  profileAvatarRing: { position: 'absolute', left: 18, bottom: -36, borderRadius: 48, padding: 4 },
  profileIntro: { marginBottom: 18 },
  profilePhotoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  profilePhotoPreview: { width: 68, height: 68, borderRadius: 34, backgroundColor: lightPalette.soft },
  profilePhotoActions: { flex: 1 },
  profilePhotoLabel: { marginBottom: spacing.sm },
  coverPhotoPreview: { width: '100%', height: 96, borderRadius: radii.md, backgroundColor: lightPalette.soft, marginBottom: spacing.sm },
  coverPhotoLabel: { marginBottom: spacing.sm },
  coverPhotoButton: { alignSelf: 'flex-start', marginBottom: spacing.md },
  profileEmail: { fontSize: 12, marginTop: 3 },
  settingsEmail: { paddingVertical: 12, borderBottomWidth: 1 },
  settingsEmailLabel: { marginBottom: 5 },
  bio: { fontSize: 14, lineHeight: 21, marginTop: 11, marginBottom: 12 },
  profileNumbers: { flexDirection: 'row', gap: 22, marginBottom: 16 },
  quickLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  quickLink: { flexGrow: 1, width: '47%', borderWidth: 1, borderRadius: 14, padding: 12 },
  communityHero: { width: '100%', aspectRatio: 1.8, borderRadius: radii.lg },
  communityNumbers: { flexDirection: 'row', gap: 16, marginBottom: 17 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1, borderRadius: 15, padding: 12, marginBottom: 9 },
  noticeText: { fontSize: 13, lineHeight: 18 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  tabBar: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.xs, paddingTop: spacing.xs, paddingBottom: spacing.sm },
  tabItem: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', minHeight: 52, paddingHorizontal: 2, paddingVertical: spacing.xs },
  tabLabel: { width: '100%', flexShrink: 1, marginTop: 3, fontSize: 10, textAlign: 'center', includeFontPadding: false },
  tabBadge: { position: 'absolute', width: 7, height: 7, borderRadius: 4, top: 0, right: -4 },
  planTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 7, marginBottom: 8 },
  benefit: { fontSize: 13, lineHeight: 22 },
  historyRow: { paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth },
  settingRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth },
  menuRow: { minHeight: 51, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth },
  welcome: { paddingVertical: 28 },
  authBrand: { alignItems: 'center', marginBottom: 20 },
  welcomeTitle: { fontSize: 43, lineHeight: 48, letterSpacing: -1.7, fontWeight: '800', marginTop: 11 },
  welcomeText: { fontSize: 16, lineHeight: 24, marginTop: 15, marginBottom: 27 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.42)' },
  modalSheet: { maxHeight: '90%', borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg },
  modalScrollContent: { paddingBottom: spacing.lg },
  modalHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#A9ADA6', alignSelf: 'center', marginBottom: 15 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 17 },
  modalTitle: { fontSize: 21, fontWeight: '800', letterSpacing: -0.4 },
  modalLink: { alignItems: 'center', paddingVertical: 13 },
  formMessage: { fontSize: 13, marginBottom: 12 },
  commentRow: { flexDirection: 'row', gap: 10, paddingVertical: 10 },
  categoryWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 15 },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 7, letterSpacing: 0.3 },
});

export default App;
