export const DEFAULT_AVATAR_URL = '/default-avatar.svg';

/**
 * Returns the user's custom avatar URL, falling back to the standard
 * neutral default silhouette when none is set or a legacy DiceBear URL is stored.
 */
export const resolveAvatarUrl = (url) => {
  if (!url || typeof url !== 'string' || url.includes('api.dicebear.com')) {
    return DEFAULT_AVATAR_URL;
  }
  return url;
};
