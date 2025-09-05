
import React from 'react';

interface PlushiePreviewProps {
  imageUrl: string | null;
  isLoading: boolean;
  error: string | null;
}

const LoadingSpinner: React.FC = () => (
  <div className="flex flex-col items-center justify-center text-gray-600">
    <svg className="animate-spin -ml-1 mr-3 h-10 w-10 text-pink-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    <p className="mt-4 text-lg font-semibold animate-pulse">Knitting your plushie...</p>
    <p className="text-sm text-gray-500 mt-1">This can take a moment.</p>
  </div>
);

const PlushiePreview: React.FC<PlushiePreviewProps> = ({ imageUrl, isLoading, error }) => {
  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="text-center text-red-600 bg-red-100 p-4 rounded-lg">
        <h3 className="font-bold text-lg">Oops!</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt="Generated plushie"
        className="max-w-full max-h-full object-contain"
      />
    );
  }

  return (
    <div className="text-center text-gray-500 p-8">
      <div className="w-24 h-24 mx-auto mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-full h-full text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
      <h3 className="text-xl font-semibold">Your plushie will appear here</h3>
      <p className="mt-2">Draw a design, pick a texture, and click "Make Plushie!" to see the magic happen.</p>
    </div>
  );
};

export default PlushiePreview;
