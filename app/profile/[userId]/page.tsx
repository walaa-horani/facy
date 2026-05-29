"use client";

import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import PostCard from "@/components/PostCard";
import UserAvatar from "@/components/UserAvatar";
import FollowButton from "@/components/FollowButton";
import { ArrowLeft, MoreHorizontal } from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
  const params = useParams();
  const clerkId = params.userId as string;

  const user = useQuery(api.users.getByClerkId, { clerkId });
  const currentUser = useQuery(api.users.getCurrentUser);
  const counts = useQuery(
    api.follows.counts,
    user ? { userId: user._id } : "skip",
  );

  const { results, status, loadMore } = usePaginatedQuery(
    api.posts.getByUser,
    user ? { userId: user._id } : "skip",
    { initialNumItems: 20 },
  );

  const isOwnProfile = currentUser?._id === user?._id;

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Anonymous";

  return (
    <AppShell>
      {/* Back nav */}
      <div className="border-b border-[var(--border)] px-4 py-3 flex items-center gap-4">
        <Link
          href="/"
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-bold text-xl">{displayName}</h1>
          <p className="text-xs text-[var(--text-muted)]">{results.length} posts</p>
        </div>
      </div>

      {user && (
        <>
          {/* Banner */}
          <div className="h-36 bg-gradient-to-br from-purple-900/70 via-purple-800/40 to-[var(--bg)] relative">
            <div className="absolute -bottom-10 left-4">
              <div className="ring-[3px] ring-[var(--bg)] rounded-full">
                <UserAvatar
                  imageUrl={user.imageUrl}
                  firstName={user.firstName}
                  lastName={user.lastName}
                  size={80}
                />
              </div>
            </div>
          </div>

          {/* Profile info */}
          <div className="px-4 pt-14 pb-5 border-b border-[var(--border)]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-bold text-xl leading-tight">{displayName}</h2>
                <p className="text-[var(--text-muted)] text-sm mt-0.5">{user.email}</p>
              </div>
              {!isOwnProfile && currentUser && (
                <div className="flex items-center gap-2">
                  <button className="w-9 h-9 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:border-white/30 transition-colors">
                    <MoreHorizontal size={18} />
                  </button>
                  <FollowButton userId={user._id} />
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="flex gap-6 mt-5 text-sm">
              <span className="flex gap-1.5">
                <span className="font-bold text-white">{results.length}</span>
                <span className="text-[var(--text-muted)]">Posts</span>
              </span>
              <span className="flex gap-1.5">
                <span className="font-bold text-white">{counts?.followers ?? 0}</span>
                <span className="text-[var(--text-muted)]">Followers</span>
              </span>
              <span className="flex gap-1.5">
                <span className="font-bold text-white">{counts?.following ?? 0}</span>
                <span className="text-[var(--text-muted)]">Following</span>
              </span>
            </div>
          </div>
        </>
      )}

      {/* Posts */}
      {results.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
      {status === "CanLoadMore" && (
        <button
          onClick={() => loadMore(20)}
          className="w-full p-4 text-purple-400 text-sm hover:bg-[var(--bg-hover)] transition-colors"
        >
          Load more
        </button>
      )}
    </AppShell>
  );
}
