"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Bell,
  Bookmark,
  User,
  Sparkles,
  PenSquare,
} from "lucide-react";
import { useUser, UserButton } from "@clerk/nextjs";

const navItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/explore", icon: Search, label: "Explore" },
  { href: "/notifications", icon: Bell, label: "Notifications" },
  { href: "/bookmarks", icon: Bookmark, label: "Bookmarks" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useUser();
  const isPro = user?.publicMetadata?.plan === "pro";

  return (
    <div className="flex min-h-screen max-w-[1280px] mx-auto">
      {/* Left Sidebar */}
      <aside className="w-[72px] sticky top-0 h-screen flex flex-col items-center py-4 gap-2 border-r border-[var(--border)] flex-shrink-0">
        {/* Logo */}
        <Link href="/" className="mb-4">
          <div className="w-10 h-10 rounded-full gradient-bg flex items-center justify-center font-black text-white text-lg">
            f
          </div>
        </Link>

        {/* Nav icons */}
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            title={label}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] ${
              pathname === href ? "text-white" : "text-[var(--text-muted)]"
            }`}
          >
            <Icon size={24} />
          </Link>
        ))}

        {/* Profile */}
        <Link
          href={user ? `/profile/${user.id}` : "/sign-in"}
          title="Profile"
          className="w-12 h-12 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] text-[var(--text-muted)]"
        >
          <User size={24} />
        </Link>

        {/* facy AI (Pro) */}
        <Link
          href={isPro ? "/chat" : "/upgrade"}
          title={isPro ? "facy AI" : "Upgrade to Pro"}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] ${
            isPro ? "text-purple-400" : "text-[var(--text-muted)]"
          }`}
        >
          <Sparkles size={24} />
        </Link>

        <div className="mt-auto flex flex-col items-center gap-3">
          {/* Post button */}
          <button
            onClick={() => document.getElementById("post-composer")?.focus()}
            className="w-12 h-12 rounded-full gradient-bg flex items-center justify-center text-white hover:opacity-90 transition-opacity"
            title="Post"
          >
            <PenSquare size={20} />
          </button>

          <UserButton afterSignOutUrl="/sign-in" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 border-r border-[var(--border)]">
        {children}
      </main>

      {/* Right Panel */}
      <aside className="w-[320px] hidden lg:block flex-shrink-0 p-4">
        <div className="bg-[var(--bg-card)] rounded-2xl p-4">
          <h2 className="font-bold text-lg mb-3">Trending</h2>
          <p className="text-[var(--text-muted)] text-sm">
            Trending topics will appear here.
          </p>
        </div>
      </aside>
    </div>
  );
}
