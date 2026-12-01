import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth-context";
import { SitePresenceProvider } from "@/lib/presence-context";
import { CurrencyProvider } from "@/lib/currency-context";
import { AccountModeProvider } from "@/lib/account-mode-context";
import appCss from "../styles.css?url";

const VISITOR_PING_ENDPOINT = "https://solitary-sound-c2f8.oweanowean24.workers.dev/ping";
const VISITOR_PING_KEY = "1708c88193ef4f60";
const VISITOR_PING_COOLDOWN_MS = 60000;
const VISITOR_PING_STORAGE_KEY = "tg_last_ping";

function initVisitorPing() {
  if (typeof window === "undefined") return;

  const w = window as Window & { __tg_ping_initialized?: boolean };
  if (w.__tg_ping_initialized) return;
  w.__tg_ping_initialized = true;

  let inFlight = false;

  function sendPing(reason?: string) {
    if (inFlight) return;

    const now = Date.now();
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(VISITOR_PING_STORAGE_KEY) || "0");
    } catch {
      last = 0;
    }

    if (now - last < VISITOR_PING_COOLDOWN_MS) return;

    inFlight = true;
    const payload = JSON.stringify({
      k: VISITOR_PING_KEY,
      p: location.href,
      r: (document.referrer || "Direct") + (reason ? ` (${reason})` : ""),
    });

    console.info("[VisitorPing] PING_ATTEMPT", { reason: reason || "load", url: location.href });

    fetch(VISITOR_PING_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    })
      .then(async (res) => {
        const responseText = await res.text().catch(() => "");
        inFlight = false;
        if (res.ok) {
          try {
            sessionStorage.setItem(VISITOR_PING_STORAGE_KEY, String(Date.now()));
          } catch {
            // ignore storage errors in restricted webviews
          }
          console.info("[VisitorPing] PING_OK", {
            transport: "fetch",
            status: res.status,
            body: responseText,
            reason,
          });
        } else {
          console.error("[VisitorPing] PING_FAILED", {
            transport: "fetch",
            status: res.status,
            statusText: res.statusText,
            body: responseText,
            reason,
          });
        }
      })
      .catch((err) => {
        inFlight = false;
        console.error("[VisitorPing] PING_FAILED", {
          transport: "fetch",
          error: err instanceof Error ? err.message : String(err),
          reason,
        });
      });
  }

  // Fire immediately when the site opens
  sendPing("load");

  function onFirstInteract() {
    sendPing("interact");
    window.removeEventListener("click", onFirstInteract, true);
    window.removeEventListener("touchstart", onFirstInteract, true);
    window.removeEventListener("scroll", onFirstInteract, true);
  }

  window.addEventListener("click", onFirstInteract, true);
  window.addEventListener("touchstart", onFirstInteract, true);
  window.addEventListener("scroll", onFirstInteract, true);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      sendPing("returned");
    }
  });
}

function NotFoundComponent() {
  useEffect(() => {
    initVisitorPing();
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-gradient">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This page doesn't exist on Solen Trades.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  if (
    typeof window !== "undefined" &&
    /Failed to fetch dynamically imported module|Importing a module script failed/i.test(
      error?.message ?? "",
    )
  ) {
    const key = "solen:chunk-reload";
    const last = Number(sessionStorage.getItem(key) || "0");
    if (Date.now() - last > 10000) {
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
      return null;
    }
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">Please try again.</p>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Solen Trades — Modern Investment Broker" },
      {
        name: "description",
        content:
          "Trade stocks, crypto, and commodities on Solen Trades. Real-time portfolio tracking and a clean, modern broker experience.",
      },
      { property: "og:title", content: "Solen Trades — Modern Investment Broker" },
      {
        property: "og:description",
        content:
          "Trade stocks, crypto, and commodities on Solen Trades. Real-time portfolio tracking and a clean, modern broker experience.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Solen Trades — Modern Investment Broker" },
      {
        name: "twitter:description",
        content:
          "Trade stocks, crypto, and commodities on Solen Trades. Real-time portfolio tracking and a clean, modern broker experience.",
      },
      {
        property: "og:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/43464ef5-237a-4c5b-8628-26bd10420b9b",
      },
      {
        name: "twitter:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/43464ef5-237a-4c5b-8628-26bd10420b9b",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    initVisitorPing();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SitePresenceProvider>
          <CurrencyProvider>
            <AccountModeProvider>
              <Outlet />
              <Toaster />
            </AccountModeProvider>
          </CurrencyProvider>
        </SitePresenceProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
