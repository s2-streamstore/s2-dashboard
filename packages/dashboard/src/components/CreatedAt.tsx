import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../ui/tooltip';
import { formatTimeAgo, formatUTCDateTime } from '../lib/date-time';

export default function CreatedAt({
  value,
}: {
  value: Date | string | number;
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <time
            dateTime={new Date(value).toISOString()}
            className="underline decoration-dotted underline-offset-4"
          >
            {formatTimeAgo(value)}
          </time>
        </TooltipTrigger>
        <TooltipContent className="text-xs">
          {formatUTCDateTime(value)}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
