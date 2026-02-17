
import React, { useState, useEffect, useRef } from 'react';
import { ArtisticStyle, AspectRatio, GeneratedImage, User } from './types';
import { ARTISTIC_STYLES, ASPECT_RATIOS } from './constants';
import { generateImage } from './services/geminiService';
import { LoadingSpinner } from './components/LoadingSpinner';

const USERS_STORAGE_KEY = 'ghost_ai_users_db';
const AUTH_STORAGE_KEY = 'ghost_ai_current_user';
const LOGO_URL = 'https://i.imghippo.com/files/xpG5402SQ.jpeg';

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<ArtisticStyle>('photorealistic');
  const [selectedRatio, setSelectedRatio] = useState<AspectRatio>('1:1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedImage | null>(null);
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  // Image-to-Image State
  const [sourceImage, setSourceImage] = useState<{ data: string; mimeType: string; preview: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load user session on mount
  useEffect(() => {
    const activeSession = localStorage.getItem(AUTH_STORAGE_KEY);
    if (activeSession) {
      const email = activeSession;
      const db = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
      const user = db.find((u: User) => u.email === email);
      if (user) {
        setCurrentUser(user);
        setHistory(user.history || []);
      }
    }
  }, []);

  // Update DB when history changes for current user
  useEffect(() => {
    if (currentUser) {
      const db = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
      const updatedDb = db.map((u: User) => 
        u.email === currentUser.email ? { ...u, history: history } : u
      );
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(updatedDb));
    }
  }, [history, currentUser]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail) return;

    const db = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
    let user = db.find((u: User) => u.email === authEmail);

    if (isRegistering) {
      if (user) {
        alert("Account already exists. Please login.");
        setIsRegistering(false);
        return;
      }
      user = { email: authEmail, history: [] };
      db.push(user);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(db));
    } else {
      if (!user) {
        alert("Account not found. Please register.");
        setIsRegistering(true);
        return;
      }
    }

    setCurrentUser(user);
    setHistory(user.history || []);
    localStorage.setItem(AUTH_STORAGE_KEY, user.email);
    setShowAuthModal(false);
    setAuthEmail('');
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setCurrentUser(null);
    setHistory([]);
    setResult(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = (reader.result as string).split(',')[1];
        setSourceImage({
          data: base64Data,
          mimeType: file.type,
          preview: reader.result as string
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setError(null);

    try {
      const imageUrl = await generateImage({
        prompt,
        style: selectedStyle,
        aspectRatio: selectedRatio,
        sourceImage: sourceImage ? { data: sourceImage.data, mimeType: sourceImage.mimeType } : undefined
      });

      const newImage: GeneratedImage = {
        url: imageUrl,
        prompt: prompt,
        timestamp: Date.now(),
      };

      setResult(newImage);
    } catch (err: any) {
      setError(err?.message || "Spectral synthesis failed. Check your connection.");
    } finally {
      setIsGenerating(false);
    }
  };

  const saveToHistory = () => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    if (result && !history.find(h => h.timestamp === result.timestamp)) {
      setHistory(prev => [result, ...prev]);
    }
  };

  const downloadImage = (url: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const link = document.createElement('a');
    link.href = url;
    link.download = `ghost-synth-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col selection:bg-zinc-700 selection:text-white">
      {/* Header */}
      <header className="border-b border-zinc-900 bg-black/80 backdrop-blur-2xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl overflow-hidden border border-zinc-800 shadow-[0_0_15px_rgba(255,255,255,0.05)]">
              <img src={LOGO_URL} className="w-full h-full object-cover" alt="Ghost Logo" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-widest uppercase italic leading-none">
                Ghost <span className="text-zinc-400 font-light not-italic">AI Image</span>
              </h1>
              <p className="text-[10px] text-zinc-300 uppercase tracking-widest font-mono mt-1 opacity-60">Spectral Node v2.0</p>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            {currentUser ? (
              <div className="flex items-center space-x-4">
                <div className="hidden md:flex flex-col items-end">
                  <span className="text-[10px] text-zinc-400 uppercase tracking-widest font-mono">Active Operator</span>
                  <span className="text-sm text-white font-medium truncate max-w-[150px]">{currentUser.email}</span>
                </div>
                <button 
                  onClick={handleLogout}
                  className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-full text-zinc-100 transition-all shadow-lg"
                  title="Disconnect Session"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setShowAuthModal(true)}
                className="px-6 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-full text-xs font-bold uppercase tracking-widest text-white transition-all flex items-center space-x-2 shadow-lg"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Authorize</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Configuration Panel */}
        <aside className="lg:col-span-4 space-y-8">
          <section className="bg-zinc-950 border border-zinc-900 rounded-3xl p-8 shadow-2xl space-y-8 relative overflow-hidden">
            <header className="space-y-1 relative">
              <h2 className="text-sm font-bold uppercase tracking-[0.3em] text-white">Parameters</h2>
              <p className="text-[10px] text-zinc-400 font-mono">SYNTHESIS_ENGINE_INPUT</p>
            </header>

            <form onSubmit={handleGenerate} className="space-y-8 relative">
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-200 flex justify-between">
                  {sourceImage ? 'Instruction' : 'Vision Prompt'}
                  <span className="text-[10px] font-mono lowercase text-zinc-400">{prompt.length}c</span>
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={sourceImage ? "What shall we manifest in this frame?" : "Whisper your vision to the machine..."}
                  className="w-full h-32 bg-black border border-zinc-800 rounded-2xl p-4 text-white placeholder-zinc-700 focus:outline-none focus:border-zinc-500 transition-all resize-none text-sm leading-relaxed font-light"
                  disabled={isGenerating}
                />
              </div>

              {/* Ref Image */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-200">Reference Frame</label>
                {!sourceImage ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border border-dashed border-zinc-800 rounded-2xl p-6 text-center cursor-pointer hover:border-zinc-500 hover:bg-zinc-900/40 transition-all group"
                  >
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                    <svg className="w-8 h-8 mx-auto mb-2 text-zinc-600 group-hover:text-zinc-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v16m8-8H4" />
                    </svg>
                    <p className="text-[10px] text-zinc-300 font-mono uppercase tracking-widest">Upload Asset</p>
                  </div>
                ) : (
                  <div className="relative group rounded-2xl overflow-hidden border border-zinc-700 bg-black aspect-video flex items-center justify-center">
                    <img src={sourceImage.preview} className="max-w-full max-h-full object-contain" alt="Reference" />
                    <button onClick={() => setSourceImage(null)} className="absolute top-2 right-2 p-1.5 bg-black/80 rounded-lg text-white hover:bg-black transition-colors border border-zinc-700">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-200">Style Profile</label>
                  <select
                    value={selectedStyle}
                    onChange={(e) => setSelectedStyle(e.target.value as ArtisticStyle)}
                    className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-zinc-500 appearance-none cursor-pointer text-xs font-mono uppercase tracking-tighter"
                  >
                    {ARTISTIC_STYLES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-200">Aspect Matrix</label>
                  <div className="grid grid-cols-3 gap-2">
                    {ASPECT_RATIOS.map((r) => (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => setSelectedRatio(r.value)}
                        className={`py-2 text-[10px] font-mono rounded-lg border transition-all ${
                          selectedRatio === r.value
                            ? 'bg-white border-white text-black font-bold'
                            : 'bg-black border-zinc-800 text-zinc-300 hover:border-zinc-500'
                        }`}
                      >
                        {r.value}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isGenerating || !prompt.trim()}
                className={`w-full py-5 rounded-2xl font-bold uppercase tracking-[0.2em] text-xs transition-all flex items-center justify-center space-x-3 ${
                  isGenerating || !prompt.trim()
                    ? 'bg-zinc-900 text-zinc-500 border border-zinc-800'
                    : 'bg-white text-black hover:bg-zinc-100 shadow-[0_0_30px_rgba(255,255,255,0.15)] active:scale-[0.98]'
                }`}
              >
                {isGenerating ? 'Manifesting...' : 'Initiate Synthesis'}
              </button>
            </form>
          </section>
        </aside>

        {/* Output Area */}
        <div className="lg:col-span-8 space-y-12">
          <section className="bg-zinc-950 border border-zinc-900 rounded-[2.5rem] min-h-[500px] flex flex-col overflow-hidden shadow-2xl relative">
            {!result && !isGenerating ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                <div className="w-20 h-20 border border-zinc-800 rounded-3xl flex items-center justify-center mb-6 animate-pulse overflow-hidden">
                   <img src={LOGO_URL} className="w-full h-full object-cover grayscale opacity-20" alt="Ghost Logo Placeholder" />
                </div>
                <h3 className="text-sm font-bold text-white uppercase tracking-[0.4em] mb-2">Static Frame</h3>
                <p className="text-[11px] text-zinc-400 font-mono uppercase tracking-widest">Awaiting Command Input...</p>
              </div>
            ) : isGenerating ? (
              <LoadingSpinner />
            ) : result ? (
              <div className="flex-1 flex flex-col group animate-in fade-in slide-in-from-bottom-2 duration-700">
                <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[450px]">
                  <img src={result.url} className="max-w-full max-h-[65vh] object-contain shadow-[0_0_80px_rgba(255,255,255,0.08)]" alt="Synthesis" />
                  
                  <div className="absolute bottom-6 flex items-center bg-black/90 backdrop-blur-xl border border-zinc-700 rounded-2xl p-2 space-x-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                    <button onClick={() => downloadImage(result.url)} className="px-6 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl text-white text-[10px] font-bold uppercase tracking-widest flex items-center space-x-2 transition-all">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                      <span>Export</span>
                    </button>
                    <button onClick={saveToHistory} className="px-6 py-3 bg-white hover:bg-zinc-100 rounded-xl text-black text-[10px] font-bold uppercase tracking-widest flex items-center space-x-2 transition-all">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>
                      <span>Preserve</span>
                    </button>
                  </div>
                  {!currentUser && (
                    <div className="absolute top-4 left-4 right-4 bg-zinc-400/30 backdrop-blur-xl border border-zinc-400/40 px-4 py-2 rounded-xl text-center pointer-events-none">
                       <p className="text-xs font-bold text-white uppercase tracking-widest">Authentication required for Storage/Export</p>
                    </div>
                  )}
                </div>
                <div className="p-8 border-t border-zinc-900 bg-zinc-950">
                  <p className="text-white text-sm font-light tracking-wide italic leading-relaxed">"{result.prompt}"</p>
                </div>
              </div>
            ) : null}
          </section>

          {/* User History */}
          <section className="space-y-6">
            <header className="flex items-center justify-between px-2">
              <div className="flex items-center space-x-3">
                <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-[0.3em]">Neural Archive</h3>
                <span className="text-[10px] text-zinc-400 font-mono">[{history.length} ENTRIES]</span>
              </div>
              {!currentUser && (
                <p className="text-[10px] text-zinc-500 uppercase italic tracking-tighter">Sign in to sync your archive</p>
              )}
            </header>

            {history.length === 0 ? (
              <div className="bg-zinc-950/20 border border-zinc-900 border-dashed rounded-3xl py-20 flex flex-col items-center justify-center text-center">
                 <p className="text-zinc-600 text-[10px] font-mono uppercase tracking-[0.4em]">Archive Null</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
                {history.map((img) => (
                  <div key={img.timestamp} onClick={() => setResult(img)} className="group relative aspect-square rounded-2xl overflow-hidden border border-zinc-800 hover:border-zinc-400 cursor-pointer transition-all shadow-lg">
                    <img src={img.url} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-all duration-700" alt="Saved" />
                    <button 
                      onClick={(e) => { e.stopPropagation(); setHistory(prev => prev.filter(h => h.timestamp !== img.timestamp)); }}
                      className="absolute top-2 right-2 p-1.5 bg-black/90 border border-zinc-700 rounded text-zinc-400 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-12 border-t border-zinc-900 bg-black text-center">
        <p className="text-zinc-400 text-[10px] font-mono uppercase tracking-[0.5em] mb-2">Ghost AI Synthesis Engine</p>
        <p className="text-zinc-600 text-[8px] font-mono uppercase">Decentralized temporal image generation • 2024</p>
      </footer>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/98 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-[2rem] p-10 shadow-2xl relative overflow-hidden">
             <div className="absolute -top-10 -right-10 w-48 h-48 bg-zinc-100/5 blur-3xl rounded-full"></div>
             
             <button onClick={() => setShowAuthModal(false)} className="absolute top-8 right-8 text-zinc-400 hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
             </button>

             <header className="mb-10 text-center">
                <div className="w-16 h-16 mx-auto mb-6 rounded-2xl overflow-hidden border border-zinc-800 shadow-xl">
                   <img src={LOGO_URL} className="w-full h-full object-cover" alt="Logo" />
                </div>
                <h3 className="text-xl font-bold text-white uppercase tracking-widest mb-2">{isRegistering ? 'Register Entity' : 'Authorize Identity'}</h3>
                <p className="text-xs text-zinc-300 font-light italic opacity-70">Manifest your neural footprint</p>
             </header>

             <form onSubmit={handleAuth} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-200 ml-1">Universal Identifier (Email)</label>
                  <input 
                    type="email" 
                    required 
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="entity@node.ghost"
                    className="w-full bg-black border border-zinc-800 rounded-xl p-4 text-white placeholder-zinc-700 focus:outline-none focus:border-zinc-500 transition-all text-sm font-light"
                  />
                </div>
                <button 
                  type="submit" 
                  className="w-full py-4 bg-white text-black rounded-xl text-xs font-bold uppercase tracking-widest shadow-2xl hover:bg-zinc-100 transition-all active:scale-[0.98]"
                >
                  {isRegistering ? 'Initialize' : 'Connect'}
                </button>
             </form>

             <div className="mt-8 text-center">
                <button 
                  onClick={() => setIsRegistering(!isRegistering)}
                  className="text-[10px] uppercase tracking-widest text-zinc-100 hover:text-white transition-colors underline underline-offset-4 font-bold"
                >
                  {isRegistering ? 'Switch to Login' : 'Create New Identity'}
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
