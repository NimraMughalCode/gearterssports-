/**
 * Centralized Storefront & Subdomain Configuration
 *
 * Separate Shop domains (app.gearterssports.com, shop.gearterssports.com)
 * and /shop route are kept strictly isolated from the main B2B website (www.gearterssports.com).
 */

export const USE_SHOP_SUBDOMAIN =
  process.env.NEXT_PUBLIC_USE_SHOP_SUBDOMAIN === "true";

export const SHOP_DOMAIN = (
  process.env.NEXT_PUBLIC_SHOP_DOMAIN || "app.gearterssports.com"
)
  .trim()
  .toLowerCase();

export const SHOP_DOMAINS = Array.from(
  new Set(
    (
      process.env.NEXT_PUBLIC_SHOP_DOMAINS ||
      `${SHOP_DOMAIN},shop.gearterssports.com`
    )
      .split(",")
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean)
  )
);

export const SHOWCASE_DOMAIN = (
  process.env.NEXT_PUBLIC_SHOWCASE_DOMAIN || "www.gearterssports.com"
)
  .trim()
  .toLowerCase();

export const SHOP_URL = (
  process.env.NEXT_PUBLIC_SHOP_URL || `https://${SHOP_DOMAIN}`
).replace(/\/+$/, "");

export const SHOWCASE_URL = (
  process.env.NEXT_PUBLIC_SHOWCASE_URL || `https://${SHOWCASE_DOMAIN}`
).replace(/\/+$/, "");

export function getPublicAccountUrl() {
  return USE_SHOP_SUBDOMAIN
    ? `${SHOP_URL}/account`
    : `${SHOWCASE_URL}/account`;
}

export const LOCAL_SHOP_PORTS = (
  process.env.NEXT_PUBLIC_LOCAL_SHOP_PORTS || "30001,3001"
)
  .split(",")
  .map((p) => p.trim())
  .filter(Boolean);

export const PRIMARY_LOCAL_SHOP_PORT = LOCAL_SHOP_PORTS[0] || "30001";

/**
 * Checks whether a host string (e.g. "app.gearterssports.com",
 * "shop.gearterssports.com", or "localhost:30001") belongs to the Shop host.
 */
export function isShopHost(host) {
  if (!host) return false;
  const normalized = String(host).trim().toLowerCase();
  const [hostname, port] = normalized.split(":");

  if (SHOP_DOMAINS.includes(hostname) || SHOP_DOMAINS.includes(normalized)) {
    return true;
  }

  // Support local subdomain testing such as app.localhost:3000 or shop.localhost:3000
  for (const domain of SHOP_DOMAINS) {
    const prefix = domain.split(".")[0];
    if (
      prefix &&
      (hostname === `${prefix}.localhost` || hostname.startsWith(`${prefix}.`))
    ) {
      return true;
    }
  }

  // Support dedicated local shop ports (e.g. localhost:30001 or localhost:3001)
  if (
    (hostname === "localhost" || hostname === "127.0.0.1") &&
    port &&
    LOCAL_SHOP_PORTS.includes(port)
  ) {
    return true;
  }

  return false;
}

/**
 * Resolves the target URL for shop navigation within the Shop app itself.
 */
export function getShopHref(currentHost = "", path = "/") {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (isShopHost(currentHost)) {
    return cleanPath;
  }
  if (!USE_SHOP_SUBDOMAIN) {
    return cleanPath === "/" ? "/shop" : cleanPath;
  }
  return `${SHOP_URL}${cleanPath}`;
}

/**
 * Resolves the target URL back to the Main B2B Website (www.gearterssports.com).
 * When currently on a separate shop subdomain (app.* or shop.*) or local shop port,
 * returns the full URL back to the main site; otherwise returns a local path.
 */
export function getShowcaseHref(currentHost = "", path = "/") {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const normalized = String(currentHost || "").trim().toLowerCase();
  const [hostname, port] = normalized.split(":");

  if (isShopHost(currentHost)) {
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      if (port && LOCAL_SHOP_PORTS.includes(port)) {
        return `http://${hostname}:3000${cleanPath}`;
      }
      return `http://localhost:3000${cleanPath}`;
    }
    return `${SHOWCASE_URL}${cleanPath}`;
  }

  return cleanPath;
}

/**
 * Returns true if a product has a valid positive price and is marked purchasable.
 */
export function isProductShopReady(product) {
  if (!product) return false;
  const priceNum = Number(product.price);
  return (
    Number.isFinite(priceNum) &&
    priceNum > 0 &&
    product.is_purchasable !== false
  );
}

/**
 * Formats USD price consistently across cards, drawer, and product detail views.
 */
export function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return "";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}
