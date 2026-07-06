import type { Profile } from '../types';

function initials(profile: Profile): string {
  const source = profile.full_name || profile.email;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  return letters.toUpperCase() || '?';
}

/** A small circular initials badge for a member. */
export function Avatar({ profile, title }: { profile: Profile; title?: string }) {
  return (
    <span className="avatar" title={title ?? profile.full_name ?? profile.email}>
      {initials(profile)}
    </span>
  );
}
