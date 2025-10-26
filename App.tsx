
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { analyzeGraffitiImage } from './services/geminiService';

// --- TYPE DEFINITIONS ---
type AppState = 'welcome' | 'streaming' | 'gallery';
type AnalysisStatus = 'idle' | 'loading' | 'success' | 'error';

interface GraffitiItem {
  id: string;
  image: string;
  analysis: string | null;
  status: AnalysisStatus;
  error: string | null;
}


// --- SVG ICONS ---
const CameraIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6.5 17.5l-2.5 2.5M17.5 6.5l2.5-2.5M12 2v2M12 20v2M4.5 12H2m20 0h-2.5m-5-5l2.5-2.5M6.5 6.5L4 4m13.5 13.5l2.5 2.5m-16-5.5l-2.5 2.5" />
    </svg>
);

// --- UI COMPONENTS ---

interface WelcomeScreenProps {
  onStart: () => void;
  error: string | null;
}
const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart, error }) => (
  <div className="flex flex-col items-center justify-center h-full text-center p-8">
    <h1 className="text-4xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500">
      Graffiti Scout
    </h1>
    <p className="mt-4 text-lg text-gray-300 max-w-md">
      Point your camera at graffiti on a passing train. Capture the art, and let AI reveal its story.
    </p>
    <button
      onClick={onStart}
      className="mt-8 flex items-center justify-center px-8 py-4 bg-pink-600 text-white font-bold rounded-full hover:bg-pink-700 transition-transform transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-pink-500 focus:ring-opacity-50"
    >
      <CameraIcon className="w-6 h-6 mr-3" />
      Start Camera
    </button>
    {error && <p className="mt-4 text-red-400">{error}</p>}
  </div>
);

interface CameraViewProps {
  stream: MediaStream;
  onCapture: (dataUrl: string) => void;
  onExit: () => void;
}
const CameraView: React.FC<CameraViewProps> = ({ stream, onCapture, onExit }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);
  
  const handleCaptureClick = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        onCapture(dataUrl);
      }
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-black">
      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
      <canvas ref={canvasRef} className="hidden" />
      <div className="absolute top-4 left-4">
        <button onClick={onExit} className="px-4 py-2 bg-black/50 text-white rounded-full hover:bg-black/75 transition-colors">
            &larr; Back to Gallery
        </button>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/50 to-transparent flex justify-center">
        <button
          onClick={handleCaptureClick}
          className="w-20 h-20 rounded-full bg-white flex items-center justify-center transition-transform transform hover:scale-110 focus:outline-none focus:ring-4 focus:ring-pink-500"
          aria-label="Capture graffiti"
        >
          <div className="w-18 h-18 rounded-full bg-pink-600 p-2">
             <div className="w-full h-full rounded-full bg-white"></div>
          </div>
        </button>
      </div>
    </div>
  );
};

const GraffitiPanel: React.FC<{ item: GraffitiItem }> = ({ item }) => (
    <div className="bg-gray-800 rounded-lg overflow-hidden shadow-lg flex flex-col">
        <div className="relative w-full aspect-video">
            <img src={item.image} alt="Captured graffiti" className="w-full h-full object-cover" />
            {item.status === 'loading' && (
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-center p-4">
                    <SparklesIcon className="w-10 h-10 text-pink-500 animate-pulse" />
                    <p className="mt-2 font-semibold">Analyzing...</p>
                </div>
            )}
        </div>
        <div className="flex-grow p-4 md:p-6">
            {item.status === 'success' && item.analysis && (
                <div>
                    <h2 className="text-xl font-bold text-pink-400 mb-3">AI Analysis</h2>
                    <p className="text-gray-300 whitespace-pre-wrap font-mono text-sm leading-relaxed">{item.analysis}</p>
                </div>
            )}
            {item.status === 'error' && <p className="text-red-400">{item.error}</p>}
        </div>
    </div>
);


