import React, { useEffect } from 'react';
import type { GalleryImage } from '../types';
import ZoomableImage from './ZoomableImage';

interface ImageModalProps {
  image: GalleryImage;
  onClose: () => void;
}

const ImageModal: React.FC<ImageModalProps> = ({ image, onClose }) => {
  useEffect(() => {
    // Prevent background scrolling
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  const getLabelAndValue = (img: GalleryImage) => {
    switch (img.type) {
        case 'paint':
            return { title: 'Paint Result', label: 'Color', value: img.promptOrColor };
        case 'design':
            return { title: 'Design Result', label: 'Prompt', value: img.promptOrColor };
        case 'prepare':
            return { title: 'Preparation Result', label: 'Cleanup', value: img.promptOrColor };
        case 'upload':
            return { title: 'Original Image', label: 'Source', value: img.promptOrColor };
        default:
            return { title: 'Result', label: 'Info', value: img.promptOrColor };
    }
  };

  const { title, label, value } = getLabelAndValue(image);

  return (
    <div 
        className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-modal-title"
    >
      <div 
        className="bg-white rounded-lg shadow-2xl max-w-4xl max-h-[90vh] w-full flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b flex justify-between items-center gap-4">
            <div className="flex flex-col min-w-0 flex-1">
                <h2 id="image-modal-title" className="text-lg font-bold text-gray-800 capitalize">{title}</h2>
                <p className="text-sm text-gray-600 break-words whitespace-normal mt-1 leading-relaxed max-w-xl" title={value}>
                    <strong>{label}:</strong> {value}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                    Generated on {new Date(image.timestamp).toLocaleString()}
                </p>
            </div>
          <button 
            onClick={onClose} 
            className="text-gray-500 hover:text-gray-800 p-2 rounded-full hover:bg-gray-100 transition-colors flex-shrink-0"
            aria-label="Close image viewer"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
        <div className="overflow-hidden p-4 flex-grow flex items-center justify-center bg-gray-50 rounded-b-lg">
          <div className="w-full h-full max-h-[60vh]">
            <ZoomableImage src={image.base64} alt="Generated house" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageModal;