"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Heart } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import UserAvatar from "./UserAvatar";
import { Id } from "@/convex/_generated/dataModel";

interface Comment {
  _id: Id<"comments">;
  text: string;
  postId: Id<"posts">;
  parentCommentId?: Id<"comments">;
  likeCount: number;
  viewerLiked: boolean;
  author: {
    firstName?: string | null;
    lastName?: string | null;
    imageUrl?: string | null;
  } | null;
  _creationTime: number;
}

interface CommentThreadProps {
  postId: Id<"posts">;
  comments: Comment[];
}

function CommentItem({
  comment,
  replies,
  postId,
  allComments,
}: {
  comment: Comment;
  replies: Comment[];
  postId: Id<"posts">;
  allComments: Comment[];
}) {
  const [liked, setLiked] = useState(comment.viewerLiked);
  const [likeCount, setLikeCount] = useState(comment.likeCount);
  const [replyText, setReplyText] = useState("");
  const [showReply, setShowReply] = useState(false);

  const toggleLike = useMutation(api.likes.toggle);
  const createComment = useMutation(api.comments.create);
  const triggerFacyReply = useMutation(api.ai.triggerFacyReply);

  const authorName =
    [comment.author?.firstName, comment.author?.lastName]
      .filter(Boolean)
      .join(" ") || "Anonymous";

  const handleLike = async () => {
    setLiked((v) => !v);
    setLikeCount((v) => (liked ? v - 1 : v + 1));
    await toggleLike({ targetId: comment._id, targetType: "comment" });
  };

  const handleReply = async () => {
    if (!replyText.trim()) return;
    await createComment({
      postId,
      text: replyText.trim(),
      parentCommentId: comment._id,
    });
    if (replyText.includes("@facy")) {
      await triggerFacyReply({ postId });
    }
    setReplyText("");
    setShowReply(false);
  };

  return (
    <div className="flex gap-3 py-3">
      <UserAvatar
        imageUrl={comment.author?.imageUrl}
        firstName={comment.author?.firstName}
        lastName={comment.author?.lastName}
        size={36}
      />
      <div className="flex-1 min-w-0">
        <span className="font-bold text-sm">{authorName}</span>
        <p className="text-[15px] leading-relaxed mt-0.5 whitespace-pre-wrap break-words">
          {comment.text}
        </p>
        <div className="flex items-center gap-4 mt-2 text-[var(--text-muted)]">
          <button
            onClick={() => setShowReply((v) => !v)}
            className="text-xs hover:text-purple-400 transition-colors"
          >
            Reply
          </button>
          <button
            onClick={() => void handleLike()}
            className={`flex items-center gap-1 text-xs hover:text-pink-500 transition-colors ${liked ? "text-pink-500" : ""}`}
          >
            <Heart size={14} fill={liked ? "currentColor" : "none"} />
            {likeCount > 0 && <span>{likeCount}</span>}
          </button>
        </div>

        {showReply && (
          <div className="mt-2 flex gap-2">
            <input
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Reply… (type @facy for AI)"
              className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-full px-4 py-1.5 text-sm outline-none focus:border-purple-500"
              onKeyDown={(e) => e.key === "Enter" && void handleReply()}
            />
            <button
              onClick={() => void handleReply()}
              disabled={!replyText.trim()}
              className="gradient-bg text-white px-3 py-1.5 rounded-full text-sm font-bold disabled:opacity-50"
            >
              Reply
            </button>
          </div>
        )}

        {/* Nested replies */}
        {replies.length > 0 && (
          <div className="mt-2 ml-4 border-l border-[var(--border)] pl-4 space-y-2">
            {replies.map((reply) => (
              <CommentItem
                key={reply._id}
                comment={reply}
                replies={allComments.filter(
                  (c) => c.parentCommentId === reply._id,
                )}
                postId={postId}
                allComments={allComments}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CommentThread({ postId, comments }: CommentThreadProps) {
  const { isSignedIn } = useUser();
  const [text, setText] = useState("");
  const createComment = useMutation(api.comments.create);
  const triggerFacyReply = useMutation(api.ai.triggerFacyReply);

  const topLevel = comments.filter((c) => !c.parentCommentId);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    await createComment({ postId, text: text.trim() });
    if (text.includes("@facy")) {
      await triggerFacyReply({ postId });
    }
    setText("");
  };

  return (
    <div>
      {isSignedIn && (
        <div className="p-4 border-b border-[var(--border)] flex gap-3">
          <div className="flex-1">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Post your reply… (type @facy for AI)"
              className="w-full bg-transparent outline-none text-[15px] placeholder-[var(--text-muted)]"
              onKeyDown={(e) => e.key === "Enter" && void handleSubmit()}
            />
            <div className="flex justify-end mt-2">
              <button
                onClick={() => void handleSubmit()}
                disabled={!text.trim()}
                className="gradient-bg text-white px-4 py-1.5 rounded-full text-sm font-bold disabled:opacity-50"
              >
                Reply
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="divide-y divide-[var(--border)]">
        {topLevel.map((comment) => (
          <div key={comment._id} className="px-4">
            <CommentItem
              comment={comment}
              replies={comments.filter(
                (c) => c.parentCommentId === comment._id,
              )}
              postId={postId}
              allComments={comments}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
