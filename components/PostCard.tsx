"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Heart, MessageCircle, Bookmark, Share2, MoreHorizontal } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { Id } from "@/convex/_generated/dataModel";

function renderText(text: string) {
  return text.split(/(#\w+)/g).map((part, i) => {
    if (part.startsWith("#")) {
      return <span key={i} className="text-[#7c3aed]">{part}</span>;
    }
    return part;
  });
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return `${Math.floor(diff / 1000)}s`;
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return `${Math.floor(diff / 86_400_000)}d`;
}

interface PostCardProps {
  post: {
    _id: Id<"posts">;
    text: string;
    imageUrl?: string | null;
    likeCount: number;
    commentCount: number;
    viewerLiked: boolean;
    author: {
      firstName?: string | null;
      lastName?: string | null;
      imageUrl?: string | null;
      clerkId: string;
    } | null;
    _creationTime: number;
  };
  viewerBookmarked?: boolean;
}

export default function PostCard({ post, viewerBookmarked = false }: PostCardProps) {
  const [liked, setLiked] = useState(post.viewerLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [bookmarked, setBookmarked] = useState(viewerBookmarked);
  // Prevents server sync from overwriting in-flight optimistic state
  const isPending = useRef(false);

  // Sync authoritative server values once the mutation round-trip completes
  // (also picks up like count changes from other users in real time)
  useEffect(() => {
    if (!isPending.current) {
      setLiked(post.viewerLiked);
      setLikeCount(post.likeCount);
    }
  }, [post.viewerLiked, post.likeCount]);

  // withOptimisticUpdate keeps the Convex local store in sync so that
  // posts.getById (used on the detail page) reflects the change instantly,
  // and rolls back automatically if the mutation fails.
  const toggleLike = useMutation(api.likes.toggle).withOptimisticUpdate(
    (localStore, { targetId, targetType }) => {
      if (targetType !== "post") return;
      const postId = targetId as Id<"posts">;

      const cached = localStore.getQuery(api.posts.getById, { postId });
      if (cached != null) {
        localStore.setQuery(api.posts.getById, { postId }, {
          ...cached,
          likeCount: cached.viewerLiked ? cached.likeCount - 1 : cached.likeCount + 1,
          viewerLiked: !cached.viewerLiked,
        });
      }
    },
  );

  const toggleBookmark = useMutation(api.bookmarks.toggle);

  const authorName =
    [post.author?.firstName, post.author?.lastName].filter(Boolean).join(" ") ||
    "Anonymous";

  const handleLike = async () => {
    if (isPending.current) return;
    isPending.current = true;
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked((v) => !v);
    setLikeCount((v) => (liked ? v - 1 : v + 1));
    try {
      await toggleLike({ targetId: post._id, targetType: "post" });
    } catch {
      setLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      isPending.current = false;
    }
  };

  const handleBookmark = async () => {
    setBookmarked((v) => !v);
    await toggleBookmark({ postId: post._id });
  };

  return (
    <article className="py-6 px-2 sm:px-6 border-b border-white/10 hover:bg-[var(--bg-hover)]/30 transition-colors flex gap-4">
      <UserAvatar
        imageUrl={post.author?.imageUrl}
        firstName={post.author?.firstName}
        lastName={post.author?.lastName}
        size={48}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <Link
              href={`/profile/${post.author?.clerkId ?? ""}`}
              className="font-bold hover:underline truncate"
            >
              {authorName}
            </Link>
            <span className="text-[var(--text-muted)] text-sm flex-shrink-0">
              · {timeAgo(post._creationTime)}
            </span>
          </div>
          <button className="text-[var(--text-muted)] hover:text-white p-1 rounded-full hover:bg-white/5 transition-colors flex-shrink-0">
            <MoreHorizontal size={16} />
          </button>
        </div>
        <Link href={`/post/${post._id}`}>
          <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {renderText(post.text)}
          </p>
          {post.imageUrl && (
            <img
              src={post.imageUrl}
              alt="post image"
              className="mt-3 rounded-2xl max-h-96 w-full object-cover"
            />
          )}
        </Link>
        <div className="flex items-center justify-between w-full mt-5 pr-4 text-[var(--text-muted)]">
          <Link
            href={`/post/${post._id}`}
            className="flex items-center gap-2 hover:text-purple-400 transition-colors text-[15px]"
          >
            <MessageCircle size={17} />
            <span>Reply</span>
          </Link>
          <button
            onClick={() => void handleLike()}
            className={`flex items-center gap-1.5 transition-colors text-sm hover:text-pink-500 ${
              liked ? "text-pink-500" : ""
            }`}
          >
            <Heart size={17} fill={liked ? "currentColor" : "none"} />
            <span>{likeCount}</span>
          </button>
          <button
            onClick={() => void handleBookmark()}
            className={`flex items-center gap-1.5 transition-colors text-sm hover:text-purple-400 ${
              bookmarked ? "text-purple-400" : ""
            }`}
          >
            <Bookmark size={17} fill={bookmarked ? "currentColor" : "none"} />
          </button>
          <button className="flex items-center gap-2 hover:text-purple-400 transition-colors text-[15px]">
            <Share2 size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
