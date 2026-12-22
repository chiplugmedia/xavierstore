import React from 'react';
import { CLEAN_BASE_URL } from '../services/api';

/**
 * Resolves avatar image URLs across all supported formats:
 * 1. Base64 data URL (e.g. from KYC live camera selfie: "data:image/...")
 * 2. Blob URL ("blob:...")
 * 3. Full HTTP/HTTPS URLs ("https://...")
 * 4. Absolute paths ("/dashboard/assets/...", "/uploads/...", "/emma/...")
 * 5. Database filenames (e.g. "a1b2c3d4e5.jpg" saved in Hostinger profilephotos folder)
 * 6. Fallback default avatar ("/WhiteManBG.jfif")
 */
export function getAvatarUrl(
  img?: string | null,
  kycSelfie?: string | null,
  fallback = '/WhiteManBG.jfif'
): string {
  const candidate =
    img && img !== 'default.png' && img !== 'no-avatar.png'
      ? img
      : kycSelfie && kycSelfie !== 'default.png' && kycSelfie !== 'no-avatar.png'
      ? kycSelfie
      : null;

  if (!candidate || typeof candidate !== 'string' || candidate.trim() === '') {
    return fallback;
  }

  const trimmed = candidate.trim();

  // Base64 data URL or Blob URL
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('data:application/') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  // Already a full HTTP/HTTPS URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // Absolute paths
  if (trimmed.startsWith('/')) {
    // Uploaded files are served by the backend
    if (trimmed.startsWith('/dashboard/assets/')) {
      return `${CLEAN_BASE_URL}${trimmed}`;
    }
    return trimmed;
  }

  // Raw database filename (e.g. "9a8b7c6d5e.jpg") stored in the backend's profilephotos folder
  return `${CLEAN_BASE_URL}/dashboard/assets/img/profilephotos/${encodeURIComponent(trimmed)}`;
}

/**
 * Handles image loading errors gracefully with domain fallbacks before final fallback.
 */
export function handleAvatarError(
  e: React.SyntheticEvent<HTMLImageElement, Event>,
  fallback = '/WhiteManBG.jfif'
) {
  const target = e.currentTarget;
  const m = /\/dashboard\/assets\/img\/profilephotos\/([^/?#]+)$/.exec(target.src);
  if (m && target.src.startsWith(CLEAN_BASE_URL)) {
    // Older photos shipped with the website itself (/profilephotos/...)
    target.src = `/profilephotos/${m[1]}`;
  } else if (!target.src.endsWith(fallback)) {
    target.src = fallback;
  }
}
