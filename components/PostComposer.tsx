"use client";

import { useState, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { Image as ImageIcon, X, Sparkles } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { Id } from "@/convex/_generated/dataModel";

async function resizeImage(file: File, maxPx = 1200, quality = 0.82): Promise<Blob> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
  const canvas = new OffscreenCanvas(
    Math.round(img.width * scale),
    Math.round(img.height * scale),
  );
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type: "image/jpeg", quality });
}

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
        const resized = await resizeImage(imageFile);
        const uploadUrl = await generateUploadUrl();
        const res = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": "image/jpeg" },
          body: resized,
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
    <div className="p-6 my-6 border border-purple-500/30 rounded-2xl bg-transparent flex flex-col gap-4 shadow-[0_0_15px_rgba(124,58,237,0.05)]">
      <div className="flex gap-4">
        <UserAvatar
          imageUrl={user.imageUrl}
          firstName={user.firstName}
          lastName={user.lastName}
          size={48}
        />
        <div className="flex-1 relative">
          <textarea
            id="post-composer"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What's happening? Ask AI…"
            className="w-full bg-transparent text-white placeholder-[var(--text-muted)] resize-none outline-none text-[15px] min-h-[40px] pt-2 pr-8"
            maxLength={280}
          />
          {!text && (
            <Sparkles
              size={18}
              className="absolute right-0 top-2 text-[var(--accent-purple)] pointer-events-none"
            />
          )}
        </div>
      </div>
      <div className="flex-1">
        {imagePreview && (
          <div className="relative mt-2 inline-block ml-13">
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
        <div className="flex items-center justify-between mt-1 pt-2 pl-13">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-[var(--text-muted)] hover:text-white p-2 rounded-full transition-colors"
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
