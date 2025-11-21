
import React, { useState, useEffect, useRef } from 'react';
import { DashboardTab, UserProfile, AppSettings, ChatRef } from './types';
import { Chat } from './components/Chat';
import { CalendarWidget } from './components/CalendarWidget';
import { Profile } from './components/Profile';
import { MessageSquare, Calendar as CalIcon, Settings, Sun, Moon, Bot, UploadCloud, Github, Linkedin, Sparkles, X, ChevronRight, ExternalLink, Volume2, VolumeX, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { loadUserProfile, saveUserProfile } from './services/supabaseClient';

const App: React.FC = () => {
  const [tab, setTab] = useState<DashboardTab>(DashboardTab.CHAT);
  const [darkMode, setDarkMode] = useState(true); // Default to Dark Mode
  
  // Profile State
  const [isProfileUnlocked, setIsProfileUnlocked] = useState(false);
  const [showPortfolioPopup, setShowPortfolioPopup] = useState(true);

  // Voice & Language State (Lifted to App level)
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  
  // Ref for Chat Actions
  const chatRef = useRef<ChatRef>(null);

  // Initial Default User (Will be overwritten by DB/LocalStorage)
  const defaultUser: UserProfile = {
    firstName: 'Guest111',
    lastName: 'Developer1',
    email: 'guest@nexora.ai',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    botAvatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Nexora',
    linkedIn: 'https://www.linkedin.com/in/balajiselvaraj0211',
    github: 'https://github.com/Balaji021',
    portfolio: 'https://balaji-techfolio.netlify.app/',
    sessions: [],
    contextData: ''
  };

  const [user, setUserState] = useState<UserProfile>(defaultUser);
  
  // Global App Settings
  const [settings, setSettings] = useState<AppSettings>({
    persona: 'Professional',
    contextData: '',
    ttsLanguage: 'en-US',
    language: 'en-US'
  });

  // Load Profile on Mount
  useEffect(() => {
    const initUser = async () => {
      const loadedUser = await loadUserProfile(defaultUser);
      setUserState(loadedUser);
      // Sync persisted context to settings for RAG
      if (loadedUser.contextData) {
        setSettings(prev => ({ ...prev, contextData: loadedUser.contextData! }));
      }
    };
    initUser();
  }, []);

  // Wrapper to Auto-Save User Profile on Change
  const updateUser = (newUser: UserProfile) => {
    setUserState(newUser);
    saveUserProfile(newUser); // Persist to DB/Local
  };

  // Update Context Persistence when Settings Change
  useEffect(() => {
    if (settings.contextData && settings.contextData !== user.contextData) {
       updateUser({ ...user, contextData: settings.contextData });
    }
  }, [settings.contextData]);

  // Supported Languages for Selector
  const languages = [
    { code: 'en-US', label: 'English' },
    { code: 'ta-IN', label: 'Tamil (தமிழ்)' },
    { code: 'ml-IN', label: 'Malayalam (മലയാളം)' },
    { code: 'hi-IN', label: 'Hindi (हिंदी)' }
  ];

  // Handle Theme Toggle
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleAvatarClick = () => {
    setTab(DashboardTab.PROFILE);
  };

  const handleProfileSave = () => {
    // Redirect to Chat after personalization
    setTab(DashboardTab.CHAT);
  };

  const toggleVoiceMode = () => {
    const newMode = !isVoiceMode;
    setIsVoiceMode(newMode);
    
    // IMMEDIATELY stop speaking if turned off
    if (!newMode) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <div className="flex h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-200 overflow-hidden transition-colors duration-300 font-sans relative">
      
      {/* Sidebar - Matches Screenshot */}
      <aside className="w-64 flex-shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-colors duration-300 z-20">
        {/* Logo Area */}
        <div className="p-6 flex items-center gap-3">
          <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-md">
            N
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">Nexora</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1 mt-2">
          <NavButton 
            active={tab === DashboardTab.CHAT} 
            onClick={() => setTab(DashboardTab.CHAT)} 
            icon={<MessageSquare />} 
            label="Chat" 
          />
          <NavButton 
            active={tab === DashboardTab.CALENDAR} 
            onClick={() => setTab(DashboardTab.CALENDAR)} 
            icon={<CalIcon />} 
            label="Calendar" 
          />
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Header (Contextual) */}
        <header className="h-16 flex-shrink-0 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 transition-colors duration-300 z-40">
            <h1 className="text-xl font-bold text-slate-800 dark:text-white hidden md:block">
              {tab === DashboardTab.CHAT && 'Chat'}
              {tab === DashboardTab.CALENDAR && 'Calendar'}
              {tab === DashboardTab.PROFILE && 'Profile'}
            </h1>
            
            {/* Right Actions Area */}
            <div className="flex items-center gap-4 ml-auto">
              
              {/* Voice & Language Controls (Moved Here) */}
              <div className="flex items-center gap-2 mr-2 border-r border-slate-200 dark:border-slate-800 pr-4">
                 
                 {/* Reload / Reset Button */}
                 {tab === DashboardTab.CHAT && (
                    <button 
                      onClick={() => chatRef.current?.resetSession()}
                      className="p-2 rounded-lg shadow-sm bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center gap-2 mr-2"
                      title="Reset & Save Chat"
                    >
                      <RotateCcw className="h-5 w-5" />
                    </button>
                 )}

                 {/* Voice Mode Toggle */}
                 <button
                   onClick={toggleVoiceMode}
                   className={`p-2 rounded-lg shadow-sm transition flex items-center gap-2
                      ${isVoiceMode 
                        ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/50' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }
                   `}
                   title={isVoiceMode ? "Voice Mode On (Click to Mute)" : "Voice Mode Off"}
                 >
                   {isVoiceMode ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                 </button>

                 {/* Language Equalizer */}
                 <div className="relative">
                   <button 
                     onClick={() => setShowLangMenu(!showLangMenu)}
                     className={`p-2 rounded-lg shadow-sm transition flex items-center gap-2
                       ${showLangMenu 
                         ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' 
                         : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}
                     `}
                     title="Language Settings"
                   >
                     <SlidersHorizontal className="h-5 w-5" />
                   </button>
                   
                   {/* Language Dropdown Menu */}
                   {showLangMenu && (
                     <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden py-1 z-50">
                       {languages.map(lang => (
                         <button
                           key={lang.code}
                           onClick={() => {
                             setSettings({...settings, language: lang.code});
                             setShowLangMenu(false);
                           }}
                           className={`w-full text-left px-4 py-2 text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800
                             ${settings.language === lang.code ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50 dark:bg-blue-900/10' : 'text-slate-700 dark:text-slate-300'}
                           `}
                         >
                           {lang.label}
                         </button>
                       ))}
                     </div>
                   )}
                 </div>
              </div>

              {/* Social Links */}
              <div className="flex items-center gap-2 mr-2 border-r border-slate-200 dark:border-slate-800 pr-4">
                 {user.github && (
                   <a href={user.github} target="_blank" rel="noopener noreferrer" className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white transition" title="GitHub">
                     <Github className="h-5 w-5" />
                   </a>
                 )}
                 {user.linkedIn && (
                   <a href={user.linkedIn} target="_blank" rel="noopener noreferrer" className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition" title="LinkedIn">
                     <Linkedin className="h-5 w-5" />
                   </a>
                 )}
              </div>

              {/* Theme Toggle */}
              <button 
                 onClick={() => setDarkMode(!darkMode)}
                 className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                 title="Toggle Theme"
               >
                 {darkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
               </button>

              <div 
                onClick={handleAvatarClick}
                className="h-9 w-9 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 cursor-pointer hover:ring-2 hover:ring-blue-500 transition"
                title="View Profile"
              >
                <img src={user.avatarUrl} alt="User" className="h-full w-full object-cover" />
              </div>
            </div>
        </header>

        {/* Content Body */}
        <div className="flex-1 overflow-hidden relative">
           {tab === DashboardTab.CHAT && (
              <Chat 
                ref={chatRef}
                settings={settings} 
                setSettings={setSettings} 
                user={user} 
                setUser={updateUser} // Pass updated user handler to Chat
                isVoiceMode={isVoiceMode} 
              />
           )}
           {tab === DashboardTab.CALENDAR && <CalendarWidget />}
           {tab === DashboardTab.PROFILE && (
              <Profile 
                user={user} 
                setUser={updateUser} 
                settings={settings} 
                setSettings={setSettings}
                isUnlocked={isProfileUnlocked}
                onUnlock={() => setIsProfileUnlocked(true)}
                onSave={handleProfileSave}
              />
           )}
        </div>
      </main>

      {/* Floating Portfolio Popup */}
      {user.portfolio && showPortfolioPopup && (
        <div className="fixed bottom-24 right-6 z-50 animate-bounce-in">
          <div className="relative group">
            <button 
              onClick={() => setShowPortfolioPopup(false)}
              className="absolute -top-2 -right-2 z-10 bg-white dark:bg-slate-700 text-slate-400 hover:text-red-500 rounded-full p-1 shadow-md border border-slate-100 dark:border-slate-600 opacity-0 group-hover:opacity-100 transition-all duration-200"
              title="Dismiss"
            >
              <X className="h-3 w-3" />
            </button>
            
            <a 
              href={user.portfolio} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-4 bg-white dark:bg-slate-900 p-1.5 pr-5 rounded-full shadow-2xl border border-slate-100 dark:border-slate-700 hover:shadow-blue-500/20 hover:border-blue-500/30 dark:hover:border-blue-500/30 transition-all transform hover:-translate-y-1 cursor-pointer"
            >
              <div className="bg-gradient-to-br from-orange-400 to-pink-600 rounded-full p-3 shadow-lg">
                 <Sparkles className="h-5 w-5 text-white animate-pulse" />
              </div>
              <div className="flex flex-col">
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">Developer</span>
                 <span className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1">
                    Visit my portfolio! <ExternalLink className="h-3 w-3 opacity-50" />
                 </span>
              </div>
            </a>
            
            {/* Floating dots decoration */}
            <span className="absolute -top-1 left-10 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-pink-500"></span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

// Navigation Button Component
const NavButton = ({ active, onClick, icon, label, disabled }: any) => (
  <button 
    onClick={onClick}
    disabled={disabled}
    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition duration-200 text-sm font-medium
      ${disabled ? 'opacity-50 cursor-not-allowed text-slate-400' : ''}
      ${active 
        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-l-4 border-blue-600 dark:border-blue-400' 
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white border-l-4 border-transparent'
      }`}
  >
    <span className={active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}>
      {typeof icon === 'string' ? icon : React.cloneElement(icon, { className: "h-5 w-5" })}
    </span>
    <span>{label}</span>
  </button>
);

export default App;
