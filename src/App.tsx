import { useState, useEffect } from 'react';
import { RouterProvider, useRouter } from './lib/router';
import { api } from './lib/api';
import { BlogPost, Category, SiteSettings } from './types';

// Components
import Header from './components/Header';
import Footer from './components/Footer';

// Pages
import Home from './pages/Home';
import PostDetail from './pages/PostDetail';
import CategoryPage from './pages/CategoryPage';
import TagPage from './pages/TagPage';
import StaticPages from './pages/StaticPages';
import SitemapPage from './pages/SitemapPage';
import Custom404 from './pages/Custom404';

// Admin Pages
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './pages/admin/AdminLayout';

function BlogAppContent() {
  const { path, navigate } = useRouter();
  
  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Core content states
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Initial load
  const loadData = async () => {
    try {
      const pList = await api.getPosts();
      const cList = await api.getCategories();
      const setts = await api.getSettings();
      
      setPosts(pList);
      setCategories(cList);
      setSettings(setts);
      
      // Update browser tab elements for SEO dynamically!
      if (setts.siteTitle) {
        document.title = setts.siteTitle;
      }
      if (setts.faviconUrl) {
        let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.getElementsByTagName('head')[0].appendChild(link);
        }
        link.href = setts.faviconUrl;
      }
    } catch (err) {
      console.error('Failed to boot state loaders:', err);
    } finally {
      setLoading(false);
    }
  };

  // Dynamic Google AdSense client script loader
  useEffect(() => {
    if (settings?.adsensePublisherId) {
      // Avoid duplicates
      const existingScript = document.querySelector('script[src*="adsbygoogle"]');
      if (!existingScript) {
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${settings.adsensePublisherId}`;
        script.crossOrigin = 'anonymous';
        document.head.appendChild(script);
      }
    }
  }, [settings?.adsensePublisherId]);

  useEffect(() => {
    loadData();

    // Theme preferences initializer
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const initialTheme = savedTheme || 'light';
    setTheme(initialTheme);
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const handleThemeToggle = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  if (loading) {
    return null;
  }

  // Router matching logic
  const renderRoute = () => {
    const cleanBlogName = settings?.siteTitle
      ? settings.siteTitle
          .toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^a-z0-9-]/g, '')
          .replace(/-+/g, '-')
          .replace(/(^-|-$)/g, '')
      : '';

    // Normalize path by removing the optional blog name prefix if present
    let normalizedPath = path;
    if (cleanBlogName && path.startsWith(`/${cleanBlogName}`)) {
      normalizedPath = path.substring(`/${cleanBlogName}`.length);
    }
    if (normalizedPath === '') {
      normalizedPath = '/';
    }

    // Admin login gate
    if (normalizedPath === '/admin/login') {
      return <AdminLogin />;
    }

    // Admin dashboard panel
    if (normalizedPath === '/admin') {
      return (
        <AdminLayout
          posts={posts}
          categories={categories}
          triggerDataReload={loadData}
        />
      );
    }

    // Public feed
    if (normalizedPath === '/' || normalizedPath === '') {
      return (
        <Home
          posts={posts}
          categories={categories}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
        />
      );
    }

    // Post detail page
    if (normalizedPath.startsWith('/posts/')) {
      const slug = normalizedPath.replace('/posts/', '');
      return <PostDetail slug={slug} posts={posts} categories={categories} settings={settings} />;
    }

    // Category listings page
    if (normalizedPath.startsWith('/category/')) {
      const slug = normalizedPath.replace('/category/', '');
      return <CategoryPage slug={slug} posts={posts} categories={categories} />;
    }

    // Tag listings page
    if (normalizedPath.startsWith('/tag/')) {
      const tag = decodeURIComponent(normalizedPath.replace('/tag/', ''));
      return <TagPage tag={tag} posts={posts} categories={categories} />;
    }

    // Static policy pages
    if (['/about', '/contact', '/privacy', '/terms', '/disclaimer', '/cookies'].includes(normalizedPath)) {
      const type = normalizedPath.replace('/', '') as any;
      return (
        <StaticPages
          type={type}
          siteTitle={settings?.siteTitle || 'The Blog'}
          contactEmail={settings?.contactEmail || 'admin@example.com'}
          contactPhone={settings?.contactPhone || '+1 (555) 019-2834'}
        />
      );
    }

    // Sitemap Explorer
    if (normalizedPath === '/sitemap') {
      return <SitemapPage posts={posts} categories={categories} />;
    }

    // Fallback 404
    return <Custom404 />;
  };

  const isAdminView = path.startsWith('/admin');

  return (
    <div className="min-h-screen bg-gray-50/50 text-gray-800 flex flex-col font-sans dark:bg-zinc-950 dark:text-zinc-200 transition-colors">
      
      {/* Dynamic Header */}
      <Header
        siteTitle={settings?.siteTitle || 'The Chronicle'}
        categories={categories}
        searchQuery={searchQuery}
        setSearchQuery={(q) => {
          setSearchQuery(q);
          if (q) navigate('/');
        }}
        logoUrl={settings?.logoUrl || undefined}
      />

      {/* Main content stage */}
      <div className="flex-1">
        {renderRoute()}
      </div>

      {/* Dynamic Footer */}
      {!isAdminView && settings && (
        <Footer
          siteTitle={settings.siteTitle}
          siteDescription={settings.siteDescription}
          contactEmail={settings.contactEmail}
          socialLinks={settings.socialLinks}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <BlogAppContent />
    </RouterProvider>
  );
}
