import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

// --- TYPES ---
type ArtisticStyle = 
  | 'photorealistic' | 'anime' | 'cinematic' | 'surreal' 
  | 'watercolor' | 'Moebius' | 'hyper-realistic' | 'cyberpunk' 
  | 'minimalist' | '3d-render';

type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

interface GeneratedImage {
  url: string;
  prompt: string;
  timestamp: number;
}

interface User {
  email: string;
  history: GeneratedImage[];
}

// --- CONSTANTS ---
const LOGO_URL = 'https://i.imghippo.com/files/xpG5402SQ.jpeg';
const USERS_STORAGE_KEY = 'ghost_ai_users_db_v3';
const AUTH_STORAGE_KEY = 'ghost_ai_current_user_v3';

const ARTISTIC_STYLES: { label: string; value: ArtisticStyle }[] = [
    { label: 'Photorealistic', value: 'photorealistic' },
    { label: 'Anime & Manga', value: 'anime' },
    { label: 'Cinematic Masterpiece', value: 'cinematic' },
    { label: 'Surrealist Dreams', value: 'surreal' },
    { label: 'Ethereal Watercolor', value: 'watercolor' },
    { label: 'Moebius Sci-Fi', value: 'Moebius' },
    { label: 'Hyper-Realistic', value: 'hyper-realistic' },
    { label: 'Neon Cyberpunk', value: 'cyberpunk' },
    { label: 'Clean Minimalist', value: 'minimalist' },
    { label: 'Detailed 3D Render', value: '3d-render' },
];

const ASPECT_RATIOS: { label: string; value: AspectRatio }[] = [
    { label: '1:1', value: '1:1' },
    { label: '3:4', value: '3:4' },
    { label: '4:3', value: '4:3' },
    { label: '9:16', value: '9:16' },
    { label: '16:9', value: '16:9' },
];

const LOADING_MESSAGES = [
    "Awakening the core...",
    "Calibrating neural matrix...",
    "Synthesizing spectral pixels...",
    "Manifesting visual data...",
    "Finalizing manifestation...",
];

// --- COMPONENTS ---
const LoadingSpinner = () => {
  const [msgIdx, setMsgIdx] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setMsgIdx(p => (p + 1) % LOADING_MESSAGES.length), 2500);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-8 min-h-[400px]">
      <div className="relative w-24 h-24">
        <div className="absolute inset-0 border-2 border-zinc-800 rounded-full"></div>
        <div className="absolute inset-0 border-2 border-t-white rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full p-1">
          <img src={LOGO_URL} className="w-full h-full object-cover rounded-full grayscale opacity-40" />
        </div>
      </div>
      <div className="text-center space-y-3">
        <p className="text-white text-xl font-medium tracking-[0.2em] uppercase animate-pulse">
          {LOADING_MESSAGES[msgIdx]}
        </p>
        <p className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest">Spectral Latency: Nominal</p>
      </div>
    </div>
  );
};

