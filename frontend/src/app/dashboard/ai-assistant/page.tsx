"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAssistant } from "@/lib/assistant-context";

/**
 * Legacy route /dashboard/ai-assistant redirects cleanly to /dashboard
 * and opens the Persistent Right Side-Panel so no bookmarked link ever breaks.
 */
export default function LegacyAiAssistantRedirect() {
  const router = useRouter();
  const { openPanel } = useAssistant();

  useEffect(() => {
    openPanel();
    router.replace("/dashboard");
  }, [openPanel, router]);

  return null;
}
