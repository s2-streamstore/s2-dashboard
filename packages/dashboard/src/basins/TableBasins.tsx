'use client';
import { Fragment, useState } from 'react';
import { Button } from '../ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { ChevronRight, Copy, Ellipsis, Settings2, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { getBasinConfig } from './api';
import { toast } from '../ui/use-toast';
import clsx from 'clsx';

import CreateEditBasinDialog, {
  type BasinInitialValues,
} from './CreateEditBasin';
import DeleteBasinDialog from './DeleteBasin';
import type { BasinConfig, BasinInfo } from '@s2-dev/streamstore';
import { S2Error } from '@s2-dev/streamstore';
import { Checkbox } from '../ui/checkbox';
import { useTableSelection } from '../hooks/use-table-selection';
import { useDashboardHost } from './dashboard-host';
import { isDashboardSection } from '../lib/dashboard-routes';
import { formatUTCDateTime } from '../lib/date-time';
import { locationColorClass } from '../lib/location-color';

interface TableBasinsProps {
  data: BasinInfo[];
  onSelectedBasinsChange?: (selectedBasins: string[]) => void;
}

const getBasinStateLabel = (basin: BasinInfo): 'active' | 'deleting' => {
  // SDK v0.24 models basin deletion with deletedAt and no longer exposes basin.state.
  return basin.deletedAt ? 'deleting' : 'active';
};

