import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Transform a Supabase Storage public URL into an optimized image URL
 * using Supabase Image Transformation (render/image endpoint).
 * Returns the original URL unchanged if it's not a Supabase storage URL.
 */
export function optimizeStorageImage(
  url: string | null | undefined,
  _options?: { width?: number; quality?: number; format?: "webp" | "avif" }
): string {
  if (!url) return "";
  // Return original URL — Supabase Image Transformation (/render/image/) 
  // is not available on Lovable Cloud
  return url;
}
