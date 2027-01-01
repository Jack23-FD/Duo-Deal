import { useEffect, useRef, useState } from 'react';
import { Modal, Slider, Typography } from 'antd';
import { ZoomIn, ZoomOut } from 'lucide-react';

const { Text } = Typography;

const FRAME_OPTIONS = [
  { id: 'none', label: 'Original', ring: 'none' },
  { id: 'orange', label: 'Orange', ring: '#ff8c00' },
  { id: 'blue', label: 'Blue', ring: '#007bff' },
];

const PREVIEW_SIZE = 210;
const OUTPUT_SIZE = 256;

const PhotoCropModal = ({ open, imageSrc, onCancel, onApply }) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [frameId, setFrameId] = useState('none');
  const [imgSize, setImgSize] = useState({ w: 1, h: 1 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, baseX: 0, baseY: 0 });

  useEffect(() => {
    if (!open || !imageSrc) return;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFrameId('none');
    const img = new Image();
    img.onload = () => setImgSize({ w: img.width || 1, h: img.height || 1 });
    img.src = imageSrc;
  }, [open, imageSrc]);

  const baseScale = Math.max(PREVIEW_SIZE / imgSize.w, PREVIEW_SIZE / imgSize.h);
  const displayScale = baseScale * zoom;
  const maxPanX = Math.max(0, (imgSize.w * displayScale - PREVIEW_SIZE) / 2);
  const maxPanY = Math.max(0, (imgSize.h * displayScale - PREVIEW_SIZE) / 2);

  const clampPan = (nx, ny) => ({
    x: Math.max(-maxPanX, Math.min(maxPanX, nx)),
    y: Math.max(-maxPanY, Math.min(maxPanY, ny)),
  });

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: pan.x,
      baseY: pan.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan(clampPan(dragRef.current.baseX + dx, dragRef.current.baseY + dy));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleZoomChange = (val) => {
    setZoom(val);
    const nextScale = baseScale * val;
    const nextMaxX = Math.max(0, (imgSize.w * nextScale - PREVIEW_SIZE) / 2);
    const nextMaxY = Math.max(0, (imgSize.h * nextScale - PREVIEW_SIZE) / 2);
    setPan((prev) => ({
      x: Math.max(-nextMaxX, Math.min(nextMaxX, prev.x)),
      y: Math.max(-nextMaxY, Math.min(nextMaxY, prev.y)),
    }));
  };

  const handleApply = () => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      const ratio = OUTPUT_SIZE / PREVIEW_SIZE;
      const drawW = img.width * displayScale * ratio;
      const drawH = img.height * displayScale * ratio;
      const drawX = (OUTPUT_SIZE - drawW) / 2 + pan.x * ratio;
      const drawY = (OUTPUT_SIZE - drawH) / 2 + pan.y * ratio;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      if (frameId !== 'none') {
        const ringWidth = 14;
        ctx.save();
        ctx.beginPath();
        ctx.arc(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, OUTPUT_SIZE / 2 - ringWidth / 2, 0, Math.PI * 2);
        ctx.lineWidth = ringWidth;
        if (frameId === 'orange') {
          ctx.strokeStyle = '#ff8c00';
        } else {
          ctx.strokeStyle = '#007bff';
        }
        ctx.stroke();
        ctx.restore();
      }

      onApply(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.src = imageSrc;
  };

  const activeFrame = FRAME_OPTIONS.find((f) => f.id === frameId) || FRAME_OPTIONS[0];

  return (
    <Modal
      title="Adjust Photo & Frame"
      open={open}
      onCancel={onCancel}
      onOk={handleApply}
      okText="Apply Photo"
      okButtonProps={{ style: { background: 'var(--primary-orange)', border: 'none' } }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 0 4px' }}>
        {/* Circular Drag-to-Position Frame */}
        <div
          style={{
            padding: 6,
            borderRadius: '50%',
            background: activeFrame.ring === 'none' ? '#ffffff' : activeFrame.ring,
            boxShadow: 'var(--neu-shadow-sm)',
            marginBottom: 14,
          }}
        >
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: PREVIEW_SIZE,
              height: PREVIEW_SIZE,
              borderRadius: '50%',
              overflow: 'hidden',
              position: 'relative',
              background: '#f1f5f9',
              cursor: 'grab',
              touchAction: 'none',
              userSelect: 'none',
            }}
          >
            {imageSrc && (
              <img
                src={imageSrc}
                alt="Crop preview"
                draggable={false}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: imgSize.w * displayScale,
                  height: imgSize.h * displayScale,
                  maxWidth: 'none',
                  transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px))`,
                  pointerEvents: 'none',
                }}
              />
            )}
          </div>
        </div>

        <Text style={{ fontSize: 12, color: 'var(--text-gray)', marginBottom: 10 }}>
          Drag photo to reposition inside the circle
        </Text>

        {/* Zoom Slider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', maxWidth: 260, marginBottom: 16 }}>
          <ZoomOut size={16} color="var(--text-gray)" />
          <Slider
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={handleZoomChange}
            style={{ flex: 1, margin: 0 }}
          />
          <ZoomIn size={16} color="var(--primary-orange)" />
        </div>

        {/* LinkedIn-style Frame Selector */}
        <div style={{ width: '100%' }}>
          <Text strong style={{ display: 'block', fontSize: 13, color: 'var(--text-dark)', marginBottom: 8, textAlign: 'center' }}>
            Choose Frame
          </Text>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            {FRAME_OPTIONS.map((opt) => {
              const selected = opt.id === frameId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFrameId(opt.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 12,
                    border: selected ? '1.5px solid var(--primary-orange)' : 'var(--neu-border)',
                    outline: 'none',
                    background: 'var(--neu-surface)',
                    boxShadow: selected ? 'var(--neu-inset)' : 'var(--neu-shadow-sm)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'var(--text-dark)',
                    fontFamily: 'inherit',
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      border: opt.ring === 'none' ? '2px solid #cbd5e1' : 'none',
                      background: opt.ring === 'none' ? '#fff' : opt.ring,
                      display: 'inline-block',
                    }}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default PhotoCropModal;
