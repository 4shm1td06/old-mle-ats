import React, { useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

const PdfViewer = ({ file, scale, page, setNumPages }) => {
  const canvasRef = useRef(null);
  const pdfRef = useRef(null); // Store loaded PDF instance

  useEffect(() => {
    const loadPdf = async () => {
      if (!file) return;

      try {
        const loadingTask = pdfjsLib.getDocument({ data: file });
        const pdf = await loadingTask.promise;
        pdfRef.current = pdf;
        setNumPages(pdf.numPages);
        renderPage(page, pdf);
      } catch (err) {
        console.error('Error loading PDF:', err);
      }
    };

    loadPdf();
  }, [file]);

  useEffect(() => {
    if (pdfRef.current) {
      renderPage(page, pdfRef.current);
    }
  }, [page, scale]);

  const renderPage = async (pageNum, pdf) => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    const pdfPage = await pdf.getPage(pageNum);
    const viewport = pdfPage.getViewport({ scale });

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await pdfPage.render({
      canvasContext: context,
      viewport,
    }).promise;
  };

  return (
    <div className="pdf-viewer">
      {!file ? (
        <p style={{ textAlign: 'center', marginTop: '2rem' }}>Upload a PDF to begin editing</p>
      ) : (
        <canvas ref={canvasRef} style={{ display: 'block', margin: '0 auto', background: '#fff', boxShadow: '0 0 10px rgba(0,0,0,0.1)' }} />
      )}
    </div>
  );
};

export default PdfViewer;
