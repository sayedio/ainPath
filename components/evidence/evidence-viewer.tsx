"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import type { Evidence } from "@/lib/types";

export function EvidenceViewer({
  evidence,
  fileUrl,
  highlightPage,
}: {
  evidence: Evidence;
  fileUrl: string;
  highlightPage?: number;
}) {
  const { t, T, fmt } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(highlightPage ?? 1);
  const [pageCount, setPageCount] = useState(evidence.pages.length || 1);
  const [err, setErr] = useState<string | null>(null);
  const isPdf = evidence.mime === "application/pdf" || /\.pdf$/i.test(evidence.filename);
  const isImg = evidence.mime.startsWith("image/");

  useEffect(() => {
    if (!isPdf || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const doc = await pdfjs.getDocument(fileUrl).promise;
        if (cancelled) return;
        setPageCount(doc.numPages);
        const p = await doc.getPage(Math.min(page, doc.numPages));
        const viewport = p.getViewport({ scale: 1.15 });
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        await p.render({ canvasContext: ctx, viewport } as Parameters<typeof p.render>[0]).promise;
      } catch {
        if (!cancelled) setErr("pdf-load-failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fileUrl, isPdf, page]);

  const pageMeta = evidence.pages.find((p) => p.page === page);

  return (
    <div className="rounded-lg border border-border/70 bg-background/60 p-3">
      {isImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={fileUrl} alt={evidence.filename} className="mt-3 max-h-[420px] w-full object-contain" />
      ) : isPdf ? (
        <div className="mt-3 overflow-auto">
          {err ? (
            <p className="text-sm text-muted-foreground">
              <a href={fileUrl} target="_blank" rel="noreferrer" className="text-primary underline">
                {t.docs.view}
              </a>
            </p>
          ) : (
            <canvas ref={canvasRef} className="mx-auto max-w-full" />
          )}
          {pageCount > 1 && (
            <div className="mt-2 flex items-center justify-center gap-2 text-sm">
              <button
                type="button"
                aria-label={T("Previous page", "আগের পৃষ্ঠা")}
                className="size-11 rounded-lg border hover:bg-muted disabled:opacity-40"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ←
              </button>
              <span>
                {fmt("{n} / {total}", { n: page, total: pageCount })}
              </span>
              <button
                type="button"
                aria-label={T("Next page", "পরের পৃষ্ঠা")}
                className="size-11 rounded-lg border hover:bg-muted disabled:opacity-40"
                disabled={page >= pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                →
              </button>
            </div>
          )}
        </div>
      ) : (
        <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap text-sm text-muted-foreground">
          {pageMeta?.text?.slice(0, 2000) || "—"}
        </pre>
      )}

    </div>
  );
}