const App = () => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<ArtisticStyle>('photorealistic');
  const [ratio, setRatio] = useState<AspectRatio>('1:1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedImage | null>(null);
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [isReg, setIsReg] = useState(false);
  const [sourceImage, setSourceImage] = useState<{ data: string, mimeType: string, preview: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const session = localStorage.getItem(AUTH_STORAGE_KEY);
    if (session) {
      const db = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
      const user = db.find((u: User) => u.email === session);
      if (user) {
        setCurrentUser(user);
        setHistory(user.history || []);
      }
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      const db = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
      const newDb = db.map((u: User) => u.email === currentUser.email ? { ...u, history } : u);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(newDb));
    }
  }, [history, currentUser]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail) return;
    const db = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
    let user = db.find((u: User) => u.email === authEmail);

    if (isReg) {
      if (user) return alert("Account identity already manifest.");
      user = { email: authEmail, history: [] };
      db.push(user);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(db));
    } else if (!user) {
      return alert("Account identity not found in neural database.");
    }

    setCurrentUser(user);
    setHistory(user.history || []);
    localStorage.setItem(AUTH_STORAGE_KEY, user.email);
    setShowAuth(false);
    setAuthEmail('');
  };

  const logout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setCurrentUser(null);
    setHistory([]);
    setResult(null);
    setSourceImage(null);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const r = new FileReader();
      r.onloadend = () => {
        setSourceImage({ 
          data: (r.result as string).split(',')[1], 
          mimeType: file.type, 
          preview: r.result as string 
        });
      };
      r.readAsDataURL(file);
    }
  };

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const parts: any[] = [];

      if (sourceImage) {
        parts.push({
          inlineData: {
            data: sourceImage.data,
            mimeType: sourceImage.mimeType,
          },
        });
      }

      const instructionPrefix = sourceImage ? "Modify this image based on the following instruction: " : "";
      const fullPrompt = `${instructionPrefix}${prompt}. Apply the ${style} artistic style. High quality synthesis.`;
      
      parts.push({ text: fullPrompt });

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts },
        config: {
          imageConfig: { aspectRatio: ratio },
        },
      });

      let imageUrl = '';
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!imageUrl) throw new Error("Manifestation failed: No visual data returned.");
      
      setResult({ url: imageUrl, prompt, timestamp: Date.now() });
    } catch (err: any) {
      setError(err.message || "Synthesis failed.");
    } finally {
      setIsGenerating(false);
    }
  };

  const saveToArchive = () => {
    if (!currentUser) return setShowAuth(true);
    if (result && !history.find(h => h.timestamp === result.timestamp)) {
      setHistory(prev => [result, ...prev]);
    }
  };

  const download = (url: string) => {
    if (!currentUser) return setShowAuth(true);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghost-synthesis-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-black flex flex-col selection:bg-zinc-800 text-white">
      {/* Header */}
      <header className="border-b border-zinc-900 bg-black/90 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl overflow-hidden border border-zinc-800 shadow-2xl">
              <img src={LOGO_URL} className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-[0.2em] uppercase italic leading-none">Ghost AI</h1>
              <p className="text-[10px] text-zinc-500 font-mono mt-1 uppercase tracking-widest">Spectral Synthesis v2</p>
            </div>
          </div>
          <div>
            {currentUser ? (
              <div className="flex items-center space-x-4">
                <div className="text-right hidden sm:block">
                  <p className="text-[9px] text-zinc-500 font-mono uppercase">Operator</p>
                  <p className="text-xs text-white font-medium">{currentUser.email}</p>
                </div>
                <button onClick={logout} className="p-3 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-400 hover:text-white transition-all">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                </button>
              </div>
            ) : (
              <button onClick={() => setShowAuth(true)} className="px-6 py-2.5 bg-zinc-900 border border-zinc-800 rounded-full text-xs font-bold uppercase tracking-widest text-white hover:bg-zinc-800 transition-all">Authorize Identity</button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Config Sidebar */}
        <aside className="lg:col-span-4 space-y-8">
          <section className="bg-zinc-950 border border-zinc-900 rounded-3xl p-8 shadow-2xl space-y-8 relative overflow-hidden">
            <header className="space-y-1">
              <h2 className="text-xs font-bold uppercase tracking-[0.4em] text-white">Parameters</h2>
              <div className="h-[1px] bg-gradient-to-r from-zinc-800 to-transparent w-full"></div>
            </header>

            <form onSubmit={generate} className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex justify-between">Vision Prompt <span className="text-zinc-600">{prompt.length}c</span></label>
                <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Whisper your vision..." className="w-full h-32 bg-black border border-zinc-900 rounded-2xl p-4 text-white placeholder-zinc-800 focus:outline-none focus:border-zinc-500 transition-all resize-none text-sm font-light" />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Reference Asset</label>
                {!sourceImage ? (
                  <div onClick={() => fileRef.current?.click()} className="border border-dashed border-zinc-800 rounded-2xl p-6 text-center cursor-pointer hover:border-zinc-600 hover:bg-zinc-900/40 transition-all group">
                    <input type="file" ref={fileRef} className="hidden" accept="image/*" onChange={onFile} />
                    <svg className="w-6 h-6 mx-auto mb-2 text-zinc-700 group-hover:text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    <p className="text-[10px] text-zinc-600 font-mono uppercase">Upload Frame</p>
                  </div>
                ) : (
                  <div className="relative rounded-2xl overflow-hidden border border-zinc-800 aspect-video bg-black flex items-center justify-center">
                    <img src={sourceImage.preview} className="max-w-full max-h-full object-contain opacity-80" />
                    <button onClick={() => setSourceImage(null)} className="absolute top-2 right-2 p-1.5 bg-black/80 rounded-lg text-white border border-zinc-800">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Artistic Profile</label>
                  <select value={style} onChange={e => setStyle(e.target.value as ArtisticStyle)} className="w-full bg-black border border-zinc-900 rounded-xl p-3 text-white text-xs font-mono uppercase tracking-tighter outline-none">
                    {ARTISTIC_STYLES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Matrix Ratio</label>
                  <div className="grid grid-cols-3 gap-2">
                    {ASPECT_RATIOS.map(r => (
                      <button key={r.value} type="button" onClick={() => setRatio(r.value)} className={`py-2 text-[10px] font-mono rounded-lg border transition-all ${ratio === r.value ? 'bg-white border-white text-black font-bold' : 'bg-black border-zinc-900 text-zinc-600 hover:border-zinc-700'}`}>{r.value}</button>
                    ))}
                  </div>
                </div>
              </div>

              <button type="submit" disabled={isGenerating || !prompt.trim()} className={`w-full py-5 rounded-2xl font-bold uppercase tracking-[0.2em] text-xs transition-all ${isGenerating || !prompt.trim() ? 'bg-zinc-900 text-zinc-700' : 'bg-white text-black hover:bg-zinc-200 shadow-2xl active:scale-[0.98]'}`}>
                {isGenerating ? 'Manifesting...' : 'Initiate Synthesis'}
              </button>
            </form>
          </section>
        </aside>

        {/* Output Section */}
        <div className="lg:col-span-8 space-y-12">
          <section className="bg-zinc-950 border border-zinc-900 rounded-[2.5rem] min-h-[550px] flex flex-col overflow-hidden shadow-2xl relative">
            {!result && !isGenerating ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                <div className="w-24 h-24 border border-zinc-900 rounded-full flex items-center justify-center mb-8 animate-pulse-slow">
                  <img src={LOGO_URL} className="w-full h-full object-cover rounded-full grayscale opacity-10" />
                </div>
                <h3 className="text-white text-lg font-light uppercase tracking-[0.4em] mb-2">Static Frame</h3>
                <p className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest">Awaiting Neural Command...</p>
              </div>
            ) : isGenerating ? (
              <LoadingSpinner />
            ) : result ? (
              <div className="flex-1 flex flex-col group animate-in fade-in duration-1000">
                <div className="relative flex-1 bg-black flex items-center justify-center min-h-[500px] overflow-hidden">
                  <img src={result.url} className="max-w-full max-h-[70vh] object-contain shadow-2xl" />
                  <div className="absolute bottom-8 flex items-center bg-black/90 backdrop-blur-xl border border-zinc-800 rounded-2xl p-2 space-x-2 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                    <button onClick={() => download(result.url)} className="px-6 py-3 bg-zinc-900 hover:bg-zinc-800 rounded-xl text-white text-[10px] font-bold uppercase tracking-widest flex items-center space-x-2">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                      <span>Export</span>
                    </button>
                    <button onClick={saveToArchive} className="px-6 py-3 bg-white hover:bg-zinc-100 rounded-xl text-black text-[10px] font-bold uppercase tracking-widest flex items-center space-x-2">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" /></svg>
                      <span>Preserve</span>
                    </button>
                  </div>
                  {!currentUser && (
                    <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-lg border border-white/20 px-4 py-2 rounded-full text-[10px] text-white font-bold uppercase tracking-widest whitespace-nowrap">
                      Authorization Required for Storage
                    </div>
                  )}
                </div>
                <div className="p-8 border-t border-zinc-900 bg-zinc-950">
                  <p className="text-white text-sm font-light italic leading-relaxed">"{result.prompt}"</p>
                </div>
              </div>
            ) : null}
          </section>

          <section className="space-y-6">
            <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.4em] ml-2">Neural Archive [{history.length}]</h3>
            {history.length === 0 ? (
              <div className="bg-zinc-950/20 border border-zinc-900 border-dashed rounded-3xl py-20 flex items-center justify-center">
                <p className="text-zinc-800 text-[10px] font-mono uppercase">Empty Matrix</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
                {history.map(img => (
                  <div key={img.timestamp} onClick={() => setResult(img)} className="group relative aspect-square rounded-2xl overflow-hidden border border-zinc-900 hover:border-zinc-500 transition-all cursor-pointer">
                    <img src={img.url} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700" />
                    <button onClick={e => { e.stopPropagation(); setHistory(h => h.filter(x => x.timestamp !== img.timestamp)); }} className="absolute top-2 right-2 p-1 bg-black/80 rounded border border-zinc-800 text-zinc-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="py-12 border-t border-zinc-900 bg-black text-center text-zinc-700">
        <p className="text-[9px] font-mono uppercase tracking-[0.5em]">Ghost AI Spectral Synthesis Engine • 2025</p>
      </footer>

      {/* Auth Modal */}
      {showAuth && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/98 backdrop-blur-md">
          <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-[2.5rem] p-12 shadow-2xl relative">
            <button onClick={() => setShowAuth(false)} className="absolute top-8 right-8 text-zinc-500 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <div className="text-center mb-10">
              <div className="w-16 h-16 mx-auto mb-6 rounded-2xl overflow-hidden border border-zinc-800">
                <img src={LOGO_URL} className="w-full h-full object-cover" />
              </div>
              <h3 className="text-xl font-bold text-white uppercase tracking-widest mb-2">{isReg ? 'New Identity' : 'Authorize Identity'}</h3>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">Persistence Initialization</p>
            </div>
            <form onSubmit={handleAuth} className="space-y-6">
              <input type="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="entity@ghost.node" className="w-full bg-black border border-zinc-800 rounded-xl p-4 text-white text-sm outline-none focus:border-zinc-500 transition-all" />
              <button type="submit" className="w-full py-4 bg-white text-black rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-zinc-100 transition-all">
                {isReg ? 'Initialize Node' : 'Connect Identity'}
              </button>
            </form>
            <button onClick={() => setIsReg(!isReg)} className="w-full mt-6 text-[10px] text-zinc-500 hover:text-white uppercase tracking-widest font-bold underline underline-offset-4">
              {isReg ? 'Switch to Connection' : 'Register New Identity'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<App />);
}