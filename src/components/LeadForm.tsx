import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, CheckCircle2, Building2, User, Mail, MessageSquare, AlertCircle } from 'lucide-react';
import { submitLead } from '../firebaseService';

interface FormErrors {
  name?: string;
  email?: string;
  businessName?: string;
  message?: string;
}

export default function LeadForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    businessName: '',
    message: ''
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
      case 'businessName':
        if (!value.trim()) error = 'Business name is required';
        else if (value.trim().length < 2) error = 'Business name must be at least 2 characters';
        break;
      case 'message':
        if (value.trim() && value.trim().length < 10) error = 'Message must be at least 10 characters';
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
                      formData.name && formData.email && formData.businessName;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Mark all as touched on submit
    const allTouched = Object.keys(formData).reduce((acc, key) => ({ ...acc, [key]: true }), {});
    setTouched(allTouched);

    if (!isFormValid) return;

    setStatus('submitting');
    try {
      await submitLead(formData);
      setStatus('success');
      setFormData({ name: '', email: '', businessName: '', message: '' });
      setTouched({});
      setTimeout(() => setStatus('idle'), 5000);
    } catch (error) {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 5000);
    }
  };

  return (
    <section id="contact" className="py-24 bg-zinc-950 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="font-display text-5xl sm:text-7xl uppercase tracking-tighter mb-8 leading-[0.9]">
              Ready to <br />
              <span className="text-emerald-500">Dominate</span> <br />
              Local Search?
            </h2>
            <p className="text-zinc-400 text-lg mb-12 max-w-md">
              Stop wasting money on generic ads. Let's build a content engine that works for your business 24/7.
            </p>
            
            <div className="space-y-6">
              {[
                'Vetted local creators in your city',
                'End-to-end campaign management',
                'Usage rights for all social platforms',
                'Performance tracking & reporting'
              ].map((item, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  </div>
                  <span className="text-zinc-300 font-medium">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 bg-emerald-500/5 blur-2xl rounded-[40px]" />
            <div className="relative bg-zinc-900 border border-zinc-800 p-8 sm:p-10 rounded-[32px] shadow-2xl">
              <AnimatePresence mode="wait">
                {status === 'success' ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="text-center py-12"
                  >
                    <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">Message Received!</h3>
                    <p className="text-zinc-400">We'll reach out within 24 hours to discuss your growth.</p>
                  </motion.div>
                ) : (
                  <motion.form 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit} 
                    className="space-y-6"
                    noValidate
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Your Name</label>
                        <div className="relative">
                          <User className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.name && errors.name ? 'text-red-500' : 'text-zinc-600'}`} />
                          <input 
                            name="name"
                            type="text" 
                            placeholder="John Doe"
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
                        <AnimatePresence>
                          {touched.name && errors.name && (
                            <motion.p 
                              initial={{ opacity: 0, y: -10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="text-[10px] text-red-500 flex items-center space-x-1 ml-1"
                            >
                              <AlertCircle className="w-3 h-3" />
                              <span>{errors.name}</span>
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Email Address</label>
                        <div className="relative">
                          <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.email && errors.email ? 'text-red-500' : 'text-zinc-600'}`} />
                          <input 
                            name="email"
                            type="email" 
                            placeholder="john@example.com"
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
                        <AnimatePresence>
                          {touched.email && errors.email && (
                            <motion.p 
                              initial={{ opacity: 0, y: -10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="text-[10px] text-red-500 flex items-center space-x-1 ml-1"
                            >
                              <AlertCircle className="w-3 h-3" />
                              <span>{errors.email}</span>
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">Business Name</label>
                      <div className="relative">
                        <Building2 className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${touched.businessName && errors.businessName ? 'text-red-500' : 'text-zinc-600'}`} />
                        <input 
                          name="businessName"
                          type="text" 
                          placeholder="Lumos Cafe & Bakery"
                          value={formData.businessName}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all ${
                            touched.businessName && errors.businessName 
                              ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                              : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                          }`}
                        />
                      </div>
                      <AnimatePresence>
                        {touched.businessName && errors.businessName && (
                          <motion.p 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="text-[10px] text-red-500 flex items-center space-x-1 ml-1"
                          >
                            <AlertCircle className="w-3 h-3" />
                            <span>{errors.businessName}</span>
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-1">How can we help?</label>
                      <div className="relative">
                        <MessageSquare className={`absolute left-4 top-4 w-4 h-4 transition-colors ${touched.message && errors.message ? 'text-red-500' : 'text-zinc-600'}`} />
                        <textarea 
                          name="message"
                          rows={4}
                          placeholder="Tell us about your business goals..."
                          value={formData.message}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          className={`w-full bg-zinc-950 border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-zinc-700 focus:outline-none focus:ring-4 transition-all resize-none ${
                            touched.message && errors.message 
                              ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10 focus:bg-zinc-900/50' 
                              : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/10 focus:bg-zinc-900/50'
                          }`}
                        />
                      </div>
                      <AnimatePresence>
                        {touched.message && errors.message && (
                          <motion.p 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="text-[10px] text-red-500 flex items-center space-x-1 ml-1"
                          >
                            <AlertCircle className="w-3 h-3" />
                            <span>{errors.message}</span>
                          </motion.p>
                        )}
                      </AnimatePresence>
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
                          <span>Send Strategy Request</span>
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
        </div>
      </div>
    </section>
  );
}

