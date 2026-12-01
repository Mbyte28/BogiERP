import { cn } from "@/lib/utils";

interface BrandProps {
  compact?: boolean;
  nombreClassName?: string;
  iconClassName?: string;
  vertical?: boolean;
}

export function Brand({
  compact = false,
  nombreClassName = "text-ink",
  iconClassName,
  vertical = false,
}: BrandProps) {
  return (
    <div className={cn(
      compact ? "flex justify-center" : vertical ? "flex flex-col items-center gap-2" : "flex items-center gap-3",
    )}>
      <img src="/favicon.png" alt="" className={cn("size-11 shrink-0 object-contain", iconClassName)} />
      {!compact && <div className="min-w-0">
         <p className={cn("truncate font-bold leading-tight", vertical ? "text-lg" : "text-sm", nombreClassName)}>
          BogiCondominios
        </p>
      </div>}
    </div>
  );
}
