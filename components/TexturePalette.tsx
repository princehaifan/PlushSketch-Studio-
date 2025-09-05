
import React from 'react';
import type { Texture } from '../types';

interface TexturePaletteProps {
  textures: Texture[];
  selectedTexture: Texture;
  onSelectTexture: (texture: Texture) => void;
}

const TexturePalette: React.FC<TexturePaletteProps> = ({ textures, selectedTexture, onSelectTexture }) => {
  return (
    <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-3">
      {textures.map((texture) => (
        <button
          key={texture.id}
          onClick={() => onSelectTexture(texture)}
          className={`relative aspect-square rounded-lg overflow-hidden focus:outline-none transition-all duration-200 ${
            selectedTexture.id === texture.id 
              ? 'ring-4 ring-pink-500 ring-offset-2' 
              : 'ring-2 ring-transparent hover:ring-pink-300'
          }`}
          aria-label={`Select ${texture.name} texture`}
        >
          <img
            src={texture.thumbnailUrl}
            alt={texture.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black bg-opacity-20 flex items-end justify-center p-1">
            <span className="text-white text-xs font-semibold text-center leading-tight drop-shadow-md">{texture.name}</span>
          </div>
        </button>
      ))}
    </div>
  );
};

export default TexturePalette;
