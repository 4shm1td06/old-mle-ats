import React from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const PdfSaver = () => {
  const handleSavePdf = async () => {
    const viewer = document.querySelector('.pdf-viewer');
    if (!viewer) {
      alert('PDF viewer not found');
      return;
    }

    // Capture the PDF viewer area including overlays
    const canvas = await html2canvas(viewer, {
      scale: 2, // better quality
      useCORS: true
    });

    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [canvas.width, canvas.height],
    });

    pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width, canvas.height);
    pdf.save('annotated.pdf');
  };

  return (
    <div className="pdf-tool">
      <h4>Export</h4>
      <button onClick={handleSavePdf}>Download PDF</button>
    </div>
  );
};

export default PdfSaver;
