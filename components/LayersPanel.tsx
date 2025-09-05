import React from 'react';
import type { Layer } from '../types';
import { PlusIcon, TrashIcon, EyeIcon, EyeOffIcon, ChevronUpIcon, ChevronDownIcon } from './icons';

interface LayersPanelProps {
  layers: Layer[];
  activeLayerId: string;
  onAddLayer: () => void;
  onDeleteLayer: (id: string) => void;
  onReorderLayer: (id: string, direction: 'up' | 'down') => void;
  onToggleVisibility: (id: string) => void;
  onSelectLayer: (id: string) => void;
}

const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  activeLayerId,
  onAddLayer,
  onDeleteLayer,
  onReorderLayer,
  onToggleVisibility,
  onSelectLayer,
}) => {
  return (
    <div className="bg-gray-100 rounded-lg p-3 flex flex-col h-full">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-semibold text-gray-700">Layers</h3>
        <button onClick={onAddLayer} className="flex items-center gap-1 text-sm py-1 px-2 bg-white rounded-md shadow-sm hover:bg-gray-200">
          <PlusIcon className="w-4 h-4" />
          Add
        </button>
      </div>
      <div className="flex-grow space-y-2 overflow-y-auto">
        {layers.map((layer, index) => (
          <div
            key={layer.id}
            onClick={() => onSelectLayer(layer.id)}
            className={`flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors ${
              activeLayerId === layer.id ? 'bg-pink-200 ring-2 ring-pink-400' : 'bg-white hover:bg-gray-50'
            }`}
          >
            <button onClick={(e) => { e.stopPropagation(); onToggleVisibility(layer.id); }} className="p-1">
              {layer.visible ? <EyeIcon className="w-5 h-5 text-gray-600" /> : <EyeOffIcon className="w-5 h-5 text-gray-400" />}
            </button>
            <span className="flex-grow font-medium truncate text-gray-800">{layer.name}</span>
            <div className="flex items-center">
                <button onClick={(e) => { e.stopPropagation(); onReorderLayer(layer.id, 'up');}} disabled={index === 0} className="p-1 disabled:opacity-30"><ChevronUpIcon className="w-4 h-4" /></button>
                <button onClick={(e) => { e.stopPropagation(); onReorderLayer(layer.id, 'down');}} disabled={index === layers.length - 1} className="p-1 disabled:opacity-30"><ChevronDownIcon className="w-4 h-4" /></button>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Are you sure you want to delete "${layer.name}"?`)) {
                  onDeleteLayer(layer.id);
                }
              }}
              disabled={layers.length <= 1}
              className="p-1 text-red-500 hover:text-red-700 disabled:text-gray-300"
            >
              <TrashIcon className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LayersPanel;