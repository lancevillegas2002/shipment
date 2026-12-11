import {useState} from 'react';
import {WandSparkles,ChevronDown} from 'lucide-react';
import {Button} from './ui/button';
import {Popover,PopoverTrigger,PopoverContent} from './ui/popover';
export const autofillLabels={mixed:'Random mix',fixed:'Fixed Bracket Pricing','minimum-fixed':'Minimum Fixed Bracket Pricing'};
export default function AutofillMenu({onSelect,disabled=false}){
 const [open,setOpen]=useState(false);
 return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button type="button" variant="outline" disabled={disabled}><WandSparkles size={16}/>Autofill<ChevronDown size={14}/></Button></PopoverTrigger><PopoverContent align="end" aria-label="Sample pricing method" className="w-64 p-2"><div className="px-2 py-1 text-xs text-neutral-500">Generate sample data</div>{Object.entries(autofillLabels).map(([value,label])=><button key={value} type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2" onClick={()=>{setOpen(false);onSelect(value)}}>{label}</button>)}</PopoverContent></Popover>;
}
