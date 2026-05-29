"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  Bell,
  User,
  CirclePlus,
  Brain,
  Sparkles,
} from "lucide-react";
import { useUser, useAuth } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import FacyChatDrawer from "./FacyChatDrawer";
import FollowButton from "./FollowButton";
import UserAvatar from "./UserAvatar";
import AccountMenu from "./AccountMenu";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useUser();
  const { has } = useAuth();
  const isPro = has?.({ feature: "facy_ai_chat" }) ?? false;
  const [chatOpen, setChatOpen] = useState(false);
  const unreadCount = useQuery(api.notifications.unreadCount) ?? 0;
  const suggestions = useQuery(api.follows.suggestions) ?? [];

  const profileHref = user ? `/profile/${user.id}` : "/sign-in";

  const navItems = [
    { href: "/", icon: Home, label: "Home" },
    { href: "/explore", icon: Compass, label: "Discover" },
    {
      href: "/notifications",
      icon: Bell,
      label: "Notifications",
      badge: unreadCount > 0 ? (unreadCount > 99 ? "99+" : String(unreadCount)) : null,
    },
    { href: profileHref, icon: User, label: "Profile" },
    { href: "#create", icon: CirclePlus, label: "Create" },
  ];

  return (
    <div className="flex min-h-screen max-w-[1280px] mx-auto">
      {/* Left Sidebar */}
      <aside className="w-[240px] sticky top-0 h-screen flex flex-col py-8 px-4 flex-shrink-0 gap-8">
        {/* Brain Logo */}
        <Link href="/" className="mb-2 px-4 flex items-center">
          <div className="w-12 h-12 rounded-full gradient-bg flex items-center justify-center flex-shrink-0">
            <Brain size={24} className="text-white" />
          </div>
        </Link>

        {/* Nav Items */}
        <div className="flex flex-col gap-4">
          {navItems.map(({ href, icon: Icon, label, badge }) => {
            const isCreate = href === "#create";
            const active = isCreate
              ? false
              : href === profileHref
                ? pathname.startsWith("/profile/")
                : pathname === href;

            if (isCreate) {
              return (
                <button
                  key={label}
                  onClick={() => document.getElementById("post-composer")?.focus()}
                  className="flex items-center gap-4 px-4 py-3 rounded-xl text-[var(--text-muted)] hover:bg-white/5 hover:text-white transition-all text-left w-full"
                >
                  <Icon size={24} />
                  <span className="font-medium text-[16px]">{label}</span>
                </button>
              );
            }

            return (
              <Link
                key={href}
                href={href}
                className={`relative flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${active
                  ? "bg-white/5 text-white"
                  : "text-[var(--text-muted)] hover:bg-white/5 hover:text-white"
                  }`}
              >
                <div className="relative flex-shrink-0">
                  <Icon size={24} className={active ? "text-[#b76dff]" : ""} />
                  {badge && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 rounded-full bg-pink-500 text-white text-[9px] font-bold flex items-center justify-center px-1 leading-none">
                      {badge}
                    </span>
                  )}
                </div>
                <span className={`font-medium text-[16px] ${active ? "font-bold text-[#b76dff]" : ""}`}>
                  {label}
                </span>
                {active && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-[#b76dff] rounded-full" />
                )}
              </Link>
            );
          })}

          {/* Facy AI — Pro opens drawer, Free goes to upgrade */}
          {isPro ? (
            <button
              onClick={() => setChatOpen(true)}
              className="flex items-center gap-4 px-4 py-3 rounded-xl transition-all text-left w-full bg-gradient-to-r from-[#7c3aed]/20 to-[#db2777]/20 hover:from-[#7c3aed]/30 hover:to-[#db2777]/30 text-white"
            >
              <Sparkles size={24} className="text-[#b76dff]" />
              <span className="font-medium text-[16px] gradient-text">Facy AI</span>
            </button>
          ) : (
            <Link
              href="/upgrade"
              className="flex items-center gap-4 px-4 py-3 rounded-xl transition-all text-[var(--text-muted)] hover:bg-white/5 hover:text-white"
            >
              <Sparkles size={24} />
              <span className="font-medium text-[16px]">Facy AI</span>
            </Link>
          )}
        </div>

        <div className="mt-auto px-1 pb-2">
          <AccountMenu />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex justify-center">
        <div className="w-full max-w-[600px] border-l border-r border-white/[0.05]">
          {children}
        </div>
      </main>

      {/* Right Panel */}
      <aside className="w-[350px] hidden lg:block flex-shrink-0 py-8 px-6 space-y-6">
        <div className="relative rounded-[16px] p-[1px] bg-gradient-to-br from-white/20 via-transparent to-[#842bd2]/50 ">
          <div className="bg-[rgba(255,255,255,0.05)] backdrop-blur-[20px] rounded-[16px] h-full py-5 px-3">
            <h2 className="font-bold text-xl mb-6 text-white">Trending</h2>
            <div className="space-y-5">
              {["#Allnnovation", "#GenerativeArt", "#FutureOfTech", "#SmartCities"].map((tag) => (
                <div
                  key={tag}
                  className="cursor-pointer transition-colors"
                >
                  <p className="font-normal text-[15px] text-[#cfc2d6] hover:text-white">{tag}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {suggestions.length > 0 && (
          <div className="relative rounded-[16px] p-[1px] bg-gradient-to-br from-white/20 via-transparent to-[#842bd2]/50">
            <div className="bg-[rgba(255,255,255,0.05)] backdrop-blur-[20px] rounded-[16px] p-5 h-full">
              <h2 className="font-bold text-xl mb-6 text-white">Who to follow</h2>
              <div className="space-y-6">
                {suggestions.map((s) => {
                  const name =
                    [s.firstName, s.lastName].filter(Boolean).join(" ") ||
                    "Anonymous";
                  return (
                    <div
                      key={s._id}
                      className="flex items-center gap-4 transition-colors"
                    >
                      <Link href={`/profile/${s.clerkId}`} className="flex-shrink-0">
                        <UserAvatar
                          imageUrl={s.imageUrl}
                          firstName={s.firstName}
                          lastName={s.lastName}
                          size={48}
                        />
                      </Link>
                      <Link href={`/profile/${s.clerkId}`} className="flex-1 min-w-0 group pl-1">
                        <p className="font-semibold text-[16px] truncate group-hover:underline text-white">{name}</p>
                      </Link>
                      <FollowButton userId={s._id} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* facy AI Chat Drawer */}
      {isPro && (
        <FacyChatDrawer open={chatOpen} onClose={() => setChatOpen(false)} />
      )}
    </div>
  );
}
