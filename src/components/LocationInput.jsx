import {Button} from "./ui/button";
import { useEffect, useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "./ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "./ui/command";

let locationsRequest;

function loadLocations() {
  if (!locationsRequest) {
    locationsRequest = Promise.all(
      ["provinces", "cities"].map(async (type) => {
        const response = await fetch(`https://psgc.gitlab.io/api/${type}/`);
        if (!response.ok) throw new Error("Unable to load locations.");
        return response.json();
      })
    )
      .then((groups) => [...new Map(groups.flat().map((location) => [
        location.code, { value: location.code, label: location.name },
      ])).values()].sort((a, b) => a.label.localeCompare(b.label)))
      .catch((error) => {
        locationsRequest = undefined;
        throw error;
      });
  }
  return locationsRequest;
}

export function useLocations() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    loadLocations()
      .then((options) => { if (active) setLocations(options); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return { locations, loading, error };
}

export default function LocationInput({ value, onChange, placeholder, options = [], loading = false, error = "", disabled = false, leadingIcon = null, compact = false, invalid = false, describedBy, onBlur }) {
  const [open, setOpen] = useState(false);
  const selected = options.find(option => option.value === value);
  return (
    <div className="relative w-full min-w-0">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className={`relative w-full justify-between font-normal [&>span]:truncate [&>svg]:shrink-0 ${leadingIcon ? "pl-9" : ""} ${value && !compact ? "pr-14" : ""} ${compact ? "px-1.5 gap-1" : ""}`} aria-label={placeholder} aria-invalid={invalid} aria-describedby={describedBy} onBlur={onBlur} aria-expanded={open} disabled={disabled}>
            {leadingIcon&&<span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-teal-600">{leadingIcon}</span>}
            <span className={selected ? "" : "text-muted-foreground"}>{selected?.label || placeholder}</span>
            <ChevronsUpDown size={15} aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[max(220px,var(--radix-popover-trigger-width))] max-w-[calc(100vw-24px)]">
          <Command>
            <CommandInput placeholder={`Search ${placeholder.toLowerCase()}...`} aria-label={`Search ${placeholder.toLowerCase()}`} />
            <CommandList>
              <CommandEmpty>{loading ? "Loading locations..." : error || "No locations found."}</CommandEmpty>
              {options.map(option => (
                <CommandItem key={option.value} value={option.value} keywords={[option.label]} onSelect={() => { onChange(option.value); setOpen(false); }}>
                  <Check size={15} className={value === option.value ? "opacity-100" : "opacity-0"} aria-hidden="true" />
                  {option.label}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value && !disabled && !compact && <Button type="button" variant="ghost" size="icon" className="absolute right-7 top-1/2 -translate-y-1/2 h-6 w-6 p-0 bg-card" aria-label={`Clear ${placeholder.toLowerCase()}`} onClick={() => { onChange(""); setOpen(false); }}><X size={13}/></Button>}
    </div>
  );
}
