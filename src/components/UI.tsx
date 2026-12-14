import React, { useState } from 'react';
import {
  ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View,
  Modal, type ImageStyle, type TextInputProps, type ViewStyle,
} from 'react-native';
import { AppUser, Community } from '../types';
import { lightPalette, radii, spacing, type Palette } from '../theme';

export { darkPalette, lightPalette, type Palette } from '../theme';

export function Avatar({ user, size = 44, style }: { user?: AppUser; size?: number; style?: ImageStyle }) {
  return user ? (
    <Image source={{ uri: user.avatar }} style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }, style]} />
  ) : (
    <View style={[styles.avatar, styles.avatarFallback, { width: size, height: size, borderRadius: size / 2 }, style]}>
      <Text style={{ color: lightPalette.accent, fontWeight: '700' }}>?</Text>
    </View>
  );
}

export function Button({
  title, onPress, palette, variant = 'primary', compact, disabled, loading, style,
}: {
  title: string; onPress: () => void; palette: Palette; variant?: 'primary' | 'secondary' | 'plain' | 'danger';
  compact?: boolean; disabled?: boolean; loading?: boolean; style?: ViewStyle;
}) {
  const unavailable = !!disabled || !!loading;
  const backgroundColor = variant === 'primary' ? palette.accent
    : variant === 'danger' ? palette.danger
      : variant === 'secondary' ? palette.surface : palette.soft;
  const color = unavailable ? palette.muted
    : variant === 'primary' ? palette.accentOn
      : variant === 'danger' ? palette.white
        : variant === 'secondary' ? palette.text : palette.accent;
  const borderColor = variant === 'primary' ? palette.accent
    : variant === 'danger' ? palette.danger : palette.border;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: unavailable, busy: !!loading }}
      android_ripple={{ color: palette.accentSoft }}
      onPress={onPress}
      disabled={unavailable}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        style,
        {
          backgroundColor: unavailable ? palette.soft : backgroundColor,
          borderColor: unavailable ? palette.border : borderColor,
          opacity: unavailable ? 1 : pressed ? 0.78 : 1,
          elevation: unavailable || variant !== 'primary' ? 0 : 2,
          ...(pressed && !unavailable ? { transform: [{ scale: 0.985 }] } : {}),
          shadowColor: palette.accent,
          shadowOpacity: unavailable || pressed || variant !== 'primary' ? 0 : 0.16,
          shadowOffset: { width: 0, height: 2 },
          shadowRadius: 4,
        },
      ]}
    >
      <View style={styles.buttonContent}>
        {loading ? <ActivityIndicator size="small" color={color} /> : null}
        <Text style={[styles.buttonText, { color }, compact && styles.buttonTextCompact]}>{title}</Text>
      </View>
    </Pressable>
  );
}

export type DialogActionOption = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'plain';
};

