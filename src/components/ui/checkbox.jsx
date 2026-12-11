import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
export const Checkbox=React.forwardRef(({className,...props},ref)=><CheckboxPrimitive.Root ref={ref} className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-[var(--radius-check)] border border-solid border-neutral-400 bg-white p-0 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring",className)} {...props}><CheckboxPrimitive.Indicator><Check size={13}/></CheckboxPrimitive.Indicator></CheckboxPrimitive.Root>);
