
import React, { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { Message, AppSettings, UserProfile, ChatSession, ChatRef } from '../types';
import { sendMessageToGemini } from '../services/geminiService';
import { Send, Volume2, ThumbsUp, ThumbsDown, Copy, Lock, X, ChevronLeft, Trash2, MessageCircle, Clock } from 'lucide-react';

interface ChatProps {
  settings: AppSettings;
  setSettings: (s: AppSettings) => void;
  user: UserProfile;
  setUser?: (u: UserProfile) => void; // Added to save history
  isVoiceMode: boolean; // Received from App
}

export const Chat = forwardRef<ChatRef, ChatProps>(({ settings, setSettings, user, setUser, isVoiceMode }, ref) => {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'model', content: `Hello ${user.firstName}! I'm Nexora. How can I assist you today?`, timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // History State
  const [showHistory, setShowHistory] = useState(false); // Toggle Sidebar
  const [isHistoryUnlocked, setIsHistoryUnlocked] = useState(false); // Lock Status
  const [showLockModal, setShowLockModal] = useState(false); // Modal visibility
  
  const [historyCode, setHistoryCode] = useState(['', '', '', '']);
  const [historyError, setHistoryError] = useState(false);
  const historyInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Refs for Strict State Access during Async Operations
  const isVoiceModeRef = useRef(isVoiceMode);
  const settingsRef = useRef(settings);

  useEffect(() => {
    isVoiceModeRef.current = isVoiceMode;
  }, [isVoiceMode]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const synthesisRef = useRef<SpeechSynthesis>(window.speechSynthesis);

  // Supported Languages Helper
  const languages = [
    { code: 'en-US', label: 'English', voiceName: 'Google US English' },
    { code: 'ta-IN', label: 'Tamil (தமிழ்)', voiceName: 'Google Tamil' },
    { code: 'ml-IN', label: 'Malayalam (മലയാളം)', voiceName: 'Google Malayalam' },
    { code: 'hi-IN', label: 'Hindi (हिंदी)', voiceName: 'Google Hindi' }
  ];

  // Auto scroll
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // Use current settings from Ref to ensure consistency
    const currentSettings = settingsRef.current;
    
    const responseText = await sendMessageToGemini(messages, input, currentSettings, user.portfolio);

    const aiMsg: Message = { 
      id: (Date.now() + 1).toString(), 
      role: 'model', 
      content: responseText, 
      timestamp: Date.now() 
    };
    
    setMessages(prev => [...prev, aiMsg]);
    setIsLoading(false);

    // Automatic Voice Reply if Mode is ON (Checked via Ref to avoid stale state)
    if (isVoiceModeRef.current) {
      handleSpeak(responseText, currentSettings.language);
    }
  };

  const handleSpeak = (text: string, forcedLanguage?: string) => {
    // Security check: If voice mode was just turned off externally, this prevents new speech
    if (!isVoiceModeRef.current) return;

    if (synthesisRef.current.speaking) {
      synthesisRef.current.cancel();
    }
    
    // Remove formatting asterisks for speech
    const cleanText = text.replace(/\*\*/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = synthesisRef.current.getVoices();
    
    // Use the language from the arg (context-aware) or current settings
    const targetLangCode = forcedLanguage || settingsRef.current.language;
    utterance.lang = targetLangCode;
    
    // Try to find an exact match for the selected language
    const targetVoice = voices.find(v => v.lang.includes(targetLangCode));
    if (targetVoice) {
      utterance.voice = targetVoice;
    }

    synthesisRef.current.speak(utterance);
  };

  const handleCopy = (text: string) => {
    // Remove highlighting markers before copying
    navigator.clipboard.writeText(text.replace(/\*\*/g, ''));
  };

  // INSTANT RELOAD: Saves history silently and resets
  const handleInstantReload = () => {
    if (messages.length <= 1) return; // Don't save empty initial chats
    
    // 1. Create a Session Object
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: `Chat - ${new Date().toLocaleString()}`,
      timestamp: Date.now(),
      messages: [...messages]
    };

    // 2. Save to User Profile (Persists via App.tsx logic)
    if (setUser) {
      const updatedSessions = [newSession, ...(user.sessions || [])];
      setUser({ ...user, sessions: updatedSessions });
    }

    // 3. Reset UI Instantly
    setMessages([{ id: Date.now().toString(), role: 'model', content: `Hello ${user.firstName}! I'm Nexora. How can I assist you today?`, timestamp: Date.now() }]);
  };

  // Expose reset logic to parent
  useImperativeHandle(ref, () => ({
    resetSession: handleInstantReload
  }));

  const restoreSession = (session: ChatSession) => {
     if (window.confirm("Restore this previous session? Current unsaved messages will be lost.")) {
        setMessages(session.messages);
        closeHistory();
     }
  };

  const deleteSession = (e: React.MouseEvent, sessionId: string) => {
     e.stopPropagation();
     if (setUser && window.confirm("Delete this history permanently?")) {
        const updatedSessions = (user.sessions || []).filter(s => s.id !== sessionId);
        setUser({ ...user, sessions: updatedSessions });
     }
  };

  // --- History Lock Handlers (Retained for internal logic, but UI trigger removed) ---
  const closeHistory = () => {
    setShowHistory(false);
    setIsHistoryUnlocked(false); // Re-lock immediately on close
    setHistoryCode(['', '', '', '']);
  };

  const handleHistoryCodeChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    const newCode = [...historyCode];
    newCode[index] = value;
    setHistoryCode(newCode);
    setHistoryError(false);
    if (value && index < 3) {
      historyInputRefs.current[index + 1]?.focus();
    }
    // Check unlock
    if (index === 3 && value) {
       const fullCode = newCode.slice(0,3).join('') + value;
       if (fullCode === '0211') {
          setIsHistoryUnlocked(true);
          setShowLockModal(false);
          setShowHistory(true);
          setHistoryCode(['', '', '', '']); // reset for security
       } else {
          setHistoryError(true);
          setTimeout(() => setHistoryCode(['', '', '', '']), 500);
          setTimeout(() => historyInputRefs.current[0]?.focus(), 500);
       }
    }
  };

  // Helper to render text with custom highlighting
  const formatMessage = (content: string) => {
    // Split by **text**
    // Regex captures the text inside ** **
    const parts = content.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, index) => {
      // Even indices are normal text, Odd indices are captured group (highlighted)
      if (index % 2 === 1) {
        return (
          <span key={index} className="text-blue-600 dark:text-blue-400 font-semibold">
            {part}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  return (
    <div className="flex h-full w-full bg-white dark:bg-slate-950 transition-colors duration-300 relative overflow-hidden">
      
      {/* HISTORY SIDEBAR OVERLAY (Hidden by default, no trigger button) */}
      <div className={`absolute top-0 left-0 h-full w-72 bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30 transform transition-transform duration-300 ease-in-out ${showHistory ? 'translate-x-0' : '-translate-x-full'}`}>
         <div className="p-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
               History
            </h3>
            <button 
              onClick={closeHistory}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 rounded-full"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
         </div>
         
         <div className="p-4 overflow-y-auto h-full pb-20">
            {(!user.sessions || user.sessions.length === 0) ? (
              <div className="text-center mt-10 text-slate-400 text-sm">
                No previous chats saved.
              </div>
            ) : (
              <div className="space-y-3">
                 {user.sessions.map(session => (
                    <div 
                      key={session.id}
                      onClick={() => restoreSession(session)}
                      className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-sm transition group relative"
                    >
                       <div className="flex justify-between items-start">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                             <MessageCircle className="h-4 w-4 text-blue-500" />
                             <span className="truncate w-32">Chat {new Date(session.timestamp).toLocaleDateString()}</span>
                          </div>
                          <button 
                            onClick={(e) => deleteSession(e, session.id)}
                            className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                             <Trash2 className="h-3.5 w-3.5" />
                          </button>
                       </div>
                       <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-400">
                          <Clock className="h-3 w-3" /> {new Date(session.timestamp).toLocaleTimeString()} • {session.messages.length} msgs
                       </div>
                    </div>
                 ))}
              </div>
            )}
         </div>
      </div>

      {/* LOCK MODAL */}
      {showLockModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
           <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-80 text-center relative">
             <button onClick={() => setShowLockModal(false)} className="absolute top-3 right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X className="h-5 w-5"/></button>
             <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-full w-fit mx-auto mb-4">
                <Lock className="h-6 w-6 text-blue-600 dark:text-blue-400" />
             </div>
             <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Unlock History</h3>
             <div className="flex justify-center gap-2 mb-4">
                {historyCode.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => { historyInputRefs.current[idx] = el; }}
                    type="password" 
                    inputMode="numeric"
                    className={`w-10 h-12 text-center text-xl font-bold border rounded-lg bg-slate-50 dark:bg-slate-800 outline-none transition-all
                      ${historyError 
                        ? 'border-red-400 text-red-500 animate-shake' 
                        : 'border-slate-300 dark:border-slate-600 text-slate-800 dark:text-white focus:border-blue-500'
                      }`}
                    value={digit}
                    onChange={(e) => handleHistoryCodeChange(idx, e.target.value)}
                  />
                ))}
             </div>
             <p className="text-xs text-slate-400">Enter access code (0211)</p>
           </div>
        </div>
      )}

      {/* MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col relative">
        
        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 pt-6" ref={chatContainerRef}>
          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              
              {/* Bot Avatar - STRICT Rendering */}
              {msg.role === 'model' && (
                <div className="flex-shrink-0 h-10 w-10 rounded-full overflow-hidden shadow-md bg-blue-600">
                  <img src={user.botAvatarUrl || "https://api.dicebear.com/7.x/bottts/svg?seed=Nexora"} alt="AI" className="h-full w-full object-cover" />
                </div>
              )}

              <div className={`max-w-[85%] md:max-w-[75%] flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`
                  px-5 py-4 rounded-2xl shadow-sm text-sm leading-relaxed
                  ${msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-br-none' 
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-none'}
                `}>
                  <div className="whitespace-pre-wrap">{formatMessage(msg.content)}</div>
                </div>

                {/* Action Buttons for Bot */}
                {msg.role === 'model' && (
                  <div className="flex items-center gap-3 mt-2 ml-2">
                     <button className="p-1 text-slate-400 hover:text-blue-500 transition"><ThumbsUp className="h-4 w-4" /></button>
                     <button className="p-1 text-slate-400 hover:text-red-500 transition"><ThumbsDown className="h-4 w-4" /></button>
                     <button onClick={() => handleCopy(msg.content)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition flex items-center gap-1 text-xs">
                        <Copy className="h-3 w-3" /> Copy
                     </button>
                     <button onClick={() => handleSpeak(msg.content)} className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition" title="Read Aloud">
                        <Volume2 className="h-4 w-4" />
                     </button>
                  </div>
                )}
              </div>

              {/* User Avatar - STRICT Rendering */}
              {msg.role === 'user' && (
                <div className="flex-shrink-0 h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shadow-md">
                  <img src={user.avatarUrl} alt="User" className="h-full w-full object-cover" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-4 justify-start">
               <div className="flex-shrink-0 h-10 w-10 rounded-full overflow-hidden shadow-md bg-blue-600">
                  <img src={user.botAvatarUrl || "https://api.dicebear.com/7.x/bottts/svg?seed=Nexora"} alt="AI" className="h-full w-full object-cover" />
               </div>
               <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-5 py-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2 text-slate-500 text-sm">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
               </div>
            </div>
          )}
        </div>

        {/* Bottom Input Area */}
        <div className="p-6 pt-2">
          {/* Input Bar */}
          <div className="max-w-4xl mx-auto relative flex items-end gap-3">
             <div className="flex-shrink-0 h-10 w-10 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 mb-1 hidden sm:block shadow-sm">
                <img src={user.avatarUrl} alt="User" className="h-full w-full object-cover" />
             </div>
             
             <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg shadow-slate-200/50 dark:shadow-none p-2 flex items-center gap-2 transition-colors duration-300">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={`Type a message in ${languages.find(l => l.code === settings.language)?.label.split(' ')[0]}...`}
                  className="flex-1 bg-transparent border-none focus:ring-0 text-slate-800 dark:text-slate-200 px-4 py-3 placeholder-slate-400"
                />
                
                <button 
                   onClick={handleSend}
                   disabled={isLoading || !input.trim()}
                   className="p-3 bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/40 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                   <Send className="h-5 w-5" />
                </button>
             </div>
          </div>
          
          <div className="text-center mt-3 text-xs text-slate-400 dark:text-slate-500">
             Nexora uses Gemini 3 Pro Preview. Check important code.
          </div>
        </div>
      </div>
    </div>
  );
});
