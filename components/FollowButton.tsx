"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

interface Props {
  userId: Id<"users">;
}

export default function FollowButton({ userId }: Props) {
  const isFollowing = useQuery(api.follows.isFollowing, { followingId: userId });

  const toggle = useMutation(api.follows.toggle).withOptimisticUpdate(
    (localStore, args) => {
      const current = localStore.getQuery(api.follows.isFollowing, {
        followingId: args.followingId,
      });
      if (current !== undefined) {
        localStore.setQuery(
          api.follows.isFollowing,
          { followingId: args.followingId },
          !current,
        );
      }
    },
  );

  if (isFollowing === undefined) {
    return (
      <div className="w-24 h-8 rounded-full bg-[var(--bg-hover)] animate-pulse" />
    );
  }

  return (
    <button
      onClick={() => void toggle({ followingId: userId })}
      className={
        isFollowing
          ? "px-4 py-1.5 rounded-xl border border-[var(--border)] text-sm font-bold transition-colors hover:border-red-500 hover:text-red-400 group"
          : "px-4 py-1.5 rounded-xl border border-[#842bd2] text-[#b76dff] text-sm font-semibold hover:bg-[#842bd2]/10 transition-colors"
      }
    >
      {isFollowing ? (
        <>
          <span className="group-hover:hidden">Following</span>
          <span className="hidden group-hover:inline">Unfollow</span>
        </>
      ) : (
        "Follow"
      )}
    </button>
  );
}
