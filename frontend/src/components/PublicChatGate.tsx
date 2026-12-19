"use client";

import { usePathname } from "next/navigation";
import { ChatWidget } from "./ChatWidget";

/**
 * Only render the floating public helper on non-dashboard routes.
 * Inside /dashboard/*, the unified Persistent Right Side-Panel handles all queries.
 */
export function PublicChatGate() {
  const pathname = usePathname();
  if (pathname?.startsWith("/dashboard") || pathname?.startsWith("/admin")) {
    return null;
  }
  return <ChatWidget />;
}
