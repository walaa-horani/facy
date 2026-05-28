"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import PostCard from "@/components/PostCard";
import CommentThread from "@/components/CommentThread";
import { Id } from "@/convex/_generated/dataModel";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ThreadPage() {
  const params = useParams();
  const postId = params.postId as Id<"posts">;

  const post = useQuery(api.posts.getById, { postId });
  const comments = useQuery(api.comments.listByPost, { postId });

  return (
    <AppShell>
      <div className="border-b border-[var(--border)] px-4 py-3 flex items-center gap-4">
        <Link
          href="/"
          className="text-[var(--text-muted)] hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-bold text-xl">Post</h1>
      </div>

      {post === undefined ? (
        <div className="p-8 flex justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
        </div>
      ) : post === null ? (
        <div className="p-8 text-[var(--text-muted)] text-center">
          Post not found.
        </div>
      ) : (
        <>
          <PostCard post={post} />
          <CommentThread postId={postId} comments={comments ?? []} />
        </>
      )}
    </AppShell>
  );
}
