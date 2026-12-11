import * as React from "react";
import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
export const Command = React.forwardRef(({className,...props},ref)=><CommandPrimitive ref={ref} className={cn("flex w-full flex-col overflow-hidden rounded-[var(--radius-menu)] bg-white text-neutral-900",className)} {...props}/>);
export const CommandInput = React.forwardRef(({className,...props},ref)=><div className="flex items-center gap-2 border-0 border-b border-solid border-input px-3"><Search className="h-4 w-4 shrink-0 text-neutral-500"/><CommandPrimitive.Input ref={ref} className={cn("h-8 w-full border-0 bg-transparent p-0 text-xs outline-none placeholder:text-neutral-500",className)} {...props}/></div>);
export const CommandList = React.forwardRef(({className,...props},ref)=><CommandPrimitive.List ref={ref} className={cn("max-h-[260px] overflow-y-auto overflow-x-hidden p-1",className)} {...props}/>);
export const CommandEmpty = React.forwardRef((props,ref)=><CommandPrimitive.Empty ref={ref} className="px-3 py-4 text-center text-xs text-neutral-500" {...props}/>);
export const CommandItem = React.forwardRef(({className,...props},ref)=><CommandPrimitive.Item ref={ref} className={cn("relative flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none data-[selected=true]:bg-accent data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",className)} {...props}/>);
