import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";
export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverContent = React.forwardRef(({className, align="start", sideOffset=5, ...props}, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content ref={ref} align={align} sideOffset={sideOffset} className={cn("app-menu z-[1000] rounded-[var(--radius-menu)] border border-solid border-input bg-white p-0 text-neutral-900 shadow-lg outline-none",className)} {...props}/>
  </PopoverPrimitive.Portal>
));
PopoverContent.displayName = "PopoverContent";
