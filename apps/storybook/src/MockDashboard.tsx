import {
  forwardRef,
  type ReactElement,
  type ReactNode,
  useMemo,
  useState,
} from 'react';
import { QueryClient, QueryClientProvider } from 'react-query';
import {
  type DashboardHost,
  DashboardHostProvider,
  type DashboardLinkProps,
  type DashboardSlots,
  Toaster,
} from '@s2-dev/dashboard';
import { parseRoute, type ParsedRoute } from '../../lite/src/router';

export interface MockDashboardProps {
  /* Starting route, e.g. `/dashboard/basins/demo-basin-one`. */
  path: string;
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
              if (!event.defaultPrevented && !event.metaKey) {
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
      getToken: async () => 'storybook',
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
  }, [href, slots]);

  return (
    <QueryClientProvider client={queryClient}>
      <DashboardHostProvider value={host}>
        {children(route)}
        <Toaster />
      </DashboardHostProvider>
    </QueryClientProvider>
  );
}
