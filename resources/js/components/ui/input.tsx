import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-input bg-background text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex h-10 w-full min-w-0 rounded-xl border px-3.5 py-2 text-base shadow-2xs transition-colors outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm dark:bg-[#0b130a]/80",
        "file:bg-primary/10 file:text-primary hover:file:bg-primary/15 dark:file:bg-[#ED2144]/20 dark:file:text-[#F85A89] file:mr-3 file:inline-flex file:h-7 file:cursor-pointer file:items-center file:rounded-lg file:border-0 file:px-3 file:text-xs file:font-semibold",
        type === "file" && "h-auto cursor-pointer py-2",
        "focus-visible:border-ring focus-visible:ring-ring/30 focus-visible:ring-[3px]",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
