import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
const buttonVariants = cva("inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border border-solid text-xs font-medium app-button disabled:pointer-events-none disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", {variants:{variant:{default:"bg-primary text-primary-foreground border-primary hover:brightness-95",outline:"bg-white text-neutral-900 border-input hover:bg-neutral-100",destructive:"bg-[#B42318] text-white border-[#B42318] hover:bg-[#912018]",ghost:"bg-transparent border-transparent hover:bg-neutral-100"},size:{default:"h-8 px-3",sm:"h-8 px-2.5 text-xs",icon:"h-8 w-8"}},defaultVariants:{variant:"outline",size:"default"}});
export const Button=React.forwardRef(({className,variant,size,asChild=false,type,...props},ref)=>{const Comp=asChild?Slot:"button";return <Comp ref={ref} className={cn(buttonVariants({variant,size}),className)} {...(!asChild?{type:type||"button"}:{})} {...props}/>;});
Button.displayName="Button";
