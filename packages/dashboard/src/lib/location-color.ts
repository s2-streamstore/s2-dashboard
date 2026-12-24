const LOCATION_COLOR_CLASSES = [
  'text-[#7d6a1f] dark:text-[#c2b061]',
  'text-[#2f6e68] dark:text-[#6db3ab]',
  'text-[#6f5a82] dark:text-[#b09ac0]',
  'text-[#3f6787] dark:text-[#86a9c8]',
  'text-[#3c6f56] dark:text-[#7eb399]',
  'text-[#8a4754] dark:text-[#c38c96]',
  'text-[#87552c] dark:text-[#c9a083]',
  'text-[#52588a] dark:text-[#9b9fca]',
] as const;

const REGION_COLOR_INDEX: Record<string, number> = {
  'us-east-1': 0,
  'eu-north-1': 1,
  'us-west-2': 2,
  'eu-central-1': 3,
  'us-central1': 4,
  'us-east-2': 5,
  'eu-west-1': 6,
  'us-west-1': 7,
};

const PROVIDER_PREFIX =
  /^(?:aws|gcp|azure|cloudflare|oracle|alibaba|ibm|digitalocean)-/;

function hashRegion(region: string): number {
  let hash = 0;
  for (let index = 0; index < region.length; index += 1) {
    hash = (hash * 31 + region.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export function locationColorClass(
  location: string | null | undefined
): string {
  if (!location?.trim()) return 'text-muted-foreground';
  const normalized = location.trim().toLowerCase().replace(/[:_]/g, '-');
  const region = normalized.replace(PROVIDER_PREFIX, '');
  const index =
    REGION_COLOR_INDEX[region] ??
    hashRegion(region) % LOCATION_COLOR_CLASSES.length;
  return LOCATION_COLOR_CLASSES[index];
}
