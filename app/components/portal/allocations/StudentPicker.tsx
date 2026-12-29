"use client";

import { useFormikContext } from "formik";
import { useDeferredValue, useState } from "react";
import { useFindStudentsQuery } from "@/services/bookingsApi";
import type { StudentLookup } from "@/types/api";
import { Button } from "../../ui/Button";

/** Searches students and stores the chosen one in the form's `student` value. */
export default function StudentPicker() {
  const { values, errors, submitCount, setFieldValue } = useFormikContext<{
    student: StudentLookup | null;
  }>();
  const [search, setSearch] = useState("");
  const term = useDeferredValue(search.trim());
  const { data: students = [], isFetching } = useFindStudentsQuery(term, {
    skip: term.length < 2,
  });

  if (values.student) {
    return (
      <div className="flex items-center justify-between gap-4 rounded-control bg-primary-fixed p-4">
        <div>
          <p className="font-bold">{values.student.full_name}</p>
          <p className="text-sm text-on-surface-variant">{values.student.student_id}</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setFieldValue("student", null)}>
          Change
        </Button>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="student-search" className="text-sm font-semibold">
        Student
      </label>
      <input
        id="student-search"
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search by name, student ID or email"
        className="field mt-2"
      />
      {submitCount > 0 && errors.student && (
        <p className="mt-2 text-xs font-medium text-error">Choose a student</p>
      )}
      {term.length >= 2 && (
        <ul className="mt-3 max-h-64 divide-y divide-outline-variant overflow-y-auto rounded-control border border-outline-variant">
          {students.map((student) => (
            <li key={student.id}>
              <button
                type="button"
                disabled={student.has_active_booking}
                onClick={() => setFieldValue("student", student)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-surface-container disabled:opacity-60"
              >
                <span>
                  <span className="block font-semibold">{student.full_name}</span>
                  <span className="text-xs text-on-surface-variant">{student.student_id}</span>
                </span>
                {student.has_active_booking && <span className="text-xs">Already has a bed</span>}
              </button>
            </li>
          ))}
          {!students.length && (
            <li className="px-4 py-3 text-sm text-on-surface-variant">
              {isFetching
                ? "Searching..."
                : "No student found. They need to create an account first."}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
