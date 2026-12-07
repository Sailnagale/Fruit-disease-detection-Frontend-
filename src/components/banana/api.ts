export const BANANA_API_URL =
  process.env.NEXT_PUBLIC_BANANA_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";

export function bananaApiUrl(path: string): string {
  const base = BANANA_API_URL.replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}
