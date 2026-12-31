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
  isShopHostMode: false,
  isShopRoute: false,
  host: "",
  shopHref: "/shop",
  shopHomePath: "/shop",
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
    pathname === "/invoice" ||
    pathname.startsWith("/invoice/") ||
    pathname === "/account" ||
    pathname.startsWith("/account/") ||
    pathname === "/login";

  const value = useMemo(() => {
    const isShopHostMode = isShopHost(host);
    const isShopMode = isShopHostMode || isShopRoute || hasShopQuery;
    const shopHomePath = isShopHostMode ? "/" : "/shop";
    const shopHref = isShopHostMode ? "/" : getShopHref(host, "/");
    const showcaseHref = getShowcaseHref(host, "/");

    return {
      isShopMode,
      isShopHostMode,
      isShopRoute,
      host,
      shopHref,
      shopHomePath,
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
