import { useRouter } from '../lib/router';
import { BlogPost, Category } from '../types';
import { Network, FileText, FolderIcon, Home, Hash, Link as LinkIcon } from 'lucide-react';

interface SitemapPageProps {
  posts: BlogPost[];
  categories: Category[];
}

export default function SitemapPage({ posts, categories }: SitemapPageProps) {
  const { navigate } = useRouter();

  const publishedPosts = posts.filter(p => p.status === 'published');

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 transition-colors">
      
      {/* Header Banner */}
      <div className="space-y-4 mb-10 border-b border-gray-100 pb-8 dark:border-zinc-800">
        <div className="flex items-center gap-2 text-brand-500">
          <Network className="w-5 h-5 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider font-display">Interactive Site Index</span>
        </div>
        <h1 className="font-display text-2xl sm:text-4xl font-black text-gray-900 dark:text-zinc-100">
          Sitemap Index
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-zinc-400">
          Explore a hierarchical list of all pages, articles, and collections published on {window.location.host}.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Left Hand: Core Pages & Categories */}
        <div className="space-y-6">
          
          {/* Section: Main Navigation Pages */}
          <div className="rounded-xl border border-gray-100 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/30">
            <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-2 mb-4 border-b border-gray-50 pb-2 dark:border-zinc-800/50">
              <Home className="w-4 h-4 text-brand-500" />
              General Navigation Pages
            </h3>
            <ul className="space-y-2.5 text-xs text-gray-600 dark:text-zinc-300">
              <li>
                <button onClick={() => navigate('/')} className="hover:text-brand-500 cursor-pointer flex items-center gap-1.5 font-medium">
                  <LinkIcon className="w-3 h-3 text-gray-400" />
                  Homepage Feed (/)
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/about')} className="hover:text-brand-500 cursor-pointer flex items-center gap-1.5 font-medium">
                  <LinkIcon className="w-3 h-3 text-gray-400" />
                  About Platform (/about)
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/contact')} className="hover:text-brand-500 cursor-pointer flex items-center gap-1.5 font-medium">
                  <LinkIcon className="w-3 h-3 text-gray-400" />
                  Contact Information (/contact)
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/privacy')} className="hover:text-brand-500 cursor-pointer flex items-center gap-1.5 font-medium">
                  <LinkIcon className="w-3 h-3 text-gray-400" />
                  Privacy Policy (/privacy)
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/terms')} className="hover:text-brand-500 cursor-pointer flex items-center gap-1.5 font-medium">
                  <LinkIcon className="w-3 h-3 text-gray-400" />
                  Terms and Conditions (/terms)
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/disclaimer')} className="hover:text-brand-500 cursor-pointer flex items-center gap-1.5 font-medium">
                  <LinkIcon className="w-3 h-3 text-gray-400" />
                  Disclaimer Statement (/disclaimer)
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/cookies')} className="hover:text-brand-500 cursor-pointer flex items-center gap-1.5 font-medium">
                  <LinkIcon className="w-3 h-3 text-gray-400" />
                  Cookie Usage Policy (/cookies)
                </button>
              </li>
            </ul>
          </div>

          {/* Section: Browse Categories */}
          <div className="rounded-xl border border-gray-100 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/30">
            <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-2 mb-4 border-b border-gray-50 pb-2 dark:border-zinc-800/50">
              <FolderIcon className="w-4 h-4 text-brand-500" />
              Categorized Feeds
            </h3>
            <ul className="space-y-2.5 text-xs text-gray-600 dark:text-zinc-300">
              {categories.map(cat => (
                <li key={cat.id}>
                  <button onClick={() => navigate(`/category/${cat.slug}`)} className="hover:text-brand-500 cursor-pointer flex items-center gap-1.5 font-medium">
                    <LinkIcon className="w-3 h-3 text-gray-400" />
                    {cat.name} (/category/{cat.slug})
                  </button>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Right Hand: Published Article Posts */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/30">
          <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-2 mb-4 border-b border-gray-50 pb-2 dark:border-zinc-800/50">
            <FileText className="w-4 h-4 text-brand-500" />
            Published Article Index ({publishedPosts.length})
          </h3>
          <ul className="space-y-3 text-xs text-gray-600 dark:text-zinc-300 max-h-[480px] overflow-y-auto pr-2">
            {publishedPosts.map(post => (
              <li key={post.id} className="border-b border-gray-50/50 pb-2 last:border-0 dark:border-zinc-800/30">
                <button
                  onClick={() => navigate(`/posts/${post.slug}`)}
                  className="text-left hover:text-brand-500 cursor-pointer font-semibold leading-relaxed block"
                >
                  {post.title}
                </button>
                <span className="text-[10px] text-gray-400 font-mono block mt-0.5">
                  /posts/{post.slug} &bull; {new Date(post.publishedAt || post.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        </div>

      </div>

    </div>
  );
}
