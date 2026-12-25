// NOTE: ad scripts (AdSense, Adsterra Social Bar) are injected into every
// public page's HTML by nginx (sub_filter before </body>), never into the
// dashboards. The floating "Sponsored" AdSense popup that used to be mounted
// here was removed on request.
export function GlobalAdScripts() {
  return null;
}
