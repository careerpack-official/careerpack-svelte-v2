import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { PageSkeleton } from "@/shared/components/feedback/PageSkeleton";
import { RouteGuard } from "@/shared/components/auth/RouteGuard";
import { ResponsiveContainer } from "@/shared/containers/ResponsiveContainer";
import { ErrorBoundary } from "@/shared/components/error/ErrorBoundary";
import { DemoBanner } from "@/shared/components/auth/DemoBanner";

/**
 * Every dashboard route is an auth-gated app surface (including settings and
 * the legacy `ai-settings` alias). Keep it out of search indexes at the meta
 * layer; middleware adds the matching `X-Robots-Tag: noindex, nofollow`
 * header. There is deliberately no canonical and no JSON-LD here.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RouteGuard mode="auth">
      <ErrorBoundary title="Dashboard bermasalah">
        <Suspense fallback={<PageSkeleton />}>
          <ResponsiveContainer>
            {/* Renders only in anonymous/demo sessions. Real users
              never see it. Pinned above every dashboard page. */}
            <DemoBanner />
            {children}
          </ResponsiveContainer>
        </Suspense>
      </ErrorBoundary>
    </RouteGuard>
  );
}
