import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Mail, Lock, LogIn, Chrome } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      try {
        await login(email, password);
        toast.success('Welcome back');
      } catch (error) {
        const apiError = error as ApiError;
        if (apiError.data?.error_code === 'USER_NOT_FOUND') {
          await register(email, password);
          toast.success('Account created and logged in');
        } else {
          throw error;
        }
      }

      navigate('/');
    } catch (error) {
      const apiError = error as ApiError;
      let message = apiError.message || 'Authentication failed';

      if (apiError.data?.error_code === 'INVALID_CREDENTIALS') {
        message = 'Invalid email or password';
      } else if (apiError.data?.error_code === 'USER_BLOCKED') {
        message = 'This account has been blocked';
      } else if (apiError.data?.error_code === 'USER_INACTIVE') {
        message = 'This account is not active';
      } else if (apiError.data?.error_code === 'EMAIL_ALREADY_EXISTS') {
        message = 'An account with this email already exists';
      }

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      toast.error('Google login is not available in this phase');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      toast.error('Please enter your email address first');
      return;
    }

    toast.error('Password reset is not available in this phase');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full space-y-12 minimal-card p-12 bg-white"
      >
        <div className="text-center space-y-4">
          <h2 className="text-4xl font-bold tracking-tight">Welcome</h2>
          <p className="text-zinc-400 text-sm font-bold uppercase tracking-widest">Sign in to your account</p>
        </div>

        <div className="space-y-6">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-black text-white py-4 rounded-2xl flex items-center justify-center space-x-3 hover:shadow-xl hover:shadow-zinc-200 transition-all font-bold text-sm uppercase tracking-widest disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Chrome size={20} />
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-100"></div>
            </div>
            <div className="relative flex justify-center text-xs font-bold uppercase tracking-widest">
              <span className="px-4 bg-white text-zinc-400">Or use email</span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Email Address</label>
                 <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                  <input
                    type="email"
                    required
                    className="minimal-input w-full !pl-12 py-4"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Password</label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[10px] font-bold uppercase tracking-widest text-black hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
               <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                  <input
                    type="password"
                    required
                    className="minimal-input w-full !pl-12 py-4"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-zinc-50 text-black py-4 rounded-2xl flex items-center justify-center space-x-3 hover:bg-zinc-100 transition-all font-bold text-sm uppercase tracking-widest disabled:opacity-50"
            >
              <LogIn size={20} />
              <span>Sign In</span>
            </button>
          </form>
        </div>

        <p className="text-center text-[10px] text-zinc-400 font-bold uppercase tracking-widest leading-relaxed">
          By continuing, you agree to our terms. <br />
          New users will be registered automatically.
        </p>
      </motion.div>
    </div>
  );
};

export default Login;