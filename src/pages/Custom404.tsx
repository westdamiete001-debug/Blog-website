import { useRouter } from '../lib/router';
import { HelpCircle, ArrowLeft } from 'lucide-react';

export default function Custom404() {
  const { navigate } = useRouter();

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center transition-colors">
      <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-6 dark:bg-zinc-900 dark:text-indigo-400">
        <HelpCircle className="w-8 h-8 animate-bounce" />
      </div>
      <h1 className="font-display text-3xl font-black text-gray-900 dark:text-zinc-100">404 Error</h1>
      <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300 mt-2">Page Not Found</p>
      <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1 leading-relaxed">
        We couldn&apos;t find the page you are looking for. It might have been moved, deleted, or the URL has a typo.
      </p>
      <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
        <button
          onClick={() => navigate('/')}
          className="rounded-full bg-brand-500 hover:bg-brand-600 px-5 py-2 text-xs font-bold text-white cursor-pointer transition-colors shadow-xs"
        >
          Go to Homepage
        </button>
        <button
          onClick={() => window.history.back()}
          className="rounded-full border border-gray-200 hover:bg-gray-50 px-5 py-2 text-xs font-semibold text-gray-600 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer transition-all flex items-center justify-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Go Back
        </button>
      </div>
    </div>
  );
}
