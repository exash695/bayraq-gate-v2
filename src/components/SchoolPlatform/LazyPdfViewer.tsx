import React from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

if (typeof window !== "undefined") {
  try {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  } catch (e) {
    console.warn("Could not set pdfjs workerSrc:", e);
  }
}

export { Document, Page, pdfjs };

export interface LazyPdfDocumentViewProps {
  file: any;
  options?: any;
  numPages: number | null;
  pageNumber?: number;
  scale?: number;
  height?: number;
  width?: number;
  onLoadSuccess: (info: { numPages: number }) => void;
  onLoadProgress?: (progress: { loaded: number; total: number }) => void;
  onLoadError?: (error: any) => void;
  onSourceError?: (error: any) => void;
  onRenderSuccess?: () => void;
  loading?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  renderAllPages?: boolean;
  pageClassName?: string;
  renderPageLoading?: (index: number) => React.ReactNode;
}

export const LazyPdfDocumentView: React.FC<LazyPdfDocumentViewProps> = ({
  file,
  options,
  numPages,
  pageNumber = 1,
  scale,
  height,
  width,
  onLoadSuccess,
  onLoadProgress,
  onLoadError,
  onSourceError,
  onRenderSuccess,
  loading,
  error = null,
  className = "",
  renderAllPages = false,
  pageClassName = "",
  renderPageLoading,
}) => {
  return (
    <Document
      file={file}
      options={options}
      onLoadSuccess={onLoadSuccess}
      onLoadProgress={onLoadProgress}
      onLoadError={onLoadError}
      onSourceError={onSourceError}
      loading={loading}
      error={error}
      className={className}
    >
      {renderAllPages ? (
        numPages && numPages > 0 ? (
          Array.from(new Array(numPages), (_el, index) => (
            <div key={`page_${index + 1}`} className="flex justify-center w-full px-1">
              <Page
                pageNumber={index + 1}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                width={width}
                className={pageClassName}
                loading={renderPageLoading ? renderPageLoading(index) : undefined}
              />
            </div>
          ))
        ) : null
      ) : (
        <Page
          pageNumber={pageNumber}
          scale={scale}
          renderTextLayer={false}
          renderAnnotationLayer={false}
          height={height}
          width={width}
          onRenderSuccess={onRenderSuccess}
          className={pageClassName}
        />
      )}
    </Document>
  );
};

export default LazyPdfDocumentView;
