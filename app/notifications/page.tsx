"use client";

import { useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "next/navigation";
import { RedirectToSignIn, useUser } from "@clerk/nextjs";
import AppShell from "@/components/AppShell";
import UserAvatar from "@/components/UserAvatar";
import { Id } from "@/convex/_generated/dataModel";

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return `${Math.floor(diff / 1000)}s`;
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return `${Math.floor(diff / 86_400_000)}d`;
}

function notificationText(type: string, actorName: string): string {
  switch (type) {
    case "like_post":       return `${actorName} liked your post`;
    case "like_comment":    return `${actorName} liked your comment`;
    case "comment_on_post": return `${actorName} commented on your post`;
    case "reply_to_comment":return `${actorName} replied to your comment`;
    case "new_follower":    return `${actorName} started following you`;
    default:                return `${actorName} interacted with your content`;
  }
}

export default function NotificationsPage() {
  const { isSignedIn, isLoaded } = useUser();
  const notifications = useQuery(api.notifications.listForViewer);
  const markAllRead = useMutation(api.notifications.markAllRead);
  const markRead = useMutation(api.notifications.markRead);
  const router = useRouter();

  useEffect(() => {
    void markAllRead();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoaded && !isSignedIn) return <RedirectToSignIn />;

  return (
    <AppShell>
      <div className="border-b border-[var(--border)] px-4 py-3">
        <h1 className="font-bold text-xl">Notifications</h1>
      </div>

      {notifications === undefined ? (
        <div className="p-8 flex justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="p-8 text-[var(--text-muted)] text-center">
          No notifications yet. They will appear here when someone interacts with your content.
        </div>
      ) : (
        <div className="p-3 space-y-2">
          {notifications.map((n) => {
            const actorName =
              [n.actor?.firstName, n.actor?.lastName].filter(Boolean).join(" ") ||
              "Someone";
            const handleClick = async () => {
              if (!n.read) {
                await markRead({ notificationId: n._id as Id<"notifications"> });
              }
              if (n.postId) router.push(`/post/${n.postId}`);
            };
            return (
              <button
                key={n._id}
                onClick={() => void handleClick()}
                className={`w-full flex items-center gap-3 px-4 py-4 rounded-2xl text-left hover:bg-[var(--bg-hover)] transition-colors ${
                  !n.read ? "bg-purple-500/8 border border-purple-500/10" : "border border-transparent"
                }`}
              >
                <div className="relative flex-shrink-0">
                  <UserAvatar
                    imageUrl={n.actor?.imageUrl}
                    firstName={n.actor?.firstName}
                    lastName={n.actor?.lastName}
                    size={40}
                  />
                  {!n.read && (
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-pink-500 border-2 border-[var(--bg)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] leading-snug">
                    {notificationText(n.type, actorName)}
                  </p>
                  <span className="text-xs text-[var(--text-muted)] mt-0.5 block">
                    {timeAgo(n._creationTime)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
