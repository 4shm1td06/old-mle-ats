import React, { useState, useEffect } from 'react';

const PdfImageEditor = () => {
  const [images, setImages] = useState([]);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const newImage = {
        src: e.target.result,
        x: 120,
        y: 120,
        width: 100,
        height: 100,
      };
      setImages((prev) => [...prev, newImage]);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const container = document.querySelector('.pdf-viewer');
    if (!container) return;

    container.querySelectorAll('.pdf-image-overlay').forEach((el) => el.remove());

    images.forEach((img, index) => {
      const imgEl = document.createElement('img');
      imgEl.src = img.src;
      imgEl.className = 'pdf-image-overlay';
      imgEl.style.position = 'absolute';
      imgEl.style.left = img.x + 'px';
      imgEl.style.top = img.y + 'px';
      imgEl.style.width = img.width + 'px';
      imgEl.style.height = img.height + 'px';
      imgEl.style.cursor = 'move';
      imgEl.style.zIndex = 11;

      imgEl.onmousedown = (e) => {
        setDragIndex(index);
        setDragOffset({
          x: e.clientX - img.x,
          y: e.clientY - img.y,
        });
      };

      container.appendChild(imgEl);
    });

    const handleMouseMove = (e) => {
      if (dragIndex !== null) {
        const updated = [...images];
        updated[dragIndex] = {
          ...updated[dragIndex],
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y,
        };
        setImages(updated);
      }
    };

    const handleMouseUp = () => setDragIndex(null);

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [images, dragIndex, dragOffset]);

  return (
    <div className="pdf-tool">
      <h4>Image Tool</h4>
      <input type="file" accept="image/*" onChange={handleImageUpload} />
    </div>
  );
};

export default PdfImageEditor;
