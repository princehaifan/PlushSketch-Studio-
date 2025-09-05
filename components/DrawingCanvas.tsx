import React, { useState, useRef, useCallback } from 'react';
import type { Point, Path, Layer } from '../types';

interface DrawingCanvasProps {
  layers: Layer[];
  onNewPath: (path: Path) => void;
  svgRef: React.RefObject<SVGSVGElement>;
  strokeWidth: number;
  brushMode: 'draw' | 'erase';
}

const DrawingCanvas: React.FC<DrawingCanvasProps> = ({ layers, onNewPath, svgRef, strokeWidth, brushMode }) => {
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<Path | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const getCoordinates = (event: React.MouseEvent | React.TouchEvent): Point | null => {
    const svgPoint = svgRef.current?.createSVGPoint();
    if (!containerRef.current || !svgPoint) return null;

    const rect = containerRef.current.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in event.nativeEvent) {
      clientX = event.nativeEvent.touches[0].clientX;
      clientY = event.nativeEvent.touches[0].clientY;
    } else {
      clientX = event.nativeEvent.clientX;
      clientY = event.nativeEvent.clientY;
    }

    svgPoint.x = clientX;
    svgPoint.y = clientY;
    
    const transformedPoint = svgPoint.matrixTransform(svgRef.current?.getScreenCTM()?.inverse());
    return { x: transformedPoint.x, y: transformedPoint.y };
  };

  const handleMouseDown = (event: React.MouseEvent | React.TouchEvent) => {
    event.preventDefault();
    const point = getCoordinates(event);
    if (!point) return;

    setIsDrawing(true);
    const color = brushMode === 'erase' ? 'white' : 'black';
    const newPath: Path = { points: [point], color: color, strokeWidth: strokeWidth };
    setCurrentPath(newPath);
  };

  const handleMouseMove = (event: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !currentPath) return;
    event.preventDefault();
    const point = getCoordinates(event);
    if (!point) return;
    
    setCurrentPath(prev => prev ? { ...prev, points: [...prev.points, point] } : null);
  };

  const handleMouseUp = () => {
    if (currentPath && currentPath.points.length > 1) {
      onNewPath(currentPath);
    }
    setIsDrawing(false);
    setCurrentPath(null);
  };

  const getPathData = (path: Path) => {
    if (path.points.length < 2) return '';
    const [start, ...rest] = path.points;
    return `M ${start.x} ${start.y} ` + rest.map(p => `L ${p.x} ${p.y}`).join(' ');
  };

  const cursorClass = brushMode === 'draw' ? 'cursor-crosshair' : 'cursor-cell';

  return (
    <div 
      ref={containerRef}
      className={`w-full aspect-square bg-white border-2 border-dashed border-gray-300 rounded-lg touch-none overflow-hidden ${cursorClass}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleMouseDown}
      onTouchMove={handleMouseMove}
      onTouchEnd={handleMouseUp}
    >
      <svg ref={svgRef} className="w-full h-full" viewBox="0 0 500 500">
        {/* Render paths from bottom layer to top */}
        {layers.slice().reverse().map(layer => (
          layer.visible && (
            <g key={layer.id}>
              {layer.paths.map((path, index) => (
                <path
                  key={index}
                  d={getPathData(path)}
                  stroke={path.color}
                  strokeWidth={path.strokeWidth}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </g>
          )
        ))}
        {currentPath && (
          <path
            d={getPathData(currentPath)}
            stroke={currentPath.color}
            strokeWidth={currentPath.strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </div>
  );
};

export default DrawingCanvas;