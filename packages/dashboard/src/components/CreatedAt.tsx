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
        <TooltipTrigger
          type="button"
          className="cursor-help underline decoration-dotted underline-offset-4"
          // Keep focus-driven timestamps open on tap as well as keyboard focus.
          onPointerDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.preventDefault();
            event.currentTarget.focus();
          }}
        >
          <time dateTime={new Date(value).toISOString()}>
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
