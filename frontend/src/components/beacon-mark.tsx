import { cn } from "@/lib/utils";

interface BeaconMarkProps {
  className?: string;
}

/**
 * Custom concentric arc beacon signal mark (never styled in red).
 */
export function BeaconMark({ className }: BeaconMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cn("h-6 w-6 shrink-0", className)}
    >
      <circle cx="14" cy="20" r="2" fill="currentColor" />
      <path
        d="M9.8 15.8a6 6 0 0 1 8.4 0"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M6.4 12.4a10.8 10.8 0 0 1 15.2 0"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M3.2 9.2a15.3 15.3 0 0 1 21.6 0"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Subtle cropped concentric arcs used as the quiet right-column backdrop on auth pages.
 */
export function BeaconArcField({ className }: BeaconMarkProps) {
  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      <circle cx="440" cy="440" r="10" fill="currentColor" fillOpacity="0.35" />
      <circle
        cx="440"
        cy="440"
        r="96"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <circle
        cx="440"
        cy="440"
        r="192"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      <circle
        cx="440"
        cy="440"
        r="288"
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      <circle
        cx="440"
        cy="440"
        r="384"
        stroke="currentColor"
        strokeOpacity="0.1"
        strokeWidth="1.5"
      />
      <circle
        cx="440"
        cy="440"
        r="480"
        stroke="currentColor"
        strokeOpacity="0.06"
        strokeWidth="1.5"
      />
    </svg>
  );
}
