import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from '../lib/router';
import { getAuthToken, removeAuthToken, api } from '../lib/api';
import { Sun, Moon, Search, Menu, X, LogOut, LayoutDashboard, Key } from 'lucide-react';

interface HeaderProps {
  siteTitle: string;
  logoUrl?: string;
  categories: any[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

export default function Header({ siteTitle, logoUrl, categories, searchQuery, setSearchQuery }: HeaderProps) {
  const { path, navigate } = useRouter();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // Sync with main app theme loading
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Check admin state
  useEffect(() => {
    const token = getAuthToken();
    setIsAdmin(!!token);
  }, [path]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchQuery(localSearch);
    if (path !== '/') {
      navigate('/');
    }
  };

  const handleLogout = () => {
    removeAuthToken();
    setIsAdmin(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-100 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 transition-colors">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Left: Branding */}
        <div className="flex items-center gap-12">
          <button
            onClick={() => {
              setSearchQuery('');
              setLocalSearch('');
              navigate('/');
            }}
            className="flex items-center gap-2 cursor-pointer"
          >
            {logoUrl ? (
              <img src={logoUrl} alt={siteTitle} className="h-8 w-auto" />
            ) : (
              <span className="font-display text-xl font-bold tracking-tighter uppercase text-slate-900 dark:text-white">
                {siteTitle || 'PROSE.'}
              </span>
            )}
          </button>

          {/* Desktop Categories Navbar */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-500 dark:text-zinc-400">
            {categories.slice(0, 5).map(cat => (
              <button
                key={cat.id}
                onClick={() => navigate(`/category/${cat.slug}`)}
                className={`hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer ${path === `/category/${cat.slug}` ? 'text-slate-900 font-bold dark:text-white' : ''}`}
              >
                {cat.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          
          {/* Dynamic Search Toggle */}
          <div className="relative">
            {searchOpen ? (
              <form onSubmit={handleSearchSubmit} className="flex items-center">
                <input
                  type="text"
                  placeholder="Search articles..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  className="w-40 sm:w-60 rounded-full border border-gray-200 bg-gray-50 px-4 py-1.5 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setLocalSearch('');
                    setSearchQuery('');
                  }}
                  className="absolute right-3 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <button
                onClick={() => setSearchOpen(true)}
                className="rounded-full p-2 text-gray-500 hover:bg-gray-50 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                title="Search"
              >
                <Search className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="rounded-full p-2 text-gray-500 hover:bg-gray-50 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
          >
            {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>

          {/* Admin Dashboard Quick Access */}
          {isAdmin ? (
            <div className="flex items-center gap-1">
              <button
                onClick={() => navigate('/admin')}
                className="hidden sm:flex items-center gap-1.5 rounded-full bg-black text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </button>
              <button
                onClick={handleLogout}
                className="rounded-full p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                title="Logout Admin"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => navigate('/admin/login')}
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest bg-black text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 px-4 py-2 rounded-full cursor-pointer transition-all"
              title="Admin Access"
            >
              Admin <span className="opacity-50 font-normal">|</span> Login
            </button>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="rounded-full p-2 text-gray-500 hover:bg-gray-50 hover:text-gray-900 md:hidden dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="border-t border-gray-100 bg-white px-4 py-3 md:hidden dark:border-zinc-800 dark:bg-zinc-950 space-y-3">
          <p className="text-[10px] font-semibold tracking-wider text-gray-400 dark:text-zinc-500 uppercase">Categories</p>
          <div className="grid grid-cols-2 gap-2 pb-2">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate(`/category/${cat.slug}`);
                }}
                className={`text-left text-sm py-1.5 text-gray-600 dark:text-zinc-300 hover:text-brand-500 cursor-pointer ${path === `/category/${cat.slug}` ? 'text-brand-500 font-semibold' : ''}`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-3 dark:border-zinc-800 flex flex-col gap-2">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                navigate('/about');
              }}
              className="text-left text-sm text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              About Me
            </button>
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                navigate('/contact');
              }}
              className="text-left text-sm text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              Contact Information
            </button>
            {isAdmin && (
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate('/admin');
                }}
                className="flex items-center gap-1.5 text-left text-sm font-semibold text-brand-500"
              >
                <LayoutDashboard className="w-4 h-4" />
                Go to Dashboard
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
