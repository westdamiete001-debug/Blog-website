import { useState, FormEvent } from 'react';
import { useRouter } from '../../lib/router';
import { api, saveAuthToken } from '../../lib/api';
import { ShieldCheck, Lock, User, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function AdminLogin() {
  const { navigate } = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;

    setSubmitting(true);
    setError('');

    try {
      const data = await api.login({ username, password });
      saveAuthToken(data.token);
      
      // Navigate to dashboard
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm px-4 py-20 sm:py-28 transition-colors">
      
      {/* Visual Identity Logo */}
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-full bg-brand-500 text-white flex items-center justify-center mx-auto shadow-md mb-3">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="font-display text-xl font-bold text-gray-900 dark:text-zinc-100">
          Admin Gatehouse
        </h1>
        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
          Secure, single-account credential authentication.
        </p>
      </div>

      {/* Login Box */}
      <div className="bg-white rounded-xl border border-gray-100 p-6 dark:border-zinc-800 dark:bg-zinc-900/40 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Input: Username */}
          <div>
            <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
              Username Identifier
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-400 dark:text-zinc-600">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                required
                placeholder="codewest"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded border border-gray-200 bg-gray-50 pl-9 pr-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
              />
            </div>
          </div>

          {/* Input: Password */}
          <div>
            <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
              Security Password
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-400 dark:text-zinc-600">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded border border-gray-200 bg-gray-50 pl-9 pr-10 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-brand-500 hover:bg-brand-600 active:bg-brand-700 p-2.5 text-xs font-semibold text-white cursor-pointer transition-colors disabled:opacity-50 flex items-center justify-center shadow-xs"
            >
              {submitting ? 'Authenticating...' : 'Sign In To Console'}
            </button>
          </div>

        </form>

        {/* Error Feedback */}
        {error && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded text-xs flex items-start gap-2 leading-relaxed dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/50">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <p>{error}</p>
          </div>
        )}

      </div>

      {/* Info Warning */}
      <div className="text-center mt-6">
        <p className="text-[10px] text-gray-400 dark:text-zinc-500 leading-relaxed max-w-xs mx-auto">
          Notice: IP logging and security block rate limits are active. Unauthorized access attempts are flagged.
        </p>
        <p className="text-[10px] text-brand-500 font-medium underline mt-2">
          <button onClick={() => navigate('/')} className="cursor-pointer">Return to public website</button>
        </p>
      </div>

    </div>
  );
}
