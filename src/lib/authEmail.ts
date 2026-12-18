// Supabase Auth needs an email address. Usernames are mapped to an internal address that never receives mail.
export const emailOf = (username: string) => `${username.trim().toLowerCase()}@${process.env.NEXT_PUBLIC_AUTH_EMAIL_DOMAIN ?? "players.nexset.app"}`;
