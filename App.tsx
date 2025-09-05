import React, { useState, useCallback, useRef, useEffect } from 'react';
import type { Path, Texture, SavedDesign, Layer } from './types';
import { TEXTURES } from './constants';
import DrawingCanvas from './components/DrawingCanvas';
import TexturePalette from './components/TexturePalette';
import PlushiePreview from './components/PlushiePreview';
import DesignsGallery from './components/DesignsGallery';
import LayersPanel from './components/LayersPanel';
import ImageUploader from './components/ImageUploader';
import { UndoIcon, RedoIcon, ClearIcon, PencilIcon, EraserIcon, SaveIcon, GalleryIcon, PlusIcon, MinusIcon } from './components/icons';
import { generatePlushieImage } from './services/geminiService';

const LOCAL_STORAGE_KEY = 'plushsketch_designs_v2';

const createNewLayer = (): Layer => ({
  id: `l-${Date.now()}`,
  name: `Layer ${Math.floor(Date.now() / 1000)}`,
  paths: [],
  visible: true,
});

const App: React.FC = () => {
  const [layers, setLayers] = useState<Layer[]>([createNewLayer()]);
  const [activeLayerId, setActiveLayerId] = useState<string>(layers[0].id);
  
  const [history, setHistory] = useState<Layer[][]>([layers]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [selectedTexture, setSelectedTexture] = useState<Texture>(TEXTURES[0]);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [strokeWidth, setStrokeWidth] = useState<number>(8);
  const [brushMode, setBrushMode] = useState<'draw' | 'erase'>('draw');
  
  const [view, setView] = useState<'creator' | 'gallery'>('creator');
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);

  const [inputMode, setInputMode] = useState<'draw' | 'upload'>('draw');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    try {
      const storedDesigns = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedDesigns) {
        setSavedDesigns(JSON.parse(storedDesigns));
      }
    } catch (e) {
      console.error("Failed to load designs from localStorage", e);
    }
  }, []);

  const updateLayers = (newLayers: Layer[], newActiveLayerId?: string) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newLayers);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setLayers(newLayers);
    if(newActiveLayerId) setActiveLayerId(newActiveLayerId);
  };

  const handleNewPath = (newPath: Path) => {
    const newLayers = layers.map(layer => {
      if (layer.id === activeLayerId) {
        return { ...layer, paths: [...layer.paths, newPath] };
      }
      return layer;
    });
    updateLayers(newLayers);
  };

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setLayers(history[newIndex]);
      if (!history[newIndex].find(l => l.id === activeLayerId)) {
        setActiveLayerId(history[newIndex][0]?.id);
      }
    }
  }, [history, historyIndex, activeLayerId]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setLayers(history[newIndex]);
       if (!history[newIndex].find(l => l.id === activeLayerId)) {
        setActiveLayerId(history[newIndex][0]?.id);
      }
    }
  }, [history, historyIndex, activeLayerId]);

  const handleClear = useCallback(() => {
    const newLayers = layers.map(l => l.id === activeLayerId ? {...l, paths: []} : l);
    updateLayers(newLayers);
  }, [layers, activeLayerId]);
  
  const handleAddLayer = () => {
    const newLayer = createNewLayer();
    const newLayers = [newLayer, ...layers];
    updateLayers(newLayers, newLayer.id);
  };

  const handleDeleteLayer = (id: string) => {
    if (layers.length <= 1) {
      alert("You must have at least one layer.");
      return;
    }
    const newLayers = layers.filter(l => l.id !== id);
    let newActiveId = activeLayerId;
    if (activeLayerId === id) {
      newActiveId = newLayers[0]?.id;
    }
    updateLayers(newLayers, newActiveId);
  };

  const handleReorderLayer = (id: string, direction: 'up' | 'down') => {
    const index = layers.findIndex(l => l.id === id);
    if (index === -1) return;

    const newLayers = [...layers];
    if (direction === 'up' && index > 0) {
      [newLayers[index - 1], newLayers[index]] = [newLayers[index], newLayers[index-1]];
    } else if (direction === 'down' && index < layers.length - 1) {
      [newLayers[index + 1], newLayers[index]] = [newLayers[index], newLayers[index+1]];
    }
    updateLayers(newLayers);
  };

  const handleToggleVisibility = (id: string) => {
    const newLayers = layers.map(l => l.id === id ? {...l, visible: !l.visible} : l);
    // Don't add visibility toggle to history, it's a transient view state
    setLayers(newLayers);
  };

  const svgElementToString = (svgNode: SVGSVGElement): string => {
    const clone = svgNode.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.style.backgroundColor = 'white';
    return new XMLSerializer().serializeToString(clone);
  };

  const dataUrlToBase64 = (dataUrl: string): string => {
    return dataUrl.split(',')[1];
  };
  
  const handleGeneratePlushie = useCallback(async () => {
    const hasDrawing = layers.some(l => l.paths.length > 0 && l.visible);
    if (inputMode === 'draw' && !hasDrawing) {
      setError("Please draw something before generating a plushie!");
      return;
    }
    if (inputMode === 'upload' && !uploadedImage) {
      setError("Please upload an image first.");
      return;
    }
     if (inputMode === 'draw' && !svgRef.current) {
      setError("Drawing reference not found.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedImageUrl(null);

    try {
      let base64Image: string;
      if (inputMode === 'draw') {
        const svgString = svgElementToString(svgRef.current!);
        const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = url;
        });
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        canvas.width = 500;
        canvas.height = 500;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(image, 0, 0);
        base64Image = dataUrlToBase64(canvas.toDataURL('image/png'));
      } else {
        base64Image = dataUrlToBase64(uploadedImage!);
      }

      const generatedImage = await generatePlushieImage(base64Image, selectedTexture.promptText, inputMode === 'draw');
      setGeneratedImageUrl(`data:image/png;base64,${generatedImage}`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred during plushie generation.");
    } finally {
      setIsLoading(false);
    }
  }, [layers, selectedTexture, inputMode, uploadedImage]);
  
  const handleSaveDesign = () => {
    if (!generatedImageUrl) {
      alert("Please generate a plushie before saving.");
      return;
    }

    const designSource: SavedDesign['source'] = inputMode === 'draw' 
        ? { type: 'draw', layers: layers }
        : { type: 'upload', imageBase64: uploadedImage! };


    const newDesign: SavedDesign = {
      id: Date.now().toString(),
      source: designSource,
      textureId: selectedTexture.id,
      generatedImageUrl: generatedImageUrl,
      createdAt: new Date().toISOString(),
    };

    const updatedDesigns = [...savedDesigns, newDesign];
    setSavedDesigns(updatedDesigns);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedDesigns));
    alert("Design saved!");
  };

  const handleDeleteDesign = (id: string) => {
    const updatedDesigns = savedDesigns.filter(design => design.id !== id);
    setSavedDesigns(updatedDesigns);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedDesigns));
  };

  const handleLoadDesign = (design: SavedDesign) => {
    const texture = TEXTURES.find(t => t.id === design.textureId) || TEXTURES[0];
    setSelectedTexture(texture);
    setGeneratedImageUrl(design.generatedImageUrl);
    
    if (design.source.type === 'draw') {
      setInputMode('draw');
      setLayers(design.source.layers);
      setActiveLayerId(design.source.layers[0]?.id || createNewLayer().id);
      setUploadedImage(null);
      setHistory([design.source.layers]);
      setHistoryIndex(0);
    } else { // 'upload'
      setInputMode('upload');
      setUploadedImage(design.source.imageBase64);
      const initialLayers = [createNewLayer()];
      setLayers(initialLayers);
      setActiveLayerId(initialLayers[0].id);
      setHistory([initialLayers]);
      setHistoryIndex(0);
    }
    setError(null);
    setView('creator');
  };

  return (
    <div className="min-h-screen flex flex-col font-sans p-4 bg-gray-50 text-gray-800">
      <header className="text-center mb-6 relative">
        <h1 className="text-4xl font-bold text-pink-500">PlushSketch Studio</h1>
        <p className="text-lg text-gray-600 mt-2">Draw your dream plushie and bring it to life!</p>
        <div className="absolute top-0 right-0">
          <button 
            onClick={() => setView(view === 'creator' ? 'gallery' : 'creator')}
            className="flex items-center gap-2 py-2 px-4 bg-white rounded-lg shadow-md hover:bg-gray-100 transition-colors"
          >
            {view === 'creator' ? (
              <>
                <GalleryIcon className="w-6 h-6 text-pink-500" />
                <span>My Designs ({savedDesigns.length})</span>
              </>
            ) : (
              <span>Back to Creator</span>
            )}
          </button>
        </div>
      </header>
      
      <main className="flex-grow">
        {view === 'creator' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="flex flex-col bg-white rounded-2xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold text-gray-700">1. Create Your Design</h2>
                <div className="flex items-center gap-2">
                  <button onClick={handleUndo} disabled={historyIndex === 0} className="p-2 rounded-full bg-gray-200 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                    <UndoIcon className="w-6 h-6" />
                  </button>
                  <button onClick={handleRedo} disabled={historyIndex === history.length - 1} className="p-2 rounded-full bg-gray-200 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                    <RedoIcon className="w-6 h-6" />
                  </button>
                  <button onClick={handleClear} className="p-2 rounded-full bg-red-200 hover:bg-red-300 transition-colors">
                    <ClearIcon className="w-6 h-6 text-red-700" />
                  </button>
                </div>
              </div>

              {/* Input Mode Tabs */}
              <div className="flex border-b border-gray-200 mb-4">
                  <button onClick={() => setInputMode('draw')} className={`py-2 px-4 font-semibold ${inputMode === 'draw' ? 'border-b-2 border-pink-500 text-pink-500' : 'text-gray-500 hover:bg-gray-100'}`}>Draw</button>
                  <button onClick={() => setInputMode('upload')} className={`py-2 px-4 font-semibold ${inputMode === 'upload' ? 'border-b-2 border-pink-500 text-pink-500' : 'text-gray-500 hover:bg-gray-100'}`}>Upload Image</button>
              </div>

              {inputMode === 'draw' ? (
                <>
                  <div className="flex flex-col sm:flex-row gap-4 items-center mb-4 p-3 bg-gray-100 rounded-lg">
                    <div className="flex items-center gap-2" role="radiogroup"><span className="text-sm font-medium text-gray-600 mr-2">Tool:</span>
                        <button onClick={() => setBrushMode('draw')} role="radio" aria-checked={brushMode === 'draw'} className={`flex items-center gap-2 p-2 rounded-md transition-colors ${brushMode === 'draw' ? 'bg-pink-500 text-white shadow' : 'bg-white hover:bg-gray-200'}`}><PencilIcon className="w-5 h-5" /><span>Draw</span></button>
                        <button onClick={() => setBrushMode('erase')} role="radio" aria-checked={brushMode === 'erase'} className={`flex items-center gap-2 p-2 rounded-md transition-colors ${brushMode === 'erase' ? 'bg-pink-500 text-white shadow' : 'bg-white hover:bg-gray-200'}`}><EraserIcon className="w-5 h-5" /><span>Erase</span></button>
                    </div>
                    <div className="flex-grow w-full sm:w-auto flex items-center gap-2"><label htmlFor="stroke-width-slider" className="text-sm font-medium text-gray-600">Size:</label>
                        <button onClick={() => setStrokeWidth(sw => Math.max(2, sw - 1))} className="p-1 rounded-full bg-white hover:bg-gray-200 transition-colors" aria-label="Decrease brush size"><MinusIcon className="w-4 h-4 text-gray-700" /></button>
                        <input id="stroke-width-slider" type="range" min="2" max="50" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="flex-grow h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" aria-label="Brush size" />
                        <button onClick={() => setStrokeWidth(sw => Math.min(50, sw + 1))} className="p-1 rounded-full bg-white hover:bg-gray-200 transition-colors" aria-label="Increase brush size"><PlusIcon className="w-4 h-4 text-gray-700" /></button>
                        <span className="text-sm font-mono bg-white px-2 py-1 rounded-md w-12 text-center shadow-inner">{strokeWidth}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                        <DrawingCanvas layers={layers} onNewPath={handleNewPath} svgRef={svgRef} strokeWidth={strokeWidth} brushMode={brushMode}/>
                    </div>
                    <div className="md:col-span-1"><LayersPanel layers={layers} activeLayerId={activeLayerId} onAddLayer={handleAddLayer} onDeleteLayer={handleDeleteLayer} onReorderLayer={handleReorderLayer} onToggleVisibility={handleToggleVisibility} onSelectLayer={setActiveLayerId} /></div>
                  </div>
                </>
              ) : (
                <ImageUploader uploadedImage={uploadedImage} onImageUpload={setUploadedImage} onClearImage={() => setUploadedImage(null)} />
              )}
              
              <div className="mt-6">
                <h2 className="text-2xl font-semibold text-gray-700 mb-4">2. Select a Texture</h2>
                <TexturePalette textures={TEXTURES} selectedTexture={selectedTexture} onSelectTexture={setSelectedTexture}/>
              </div>

               <div className="mt-auto pt-6">
                <button onClick={handleGeneratePlushie} disabled={isLoading} className="w-full py-4 px-6 bg-pink-500 text-white font-bold text-xl rounded-xl shadow-md hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-300 transition-all duration-300 ease-in-out disabled:bg-gray-400 disabled:cursor-not-allowed disabled:shadow-none">
                  {isLoading ? 'Creating Your Plushie...' : '3. Make Plushie!'}
                </button>
               </div>
            </div>

            <div className="flex flex-col bg-white rounded-2xl shadow-lg p-6">
               <h2 className="text-2xl font-semibold text-gray-700 mb-4">Your Plushie Preview</h2>
               <div className="flex-grow flex items-center justify-center bg-gray-200 rounded-lg overflow-hidden">
                 <PlushiePreview imageUrl={generatedImageUrl} isLoading={isLoading} error={error}/>
               </div>
               <div className="mt-4">
                  <button onClick={handleSaveDesign} disabled={!generatedImageUrl || isLoading} className="w-full flex items-center justify-center gap-3 py-3 px-6 bg-green-500 text-white font-bold text-lg rounded-xl shadow-md hover:bg-green-600 focus:outline-none focus:ring-4 focus:ring-green-300 transition-all duration-300 ease-in-out disabled:bg-gray-400 disabled:cursor-not-allowed disabled:shadow-none"><SaveIcon className="w-6 h-6" /><span>Save Design</span></button>
               </div>
            </div>
          </div>
        ) : (
          <DesignsGallery designs={savedDesigns} onLoad={handleLoadDesign} onDelete={handleDeleteDesign}/>
        )}
      </main>
    </div>
  );
};

export default App;