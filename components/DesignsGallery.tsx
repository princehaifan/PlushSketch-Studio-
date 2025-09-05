import React from 'react';
import type { SavedDesign } from '../types';
import { TEXTURES } from '../constants';
import { TrashIcon, LoadIcon, LayerIcon, GalleryIcon as ImageIcon } from './icons';

interface DesignsGalleryProps {
  designs: SavedDesign[];
  onLoad: (design: SavedDesign) => void;
  onDelete: (id: string) => void;
}

const DesignsGallery: React.FC<DesignsGalleryProps> = ({ designs, onLoad, onDelete }) => {

  const format_date = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (designs.length === 0) {
    return (
      <div className="text-center text-gray-500 p-8 bg-white rounded-2xl shadow-lg">
        <div className="w-24 h-24 mx-auto mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-full h-full text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v8a2 2 0 002 2h4a2 2 0 002-2V7a2 2 0 00-2-2h-4a2 2 0 00-2 2z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7" />
            </svg>
        </div>
        <h3 className="text-2xl font-semibold">Your gallery is empty</h3>
        <p className="mt-2">Go back to the creator, make a plushie, and save it to see it here!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {designs.slice().reverse().map((design) => {
        const texture = TEXTURES.find(t => t.id === design.textureId);
        return (
          <div key={design.id} className="bg-white rounded-lg shadow-md overflow-hidden flex flex-col group">
            <div className="aspect-square bg-gray-200 relative">
              <img src={design.generatedImageUrl} alt="Saved plushie design" className="w-full h-full object-cover" />
              {/* Fix: Moved title attribute to parent div to resolve TypeScript error on SVG components. */}
              <div
                className="absolute top-2 right-2 bg-black bg-opacity-50 text-white p-1 rounded-full"
                title={design.source.type === 'draw' ? 'Created from drawing' : 'Created from upload'}
              >
                {design.source.type === 'draw' ? <LayerIcon className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
              </div>
            </div>
            <div className="p-4 flex-grow flex flex-col">
              <p className="text-sm text-gray-500">{format_date(design.createdAt)}</p>
              <h4 className="text-lg font-semibold text-gray-800 mt-1">
                Texture: <span className="font-bold text-pink-500">{texture?.name || 'Unknown'}</span>
              </h4>
               <div className="mt-auto pt-4 flex gap-2">
                 <button 
                    onClick={() => onLoad(design)}
                    className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-blue-500 text-white font-semibold rounded-md hover:bg-blue-600 transition-colors"
                >
                    <LoadIcon className="w-5 h-5"/>
                    <span>Load</span>
                 </button>
                 <button 
                    onClick={() => {
                        if (window.confirm('Are you sure you want to delete this design?')) {
                            onDelete(design.id);
                        }
                    }}
                    className="py-2 px-3 bg-red-500 text-white font-semibold rounded-md hover:bg-red-600 transition-colors"
                 >
                    <TrashIcon className="w-5 h-5"/>
                 </button>
               </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default DesignsGallery;