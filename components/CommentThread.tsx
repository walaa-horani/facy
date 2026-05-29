"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Heart, Sparkles } from "lucide-react";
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

function SuggestionPicker({
  suggestions,
  loading,
  onPick,
}: {
  suggestions: string[];
  loading: boolean;
  onPick: (s: string) => void;
}) {
  if (!loading && suggestions.length === 0) return null;

  return (
    <div className="mt-2 rounded-xl border border-purple-500/30 bg-[var(--bg-card)] p-3 space-y-2">
      <div className="flex items-center gap-1.5 text-xs text-purple-400 font-semibold">
        <Sparkles size={12} />
        facy suggestions
      </div>
      {loading ? (
        <div className="flex gap-1.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-8 flex-1 rounded-full bg-[var(--border)] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={() => onPick(s)}
              className="text-left text-sm px-3 py-2 rounded-xl border border-[var(--border)] hover:border-purple-500/60 hover:bg-purple-500/10 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function useCommentInput(postId: Id<"posts">) {
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const fetchedRef = useRef(false);
  const getSuggestions = useAction(api.ai.getSuggestions);

  const handleChange = async (value: string) => {
    setText(value);

    if (value.includes("@facy") && !fetchedRef.current) {
      fetchedRef.current = true;
      setLoadingSuggestions(true);
      setSuggestions([]);
      const results = await getSuggestions({ postId });
      setLoadingSuggestions(false);
      setSuggestions(results);
    }

    if (!value.includes("@facy")) {
      fetchedRef.current = false;
      setSuggestions([]);
      setLoadingSuggestions(false);
    }
  };

  const pickSuggestion = (s: string) => {
    setText(s);
    setSuggestions([]);
    fetchedRef.current = false;
  };

  const reset = () => {
    setText("");
    setSuggestions([]);
    fetchedRef.current = false;
    setLoadingSuggestions(false);
  };

  return { text, handleChange, suggestions, loadingSuggestions, pickSuggestion, reset };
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
  const [showReply, setShowReply] = useState(false);
  const isPending = useRef(false);

  // Sync from server once mutation settles (picks up other users' likes too)
  useEffect(() => {
    if (!isPending.current) {
      setLiked(comment.viewerLiked);
      setLikeCount(comment.likeCount);
    }
  }, [comment.viewerLiked, comment.likeCount]);

  // withOptimisticUpdate keeps comments.listByPost in the Convex local store
  // up-to-date instantly, with automatic rollback on failure.
  const toggleLike = useMutation(api.likes.toggle).withOptimisticUpdate(
    (localStore, { targetId, targetType }) => {
      if (targetType !== "comment") return;
      const commentId = targetId as Id<"comments">;

      const cached = localStore.getQuery(api.comments.listByPost, { postId });
      if (cached !== undefined) {
        localStore.setQuery(
          api.comments.listByPost,
          { postId },
          cached.map((c) => {
            if (c._id !== commentId) return c;
            return {
              ...c,
              likeCount: c.viewerLiked ? c.likeCount - 1 : c.likeCount + 1,
              viewerLiked: !c.viewerLiked,
            };
          }),
        );
      }
    },
  );

  const createComment = useMutation(api.comments.create);
  const input = useCommentInput(postId);

  const authorName =
    [comment.author?.firstName, comment.author?.lastName]
      .filter(Boolean)
      .join(" ") || "Anonymous";

  const handleLike = async () => {
    if (isPending.current) return;
    isPending.current = true;
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked((v) => !v);
    setLikeCount((v) => (liked ? v - 1 : v + 1));
    try {
      await toggleLike({ targetId: comment._id, targetType: "comment" });
    } catch {
      setLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      isPending.current = false;
    }
  };

  const handleReply = async () => {
    if (!input.text.trim()) return;
    await createComment({
      postId,
      text: input.text.trim(),
      parentCommentId: comment._id,
    });
    input.reset();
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
          <div className="mt-2">
            <div className="flex gap-2">
              <input
                value={input.text}
                onChange={(e) => void input.handleChange(e.target.value)}
                placeholder="Reply… (type @facy for AI suggestions)"
                className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-full px-4 py-1.5 text-sm outline-none focus:border-purple-500"
                onKeyDown={(e) => e.key === "Enter" && void handleReply()}
              />
              <button
                onClick={() => void handleReply()}
                disabled={!input.text.trim()}
                className="gradient-bg text-white px-3 py-1.5 rounded-full text-sm font-bold disabled:opacity-50"
              >
                Reply
              </button>
            </div>
            <SuggestionPicker
              suggestions={input.suggestions}
              loading={input.loadingSuggestions}
              onPick={input.pickSuggestion}
            />
          </div>
        )}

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
  const createComment = useMutation(api.comments.create);
  const input = useCommentInput(postId);

  const topLevel = comments.filter((c) => !c.parentCommentId);

  const handleSubmit = async () => {
    if (!input.text.trim()) return;
    await createComment({ postId, text: input.text.trim() });
    input.reset();
  };

  return (
    <div>
      {isSignedIn && (
        <div className="p-4 border-b border-[var(--border)]">
          <input
            value={input.text}
            onChange={(e) => void input.handleChange(e.target.value)}
            placeholder="Post your reply… (type @facy for AI suggestions)"
            className="w-full bg-transparent outline-none text-[15px] placeholder-[var(--text-muted)]"
            onKeyDown={(e) => e.key === "Enter" && !input.suggestions.length && void handleSubmit()}
          />
          <SuggestionPicker
            suggestions={input.suggestions}
            loading={input.loadingSuggestions}
            onPick={input.pickSuggestion}
          />
          <div className="flex justify-end mt-2">
            <button
              onClick={() => void handleSubmit()}
              disabled={!input.text.trim()}
              className="gradient-bg text-white px-4 py-1.5 rounded-full text-sm font-bold disabled:opacity-50"
            >
              Reply
            </button>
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
