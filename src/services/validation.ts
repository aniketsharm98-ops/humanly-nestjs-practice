const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const imageUriPattern = /^(?:https?:\/\/|file:\/\/|content:\/\/)\S+$/i;

export function normalizeUsername(username: string): string {
  return username.trim().replace(/^@+/, '').toLowerCase();
}

export function validateUsername(username: string): string | null {
  const normalized = normalizeUsername(username);
  if (!normalized) return 'Your nickname is required.';
  if (normalized.length < 3 || normalized.length > 24) return 'Your nickname must be 3 to 24 characters.';
  if (!/^[a-z0-9._]+$/.test(normalized)) return 'Use only letters, numbers, dots, and underscores in your nickname.';
  return null;
}

export function validateLogin(email: string, password: string): string | null {
  if (!email.trim() || !password) return 'Enter your email and password.';
  if (!emailPattern.test(email.trim())) return 'Enter a valid email address.';
  return null;
}

export function validateSignUp(name: string, email: string, password: string, confirmation: string): string | null {
  if (!name.trim()) return 'Please enter your name.';
  if (!email.trim()) return 'Email is required.';
  if (!emailPattern.test(email.trim())) return 'Enter a valid email address.';
  return validateNewPassword(password, confirmation, 'Use at least 8 characters for your password.');
}

export function validatePasswordReset(email: string, password: string, confirmation: string): string | null {
  if (!email.trim()) return 'Enter the email address on your account.';
  if (!emailPattern.test(email.trim())) return 'Enter the email address on your account.';
  return validateNewPassword(password, confirmation, 'Use at least 8 characters for your new password.');
}

export function validateNewPassword(password: string, confirmation: string, lengthMessage = 'Use at least 8 characters for your new password.'): string | null {
  if (password.length < 8) return lengthMessage;
  if (password !== confirmation) return 'Your passwords don’t match.';
  return null;
}

export function validatePost(text: string, image: string): string | null {
  if (!text.trim()) return 'Write something before sharing your post.';
  if (image.trim() && !imageUriPattern.test(image.trim())) return 'Choose a photo from your gallery.';
  return null;
}

export function validateProfile(name: string, email: string, image: string, cover: string): string | null {
  if (!name.trim()) return 'Your name can’t be empty.';
  if (!email.trim()) return 'Email is required.';
  if (!emailPattern.test(email.trim())) return 'Enter a valid email address.';
  if (image.trim() && !imageUriPattern.test(image.trim())) return 'Choose a valid profile photo from your gallery.';
  if (cover.trim() && !imageUriPattern.test(cover.trim())) return 'Choose a valid cover photo from your gallery.';
  return null;
}

export function validateCommunity(name: string, description: string): string | null {
  return name.trim() && description.trim() ? null : 'Add a name and a short description.';
}

export function validateComment(text: string): string | null {
  return text.trim() ? null : 'Write a comment first.';
}
