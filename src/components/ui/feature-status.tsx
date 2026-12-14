import { Badge } from "./card";

export type FeatureAvailability = "AVAILABLE" | "COMING_SOON" | "TEMPORARILY_UNAVAILABLE";

export const COMING_SOON_MESSAGE =
  "This feature is coming soon. We're working to make it available in a future update.";

export function FeatureStatusBadge({
  status,
  className = "",
}: {
  status: FeatureAvailability;
  className?: string;
}) {
  if (status === "AVAILABLE") {
    return (
      <span className={className}>
        <Badge tone="green">Available</Badge>
      </span>
    );
  }
  if (status === "TEMPORARILY_UNAVAILABLE") {
    return (
      <span className={className}>
        <Badge tone="amber">Temporarily Unavailable</Badge>
      </span>
    );
  }
  return (
    <span className={className}>
      <Badge tone="gray">Coming Soon</Badge>
    </span>
  );
}

export function ComingSoonCard({
  title,
  description,
  actionLabel,
}: {
  title: string;
  description: string;
  actionLabel?: string;
}) {
  return (
    <div className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[#141413]">{title}</span>
        <FeatureStatusBadge status="COMING_SOON" />
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[#6E6C65]">{description}</p>
      <p className="mt-2 text-xs text-[#6E6C65]">{COMING_SOON_MESSAGE}</p>
      {actionLabel && (
        <button
          type="button"
          disabled
          className="mt-3 inline-flex cursor-not-allowed items-center rounded-md border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#9E9B92] opacity-75"
        >
          {actionLabel} (Coming Soon)
        </button>
      )}
    </div>
  );
}
