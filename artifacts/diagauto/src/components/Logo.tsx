import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  showSubtitle?: boolean;
}

export function Logo({ size = "md", className, showSubtitle }: LogoProps) {
  const iconSize = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-8 h-8";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className={cn(iconSize, "bg-white rounded-md p-[2px] flex items-center justify-center flex-shrink-0")}>
        <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
          <rect x="4" y="12" width="24" height="12" rx="3" fill="#CE1126" />
          <rect x="7" y="8" width="18" height="6" rx="2" fill="#CE1126" />
          <circle cx="10" cy="24" r="3" fill="#1f2937" />
          <circle cx="10" cy="24" r="1.2" fill="#9ca3af" />
          <circle cx="22" cy="24" r="3" fill="#1f2937" />
          <circle cx="22" cy="24" r="1.2" fill="#9ca3af" />
          <rect x="11" y="10" width="4" height="3" rx="0.5" fill="#F5A623" opacity="0.9" />
          <rect x="17" y="10" width="4" height="3" rx="0.5" fill="#F5A623" opacity="0.9" />
          <rect x="6" y="15" width="8" height="2" rx="0.5" fill="white" opacity="0.3" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className={cn(textSize, "font-extrabold tracking-wide uppercase leading-none")}>
          <span className="text-white">Diag</span>
          <span className="text-[#CE1126]">Auto</span>
        </span>
        {showSubtitle && (
          <span className="text-white/30 text-[9px] tracking-[0.25em] uppercase leading-tight">
            Diagnostics IA
          </span>
        )}
      </div>
    </div>
  );
}

export function LogoLight({ size = "md", className, showSubtitle }: LogoProps) {
  const iconSize = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-8 h-8";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className={cn(iconSize, "bg-white rounded-md p-[2px] flex items-center justify-center border border-border flex-shrink-0")}>
        <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
          <rect x="4" y="12" width="24" height="12" rx="3" fill="#CE1126" />
          <rect x="7" y="8" width="18" height="6" rx="2" fill="#CE1126" />
          <circle cx="10" cy="24" r="3" fill="#1f2937" />
          <circle cx="10" cy="24" r="1.2" fill="#9ca3af" />
          <circle cx="22" cy="24" r="3" fill="#1f2937" />
          <circle cx="22" cy="24" r="1.2" fill="#9ca3af" />
          <rect x="11" y="10" width="4" height="3" rx="0.5" fill="#F5A623" opacity="0.9" />
          <rect x="17" y="10" width="4" height="3" rx="0.5" fill="#F5A623" opacity="0.9" />
          <rect x="6" y="15" width="8" height="2" rx="0.5" fill="white" opacity="0.3" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className={cn(textSize, "font-extrabold tracking-wide uppercase leading-none")}>
          <span className="text-foreground">Diag</span>
          <span className="text-[#CE1126]">Auto</span>
        </span>
        {showSubtitle && (
          <span className="text-muted-foreground text-[9px] tracking-[0.25em] uppercase leading-tight">
            Diagnostics IA
          </span>
        )}
      </div>
    </div>
  );
}
