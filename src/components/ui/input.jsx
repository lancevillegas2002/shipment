import * as React from "react";
import { cn } from "@/lib/utils";
export const Input=React.forwardRef(({className,type="text",...props},ref)=><input ref={ref} type={type} className={cn("app-control flex h-8 w-full min-w-0 rounded-[var(--radius-control)] border border-solid border-input bg-white px-2.5 py-1 text-xs text-neutral-900 outline-none placeholder:text-neutral-400 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",className)} {...props}/>);
Input.displayName="Input";
