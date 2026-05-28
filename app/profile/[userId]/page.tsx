"use client";

import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import PostCard from "@/components/PostCard";
import UserAvatar from "@/components/UserAvatar";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
  const params = useParams();
  const clerkId = params.userId as string;

  const user = useQuery(api.users.getByClerkId, { clerkId });
  const { results, status, loadMore } = usePaginatedQuery(
    api.posts.getByUser,
    user ? { userId: user._id } : "skip",
    { initialNumItems: 20 },
  );

  return (
    <AppShell>
      <div className="border-b border-[var(--border)] px-4 py-3 flex items-center gap-4">
        <Link href="/" className="text-[var(--text-muted)] hover:text-white">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-bold text-xl">Profile</h1>
      </div>

      {user && (
        <div className="p-4 border-b border-[var(--border)] flex items-center gap-4">
          <UserAvatar
            imageUrl={user.imageUrl}
            firstName={user.firstName}
            lastName={user.lastName}
            size={64}
          />
          <div>
            <p className="font-bold text-lg">
              {[user.firstName, user.lastName].filter(Boolean).join(" ") ||
                "Anonymous"}
            </p>
            <p className="text-[var(--text-muted)] text-sm">{user.email}</p>
          </div>
        </div>
      )}

      {results.map((post) => (
        <PostCard
          key={post._id}
          post={{
            ...post,
            likeCount: 0,
            commentCount: 0,
            viewerLiked: false,
            author: user ?? null,
            imageUrl: null,
          }}
        />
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
