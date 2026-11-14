"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  notificationClient,
  type NotificationItem,
} from "../lib/notifications/client";
import { useAuth } from "./useAuth";

export function useNotifications() {
  const { status, user, token } = useAuth();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStreamConnected, setIsStreamConnected] = useState(false);

  const eventSourceRef = useRef<EventSource | null>(null);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  // Fetch initial notifications
  const fetchNotifications = useCallback(async () => {
    if (status !== "authenticated" || !user) {
      setNotifications([]);
      setUnreadCount(0);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await notificationClient.listNotifications({
        limit: 20,
        bearerToken: token || undefined,
      });
      setNotifications(res.items || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err: any) {
      setError(err.message || "Failed to load notifications.");
    } finally {
      setIsLoading(false);
    }
  }, [status, user, token]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Connect to SSE stream
  useEffect(() => {
    if (status !== "authenticated" || !user) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      setIsStreamConnected(false);
      return;
    }

    let es: EventSource | null = null;
    try {
      es = notificationClient.createEventSource();
      eventSourceRef.current = es;

      es.onopen = () => {
        setIsStreamConnected(true);
      };

      es.onerror = () => {
        setIsStreamConnected(false);
      };

      // Handle 'connected' event
      es.addEventListener("connected", (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          if (typeof data.unreadCount === "number") {
            setUnreadCount(data.unreadCount);
          }
        } catch {
          // ignore
        }
      });

      // Handle 'notification' event
      es.addEventListener("notification", (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          const newNotif: NotificationItem = {
            id: data.id,
            userId: data.userId,
            title: data.title,
            message: data.message,
            notificationType: data.notificationType || "GENERAL",
            actionUrl: data.actionUrl,
            metadata: data.metadata,
            isRead: data.isRead ?? false,
            createdAt: data.createdAt || new Date().toISOString(),
          };

          setNotifications((prev) => [newNotif, ...prev.filter((n) => n.id !== newNotif.id)]);
          setUnreadCount((prev) => prev + 1);
        } catch {
          // ignore
        }
      });

      // Handle 'unread_count' event
      es.addEventListener("unread_count", (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          if (typeof data.unreadCount === "number") {
            setUnreadCount(data.unreadCount);
          }
        } catch {
          // ignore
        }
      });
    } catch {
      setIsStreamConnected(false);
    }

    return () => {
      if (es) {
        es.close();
      }
      if (eventSourceRef.current === es) {
        eventSourceRef.current = null;
      }
      setIsStreamConnected(false);
    };
  }, [status, user]);

  const markAsRead = useCallback(
    async (id: string) => {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        await notificationClient.markAsRead(id, token || undefined);
      } catch {
        // Rollback on failure
        fetchNotifications();
      }
    },
    [token, fetchNotifications]
  );

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    try {
      await notificationClient.markAllAsRead(token || undefined);
    } catch {
      fetchNotifications();
    }
  }, [token, fetchNotifications]);

  return {
    notifications,
    unreadCount,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    toggleDrawer,
    isLoading,
    error,
    isStreamConnected,
    markAsRead,
    markAllAsRead,
    refreshNotifications: fetchNotifications,
  };
}
