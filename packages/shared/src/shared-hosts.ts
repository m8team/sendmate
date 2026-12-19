/**
 * Hosting suffixes shared by many unrelated sites: free static hosts, app platforms and country
 * second-level domains. A site block on one of these covers every site under it (all of github.io,
 * every .co.uk shop), so the API refuses it unless the request repeats the suffix as confirmation.
 *
 * A short fixed list of the common ones, not the public suffix list: a block on a suffix missing here
 * goes through without the extra step.
 */
export const SHARED_HOSTING_SUFFIXES: readonly string[] = [
  // Static and app hosting
  "github.io",
  "gitlab.io",
  "pages.dev",
  "workers.dev",
  "netlify.app",
  "vercel.app",
  "web.app",
  "firebaseapp.com",
  "herokuapp.com",
  "onrender.com",
  "fly.dev",
  "glitch.me",
  "replit.app",
  "surge.sh",
  "azurewebsites.net",
  "azurestaticapps.net",
  "cloudfront.net",
  "amazonaws.com",
  "appspot.com",
  "ngrok.io",
  "ngrok-free.app",
  "trycloudflare.com",
  // Site builders
  "blogspot.com",
  "wordpress.com",
  "wixsite.com",
  "squarespace.com",
  "webflow.io",
  "carrd.co",
  "framer.website",
  "neocities.org",
  // Country second-level domains
  "co.uk",
  "org.uk",
  "ac.uk",
  "com.au",
  "net.au",
  "org.au",
  "co.nz",
  "co.jp",
  "co.za",
  "co.in",
  "com.br",
  "com.mx",
  "com.cn",
];

const SHARED = new Set(SHARED_HOSTING_SUFFIXES);

/** True when a site block on `site` (a bare hostname) would cover a whole shared hosting suffix. */
export const sharedHostingSuffix = (site: string) => SHARED.has(site.trim().toLowerCase().replace(/\.+$/, ""));
