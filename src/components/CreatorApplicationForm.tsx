import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, CheckCircle2, User, Mail, Link as LinkIcon, Instagram, Briefcase, MapPin, Phone, AlertCircle } from 'lucide-react';
import { submitCreatorApplication } from '../firebaseService';

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  portfolioUrl?: string;
  socialHandle?: string;
  experience?: string;
  city?: string;
}

export default function CreatorApplicationForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    portfolioUrl: '',
    socialHandle: '',
    experience: '',
    city: ''
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  const validateField = (name: string, value: string) => {
    let error = '';
    switch (name) {
      case 'name':
        if (!value.trim()) error = 'Name is required';
        else if (value.trim().length < 2) error = 'Name must be at least 2 characters';
        break;
      case 'email':
        if (!value.trim()) error = 'Email is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Please enter a valid email address';
        break;
      case 'phone':
        if (!value.trim()) error = 'Phone is required';
        break;
      case 'portfolioUrl':
        if (!value.trim()) error = 'Portfolio link is required';
        else if (!/^https?:\/\/.+/.test(value)) error = 'Please enter a valid URL (starting with http/https)';
        break;
      case 'socialHandle':
        if (!value.trim()) error = 'Social handle is required';
        break;
      case 'city':
        if (!value.trim()) error = 'City is required';
        break;
      case 'experience':
        if (!value.trim()) error = 'Experience summary is required';
        else if (value.trim().length < 20) error = 'Please provide a bit more detail (min 20 chars)';
        break;
    }
    return error;
  };

  useEffect(() => {
    const newErrors: FormErrors = {};
    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key as keyof typeof formData]);
      if (error) newErrors[key as keyof FormErrors] = error;
    });
    setErrors(newErrors);
  }, [formData]);

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setTouched({ ...touched, [e.target.name]: true });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const isFormValid = Object.keys(errors).length === 0 && 
                      formData.name && formData.email && formData.portfolioUrl && formData.socialHandle;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const allTouched = Object.keys(formData).reduce((acc, key) => ({ ...acc, [key]: true }), {});
    setTouched(allTouched);

    if (!isFormValid) return;

    setStatus('submitting');
    try {
      await submitCreatorApplication(formData);
      setStatus('success');
      setFormData({ name: '', email: '', phone: '', portfolioUrl: '', socialHandle: '', experience: '', city: '' });
      setTouched({});
    } catch (error) {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 5000);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4">
      <div className="relative bg-zinc-900 border border-zinc-800 p-8 sm:p-12 rounded-[40px] shadow-2xl">
        <AnimatePresence mode="wait">
          {status === 'success' ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="text-center py-12"
            >
              <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-8">
                <CheckCircle2 className="w-12 h-12 text-emerald-500" />
              </div>
              <h3 className="text-3xl font-bold text-white mb-4">Application Sent!</h3>
              <p className="text-zinc-400 text-lg">Our talent team will review your portfolio and reach out if there's a match. Good luck!</p>
              <button 
                onClick={() => setStatus('idle')}
                className="mt-8 text-emerald-500 font-semibold hover:text-emerald-400 transition-colors"
              >
                Submit another application
              </button>
            </motion.div>
          ) : (
            <motion.form 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit} 
              className="space-y-8"
              noValidate
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {/* Name */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Full Name</label>
                  <div className="relative">
                    <User className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.name && errors.name ? 'text-red-500' : 'text-zinc-600'}`} />
                    <input 
                      name="name"
                      type="text" 
                      placeholder="Jane Creator"
                      value={formData.name}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all ${
                        touched.name && errors.name 
                          ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                          : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                      }`}
                    />
                  </div>
                  {touched.name && errors.name && (
                    <p className="text-[10px] text-red-500 flex items-center space-x-1 ml-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{errors.name}</span>
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Email Address</label>
                  <div className="relative">
                    <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.email && errors.email ? 'text-red-500' : 'text-zinc-600'}`} />
                    <input 
                      name="email"
                      type="email" 
                      placeholder="jane@creators.com"
                      value={formData.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all ${
                        touched.email && errors.email 
                          ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                          : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                      }`}
                    />
                  </div>
                  {touched.email && errors.email && (
                    <p className="text-[10px] text-red-500 flex items-center space-x-1 ml-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {/* Phone */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Phone Number</label>
                  <div className="relative">
                    <Phone className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.phone && errors.phone ? 'text-red-500' : 'text-zinc-600'}`} />
                    <input 
                      name="phone"
                      type="tel" 
                      placeholder="+1 (555) 000-0000"
                      value={formData.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all ${
                        touched.phone && errors.phone 
                          ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                          : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                      }`}
                    />
                  </div>
                  {touched.phone && errors.phone && (
                    <p className="text-[10px] text-red-500 flex items-center space-x-1 ml-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{errors.phone}</span>
                    </p>
                  )}
                </div>

                {/* City */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">City / Location</label>
                  <div className="relative">
                    <MapPin className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.city && errors.city ? 'text-red-500' : 'text-zinc-600'}`} />
                    <input 
                      name="city"
                      type="text" 
                      placeholder="Los Angeles, CA"
                      value={formData.city}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all ${
                        touched.city && errors.city 
                          ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                          : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                      }`}
                    />
                  </div>
                  {touched.city && errors.city && (
                    <p className="text-[10px] text-red-500 flex items-center space-x-1 ml-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{errors.city}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Portfolio */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Portfolio / Work Link</label>
                <div className="relative">
                  <LinkIcon className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.portfolioUrl && errors.portfolioUrl ? 'text-red-500' : 'text-zinc-600'}`} />
                  <input 
                    name="portfolioUrl"
                    type="url" 
                    placeholder="https://yourportfolio.com or Google Drive link"
                    value={formData.portfolioUrl}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all ${
                      touched.portfolioUrl && errors.portfolioUrl 
                        ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                        : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                    }`}
                  />
                </div>
                {touched.portfolioUrl && errors.portfolioUrl && (
                  <p className="text-[10px] text-red-500 flex items-center space-x-1 ml-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{errors.portfolioUrl}</span>
                  </p>
                )}
              </div>

              {/* Social Handle */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Primary Social Handle (IG/TikTok)</label>
                <div className="relative">
                  <Instagram className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.socialHandle && errors.socialHandle ? 'text-red-500' : 'text-zinc-600'}`} />
                  <input 
                    name="socialHandle"
                    type="text" 
                    placeholder="@username"
                    value={formData.socialHandle}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all ${
                      touched.socialHandle && errors.socialHandle 
                        ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                        : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                    }`}
                  />
                </div>
                {touched.socialHandle && errors.socialHandle && (
                  <p className="text-[10px] text-red-500 flex items-center space-x-1 ml-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{errors.socialHandle}</span>
                  </p>
                )}
              </div>

              {/* Experience */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Experience Summary</label>
                <div className="relative">
                  <Briefcase className={`absolute left-4 top-4 w-4 h-4 transition-colors ${touched.experience && errors.experience ? 'text-red-500' : 'text-zinc-600'}`} />
                  <textarea 
                    name="experience"
                    rows={4}
                    placeholder="Tell us about your UGC experience, niches you love, and equipment you use..."
                    value={formData.experience}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all resize-none ${
                      touched.experience && errors.experience 
                        ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                        : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                    }`}
                  />
                </div>
                {touched.experience && errors.experience && (
                  <p className="text-[10px] text-red-500 flex items-center space-x-1 ml-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{errors.experience}</span>
                  </p>
                )}
              </div>

              <button 
                disabled={status === 'submitting'}
                type="submit"
                className={`w-full group flex items-center justify-center space-x-3 py-5 rounded-2xl font-bold text-lg transition-all shadow-xl ${
                  isFormValid 
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/20' 
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                {status === 'submitting' ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Submit Application</span>
                    <Send className={`w-5 h-5 transition-transform ${isFormValid ? 'group-hover:translate-x-1 group-hover:-translate-y-1' : ''}`} />
                  </>
                )}
              </button>
              
              {status === 'error' && (
                <p className="text-center text-red-500 text-sm font-medium">Something went wrong. Please try again.</p>
              )}
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
