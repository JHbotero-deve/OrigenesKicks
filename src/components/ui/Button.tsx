import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    const variants = {
      default: "bg-[#cca758] text-slate-950 hover:bg-[#c8ff50] hover:shadow-[0_4px_16px_rgba(182,242,58,0.25)]",
      outline: "border border-slate-700 bg-[#090e1a] text-slate-200 hover:border-[#cca758]/70 hover:bg-slate-800/80 hover:text-white",
      ghost: "hover:bg-slate-800/60 text-slate-300 hover:text-white",
    };

    const sizes = {
      default: "min-h-[2.5rem] px-4 py-2 text-sm",
      sm: "min-h-[2rem] px-3 py-1.5 text-xs",
      lg: "min-h-[3rem] px-8 py-3 text-base",
    };

    return (
      <button
        className={cn(
          "inline-flex items-center justify-center rounded-xl font-bold transition-all duration-150 ease-out active:scale-[0.96] hover:scale-[1.01] cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#cca758] disabled:pointer-events-none disabled:opacity-40 shadow-sm select-none",
          variants[variant],
          sizes[size],
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
