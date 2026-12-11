import * as React from "react";
import { cn } from "@/lib/utils";
export const Card = React.forwardRef(({className, ...props}, ref) => <div ref={ref} className={cn("rounded-[var(--radius-card)] border bg-card text-card-foreground", className)} {...props}/>);
Card.displayName = "Card";
