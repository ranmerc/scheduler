"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { isSetupCompleted } from "@/db/credentials";
import { setQueryInvalidator, startSyncLoop } from "@/db/sync";
import RouteTransition from "@/components/ui/route-transition";

const SETUP_PATH = "/database";

// First-visit gate: before anything else, an uncompleted setup sends the user
// to the Database & sync screen. The DB boots only after setup is completed.
export default function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  );

  useEffect(() => {
    setQueryInvalidator(() => {
      void queryClient.invalidateQueries();
    });
  }, [queryClient]);

  useEffect(() => {
    if (isSetupCompleted()) {
      void startSyncLoop();
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname === SETUP_PATH) return;
    if (!isSetupCompleted()) {
      router.replace(SETUP_PATH, { transitionTypes: ["nav-instant"] });
    }
  }, [pathname, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouteTransition>{children}</RouteTransition>
    </QueryClientProvider>
  );
}
