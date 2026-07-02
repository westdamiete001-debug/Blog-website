import { useState, useEffect, useMemo, FormEvent } from 'react';
import { useRouter } from '../lib/router';
import { api } from '../lib/api';
import { BlogPost, Category, BlogComment, SiteSettings } from '../types';
import { Clock, Eye, Calendar, ArrowLeft, Heart, MessageSquare, Share2, Copy, Check, Twitter, Facebook, Linkedin, ShieldAlert, Award } from 'lucide-react';
import AdSensePlaceholder from '../components/AdSensePlaceholder';

interface PostDetailProps {
  slug: string;
  posts: BlogPost[];
  categories: Category[];
  settings: SiteSettings | null;
}

export default function PostDetail({ slug, posts, categories, settings }: PostDetailProps) {
  const { navigate } = useRouter();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Comments state
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [newCommentName, setNewCommentName] = useState('');
  const [newCommentEmail, setNewCommentEmail] = useState('');
  const [newCommentBody, setNewCommentBody] = useState('');
  const [commentStatus, setCommentStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });
  const [submittingComment, setSubmittingComment] = useState(false);

  // Social share states
  const [linkCopied, setLinkCopied] = useState(false);

  // Load blog post details and comments
  useEffect(() => {
    let active = true;
    const fetchPostData = async () => {
      setLoading(true);
      setError('');
      try {
        const p = await api.getPostBySlug(slug);
        if (active) {
          setPost(p);
          const cList = await api.getComments(p.id);
          setComments(cList);
        }
      } catch (err: any) {
        if (active) setError(err.message || 'Article could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchPostData();
    return () => { active = false; };
  }, [slug]);

  const currentCategory = useMemo(() => {
    if (!post) return null;
    return categories.find(c => c.id === post.categoryId);
  }, [post, categories]);

  // Related posts suggesting articles sharing the same tags or category
  const relatedPosts = useMemo(() => {
    if (!post) return [];

    const currentTags = post.tags ? post.tags.map(t => t.trim().toLowerCase()) : [];

    return posts
      .filter(p => p.id !== post.id && p.status === 'published')
      .map(p => {
        let score = 0;

        // Same category gets a high bonus
        if (p.categoryId === post.categoryId) {
          score += 5;
        }

        // Common tags get a bonus per matching tag
        if (p.tags && p.tags.length > 0 && currentTags.length > 0) {
          const pTags = p.tags.map(t => t.trim().toLowerCase());
          const commonTags = pTags.filter(tag => currentTags.includes(tag));
          score += commonTags.length * 3;
        }

        return { post: p, score };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => {
        // Sort first by match score (best match first)
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        // Then by date descending
        const dateA = new Date(a.post.publishedAt || a.post.createdAt).getTime();
        const dateB = new Date(b.post.publishedAt || b.post.createdAt).getTime();
        return dateB - dateA;
      })
      .map(item => item.post)
      .slice(0, 3);
  }, [post, posts]);

  const cleanBlogName = useMemo(() => {
    const blogName = settings?.siteTitle || 'Blog';
    return blogName
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/(^-|-$)/g, '');
  }, [settings]);

  // Share link that points to the actual running live url, prefixed with the blog name
  const shareLink = useMemo(() => {
    const blogPrefix = cleanBlogName ? `/${cleanBlogName}` : '';
    return `${window.location.origin}${blogPrefix}/posts/${post?.slug || slug}`;
  }, [cleanBlogName, post, slug]);

  // General home feed link that points to the actual running live url, prefixed with the blog name
  const homeShareLink = useMemo(() => {
    const blogPrefix = cleanBlogName ? `/${cleanBlogName}` : '';
    return `${window.location.origin}${blogPrefix}`;
  }, [cleanBlogName]);

  const handleShareCopy = () => {
    navigator.clipboard.writeText(shareLink);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const [homeLinkCopied, setHomeLinkCopied] = useState(false);
  const handleHomeShareCopy = () => {
    navigator.clipboard.writeText(homeShareLink);
    setHomeLinkCopied(true);
    setTimeout(() => setHomeLinkCopied(false), 2000);
  };

  // Likes tracking state
  const [likesCount, setLikesCount] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);

  useEffect(() => {
    if (post) {
      setLikesCount(post.likes || 0);
      const likedPosts = JSON.parse(localStorage.getItem('liked_posts') || '[]');
      setHasLiked(likedPosts.includes(post.id));
    }
  }, [post]);

  const handleLike = async () => {
    if (!post || hasLiked) return;
    try {
      const res = await api.likePost(post.id);
      if (res.success) {
        setLikesCount(res.likes);
        setHasLiked(true);
        const likedPosts = JSON.parse(localStorage.getItem('liked_posts') || '[]');
        likedPosts.push(post.id);
        localStorage.setItem('liked_posts', JSON.stringify(likedPosts));
      }
    } catch (err) {
      console.error('Failed to like post:', err);
    }
  };

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!post || !newCommentName || !newCommentEmail || !newCommentBody) return;

    setSubmittingComment(true);
    setCommentStatus({ type: null, message: '' });

    try {
      const payload = {
        postId: post.id,
        author: newCommentName,
        email: newCommentEmail,
        content: newCommentBody
      };
      const res = await api.submitComment(payload);
      setCommentStatus({ type: 'success', message: res.message || 'Comment submitted! It will appear once approved by the administrator.' });
      
      // Add the new comment directly to local state list for immediate visitor feedback
      if (res.comment) {
        setComments(prev => [...prev, res.comment]);
      } else {
        // Fallback placeholder comment object if API didn't return it
        const fallbackComment: BlogComment = {
          id: 'temp-' + Date.now(),
          postId: post.id,
          postTitle: post.title,
          author: newCommentName,
          email: newCommentEmail,
          content: newCommentBody,
          status: 'pending',
          createdAt: new Date().toISOString(),
          replies: []
        };
        setComments(prev => [...prev, fallbackComment]);
      }

      // Clear inputs
      setNewCommentName('');
      setNewCommentEmail('');
      setNewCommentBody('');
    } catch (err: any) {
      setCommentStatus({ type: 'error', message: err.message || 'Failed to submit comment.' });
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return null;
  }

  if (error || !post) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <ShieldAlert className="mx-auto w-12 h-12 text-red-500 mb-4" />
        <h1 className="font-display text-xl font-bold text-gray-900 dark:text-zinc-100">Article Not Found</h1>
        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-2">
          {error || 'This article might be draft, scheduled, deleted, or the URL slug is misspelled.'}
        </p>
        <button
          onClick={() => navigate('/')}
          className="mt-6 rounded-full bg-black text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 px-5 py-2 text-xs font-bold cursor-pointer transition-all"
        >
          Return to Home Feed
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 transition-colors">
      
      {/* Back navigation & Category */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-200 font-medium cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to feed
        </button>
        {currentCategory && (
          <button
            onClick={() => navigate(`/category/${currentCategory.slug}`)}
            className="rounded-full bg-slate-100 hover:bg-slate-200 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-slate-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer transition-all"
          >
            {currentCategory.name}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Post content, Ad place, comments */}
        <article className="lg:col-span-8 space-y-6">
          
          {/* Header Ad Leaderboard */}
          <AdSensePlaceholder type="header-leaderboard" />

          {/* Main Title Headers */}
          <div className="space-y-4">
            <h1 className="font-display text-2xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-zinc-100 leading-tight">
              {post.title}
            </h1>
            
            <p className="text-base sm:text-lg text-slate-500 dark:text-zinc-400 italic font-medium border-l-2 border-slate-200 dark:border-zinc-850 pl-4">
              {post.excerpt}
            </p>

            {/* Author details & stats bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-100 dark:border-zinc-850 text-xs text-gray-500 dark:text-zinc-400 font-mono">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-display text-[11px] font-bold">
                  ED
                </div>
                <div>
                  <span className="font-semibold text-gray-700 dark:text-zinc-300">Editor</span>
                  <span className="mx-1.5 text-gray-300">&bull;</span>
                  <span>Chief Editor</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(post.publishedAt || post.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {post.readTime} min read
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  {post.views || 0} views
                </span>
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-1.5 py-1 px-3 rounded-full border text-[11px] font-bold transition-all cursor-pointer ${
                    hasLiked
                      ? 'bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-400'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-800 hover:border-slate-300 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-850 dark:hover:text-zinc-200'
                  }`}
                  disabled={hasLiked}
                  title={hasLiked ? 'You liked this post' : 'Like this post'}
                >
                  <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-current text-rose-500' : ''}`} />
                  <span>{likesCount} likes</span>
                </button>
              </div>
            </div>
          </div>

          {/* Featured Image cover */}
          {post.featuredImage && (
            <div className="w-full h-64 sm:h-110 overflow-hidden rounded-2xl bg-gray-50 dark:bg-zinc-950 shadow-sm relative">
              <img
                src={post.featuredImage}
                alt={post.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          {/* Rich Content Render (Markdown supported) */}
          <div className="prose max-w-none text-sm text-gray-800 dark:text-zinc-200 leading-relaxed font-sans space-y-6">
            {post.content.split('\n\n').map((block, idx) => {
              // Custom markdown block parsing
              const trimmed = block.trim();
              if (trimmed.startsWith('## ')) {
                return <h2 key={idx} className="font-display text-xl font-bold text-gray-900 dark:text-zinc-100 mt-8 mb-4">{trimmed.replace('## ', '')}</h2>;
              }
              if (trimmed.startsWith('### ')) {
                return <h3 key={idx} className="font-display text-lg font-bold text-gray-900 dark:text-zinc-100 mt-6 mb-3">{trimmed.replace('### ', '')}</h3>;
              }
              if (trimmed.startsWith('> ')) {
                return (
                  <blockquote key={idx} className="border-l-4 border-black dark:border-white bg-slate-50 dark:bg-zinc-900/25 p-4 rounded-r-lg italic text-slate-600 dark:text-zinc-300 my-4">
                    {trimmed.replace('> ', '').replace(/"/g, '')}
                  </blockquote>
                );
              }
              if (trimmed.startsWith('```')) {
                const code = trimmed.replace(/```[a-z]*/, '').replace(/```$/, '').trim();
                return (
                  <pre key={idx} className="bg-gray-900 text-zinc-100 p-4 rounded-lg font-mono text-xs overflow-x-auto my-6 border border-zinc-800 shadow-inner">
                    <code>{code}</code>
                  </pre>
                );
              }
              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return (
                  <ul key={idx} className="list-disc list-inside space-y-1.5 pl-4 text-gray-700 dark:text-zinc-300">
                    {trimmed.split('\n').map((li, lIdx) => (
                      <li key={lIdx}>{li.replace(/^[-\*]\s+/, '')}</li>
                    ))}
                  </ul>
                );
              }
              if (trimmed.match(/^\d+\.\s+/)) {
                return (
                  <ol key={idx} className="list-decimal list-inside space-y-1.5 pl-4 text-gray-700 dark:text-zinc-300">
                    {trimmed.split('\n').map((li, lIdx) => (
                      <li key={lIdx}>{li.replace(/^\d+\.\s+/, '')}</li>
                    ))}
                  </ol>
                );
              }
              return (
                <p key={idx} className="text-gray-700 dark:text-zinc-300 leading-relaxed">
                  {trimmed}
                </p>
              );
            })}
          </div>

          {/* Article tags cloud */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-6 border-t border-gray-100 dark:border-zinc-800">
              {post.tags.map(tag => (
                <button
                  key={tag}
                  onClick={() => navigate(`/tag/${tag.trim()}`)}
                  className="rounded bg-gray-50 border border-gray-100 px-3 py-1 text-xs text-gray-600 hover:bg-brand-50 hover:text-brand-600 hover:border-brand-100 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 cursor-pointer transition-colors"
                >
                  #{tag.trim()}
                </button>
              ))}
            </div>
          )}

          {/* Social share widget tray & Copyable Share Link */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5 dark:border-zinc-850 dark:bg-zinc-900/10 mt-8 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5 font-display uppercase tracking-wider">
                <Share2 className="w-4 h-4 text-slate-600" />
                Enjoyed this publication? Share it
              </span>
              <div className="flex gap-2">
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(shareLink)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-white border border-slate-200 p-2 text-slate-500 hover:text-[#1DA1F2] hover:border-[#1DA1F2]/30 dark:bg-zinc-950 dark:border-zinc-800 cursor-pointer flex items-center transition-colors"
                  title="Share on Twitter"
                >
                  <Twitter className="w-4 h-4" />
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareLink)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-white border border-slate-200 p-2 text-slate-500 hover:text-[#1877F2] hover:border-[#1877F2]/30 dark:bg-zinc-950 dark:border-zinc-800 cursor-pointer flex items-center transition-colors"
                  title="Share on Facebook"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareLink)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-white border border-slate-200 p-2 text-slate-500 hover:text-[#0A66C2] hover:border-[#0A66C2]/30 dark:bg-zinc-950 dark:border-zinc-800 cursor-pointer flex items-center transition-colors"
                  title="Share on LinkedIn"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Content share links */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-display">
                    General Chronicle Link (All Content)
                  </label>
                  <span className="text-[9px] font-mono text-indigo-500 dark:text-indigo-400 font-bold font-display">Main Feed</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={homeShareLink}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 font-mono select-all"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button
                    onClick={handleHomeShareCopy}
                    className="rounded-lg bg-black text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-100 px-3 py-2 text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                  >
                    {homeLinkCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {homeLinkCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 dark:text-zinc-500 leading-normal">
                  Share this general link. Users can click to see all your publications on the homepage feed and select any to read.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-display">
                    This Article Chronicle Link (Direct)
                  </label>
                  <span className="text-[9px] font-mono text-indigo-500 dark:text-indigo-400 font-bold font-display">Article Slug</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareLink}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 font-mono select-all"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button
                    onClick={handleShareCopy}
                    className="rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-750 dark:text-zinc-200 px-3 py-2 text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                  >
                    {linkCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {linkCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 dark:text-zinc-500 leading-normal">
                  Use this direct link to share this specific article immediately with real readers. They will see your article on your live site.
                </p>
              </div>
            </div>
          </div>

          {/* Inline In-Article Ad block */}
          <AdSensePlaceholder type="in-article-banner" />

          {/* Related Articles Section */}
          {relatedPosts.length > 0 && (
            <div className="pt-8 border-t border-gray-100 dark:border-zinc-800/80 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-gray-900 dark:text-zinc-100 uppercase tracking-wider">
                  Recommended Publications
                </h3>
                <span className="text-[10px] font-mono text-gray-400">
                  Based on your reading interests
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {relatedPosts.map(rel => {
                  const relCategory = categories.find(c => c.id === rel.categoryId);
                  return (
                    <button
                      key={rel.id}
                      onClick={() => {
                        navigate(`/posts/${rel.slug}`);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="group text-left border border-gray-150/80 hover:border-brand-300 bg-white hover:bg-slate-50/20 rounded-2xl overflow-hidden shadow-xs hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/30 dark:hover:border-brand-500/50 cursor-pointer transition-all duration-300 flex flex-col h-full"
                    >
                      {/* Featured image thumbnail or abstract gradient placeholder */}
                      <div className="h-32 w-full relative overflow-hidden bg-slate-100 dark:bg-zinc-950 border-b border-gray-100 dark:border-zinc-800">
                        {rel.featuredImage ? (
                          <img
                            src={rel.featuredImage}
                            alt={rel.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-indigo-50/50 to-brand-50/30 dark:from-zinc-900 dark:to-zinc-950 flex items-center justify-center">
                            <span className="text-[11px] font-mono text-gray-300 dark:text-zinc-700 italic">No illustration</span>
                          </div>
                        )}
                        {relCategory && (
                          <span className="absolute top-2 left-2 rounded-full bg-black/60 backdrop-blur-xs px-2.5 py-0.5 text-[8px] font-black tracking-widest text-white uppercase">
                            {relCategory.name}
                          </span>
                        )}
                      </div>

                      {/* Content block */}
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-slate-400 dark:text-zinc-500 block">
                            {new Date(rel.publishedAt || rel.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                          </span>
                          <h4 className="font-display text-xs font-bold text-slate-800 dark:text-zinc-200 group-hover:text-brand-500 dark:group-hover:text-brand-400 line-clamp-2 leading-relaxed transition-colors">
                            {rel.title}
                          </h4>
                        </div>

                        {/* Article meta footer */}
                        <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 dark:text-zinc-500 pt-2 border-t border-slate-50 dark:border-zinc-850">
                          <span className="flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />
                            {rel.readTime || 5} min read
                          </span>
                          {rel.tags && rel.tags.length > 0 && (
                            <span className="text-brand-500 dark:text-brand-400 font-bold max-w-[120px] truncate">
                              #{rel.tags[0]}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Nested Comments review & loop */}
          <section className="pt-8 border-t border-gray-100 dark:border-zinc-800 space-y-6">
            <h3 className="font-display text-lg font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-brand-500" />
              Comments Section ({comments.length})
            </h3>

            {/* List current approved comments */}
            {comments.length === 0 ? (
              <p className="text-xs text-gray-400 italic">No approved comments yet. Be the first to start a conversation!</p>
            ) : (
              <div className="space-y-4">
                {comments.map((comm) => (
                  <div
                    key={comm.id}
                    className="border border-gray-100 rounded-xl p-4 bg-white dark:border-zinc-800 dark:bg-zinc-900/30"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold flex items-center justify-center text-xs dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300">
                          {comm.author[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-gray-800 dark:text-zinc-200">{comm.author}</p>
                            {comm.status === 'pending' && (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[8px] font-black tracking-wider text-amber-600 uppercase dark:bg-amber-950/20 dark:text-amber-400">
                                Pending Moderation
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] font-mono text-gray-400">{new Date(comm.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                    
                    <p className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap pl-1">
                      {comm.content}
                    </p>

                    {/* Nested replies from Admin */}
                    {comm.replies && comm.replies.length > 0 && (
                      <div className="mt-3 ml-4 pl-4 border-l-2 border-brand-500 space-y-3">
                        {comm.replies.map((reply) => (
                          <div key={reply.id} className="bg-gray-50/80 rounded-lg p-3 dark:bg-zinc-900/60 border border-gray-100/60 dark:border-zinc-800/60">
                            <div className="flex items-center gap-1.5 mb-1">
                              <Award className="w-3.5 h-3.5 text-brand-500" />
                              <span className="text-[10px] font-bold text-gray-800 dark:text-zinc-200">{reply.author}</span>
                              <span className="rounded bg-brand-50 px-1.5 py-0.2 text-[8px] font-black tracking-wider text-brand-500 uppercase dark:bg-brand-950/20 dark:text-brand-400">
                                Staff
                              </span>
                              <span className="text-[9px] font-mono text-gray-400 ml-auto">{new Date(reply.createdAt).toLocaleString()}</span>
                            </div>
                            <p className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed">
                              {reply.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Submit Comment Form */}
            <div className="rounded-xl border border-gray-100 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/30 space-y-4 shadow-xs">
              <h4 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100">
                Join the conversation
              </h4>
              
              <form onSubmit={handleCommentSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Your Name</label>
                    <input
                      type="text"
                      placeholder="Jane Doe"
                      required
                      value={newCommentName}
                      onChange={(e) => setNewCommentName(e.target.value)}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Email Address (private)</label>
                    <input
                      type="email"
                      placeholder="jane@example.com"
                      required
                      value={newCommentEmail}
                      onChange={(e) => setNewCommentEmail(e.target.value)}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Your Comment</label>
                  <textarea
                    rows={4}
                    placeholder="Write your constructive thoughts here..."
                    required
                    value={newCommentBody}
                    onChange={(e) => setNewCommentBody(e.target.value)}
                    className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submittingComment}
                    className="rounded-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 px-6 py-2 text-xs font-semibold text-white cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {submittingComment ? 'Submitting comment...' : 'Publish Comment'}
                  </button>
                </div>
              </form>

              {commentStatus.type && (
                <div className={`mt-3 p-3 rounded text-xs leading-relaxed ${commentStatus.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/50' : 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/50'}`}>
                  {commentStatus.message}
                </div>
              )}
            </div>

          </section>

        </article>

        {/* Right Column: Sidebar (Widgets + Ad units) */}
        <aside className="lg:col-span-4 space-y-8">
          
          {/* Sidebar square ad unit */}
          <AdSensePlaceholder type="sidebar-rectangle" />

          {/* Editorial profile summary */}
          <div className="rounded-xl border border-gray-100 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/30 text-center shadow-xs">
            <div className="w-16 h-16 rounded-full bg-brand-500 text-white font-display font-black text-xl flex items-center justify-center mx-auto shadow-md mb-3">
              AD
            </div>
            <h4 className="font-display text-sm font-bold text-gray-800 dark:text-zinc-200">About Chief Editor</h4>
            <p className="text-[10px] text-brand-500 font-semibold uppercase tracking-wider mt-0.5">Technology Writer</p>
            <p className="text-xs text-gray-500 dark:text-zinc-400 leading-relaxed mt-2.5">
              Passionate engineer writing daily about modern UI architectures, minimalist visual styling systems, and durable server logic.
            </p>
          </div>

          {/* Related Articles sidebar list */}
          {relatedPosts.length > 0 && (
            <div className="rounded-xl border border-gray-100 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/30 shadow-xs">
              <h4 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 border-b border-gray-100 pb-3 dark:border-zinc-800">
                In the same category
              </h4>
              <ul className="mt-4 space-y-4">
                {relatedPosts.map(rel => (
                  <li key={rel.id}>
                    <button
                      onClick={() => navigate(`/posts/${rel.slug}`)}
                      className="text-left font-display text-xs font-semibold text-gray-800 hover:text-brand-500 dark:text-zinc-200 dark:hover:text-brand-400 cursor-pointer transition-colors line-clamp-2"
                    >
                      {rel.title}
                    </button>
                    <span className="text-[9px] font-mono text-gray-400 mt-1 block">
                      {new Date(rel.publishedAt || rel.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

        </aside>

      </div>

    </div>
  );
}
