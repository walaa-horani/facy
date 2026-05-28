"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";

interface ProGateProps {
  children: React.ReactNode;
}

export default function ProGate({ children }: ProGateProps) {
  const { user, isLoaded } = useUser();
  const router = useRouter();

  const isPro = isLoaded && user?.publicMetadata?.plan === "pro";

  useEffect(() => {
    if (isLoaded && !isPro) {
      router.replace("/upgrade");
    }
  }, [isLoaded, isPro, router]);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 rounded-full gradient-bg animate-pulse" />
      </div>
    );
  }

  if (!isPro) return null;

  return <>{children}</>;
}
