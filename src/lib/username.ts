// Username rule shared by the forms; the database enforces the same rule with CHECK constraints.
export const USERNAME_PATTERN = /^[a-z0-9]{3,30}$/;

export const RESERVED_USERNAMES = [
  "admin", "auth", "api", "setup", "login", "signup", "register", "settings", "dashboard",
  "about", "help", "support", "terms", "privacy", "www", "app", "static", "assets", "public",
];

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Returns a message for the visitor when the username is not allowed, otherwise null. */
export function validateUsername(username: string): string | null {
  if (username.length < 3) return "username 至少需要 3 個字元";
  if (username.length > 30) return "username 最多 30 個字元";
  if (!USERNAME_PATTERN.test(username)) return "username 只能使用小寫英文字母與數字";
  if (RESERVED_USERNAMES.includes(username)) return "這個 username 是保留字，請換一個";
  return null;
}

/**
 * Accounts sign in with a username and password only. The auth system still needs an
 * email-shaped identifier, so every account gets this one; it never receives mail.
 * The domain is internal and must never change: existing accounts sign in with it.
 */
export function accountEmail(username: string): string {
  return `${username}@linkhub.local`;
}

export const PASSWORD_MIN_LENGTH = 8;

export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `密碼至少需要 ${PASSWORD_MIN_LENGTH} 個字元`;
  if (password.length > 72) return "密碼最多 72 個字元";
  return null;
}
