'use client';
import { motion } from 'motion/react';
import { Button } from '../ui/button';
import { fetchStreamsData, getBasinConfig } from './api';
import { ArrowLeft, Plus, SquareTerminal, Trash2, X } from 'lucide-react';
import { useInfiniteQuery, useQuery } from 'react-query';
import { FADE_IN } from '../lib/motion';
import EmptyList from '../components/EmptyList';
import { toast } from '../ui/use-toast';
import TableStreams from './TableStreams';
import { useEffect, useState } from 'react';
import CreateEditStreamDialog from './CreateEditStream';
import { useIsMobile } from '../hooks/use-mobile';
import { Input } from '../ui/input';
import {
  ServerError,
  type StreamConfig,
  type ListStreamsResponse,
} from '@s2-dev/streamstore';
import DeleteStreamDialog from './DeleteStream';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { isDashboardSection } from '../lib/dashboard-routes';
import { useDashboardHost } from './dashboard-host';

const STREAMS_PER_PAGE = 25;

export default function Streams(): JSX.Element {
  const { scopeKey, route } = useDashboardHost();
  // The pane stays mounted across basin switches; only the list remounts.
  return (
    <motion.aside
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="bg-background flex w-full min-w-0 flex-1 flex-col gap-3 px-4 pt-2 pb-0 [&:not(:only-child)]:sticky [&:not(:only-child)]:top-14 [&:not(:only-child)]:h-[calc(100vh-56px)] [&:not(:only-child)]:max-h-[calc(100vh-56px)] [&:not(:only-child)]:overflow-y-auto [&:not(:only-child)]:border-l"
    >
      <StreamsList key={JSON.stringify([scopeKey, route.basinId])} />
    </motion.aside>
  );
}

