import React, { useRef, useEffect, useState } from 'react';

const PdfAnnots = () => {
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#EF4444'); // default: red
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const viewerRef = useRef(null);

  useEffect(() => {
    const viewer = document.querySelector('.pdf-viewer');
    if (!viewer || canvasRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'pdf-annot-layer';
    canvas.style.position = 'absolute';
    canvas.style.left = 0;
    canvas.style.top = 0;
    canvas.style.zIndex = 20;
    canvas.style.pointerEvents = 'auto';

    canvas.width = viewer.offsetWidth;
    canvas.height = viewer.offsetHeight;

    viewer.style.position = 'relative';
    viewer.appendChild(canvas);

    canvasRef.current = canvas;
    ctxRef.current = canvas.getContext('2d');
    ctxRef.current.lineCap = 'round';
    ctxRef.current.lineWidth = 2;

    const resizeObserver = new ResizeObserver(() => {
      canvas.width = viewer.offsetWidth;
      canvas.height = viewer.offsetHeight;
    });

    resizeObserver.observe(viewer);
    viewerRef.current = viewer;

    return () => {
      resizeObserver.disconnect();
      viewer.removeChild(canvas);
    };
  }, []);

  const startDrawing = (e) => {
    setIsDrawing(true);
    const ctx = ctxRef.current;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(e.offsetX, e.offsetY);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const ctx = ctxRef.current;
    ctx.lineTo(e.offsetX, e.offsetY);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    ctxRef.current.closePath();
  };

  const clearCanvas = () => {
    const ctx = ctxRef.current;
    if (ctx) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);

    return () => {
      canvas.removeEventListener('mousedown', startDrawing);
      canvas.removeEventListener('mousemove', draw);
      canvas.removeEventListener('mouseup', stopDrawing);
      canvas.removeEventListener('mouseleave', stopDrawing);
    };
  }, [isDrawing, color]);

  return (
    <div className="pdf-tool">
      <h4>Annotations</h4>
      <label style={{ fontSize: '14px' }}>
        Pen Color:
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          style={{ marginLeft: '8px' }}
        />
      </label>
      <button onClick={clearCanvas} style={{ marginTop: '10px' }}>
        Clear Annotations
      </button>
    </div>
  );
};

export default PdfAnnots;
