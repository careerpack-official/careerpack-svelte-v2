import { RouteGuard } from "@/shared/components/auth/RouteGuard";
import { LoginPage } from "@/slices/auth";

/**
 * Auth routes intentionally emit no canonical and no JSON-LD. Their
 * `robots: { index: false, follow: false }` lives on the `(auth)` layout, and
 * the middleware adds `X-Robots-Tag: noindex, nofollow` at the HTTP layer.
 */
export default function LoginRoute() {
  return (
    <RouteGuard mode="guest">
      <LoginPage />
    </RouteGuard>
  );
}
