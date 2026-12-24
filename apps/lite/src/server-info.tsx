import { type ReactElement } from 'react';
import { useQuery } from 'react-query';

declare const __DASHBOARD_VERSION__: string;
declare const __SDK_VERSION__: string;

export type StoreInfo =
  | { kind: 'memory' }
  | { kind: 'local'; root: string }
  | { kind: 's3'; bucket: string };

export interface ServerInfo {
  version: string;
  started_at: string;
  store: StoreInfo;
  wal: StoreInfo | null;
  path: string;
  flush_interval_ms: number | null;
  tls: 'none' | 'self_signed' | 'certificate';
  port: number;
  cors: boolean;
  init_file: string | null;
  append_inflight_bytes: number;
}

async function fetchServerInfo(): Promise<ServerInfo> {
  const res = await fetch('/dashboard/config.json');
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as ServerInfo;
}

export function useServerInfo(): ReturnType<typeof useQuery<ServerInfo>> {
  return useQuery<ServerInfo>('lite-server-info', fetchServerInfo, {
    staleTime: Infinity,
  });
}

function describeStore(store: StoreInfo): string {
  switch (store.kind) {
    case 'memory':
      return 'In-memory';
    case 'local':
      return store.root;
    case 's3':
      return `s3://${store.bucket}`;
  }
}

function formatBytes(bytes: number): string {
  const units = ['B', 'KiB', 'MiB', 'GiB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${Number.isInteger(value) ? value : value.toFixed(1)} ${units[unit]}`;
}

export function StoreChip(): ReactElement | null {
  const { data } = useServerInfo();
  if (!data) {
    return null;
  }
  const label = data.store.kind === 'memory' ? 'memory' : data.store.kind;
  const title =
    data.store.kind === 'memory'
      ? 'In-memory store: data is lost on restart'
      : `Store: ${describeStore(data.store)}`;
  return (
    <a
      href="/dashboard/server"
      title={title}
      className={`rounded-full border px-2 py-0.5 font-mono text-[11px] ${
        data.store.kind === 'memory'
          ? 'border-amber-500/40 text-amber-600 dark:text-amber-400'
          : 'text-muted-foreground'
      }`}
    >
      {label}
    </a>
  );
}

function ExternalLink({
  href,
  muted = false,
  children,
}: {
  href: string;
  muted?: boolean;
  children: React.ReactNode;
}): ReactElement {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={
        muted
          ? 'decoration-muted-foreground/50 hover:text-foreground hover:decoration-foreground underline underline-offset-4'
          : 'decoration-muted-foreground hover:decoration-foreground underline underline-offset-4'
      }
    >
      {children}
    </a>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): ReactElement {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b py-2 text-sm last:border-b-0">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="min-w-0 truncate text-right font-mono">{children}</dd>
    </div>
  );
}

export function ServerPage(): ReactElement {
  const { data, error, isLoading } = useServerInfo();
  if (isLoading) {
    return <p className="text-muted-foreground text-sm">Loading…</p>;
  }
  if (error || !data) {
    return (
      <p className="text-destructive text-sm dark:text-red-400">
        Could not load server configuration.
      </p>
    );
  }
  const tls = {
    none: 'Off (plain HTTP)',
    self_signed: 'Self-signed certificate',
    certificate: 'Provided certificate',
  }[data.tls];
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Server</h1>
        <p className="text-muted-foreground text-sm">
          How this s2-lite instance was configured at startup.
        </p>
      </div>
      {data.store.kind === 'memory' && (
        <div className="space-y-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300">
          <p className="font-medium">This instance uses an in-memory store.</p>
          <p>
            Basins, streams and records are lost when the process exits. Start
            with <code className="font-mono">--local-root</code> or{' '}
            <code className="font-mono">--bucket</code> for durable storage.
          </p>
        </div>
      )}
      <dl className="rounded-md border px-3">
        <div className="flex items-baseline justify-between gap-6 border-b py-2 text-sm">
          <dt className="text-muted-foreground shrink-0">Version</dt>
          <dd className="min-w-0 text-right font-mono">
            <div>
              <ExternalLink
                href={`https://github.com/s2-streamstore/s2/tree/s2-lite-v${data.version}`}
              >
                {`s2-lite ${data.version}`}
              </ExternalLink>
            </div>
            <div className="text-muted-foreground mt-1 flex flex-wrap items-baseline justify-end gap-x-1.5 text-xs">
              <ExternalLink
                muted
                href={`https://github.com/s2-streamstore/s2-dashboard/tree/v${__DASHBOARD_VERSION__}`}
              >
                {`s2-dashboard ${__DASHBOARD_VERSION__}`}
              </ExternalLink>
              <span aria-hidden="true">·</span>
              <ExternalLink
                muted
                href={`https://github.com/s2-streamstore/s2-sdk-typescript/tree/@s2-dev/streamstore@${__SDK_VERSION__}`}
              >
                {`@s2-dev/streamstore ${__SDK_VERSION__}`}
              </ExternalLink>
            </div>
          </dd>
        </div>
        <Row label="Started">
          {data.started_at.replace('T', ' ').slice(0, 19)} UTC
        </Row>
        <Row label="Store">{describeStore(data.store)}</Row>
        <Row label="WAL store">
          {data.wal ? describeStore(data.wal) : 'Same as store'}
        </Row>
        {data.path && <Row label="Path">{data.path}</Row>}
        <Row label="Flush interval">
          {data.flush_interval_ms === null
            ? '—'
            : `${data.flush_interval_ms} ms`}
        </Row>
        <Row label="Port">{data.port}</Row>
        <Row label="TLS">{tls}</Row>
        <Row label="CORS">{data.cors ? 'Permissive' : 'Disabled'}</Row>
        <Row label="Init file">{data.init_file ?? '—'}</Row>
        <Row label="Append in-flight limit">
          {formatBytes(data.append_inflight_bytes)}
        </Row>
      </dl>
      <p className="text-muted-foreground text-sm">
        s2-lite is the single-node version of S2. The hosted service is at{' '}
        <ExternalLink href="https://s2.dev">s2.dev</ExternalLink>.
      </p>
    </div>
  );
}
