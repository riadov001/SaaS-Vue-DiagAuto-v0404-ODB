import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

interface CarComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  className?: string;
  required?: boolean;
  disabled?: boolean;
}

export function CarCombobox({
  value,
  onChange,
  options,
  placeholder = "Rechercher...",
  className = "",
  required = false,
  disabled = false,
}: CarComboboxProps) {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = query.trim()
    ? options.filter((o) =>
        o.toLowerCase().includes(query.toLowerCase()),
      )
    : options;

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        if (!options.includes(query)) {
          setQuery(value);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [query, value, options]);

  const handleSelect = (option: string) => {
    onChange(option);
    setQuery(option);
    setIsOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    if (!isOpen) setIsOpen(true);
    if (e.target.value === "") {
      onChange("");
    }
  };

  const handleFocus = () => {
    if (!disabled) {
      setIsOpen(true);
      setQuery("");
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={isOpen ? query : value}
          onChange={handleInputChange}
          onFocus={handleFocus}
          placeholder={disabled ? "Sélectionner une marque d'abord" : placeholder}
          required={required}
          disabled={disabled}
          autoComplete="off"
          className={`${className} pr-8 disabled:opacity-50 disabled:cursor-not-allowed`}
        />
        <ChevronDown
          className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground transition-transform pointer-events-none ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </div>

      {isOpen && !disabled && filtered.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-background border border-border rounded-xl shadow-lg overflow-hidden max-h-52 overflow-y-auto">
          {filtered.map((option) => (
            <button
              key={option}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(option);
              }}
              className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-muted/50 transition-colors text-sm border-b border-border/30 last:border-0"
            >
              <span>{option}</span>
              {option === value && (
                <Check className="w-3.5 h-3.5 text-[#CE1126] flex-shrink-0" />
              )}
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="px-3 py-2 text-sm text-muted-foreground">
              Aucun résultat
            </div>
          )}
        </div>
      )}

      {isOpen && !disabled && filtered.length === 0 && query.trim().length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-background border border-border rounded-xl shadow-lg overflow-hidden">
          <div className="px-3 py-2 text-sm text-muted-foreground">
            Aucun résultat pour "{query}"
          </div>
        </div>
      )}
    </div>
  );
}
