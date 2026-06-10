import React from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent, CardHeader } from '../../components/ui/card';
import { Label } from '../../components/ui/label';

const PdfToolbar = ({
  onUpload,
  onZoomIn,
  onZoomOut,
  onReset,
  currentZoom,
  numPages,
  currentPage,
  onPrevPage,
  onNextPage,
}) => {
  return (
    <Card className="mb-4 shadow-sm dark:bg-slate-800">
      <CardHeader className="pb-2">
        <h4 className="text-sm font-semibold text-muted-foreground">PDF Toolbar</h4>
      </CardHeader>

      <CardContent className="flex flex-wrap gap-4 items-center justify-between">
        {/* File Upload */}
        <div className="flex items-center gap-2">
          <Label htmlFor="pdf-upload" className="text-sm whitespace-nowrap">
            Upload PDF
          </Label>
          <Input
            id="pdf-upload"
            type="file"
            accept="application/pdf"
            onChange={onUpload}
            className="w-48"
          />
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onZoomOut} title="Zoom Out">
            ➖
          </Button>
          <span className="text-sm w-12 text-center font-mono">{Math.round(currentZoom * 100)}%</span>
          <Button variant="outline" onClick={onZoomIn} title="Zoom In">
            ➕
          </Button>
        </div>

        {/* Page Navigation */}
        {numPages > 0 && (
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onPrevPage} disabled={currentPage <= 1}>
              ⬅️
            </Button>
            <span className="text-sm font-mono">
              Page {currentPage} / {numPages}
            </span>
            <Button variant="secondary" onClick={onNextPage} disabled={currentPage >= numPages}>
              ➡️
            </Button>
          </div>
        )}

        {/* Clear */}
        <Button variant="destructive" onClick={onReset} title="Clear All">
          🗑️ Clear
        </Button>
      </CardContent>
    </Card>
  );
};

export default PdfToolbar;