function StreamsList(): JSX.Element {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [createEditStreamFormOpen, setCreateEditStreamFormOpen] =
    useState(false);
  const [selectedStreams, setSelectedStreams] = useState<string[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { getClient, scopeKey, slots, route, navigate, Link } =
    useDashboardHost();
  const BasinMetrics = slots?.BasinMetrics;
  const { pathname } = route;
  const isBasinsRoute = isDashboardSection(pathname, 'basins');

  const basinId = route.basinId ?? '';
  const isMobile = useIsMobile(1280, true);
  const { data, isLoading, isFetching, hasNextPage, fetchNextPage, error } =
    useInfiniteQuery(
      ['streams', scopeKey, basinId, debouncedSearchTerm],
      async ({ pageParam = '' }): Promise<ListStreamsResponse> => {
        const s2 = await getClient();
        if (s2 === null) throw new Error('No auth token found');
        return fetchStreamsData(s2, {
          basinId,
          prefix: debouncedSearchTerm || undefined,
          startAfter: pageParam,
          limit: STREAMS_PER_PAGE,
        });
      },
      {
        enabled: Boolean(basinId),
        getNextPageParam: (page) =>
          page.hasMore ? page.streams.at(-1)?.name : undefined,
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        refetchOnReconnect: false,
      }
    );
  const localStreams = data?.pages.flatMap((page) => page.streams) ?? [];

  const { data: defaultStreamConfig, error: basinConfigError } = useQuery(
    ['basin-config', scopeKey, route.basinId],
    async (): Promise<StreamConfig | null | undefined> => {
      const s2 = await getClient();
      if (s2 === null || typeof route.basinId !== 'string') {
        toast({
          title: 'Error fetching default streams config',
          variant: 'destructive',
        });
        return {};
      }
      const data = await getBasinConfig(s2, route.basinId);
      return data.defaultStreamConfig;
    }
  );
  // Stale URL (basin deleted, or lite restarted without durable storage):
  // the basin config 404s while list streams may still return an empty page.
  const basinNotFound =
    basinConfigError instanceof ServerError && basinConfigError.status === 404;

  useEffect(() => {
    if (error) {
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive',
      });
    }
  }, [error]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const hasStreamActions =
    selectedStreams.length > 0 ||
    localStreams.length > 0 ||
    debouncedSearchTerm.length > 0;

  const streamActions = hasStreamActions ? (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={FADE_IN}
      className="ml-auto flex flex-wrap items-center gap-2 max-[800px]:basis-full max-[800px]:justify-end"
    >
      {selectedStreams.length > 0 && (
        <Button
          onClick={() => setDeleteDialogOpen(true)}
          size="sm"
          variant="destructive"
        >
          <Trash2 className="mr-1 h-4 w-4" />
          Delete{' '}
          {selectedStreams.length > 1 ? `(${selectedStreams.length})` : ''}
        </Button>
      )}
      {/* Kept visible during an active search: a search matching
          nothing still renders the table, not the empty-state CTA,
          so gating on the row count alone would leave no way to
          create a stream. */}
      {(localStreams.length > 0 || debouncedSearchTerm.length > 0) && (
        <Button onClick={() => setCreateEditStreamFormOpen(true)} size="sm">
          <Plus />
          Create Stream
        </Button>
      )}
    </motion.div>
  ) : null;

  return (
    <>
      {basinNotFound ? (
        <EmptyList
          title={`Basin "${route.basinId}" was not found`}
          description="It may have been deleted."
          cta={{
            icon: <ArrowLeft />,
            label: 'Back to basins',
            onClick: () => navigate('/dashboard/basins'),
          }}
        />
      ) : (
        <>
          {isMobile && (
            <nav className="text-muted-foreground -mb-1 flex items-center gap-1.5 text-sm">
              <Link
                href={`/dashboard/${isBasinsRoute ? 'basins' : 'metrics'}`}
                className="hover:text-foreground flex items-center gap-1 transition-colors"
              >
                <ArrowLeft className="size-4" />
                {isBasinsRoute ? 'Basins' : 'Metrics'}
              </Link>
              <span>/</span>
              <span className="text-foreground">Streams</span>
            </nav>
          )}
          <div
            className={`flex min-h-9 min-w-0 items-center gap-2 ${BasinMetrics ? '' : 'flex-wrap'}`}
          >
            {!isMobile && (
              <Button
                size="sm"
                variant="outline"
                className="size-9 shrink-0 p-0"
                onClick={() =>
                  navigate(`/dashboard/${isBasinsRoute ? 'basins' : 'metrics'}`)
                }
              >
                <X />
              </Button>
            )}
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={FADE_IN}
              className="min-w-0 flex-1 truncate text-2xl tracking-tight"
            >
              {route.basinId}
            </motion.h1>
            <Button size="sm" variant="outline" asChild className="shrink-0">
              <Link
                href={`/dashboard/basins/${encodeURIComponent(route.basinId ?? '')}/studio`}
              >
                <SquareTerminal className="mr-1 h-4 w-4" />
                Studio
              </Link>
            </Button>
            {!BasinMetrics && streamActions}
          </div>
          <Tabs
            defaultValue={
              isBasinsRoute || !BasinMetrics ? 'streams' : 'metrics'
            }
            className="contents"
          >
            {BasinMetrics && (
              <div className="flex min-h-9 flex-wrap items-center gap-x-2 gap-y-3">
                <TabsList className="h-9 w-fit shrink-0">
                  <TabsTrigger value="streams">Streams</TabsTrigger>
                  <TabsTrigger value="metrics">Metrics</TabsTrigger>
                </TabsList>
                {streamActions}
              </div>
            )}
            <TabsContent value="streams" className="min-w-0 space-y-2">
              {(localStreams.length !== 0 ||
                debouncedSearchTerm.length > 0 ||
                isLoading) && (
                <Input
                  placeholder="Filter by prefix..."
                  onChange={(e) => setSearchTerm(e.target.value)}
                  value={searchTerm}
                  type="search"
                />
              )}
              {localStreams.length > 0 ||
              debouncedSearchTerm.length > 0 ||
              isLoading ? (
                <>
                  <TableStreams
                    data={localStreams}
                    onSelectedStreamsChange={setSelectedStreams}
                  />
                  {hasNextPage && (
                    <Button
                      variant="outline"
                      onClick={() => void fetchNextPage()}
                      disabled={isFetching}
                      className="w-full"
                    >
                      {isFetching ? 'Loading...' : 'Load More'}
                    </Button>
                  )}
                </>
              ) : (
                <EmptyList
                  title="This basin doesn't have any streams yet"
                  description="Start creating streams to store data."
                  cta={{
                    label: 'Create Stream',
                    onClick: () => {
                      setCreateEditStreamFormOpen(true);
                    },
                  }}
                />
              )}
            </TabsContent>
            {BasinMetrics && (
              <TabsContent value="metrics" className="min-w-0">
                <BasinMetrics basinId={route.basinId ?? ''} />
              </TabsContent>
            )}
          </Tabs>
          {createEditStreamFormOpen && basinId && (
            <CreateEditStreamDialog
              data={null}
              defaultConfig={defaultStreamConfig}
              basinId={basinId}
              onClose={() => {
                setCreateEditStreamFormOpen(false);
              }}
            />
          )}
          {deleteDialogOpen && selectedStreams.length > 0 && (
            <DeleteStreamDialog
              ids={selectedStreams}
              onClose={() => {
                setDeleteDialogOpen(false);
                setSelectedStreams([]);
              }}
            />
          )}
        </>
      )}
    </>
  );
}
