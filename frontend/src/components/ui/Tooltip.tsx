import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import './Tooltip.css';

interface TooltipProps {
  /** Content to render inside the tooltip */
  content: ReactNode;
  /** Horizontal position in pixels (viewport-relative) */
  x: number;
  /** Vertical position in pixels (viewport-relative) */
  y: number;
  /** Whether the tooltip is visible */
  visible: boolean;
}

export function Tooltip({ content, x, y, visible }: TooltipProps) {
  if (!visible) return null;

  return createPortal(
    <div
      className="tooltip"
      role="tooltip"
      style={{
        left: `${x}px`,
        top: `${y}px`,
      }}
    >
      <div className="tooltip-content">{content}</div>
    </div>,
    document.body,
  );
}
