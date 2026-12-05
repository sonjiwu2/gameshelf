const site = process.env.PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";

export function publicSiteUrl(path: string) {
  return `${site}${path}`;
}
