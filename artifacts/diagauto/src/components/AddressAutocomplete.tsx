import { useState, useRef, useEffect, useCallback } from "react";
import { MapPin, Loader2 } from "lucide-react";

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect?: (address: string, lat: number, lng: number) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
}

export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = "15 rue de la Paix, 75001 Paris",
  className = "",
  required = false,
}: AddressAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchSuggestions = useCallback(async (query: string) => {
    if (query.trim().length < 3) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    if (abortRef.current) {
      abortRef.current.abort();
    }
    abortRef.current = new AbortController();

    setIsLoading(true);
    try {
      const encoded = encodeURIComponent(query);
      const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=5&addressdetails=0&countrycodes=fr`;
      const res = await fetch(url, {
        headers: {
          "Accept-Language": "fr",
          "User-Agent": "DiagAuto/1.0 (contact@diagauto.fr)",
        },
        signal: abortRef.current.signal,
      });
      if (!res.ok) throw new Error("Erreur réseau");
      const data = (await res.json()) as NominatimResult[];
      setSuggestions(data);
      setIsOpen(data.length > 0);
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        setSuggestions([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    onChange(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(val), 350);
  };

  const handleSelect = (result: NominatimResult) => {
    onChange(result.display_name);
    setSuggestions([]);
    setIsOpen(false);
    if (onSelect) {
      onSelect(result.display_name, parseFloat(result.lat), parseFloat(result.lon));
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={handleChange}
          onFocus={() => suggestions.length > 0 && setIsOpen(true)}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          className={className}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-background border border-border rounded-xl shadow-lg overflow-hidden">
          {suggestions.map((result) => (
            <button
              key={result.place_id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(result);
              }}
              className="w-full flex items-start gap-2 px-3 py-2.5 text-left hover:bg-muted/50 transition-colors text-sm border-b border-border/40 last:border-0"
            >
              <MapPin className="w-3.5 h-3.5 text-[#CE1126] flex-shrink-0 mt-0.5" />
              <span className="line-clamp-2 text-foreground">{result.display_name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
