"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useUser, useClerk } from "@clerk/nextjs";
import { MoreHorizontal, User, Settings, LogOut } from "lucide-react";
import UserAvatar from "./UserAvatar";

export default function AccountMenu() {
  const { user, isLoaded } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!isLoaded || !user) {
    // Skeleton while Clerk loads
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-xl">
        <div className="w-10 h-10 rounded-full bg-white/5 animate-pulse" />
        <div className="flex-1 space-y-1.5">
          <div className="h-3 w-20 rounded bg-white/5 animate-pulse" />
          <div className="h-2.5 w-14 rounded bg-white/5 animate-pulse" />
        </div>
      </div>
    );
  }

  const name = user.fullName || user.firstName || "Account";
  const handle =
    user.username ||
    user.primaryEmailAddress?.emailAddress.split("@")[0] ||
    "user";

  return (
    <div ref={rootRef} className="relative">
      {/* Dropdown */}
      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl p-[1px] bg-gradient-to-br from-white/20 via-transparent to-[#842bd2]/50">
          <div className="rounded-2xl bg-[#130d28]/95 backdrop-blur-[20px] p-1.5 shadow-xl shadow-black/40">
            <Link
              href={`/profile/${user.id}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[var(--text-muted)] hover:bg-white/5 hover:text-white transition-colors"
            >
              <User size={18} />
              <span className="text-[14px] font-medium">View profile</span>
            </Link>
            <button
              onClick={() => {
                setOpen(false);
                openUserProfile();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[var(--text-muted)] hover:bg-white/5 hover:text-white transition-colors text-left"
            >
              <Settings size={18} />
              <span className="text-[14px] font-medium">Manage account</span>
            </button>
            <div className="my-1 h-px bg-white/[0.06]" />
            <button
              onClick={() => {
                setOpen(false);
                signOut();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[var(--text-muted)] hover:bg-pink-500/10 hover:text-pink-400 transition-colors text-left"
            >
              <LogOut size={18} />
              <span className="text-[14px] font-medium">Sign out</span>
            </button>
          </div>
        </div>
      )}

      {/* Trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
          open ? "bg-white/5" : "hover:bg-white/5"
        }`}
      >
        <UserAvatar
          imageUrl={user.imageUrl}
          firstName={user.firstName}
          lastName={user.lastName}
          size={40}
        />
        <div className="flex-1 min-w-0 text-left">
          <p className="text-[14px] font-semibold text-white truncate leading-tight">
            {name}
          </p>
          <p className="text-[13px] text-[var(--text-muted)] truncate leading-tight">
            @{handle}
          </p>
        </div>
        <MoreHorizontal
          size={18}
          className="text-[var(--text-muted)] flex-shrink-0"
        />
      </button>
    </div>
  );
}
