/**
 * Centralized Storefront & Subdomain Configuration
 *
 * Change NEXT_PUBLIC_SHOP_DOMAIN / NEXT_PUBLIC_SHOP_URL / NEXT_PUBLIC_LOCAL_SHOP_PORTS
 * in your environment variables (or update the fallback defaults below once) to switch
 * between B2B OEM Showcase (gearterssports.com) and Ready-to-Buy Shop (app.gearterssports.com).
 */

export const USE_SHOP_SUBDOMAIN =
  process.env.NEXT_PUBLIC_USE_SHOP_SUBDOMAIN === "true";

export const SHOP_DOMAIN = (
  process.env.NEXT_PUBLIC_SHOP_DOMAIN || "app.gearterssports.com"
)
  .trim()
  .toLowerCase();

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
 * Checks whether a host string (e.g. "app.gearterssports.com" or "localhost:30001")
 * belongs to the Ready-to-Buy Shop mode.
 */
export function isShopHost(host) {
  if (!host) return false;
  const normalized = String(host).trim().toLowerCase();
  const [hostname, port] = normalized.split(":");

  if (hostname === SHOP_DOMAIN || normalized === SHOP_DOMAIN) {
    return true;
  }

  // Support local subdomain testing such as app.localhost:3000
  const shopSubdomainPrefix = SHOP_DOMAIN.split(".")[0];
  if (
    shopSubdomainPrefix &&
    (hostname === `${shopSubdomainPrefix}.localhost` ||
      hostname.startsWith(`${shopSubdomainPrefix}.`))
  ) {
    return true;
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
 * Resolves the target URL for the "Shop Now" button.
 * While NEXT_PUBLIC_USE_SHOP_SUBDOMAIN is false (default), routes cleanly to /shop
 * on both localhost and production. When enabled later, routes to app.gearterssports.com.
 */
export function getShopHref(currentHost = "", path = "/") {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const normalized = String(currentHost || "").trim().toLowerCase();
  const [hostname] = normalized.split(":");

  if (
    !USE_SHOP_SUBDOMAIN ||
    !normalized ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  ) {
    return cleanPath === "/" ? "/shop" : cleanPath;
  }

  return `${SHOP_URL}${cleanPath}`;
}

/**
 * Resolves the target URL back to the B2B OEM Showcase site.
 */
export function getShowcaseHref(currentHost = "", path = "/") {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const normalized = String(currentHost || "").trim().toLowerCase();
  const [hostname, port] = normalized.split(":");

  if (
    !USE_SHOP_SUBDOMAIN ||
    !normalized ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  ) {
    if (port && LOCAL_SHOP_PORTS.includes(port)) {
      return `http://${hostname}:3000${cleanPath}`;
    }
    return cleanPath;
  }

  return `${SHOWCASE_URL}${cleanPath}`;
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
