import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Loader2 } from 'lucide-react';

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
  /**
   * Колбэк создания. Должен вернуть value нового элемента (id).
   * Может быть async — пока идёт Promise, компонент показывает введённый
   * текст как pendingLabel и лоадер.
   */
  onCreate?: (label: string) => string | void | Promise<string | void>;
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
  const [pendingLabel, setPendingLabel] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Если выбранная опция появилась — сбрасываем pendingLabel
  useEffect(() => {
    if (selectedOption) setPendingLabel('');
  }, [selectedOption?.value]);

  const filteredOptions =
    searchable && query
      ? options.filter((opt) =>
        opt.label.toLowerCase().includes(query.toLowerCase()),
      )
      : options;

  const displayValue = selectedOption?.label ?? pendingLabel;
  const inputValue = isOpen && searchable ? query : displayValue;

  const commitValue = async () => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setQuery('');
      return;
    }

    const exactMatch = options.find(
      (opt) => opt.label.toLowerCase() === trimmedQuery.toLowerCase(),
    );

    if (exactMatch) {
      onChange(exactMatch.value);
      setQuery('');
      return;
    }

    if (!creatable || !onCreate) {
      // Ничего не нашли, создавать нельзя — просто закрываем без изменений
      setQuery('');
      return;
    }

    // Показываем введённый текст и лоадер, пока создаётся
    setPendingLabel(trimmedQuery);
    setCreating(true);
    setCreateError(null);
    setQuery('');

    try {
      const result = onCreate(trimmedQuery);
      const resolved = result instanceof Promise ? await result : result;

      // typeof сужает string | void до string
      if (typeof resolved === 'string' && resolved.length > 0) {
        onChange(resolved);
      } else {
        // onCreate вернул void — откатываем отображение
        setPendingLabel('');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось создать';
      setCreateError(message);
      setPendingLabel('');
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        if (isOpen) {
          void commitValue();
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
    setCreateError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void commitValue();
      setIsOpen(false);
    }
  };

  const finalError = error ?? createError ?? undefined;

  return (
    <div className="field" ref={containerRef}>
      {label && <span className="field-label">{label}</span>}

      <div className="combobox">
        <input
          type="text"
          className={[
            'input',
            finalError && 'input-error',
            searchable ? 'pr-10' : 'cursor-pointer pr-10',
          ]
            .filter(Boolean)
            .join(' ')}
          placeholder={placeholder}
          value={inputValue}
          disabled={disabled || creating}
          readOnly={!searchable}
          onChange={(e) => {
            if (searchable) {
              setQuery(e.target.value);
              setIsOpen(true);
              setCreateError(null);
            }
          }}
          onFocus={() => {
            if (searchable) setIsOpen(true);
          }}
          onClick={() => {
            if (!searchable && !disabled) setIsOpen(!isOpen);
          }}
          onKeyDown={handleKeyDown}
        />

        {creating ? (
          <Loader2 className="combobox-arrow h-4 w-4 animate-spin" />
        ) : (
          <ChevronDown className="combobox-arrow h-4 w-4" />
        )}

        {isOpen && !creating && (
          <ul className="combobox-dropdown" role="listbox">
            {filteredOptions.length === 0 ? (
              <li className="combobox-empty">
                {creatable
                  ? 'Нажмите Enter, чтобы добавить'
                  : 'Ничего не найдено'}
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
                    ]
                      .filter(Boolean)
                      .join(' ')}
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

      {finalError && <small className="field-error">{finalError}</small>}
    </div>
  );
}