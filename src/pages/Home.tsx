import { useState, useMemo } from 'react';
import { useRouter } from '../lib/router';
import { BlogPost, Category } from '../types';
import { Clock, Eye, ChevronRight, BookOpen, AlertCircle, Hash, Search } from 'lucide-react';
import AdSensePlaceholder from '../components/AdSensePlaceholder';

interface HomeProps {
  posts: BlogPost[];
  categories: Category[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

const POSTS_PER_PAGE = 6;

export default function Home({ posts, categories, searchQuery, setSearchQuery }: HomeProps) {
  const { navigate } = useRouter();
  const [currentPage, setCurrentPage] = useState(1);

  // Filter posts based on search query
  const filteredPosts = useMemo(() => {
    let result = posts;
    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      result = posts.filter(
        post =>
          post.title.toLowerCase().includes(q) ||
          post.content.toLowerCase().includes(q) ||
          post.excerpt.toLowerCase().includes(q) ||
          post.tags.some(t => t.toLowerCase().includes(q))
      );
    }
    return result;
  }, [posts, searchQuery]);

  // Top trending posts based on view count
  const trendingPosts = useMemo(() => {
    return [...posts]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 5);
  }, [posts]);

  // Get featured post (newest published post)
  const featuredPost = useMemo(() => {
    if (searchQuery || filteredPosts.length === 0) return null;
    return filteredPosts[0];
  }, [filteredPosts, searchQuery]);

  // Latest posts excluding featured post (if featured post exists)
  const feedPosts = useMemo(() => {
    if (featuredPost) {
      return filteredPosts.slice(1);
    }
    return filteredPosts;
  }, [filteredPosts, featuredPost]);

  // Paginated feed posts
  const paginatedPosts = useMemo(() => {
    const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
    return feedPosts.slice(startIndex, startIndex + POSTS_PER_PAGE);
  }, [feedPosts, currentPage]);

  const totalPages = Math.ceil(feedPosts.length / POSTS_PER_PAGE);

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tagsMap = new Map<string, number>();
    posts.forEach(p => {
      p.tags.forEach(t => {
        const cleanT = t.trim();
        if (cleanT) {
          tagsMap.set(cleanT, (tagsMap.get(cleanT) || 0) + 1);
        }
      });
    });
    return Array.from(tagsMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [posts]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach(c => map.set(c.id, c.name));
    return map;
  }, [categories]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 transition-colors">
      
