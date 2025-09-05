import React, { useRef } from 'react';
import { UploadIcon, ClearIcon } from './icons';

interface ImageUploaderProps {
  uploadedImage: string | null;
  onImageUpload: (dataUrl: string) => void;
  onClearImage: () => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ uploadedImage, onImageUpload, onClearImage }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        onImageUpload(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full aspect-square flex flex-col items-center justify-center bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg p-4">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
      />
      {uploadedImage ? (
        <div className="relative w-full h-full">
          <img src={uploadedImage} alt="Uploaded preview" className="w-full h-full object-contain rounded-md" />
          <button
            onClick={onClearImage}
            className="absolute top-2 right-2 p-2 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors shadow-lg"
            aria-label="Clear uploaded image"
          >
            <ClearIcon className="w-6 h-6" />
          </button>
        </div>
      ) : (
        <div className="text-center">
          <UploadIcon className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-700">Upload Your Drawing</h3>
          <p className="text-gray-500 mt-1">PNG, JPG, or WEBP files are welcome.</p>
          <button
            onClick={handleUploadClick}
            className="mt-6 py-2 px-6 bg-pink-500 text-white font-semibold rounded-lg shadow-md hover:bg-pink-600 transition-colors"
          >
            Choose a File
          </button>
        </div>
      )}
    </div>
  );
};

export default ImageUploader;