const TableBasins = ({ data, onSelectedBasinsChange }: TableBasinsProps) => {
  const [configDialog, setConfigDialog] = useState<{
    id: string;
    config: BasinConfig;
    location?: string;
  } | null>(null);
  const [similarDialog, setSimilarDialog] = useState<BasinInitialValues | null>(
    null
  );
  const [deleteDialog, setDeleteDialog] = useState<null | string[]>(null);
  const { getClient, route, Link, capabilities } = useDashboardHost();

  const fetchConfig = async (
    basinName: string
  ): Promise<BasinConfig | null> => {
    try {
      const s2 = await getClient();
      if (s2 === null) {
        toast({
          title: 'Error fetching token',
          description: 'Please log in again or switch to local no-auth mode.',
          variant: 'destructive',
        });
        return null;
      }
      return await getBasinConfig(s2, basinName);
    } catch (err: unknown) {
      toast({
        title: 'Error fetching basin configuration',
        description: err instanceof S2Error ? err.message : undefined,
        variant: 'destructive',
      });
      return null;
    }
  };
  const { pathname } = route;
  const section = isDashboardSection(pathname, 'basins') ? 'basins' : 'metrics';

  const {
    selectedItems: selectedBasins,
    handleItemSelect: handleBasinSelect,
    handleSelectAll,
    getHeaderCheckboxState,
  } = useTableSelection(
    data
      .filter((basin) => !basin.deletedAt)
      .map((basin) => ({ id: basin.name })),
    onSelectedBasinsChange || (() => {})
  );

  return (
    <Fragment>
      <Table key={(data[0]?.name || 'empty') + data.length}>
        <TableHeader>
          <TableRow>
            {onSelectedBasinsChange && (
              <TableHead className="w-8 pl-4">
                <Checkbox
                  checked={getHeaderCheckboxState()}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all basins"
                  disabled={data.length === 0}
                />
              </TableHead>
            )}
            <TableHead className={onSelectedBasinsChange ? '' : 'pl-4'}>
              Name
            </TableHead>
            <TableHead>State</TableHead>
            {capabilities.locations && <TableHead>Location</TableHead>}
            <TableHead className="hidden w-56 @min-[38rem]:table-cell">
              Created At (UTC)
            </TableHead>
            <TableHead className="w-14 pr-4 pl-0"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((basin) => {
            const stateLabel = getBasinStateLabel(basin);
            const isDeleting = stateLabel === 'deleting';

            return (
              <TableRow
                key={basin.name}
                // The selected basin's tint is drawn from `--foreground` rather than white, so it
                // reads in the light theme too.
                className={clsx(
                  route.basinId === basin.name && 'bg-foreground/[0.06]'
                )}
                animate={{
                  opacity:
                    route.basinId === basin.name || !route.basinId ? 1 : 0.4,
                }}
                whileHover={{ opacity: 1 }}
              >
                {onSelectedBasinsChange && (
                  <TableCell className="w-8 pt-3 pl-4">
                    <Checkbox
                      checked={selectedBasins.has(basin.name)}
                      onCheckedChange={(checked) => {
                        handleBasinSelect(basin.name, !!checked);
                      }}
                      aria-label={`Select basin ${basin.name}`}
                      disabled={isDeleting}
                    />
                  </TableCell>
                )}
                <TableCell
                  className={clsx(
                    'h-[57px]',
                    onSelectedBasinsChange ? '' : 'pl-4'
                  )}
                >
                  <motion.span
                    layout
                    className={clsx(
                      'inline-block',
                      route.basinId === basin.name && 'font-semibold'
                    )}
                  >
                    {!isDeleting ? (
                      <Link
                        href={
                          route.basinId === basin.name
                            ? `/dashboard/${section}`
                            : `/dashboard/${section}/${basin.name}`
                        }
                        className="group relative flex items-center"
                        scroll={false}
                      >
                        {basin.name}{' '}
                        {route.basinId !== basin.name && (
                          <ChevronRight
                            size={12}
                            className="pointer-events-none absolute -right-5 opacity-40 transition-[transform,opacity] duration-200 group-hover:translate-x-1 group-hover:opacity-100"
                          />
                        )}
                      </Link>
                    ) : (
                      basin.name
                    )}
                  </motion.span>
                </TableCell>
                <TableCell>
                  <span
                    className={`rounded-full px-2 py-1 text-xs capitalize ${
                      isDeleting
                        ? 'dark:bg-muted opacity-40'
                        : 'border font-semibold'
                    }`}
                  >
                    {stateLabel}
                  </span>
                </TableCell>
                {capabilities.locations && (
                  <TableCell className="text-nowrap">
                    {basin.location ? (
                      <span
                        data-location={basin.location}
                        className={locationColorClass(basin.location)}
                      >
                        {basin.location}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">unspecified</span>
                    )}
                  </TableCell>
                )}
                <TableCell className="hidden text-nowrap @min-[38rem]:table-cell">
                  {formatUTCDateTime(basin.createdAt)}
                </TableCell>
                <TableCell className="w-14 pr-4 pl-0">
                  {!isDeleting && (
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="w-10" size="icon">
                          <Ellipsis />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={async () => {
                            const config = await fetchConfig(basin.name);
                            if (config === null) return;
                            setConfigDialog({
                              id: basin.name,
                              config,
                              location: basin.location ?? undefined,
                            });
                          }}
                        >
                          <Settings2 className="h-4 w-4" />
                          Edit configuration
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={async () => {
                            const config = await fetchConfig(basin.name);
                            if (config === null) return;
                            setSimilarDialog({
                              source: basin.name,
                              config,
                              location: basin.location ?? undefined,
                            });
                          }}
                        >
                          <Copy className="h-4 w-4" />
                          Copy basin configuration
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:bg-destructive/10 focus:text-destructive dark:text-red-400 dark:focus:text-red-400"
                          onClick={() => {
                            setDeleteDialog([basin.name]);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete basin
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {configDialog && (
        <CreateEditBasinDialog
          data={configDialog}
          onClose={() => {
            setConfigDialog(null);
          }}
        />
      )}
      {similarDialog && (
        <CreateEditBasinDialog
          key={similarDialog.source}
          data={null}
          initialValues={similarDialog}
          onClose={() => {
            setSimilarDialog(null);
          }}
        />
      )}
      {deleteDialog && (
        <DeleteBasinDialog
          ids={deleteDialog}
          onClose={() => {
            setDeleteDialog(null);
          }}
        />
      )}
    </Fragment>
  );
};

export default TableBasins;
