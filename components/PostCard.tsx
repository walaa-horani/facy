"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Heart, MessageCircle, Bookmark } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { Id } from "@/convex/_generated/dataModel";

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

  const toggleLike = useMutation(api.likes.toggle);
  const toggleBookmark = useMutation(api.bookmarks.toggle);

  const authorName =
    [post.author?.firstName, post.author?.lastName].filter(Boolean).join(" ") ||
    "Anonymous";

  const timeAgo = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60_000) return `${Math.floor(diff / 1000)}s`;
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
    return `${Math.floor(diff / 86_400_000)}d`;
  };

  const handleLike = async () => {
    setLiked((v) => !v);
    setLikeCount((v) => (liked ? v - 1 : v + 1));
    await toggleLike({ targetId: post._id, targetType: "post" });
  };

  const handleBookmark = async () => {
    setBookmarked((v) => !v);
    await toggleBookmark({ postId: post._id });
  };

  return (
    <article className="p-4 border-b border-[var(--border)] hover:bg-[var(--bg-hover)]/30 transition-colors flex gap-3">
      <UserAvatar
        imageUrl={post.author?.imageUrl}
        firstName={post.author?.firstName}
        lastName={post.author?.lastName}
        size={40}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/profile/${post.author?.clerkId ?? ""}`}
            className="font-bold hover:underline truncate"
          >
            {authorName}
          </Link>
          <span className="text-[var(--text-muted)] text-sm">
            · {timeAgo(post._creationTime)}
          </span>
        </div>
        <Link href={`/post/${post._id}`}>
          <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {post.text}
          </p>
          {post.imageUrl && (
            <img
              src={post.imageUrl}
              alt="post image"
              className="mt-3 rounded-2xl max-h-96 w-full object-cover"
            />
          )}
        </Link>
        <div className="flex items-center gap-6 mt-3 text-[var(--text-muted)]">
          <Link
            href={`/post/${post._id}`}
            className="flex items-center gap-1.5 hover:text-purple-400 transition-colors text-sm"
          >
            <MessageCircle size={18} />
            <span>{post.commentCount}</span>
          </Link>
          <button
            onClick={() => void handleLike()}
            className={`flex items-center gap-1.5 transition-colors text-sm hover:text-pink-500 ${
              liked ? "text-pink-500" : ""
            }`}
          >
            <Heart size={18} fill={liked ? "currentColor" : "none"} />
            <span>{likeCount}</span>
          </button>
          <button
            onClick={() => void handleBookmark()}
            className={`flex items-center gap-1.5 transition-colors text-sm hover:text-purple-400 ${
              bookmarked ? "text-purple-400" : ""
            }`}
          >
            <Bookmark size={18} fill={bookmarked ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
    </article>
  );
}
