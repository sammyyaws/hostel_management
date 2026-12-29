"use client";

import { useParams } from "next/navigation";
import { downloadCsv } from "@/lib/csv";
import { formatDateTime, humanise } from "@/lib/format";
import { useGetReportQuery } from "@/services/adminApi";
import { Button } from "../../ui/Button";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";
import { flatten, heading, isRow, show, type Row } from "./reportData";

function FiguresTable({ rows }: { rows: Row[] }) {
  const columns = Object.keys(rows[0]);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-outline-variant text-xs text-on-surface-variant">
          <tr>
            {columns.map((column) => (
              <th key={column} className="py-3 pr-5 font-semibold">
                {heading(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column} className="py-3 pr-5">
                  {show(column, row[column])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Single figures first, then a table for each list, then any nested groups. */
function Figures({ title, data }: { title: string; data: Row }) {
  const entries = Object.entries(data);
  const facts = entries.filter(([, value]) => !Array.isArray(value) && !isRow(value));

  return (
    <>
      {facts.length > 0 && (
        <SectionCard title={title}>
          <Details items={facts.map(([key, value]) => [heading(key), show(key, value)])} />
        </SectionCard>
      )}
      {entries.map(([key, value]) =>
        Array.isArray(value) && value.length ? (
          <SectionCard key={key} title={`${title}: ${heading(key).toLowerCase()}`}>
            <FiguresTable rows={value} />
          </SectionCard>
        ) : isRow(value) ? (
          <Figures key={key} title={heading(key)} data={value} />
        ) : null
      )}
    </>
  );
}

export default function ReportDetails() {
  const id = Number(useParams<{ id: string }>().id);
  const query = useGetReportQuery(id);

  return (
    <QueryView query={query}>
      {(report) => (
        <>
          <PageHeader
            title={report.title}
            description={`${report.period}. Created ${formatDateTime(report.generated_at)}`}
            back={{ href: "/admin/reports", label: "Reports" }}
          >
            <Button
              onClick={() =>
                downloadCsv(`report-${report.id}.csv`, ["Figure", "Value"], flatten(report.data))
              }
            >
              Export
            </Button>
          </PageHeader>
          <Figures title={humanise(report.report_type)} data={report.data ?? {}} />
        </>
      )}
    </QueryView>
  );
}
