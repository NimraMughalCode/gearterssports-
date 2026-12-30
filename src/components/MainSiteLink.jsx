"use client";

import React from "react";
import Link from "next/link";
import { useStoreMode } from "@/context/StoreModeContext";
import { getShowcaseHref } from "@/app/utils/storeConfig";

/**
 * Navigates back to the main Gearters Sports website (www.gearterssports.com).
 * When rendered on a separate shop subdomain (app.* or shop.*) or local shop port,
 * renders a full <a> back to the main website domain. Otherwise renders a Next <Link>.
 */
export default function MainSiteLink({ href = "/", children, ...props }) {
  const { isShopHostMode, host } = useStoreMode();

  if (isShopHostMode) {
    return (
      <a href={getShowcaseHref(host, href)} {...props}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} {...props}>
      {children}
    </Link>
  );
}
