import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../ui/tooltip';
import { formatRelativeTime, formatUTCDateTime } from '../lib/date-time';

export default function CreatedAt({
  value,
}: {
  value: Date | string | number;
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <time dateTime={new Date(value).toISOString()}>
            {formatRelativeTime(value)}
          </time>
        </TooltipTrigger>
        <TooltipContent className="text-xs">
          {formatUTCDateTime(value)}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