export function ActionDialog({
  visible, title, message, actions, palette, onRequestClose,
}: {
  visible: boolean;
  title: string;
  message?: string;
  actions: DialogActionOption[];
  palette: Palette;
  onRequestClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRequestClose}>
      <View style={styles.dialogBackdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss dialog"
          style={StyleSheet.absoluteFill}
          onPress={onRequestClose}
        />
        <View
          accessibilityViewIsModal
          style={[styles.dialogCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
          <View style={[styles.dialogMark, { backgroundColor: palette.accentSoft }]}>
            <Text style={{ color: palette.accent, fontSize: 22, fontWeight: '800' }}>✳</Text>
          </View>
          <Text style={[styles.dialogTitle, { color: palette.text }]}>{title}</Text>
          {message ? <Text style={[styles.dialogMessage, { color: palette.muted }]}>{message}</Text> : null}
          <View style={styles.dialogActions}>
            {actions.map((action, index) => (
              <Button
                key={`${action.label}-${index}`}
                title={action.label}
                onPress={() => {
                  onRequestClose();
                  action.onPress();
                }}
                palette={palette}
                variant={action.variant || (index === actions.length - 1 ? 'secondary' : 'primary')}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function Field({
  palette, label, error, multiline, secureToggle, secureTextEntry, ...props
}: TextInputProps & { palette: Palette; label?: string; error?: string; secureToggle?: boolean }) {
  const [secure, setSecure] = useState(true);
  return (
    <View style={styles.fieldWrap}>
      {label ? <Text style={[styles.label, { color: palette.muted }]}>{label}</Text> : null}
      <View>
        <TextInput
          placeholderTextColor={palette.muted}
          {...props}
          secureTextEntry={secureToggle ? secure : secureTextEntry}
          multiline={multiline}
          style={[
            styles.input, { backgroundColor: palette.surface, borderColor: error ? palette.danger : palette.border, color: palette.text },
            multiline && styles.multiline,
            secureToggle && styles.passwordInput,
            props.style,
          ]}
        />
        {secureToggle ? <Pressable onPress={() => setSecure(value => !value)} style={styles.passwordToggle} accessibilityRole="button" accessibilityLabel={secure ? 'Show password' : 'Hide password'}>
          <Text style={{ color: palette.accent, fontSize: 12, fontWeight: '700' }}>{secure ? 'Show' : 'Hide'}</Text>
        </Pressable> : null}
      </View>
      {error ? <Text style={[styles.error, { color: palette.danger }]}>{error}</Text> : null}
    </View>
  );
}

export function SectionTitle({ title, action, onAction, palette }: {
  title: string; action?: string; onAction?: () => void; palette: Palette;
}) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={[styles.sectionText, { color: palette.text }]}>{title}</Text>
      {action && onAction ? <Pressable onPress={onAction}><Text style={{ color: palette.accent, fontWeight: '700' }}>{action}</Text></Pressable> : null}
    </View>
  );
}

export function EmptyState({ title, message, palette, action, onAction }: {
  title: string; message: string; palette: Palette; action?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <Text style={[styles.emptyMark, { color: palette.accent }]}>✳</Text>
      <Text style={[styles.emptyTitle, { color: palette.text }]}>{title}</Text>
      <Text style={[styles.emptyMessage, { color: palette.muted }]}>{message}</Text>
      {action && onAction ? <Button title={action} onPress={onAction} palette={palette} compact /> : null}
    </View>
  );
}

export function LoadingState({ palette }: { palette: Palette }) {
  return <ActivityIndicator color={palette.accent} style={{ marginVertical: 36 }} />;
}

export function Card({ children, palette, style }: {
  children: React.ReactNode; palette: Palette; style?: ViewStyle;
}) {
  return <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }, style]}>{children}</View>;
}

export function CreatorRow({ user, palette, onPress, trailing }: {
  user: AppUser; palette: Palette; onPress: () => void; trailing?: React.ReactNode;
}) {
  return (
    <Pressable onPress={onPress} style={styles.creatorRow}>
      <Avatar user={user} size={48} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.creatorName, { color: palette.text }]}>{user.name}</Text>
        <Text style={[styles.creatorHandle, { color: palette.muted }]}>@{user.username} · {formatCount(user.followers)} followers</Text>
      </View>
      {trailing}
    </Pressable>
  );
}

export function CommunityRow({ community, palette, onPress }: {
  community: Community; palette: Palette; onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.communityRow}>
      <Image source={{ uri: community.image }} style={styles.communityImage} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.creatorName, { color: palette.text }]}>{community.name}</Text>
        <Text numberOfLines={1} style={[styles.creatorHandle, { color: palette.muted }]}>{community.category} · {formatCount(community.members.length)} members</Text>
      </View>
      <Text style={{ color: palette.accent, fontSize: 22 }}>›</Text>
    </Pressable>
  );
}

export function formatCount(count: number): string {
  return count >= 1000 ? `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k` : String(count);
}

export function formatTime(iso: string): string {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 3600000));
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : new Date(iso).toLocaleDateString();
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: lightPalette.soft },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 48, borderRadius: radii.pill, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  buttonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  buttonCompact: { minHeight: 44, paddingHorizontal: spacing.md },
  buttonText: { fontSize: 15, fontWeight: '700', textAlign: 'center', includeFontPadding: false },
  buttonTextCompact: { fontSize: 13 },
  dialogBackdrop: { flex: 1, backgroundColor: 'rgba(16, 21, 34, 0.52)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  dialogCard: { width: '100%', maxWidth: 430, borderRadius: radii.xl, borderWidth: 1, padding: spacing.xl, elevation: 12 },
  dialogMark: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  dialogTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  dialogMessage: { fontSize: 14, lineHeight: 21, marginTop: spacing.sm },
  dialogActions: { gap: spacing.sm, marginTop: spacing.lg },
  fieldWrap: { marginBottom: spacing.md },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 7, letterSpacing: 0.3 },
  input: { borderWidth: 1, borderRadius: radii.md, minHeight: 50, paddingHorizontal: spacing.md, fontSize: 15 },
  multiline: { minHeight: 94, paddingTop: 13, textAlignVertical: 'top' },
  passwordInput: { paddingRight: 62 },
  passwordToggle: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center', paddingHorizontal: 4 },
  error: { marginTop: 5, fontSize: 12 },
  sectionTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.md },
  sectionText: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  empty: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 45 },
  emptyMark: { fontSize: 34, marginBottom: 9 },
  emptyTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  emptyMessage: { textAlign: 'center', fontSize: 14, lineHeight: 20, marginTop: 7, marginBottom: 17 },
  card: { borderWidth: 1, borderRadius: radii.lg, padding: spacing.lg, marginBottom: spacing.md, overflow: 'hidden', elevation: 1 },
  creatorRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  creatorName: { fontSize: 15, fontWeight: '700' },
  creatorHandle: { fontSize: 12, marginTop: 4 },
  communityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  communityImage: { width: 52, height: 52, borderRadius: radii.md, backgroundColor: lightPalette.soft },
});
