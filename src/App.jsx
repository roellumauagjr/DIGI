import React, { useState, useRef, useEffect } from 'react';
import { Camera, Battery, Zap, Download, Trash2, ImagePlus, RefreshCcw, Focus, ChevronLeft, ChevronRight, X, Timer } from 'lucide-react';

export default function App() {
  const [images, setImages] = useState([]);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [developedImages, setDevelopedImages] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [printAnimation, setPrintAnimation] = useState(false);
  const [isCycling, setIsCycling] = useState(false);
  
  // Camera States
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
      @import url('https://fonts.googleapis.com/css2?family=VT323&family=Silkscreen:wght@400;700&family=Inter:wght@400;700&display=swap');
      .font-retro { font-family: 'VT323', monospace; }
      .scanlines {
        background: linear-gradient(
          to bottom,
          rgba(255,255,255,0),
          rgba(255,255,255,0) 50%,
          rgba(0,0,0,0.1) 50%,
          rgba(0,0,0,0.1)
        );
        background-size: 100% 4px;
        pointer-events: none;
      }
      .crt-flicker {
        animation: flicker 0.15s infinite;
      }
      @keyframes flicker {
        0% { opacity: 0.95; }
        100% { opacity: 1; }
      }
      .flash-animation {
        animation: flash 0.5s ease-out forwards;
      }
      @keyframes flash {
        0% { background-color: rgba(255,255,255,1); }
        100% { background-color: rgba(255,255,255,0); pointer-events: none; }
      }
      @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
      }
      .animate-shake {
        animation: shake 0.2s ease-in-out 0s 2;
      }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  // --- Camera Logic ---
  const startCamera = async () => {
    try {
      setIsCameraOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', aspectRatio: 16/9 } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      setError('Camera access denied or unavailable.');
      setIsCameraOpen(false);
    }
  };

  const closeCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
    setIsCameraOpen(false);
    setCountdown(0);
  };

  const takePhoto = () => {
    if (images.length >= 5) {
      setError('Memory Card Full!');
      return;
    }
    if (countdown > 0) return;

    let timer = 3;
    setCountdown(timer);
    
    const interval = setInterval(() => {
      timer -= 1;
      setCountdown(timer);
      if (timer === 0) {
        clearInterval(interval);
        captureImage();
      }
    }, 1000);
  };

  const captureImage = () => {
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    const url = canvas.toDataURL('image/jpeg');
    setImages(prev => [...prev, {
      id: Math.random().toString(36).substring(7),
      url
    }]);

    // Flash effect
    const flashEl = document.getElementById('flash-overlay');
    flashEl.classList.remove('hidden');
    flashEl.classList.add('flash-animation');
    setTimeout(() => {
      flashEl.classList.remove('flash-animation');
      flashEl.classList.add('hidden');
    }, 500);
  };

  const handleFileUpload = (e) => {
    setError('');
    const files = Array.from(e.target.files);
    if (images.length + files.length > 5) {
      setError('Memory Card Full! Max 5 photos allowed.');
      return;
    }
    const newImages = files.map(file => ({
      id: Math.random().toString(36).substring(7),
      url: URL.createObjectURL(file)
    }));
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (id) => {
    setImages(prev => prev.filter(img => img.id !== id));
    setError('');
  };

  const resetCamera = () => {
    setPrintAnimation(false);
    setTimeout(() => {
      setImages([]);
      setDevelopedImages([]);
      setCurrentIndex(0);
      setError('');
    }, 500);
  };

  const loadImage = (src) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load: ${src}`));
      img.src = src;
    });
  };

  const generateDump = async () => {
    if (images.length < 3) {
      setError(`Need more data. Take/Upload ${3 - images.length} more.`);
      return;
    }

    setIsProcessing(true);
    setError('');
    closeCamera(); // Ensure camera is closed
    
    const flashEl = document.getElementById('flash-overlay');
    flashEl.classList.remove('hidden');
    flashEl.classList.add('flash-animation');
    setTimeout(() => {
        flashEl.classList.remove('flash-animation');
        flashEl.classList.add('hidden');
    }, 500);

    try {
      const developed = [];
      for (const imgObj of images) {
        const img = await loadImage(imgObj.url);
        const tempCanvas = document.createElement('canvas');
        const tCtx = tempCanvas.getContext('2d');
        
        const borderSide = Math.max(img.width, img.height) * 0.06;
        const borderBottom = borderSide * 2.2;
        
        tempCanvas.width = img.width + (borderSide * 2);
        tempCanvas.height = img.height + borderSide + borderBottom;

        tCtx.fillStyle = '#f9f9f7';
        tCtx.shadowColor = 'rgba(0,0,0,0.2)';
        tCtx.shadowBlur = 10;
        tCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

        tCtx.save();
        tCtx.filter = 'contrast(1.1) saturate(1.1) sepia(0.4) brightness(1.02)';
        tCtx.drawImage(img, borderSide, borderSide);
        tCtx.restore();

        // NO TEXT ON BORDERS AS REQUESTED

        const pData = tCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
        const pixels = pData.data;
        for (let j = 0; j < pixels.length; j += 4) {
          const noise = (Math.random() - 0.5) * 20;
          pixels[j] = Math.max(0, Math.min(255, pixels[j] + noise));
          pixels[j+1] = Math.max(0, Math.min(255, pixels[j+1] + noise));
          pixels[j+2] = Math.max(0, Math.min(255, pixels[j+2] + noise));
        }
        tCtx.putImageData(pData, 0, 0);

        developed.push({
          url: tempCanvas.toDataURL('image/jpeg', 0.9),
          rotation: (Math.random() - 0.5) * 15,
          offsetX: (Math.random() - 0.5) * 30,
          offsetY: (Math.random() - 0.5) * 30
        });
      }

      setDevelopedImages(developed);
      setCurrentIndex(developed.length - 1);
      setTimeout(() => setPrintAnimation(true), 100);

    } catch (err) {
      console.error(err);
      setError(`Development failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const cycleStack = (direction) => {
    if (isCycling || developedImages.length < 2) return;
    setIsCycling(true);
    if (direction === 'next') {
      setCurrentIndex(prev => (prev - 1 + developedImages.length) % developedImages.length);
    } else {
      setCurrentIndex(prev => (prev + 1) % developedImages.length);
    }
    setTimeout(() => setIsCycling(false), 600);
  };

  const downloadDump = () => {
    if (developedImages.length === 0) return;
    const link = document.createElement('a');
    link.download = `polaroid-${currentIndex}.jpg`;
    link.href = developedImages[currentIndex].url;
    link.click();
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 sm:p-8 overflow-hidden selection:bg-green-500/30">
      <div id="flash-overlay" className="fixed inset-0 z-50 hidden pointer-events-none"></div>

      <div className="relative w-full max-w-4xl aspect-[4/3] flex items-center justify-center mt-10">
        
        {/* The DEVELOPED PHOTOS STACK */}
        {developedImages.length > 0 && (
          <div className={`absolute z-0 w-full flex items-center justify-center transition-all duration-1000 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            printAnimation ? 'translate-y-[85%] scale-100 opacity-100' : 'translate-y-[20%] scale-75 opacity-0'
          }`}>
            <button onClick={() => cycleStack('prev')} className="absolute left-[-10%] md:left-[-20%] z-50 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all active:scale-90">
              <ChevronLeft size={48} />
            </button>
            <div className="relative w-[300px] sm:w-[400px] aspect-square">
              {developedImages.map((img, index) => {
                const stackPos = (index - currentIndex + developedImages.length) % developedImages.length;
                const isTop = index === currentIndex;
                return (
                  <img 
                    key={index}
                    src={img.url} 
                    alt={`Developed ${index}`} 
                    style={{
                      transform: `translate(${img.offsetX}px, ${img.offsetY}px) rotate(${img.rotation}deg)`,
                      zIndex: stackPos,
                      transition: 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                    className={`absolute inset-0 w-full h-full object-contain shadow-2xl rounded-sm ring-1 ring-black/5 ${isTop ? 'scale-105' : 'scale-100 opacity-90'} ${isCycling && isTop ? 'translate-x-[120%] -rotate-12 opacity-0' : ''}`}
                  />
                );
              })}
            </div>
            <button onClick={() => cycleStack('next')} className="absolute right-[-10%] md:right-[-20%] z-50 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all active:scale-90">
              <ChevronRight size={48} />
            </button>
          </div>
        )}

        <div className={`relative z-10 w-full h-full flex items-center justify-center transition-transform duration-1000 ease-in-out ${
          printAnimation ? '-translate-y-[45%]' : 'translate-y-0'
        }`}>
          
          <div className="relative w-full max-w-3xl aspect-square flex justify-center">
            
            <img src="camera-frame.png" alt="Camera" className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,0.5)] pointer-events-none" />

            {/* LCD Screen Fitting - Exact Alignment */}
            <div 
              style={{ top: '27.4%', left: '34.1%', width: '31.8%' }}
              className="absolute aspect-video bg-zinc-900 border-2 border-zinc-800 rounded-sm shadow-[inset_0_0_40px_rgba(0,0,0,1)] overflow-hidden flex flex-col"
            >
              <div className="absolute inset-0 scanlines crt-flicker z-20"></div>

              {/* OSD Overlay */}
              <div className="absolute inset-0 p-2 sm:p-3 flex flex-col justify-between z-30 pointer-events-none font-retro text-green-400 text-[8px] sm:text-[10px] md:text-sm drop-shadow-[0_0_3px_rgba(34,197,94,0.6)]">
                <div className="flex justify-between items-start">
                  <div className="flex gap-2 items-center">
                    <Battery className="w-3 h-3" />
                    <span>100%</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-red-500 flex items-center gap-1 justify-end font-bold">
                      <Zap className="w-3 h-3 fill-red-500" /> FLASH OFF
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-end">
                  <div className="flex flex-col">
                    <span className="opacity-50">AUTO</span>
                    <span>{new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit', hour12: false})}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="font-bold">[{images.length}/5]</span>
                    <Focus className="w-4 h-4 text-white/40" />
                  </div>
                </div>
              </div>

              {/* Screen Content */}
              <div className="relative z-10 w-full h-full flex items-center justify-center overflow-hidden bg-black">
                {isProcessing ? (
                  <div className="text-green-500 font-retro text-sm animate-pulse tracking-widest">DEVELOPING...</div>
                ) : printAnimation ? (
                  <div className="text-green-500 font-retro text-sm animate-pulse tracking-widest">PRINTING...</div>
                ) : isCameraOpen ? (
                  <div className="relative w-full h-full">
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover grayscale brightness-110 contrast-125" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      {countdown > 0 && <div className="text-white font-retro text-6xl drop-shadow-2xl animate-ping">{countdown}</div>}
                    </div>
                    <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-4 pointer-events-auto">
                      <button onClick={takePhoto} className="bg-red-600 p-2 rounded-full text-white shadow-lg active:scale-90 transition-transform">
                        <Camera size={20} />
                      </button>
                      <button onClick={closeCamera} className="bg-zinc-800 p-2 rounded-full text-white shadow-lg active:scale-90 transition-transform">
                        <X size={20} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full p-2 overflow-y-auto custom-scrollbar bg-[rgba(10,10,10,0.8)]">
                    {images.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center gap-4">
                        <div className="flex gap-4">
                          <label className="flex flex-col items-center gap-2 bg-white/5 border border-dashed border-green-500/20 p-4 rounded-sm cursor-pointer hover:bg-white/10 transition-all">
                            <ImagePlus size={24} className="text-green-500/40" />
                            <span className="text-[10px] pixel-font text-green-500/60">LOAD ROLL</span>
                            <input type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
                          </label>
                          <button onClick={startCamera} className="flex flex-col items-center gap-2 bg-white/5 border border-dashed border-green-500/20 p-4 rounded-sm hover:bg-white/10 transition-all">
                            <Camera size={24} className="text-green-500/40" />
                            <span className="text-[10px] pixel-font text-green-500/60">LIVE CAM</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <div className="grid grid-cols-3 gap-1">
                          {images.map((img) => (
                            <div key={img.id} className="relative aspect-square bg-zinc-800 rounded-sm overflow-hidden group">
                              <img src={img.url} className="w-full h-full object-cover opacity-70 group-hover:opacity-100" />
                              <button onClick={() => removeImage(img.id)} className="absolute top-0 right-0 p-0.5 bg-red-600/90 text-white rounded-bl-sm opacity-0 group-hover:opacity-100">
                                <X size={8} />
                              </button>
                            </div>
                          ))}
                          {images.length < 5 && (
                            <label className="aspect-square bg-white/5 border border-dashed border-green-500/20 flex items-center justify-center cursor-pointer hover:bg-white/10">
                              <ImagePlus size={16} className="text-green-500/20" />
                              <input type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
                            </label>
                          )}
                        </div>
                        {images.length >= 3 && (
                          <button onClick={generateDump} className="w-full py-2 bg-red-600 text-white pixel-font text-[10px] hover:bg-red-500 transition-colors shadow-lg mt-1">
                            DEVELOP ROLL
                          </button>
                        )}
                        <button onClick={startCamera} className="w-full py-1.5 border border-green-500/30 text-green-500/60 pixel-font text-[8px] hover:bg-green-500/10 transition-colors">
                          + TAKE PHOTO
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-8 p-3 bg-red-950/80 text-red-200 pixel-font text-xs text-center rounded-sm border border-red-500/50 animate-shake relative z-50">
          ERR: {error}
        </div>
      )}

      {developedImages.length > 0 && (
        <div className="mt-24 flex gap-6 relative z-50">
          <button onClick={downloadDump} className="flex items-center gap-3 bg-green-600 text-white px-8 py-4 rounded-sm font-bold shadow-[4px_4px_0_rgb(22,101,52)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all pixel-font text-sm">
            <Download size={20} />
            Save to SD
          </button>
          <button onClick={resetCamera} className="flex items-center gap-3 bg-zinc-800 text-white px-8 py-4 rounded-sm font-bold shadow-[4px_4px_0_rgb(40,40,40)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all pixel-font text-sm">
            <RefreshCcw size={20} />
            New Roll
          </button>
        </div>
      )}
      
      <div className="fixed bottom-6 text-zinc-600 pixel-font text-xs tracking-widest opacity-50">
        DIGI-DUMP v1.1 // NO_TEXT_EDITION
      </div>
    </div>
  );
}
