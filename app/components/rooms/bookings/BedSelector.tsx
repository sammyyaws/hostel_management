"use client";

import { FaBed, FaCheck } from "react-icons/fa";
import type { Bed } from "@/types/api";

export default function BedSelector({
  beds,
  selected,
  onSelect,
  disabled = false,
}: {
  beds: Bed[];
  selected: number | null;
  onSelect: (bedId: number) => void;
  /** Used when the whole room is under maintenance. */
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {beds.map((bed) => {
        const isSelected = bed.id === selected;
        const free = bed.availability === "Available" && !disabled;
        return (
          <button
            key={bed.id}
            type="button"
            disabled={!free}
            aria-pressed={isSelected}
            onClick={() => onSelect(bed.id)}
            className={`flex flex-col items-center gap-1.5 rounded-control border-2 px-3 py-5 text-center transition ${
              isSelected
                ? "border-primary bg-primary text-on-primary"
                : free
                  ? "border-outline-variant bg-surface-container-lowest hover:border-primary"
                  : "cursor-not-allowed border-transparent bg-surface-container-high text-on-surface-variant"
            }`}
          >
            {isSelected ? <FaCheck className="text-xl" /> : <FaBed className="text-xl" />}
            <span className="font-bold">{bed.bed_label}</span>
            <span className="text-xs">
              {isSelected ? "Selected" : disabled ? "Unavailable" : bed.availability}
            </span>
          </button>
        );
      })}
    </div>
  );
}
