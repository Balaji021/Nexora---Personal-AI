import React, { useState } from 'react';
import { View, UserProfile } from '../types';
import { ShieldCheck, Mail, Lock, User, Globe } from 'lucide-react';

interface AuthProps {
  currentView: View;
  onNavigate: (view: View) => void;
  onLoginSuccess: (user: UserProfile) => void;
}

export const AuthFlow: React.FC<AuthProps> = ({ currentView, onNavigate, onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    code: '',
  });

  const [error, setError] = useState<string | null>(null);
  const [generatedCode, setGeneratedCode] = useState<string>(''); // In real app, this is backend only

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate sending email
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    console.log("SIMULATED EMAIL SENT WITH CODE:", code);
    setGeneratedCode(code);
    alert(`[DEMO] Your verification code is: ${code}`);
    onNavigate(View.VERIFY);
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.code === generatedCode || formData.code === 'A1B2C3') { // A1B2C3 as master backdoor for demo
       onNavigate(View.LOGIN);
    } else {
      setError("Invalid code.");
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Mock validation
    if (formData.email && formData.password) {
      // Require code again for "Secure" login simulation mentioned in prompt
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      alert(`[DEMO] Security Check. Enter this code to login: ${code}`);
      const userCode = prompt("Enter the security code:");
      
      if (userCode === code) {
          onLoginSuccess({
            firstName: formData.firstName || 'Demo',
            lastName: formData.lastName || 'User',
            email: formData.email,
            timezone: formData.timezone
          });
      } else {
         alert("Unauthorized login attempt detected. Logging incident.");
      }
    }
  };

  const InputClass = "w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-4";
  const LabelClass = "block text-slate-400 text-sm font-bold mb-2";

  if (currentView === View.REGISTER) {
    return (
      <div className="max-w-md w-full bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-800">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">Join Nexora</h2>
          <p className="text-slate-400 mt-2">Create your secure workspace</p>
        </div>
        <form onSubmit={handleRegister}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LabelClass}>First Name</label>
              <input type="text" className={InputClass} required 
                onChange={e => setFormData({...formData, firstName: e.target.value})} />
            </div>
            <div>
              <label className={LabelClass}>Last Name</label>
              <input type="text" className={InputClass} required
                onChange={e => setFormData({...formData, lastName: e.target.value})} />
            </div>
          </div>
          <label className={LabelClass}>Email Address</label>
          <div className="relative">
            <Mail className="absolute top-3 left-3 h-5 w-5 text-slate-500" />
            <input type="email" className={`${InputClass} pl-10`} required
               onChange={e => setFormData({...formData, email: e.target.value})} />
          </div>
          
          <label className={LabelClass}>Password</label>
          <div className="relative">
             <Lock className="absolute top-3 left-3 h-5 w-5 text-slate-500" />
             <input type="password" className={`${InputClass} pl-10`} required
               onChange={e => setFormData({...formData, password: e.target.value})} />
          </div>

          <label className={LabelClass}>Timezone</label>
          <div className="relative">
             <Globe className="absolute top-3 left-3 h-5 w-5 text-slate-500" />
             <input type="text" className={`${InputClass} pl-10`} value={formData.timezone} readOnly />
          </div>

          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition duration-300 shadow-lg shadow-indigo-500/30">
            Create Account
          </button>
        </form>
        <p className="mt-6 text-center text-slate-500">
          Already have an account? <button onClick={() => onNavigate(View.LOGIN)} className="text-indigo-400 hover:text-indigo-300">Sign In</button>
        </p>
      </div>
    );
  }

  if (currentView === View.VERIFY) {
    return (
      <div className="max-w-md w-full bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-800 text-center">
        <ShieldCheck className="h-16 w-16 text-emerald-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Verify Email</h2>
        <p className="text-slate-400 mb-6">We sent a code to your email.</p>
        {error && <p className="text-red-500 mb-4 bg-red-500/10 p-2 rounded">{error}</p>}
        <form onSubmit={handleVerify}>
          <input type="text" placeholder="ENTER CODE" className={`${InputClass} text-center text-2xl tracking-widest uppercase`} maxLength={6}
             onChange={e => setFormData({...formData, code: e.target.value})} />
          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-lg transition">Verify</button>
        </form>
      </div>
    );
  }

  return ( // LOGIN VIEW
    <div className="max-w-md w-full bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-800">
       <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-white">Welcome Back</h2>
          <p className="text-slate-400 mt-2">Access your Nexora workspace</p>
        </div>
        <form onSubmit={handleLogin}>
          <label className={LabelClass}>Email</label>
          <div className="relative">
            <Mail className="absolute top-3 left-3 h-5 w-5 text-slate-500" />
            <input type="email" className={`${InputClass} pl-10`} required
              onChange={e => setFormData({...formData, email: e.target.value})} />
          </div>
           <label className={LabelClass}>Password</label>
          <div className="relative">
             <Lock className="absolute top-3 left-3 h-5 w-5 text-slate-500" />
             <input type="password" className={`${InputClass} pl-10`} required
               onChange={e => setFormData({...formData, password: e.target.value})} />
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition duration-300 shadow-lg shadow-indigo-500/30">
            Secure Login
          </button>
        </form>
        <p className="mt-6 text-center text-slate-500">
          New here? <button onClick={() => onNavigate(View.REGISTER)} className="text-indigo-400 hover:text-indigo-300">Create Account</button>
        </p>
    </div>
  );
};