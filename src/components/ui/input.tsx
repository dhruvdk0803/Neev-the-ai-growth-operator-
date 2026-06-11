import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-[14px] border border-black/10 bg-white px-4 text-sm text-charcoal placeholder:text-muted transition-colors focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full rounded-[14px] border border-black/10 bg-white px-4 py-3 text-sm text-charcoal placeholder:text-muted transition-colors focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20",
        className
      )}
      {...props}
    />
  );
}

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-sm font-medium text-charcoal", className)}
      {...props}
    />
  );
}
