import { useState, useEffect, useRef, FormEvent, ChangeEvent, DragEvent } from 'react';
import { useRouter } from '../../lib/router';
import { api, removeAuthToken } from '../../lib/api';
import { BlogPost, Category, BlogComment, MediaItem } from '../../types';
import { 
  LayoutDashboard, FileText, FolderClosed, MessageSquare, Image, Settings, 
  LogOut, ShieldCheck, Key, RefreshCw, Plus, Edit, Trash2, Calendar, Eye, 
  Globe, Check, X, Upload, Copy, HelpCircle, Download, FileJson, Sparkles,
  Bold, Italic, Quote, Code, List, Heading, Link, Table, BookOpen, AlertCircle
} from 'lucide-react';

interface AdminLayoutProps {
  posts: BlogPost[];
  categories: Category[];
  triggerDataReload: () => void;
}

type TabType = 'overview' | 'posts' | 'post-editor' | 'categories' | 'comments' | 'media' | 'settings';

export default function AdminLayout({ posts, categories, triggerDataReload }: AdminLayoutProps) {
  const { navigate } = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loading, setLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<string | null>(null);
  
  // Stats state
  const [stats, setStats] = useState<any>(null);
  
  // Media library items
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState('');

  // Comment Moderation queue
  const [commentList, setCommentList] = useState<BlogComment[]>([]);
  const [commentFilter, setCommentFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [replyTextMap, setReplyTextMap] = useState<{ [commentId: string]: string }>({});

  // Category Editor state
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [categoryError, setCategoryError] = useState('');

  // Post Editor Form states
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null); // null if new post
  const [postTitle, setPostTitle] = useState('');
  const [postSlug, setPostSlug] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postExcerpt, setPostExcerpt] = useState('');
  const [postFeaturedImage, setPostFeaturedImage] = useState('');
  const [postCategoryId, setPostCategoryId] = useState('');
  const [postTags, setPostTags] = useState('');
  const [postStatus, setPostStatus] = useState<'published' | 'draft' | 'scheduled'>('draft');
  const [postScheduledAt, setPostScheduledAt] = useState('');
  const [editorError, setEditorError] = useState('');
  const [editorSuccess, setEditorSuccess] = useState('');
  const [editorPreviewMode, setEditorPreviewMode] = useState<'write' | 'preview'>('write');
  const [autosaveText, setAutosaveText] = useState('');
  const autosaveTimer = useRef<NodeJS.Timeout | null>(null);

  // AI Assistant states
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState('');

  // Password & Backup state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');
  const [backupJson, setBackupJson] = useState('');
  const [backupStatus, setBackupStatus] = useState('');

  // Website Settings page state
  const [siteTitle, setSiteTitle] = useState('');
  const [siteDescription, setSiteDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [faviconUrl, setFaviconUrl] = useState('');
  const [socialTwitter, setSocialTwitter] = useState('');
  const [socialGithub, setSocialGithub] = useState('');
  const [socialLinkedin, setSocialLinkedin] = useState('');
  const [socialFacebook, setSocialFacebook] = useState('');
  const [adsensePublisherId, setAdsensePublisherId] = useState('');
  const [adsenseSlotHeader, setAdsenseSlotHeader] = useState('');
  const [adsenseSlotSidebar, setAdsenseSlotSidebar] = useState('');
  const [adsenseSlotInArticle, setAdsenseSlotInArticle] = useState('');
  const [settingsSuccess, setSettingsSuccess] = useState('');

  // File Copy feedback
  const [copiedMediaId, setCopiedMediaId] = useState<string | null>(null);

  // Drag and drop upload states
  const [isDraggingMedia, setIsDraggingMedia] = useState(false);
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Authentication check on boot
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const session = await api.checkSession();
        if (!session.loggedIn) {
          navigate('/admin/login');
        } else {
          setAdminUser(session.username);
          setLoading(false);
          // Load default page data
          loadStats();
        }
      } catch {
        navigate('/admin/login');
      }
    };
    checkAuth();
  }, []);

  // Autosave Draft functionality for edits
  useEffect(() => {
    if (activeTab === 'post-editor' && postTitle && postContent) {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      autosaveTimer.current = setTimeout(async () => {
        setAutosaveText('Autosaving draft...');
        try {
          const payload = {
            title: postTitle,
            slug: postSlug || generateSlug(postTitle),
            content: postContent,
            excerpt: postExcerpt,
            featuredImage: postFeaturedImage,
            categoryId: postCategoryId || categories[0]?.id || 'cat-tech',
            tags: postTags.split(',').map(t => t.trim()).filter(Boolean),
            status: editingPost ? editingPost.status : 'draft', // do not alter status in background
            scheduledAt: postScheduledAt || null
          };

          if (editingPost) {
            await api.updatePost(editingPost.id, payload);
          } else {
            // Creating temporary draft
            const newPost = await api.createPost(payload);
            setEditingPost(newPost);
          }
          const d = new Date();
          setAutosaveText(`Draft autosaved at ${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`);
          triggerDataReload();
        } catch {
          setAutosaveText('Autosave failed.');
        }
      }, 10000); // Autosave 10 seconds after user stops typing
    }

    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [postTitle, postContent, postSlug, postExcerpt, postFeaturedImage, postCategoryId, postTags, postScheduledAt]);

  // Loaders
  const loadStats = async () => {
    try {
      const statsData = await api.getStats();
      setStats(statsData);
      
      // Seed public site settings form fields
      const settings = await api.getSettings();
      setSiteTitle(settings.siteTitle || '');
      setSiteDescription(settings.siteDescription || '');
      setContactEmail(settings.contactEmail || '');
      setContactPhone(settings.contactPhone || '');
      setLogoUrl(settings.logoUrl || '');
      setFaviconUrl(settings.faviconUrl || '');
      setSocialTwitter(settings.socialLinks?.twitter || '');
      setSocialGithub(settings.socialLinks?.github || '');
      setSocialLinkedin(settings.socialLinks?.linkedin || '');
      setSocialFacebook(settings.socialLinks?.facebook || '');
      setAdsensePublisherId(settings.adsensePublisherId || '');
      setAdsenseSlotHeader(settings.adsenseSlotHeader || '');
      setAdsenseSlotSidebar(settings.adsenseSlotSidebar || '');
      setAdsenseSlotInArticle(settings.adsenseSlotInArticle || '');
    } catch (err) {
      console.error(err);
    }
  };

  const loadMedia = async () => {
    try {
      const media = await api.getMedia();
      setMediaList(media);
    } catch (err) {
      console.error(err);
    }
  };

  const loadComments = async () => {
    try {
      const comments = await api.getComments();
      setCommentList(comments);
    } catch (err) {
      console.error(err);
    }
  };

  // Switch tabs
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (tab === 'overview') loadStats();
    if (tab === 'media') loadMedia();
    if (tab === 'comments') loadComments();
    if (tab === 'posts') triggerDataReload();
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleLogout = () => {
    removeAuthToken();
    navigate('/admin/login');
  };

  // -------------------------------------------------------------
  // POSTS EDIT PANEL OPERATIONS
  // -------------------------------------------------------------
  const startNewPost = () => {
    setEditingPost(null);
    setPostTitle('');
    setPostSlug('');
    setPostContent('');
    setPostExcerpt('');
    setPostFeaturedImage('');
    setPostCategoryId(categories[0]?.id || 'cat-tech');
    setPostTags('');
    setPostStatus('draft');
    setPostScheduledAt('');
    setEditorError('');
    setEditorSuccess('');
    setAutosaveText('');
    handleTabChange('post-editor');
  };

  const startEditPost = (post: BlogPost) => {
    setEditingPost(post);
    setPostTitle(post.title);
    setPostSlug(post.slug);
    setPostContent(post.content);
    setPostExcerpt(post.excerpt);
    setPostFeaturedImage(post.featuredImage);
    setPostCategoryId(post.categoryId);
    setPostTags(post.tags.join(', '));
    setPostStatus(post.status);
    setPostScheduledAt(post.scheduledAt || '');
    setEditorError('');
    setEditorSuccess('');
    setAutosaveText('');
    handleTabChange('post-editor');
  };

  const savePostSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!postTitle || !postContent) {
      setEditorError('Title and content are required.');
      return;
    }

    const payload = {
      title: postTitle,
      slug: postSlug || generateSlug(postTitle),
      content: postContent,
      excerpt: postExcerpt,
      featuredImage: postFeaturedImage,
      categoryId: postCategoryId,
      tags: postTags.split(',').map(t => t.trim()).filter(Boolean),
      status: postStatus,
      scheduledAt: postStatus === 'scheduled' ? postScheduledAt : null
    };

    try {
      if (editingPost) {
        await api.updatePost(editingPost.id, payload);
        setEditorSuccess('Article updated successfully.');
      } else {
        await api.createPost(payload);
        setEditorSuccess('Article created and published successfully.');
      }
      triggerDataReload();
      setTimeout(() => {
        handleTabChange('posts');
      }, 1500);
    } catch (err: any) {
      setEditorError(err.message || 'Failed to save article.');
    }
  };

  const deletePostClick = async (id: string) => {
    if (!window.confirm('Are you absolutely sure you want to delete this article? This is irreversible.')) return;
    try {
      await api.deletePost(id);
      triggerDataReload();
      loadStats();
    } catch (err: any) {
      alert(err.message || 'Failed to delete post.');
    }
  };

  // -------------------------------------------------------------
  // CATEGORIES PANEL OPERATIONS
  // -------------------------------------------------------------
  const saveCategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName || !catSlug) {
      setCategoryError('Category Name and Slug are required.');
      return;
    }

    const payload = { name: catName, slug: catSlug, description: catDesc };

    try {
      if (editingCategory) {
        await api.updateCategory(editingCategory.id, payload);
      } else {
        await api.createCategory(payload);
      }
      setCatName('');
      setCatSlug('');
      setCatDesc('');
      setEditingCategory(null);
      setCategoryError('');
      triggerDataReload();
    } catch (err: any) {
      setCategoryError(err.message || 'Failed to save category.');
    }
  };

  const deleteCategoryClick = async (id: string) => {
    if (!window.confirm('Delete this category? Any associated posts will migrate automatically to the base fallback Technology category.')) return;
    try {
      await api.deleteCategory(id);
      triggerDataReload();
    } catch (err: any) {
      setCategoryError(err.message || 'Failed to delete category.');
    }
  };

  // -------------------------------------------------------------
  // COMMENTS PANEL OPERATIONS
  // -------------------------------------------------------------
  const approveCommentClick = async (id: string, action: 'approved' | 'rejected') => {
    try {
      await api.updateCommentStatus(id, action);
      loadComments();
    } catch (err: any) {
      alert(err.message || 'Failed to moderate comment.');
    }
  };

  const deleteCommentClick = async (id: string) => {
    if (!window.confirm('Delete comment permanently?')) return;
    try {
      await api.deleteComment(id);
      loadComments();
    } catch (err: any) {
      alert(err.message || 'Failed to delete comment.');
    }
  };

  const submitCommentReply = async (commentId: string) => {
    const text = replyTextMap[commentId];
    if (!text) return;
    try {
      await api.replyToComment(commentId, text);
      setReplyTextMap(prev => ({ ...prev, [commentId]: '' }));
      loadComments();
    } catch (err: any) {
      alert(err.message || 'Failed to post reply.');
    }
  };

  // -------------------------------------------------------------
  // MEDIA LIBRARY UPLOAD OPERATIONS
  // -------------------------------------------------------------
  const mediaFileInputRef = useRef<HTMLInputElement>(null);

  const handleMediaUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setMediaError('');

    try {
      await api.uploadMedia(file);
      loadMedia();
    } catch (err: any) {
      setMediaError(err.message || 'File upload failed. Max 5MB and only images (PNG, JPG, GIF, WebP, SVG) are supported.');
    } finally {
      setUploadingMedia(false);
    }
  };

  // Drag and drop events for general media library tab
  const handleMediaDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDraggingMedia(true);
  };

  const handleMediaDragLeave = () => {
    setIsDraggingMedia(false);
  };

  const handleMediaDrop = async (e: DragEvent) => {
    e.preventDefault();
    setIsDraggingMedia(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setMediaError('');

    try {
      await api.uploadMedia(file);
      loadMedia();
    } catch (err: any) {
      setMediaError(err.message || 'File upload failed. Max 5MB and only images (PNG, JPG, GIF, WebP, SVG) are supported.');
    } finally {
      setUploadingMedia(false);
    }
  };

  // Drag and drop & manual handlers for cover image (Post Editor tab)
  const handleCoverDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDraggingCover(true);
  };

  const handleCoverDragLeave = () => {
    setIsDraggingCover(false);
  };

  const handleCoverDrop = async (e: DragEvent) => {
    e.preventDefault();
    setIsDraggingCover(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    setEditorError('');
    setEditorSuccess('');

    try {
      const response = await api.uploadMedia(file);
      if (response && response.url) {
        setPostFeaturedImage(response.url);
        setEditorSuccess('Cover image uploaded successfully.');
      } else {
        throw new Error('No URL returned from server.');
      }
    } catch (err: any) {
      setEditorError(err.message || 'Cover image upload failed. Max 5MB and only images (PNG, JPG, GIF, WebP, SVG) are supported.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleCoverFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    setEditorError('');
    setEditorSuccess('');

    try {
      const response = await api.uploadMedia(file);
      if (response && response.url) {
        setPostFeaturedImage(response.url);
        setEditorSuccess('Cover image uploaded and set.');
      } else {
        throw new Error('No URL returned from server.');
      }
    } catch (err: any) {
      setEditorError(err.message || 'Cover image upload failed. Max 5MB and only images (PNG, JPG, GIF, WebP, SVG) are supported.');
    } finally {
      setUploadingCover(false);
    }
  };

  const deleteMediaClick = async (id: string) => {
    if (!window.confirm('Delete this media file permanently? This will break any articles actively referencing this file URL.')) return;
    try {
      await api.deleteMedia(id);
      loadMedia();
    } catch (err: any) {
      alert(err.message || 'Failed to delete media.');
    }
  };

  const copyMediaUrlToClipboard = (url: string, id: string) => {
    const fullUrl = `${window.location.origin}${url}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedMediaId(id);
    setTimeout(() => setCopiedMediaId(null), 2000);
  };

  // -------------------------------------------------------------
  // SETTINGS & BACKUP/RESTORE SECURE LOGIC
  // -------------------------------------------------------------
  const saveWebsiteSettingsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsSuccess('');

    const payload = {
      siteTitle,
      siteDescription,
      contactEmail,
      contactPhone,
      logoUrl,
      faviconUrl,
      adsensePublisherId,
      adsenseSlotHeader,
      adsenseSlotSidebar,
      adsenseSlotInArticle,
      socialLinks: {
        twitter: socialTwitter,
        github: socialGithub,
        linkedin: socialLinkedin,
        facebook: socialFacebook
      }
    };

    try {
      await api.updateSettings(payload);
      setSettingsSuccess('Website settings updated successfully.');
      triggerDataReload();
    } catch (err: any) {
      alert(err.message || 'Failed to update website settings.');
    }
  };

  const changeAdminPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    try {
      await api.changePassword({ currentPassword, newPassword });
      setPassSuccess('Password changed securely. All other active logins have been invalidated.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPassError(err.message || 'Failed to change password.');
    }
  };

  const handleExportBackup = async () => {
    try {
      const data = await api.downloadBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `blog-database-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setBackupStatus('Exported database successfully!');
    } catch (err: any) {
      alert(err.message || 'Export failed.');
    }
  };

  const handleRestoreBackup = async (e: FormEvent) => {
    e.preventDefault();
    setBackupStatus('');
    if (!backupJson) {
      setBackupStatus('Please paste backup JSON content first.');
      return;
    }

    try {
      const parsed = JSON.parse(backupJson);
      await api.restoreBackup(parsed);
      setBackupStatus('Database restored successfully! Reloading platform configuration.');
      setBackupJson('');
      triggerDataReload();
      loadStats();
    } catch (err: any) {
      setBackupStatus(`Restore failed: ${err.message || 'Invalid JSON format'}`);
    }
  };

  // -------------------------------------------------------------
  // EDITOR FORMATTING TOOLS HELPERS (Rich Text Markdown)
  // -------------------------------------------------------------
  const postContentRef = useRef<HTMLTextAreaElement>(null);

  const insertFormatting = (prefix: string, suffix = '') => {
    const textarea = postContentRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);

    const replacement = `${prefix}${selected || 'text'}${suffix}`;
    const newContent = text.substring(0, start) + replacement + text.substring(end);
    
    setPostContent(newContent);
    
    // Focus and select the newly formatted block
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selected || 'text').length);
    }, 10);
  };

  // -------------------------------------------------------------
  // GEMINI AI WRITING SERVICES
  // -------------------------------------------------------------
  const handleAIEnhancement = async (type: 'title' | 'excerpt' | 'tags' | 'outline' | 'proofread') => {
    const promptSource = type === 'outline' || type === 'title' ? aiPrompt : postContent;
    if (!promptSource) {
      setAiError('Please write some draft content in the prompt field or editor first.');
      return;
    }

    setAiGenerating(true);
    setAiError('');
    setAiResult('');

    try {
      const res = await api.aiEnhance(promptSource, type);
      setAiResult(res.result);
    } catch (err: any) {
      setAiError(err.message || 'AI service failed. Verify GEMINI_API_KEY environment config.');
    } finally {
      setAiGenerating(false);
    }
  };

  const applyAIResultToEditor = (field: 'title' | 'excerpt' | 'tags' | 'content') => {
    if (!aiResult) return;
    if (field === 'title') setPostTitle(aiResult.replace(/^1\.\s+/, '').trim());
    if (field === 'excerpt') setPostExcerpt(aiResult.trim());
    if (field === 'tags') setPostTags(aiResult.trim());
    if (field === 'content') setPostContent(prev => prev + '\n\n' + aiResult.trim());
    setAiResult('');
    setAiPrompt('');
  };

  // Filter moderated comments
  const filteredComments = commentList.filter(c => {
    if (commentFilter === 'all') return true;
    return c.status === commentFilter;
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-brand-500 border-r-transparent align-[-0.125em]" />
        <p className="mt-4 text-xs font-medium text-gray-500">Decrypting system workspace credentials...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 transition-colors">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Hand Menu Controller Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-50 dark:border-zinc-800/80">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white font-black shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-800 dark:text-zinc-200">Admin Control Console</p>
              <p className="text-[9px] font-mono text-emerald-500">Secure AES Session Active</p>
            </div>
          </div>

          <nav className="flex flex-col gap-1 text-xs font-semibold text-gray-600 dark:text-zinc-400">
            <button
              onClick={() => handleTabChange('overview')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${activeTab === 'overview' ? 'bg-brand-500 text-white shadow-xs' : 'hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Console Dashboard
            </button>
            <button
              onClick={() => handleTabChange('posts')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${activeTab === 'posts' || activeTab === 'post-editor' ? 'bg-brand-500 text-white shadow-xs' : 'hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
            >
              <FileText className="w-4 h-4" />
              Manage Publications
            </button>
            <button
              onClick={() => handleTabChange('categories')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${activeTab === 'categories' ? 'bg-brand-500 text-white shadow-xs' : 'hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
            >
              <FolderClosed className="w-4 h-4" />
              Manage Categories
            </button>
            <button
              onClick={() => handleTabChange('comments')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${activeTab === 'comments' ? 'bg-brand-500 text-white shadow-xs' : 'hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
            >
              <MessageSquare className="w-4 h-4" />
              Moderate Comments
              {stats?.pendingComments > 0 && (
                <span className="ml-auto rounded-full bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.2">
                  {stats.pendingComments}
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('media')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${activeTab === 'media' ? 'bg-brand-500 text-white shadow-xs' : 'hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
            >
              <Image className="w-4 h-4" />
              Media Storage Library
            </button>
            <button
              onClick={() => handleTabChange('settings')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${activeTab === 'settings' ? 'bg-brand-500 text-white shadow-xs' : 'hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
            >
              <Settings className="w-4 h-4" />
              Platform Settings
            </button>
          </nav>

          <div className="pt-3 border-t border-gray-50 dark:border-zinc-800/80 flex flex-col gap-2">
            <button
              onClick={() => navigate('/')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              View Site
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-transparent bg-red-50 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout Session
            </button>
          </div>
        </aside>

        {/* Right Hand: Sub-View Render Panels */}
        <main className="lg:col-span-9 space-y-6">
          
          {/* TAB 1: OVERVIEW PANEL */}
          {activeTab === 'overview' && stats && (
            <div className="space-y-6">
              
              {/* Row: Main Metric Blocks */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/30 p-5 rounded-xl shadow-xs">
                  <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Total Publications</p>
                  <p className="text-2xl font-black text-gray-900 dark:text-zinc-100 mt-1">{stats.totalPosts}</p>
                </div>
                <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/30 p-5 rounded-xl shadow-xs">
                  <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Categories</p>
                  <p className="text-2xl font-black text-gray-900 dark:text-zinc-100 mt-1">{stats.totalCategories}</p>
                </div>
                <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/30 p-5 rounded-xl shadow-xs">
                  <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Total Comments</p>
                  <p className="text-2xl font-black text-gray-900 dark:text-zinc-100 mt-1">{stats.totalComments}</p>
                </div>
                <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/30 p-5 rounded-xl shadow-xs">
                  <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Total Newsletter Subscriptions</p>
                  <p className="text-2xl font-black text-gray-900 dark:text-zinc-100 mt-1">{stats.totalSubscribers || 0}</p>
                </div>
              </div>

              {/* Visitor metrics breakdown */}
              <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-50 pb-2.5 dark:border-zinc-800/80">
                  <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100">
                    Visitor Traffic Overview
                  </h3>
                  <span className="text-[10px] font-mono bg-indigo-50 text-indigo-500 px-2 py-0.5 rounded-full dark:bg-zinc-950">
                    Total Lifetime Hits: {stats.visitors?.total || 421}
                  </span>
                </div>

                {/* Simulated Chart/Table metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Recent Daily traffic views</p>
                    <div className="space-y-1.5">
                      {Object.entries(stats.visitors?.daily || {}).map(([date, hits]) => (
                        <div key={date} className="flex justify-between items-center text-xs text-gray-600 dark:text-zinc-300">
                          <span>{date}</span>
                          <span className="font-mono font-bold">{hits as number} views</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2 border-t sm:border-t-0 sm:border-l border-gray-100 pl-0 sm:pl-4 dark:border-zinc-800">
                    <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Popular Posts (by view count)</p>
                    <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                      {posts.slice(0, 4).map(p => (
                        <div key={p.id} className="flex justify-between items-center text-xs text-gray-600 dark:text-zinc-300">
                          <span className="truncate max-w-[200px]">{p.title}</span>
                          <span className="font-mono font-bold">{p.views || 0} hits</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Start Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={startNewPost}
                  className="rounded-xl bg-linear-to-r from-brand-500 to-indigo-600 p-5 text-left text-white hover:opacity-95 cursor-pointer shadow-xs transition-opacity flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-display text-base font-bold">Write a New Publication</h4>
                    <p className="text-[11px] opacity-80 mt-1">Compose article layouts with instant draft autosaving.</p>
                  </div>
                  <Plus className="w-8 h-8 opacity-80" />
                </button>
                <div className="bg-gray-50 dark:bg-zinc-900/20 rounded-xl border border-gray-100 dark:border-zinc-800 p-5 flex flex-col justify-center">
                  <h4 className="font-display text-sm font-bold text-gray-800 dark:text-zinc-200">AdSense Placements active</h4>
                  <p className="text-[11px] text-gray-400 mt-1">Check that placeholders match layout pacing before production compilation.</p>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: MANAGE POSTS */}
          {activeTab === 'posts' && (
            <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-gray-50 pb-3 dark:border-zinc-800/80">
                <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100">
                  Manage Article Inventory ({posts.length})
                </h3>
                <button
                  onClick={startNewPost}
                  className="rounded-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create Publication
                </button>
              </div>

              {/* Posts Table List */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-500 dark:text-zinc-300 border-collapse">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-zinc-950 font-display text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      <th className="p-3 border-b border-gray-100 dark:border-zinc-800">Article Title</th>
                      <th className="p-3 border-b border-gray-100 dark:border-zinc-800">Category</th>
                      <th className="p-3 border-b border-gray-100 dark:border-zinc-800">Status</th>
                      <th className="p-3 border-b border-gray-100 dark:border-zinc-800">Views</th>
                      <th className="p-3 border-b border-gray-100 dark:border-zinc-800">Published</th>
                      <th className="p-3 border-b border-gray-100 dark:border-zinc-800 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-zinc-800/40">
                    {posts.map(post => (
                      <tr key={post.id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/20">
                        <td className="p-3 font-semibold text-gray-800 dark:text-zinc-200">
                          {post.title}
                        </td>
                        <td className="p-3 font-medium text-gray-600 dark:text-zinc-300">
                          {categories.find(c => c.id === post.categoryId)?.name || 'Tech'}
                        </td>
                        <td className="p-3">
                          <span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                            post.status === 'published' ? 'bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400' :
                            post.status === 'scheduled' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400' :
                            'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                          }`}>
                            {post.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono">{post.views || 0}</td>
                        <td className="p-3 text-gray-400">
                          {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="p-3 text-right space-x-1">
                          <button
                            onClick={() => startEditPost(post)}
                            className="p-1 rounded bg-gray-50 text-indigo-600 hover:bg-indigo-100 dark:bg-zinc-950 dark:hover:bg-zinc-800 cursor-pointer inline-flex items-center"
                            title="Edit"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deletePostClick(post.id)}
                            className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-900/40 cursor-pointer inline-flex items-center"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: RICH POST WRITING EDITOR */}
          {activeTab === 'post-editor' && (
            <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-gray-50 pb-3 dark:border-zinc-800/80">
                <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100">
                  {editingPost ? 'Edit Article' : 'Draft a New Publication'}
                </h3>
                <span className="text-[10px] font-mono text-gray-400 italic">
                  {autosaveText || 'Autosave draft active'}
                </span>
              </div>

              {/* Form container */}
              <form onSubmit={savePostSubmit} className="space-y-4">
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Field: Title */}
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Article Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Elegant Code Best Practices"
                      value={postTitle}
                      onChange={(e) => {
                        setPostTitle(e.target.value);
                        if (!editingPost) setPostSlug(generateSlug(e.target.value));
                      }}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500 font-medium"
                    />
                  </div>
                  {/* Field: Slug */}
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">SEO URL Slug</label>
                    <input
                      type="text"
                      required
                      placeholder="elegant-code-best-practices"
                      value={postSlug}
                      onChange={(e) => setPostSlug(generateSlug(e.target.value))}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Field: Category */}
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Categorization</label>
                    <select
                      value={postCategoryId}
                      onChange={(e) => setPostCategoryId(e.target.value)}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                    >
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  {/* Field: Status */}
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Publish Status</label>
                    <select
                      value={postStatus}
                      onChange={(e) => setPostStatus(e.target.value as any)}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                    >
                      <option value="draft">Draft (hidden)</option>
                      <option value="published">Published (live)</option>
                      <option value="scheduled">Scheduled (auto-release)</option>
                    </select>
                  </div>
                  {/* Field: Scheduled DateTime */}
                  {postStatus === 'scheduled' && (
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Scheduled Date &amp; Time</label>
                      <input
                        type="datetime-local"
                        required
                        value={postScheduledAt}
                        onChange={(e) => setPostScheduledAt(e.target.value)}
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Field: Featured Image */}
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Cover / Featured Image</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* URL input */}
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Or paste an image URL (e.g. Unsplash)..."
                          value={postFeaturedImage}
                          onChange={(e) => setPostFeaturedImage(e.target.value)}
                          className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500 font-mono"
                        />
                        {postFeaturedImage ? (
                          <div className="relative rounded-lg overflow-hidden border border-gray-100 dark:border-zinc-800 h-24 bg-gray-50 dark:bg-zinc-950 flex items-center justify-center">
                            <img
                              src={postFeaturedImage}
                              alt="Cover Preview"
                              className="h-full w-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <button
                              type="button"
                              onClick={() => setPostFeaturedImage('')}
                              className="absolute top-1.5 right-1.5 rounded-full p-1 bg-black/70 hover:bg-black text-white text-[10px] font-bold cursor-pointer transition-all shadow-sm"
                              title="Clear Cover Image"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-lg border border-dashed border-gray-200 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-950/20 h-24 flex items-center justify-center text-[10px] text-gray-400 italic">
                            No cover image set
                          </div>
                        )}
                      </div>

                      {/* Device upload zone */}
                      <div
                        onDragOver={handleCoverDragOver}
                        onDragLeave={handleCoverDragLeave}
                        onDrop={handleCoverDrop}
                        className={`border-2 border-dashed rounded-xl p-3 flex flex-col items-center justify-center text-center cursor-pointer transition-all h-[132px] ${
                          isDraggingCover
                            ? 'border-indigo-500 bg-indigo-50/50 dark:border-indigo-400 dark:bg-indigo-950/20'
                            : 'border-gray-200 hover:border-gray-300 dark:border-zinc-800 dark:hover:border-zinc-700 bg-gray-50/10'
                        }`}
                        onClick={() => document.getElementById('cover-file-input')?.click()}
                      >
                        <input
                          id="cover-file-input"
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={handleCoverFileChange}
                        />
                        <Upload className={`w-5 h-5 text-gray-400 mb-1 ${uploadingCover ? 'animate-bounce text-indigo-500' : ''}`} />
                        <p className="text-[10px] font-bold text-gray-700 dark:text-zinc-300">
                          {uploadingCover ? 'Uploading...' : 'Drop cover image here'}
                        </p>
                        <p className="text-[9px] text-gray-400 mt-0.5">
                          or click to browse from device
                        </p>
                      </div>
                    </div>
                  </div>
                  {/* Field: Tags */}
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Tags (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="React, CSS, Coding"
                      value={postTags}
                      onChange={(e) => setPostTags(e.target.value)}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                    />
                  </div>
                </div>

                {/* Excerpt Summary */}
                <div>
                  <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Article Excerpt Summary</label>
                  <input
                    type="text"
                    placeholder="Short 1-sentence SEO synopsis summary..."
                    value={postExcerpt}
                    onChange={(e) => setPostExcerpt(e.target.value)}
                    className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                  />
                </div>

                {/* Rich Markdown Writing Editor Controls & AI Enhancement */}
                <div className="border border-gray-200 rounded-xl overflow-hidden dark:border-zinc-800">
                  {/* Toolbar */}
                  <div className="bg-gray-50 border-b border-gray-200 px-3 py-2 flex flex-wrap gap-2 items-center justify-between dark:bg-zinc-950 dark:border-zinc-800">
                    <div className="flex gap-1.5 flex-wrap">
                      <button type="button" onClick={() => insertFormatting('**', '**')} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 cursor-pointer" title="Bold text"><Bold className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => insertFormatting('*', '*')} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 cursor-pointer" title="Italic text"><Italic className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => insertFormatting('## ')} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 cursor-pointer" title="H2 Heading"><Heading className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => insertFormatting('> ')} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 cursor-pointer" title="Quote block"><Quote className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => insertFormatting('```typescript\n', '\n```')} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 cursor-pointer" title="Code snippet"><Code className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => insertFormatting('- ')} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 cursor-pointer" title="Bullet List"><List className="w-3.5 h-3.5" /></button>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditorPreviewMode(editorPreviewMode === 'write' ? 'preview' : 'write')}
                        className={`px-2.5 py-1 text-[10px] font-bold rounded-md cursor-pointer transition-colors ${editorPreviewMode === 'preview' ? 'bg-indigo-500 text-white' : 'bg-gray-200 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300'}`}
                      >
                        {editorPreviewMode === 'preview' ? 'Visual Live Preview' : 'Preview Live Layout'}
                      </button>
                    </div>
                  </div>

                  {/* Body Editor field */}
                  {editorPreviewMode === 'write' ? (
                    <textarea
                      ref={postContentRef}
                      rows={14}
                      required
                      placeholder="Write your article in standard Markdown format..."
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-950 px-4 py-3 text-xs text-gray-800 dark:text-zinc-200 font-mono leading-relaxed focus:outline-none"
                    />
                  ) : (
                    <div className="bg-gray-50/50 p-6 min-h-[280px] prose dark:bg-zinc-950/20 max-w-none text-xs dark:text-zinc-200">
                      {postContent ? postContent.split('\n\n').map((block, idx) => {
                        const t = block.trim();
                        if (t.startsWith('## ')) return <h2 key={idx} className="font-display text-lg font-bold text-gray-900 dark:text-zinc-100 mt-4 mb-2">{t.replace('## ', '')}</h2>;
                        if (t.startsWith('### ')) return <h3 key={idx} className="font-display text-base font-bold text-gray-900 dark:text-zinc-100 mt-3 mb-2">{t.replace('### ', '')}</h3>;
                        if (t.startsWith('> ')) return <blockquote key={idx} className="border-l-4 border-indigo-500 p-3 bg-indigo-50/10 dark:bg-zinc-900 italic my-2">{t.replace('> ', '')}</blockquote>;
                        if (t.startsWith('```')) return <pre key={idx} className="bg-zinc-900 text-zinc-100 p-3 rounded font-mono text-[11px] overflow-x-auto my-2 border border-zinc-800"><code>{t.replace(/```[a-z]*/, '').replace(/```$/, '').trim()}</code></pre>;
                        return <p key={idx} className="mb-2.5 leading-relaxed">{t}</p>;
                      }) : <p className="text-gray-400 italic">No content written yet.</p>}
                    </div>
                  )}
                </div>

                {/* secure actions and notifications */}
                <div className="flex justify-between items-center gap-4 flex-wrap pt-4 border-t border-gray-50 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => handleTabChange('posts')}
                    className="rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 px-6 py-2 text-xs font-bold text-white shadow-xs cursor-pointer transition-colors"
                  >
                    Save &amp; Commit Changes
                  </button>
                </div>

                {editorError && (
                  <div className="p-3 rounded bg-red-50 text-red-700 text-xs border border-red-100 dark:bg-red-950/20 dark:text-red-400">
                    {editorError}
                  </div>
                )}
                {editorSuccess && (
                  <div className="p-3 rounded bg-green-50 text-green-700 text-xs border border-green-100 dark:bg-green-950/20 dark:text-green-400">
                    {editorSuccess}
                  </div>
                )}
              </form>

              {/* Gemini AI Writer Companion Widget */}
              <div className="bg-indigo-50/20 dark:bg-zinc-950/40 rounded-xl border border-indigo-100/30 p-5 mt-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
                  <h4 className="font-display text-sm font-bold text-indigo-950 dark:text-zinc-100">
                    Gemini AI Drafting Assistant
                  </h4>
                </div>

                <div className="space-y-3">
                  <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                    What are we writing about? (Topic / Concepts)
                  </label>
                  <input
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="e.g. A detailed guide on functional React hooks vs class state optimization..."
                    className="w-full rounded border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={aiGenerating}
                      onClick={() => handleAIEnhancement('title')}
                      className="rounded bg-white border border-gray-200 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-zinc-900 dark:border-zinc-800 text-[10px] font-semibold px-2.5 py-1 text-gray-600 dark:text-zinc-300 cursor-pointer transition-all"
                    >
                      Suggest SEO Titles
                    </button>
                    <button
                      type="button"
                      disabled={aiGenerating}
                      onClick={() => handleAIEnhancement('excerpt')}
                      className="rounded bg-white border border-gray-200 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-zinc-900 dark:border-zinc-800 text-[10px] font-semibold px-2.5 py-1 text-gray-600 dark:text-zinc-300 cursor-pointer transition-all"
                    >
                      Draft Brief Excerpt
                    </button>
                    <button
                      type="button"
                      disabled={aiGenerating}
                      onClick={() => handleAIEnhancement('tags')}
                      className="rounded bg-white border border-gray-200 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-zinc-900 dark:border-zinc-800 text-[10px] font-semibold px-2.5 py-1 text-gray-600 dark:text-zinc-300 cursor-pointer transition-all"
                    >
                      Extract Tag Cloud
                    </button>
                    <button
                      type="button"
                      disabled={aiGenerating}
                      onClick={() => handleAIEnhancement('outline')}
                      className="rounded bg-white border border-gray-200 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-zinc-900 dark:border-zinc-800 text-[10px] font-semibold px-2.5 py-1 text-gray-600 dark:text-zinc-300 cursor-pointer transition-all"
                    >
                      Create Outline Tree
                    </button>
                    <button
                      type="button"
                      disabled={aiGenerating}
                      onClick={() => handleAIEnhancement('proofread')}
                      className="rounded bg-white border border-gray-200 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-zinc-900 dark:border-zinc-800 text-[10px] font-semibold px-2.5 py-1 text-gray-600 dark:text-zinc-300 cursor-pointer transition-all"
                    >
                      Polish Editor Text
                    </button>
                  </div>
                </div>

                {aiGenerating && (
                  <p className="text-[10px] font-mono text-indigo-500 animate-pulse">Consulting Gemini Flash Model...</p>
                )}

                {aiResult && (
                  <div className="bg-white rounded-lg p-3 border border-indigo-100/50 dark:bg-zinc-950 dark:border-zinc-800 space-y-3">
                    <p className="text-[10px] font-bold uppercase text-indigo-500 tracking-wider">AI Suggestions Output:</p>
                    <pre className="text-xs text-gray-700 dark:text-zinc-300 leading-relaxed font-sans whitespace-pre-wrap max-h-40 overflow-y-auto bg-gray-50/40 p-2.5 rounded">
                      {aiResult}
                    </pre>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => applyAIResultToEditor('title')}
                        className="rounded bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 text-[9px] font-bold px-2 py-1"
                      >
                        Set Title
                      </button>
                      <button
                        type="button"
                        onClick={() => applyAIResultToEditor('excerpt')}
                        className="rounded bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 text-[9px] font-bold px-2 py-1"
                      >
                        Set Excerpt
                      </button>
                      <button
                        type="button"
                        onClick={() => applyAIResultToEditor('tags')}
                        className="rounded bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 text-[9px] font-bold px-2 py-1"
                      >
                        Set Tags
                      </button>
                      <button
                        type="button"
                        onClick={() => applyAIResultToEditor('content')}
                        className="rounded bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 text-[9px] font-bold px-2 py-1"
                      >
                        Append Content
                      </button>
                    </div>
                  </div>
                )}

                {aiError && (
                  <div className="text-[10px] text-red-500">
                    {aiError}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: MANAGE CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Category creation form */}
              <div className="md:col-span-5 bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-3">
                <h4 className="font-display text-xs font-bold text-gray-900 dark:text-zinc-100 uppercase tracking-wider">
                  {editingCategory ? 'Edit Category' : 'Create Category'}
                </h4>
                <form onSubmit={saveCategorySubmit} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Category Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Infrastructure"
                      value={catName}
                      onChange={(e) => {
                        setCatName(e.target.value);
                        if (!editingCategory) setCatSlug(generateSlug(e.target.value));
                      }}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">SEO Category URL Slug</label>
                    <input
                      type="text"
                      required
                      placeholder="infrastructure"
                      value={catSlug}
                      onChange={(e) => setCatSlug(generateSlug(e.target.value))}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Description</label>
                    <textarea
                      rows={3}
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      placeholder="Describe what these categories cover..."
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  
                  <div className="pt-2 flex gap-2">
                    {editingCategory && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(null);
                          setCatName('');
                          setCatSlug('');
                          setCatDesc('');
                        }}
                        className="rounded border border-gray-200 px-3 py-1.5 text-xs text-gray-500"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      className="w-full rounded bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-xs text-white font-semibold py-1.5 cursor-pointer"
                    >
                      {editingCategory ? 'Commit Changes' : 'Add Category'}
                    </button>
                  </div>
                </form>

                {categoryError && (
                  <div className="p-2.5 rounded bg-red-50 text-red-600 text-xs border border-red-100 dark:bg-red-950/20 dark:text-red-400">
                    {categoryError}
                  </div>
                )}
              </div>

              {/* Category Inventory list */}
              <div className="md:col-span-7 bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-3">
                <h4 className="font-display text-xs font-bold text-gray-900 dark:text-zinc-100 uppercase tracking-wider border-b border-gray-50 pb-2 dark:border-zinc-800/80">
                  Category Inventory
                </h4>

                <div className="space-y-2">
                  {categories.map(cat => (
                    <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-50 bg-gray-50/30 dark:border-zinc-800/60 dark:bg-zinc-950/20">
                      <div>
                        <p className="font-semibold text-gray-800 dark:text-zinc-200 text-xs">{cat.name}</p>
                        <p className="text-[10px] text-gray-400 font-mono mt-0.5">slug: {cat.slug}</p>
                        {cat.description && <p className="text-[10px] text-gray-500 mt-1">{cat.description}</p>}
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditingCategory(cat);
                            setCatName(cat.name);
                            setCatSlug(cat.slug);
                            setCatDesc(cat.description);
                          }}
                          className="p-1 rounded bg-white text-indigo-500 border border-gray-100 dark:bg-zinc-900 dark:border-zinc-800 cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteCategoryClick(cat.id)}
                          className="p-1 rounded bg-white text-red-500 border border-gray-100 dark:bg-zinc-900 dark:border-zinc-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: COMMENTS MODERATION QUEUE */}
          {activeTab === 'comments' && (
            <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-50 pb-3 dark:border-zinc-800/80">
                <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100">
                  Comment Moderation Queue
                </h3>
                
                {/* Moderation Filter tabs */}
                <div className="flex gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                  <button
                    onClick={() => setCommentFilter('pending')}
                    className={`rounded-full px-3 py-1.5 cursor-pointer ${commentFilter === 'pending' ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-600 dark:bg-zinc-800'}`}
                  >
                    Pending Review
                  </button>
                  <button
                    onClick={() => setCommentFilter('approved')}
                    className={`rounded-full px-3 py-1.5 cursor-pointer ${commentFilter === 'approved' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 dark:bg-zinc-800'}`}
                  >
                    Approved
                  </button>
                  <button
                    onClick={() => setCommentFilter('rejected')}
                    className={`rounded-full px-3 py-1.5 cursor-pointer ${commentFilter === 'rejected' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600 dark:bg-zinc-800'}`}
                  >
                    Rejected
                  </button>
                  <button
                    onClick={() => setCommentFilter('all')}
                    className={`rounded-full px-3 py-1.5 cursor-pointer ${commentFilter === 'all' ? 'bg-gray-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-gray-100 text-gray-600 dark:bg-zinc-800'}`}
                  >
                    All Comments
                  </button>
                </div>
              </div>

              {filteredComments.length === 0 ? (
                <p className="text-xs text-gray-400 italic py-6 text-center">No comments found matching your active filter criteria.</p>
              ) : (
                <div className="space-y-4">
                  {filteredComments.map(comm => (
                    <div key={comm.id} className="border border-gray-100 rounded-xl p-4 bg-gray-50/20 dark:border-zinc-800 dark:bg-zinc-950/10 space-y-3">
                      <div className="flex items-start justify-between flex-wrap gap-2">
                        <div>
                          <p className="text-xs font-bold text-gray-800 dark:text-zinc-200">{comm.author} <span className="font-normal text-gray-400">({comm.email})</span></p>
                          <p className="text-[10px] text-gray-400 font-mono mt-0.5">Article: <strong className="text-gray-600 dark:text-zinc-400">{comm.postTitle}</strong> &bull; {new Date(comm.createdAt).toLocaleString()}</p>
                        </div>
                        
                        {/* Approval togglers */}
                        <div className="flex gap-1.5">
                          {comm.status !== 'approved' && (
                            <button
                              onClick={() => approveCommentClick(comm.id, 'approved')}
                              className="rounded bg-white hover:bg-green-50 text-green-600 border border-green-200 px-2.5 py-1 text-[10px] font-bold flex items-center gap-1 cursor-pointer dark:bg-zinc-900 dark:border-green-950/40"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          )}
                          {comm.status !== 'rejected' && (
                            <button
                              onClick={() => approveCommentClick(comm.id, 'rejected')}
                              className="rounded bg-white hover:bg-red-50 text-red-600 border border-red-200 px-2.5 py-1 text-[10px] font-bold flex items-center gap-1 cursor-pointer dark:bg-zinc-900 dark:border-red-950/40"
                            >
                              <X className="w-3 h-3" /> Reject
                            </button>
                          )}
                          <button
                            onClick={() => deleteCommentClick(comm.id)}
                            className="p-1 rounded bg-white text-gray-400 hover:text-red-600 hover:bg-red-50 border border-gray-100 dark:bg-zinc-900 dark:border-zinc-800 cursor-pointer"
                            title="Delete comment permanently"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-gray-700 dark:text-zinc-300 leading-relaxed bg-white border border-gray-50/50 rounded-lg p-2.5 dark:bg-zinc-900 dark:border-zinc-800/40">
                        {comm.content}
                      </p>

                      {/* Reply field */}
                      {comm.status === 'approved' && (
                        <div className="ml-4 flex gap-2">
                          <input
                            type="text"
                            placeholder="Type admin reply response..."
                            value={replyTextMap[comm.id] || ''}
                            onChange={(e) => setReplyTextMap(prev => ({ ...prev, [comm.id]: e.target.value }))}
                            className="w-full rounded border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-900 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                          <button
                            type="button"
                            onClick={() => submitCommentReply(comm.id)}
                            className="rounded bg-brand-500 hover:bg-brand-600 text-xs font-semibold text-white px-4 cursor-pointer"
                          >
                            Reply
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: MEDIA STORAGE LIBRARY */}
          {activeTab === 'media' && (
            <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-gray-50 pb-3 dark:border-zinc-800/80">
                <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100">
                  Media Library Storage ({mediaList.length})
                </h3>
              </div>

              {/* Interactive Drag & Drop / Device Upload zone */}
              <div
                onDragOver={handleMediaDragOver}
                onDragLeave={handleMediaDragLeave}
                onDrop={handleMediaDrop}
                onClick={() => mediaFileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  isDraggingMedia
                    ? 'border-brand-500 bg-brand-50/50 dark:border-brand-450 dark:bg-brand-950/20 scale-[1.01]'
                    : 'border-gray-200 hover:border-gray-300 bg-gray-50/30 dark:border-zinc-800 dark:hover:border-zinc-700'
                }`}
              >
                <input
                  type="file"
                  ref={mediaFileInputRef}
                  onChange={handleMediaUpload}
                  className="hidden"
                  accept="image/*"
                />
                <div className="rounded-full bg-brand-50 p-3 text-brand-600 dark:bg-zinc-800 dark:text-zinc-300 mb-2">
                  <Upload className={`w-5 h-5 ${uploadingMedia ? 'animate-bounce' : ''}`} />
                </div>
                <h4 className="text-xs font-bold text-gray-800 dark:text-zinc-200">
                  {uploadingMedia ? 'Uploading Image to Server...' : 'Drag & drop image here, or click to browse device'}
                </h4>
                <p className="text-[10px] text-gray-400 mt-1 max-w-md">
                  Supports JPEG, PNG, GIF, WebP, and SVG files up to 5MB. Uploaded assets generate direct path URLs.
                </p>
              </div>

              {mediaError && (
                <div className="p-3 bg-red-50 text-red-600 text-xs border border-red-100 dark:bg-red-950/20 dark:text-red-400 rounded">
                  {mediaError}
                </div>
              )}

              {mediaList.length === 0 ? (
                <p className="text-xs text-gray-400 italic text-center py-8">Your uploaded media archive is empty. Upload JPEG/PNG file blocks to embed in articles.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {mediaList.map(item => (
                    <div key={item.id} className="group relative rounded-lg border border-gray-100 overflow-hidden bg-gray-50 dark:border-zinc-800 dark:bg-zinc-950 flex flex-col justify-between">
                      <div className="h-28 w-full bg-white dark:bg-zinc-900 flex items-center justify-center overflow-hidden border-b border-gray-50 dark:border-zinc-800/40 relative">
                        <img
                          src={item.url}
                          alt={item.filename}
                          className="max-h-full max-w-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                        <button
                          onClick={() => deleteMediaClick(item.id)}
                          className="absolute top-2 right-2 rounded-full p-1 bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
                          title="Delete file"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="p-2 space-y-1 bg-white dark:bg-zinc-950">
                        <p className="text-[10px] font-bold text-gray-700 dark:text-zinc-300 truncate" title={item.filename}>
                          {item.filename}
                        </p>
                        <p className="text-[9px] text-gray-400 font-mono">
                          {(item.size / 1024).toFixed(1)} KB
                        </p>
                        <button
                          onClick={() => copyMediaUrlToClipboard(item.url, item.id)}
                          className="w-full rounded border border-gray-100 bg-gray-50 hover:bg-brand-50 hover:text-brand-600 hover:border-brand-100 py-1 text-[9px] font-bold text-gray-500 flex items-center justify-center gap-1 cursor-pointer dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors"
                        >
                          {copiedMediaId === item.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                          {copiedMediaId === item.id ? 'Copied URL!' : 'Copy URL Path'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: PLATFORM SETTINGS & PASSWORD / BACKUP */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              
              {/* Row: Main Public Site Configurations */}
              <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-4">
                <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 border-b border-gray-50 pb-2.5 dark:border-zinc-800/80">
                  Site Configurations
                </h3>

                <form onSubmit={saveWebsiteSettingsSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Site Title Banner</label>
                      <input
                        type="text"
                        required
                        value={siteTitle}
                        onChange={(e) => setSiteTitle(e.target.value)}
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Contact Email Desk</label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Platform Description</label>
                    <textarea
                      rows={2}
                      value={siteDescription}
                      onChange={(e) => setSiteDescription(e.target.value)}
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Twitter Account</label>
                      <input type="text" value={socialTwitter} onChange={(e) => setSocialTwitter(e.target.value)} className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">GitHub Profile</label>
                      <input type="text" value={socialGithub} onChange={(e) => setSocialGithub(e.target.value)} className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">LinkedIn Profile</label>
                      <input type="text" value={socialLinkedin} onChange={(e) => setSocialLinkedin(e.target.value)} className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Facebook Fanpage</label>
                      <input type="text" value={socialFacebook} onChange={(e) => setSocialFacebook(e.target.value)} className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100" />
                    </div>
                  </div>

                  {/* AdSense configurations subsection */}
                  <div className="border-t border-gray-100 dark:border-zinc-800 pt-4 mt-4 space-y-3">
                    <h4 className="text-xs font-bold text-gray-800 dark:text-zinc-200 uppercase tracking-wider font-display">
                      Google AdSense Integration
                    </h4>
                    <p className="text-[10px] text-gray-400">
                      Enter your AdSense Publisher ID and corresponding slot IDs. This will load the AdSense code on the blog pages and render active ad layouts.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Publisher ID</label>
                        <input
                          type="text"
                          placeholder="e.g. ca-pub-xxxxxxxxxxxxxxxx"
                          value={adsensePublisherId}
                          onChange={(e) => setAdsensePublisherId(e.target.value)}
                          className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Header Slot ID</label>
                        <input
                          type="text"
                          placeholder="e.g. 1234567890"
                          value={adsenseSlotHeader}
                          onChange={(e) => setAdsenseSlotHeader(e.target.value)}
                          className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Sidebar Slot ID</label>
                        <input
                          type="text"
                          placeholder="e.g. 1234567890"
                          value={adsenseSlotSidebar}
                          onChange={(e) => setAdsenseSlotSidebar(e.target.value)}
                          className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">In-Article Slot ID</label>
                        <input
                          type="text"
                          placeholder="e.g. 1234567890"
                          value={adsenseSlotInArticle}
                          onChange={(e) => setAdsenseSlotInArticle(e.target.value)}
                          className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="rounded-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 px-6 py-2 text-xs font-semibold text-white shadow-xs cursor-pointer"
                    >
                      Update configurations
                    </button>
                  </div>

                  {settingsSuccess && (
                    <div className="p-3 bg-green-50 text-green-700 border border-green-100 rounded text-xs dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/50">
                      {settingsSuccess}
                    </div>
                  )}
                </form>
              </div>

              {/* Grid: Change Password & Database Backups */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Form 2: Change Secure Password */}
                <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-4">
                  <h3 className="font-display text-xs font-bold text-gray-900 dark:text-zinc-100 border-b border-gray-50 pb-2.5 dark:border-zinc-800/80 uppercase tracking-wider">
                    Change Secure Password
                  </h3>

                  <form onSubmit={changeAdminPasswordSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Current Password</label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">New Password (6+ chars)</label>
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        className="w-full rounded bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-xs text-white font-semibold py-2 cursor-pointer transition-colors shadow-xs"
                      >
                        Commit Password Change
                      </button>
                    </div>

                    {passError && <div className="p-2.5 bg-red-50 text-red-600 text-xs border border-red-100 dark:bg-red-950/20 dark:text-red-400 rounded">{passError}</div>}
                    {passSuccess && <div className="p-2.5 bg-green-50 text-green-700 text-xs border border-green-100 dark:bg-green-950/20 dark:text-green-400 rounded">{passSuccess}</div>}
                  </form>
                </div>

                {/* Form 3: Platform Backups & Restore */}
                <div className="bg-white border border-gray-100 dark:border-zinc-800 dark:bg-zinc-900/40 rounded-xl p-5 shadow-xs space-y-4">
                  <h3 className="font-display text-xs font-bold text-gray-900 dark:text-zinc-100 border-b border-gray-50 pb-2.5 dark:border-zinc-800/80 uppercase tracking-wider">
                    Backups &amp; Database Restores
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] text-gray-500 dark:text-zinc-400 mb-2.5 leading-relaxed">
                        Export your full database state (settings, publications, comments) as an atomic JSON backup file, or paste a backup to restore.
                      </p>
                      <button
                        onClick={handleExportBackup}
                        className="w-full rounded bg-gray-900 text-white hover:bg-black text-xs font-semibold py-2 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export JSON Backup
                      </button>
                    </div>

                    <form onSubmit={handleRestoreBackup} className="space-y-3 pt-2 border-t border-gray-50 dark:border-zinc-800/60">
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">Restore Database from JSON</label>
                      <textarea
                        rows={3}
                        value={backupJson}
                        onChange={(e) => setBackupJson(e.target.value)}
                        placeholder="Paste JSON backup content here..."
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1.5 text-[10px] text-gray-900 font-mono dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                      <button
                        type="submit"
                        className="w-full rounded border border-gray-200 hover:bg-gray-50 text-xs text-gray-700 font-semibold py-1.5 cursor-pointer dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        Restore Database state
                      </button>
                    </form>

                    {backupStatus && (
                      <p className="text-[10px] text-brand-500 font-mono italic">{backupStatus}</p>
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}

        </main>
      </div>
    </div>
  );
}
