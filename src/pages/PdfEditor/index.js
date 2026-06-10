import React, { useState, useRef } from 'react';
import PdfViewer from './PdfViewer';
import PdfToolbar from './PdfToolbar';
import PdfTextEditor from './PdfTextEditor';
import PdfImageEditor from './PdfImageEditor';
import PdfAnnots from './PdfAnnots';
import PdfSaver from './PdfSaver';

import { Separator } from '../../components/ui/separator';
import { ScrollArea } from '../../components/ui/scroll-area';
import { Card, CardContent } from '../../components/ui/card';

const PdfEditor = () => {
  const [pdfFile, setPdfFile] = useState(null);
  const [scale, setScale] = useState(1.2);
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(0);

  const pdfBufferRef = useRef(null); // Store raw ArrayBuffer for reuse

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type === 'application/pdf') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const buffer = e.target.result;
        pdfBufferRef.current = buffer;
        setPdfFile(buffer);
        setCurrentPage(1);
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const handleZoomIn = () => setScale((prev) => prev + 0.2);
  const handleZoomOut = () => setScale((prev) => Math.max(0.5, prev - 0.2));
  const handlePrevPage = () => setCurrentPage((prev) => Math.max(1, prev - 1));
  const handleNextPage = () => setCurrentPage((prev) => Math.min(numPages, prev + 1));
  const handleReset = () => {
    setPdfFile(null);
    pdfBufferRef.current = null;
    setScale(1.2);
    setCurrentPage(1);
    setNumPages(0);
    document.querySelector('.pdf-viewer')?.querySelectorAll('.pdf-text-overlay, .pdf-image-overlay')?.forEach((el) => el.remove());
    document.querySelectorAll('.pdf-annot-layer')?.forEach((el) => el.remove());
  };

  return (
    <div className="flex flex-col h-screen dark:bg-slate-900 dark:text-slate-100">
      {/* Top Toolbar */}
      <div className="border-b bg-white dark:bg-slate-800 p-4 shadow-sm">
        <PdfToolbar
          onUpload={handleUpload}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onReset={handleReset}
          currentZoom={scale}
          currentPage={currentPage}
          numPages={numPages}
          onPrevPage={handlePrevPage}
          onNextPage={handleNextPage}
        />
      </div>

      {/* Viewer + Tools */}
      <div className="flex flex-1 overflow-hidden">
        {/* Viewer */}
        <div className="flex-1 p-6 overflow-auto bg-background">
          <Card className="w-full h-full shadow-lg">
            <CardContent className="p-4 h-full">
              {pdfFile ? (
                <PdfViewer
                  file={pdfFile}
                  scale={scale}
                  page={currentPage}
                  setNumPages={setNumPages}
                />
              ) : (
                <div className="text-center text-sm text-muted-foreground py-20">
                  Upload a PDF to start editing.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <aside className="w-80 border-l bg-white dark:bg-slate-800 p-4 overflow-y-auto">
          <ScrollArea className="h-full space-y-6 pr-2">
            <PdfTextEditor />
            <Separator />
            <PdfImageEditor />
            <Separator />
            <PdfAnnots />
            <Separator />
            <PdfSaver />
          </ScrollArea>
        </aside>
      </div>
    </div>
  );
};

export default PdfEditor;