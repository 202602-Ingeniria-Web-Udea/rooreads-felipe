import { BookOpenCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  subtitle?: string;
}

export function BrandLogo({ className, subtitle }: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <BookOpenCheck className="h-5 w-5" />
      </div>
      <div className="flex flex-col">
        <span className="text-base font-bold leading-tight tracking-tight text-foreground">
          RooReads
        </span>
        {subtitle && (
          <span className="text-xs leading-tight text-muted-foreground">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
