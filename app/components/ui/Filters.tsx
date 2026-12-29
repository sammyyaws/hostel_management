"use client";

import { FaSearch } from "react-icons/fa";

type Option = string | { value: string; label: string };

/** Search box plus any number of dropdowns. An empty value means "all". */
export default function Filters({
  search,
  onSearch,
  placeholder,
  selects = [],
}: {
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  selects?: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: Option[];
  }[];
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <FaSearch
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-outline"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="field pl-11"
        />
      </div>
      {selects.map((select) => (
        <select
          key={select.label}
          value={select.value}
          onChange={(event) => select.onChange(event.target.value)}
          aria-label={select.label}
          className="field sm:w-48"
        >
          <option value="">{select.label}</option>
          {select.options.map((option) => {
            const item = typeof option === "string" ? { value: option, label: option } : option;
            return (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            );
          })}
        </select>
      ))}
    </div>
  );
}

/** Case-insensitive match against any of the given values. */
export const matches = (search: string, ...values: (string | null | undefined)[]) => {
  const term = search.trim().toLowerCase();
  return !term || values.some((value) => value?.toLowerCase().includes(term));
};
