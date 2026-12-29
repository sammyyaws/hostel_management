"use client";

import { getIn, useFormikContext } from "formik";
import { useState } from "react";
import { FaCloudUploadAlt, FaFilePdf, FaSpinner, FaTimes } from "react-icons/fa";
import { apiErrorMessage } from "@/lib/apiError";
import { useUploadFileMutation } from "@/services/roomsApi";
import Photo from "../ui/Photo";

type UploadFieldProps = {
  name: string;
  label: string;
  hint?: string;
  accept: string;
  /** Store a list of links instead of one. */
  multiple?: boolean;
};

/**
 * Sends each file to the server as soon as it is chosen and keeps the returned
 * link in the form. `multiple` fields hold string[]; the others hold a string.
 */
export default function UploadField({ name, label, hint, accept, multiple = false }: UploadFieldProps) {
  const { values, errors, submitCount, setFieldValue } = useFormikContext();
  const [upload] = useUploadFileMutation();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const value = getIn(values, name) as string[] | string | null;
  const urls = Array.isArray(value) ? value : value ? [value] : [];
  const formError = submitCount > 0 ? getIn(errors, name) : undefined;
  const error = uploadError || (typeof formError === "string" ? formError : "");

  const save = (next: string[]) => setFieldValue(name, multiple ? next : (next[0] ?? ""));

  const handleFiles = async (files: File[]) => {
    if (!files.length) return;
    setUploadError("");
    setUploading(true);
    const added: string[] = [];
    try {
      for (const file of files) added.push((await upload(file).unwrap()).url);
    } catch (err) {
      setUploadError(apiErrorMessage(err, "That file could not be uploaded."));
    }
    if (added.length) await save(multiple ? [...urls, ...added] : added);
    setUploading(false);
  };

  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      {hint && <p className="mt-1 text-xs text-on-surface-variant">{hint}</p>}

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {urls.map((url, index) => (
          <div
            key={url}
            className="relative h-32 overflow-hidden rounded-control border border-outline-variant bg-surface-container"
          >
            {/\.pdf$/i.test(url) ? (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="flex h-full flex-col items-center justify-center gap-2 text-xs font-semibold"
              >
                <FaFilePdf className="text-3xl text-error" aria-hidden /> View PDF
              </a>
            ) : /\.(mp4|webm|mov)$/i.test(url) ? (
              <video src={url} controls preload="metadata" className="h-full w-full object-cover" />
            ) : (
              <Photo src={url} alt={`${label} ${index + 1}`} />
            )}
            <button
              type="button"
              aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
              onClick={() => save(urls.filter((item) => item !== url))}
              className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black"
            >
              <FaTimes size={12} />
            </button>
          </div>
        ))}

        {(multiple || !urls.length) && (
          <label
            className={`flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-control border-2 border-dashed px-3 text-center text-xs font-semibold transition focus-within:border-primary hover:border-primary hover:bg-primary-fixed ${
              error ? "border-error" : "border-outline-variant"
            } ${urls.length ? "" : "col-span-2 sm:col-span-4"}`}
          >
            {uploading ? (
              <FaSpinner className="animate-spin text-2xl text-primary-ink" aria-hidden />
            ) : (
              <FaCloudUploadAlt className="text-2xl text-primary-ink" aria-hidden />
            )}
            {uploading ? "Uploading..." : multiple ? "Add files" : "Choose a file"}
            <input
              type="file"
              accept={accept}
              multiple={multiple}
              disabled={uploading}
              aria-label={label}
              className="sr-only"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                void handleFiles(files);
              }}
            />
          </label>
        )}
      </div>
      {error && <p className="mt-2 text-xs font-medium text-error">{error}</p>}
    </div>
  );
}
