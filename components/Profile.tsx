
import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, AppSettings } from '../types';
import { Lock, UploadCloud, User, Linkedin, Github, CheckCircle, X, Trash2, Loader2, FileText, Sparkles, Globe, Camera } from 'lucide-react';
import { uploadFile } from '../services/supabaseClient';
import * as pdfjsLib from 'pdfjs-dist';

// Fix for PDF.js worker setup
// We use the CDNJS UMD build for the worker to ensure it loads as a classic script
// avoiding 'importScripts' errors with ES modules.
// @ts-ignore
const pdfjs: any = (pdfjsLib as any).default || pdfjsLib;
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

interface ProfileProps {
  user: UserProfile;
  setUser: (u: UserProfile) => void;
  settings: AppSettings;
  setSettings: (s: AppSettings) => void;
  isUnlocked: boolean;
  onUnlock: () => void;
  onSave: () => void; // Function to redirect to chat
}

export const Profile: React.FC<ProfileProps> = ({ 
  user, setUser, settings, setSettings, isUnlocked, onUnlock, onSave
}) => {
  const [code, setCode] = useState(['', '', '', '']);
  const [error, setError] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  
  // Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null); // For Resume

  const botAvatarInputRef = useRef<HTMLInputElement>(null); // For Bot Avatar
  const userAvatarInputRef = useRef<HTMLInputElement>(null); // For User Avatar

  // --- LOCK SCREEN LOGIC ---
  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1); // Allow only 1 digit
    
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError(false);

    // Auto focus next input
    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'Enter') {
        handleUnlock();
    }
  };

  const handleUnlock = () => {
    const enteredCode = code.join('');
    if (enteredCode === '0211') {
      onUnlock();
    } else {
      setError(true);
      setCode(['', '', '', '']);
      inputRefs.current[0]?.focus();
    }
  };

  // --- PDF PARSING LOGIC ---
  const extractTextFromPdf = async (file: File): Promise<string> => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      // Use the resolved pdfjs instance
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + '\n';
      }
      return fullText;
    } catch (e) {
      console.error("PDF Extraction Error:", e);
      return "Error extracting text from PDF. Please try converting to .txt";
    }
  };

  // Handle Resume Upload
  const handleResumeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadStatus("Uploading to Supabase...");

    try {
      // 1. Upload to Supabase
      const { url, error } = await uploadFile(file, user.email.split('@')[0]);
      
      if (error) {
        alert("Failed to upload to Supabase. Make sure you created a public bucket named 'resumes'.");
        setUploadStatus("Upload Failed");
        setIsUploading(false);
        return;
      }

      setUploadStatus("Parsing Document...");

      // 2. Extract Text based on type
      let extractedText = '';
      if (file.type === 'application/pdf') {
        extractedText = await extractTextFromPdf(file);
      } else if (file.type === 'text/plain') {
        extractedText = await file.text();
      } else {
         // Fallback for other types
         extractedText = `[File uploaded: ${file.name}]\nURL: ${url}\n(Note: Text extraction for this file type is limited in this demo. PDF and TXT recommended.)`;
      }

      // 3. Update State
      setSettings({ 
        ...settings, 
        contextData: extractedText,
        resumeUrl: url || undefined
      });

      setUploadStatus("Success!");
      setTimeout(() => setUploadStatus(null), 2000);

    } catch (err) {
      console.error(err);
      setUploadStatus("Error");
    } finally {
      setIsUploading(false);
    }
  };

  // Handle Avatar Uploads
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'bot' | 'user') => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // Upload file
      const { url, error } = await uploadFile(file, `avatar-${type}-${user.email.split('@')[0]}`);
      if (error || !url) {
         alert("Failed to upload avatar.");
         return;
      }
      
      // Update user state (This now triggers saveUserProfile via App.tsx wrapper)
      if (type === 'bot') {
         setUser({ ...user, botAvatarUrl: url });
      } else {
         setUser({ ...user, avatarUrl: url });
      }
    } catch (err) {
       console.error("Avatar upload error", err);
    }
  };


  if (!isUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-50 dark:bg-slate-950 transition-colors p-4">
        <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl shadow-2xl max-w-md w-full text-center border border-slate-100 dark:border-slate-800">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-full w-fit mx-auto mb-6">
            <Lock className="h-8 w-8 text-blue-600 dark:text-blue-400" />
          </div>
          
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Restricted Access</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-8">Enter your unique developer access code.</p>
          
          <div className="flex justify-center gap-4 mb-8">
            {code.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => { inputRefs.current[idx] = el; }}
                type="password" 
                inputMode="numeric"
                className={`w-14 h-16 text-center text-2xl font-bold border-2 rounded-xl bg-slate-50 dark:bg-slate-800 outline-none transition-all
                  ${error 
                    ? 'border-red-400 text-red-500 focus:border-red-500 bg-red-50 dark:bg-red-900/10' 
                    : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                  }`}
                value={digit}
                onChange={(e) => handleCodeChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
              />
            ))}
          </div>

          <button 
            onClick={handleUnlock}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-600/30 active:scale-95"
          >
            Unlock Profile
          </button>
          
          {error && <p className="mt-4 text-red-500 text-sm font-medium animate-pulse">Access Denied. Incorrect Code.</p>}
        </div>
      </div>
    );
  }

  // --- MAIN PROFILE UI ---
  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6 lg:p-10 transition-colors">
      <div className="max-w-7xl mx-auto">
        
        <header className="mb-10 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Personalize Nexora</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2">Upload your data and customize appearances.</p>
          </div>
          <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-xs font-bold tracking-wide uppercase border border-green-200 dark:border-green-800">
            <CheckCircle className="h-4 w-4" /> Access Granted
          </div>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          
          {/* LEFT COLUMN (Inputs & Cards) */}
          <div className="xl:col-span-2 space-y-8">
            
            {/* Row 1: Avatars */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Nexora Avatar */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center text-center">
                <div className="w-full flex items-center gap-2 mb-6 text-sm font-semibold text-slate-500 dark:text-slate-400">
                  <span className="p-1.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-md"><User className="h-4 w-4"/></span>
                  Nexora Avatar
                </div>
                <div 
                  className="relative group cursor-pointer mb-4" 
                  onClick={() => botAvatarInputRef.current?.click()}
                >
                  <div className="h-24 w-24 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 p-1">
                    <div className="h-full w-full rounded-full bg-white dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                       <img src={user.botAvatarUrl || "https://api.dicebear.com/7.x/bottts/svg?seed=Nexora"} alt="AI" className="h-full w-full object-cover" />
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-medium">
                    <Camera className="h-6 w-6" />
                  </div>
                  <input 
                    type="file" 
                    ref={botAvatarInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={(e) => handleAvatarUpload(e, 'bot')} 
                  />
                </div>
                <p className="text-xs text-slate-400">Click to change</p>
              </div>

              {/* User Avatar */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center text-center">
                <div className="w-full flex items-center gap-2 mb-6 text-sm font-semibold text-slate-500 dark:text-slate-400">
                   <span className="p-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-md"><User className="h-4 w-4"/></span>
                   My Profile Picture
                </div>
                <div 
                  className="relative group cursor-pointer mb-4"
                  onClick={() => userAvatarInputRef.current?.click()}
                >
                   <div className="h-24 w-24 rounded-full bg-blue-100 dark:bg-slate-800 overflow-hidden border-4 border-white dark:border-slate-700 shadow-lg">
                      <img src={user.avatarUrl} alt="Me" className="h-full w-full object-cover" />
                   </div>
                    <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-medium">
                     <Camera className="h-6 w-6" />
                  </div>
                  <input 
                    type="file" 
                    ref={userAvatarInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={(e) => handleAvatarUpload(e, 'user')} 
                  />
                </div>
                <p className="text-xs text-slate-400">Click to upload</p>
              </div>
            </div>

            {/* Row 2: Knowledge Base (File Upload) */}
            <div className="bg-white dark:bg-slate-900 p-1 rounded-2xl border border-blue-500 shadow-sm relative overflow-hidden">
               <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
               <div className="p-6">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
                    <UploadCloud className="h-5 w-5 text-blue-600" /> Knowledge Base (Resume)
                  </h3>
                  
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept=".pdf,.txt,.md" 
                    onChange={handleResumeSelect}
                  />

                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-colors group relative
                      ${isUploading ? 'bg-blue-50 dark:bg-blue-900/10 border-blue-300 cursor-wait' : 'border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'}
                    `}
                  >
                    {isUploading ? (
                      <Loader2 className="h-12 w-12 text-blue-500 animate-spin mb-3" />
                    ) : (
                      <UploadCloud className="h-12 w-12 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 transition-colors mb-3" />
                    )}
                    
                    <p className="text-slate-500 dark:text-slate-400 font-medium">
                      {isUploading ? uploadStatus : "Drop PDF or Text file here"}
                    </p>
                    {!isUploading && <p className="text-xs text-slate-400 mt-1">Supports .pdf, .txt</p>}
                  </div>

                  {settings.resumeUrl && (
                    <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800 flex items-center gap-3 text-sm text-blue-700 dark:text-blue-300 overflow-hidden">
                      <span className="flex-shrink-0"><FileText className="h-4 w-4"/></span>
                      <a href={settings.resumeUrl} target="_blank" rel="noopener noreferrer" className="truncate flex-1 hover:underline">
                        View Uploaded Resume
                      </a>
                      <span className="text-xs opacity-70 bg-blue-100 dark:bg-blue-800 px-2 py-0.5 rounded">Supabase</span>
                    </div>
                  )}
               </div>
            </div>

            {/* Row 3: Identity Form */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Identity</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">First Name</label>
                  <input 
                    type="text" 
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-3 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                    value={user.firstName}
                    onChange={e => setUser({...user, firstName: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Last Name</label>
                  <input 
                    type="text" 
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-3 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                    value={user.lastName}
                    onChange={e => setUser({...user, lastName: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <Linkedin className="absolute top-3.5 left-4 h-5 w-5 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="LinkedIn URL"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-12 pr-4 py-3 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition placeholder-slate-400"
                    value={user.linkedIn || ''}
                    onChange={e => setUser({...user, linkedIn: e.target.value})}
                  />
                </div>
                <div className="relative">
                  <Github className="absolute top-3.5 left-4 h-5 w-5 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="GitHub URL"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-12 pr-4 py-3 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition placeholder-slate-400"
                    value={user.github || ''}
                    onChange={e => setUser({...user, github: e.target.value})}
                  />
                </div>
                 <div className="relative">
                  <Globe className="absolute top-3.5 left-4 h-5 w-5 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Portfolio URL"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-12 pr-4 py-3 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition placeholder-slate-400"
                    value={user.portfolio || ''}
                    onChange={e => setUser({...user, portfolio: e.target.value})}
                  />
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN (Extracted Context) */}
          <div className="xl:col-span-1">
             <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm h-full flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900">
                   <h3 className="font-bold text-slate-900 dark:text-white">Extracted Context</h3>
                   <button 
                     onClick={() => setSettings({...settings, contextData: '', resumeUrl: undefined})}
                     className="text-xs font-bold text-red-500 hover:text-red-600 flex items-center gap-1"
                   >
                     <Trash2 className="h-3 w-3" /> CLEAR
                   </button>
                </div>
                <div className="flex-1 p-0 bg-slate-50 dark:bg-slate-950 relative">
                   <div className="absolute inset-0 overflow-auto p-4">
                     <div className="bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800 min-h-full rounded-lg p-4 font-mono text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                        {/* Header line resembling editor */}
                        <div className="flex justify-between text-[10px] text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-2 mb-2">
                           <span>resume_parsed_data</span>
                           <span>{settings.contextData.length} chars</span>
                        </div>
                        {settings.contextData || <span className="text-slate-400 italic">No context data extracted yet. Upload a resume (PDF/TXT) to see it here.</span>}
                     </div>
                   </div>
                </div>
             </div>
          </div>

        </div>

        <div className="mt-8 flex justify-end">
           <button 
             onClick={onSave}
             className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-blue-600/20 transition transform hover:-translate-y-0.5 flex items-center gap-2"
           >
              <Sparkles className="h-5 w-5" />
              Personalize Nexora
           </button>
        </div>

      </div>
    </div>
  );
}
