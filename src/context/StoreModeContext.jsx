"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  getShopHref,
  getShowcaseHref,
  isShopHost,
} from "@/app/utils/storeConfig";

const StoreModeContext = createContext({
  isShopMode: false,
  isShopRoute: false,
  host: "",
  shopHref: "/",
  showcaseHref: "/",
  isHydrated: false,
});

export function StoreModeProvider({ children }) {
  const pathname = usePathname() || "";
  const [host, setHost] = useState("");
  const [hasShopQuery, setHasShopQuery] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setHost(window.location.host || "");
    const params = new URLSearchParams(window.location.search);
    setHasShopQuery(params.get("shop") === "1" || params.get("mode") === "shop");
    setIsHydrated(true);
  }, [pathname]);

  const isShopRoute =
    pathname === "/shop" ||
    pathname.startsWith("/shop/") ||
    pathname === "/checkout" ||
    pathname.startsWith("/checkout/") ||
    pathname === "/account" ||
    pathname.startsWith("/account/") ||
    pathname === "/login";

  const value = useMemo(() => {
    const hostIsShop = isShopHost(host);
    const isShopMode = hostIsShop || isShopRoute || hasShopQuery;
    const shopHref = hostIsShop ? "/" : getShopHref(host, "/");
    const showcaseHref = getShowcaseHref(host, "/");

    return {
      isShopMode,
      isShopRoute,
      host,
      shopHref,
      showcaseHref,
      isHydrated,
    };
  }, [host, isShopRoute, hasShopQuery, isHydrated]);

  return (
    <StoreModeContext.Provider value={value}>
      {children}
    </StoreModeContext.Provider>
  );
}

export function useStoreMode() {
  return useContext(StoreModeContext);
}
