// src/components/SearchInput.tsx
import { useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  variant?: 'filled' | 'outline';
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Поиск...',
  variant = 'filled',
  className = '',
}: SearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div
      className={[
        'search',
        variant === 'outline' && 'search-outline',
        className,
      ].filter(Boolean).join(' ')}
    >
      <Search className="search-icon h-5 w-5" />

      <input
        ref={inputRef}
        type="search"
        className="search-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />

      {value.length > 0 && (
        <button
          type="button"
          className="search-clear"
          onClick={handleClear}
          aria-label="Очистить поиск"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}