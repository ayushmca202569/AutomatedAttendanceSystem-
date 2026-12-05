
"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./Notifications.module.css";

type Notification = {
  id: string;
  type: "ATTENDANCE_SHORTAGE";
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/student/notifications", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load notifications.");
      }

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  async function markAsRead(notificationId: string) {
    try {
      const response = await fetch("/api/student/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ notificationId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notification.");
      }

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? {
                ...notification,
                isRead: true,
                readAt: new Date().toISOString(),
              }
            : notification
        )
      );

      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark notification as read."
      );
    }
  }

  if (loading) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loader} />
        <p>Loading notifications...</p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <a href="/student" className={styles.backLink}>
            ← Back to Dashboard
          </a>

          <h1>Notifications</h1>

          <p>
            Stay updated with your attendance alerts and important
            announcements.
          </p>
        </div>

        <div className={styles.unreadCard}>
          <span>Unread</span>
          <strong>{unreadCount}</strong>
        </div>
      </header>

      {error && (
        <div className={styles.errorBanner}>
          {error}
          <button onClick={() => void loadNotifications()}>
            Retry
          </button>
        </div>
      )}

      <section className={styles.notificationPanel}>
        <div className={styles.panelHeader}>
          <div>
            <h2>All Notifications</h2>
            <p>Your latest updates from AttendWise</p>
          </div>

          <button
            className={styles.refreshButton}
            onClick={() => void loadNotifications()}
          >
            Refresh
          </button>
        </div>

        {notifications.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>♧</div>
            <h3>No notifications yet</h3>
            <p>
              You will see attendance warnings and other important
              updates here.
            </p>
          </div>
        ) : (
          <div className={styles.notificationList}>
            {notifications.map((notification) => (
              <article
                key={notification.id}
                className={`${styles.notificationItem} ${
                  !notification.isRead ? styles.unread : ""
                }`}
              >
                <div className={styles.notificationIcon}>
                  !
                </div>

                <div className={styles.notificationContent}>
                  <div className={styles.notificationTitle}>
                    <h3>{notification.title}</h3>

                    {!notification.isRead && (
                      <span className={styles.newBadge}>NEW</span>
                    )}
                  </div>

                  <p>{notification.message}</p>

                  <span className={styles.date}>
                    {new Date(notification.createdAt).toLocaleString(
                      "en-IN",
                      {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }
                    )}
                  </span>

                  {!notification.isRead && (
                    <button
                      className={styles.markReadButton}
                      onClick={() => void markAsRead(notification.id)}
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
