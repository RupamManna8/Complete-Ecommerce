export const ProductLoader = ({ count = 8 }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-xl p-3 flex flex-col gap-3 animate-pulse"
        >
          {/* Product Image Skeleton */}
          <div className="w-full aspect-square rounded-lg bg-black/[0.04] dark:bg-white/[0.04]" />

          {/* Metadata Skeleton */}
          <div className="space-y-2 pt-1">
            <div className="h-3 w-1/4 rounded bg-black/[0.06] dark:bg-white/[0.06]" />
            <div className="h-4 w-4/5 rounded bg-black/[0.08] dark:bg-white/[0.08]" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-4 w-1/3 rounded bg-brand-orange/20" />
              <div className="h-3 w-1/4 rounded bg-black/[0.04] dark:bg-white/[0.04]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
