import * as React from "react";
import { cn } from "@/lib/utils";
export const Table=React.forwardRef(({className,...props},ref)=><table ref={ref} className={cn("w-full caption-bottom text-xs",className)} {...props}/>);
export const TableHeader=React.forwardRef(({className,...props},ref)=><thead ref={ref} className={cn("[&_tr]:border-b",className)} {...props}/>);
export const TableBody=React.forwardRef(({className,...props},ref)=><tbody ref={ref} className={cn("[&_tr:last-child]:border-0",className)} {...props}/>);
export const TableRow=React.forwardRef(({className,...props},ref)=><tr ref={ref} className={cn("border-b border-solid border-input transition-colors hover:bg-neutral-50",className)} {...props}/>);
export const TableHead=React.forwardRef(({className,...props},ref)=><th ref={ref} className={cn("h-8 px-2.5 text-left align-middle font-medium text-neutral-500",className)} {...props}/>);
export const TableCell=React.forwardRef(({className,...props},ref)=><td ref={ref} className={cn("px-2.5 py-1.5 align-middle",className)} {...props}/>);
