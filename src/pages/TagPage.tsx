import { useMemo } from 'react';
import { useRouter } from '../lib/router';
import { BlogPost, Category } from '../types';
import { Clock, Eye, Hash, AlertCircle } from 'lucide-react';

interface TagPageProps {
  tag: string;
  posts: BlogPost[];
  categories: Category[];
}

export default function TagPage({ tag, posts, categories }: TagPageProps) {
  const { navigate } = useRouter();

  const tagPosts = useMemo(() => {
    const query = tag.toLowerCase().trim();
    return posts.filter(p => p.tags.some(t => t.toLowerCase().trim() === query) && p.status === 'published');
  }, [posts, tag]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach(c => map.set(c.id, c.name));
    return map;
  }, [categories]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 transition-colors">
      
      {/* Tag Header Banner */}
      <div className="rounded-2xl border border-gray-100 bg-linear-to-r from-gray-50 to-gray-100/50 p-6 sm:p-10 mb-10 dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950/40">
        <div className="flex items-center gap-1 text-indigo-500 mb-2">
          <Hash className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider font-display">Keyword Tag Group</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-black text-gray-900 dark:text-zinc-100">
          #{tag}
        </h1>
        <p className="mt-2 text-xs text-gray-500 dark:text-zinc-400">
          Showing all articles tagged with the word <strong className="text-gray-700 dark:text-zinc-300">#{tag}</strong>.
        </p>
      </div>

      {/* Posts Grid list */}
      <h2 className="font-display text-sm font-bold tracking-wider text-gray-400 uppercase mb-6 dark:text-zinc-500">
        Articles tagged with #{tag} ({tagPosts.length})
      </h2>

      {tagPosts.length === 0 ? (
        <div className="rounded-xl border border-gray-100 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
          <AlertCircle className="mx-auto w-12 h-12 text-gray-300 dark:text-zinc-700 mb-3" />
          <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300">No matching articles</p>
          <p className="text-xs text-gray-400 mt-1">No articles have been categorized under the keyword #{tag} yet.</p>
          <button
            onClick={() => navigate('/')}
            className="mt-4 rounded bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-200 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
          >
            Go to Home
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tagPosts.map((post) => (
            <article
              key={post.id}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xs hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              {post.featuredImage && (
                <div className="h-44 w-full overflow-hidden bg-gray-100 dark:bg-zinc-950">
                  <img
                    src={post.featuredImage}
                    alt={post.title}
                    className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <button
                  onClick={() => navigate(`/posts/${post.slug}`)}
                  className="text-left font-display text-base font-bold text-gray-900 hover:text-brand-500 dark:text-zinc-100 dark:hover:text-brand-400 cursor-pointer line-clamp-2 transition-colors"
                >
                  {post.title}
                </button>
                <p className="mt-2 text-xs text-gray-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                  {post.excerpt}
                </p>
                <div className="mt-auto pt-4 flex items-center justify-between text-[10px] text-gray-400 dark:text-zinc-500 font-mono border-t border-gray-50 dark:border-zinc-800/60">
                  <span className="text-indigo-500 uppercase font-bold tracking-wider text-[8px]">
                    {categoryMap.get(post.categoryId) || 'Technology'}
                  </span>
                  <div className="flex gap-2">
                    <span className="flex items-center gap-0.5"><Clock className="w-3.5 h-3.5" />{post.readTime}m</span>
                    <span className="flex items-center gap-0.5"><Eye className="w-3.5 h-3.5" />{post.views || 0}</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

    </div>
  );
}