interface GalleryViewProps {
  collection: GraffitiItem[];
  onStartCamera: () => void;
}
const GalleryView: React.FC<GalleryViewProps> = ({ collection, onStartCamera }) => {
    if (collection.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <h1 className="text-3xl font-bold text-gray-400">Your Gallery is Empty</h1>
                <p className="mt-4 text-lg text-gray-500 max-w-md">
                    Tap below to start scouting for graffiti art.
                </p>
                <button
                    onClick={onStartCamera}
                    className="mt-8 flex items-center justify-center px-8 py-4 bg-pink-600 text-white font-bold rounded-full hover:bg-pink-700 transition-transform transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-pink-500 focus:ring-opacity-50"
                >
                    <CameraIcon className="w-6 h-6 mr-3" />
                    Start Scouting
                </button>
            </div>
        )
    }

    return (
        <div className="relative w-full h-full flex flex-col">
            <header className="p-4 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-10">
                <h1 className="text-2xl font-bold text-center">My Graffiti Collection</h1>
            </header>
            <div className="flex-grow p-4 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                   {collection.map(item => <GraffitiPanel key={item.id} item={item} />).reverse()}
                </div>
            </div>
            <div className="fixed bottom-6 right-6 z-20">
                 <button
                    onClick={onStartCamera}
                    className="flex items-center justify-center px-6 py-4 bg-pink-600 text-white font-bold rounded-full shadow-lg hover:bg-pink-700 transition-transform transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-pink-500 focus:ring-opacity-50"
                    aria-label="Capture new graffiti"
                 >
                    <CameraIcon className="w-6 h-6 mr-3" />
                    Capture New
                </button>
            </div>
        </div>
    );
}


// --- MAIN APP COMPONENT ---

export default function App() {
  const [appState, setAppState] = useState<AppState>('welcome');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [graffitiCollection, setGraffitiCollection] = useState<GraffitiItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  const handleStartCamera = useCallback(async () => {
    // If there are existing captures, go to gallery first.
    if (graffitiCollection.length > 0 && appState === 'welcome') {
      setAppState('gallery');
      return;
    }
    
    stopCamera(); // Stop any existing stream
    setErrorMessage(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      setStream(mediaStream);
      setAppState('streaming');
    } catch (err) {
      console.error("Camera access denied:", err);
      setErrorMessage("Camera access is required. Please enable it in your browser settings.");
      setAppState('welcome'); // Stay on welcome if camera fails
    }
  }, [graffitiCollection, stopCamera, appState]);

  const handleCapture = useCallback(async (dataUrl: string) => {
    stopCamera();
    setAppState('gallery');
    
    const newItemId = Date.now().toString();
    const newItem: GraffitiItem = {
      id: newItemId,
      image: dataUrl,
      analysis: null,
      status: 'loading',
      error: null,
    };

    setGraffitiCollection(prev => [...prev, newItem]);

    try {
      const result = await analyzeGraffitiImage(dataUrl);
      setGraffitiCollection(currentCollection =>
        currentCollection.map(item =>
          item.id === newItemId
            ? { ...item, status: 'success', analysis: result }
            : item
        )
      );
    } catch (error) {
       const err = error as Error;
       setGraffitiCollection(currentCollection =>
        currentCollection.map(item =>
          item.id === newItemId
            ? { ...item, status: 'error', error: err.message || 'An unknown error occurred during analysis.' }
            : item
        )
      );
    }
  }, [stopCamera]);

  const handleExitCamera = useCallback(() => {
      stopCamera();
      setAppState('gallery');
  }, [stopCamera]);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const renderContent = () => {
    switch (appState) {
      case 'streaming':
        return stream ? <CameraView stream={stream} onCapture={handleCapture} onExit={handleExitCamera} /> : <WelcomeScreen onStart={handleStartCamera} error="Failed to start camera stream." />;
      case 'gallery':
        return <GalleryView collection={graffitiCollection} onStartCamera={handleStartCamera} />;
      case 'welcome':
      default:
        // If user has a collection, start in the gallery instead of welcome
        if (graffitiCollection.length > 0) {
            return <GalleryView collection={graffitiCollection} onStartCamera={handleStartCamera} />;
        }
        return <WelcomeScreen onStart={handleStartCamera} error={errorMessage} />;
    }
  };

  return (
    <main className="h-screen w-screen bg-gray-900 overflow-hidden">
      {renderContent()}
    </main>
  );
}
