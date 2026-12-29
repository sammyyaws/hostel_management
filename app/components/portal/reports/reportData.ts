import { formatMoney, humanise } from "@/lib/format";

/** Reports are saved as nested figures. These helpers make them readable. */
export type Row = Record<string, unknown>;

export const isRow = (value: unknown): value is Row =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** "student__gender" -> "Gender", "occupied_beds" -> "Occupied beds" */
export const heading = (key: string) => humanise(key.split("__").pop() ?? key);

export const show = (key: string, value: unknown) => {
  if (value === null || value === undefined || value === "") return "-";
  if (key === "occupancy_rate") return `${value}%`;
  if (typeof value !== "string") return String(value);
  // The API sends money as text such as "2500.00".
  if (/^\d+\.\d{2}$/.test(value)) return formatMoney(value);
  return /^[A-Z_]+$/.test(value) ? humanise(value) : value;
};

/** Every figure as a [name, value] line, for exporting. */
export const flatten = (data: unknown, path: string[] = []): [string, string][] => {
  if (Array.isArray(data)) {
    return data.flatMap((row, index) => {
      const label = isRow(row)
        ? Object.values(row).find((value) => typeof value === "string")
        : undefined;
      return flatten(row, [...path, String(label ?? index + 1)]);
    });
  }
  if (isRow(data)) {
    return Object.entries(data).flatMap(([key, value]) =>
      flatten(value, [...path, heading(key)])
    );
  }
  return [[path.join(" / "), String(data ?? "")]];
};
