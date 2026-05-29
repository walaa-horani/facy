"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import AppShell from "@/components/AppShell";
import UserAvatar from "@/components/UserAvatar";
import FollowButton from "@/components/FollowButton";
import Link from "next/link";
import { Search } from "lucide-react";

function UserRow({
  user,
}: {
  user: {
    _id: string;
    clerkId: string;
    firstName?: string | null;
    lastName?: string | null;
    imageUrl?: string | null;
  };
}) {
  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || "Anonymous";

  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors">
      <Link href={`/profile/${user.clerkId}`} className="flex-shrink-0">
        <UserAvatar
          imageUrl={user.imageUrl}
          firstName={user.firstName}
          lastName={user.lastName}
          size={44}
        />
      </Link>
      <Link href={`/profile/${user.clerkId}`} className="flex-1 min-w-0 group">
        <p className="font-semibold text-white truncate group-hover:underline">
          {displayName}
        </p>
      </Link>
      <FollowButton userId={user._id as never} />
    </div>
  );
}

function SearchResults({ query }: { query: string }) {
  const results = useQuery(api.users.search, { query });

  if (results === undefined) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-6 h-6 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="py-10 text-center text-[var(--text-muted)]">
        <p className="font-semibold text-white mb-1">No results for &quot;{query}&quot;</p>
        <p className="text-sm">Try a different name.</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/5">
      {results.map((user) => (
        <UserRow key={user._id} user={user} />
      ))}
    </div>
  );
}

function Suggestions() {
  const suggestions = useQuery(api.follows.suggestions) ?? [];

  if (suggestions.length === 0) return null;

  return (
    <div>
      <p className="px-4 py-3 text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wide">
        People you may know
      </p>
      <div className="divide-y divide-white/5">
        {suggestions.map((user) => (
          <UserRow key={user._id} user={user} />
        ))}
      </div>
    </div>
  );
}

export default function ExplorePage() {
  const [query, setQuery] = useState("");

  return (
    <AppShell>
      {/* Header */}
      <div className="border-b border-[var(--border)] px-4 py-3">
        <h1 className="font-bold text-xl mb-3">Explore</h1>

        {/* Search bar */}
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people…"
            className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-full pl-9 pr-4 py-2.5 text-sm text-white outline-none focus:border-purple-500 transition-colors placeholder:text-[var(--text-muted)]"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-white text-xs"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Results or suggestions */}
      {query.trim() ? (
        <SearchResults query={query.trim()} />
      ) : (
        <Suggestions />
      )}
    </AppShell>
  );
}
