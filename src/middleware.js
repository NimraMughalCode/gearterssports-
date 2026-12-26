import { NextResponse } from "next/server";
import { isShopHost } from "./app/utils/storeConfig";

export function middleware(request) {
  const host = request.headers.get("host") || "";
  const response = NextResponse.next();

  // Prevent duplicate SEO indexing when served from the Ready-to-Buy shop subdomain/port
  if (isShopHost(host)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
