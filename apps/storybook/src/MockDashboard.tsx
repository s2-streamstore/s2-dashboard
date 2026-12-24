import {
  forwardRef,
  type ReactElement,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { QueryClient, QueryClientProvider } from 'react-query';
import {
  type DashboardHost,
  DashboardHostProvider,
  type DashboardLinkProps,
  type DashboardSlots,
  Toaster,
  useToast,
} from '@s2-dev/dashboard';
import { parseRoute, type ParsedRoute } from '../../lite/src/router';

export interface MockDashboardProps {
  /* Starting route, e.g. `/dashboard/basins/demo-basin-one`. */
  path: string;
  loading: boolean;
  /* Cloud-only tabs; s2.dev passes both. */
  slots?: DashboardSlots;
  children: (route: ParsedRoute) => ReactNode;
}

/*
 * Host for stories, configured like s2-lite's. API calls go to the Storybook
 * origin and are answered by the MSW handlers in `mocks/handlers.ts`; routing
 * is in memory, so links and `navigate` move between views inside the story.
 */
export function MockDashboard({
  path,
  loading,
  slots,
  children,
}: MockDashboardProps): ReactElement {
  const [href, setHref] = useState(path);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { refetchOnWindowFocus: false, retry: false },
        },
      })
  );
  const route = parseRoute(href);

  const host = useMemo<DashboardHost>(() => {
    const Link = forwardRef<HTMLAnchorElement, DashboardLinkProps>(
      function MockLink({ href, scroll: _scroll, onClick, ...rest }, ref) {
        return (
          <a
            ref={ref}
            href={href}
            onClick={(event) => {
              onClick?.(event);
              if (
                event.button === 0 &&
                !event.defaultPrevented &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey &&
                !rest.target
              ) {
                event.preventDefault();
                setHref(href);
              }
            }}
            {...rest}
          />
        );
      }
    );
    return {
      // Stay pending before the SDK starts its request timeout.
      getToken: () =>
        loading ? new Promise<string>(() => {}) : Promise.resolve('storybook'),
      endpoints: { account: location.origin, basin: location.origin },
      scopeKey: 'storybook',
      capabilities: { locations: false, storageClasses: false },
      slots,
      route: {
        pathname: route.pathname,
        basinId: route.basinId,
        searchParams: route.searchParams,
      },
      navigate: (next) => setHref(next),
      Link,
    };
    // `route` is derived from `href`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [href, loading, slots]);

  return (
    <QueryClientProvider client={queryClient}>
      <DashboardHostProvider value={host}>
        <nav
          aria-label="Breadcrumb"
          className="text-muted-foreground flex h-14 items-center gap-2 border-b px-4 text-sm"
        >
          {route.basinId ? (
            <>
              <host.Link
                className="hover:text-foreground"
                href="/dashboard/basins"
              >
                Basins
              </host.Link>
              <span aria-hidden>/</span>
              {route.view === 'studio' ? (
                <>
                  <host.Link
                    className="hover:text-foreground truncate"
                    href={`/dashboard/basins/${encodeURIComponent(route.basinId)}`}
                  >
                    {route.basinId}
                  </host.Link>
                  <span aria-hidden>/</span>
                  <span aria-current="page">Studio</span>
                </>
              ) : (
                <span aria-current="page" className="truncate">
                  {route.basinId}
                </span>
              )}
            </>
          ) : (
            'Basins'
          )}
        </nav>
        {children(route)}
        <StoryToaster />
      </DashboardHostProvider>
    </QueryClientProvider>
  );
}

// The dashboard stores toasts outside React. Clear them before Toaster
// reads its initial snapshot, even when React replaces stories in one commit.
function StoryToaster() {
  const dismiss = useRef(useToast().dismiss);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    dismiss.current();
    setReady(true);
  }, []);
  return ready ? <Toaster /> : null;
}
