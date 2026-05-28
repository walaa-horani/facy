"use client";

import { useState, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { Image as ImageIcon, X } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { Id } from "@/convex/_generated/dataModel";

export default function PostComposer() {
  const { user } = useUser();
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createPost = useMutation(api.posts.create);
  const generateUploadUrl = useMutation(api.posts.generateUploadUrl);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!text.trim() && !imageFile) return;
    setIsSubmitting(true);
    try {
      let imageId: Id<"_storage"> | undefined;
      if (imageFile) {
        const uploadUrl = await generateUploadUrl();
        const res = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": imageFile.type },
          body: imageFile,
        });
        const { storageId } = (await res.json()) as { storageId: string };
        imageId = storageId as Id<"_storage">;
      }
      await createPost({ text: text.trim(), imageId });
      setText("");
      setImageFile(null);
      setImagePreview(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="p-4 border-b border-[var(--border)] flex gap-3">
      <UserAvatar
        imageUrl={user.imageUrl}
        firstName={user.firstName}
        lastName={user.lastName}
        size={40}
      />
      <div className="flex-1">
        <textarea
          id="post-composer"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What's happening?"
          className="w-full bg-transparent text-white placeholder-[var(--text-muted)] resize-none outline-none text-lg min-h-[80px]"
          maxLength={280}
        />
        {imagePreview && (
          <div className="relative mt-2 inline-block">
            <img
              src={imagePreview}
              alt="preview"
              className="max-h-64 rounded-2xl object-cover"
            />
            <button
              onClick={() => {
                setImageFile(null);
                setImagePreview(null);
              }}
              className="absolute top-2 right-2 bg-black/60 rounded-full p-1 text-white hover:bg-black/80"
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="flex items-center justify-between mt-3 border-t border-[var(--border)] pt-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-purple-400 hover:bg-purple-400/10 p-2 rounded-full transition-colors"
          >
            <ImageIcon size={20} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
          />
          <div className="flex items-center gap-3">
            {text.length > 0 && (
              <span
                className={`text-sm ${text.length > 260 ? "text-red-400" : "text-[var(--text-muted)]"}`}
              >
                {280 - text.length}
              </span>
            )}
            <button
              onClick={() => void handleSubmit()}
              disabled={(!text.trim() && !imageFile) || isSubmitting}
              className="gradient-bg text-white px-5 py-2 rounded-full font-bold text-sm disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              {isSubmitting ? "Posting…" : "Post"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
