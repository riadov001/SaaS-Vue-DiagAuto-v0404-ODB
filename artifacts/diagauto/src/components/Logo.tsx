import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  showSubtitle?: boolean;
}

const sizeMap = {
  sm: "h-16",
  md: "h-20",
  lg: "h-24",
};

const logoUrl = `${import.meta.env.BASE_URL}logo-diagauto.png`;

export function Logo({ size = "md", className, showSubtitle }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <img
        src={logoUrl}
        alt="DiagAuto"
        className={cn(sizeMap[size], "w-auto object-contain")}
      />
      {showSubtitle && (
        <span className="text-white/30 text-[9px] tracking-[0.25em] uppercase leading-tight">
          Diagnostics IA
        </span>
      )}
    </div>
  );
}

export function LogoLight({ size = "md", className, showSubtitle }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <img
        src={logoUrl}
        alt="DiagAuto"
        className={cn(sizeMap[size], "w-auto object-contain")}
      />
      {showSubtitle && (
        <span className="text-muted-foreground text-[9px] tracking-[0.25em] uppercase leading-tight">
          Diagnostics IA
        </span>
      )}
    </div>
  );
}
