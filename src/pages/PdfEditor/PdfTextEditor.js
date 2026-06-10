import React, { useState, useEffect } from 'react';

const PdfTextEditor = () => {
  const [textItems, setTextItems] = useState([]);
  const [currentText, setCurrentText] = useState('');
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Add a new text item
  const handleAddText = () => {
    if (!currentText.trim()) return;
    const newItem = {
      text: currentText,
      x: 100,
      y: 100,
    };
    setTextItems([...textItems, newItem]);
    setCurrentText('');
  };

  // Mount text layers on top of canvas
  useEffect(() => {
    const container = document.querySelector('.pdf-viewer');
    if (!container) return;

    // Clear old overlays
    container.querySelectorAll('.pdf-text-overlay').forEach(el => el.remove());

    textItems.forEach((item, index) => {
      const div = document.createElement('div');
      div.className = 'pdf-text-overlay';
      div.textContent = item.text;
      div.style.position = 'absolute';
      div.style.left = item.x + 'px';
      div.style.top = item.y + 'px';
      div.style.fontSize = '16px';
      div.style.cursor = 'move';
      div.style.userSelect = 'none';
      div.style.color = '#222';
      div.style.background = 'transparent';

      // Drag handlers
      div.onmousedown = (e) => {
        setDragIndex(index);
        setDragOffset({
          x: e.clientX - item.x,
          y: e.clientY - item.y,
        });
      };

      container.appendChild(div);
    });

    const handleMouseMove = (e) => {
      if (dragIndex !== null) {
        const updatedItems = [...textItems];
        updatedItems[dragIndex] = {
          ...updatedItems[dragIndex],
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y,
        };
        setTextItems(updatedItems);
      }
    };

    const handleMouseUp = () => {
      setDragIndex(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [textItems, dragIndex, dragOffset]);

  return (
    <div className="pdf-tool">
      <h4>Text Tool</h4>
      <input
        type="text"
        value={currentText}
        onChange={(e) => setCurrentText(e.target.value)}
        placeholder="Enter text"
        style={{ width: '100%', marginBottom: '8px' }}
      />
      <button onClick={handleAddText}>Add Text</button>
    </div>
  );
};

export default PdfTextEditor;
