interface BrandProps {
  compact?: boolean;
}

export function Brand({ compact = false }: BrandProps) {
  return (
    <div className={compact ? "flex justify-center" : "flex items-center gap-3"}>
      <img src="/favicon.png" alt="" className="size-11 shrink-0 object-contain" />
      {!compact && <div className="min-w-0">
        <p className="truncate text-sm font-bold leading-tight text-ink">
          BogiCondominios
        </p>
      </div>}
    </div>
  );
}