      {/* Search Header Info */}
      {searchQuery && (
        <div className="mb-8 flex items-center justify-between border-b border-gray-100 pb-4 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-gray-400" />
            <h1 className="text-lg font-semibold text-gray-800 dark:text-zinc-100 font-display">
              Search Results for &ldquo;<span className="text-brand-500">{searchQuery}</span>&rdquo;
            </h1>
          </div>
          <button
            onClick={() => setSearchQuery('')}
            className="text-xs text-indigo-600 hover:text-indigo-500 font-medium underline cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Hero Header Banner Placeholder */}
      <AdSensePlaceholder type="header-leaderboard" />

      {/* Featured Hero Post Section */}
      {featuredPost && (
        <section className="mb-12 overflow-hidden rounded-2xl border border-slate-100 bg-white dark:border-zinc-900 dark:bg-zinc-900/40 transition-shadow">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            
            {/* Banner Left Image */}
            <div className="lg:col-span-7 h-64 sm:h-96 lg:h-full relative overflow-hidden bg-gray-100 dark:bg-zinc-950">
              {featuredPost.featuredImage ? (
                <img
                  src={featuredPost.featuredImage}
                  alt={featuredPost.title}
                  className="absolute inset-0 h-full w-full object-cover transform hover:scale-101 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-gray-300 dark:text-zinc-700 font-mono text-sm">
                  No featured image
                </div>
              )}
              <div className="absolute top-4 left-4 rounded bg-black/80 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold tracking-widest text-white uppercase font-display dark:bg-white/80 dark:text-black">
                Featured Article
              </div>
            </div>

            {/* Banner Right Content */}
            <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-display">
                {categoryMap.get(featuredPost.categoryId) || 'Technology'}
              </span>
              
              <button
                onClick={() => navigate(`/posts/${featuredPost.slug}`)}
                className="mt-3 text-left font-display text-2xl font-bold leading-tight text-slate-900 hover:text-slate-600 dark:text-zinc-100 dark:hover:text-zinc-400 cursor-pointer transition-colors"
              >
                {featuredPost.title}
              </button>

              <p className="mt-4 text-sm text-gray-500 dark:text-zinc-400 leading-relaxed">
                {featuredPost.excerpt}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-gray-400 dark:text-zinc-500 font-mono">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {featuredPost.readTime} min read
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  {featuredPost.views || 0} views
                </span>
                <span>
                  {new Date(featuredPost.publishedAt || featuredPost.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </span>
              </div>

              <div className="mt-8">
                <button
                  onClick={() => navigate(`/posts/${featuredPost.slug}`)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors dark:bg-white dark:text-black dark:hover:bg-slate-200 cursor-pointer"
                >
                  Read Full Article
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          </div>
        </section>
      )}

      {/* Main Grid: Latest Feed vs Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Feed Grid */}
        <div className="lg:col-span-8 space-y-8">
          <h2 className="font-display text-lg font-bold text-gray-900 dark:text-zinc-100 border-b border-gray-100 pb-3 dark:border-zinc-800">
            {searchQuery ? 'Matching Publications' : 'Latest Insights & Writing'}
          </h2>

          {filteredPosts.length === 0 ? (
            <div className="rounded-xl border border-gray-100 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
              <AlertCircle className="mx-auto w-12 h-12 text-gray-300 dark:text-zinc-700 mb-3" />
              <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300">No blog posts found</p>
              <p className="text-xs text-gray-400 mt-1">We couldn&apos;t find any articles matching your search criteria. Try a different keyword.</p>
              <button
                onClick={() => setSearchQuery('')}
                className="mt-4 rounded bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-200 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
              >
                Reset Feed
              </button>
            </div>
          ) : (
            <>
              {/* Blog posts Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {paginatedPosts.map((post) => (
                  <article
                    key={post.id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white dark:border-zinc-900 dark:bg-zinc-900/30 transition-all hover:border-slate-300 dark:hover:border-zinc-700"
                  >
                    {/* Featured Image */}
                    <div className="h-48 w-full overflow-hidden bg-gray-100 dark:bg-zinc-950 relative">
                      {post.featuredImage ? (
                        <img
                          src={post.featuredImage}
                          alt={post.title}
                          className="h-full w-full object-cover group-hover:scale-101 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-gray-300 dark:text-zinc-700 font-mono text-xs">
                          No featured image
                        </div>
                      )}
                      <button
                        onClick={() => navigate(`/category/${categories.find(c => c.id === post.categoryId)?.slug || 'tech'}`)}
                        className="absolute top-3 left-3 rounded-md bg-white/95 backdrop-blur-md px-2.5 py-1 text-[9px] font-bold tracking-widest text-slate-900 uppercase dark:bg-zinc-900/95 dark:text-zinc-100 hover:text-slate-600 dark:hover:text-zinc-300 cursor-pointer transition-colors"
                      >
                        {categoryMap.get(post.categoryId) || 'Technology'}
                      </button>
                    </div>

                    {/* Content */}
                    <div className="flex flex-1 flex-col p-5">
                      <button
                        onClick={() => navigate(`/posts/${post.slug}`)}
                        className="text-left font-display text-base font-bold text-slate-900 hover:text-slate-600 dark:text-zinc-100 dark:hover:text-zinc-400 cursor-pointer line-clamp-2 transition-colors"
                      >
                        {post.title}
                      </button>

                      <p className="mt-2 text-xs text-gray-500 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>

                      <div className="mt-auto pt-4 flex items-center justify-between text-[10px] text-gray-400 dark:text-zinc-500 font-mono border-t border-slate-50 dark:border-zinc-800/60">
                        <span>
                          {new Date(post.publishedAt || post.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                        <div className="flex gap-2">
                          <span className="flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />
                            {post.readTime}m
                          </span>
                          <span className="flex items-center gap-0.5">
                            <Eye className="w-3 h-3" />
                            {post.views || 0}
                          </span>
                        </div>
                      </div>

                    </div>
                  </article>
                ))}
              </div>

              {/* Inline In-Article Ad Unit */}
              <AdSensePlaceholder type="in-article-banner" />

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6 border-t border-slate-100 dark:border-zinc-800">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentPage(idx + 1)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                        currentPage === idx + 1
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Column: Sidebar */}
        <aside className="lg:col-span-4 space-y-8">
          
          {/* Sidebar Banner Ad unit */}
          <AdSensePlaceholder type="sidebar-rectangle" />

          {/* Trending Posts */}
          <div className="rounded-2xl border border-slate-100 bg-white p-6 dark:border-zinc-900 dark:bg-zinc-900/30">
            <h3 className="font-display text-xs font-bold text-slate-900 dark:text-zinc-100 border-b border-slate-100 pb-3 dark:border-zinc-800 flex items-center gap-2 uppercase tracking-widest">
              <span className="w-3 h-[1px] bg-black dark:bg-white"></span>
              Trending Now
            </h3>
            <ul className="mt-4 space-y-5">
              {trendingPosts.map((post, idx) => (
                <li key={post.id} className="flex gap-4 items-start group">
                  <span className="font-display text-2xl font-light text-slate-200 dark:text-zinc-800 select-none">
                    0{idx + 1}
                  </span>
                  <div>
                    <button
                      onClick={() => navigate(`/posts/${post.slug}`)}
                      className="text-left font-display text-xs font-bold leading-tight text-slate-850 hover:text-slate-500 dark:text-zinc-200 dark:hover:text-zinc-450 cursor-pointer transition-colors line-clamp-2"
                    >
                      {post.title}
                    </button>
                    <div className="mt-1.5 flex gap-2 text-[10px] text-slate-400 dark:text-zinc-500 font-mono uppercase tracking-wider">
                      <span>{post.readTime} min read</span>
                      <span>&bull;</span>
                      <span>{post.views || 0} views</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories Sidebar */}
          <div className="rounded-2xl border border-slate-100 bg-white p-6 dark:border-zinc-900 dark:bg-zinc-900/30">
            <h3 className="font-display text-xs font-bold text-slate-900 dark:text-zinc-100 border-b border-slate-100 pb-3 dark:border-zinc-800 uppercase tracking-widest flex items-center gap-2">
              <span className="w-3 h-[1px] bg-black dark:bg-white"></span>
              Browse Categories
            </h3>
            <ul className="mt-4 space-y-2">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className="w-full flex items-center justify-between py-1.5 text-xs text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white cursor-pointer transition-colors hover:underline"
                  >
                    <span>{cat.name}</span>
                    <span className="bg-slate-50 text-[10px] text-slate-400 dark:bg-zinc-900 dark:text-zinc-500 px-2.5 py-0.5 rounded-full font-mono">
                      {posts.filter(p => p.categoryId === cat.id && p.status === 'published').length}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Tags Cloud */}
          {allTags.length > 0 && (
            <div className="rounded-2xl border border-slate-100 bg-white p-6 dark:border-zinc-900 dark:bg-zinc-900/30">
              <h3 className="font-display text-xs font-bold text-slate-900 dark:text-zinc-100 border-b border-slate-100 pb-3 dark:border-zinc-800 flex items-center gap-2 uppercase tracking-widest">
                <span className="w-3 h-[1px] bg-black dark:bg-white"></span>
                Popular Tags
              </h3>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {allTags.map(([tag]) => (
                  <button
                    key={tag}
                    onClick={() => navigate(`/tag/${tag}`)}
                    className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500 hover:bg-black hover:text-white hover:border-black dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-white dark:hover:text-black dark:hover:border-white cursor-pointer transition-colors"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          )}

        </aside>
      </div>

    </div>
  );
}
