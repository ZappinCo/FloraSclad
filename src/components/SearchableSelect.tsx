// src/components/SearchableSelect.tsx
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface Option {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  label?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  searchable?: boolean;
  /** Разрешить автоматическое создание элемента, если его нет в списке */
  creatable?: boolean;
  /** Колбэк создания. Должен вернуть value нового элемента (id). Если ничего не вернет, value будет равен введенному тексту */
  onCreate?: (label: string) => string | void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
}

export function SearchableSelect({
  label,
  options,
  value,
  onChange,
  searchable = true,
  creatable = false,
  onCreate,
  placeholder = 'Выберите...',
  error,
  disabled = false,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = searchable && query
    ? options.filter((opt) => opt.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  const inputValue = isOpen && searchable ? query : selectedOption?.label || '';

  // Функция применения значения (выбор из списка или создание нового)
  const commitValue = () => {
    const trimmedQuery = query.trim();

    // Если ничего не ввели — просто закрываем
    if (!trimmedQuery) {
      setQuery('');
      return;
    }

    // Ищем точное совпадение
    const exactMatch = options.find(
      (opt) => opt.label.toLowerCase() === trimmedQuery.toLowerCase()
    );

    if (exactMatch) {
      // Нашли — выбираем
      onChange(exactMatch.value);
    } else if (creatable) {
      // Не нашли, но создание разрешено
      let newValue = trimmedQuery;
      if (onCreate) {
        const generatedId = onCreate(trimmedQuery);
        if (generatedId) newValue = generatedId;
      }
      onChange(newValue);
    }

    // Сбрасываем поиск
    setQuery('');
  };

  // Закрытие по клику вне компонента + автоматическое применение
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (isOpen) {
          commitValue();
          setIsOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, query, options, creatable, onCreate]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
    setQuery('');
  };

  // Обработка клавиш
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitValue();
      setIsOpen(false);
    }
  };

  return (
    <div className="field" ref={containerRef}>
      {label && <span className="field-label">{label}</span>}

      <div className="combobox">
        <input
          type="text"
          className={[
            'input',
            error && 'input-error',
            searchable ? 'pr-10' : 'cursor-pointer pr-10',
          ].filter(Boolean).join(' ')}
          placeholder={placeholder}
          value={inputValue}
          disabled={disabled}
          readOnly={!searchable}
          onChange={(e) => {
            if (searchable) {
              setQuery(e.target.value);
              setIsOpen(true);
            }
          }}
          onFocus={() => {
            if (searchable) setIsOpen(true);
          }}
          onClick={() => {
            if (!searchable && !disabled) {
              setIsOpen(!isOpen);
            }
          }}
          onKeyDown={handleKeyDown}
        />

        <ChevronDown className="combobox-arrow h-4 w-4" />

        {isOpen && (
          <ul className="combobox-dropdown" role="listbox">
            {filteredOptions.length === 0 ? (
              <li className="combobox-empty">
                {creatable ? 'Нажмите Enter, чтобы добавить' : 'Ничего не найдено'}
              </li>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.value === value;
                return (
                  <li
                    key={option.value}
                    role="option"
                    aria-selected={isSelected}
                    className={[
                      'combobox-option',
                      isSelected && 'combobox-option-active',
                    ].filter(Boolean).join(' ')}
                    onClick={() => handleSelect(option.value)}
                  >
                    <span className="flex-1">{option.label}</span>
                    {isSelected && <Check className="h-4 w-4" />}
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      {error && <small className="field-error">{error}</small>}
    </div>
  );
}