export const PLATFORMS = ["homepage", "linkedin", "brunch"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABEL: Record<Platform, string> = {
  homepage: "홈페이지",
  linkedin: "LinkedIn",
  brunch: "브런치",
};

export function isPlatform(v: string): v is Platform {
  return (PLATFORMS as readonly string[]).includes(v);
}
