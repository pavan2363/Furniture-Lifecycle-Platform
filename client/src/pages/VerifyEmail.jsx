import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, CheckCircle2, AlertCircle, RefreshCw, Edit3, Mail } from 'lucide-react';

export default function VerifyEmail() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const emailParam = location.state?.email || searchParams.get('email') || '';

  const { verifyOtp } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState(emailParam);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [message, setMessage] = useState('');
  const [resendCooldown, setResendCooldown] = useState(60);

  const inputRefs = useRef([]);

  // Countdown timer for resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Auto-focus first OTP box on mount
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const handleDigitChange = (index, value) => {
    const cleanVal = value.replace(/\D/g, '');
    if (!cleanVal && value !== '') return;

    const newDigits = [...otpDigits];
    newDigits[index] = cleanVal.slice(-1);
    setOtpDigits(newDigits);

    // Auto-advance to next box
    if (cleanVal && index < 5 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0 && inputRefs.current[index - 1]) {
        inputRefs.current[index - 1].focus();
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData.length > 0) {
      const newDigits = ['', '', '', '', '', ''];
      for (let i = 0; i < pastedData.length; i++) {
        newDigits[i] = pastedData[i];
      }
      setOtpDigits(newDigits);
      const focusIdx = Math.min(pastedData.length, 5);
      if (inputRefs.current[focusIdx]) {
        inputRefs.current[focusIdx].focus();
      }
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const combinedOtp = otpDigits.join('');

    if (combinedOtp.length !== 6) {
      setStatus('error');
      setMessage('Please enter all 6 digits of the OTP code.');
      return;
    }

    if (!email) {
      setStatus('error');
      setMessage('Missing email address. Please go back and register again.');
      return;
    }

    setStatus('loading');
    setMessage('');

    const res = await verifyOtp(email, combinedOtp);

    if (res.ok && res.data?.success) {
      setStatus('success');
      setMessage(res.data.message || 'Email verified successfully! Welcome to ReHome.');
      setTimeout(() => navigate('/'), 1500);
    } else {
      setStatus('error');
      setMessage(res.data?.message || 'Invalid or expired OTP. Please try again.');
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || status === 'loading') return;

    if (!email) {
      setStatus('error');
      setMessage('Missing email address. Please go back and register again.');
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/v1/email/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setStatus('info');
        setMessage(data.message || 'New OTP sent successfully. Please check your inbox.');
        setResendCooldown(60);
        // Clear OTP boxes for fresh input
        setOtpDigits(['', '', '', '', '', '']);
        if (inputRefs.current[0]) inputRefs.current[0].focus();
      } else {
        setStatus('error');
        setMessage(data.message || 'Failed to resend OTP. Please try again later.');
      }
    } catch (err) {
      setStatus('error');
      setMessage(err.message || 'Unable to connect to authentication server at http://localhost:5000.');
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex items-center justify-center p-6 py-12">
      <div className="max-w-md w-full glass-panel p-8 rounded-3xl border border-stone-800 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <ShieldCheck className="w-8 h-8 text-stone-950 stroke-[2.5]" />
          </div>
          <h1 className="text-2xl font-bold text-stone-50">Verify Your Email</h1>
          <p className="text-xs text-stone-400">Enter the 6-digit verification code sent to</p>
          <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 bg-stone-900 rounded-full border border-stone-800 text-emerald-400 font-mono text-xs font-semibold">
            <Mail className="w-3.5 h-3.5" />
            <span>{email || 'your email'}</span>
          </div>
        </div>

        {/* Status Banners */}
        {status === 'success' && (
          <div className="flex items-center gap-3 p-4 bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 rounded-2xl text-xs">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
            <span>{message} Redirecting to platform…</span>
          </div>
        )}

        {status === 'info' && (
          <div className="flex items-center gap-3 p-4 bg-sky-950/50 border border-sky-500/40 text-sky-300 rounded-2xl text-xs">
            <RefreshCw className="w-5 h-5 flex-shrink-0 text-sky-400" />
            <span>{message}</span>
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-center gap-3 p-4 bg-rose-950/50 border border-rose-500/40 text-rose-300 rounded-2xl text-xs">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
            <span>{message}</span>
          </div>
        )}

        {/* OTP Form */}
        <form onSubmit={handleVerify} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold text-stone-400 uppercase tracking-wider text-center mb-4">
              Enter 6-Digit OTP
            </label>

            <div className="flex items-center justify-between gap-2" onPaste={handlePaste}>
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className={`w-12 h-14 text-center text-2xl font-bold font-mono rounded-2xl bg-stone-900 border ${
                    digit
                      ? 'border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/10'
                      : 'border-stone-800 text-stone-100'
                  } focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 transition-all duration-200`}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={status === 'loading' || status === 'success'}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-stone-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {status === 'loading' ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              'Verify & Activate Account'
            )}
          </button>
        </form>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-stone-800 flex items-center justify-between text-xs">
          <button
            onClick={() => navigate('/register')}
            className="text-stone-400 hover:text-stone-200 flex items-center gap-1 font-medium transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" /> Change Email
          </button>

          <button
            onClick={handleResend}
            disabled={resendCooldown > 0 || status === 'loading' || status === 'success'}
            className="text-emerald-400 hover:text-emerald-300 font-semibold disabled:opacity-50 transition-colors cursor-pointer"
          >
            {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
          </button>
        </div>
      </div>
    </div>
  );
}
