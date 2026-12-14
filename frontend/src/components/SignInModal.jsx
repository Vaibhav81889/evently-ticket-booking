import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Ticket, X } from 'lucide-react';
import {
  forgotPasswordReset,
  forgotPasswordSendOtp,
  signupSendOtp,
} from '../api/auth';
import { useAuth } from '../context/AuthContext';
import PasswordInput from './PasswordInput';

export default function SignInModal({
  isOpen,
  onClose,
  initialMode = 'signin',
}) {
  const { login, completeOtpSignup, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [signupStep, setSignupStep] = useState(1);
  const [forgotStep, setForgotStep] = useState(1);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setSignupStep(1);
    setForgotStep(1);
    setOtpCode('');
    setDemoOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setResendCooldown(0);
    setSuccessMessage('');
    setError('');
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen || resendCooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, resendCooldown]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setSignupStep(1);
    setForgotStep(1);
    setOtpCode('');
    setDemoOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setResendCooldown(0);
    setSuccessMessage('');
    setError('');
  };

  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login({ email: email.trim(), password });
      onClose();
      navigate(signedInUser.role === 'admin' ? '/admin' : '/events', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const sendSignupOtpRequest = async () => {
    setError('');
    setSuccessMessage('');

    if (!name.trim()) {
      setError('Name must not be blank.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signupSendOtp({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setDemoOtp(res.demo_otp || '');
      setOtpCode('');
      setSignupStep(2);
      setResendCooldown(30);
    } catch (err) {
      setError(err.message || 'Could not send verification OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSendOtp = async (e) => {
    e.preventDefault();
    await sendSignupOtpRequest();
  };

  const handleSignupVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedOtp = otpCode.trim();
    if (!/^\d{6}$/.test(trimmedOtp)) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    setSubmitting(true);
    try {
      await completeOtpSignup({
        name: name.trim(),
        email: email.trim(),
        password,
        otp_code: trimmedOtp,
      });
      onClose();
      navigate('/events', { replace: true });
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const sendForgotOtpRequest = async () => {
    setError('');
    setSuccessMessage('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPasswordSendOtp({
        email: email.trim(),
      });
      setDemoOtp(res.demo_otp || '');
      setOtpCode('');
      setForgotStep(2);
      setResendCooldown(30);
    } catch (err) {
      setError(err.message || 'Could not send password reset OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSendOtp = async (e) => {
    e.preventDefault();
    await sendForgotOtpRequest();
  };

  const handleForgotVerifyStep = (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }
    setForgotStep(3);
  };

  const handleForgotResetSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await forgotPasswordReset({
        email: email.trim(),
        otp_code: otpCode.trim(),
        new_password: newPassword,
      });
      const preservedEmail = email.trim();
      setMode('signin');
      setForgotStep(1);
      setOtpCode('');
      setDemoOtp('');
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setResendCooldown(0);
      setEmail(preservedEmail);
      setSuccessMessage(
        'Password reset successful. Sign in with your new password.'
      );
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSuccessMessage('');
    setDemoLoading(true);
    try {
      await loginAsDemo();
      onClose();
      navigate('/events', { replace: true });
    } catch (err) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setDemoLoading(false);
    }
  };

  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';

  const heading = isRegister
    ? signupStep === 2
      ? 'Verify your email'
      : 'Create your account'
    : isForgot
      ? forgotStep === 1
        ? 'Reset your password'
        : forgotStep === 2
          ? 'Enter verification OTP'
          : 'Create new password'
      : 'Sign in to Evently';

  const subtitle = isRegister
    ? signupStep === 2
      ? `Enter the 6-digit OTP sent to ${email.trim()}`
      : 'Verify your email with a quick 6-digit OTP to start booking.'
    : isForgot
      ? forgotStep === 1
        ? 'Enter your registered email to receive a 6-digit reset OTP.'
        : forgotStep === 2
          ? `Enter the 6-digit OTP sent to ${email.trim()}`
          : 'Choose a strong new password for your Evently account.'
      : 'Enter your credentials or launch an instant demo session.';

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-modal-title"
        className="relative my-auto w-full max-w-md rounded-2xl border border-white/10 bg-[#16181D] p-6 text-white shadow-2xl sm:p-8"
      >
        <button
          type="button"
          aria-label="Close sign in dialog"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 text-lg font-bold text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F59E0B] text-[#0E0F12]">
            <Ticket className="h-4 w-4" />
          </span>
          <span>Evently</span>
        </div>

        <h2
          id="signin-modal-title"
          className="mt-4 text-2xl font-bold text-white"
        >
          {heading}
        </h2>
        <p className="mt-1 text-sm text-slate-400">{subtitle}</p>

        {successMessage && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
          >
            {successMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        {isRegister ? (
          signupStep === 1 ? (
            <>
              <form
                onSubmit={handleSignupSendOtp}
                className="mt-5 space-y-4"
                noValidate
              >
                <div>
                  <label
                    htmlFor="modal-register-name"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Full Name
                  </label>
                  <input
                    id="modal-register-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alice Smith"
                    required
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-register-email"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Email
                  </label>
                  <input
                    id="modal-register-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alice@example.com"
                    required
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-register-password"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Password
                  </label>
                  <PasswordInput
                    id="modal-register-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
                >
                  {submitting ? 'Sending OTP...' : 'Send Verification OTP'}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-slate-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="font-semibold text-amber-400 hover:text-amber-300"
                >
                  Sign in
                </button>
              </p>
            </>
          ) : (
            <form
              onSubmit={handleSignupVerifyOtp}
              className="mt-5 space-y-4"
              noValidate
            >
              {demoOtp && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-center text-xs font-medium text-amber-300">
                  Demo OTP:{' '}
                  <span className="font-mono text-sm font-bold tracking-widest text-amber-200">
                    {demoOtp}
                  </span>
                </div>
              )}

              <div>
                <label
                  htmlFor="modal-register-otp"
                  className="block text-sm font-medium text-slate-200"
                >
                  6-Digit OTP
                </label>
                <input
                  id="modal-register-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-center font-mono text-lg tracking-widest text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
              >
                {submitting ? 'Verifying...' : 'Verify OTP & Create Account'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSignupStep(1);
                    setError('');
                  }}
                  className="font-medium text-slate-400 hover:text-white"
                >
                  ← Edit details
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || submitting}
                  onClick={sendSignupOtpRequest}
                  className="font-semibold text-amber-400 hover:text-amber-300 disabled:cursor-not-allowed disabled:text-slate-500"
                >
                  {resendCooldown > 0
                    ? `Resend OTP (${resendCooldown}s)`
                    : 'Resend OTP'}
                </button>
              </div>
            </form>
          )
        ) : isForgot ? (
          forgotStep === 1 ? (
            <form
              onSubmit={handleForgotSendOtp}
              className="mt-5 space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="modal-forgot-email"
                  className="block text-sm font-medium text-slate-200"
                >
                  Registered Email
                </label>
                <input
                  id="modal-forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
              >
                {submitting ? 'Sending OTP...' : 'Send Reset OTP'}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="text-xs font-medium text-slate-400 hover:text-white"
                >
                  ← Back to Sign In
                </button>
              </div>
            </form>
          ) : forgotStep === 2 ? (
            <form
              onSubmit={handleForgotVerifyStep}
              className="mt-5 space-y-4"
              noValidate
            >
              {demoOtp && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-center text-xs font-medium text-amber-300">
                  Demo OTP:{' '}
                  <span className="font-mono text-sm font-bold tracking-widest text-amber-200">
                    {demoOtp}
                  </span>
                </div>
              )}

              <div>
                <label
                  htmlFor="modal-forgot-otp"
                  className="block text-sm font-medium text-slate-200"
                >
                  6-Digit OTP
                </label>
                <input
                  id="modal-forgot-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-center font-mono text-lg tracking-widest text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706]"
              >
                Verify OTP
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="font-medium text-slate-400 hover:text-white"
                >
                  ← Back to Sign In
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || submitting}
                  onClick={sendForgotOtpRequest}
                  className="font-semibold text-amber-400 hover:text-amber-300 disabled:cursor-not-allowed disabled:text-slate-500"
                >
                  {resendCooldown > 0
                    ? `Resend OTP (${resendCooldown}s)`
                    : 'Resend OTP'}
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleForgotResetSubmit}
              className="mt-5 space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="modal-forgot-new-password"
                  className="block text-sm font-medium text-slate-200"
                >
                  Create New Password
                </label>
                <PasswordInput
                  id="modal-forgot-new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="modal-forgot-confirm-password"
                  className="block text-sm font-medium text-slate-200"
                >
                  Confirm New Password
                </label>
                <PasswordInput
                  id="modal-forgot-confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save New Password'}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep(2);
                    setError('');
                  }}
                  className="text-xs font-medium text-slate-400 hover:text-white"
                >
                  ← Back to OTP
                </button>
              </div>
            </form>
          )
        ) : (
          <>
            <form
              onSubmit={handleSignInSubmit}
              className="mt-5 space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="modal-login-email"
                  className="block text-sm font-medium text-slate-200"
                >
                  Email
                </label>
                <input
                  id="modal-login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="modal-login-password"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-medium text-amber-400 hover:text-amber-300"
                  >
                    Forgot password?
                  </button>
                </div>
                <PasswordInput
                  id="modal-login-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting || demoLoading}
                className="w-full rounded-full bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <button
              type="button"
              disabled={submitting || demoLoading}
              onClick={handleDemoLogin}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-[#1F222A] px-4 py-2.5 text-sm font-semibold text-amber-400 transition hover:bg-[#272B35] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{demoLoading ? 'Signing in...' : 'Instant Demo Login'}</span>
            </button>

            <p className="mt-5 text-center text-sm text-slate-400">
              New to Evently?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-amber-400 hover:text-amber-300"
              >
                Create an account
              </button>
            </p>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
