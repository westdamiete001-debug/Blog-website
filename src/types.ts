export interface SiteSettings {
  siteTitle: string;
  siteDescription: string;
  contactEmail: string;
  contactPhone: string;
  logoUrl: string;
  faviconUrl: string;
  adsensePublisherId?: string;
  adsenseSlotHeader?: string;
  adsenseSlotSidebar?: string;
  adsenseSlotInArticle?: string;
  socialLinks: {
    twitter: string;
    github: string;
    linkedin: string;
    facebook: string;
  };
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  featuredImage: string;
  categoryId: string;
  tags: string[];
  status: 'published' | 'draft' | 'scheduled';
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  scheduledAt: string | null;
  views: number;
  readTime: number; // estimated reading time in minutes
  likes?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Tag {
  name: string;
  slug: string;
}

export interface BlogComment {
  id: string;
  postId: string;
  postTitle: string;
  author: string;
  email: string;
  content: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  replies: BlogCommentReply[];
}

export interface BlogCommentReply {
  id: string;
  author: string;
  content: string;
  createdAt: string;
  isAdminReply: boolean;
}

export interface MediaItem {
  id: string;
  filename: string;
  url: string;
  size: number;
  uploadedAt: string;
}

export interface VisitorStats {
  total: number;
  daily: {
    [date: string]: number; // date string YYYY-MM-DD -> view count
  };
  postViews: {
    [postId: string]: number;
  };
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
}

export interface DatabaseState {
  settings: SiteSettings & { adminPasswordHash: string; sessionSecret: string };
  posts: BlogPost[];
  categories: Category[];
  comments: BlogComment[];
  media: MediaItem[];
  subscribers: NewsletterSubscriber[];
  visitors: VisitorStats;
}
