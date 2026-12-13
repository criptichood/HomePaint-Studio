import React from 'react';
import type { GalleryImage } from '../types';
import { useAppContext } from '../contexts/AppContext';

interface GalleryItemProps {
    image: GalleryImage;
    animationStyle?: React.CSSProperties;
}

const GalleryItem: React.FC<GalleryItemProps> = ({ image, animationStyle }) => {
    const { setViewingImage, handleReuseImage, handleDeleteImage } = useAppContext();
    
    const getLabelAndValue = (img: GalleryImage) => {
        switch (img.type) {
            case 'paint':
                return { label: 'Color', value: img.promptOrColor };
            case 'design':
                return { label: 'Prompt', value: img.promptOrColor };
            case 'prepare':
                return { label: 'Preparation', value: img.promptOrColor };
            case 'upload':
                return { label: 'Source', value: img.promptOrColor };
            default:
                return { label: 'Info', value: img.promptOrColor };
        }
    };

    const handleDownload = (image: GalleryImage) => {
        const link = document.createElement('a');
        link.href = image.base64;
        const safeName = image.promptOrColor.replace(/[^a-z0-9]/gi, '_').toLowerCase().substring(0, 25);
        const fileName = `${image.type}-${safeName}-${image.id}.png`;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const { label, value } = getLabelAndValue(image);
    
    return (
        <div 
            className="group relative aspect-video bg-gray-200 rounded-lg overflow-hidden shadow-md animate-slide-in-bottom"
            style={animationStyle}
        >
            <img src={image.base64} alt="Gallery item" className="w-full h-full object-cover"/>
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-300 flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex gap-2">
                    <button onClick={() => setViewingImage(image)} title="View" className="bg-white text-gray-800 p-3 rounded-full shadow-lg hover:bg-blue-500 hover:text-white transform hover:scale-110 transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                    </button>
                    <button onClick={() => handleReuseImage(image)} title="Reuse as new source" className="bg-white text-gray-800 p-3 rounded-full shadow-lg hover:bg-green-500 hover:text-white transform hover:scale-110 transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5m5-11l-4 4m0 0l-4-4m4 4V3"></path></svg>
                    </button>
                    <button onClick={() => handleDownload(image)} title="Download" className="bg-white text-gray-800 p-3 rounded-full shadow-lg hover:bg-indigo-500 hover:text-white transform hover:scale-110 transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    </button>
                    <button onClick={() => handleDeleteImage(image.id)} title="Delete" className="bg-white text-gray-800 p-3 rounded-full shadow-lg hover:bg-red-500 hover:text-white transform hover:scale-110 transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                <p className="text-white text-xs truncate" title={value}><strong>{label}:</strong> {value}</p>
            </div>
        </div>
    );
}

const Gallery: React.FC = () => {
    const { galleryImages } = useAppContext();

    return (
        <div className="mt-8 bg-white p-6 rounded-xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Gallery</h2>
            {galleryImages.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {galleryImages.map((image, index) => (
                        <GalleryItem 
                            key={image.id} 
                            image={image} 
                            animationStyle={{ animationDelay: `${index * 75}ms` }}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-12">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <h3 className="mt-2 text-lg font-medium text-gray-900">Your creations will appear here</h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Generated images will be stored here for you to view, reuse, or download.
                    </p>
                </div>
            )}
        </div>
    );
};

export default Gallery;
