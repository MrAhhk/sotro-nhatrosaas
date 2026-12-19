"use client";

import { useEffect, useState } from "react";
import { apiFetch, WS_URL } from "./api";

export interface RealtimeEvent {
  id: string;
  category: string;
  title: string;
  body: string;
  link_url?: string | null;
  created_at: string;
}

export function useRealtimeNotifications(enabled = true) {
  const [events, setEvents] = useState<RealtimeEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [latestToast, setLatestToast] = useState<RealtimeEvent | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    // If an explicit WebSocket backend URL is configured (e.g. local Rust Axum), use WS.
    if (WS_URL) {
      let ws: WebSocket | null = null;
      let timer: ReturnType<typeof setTimeout> | null = null;
      let unmounted = false;

      const connect = () => {
        try {
          ws = new WebSocket(`${WS_URL}/ws/notifications`);
          ws.onopen = () => setConnected(true);
          ws.onclose = () => {
            setConnected(false);
            if (!unmounted) timer = setTimeout(connect, 5000);
          };
          ws.onerror = () => setConnected(false);
          ws.onmessage = (msg) => {
            try {
              const evt: RealtimeEvent = JSON.parse(msg.data);
              setEvents((prev) => [evt, ...prev].slice(0, 20));
              setLatestToast(evt);
              setTimeout(() => setLatestToast((cur) => (cur?.id === evt.id ? null : cur)), 6000);
            } catch {
              // ignore
            }
          };
        } catch {
          setConnected(false);
        }
      };

      connect();
      return () => {
        unmounted = true;
        if (timer) clearTimeout(timer);
        ws?.close();
      };
    }

    // Same-origin Vercel mode: lightweight polling against Neon Postgres notifications
    let active = true;
    const poll = async () => {
      try {
        const list = await apiFetch<RealtimeEvent[]>("/api/notifications");
        if (!active) return;
        setConnected(true);
        setEvents(list);
      } catch {
        if (active) setConnected(false);
      }
    };
    poll();
    const interval = setInterval(poll, 20000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [enabled]);

  return { events, connected, latestToast, dismissToast: () => setLatestToast(null) };
}
