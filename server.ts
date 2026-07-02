import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

// Interfaces match src/types.ts
import { DatabaseState, BlogPost, Category, BlogComment, MediaItem } from './src/types';

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), 'data', 'db.json');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

// Ensure database and upload directories exist
if (!fs.existsSync(path.join(process.cwd(), 'data'))) {
  fs.mkdirSync(path.join(process.cwd(), 'data'), { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// -------------------------------------------------------------
// SECURE UTILITIES: PBKDF2, JWT Sessions, CSRF
// -------------------------------------------------------------

function hashPassword(password: string, saltHex?: string): string {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const [salt, hash] = storedHash.split(':');
    const testHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return hash === testHash;
  } catch {
    return false;
  }
}

function createSessionToken(payload: { username: string }, secret: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifySessionToken(token: string, secret: string): { username: string } | null {
  try {
    const [header, body, signature] = token.split('.');
    const testSig = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
    if (signature !== testSig) return null;
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

// -------------------------------------------------------------
// DATABASE GETTERS/SETTERS WITH ATOMICITY & BACKUP
// -------------------------------------------------------------

function getInitialDbState(): DatabaseState {
  const salt = crypto.randomBytes(16).toString('hex');
  const defaultPasswordHash = hashPassword('West1234567$', salt);
  const sessionSecret = crypto.randomBytes(32).toString('hex');

  const defaultCategories: Category[] = [
    { id: 'cat-tech', name: 'Technology', slug: 'technology', description: 'Web development, AI, and modern framework guides.' },
    { id: 'cat-design', name: 'Design', slug: 'design', description: 'UI/UX best practices, typography pairings, and clean aesthetics.' },
    { id: 'cat-productivity', name: 'Productivity', slug: 'productivity', description: 'Workflows, developer setups, and efficient habits.' }
  ];

  const defaultPosts: BlogPost[] = [
    {
      id: 'post-1',
      title: 'Crafting High-Performance User Interfaces in 2026',
      slug: 'crafting-high-performance-ui',
      excerpt: 'Discover the ultimate tools and architectural designs that make modern websites load instantly and feel buttery smooth.',
      content: `## The Era of Instant Load Times\n\nModern web users demand speed. Study after study confirms that even a 100ms delay in interaction or loading can visibly hurt user retention. Today, we are going to dive into how we pair React, Vite, and styled components to construct zero-latency experiences.\n\n### 1. The Blueprint of Zero-Bundle Overhead\n\nTraditional apps load megabytes of JavaScript before rendering a single pixel. We solve this by implementing strict code-splitting boundaries. Rather than a singular bundle, we slice our pages into discrete routes and components loaded purely on demand.\n\n> "Speed isn't just a metric; it is the fundamental core of user trust."\n\n### 2. Typography & Micro-Animations\n\nUsing fonts like *Inter* or *Space Grotesk* paired with optimized layouts ensures readable hierarchy. Keep tracking tight on large displays, and always ensure sufficient color contrast. Combine this with micro-animations from \`motion\` to make inputs and buttons feel alive.\n\n\`\`\`typescript\n// Example of custom micro-animation config\nconst transition = {\n  type: 'spring',\n  stiffness: 400,\n  damping: 25\n};\n\`\`\`\n\n### 3. Image Optimization\n\nNever serve raw image uploads. Ensure all media is resized, compressed, and lazy-loaded via the browser's native features. Modern formats like WebP or AVIF reduce data sizes up to 80% with zero visible quality loss.`,
      featuredImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200',
      categoryId: 'cat-tech',
      tags: ['React', 'Performance', 'UX'],
      status: 'published',
      createdAt: '2026-06-28T08:00:00.000Z',
      updatedAt: '2026-06-28T08:00:00.000Z',
      publishedAt: '2026-06-28T08:00:00.000Z',
      scheduledAt: null,
      views: 184,
      readTime: 4
    },
    {
      id: 'post-2',
      title: 'Minimalism in UI Design: The Art of Subtraction',
      slug: 'minimalism-in-ui-design',
      excerpt: 'Why the best user interfaces are the ones with nothing left to remove. An in-depth study of layout pacing and typography.',
      content: `## Less is Truly More\n\nWhen we look at world-class hardware or editorial typography, the immediate sensation is one of ease. In interface design, we achieve this through ruthless prioritization. Every line, border, and background color must justify its existence.\n\n### Designing with Negative Space\n\nWhite space is not empty space; it is active structure. It separates visual blocks, lets components breathe, and establishes a natural visual rhythm. Avoid putting a border around every card. Instead, utilize distinct margins to group elements elegantly.\n\n### Choosing Cohesive Color Palettes\n\nStick to a high-contrast light theme with rich charcoal slate headings paired with warm off-white backdrops. Avoid generic bright primary buttons. A deep-toned slate or indigo button works wonders without distracting from the content.`,
      featuredImage: 'https://images.unsplash.com/photo-1512486130939-2c4f79935e4f?w=1200',
      categoryId: 'cat-design',
      tags: ['Design', 'Minimalism', 'Typography'],
      status: 'published',
      createdAt: '2026-06-30T14:30:00.000Z',
      updatedAt: '2026-06-30T14:30:00.000Z',
      publishedAt: '2026-06-30T14:30:00.000Z',
      scheduledAt: null,
      views: 142,
      readTime: 3
    },
    {
      id: 'post-3',
      title: 'Optimal Developer Productivity Habits & Tooling',
      slug: 'productivity',
      excerpt: 'Maximize your daily engineering output. How a clean workspace, custom shortcuts, and mono-spaced tracking save hours.',
      content: `## Structuring the Ideal Workflow\n\nYour tools dictate your output. If you are constantly lifting your hands from the keyboard to fiddle with a mouse, you are leaking energy. Productivity as a developer is about sustaining flow state.\n\n### Dual-Editor Setups and Commands\n\nPairing a robust code editor with custom terminal keybindings is step one. Learn standard navigation shortcuts. Minimize visual clutter—hide secondary sidebars and status logs unless they are actively needed.\n\n### The Focus Ritual\n\nBlock out uninterrupted blocks of 90 minutes. Put notifications in strict "do not disturb" mode, and listen to low-tempo focus tracks. You will find that three 90-minute blocks yield significantly cleaner code than a full distracted 8-hour workday.`,
      featuredImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200',
      categoryId: 'cat-productivity',
      tags: ['Productivity', 'Setup', 'Flow'],
      status: 'published',
      createdAt: '2026-07-01T09:15:00.000Z',
      updatedAt: '2026-07-01T09:15:00.000Z',
      publishedAt: '2026-07-01T09:15:00.000Z',
      scheduledAt: null,
      views: 95,
      readTime: 3
    }
  ];

  const defaultComments: BlogComment[] = [
    {
      id: 'comm-1',
      postId: 'post-1',
      postTitle: 'Crafting High-Performance User Interfaces in 2026',
      author: 'Alex Rivera',
      email: 'alex.rivera@example.com',
      content: 'This post is brilliant! The section on negative space completely changed how I think about layout. Would love to see a follow-up on responsive bento grids.',
      status: 'approved',
      createdAt: '2026-06-29T11:20:00.000Z',
      replies: [
        {
          id: 'reply-1',
          author: 'Admin',
          content: 'Thank you Alex! A bento grid performance layout guide is actually next on the list. Stay tuned!',
          createdAt: '2026-06-29T14:10:00.000Z',
          isAdminReply: true
        }
      ]
    },
    {
      id: 'comm-2',
      postId: 'post-1',
      postTitle: 'Crafting High-Performance User Interfaces in 2026',
      author: 'Sarah Jenkins',
      email: 'sarah.j@example.com',
      content: 'Is there a specific lighthouse score threshold you target before shipping to production? Love the insights!',
      status: 'approved',
      createdAt: '2026-06-29T15:45:00.000Z',
      replies: []
    }
  ];

  return {
    settings: {
      siteTitle: 'The Daily Chronicle',
      siteDescription: 'A premium space for articles, tutorials, and creative insights.',
      contactEmail: 'admin@chronicle.com',
      contactPhone: '+1 (555) 123-4567',
      logoUrl: '',
      faviconUrl: '',
      socialLinks: {
        twitter: 'https://twitter.com',
        github: 'https://github.com',
        linkedin: 'https://linkedin.com',
        facebook: 'https://facebook.com'
      },
      adminPasswordHash: defaultPasswordHash,
      sessionSecret
    },
    posts: defaultPosts,
    categories: defaultCategories,
    comments: defaultComments,
    media: [],
    subscribers: [],
    visitors: {
      total: 421,
      daily: {
        '2026-06-30': 180,
        '2026-07-01': 241
      },
      postViews: {
        'post-1': 184,
        'post-2': 142,
        'post-3': 95
      }
    }
  };
}

function readDb(): DatabaseState {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initialState = getInitialDbState();
      fs.writeFileSync(DB_FILE, JSON.stringify(initialState, null, 2), 'utf8');
      return initialState;
    }
    const content = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    console.error('Error reading database file:', err);
    return getInitialDbState();
  }
}

function writeDb(data: DatabaseState) {
  try {
    // Atomic write to prevent file corruption
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempFile, DB_FILE);
  } catch (err) {
    console.error('Error writing database file:', err);
  }
}

// -------------------------------------------------------------
// EXPRESS MIDDDLEWARES
// -------------------------------------------------------------

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Serve static uploads
app.use('/uploads', express.static(UPLOADS_DIR));

// Rate Limiting for Login attempts
const loginAttempts: { [ip: string]: { count: number; lockUntil: number } } = {};
function loginRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const attempt = loginAttempts[ip];

  if (attempt && attempt.lockUntil > now) {
    const minutesLeft = Math.ceil((attempt.lockUntil - now) / 60000);
    return res.status(429).json({ error: `Too many login attempts. Please try again in ${minutesLeft} minute(s).` });
  }
  next();
}

// Session Authentication Middleware
function getAdminSession(req: express.Request): { username: string } | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  const dbData = readDb();
  return verifySessionToken(token, dbData.settings.sessionSecret);
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const session = getAdminSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized admin access.' });
  }
  next();
}

// CSRF Protection Header Check for Mutations (API routes)
function csrfGuard(req: express.Request, res: express.Response, next: express.NextFunction) {
  // If request is mutating, require X-CSRF-Token or X-Requested-With header
  const isMutating = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method);
  if (isMutating && !req.headers['x-csrf-token'] && !req.headers['x-requested-with']) {
    return res.status(403).json({ error: 'Security breach: CSRF guard active.' });
  }
  next();
}
app.use(csrfGuard);

// -------------------------------------------------------------
// VISITOR ANALYTICS
// -------------------------------------------------------------

function trackVisitor(req: express.Request) {
  try {
    // Avoid logging admin actions or assets as visitor counts
    if (req.path.startsWith('/api/admin') || req.path.startsWith('/api/auth') || req.path.includes('.') || req.method !== 'GET') {
      return;
    }

    const dbData = readDb();
    const todayStr = new Date().toISOString().split('T')[0];

    dbData.visitors.total += 1;
    if (!dbData.visitors.daily[todayStr]) {
      dbData.visitors.daily[todayStr] = 0;
    }
    dbData.visitors.daily[todayStr] += 1;

    writeDb(dbData);
  } catch (err) {
    console.error('Visitor tracking error:', err);
  }
}

// Auto-run scheduler for scheduled posts
function checkScheduledPosts(dbData: DatabaseState): boolean {
  let changed = false;
  const now = new Date().toISOString();
  dbData.posts.forEach(post => {
    if (post.status === 'scheduled' && post.scheduledAt && post.scheduledAt <= now) {
      post.status = 'published';
      post.publishedAt = post.scheduledAt;
      post.scheduledAt = null;
      changed = true;
    }
  });
  return changed;
}

// -------------------------------------------------------------
// API ENDPOINTS
// -------------------------------------------------------------

// -- AUTH ENDPOINTS --

app.post('/api/auth/login', loginRateLimiter, (req, res) => {
  const { username, password } = req.body;
  const ip = req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || 'unknown';

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const dbData = readDb();
  if (username === 'codewest' && verifyPassword(password, dbData.settings.adminPasswordHash)) {
    // Success
    delete loginAttempts[ip];
    const token = createSessionToken({ username }, dbData.settings.sessionSecret);
    return res.json({ token, username, siteTitle: dbData.settings.siteTitle });
  } else {
    // Fail
    const now = Date.now();
    if (!loginAttempts[ip]) {
      loginAttempts[ip] = { count: 1, lockUntil: 0 };
    } else {
      loginAttempts[ip].count += 1;
      if (loginAttempts[ip].count >= 5) {
        loginAttempts[ip].lockUntil = now + 15 * 60 * 1000; // lock for 15m
        loginAttempts[ip].count = 0;
      }
    }
    const remaining = 5 - (loginAttempts[ip].count);
    return res.status(401).json({ error: `Invalid credentials. ${remaining <= 0 ? 'Account locked for 15 minutes.' : `${remaining} attempt(s) remaining.`}` });
  }
});

app.get('/api/auth/session', (req, res) => {
  const session = getAdminSession(req);
  res.json({ loggedIn: !!session, username: session ? session.username : null });
});

app.post('/api/auth/change-password', requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }

  const dbData = readDb();
  if (!verifyPassword(currentPassword, dbData.settings.adminPasswordHash)) {
    return res.status(400).json({ error: 'Incorrect current password.' });
  }

  dbData.settings.adminPasswordHash = hashPassword(newPassword);
  dbData.settings.sessionSecret = crypto.randomBytes(32).toString('hex'); // invalidate existing tokens
  writeDb(dbData);

  res.json({ success: true, message: 'Password changed successfully. All other sessions invalidated.' });
});

// -- SETTINGS ENDPOINTS --

app.get('/api/settings', (req, res) => {
  const dbData = readDb();
  const { adminPasswordHash, sessionSecret, ...publicSettings } = dbData.settings;
  res.json(publicSettings);
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const dbData = readDb();
  const { 
    siteTitle, 
    siteDescription, 
    contactEmail, 
    contactPhone, 
    logoUrl, 
    faviconUrl, 
    socialLinks,
    adsensePublisherId,
    adsenseSlotHeader,
    adsenseSlotSidebar,
    adsenseSlotInArticle
  } = req.body;

  dbData.settings = {
    ...dbData.settings,
    siteTitle: siteTitle || dbData.settings.siteTitle,
    siteDescription: siteDescription || dbData.settings.siteDescription,
    contactEmail: contactEmail || dbData.settings.contactEmail,
    contactPhone: contactPhone || dbData.settings.contactPhone,
    logoUrl: logoUrl !== undefined ? logoUrl : dbData.settings.logoUrl,
    faviconUrl: faviconUrl !== undefined ? faviconUrl : dbData.settings.faviconUrl,
    adsensePublisherId: adsensePublisherId !== undefined ? adsensePublisherId : dbData.settings.adsensePublisherId || '',
    adsenseSlotHeader: adsenseSlotHeader !== undefined ? adsenseSlotHeader : dbData.settings.adsenseSlotHeader || '',
    adsenseSlotSidebar: adsenseSlotSidebar !== undefined ? adsenseSlotSidebar : dbData.settings.adsenseSlotSidebar || '',
    adsenseSlotInArticle: adsenseSlotInArticle !== undefined ? adsenseSlotInArticle : dbData.settings.adsenseSlotInArticle || '',
    socialLinks: {
      twitter: socialLinks?.twitter || '',
      github: socialLinks?.github || '',
      linkedin: socialLinks?.linkedin || '',
      facebook: socialLinks?.facebook || ''
    }
  };

  writeDb(dbData);
  res.json({ success: true, settings: dbData.settings });
});

// -- POSTS ENDPOINTS --

app.get('/api/posts', (req, res) => {
  const dbData = readDb();
  const isChanged = checkScheduledPosts(dbData);
  if (isChanged) writeDb(dbData);

  const isAdminUser = !!getAdminSession(req);
  const now = new Date().toISOString();

  let posts = dbData.posts;
  if (!isAdminUser) {
    // Only return published posts
    posts = posts.filter(p => p.status === 'published');
  }

  // Sort by publishedAt/createdAt descending
  posts = [...posts].sort((a, b) => {
    const timeA = a.publishedAt || a.createdAt;
    const timeB = b.publishedAt || b.createdAt;
    return new Date(timeB).getTime() - new Date(timeA).getTime();
  });

  res.json(posts);
});

app.get('/api/posts/:slug', (req, res) => {
  const { slug } = req.params;
  const dbData = readDb();
  const isChanged = checkScheduledPosts(dbData);
  if (isChanged) writeDb(dbData);

  const isAdminUser = !!getAdminSession(req);
  const postIndex = dbData.posts.findIndex(p => p.slug === slug);

  if (postIndex === -1) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  const post = dbData.posts[postIndex];

  if (post.status !== 'published' && !isAdminUser) {
    return res.status(403).json({ error: 'Post is not available.' });
  }

  // Increment views only for visitor reads
  if (!isAdminUser) {
    post.views += 1;
    if (!dbData.visitors.postViews) {
      dbData.visitors.postViews = {};
    }
    dbData.visitors.postViews[post.id] = (dbData.visitors.postViews[post.id] || 0) + 1;
    writeDb(dbData);
  }

  res.json(post);
});

app.post('/api/posts/:id/like', (req, res) => {
  const { id } = req.params;
  const dbData = readDb();
  const post = dbData.posts.find(p => p.id === id);
  if (!post) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  if (typeof post.likes !== 'number') {
    post.likes = 0;
  }
  post.likes += 1;
  writeDb(dbData);
  res.json({ success: true, likes: post.likes });
});

app.post('/api/admin/posts', requireAdmin, (req, res) => {
  const dbData = readDb();
  const { title, slug, content, excerpt, featuredImage, categoryId, tags, status, scheduledAt } = req.body;

  if (!title || !slug || !content) {
    return res.status(400).json({ error: 'Title, slug, and content are required.' });
  }

  // Ensure unique slug
  if (dbData.posts.some(p => p.slug === slug)) {
    return res.status(400).json({ error: 'A post with this slug already exists.' });
  }

  // Calculate estimated reading time
  const wordCount = content.trim().split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 225));

  const nowStr = new Date().toISOString();
  const newPost: BlogPost = {
    id: 'post-' + crypto.randomUUID(),
    title,
    slug,
    content,
    excerpt: excerpt || content.substring(0, 150).replace(/[#*_`]/g, '') + '...',
    featuredImage: featuredImage || '',
    categoryId: categoryId || 'cat-tech',
    tags: Array.isArray(tags) ? tags : [],
    status: status || 'draft',
    createdAt: nowStr,
    updatedAt: nowStr,
    publishedAt: status === 'published' ? nowStr : null,
    scheduledAt: status === 'scheduled' ? scheduledAt : null,
    views: 0,
    readTime
  };

  dbData.posts.push(newPost);
  writeDb(dbData);

  res.status(201).json(newPost);
});

app.put('/api/admin/posts/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const dbData = readDb();
  const postIndex = dbData.posts.findIndex(p => p.id === id);

  if (postIndex === -1) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  const { title, slug, content, excerpt, featuredImage, categoryId, tags, status, scheduledAt } = req.body;

  // Validate slug uniqueness if changed
  if (slug && slug !== dbData.posts[postIndex].slug && dbData.posts.some(p => p.slug === slug)) {
    return res.status(400).json({ error: 'A post with this slug already exists.' });
  }

  const existingPost = dbData.posts[postIndex];
  const nowStr = new Date().toISOString();

  // Estimate read time
  const updatedContent = content !== undefined ? content : existingPost.content;
  const wordCount = updatedContent.trim().split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 225));

  // Handle status transitions
  let publishedAt = existingPost.publishedAt;
  let computedScheduledAt = existingPost.scheduledAt;

  if (status === 'published') {
    if (existingPost.status !== 'published') {
      publishedAt = nowStr;
    }
    computedScheduledAt = null;
  } else if (status === 'scheduled') {
    computedScheduledAt = scheduledAt || existingPost.scheduledAt || nowStr;
    publishedAt = null;
  } else if (status === 'draft') {
    publishedAt = null;
    computedScheduledAt = null;
  }

  const updatedPost: BlogPost = {
    ...existingPost,
    title: title !== undefined ? title : existingPost.title,
    slug: slug !== undefined ? slug : existingPost.slug,
    content: updatedContent,
    excerpt: excerpt !== undefined ? excerpt : existingPost.excerpt,
    featuredImage: featuredImage !== undefined ? featuredImage : existingPost.featuredImage,
    categoryId: categoryId !== undefined ? categoryId : existingPost.categoryId,
    tags: tags !== undefined ? tags : existingPost.tags,
    status: status !== undefined ? status : existingPost.status,
    scheduledAt: computedScheduledAt,
    publishedAt,
    readTime,
    updatedAt: nowStr
  };

  dbData.posts[postIndex] = updatedPost;
  writeDb(dbData);

  res.json(updatedPost);
});

app.delete('/api/admin/posts/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const dbData = readDb();
  const filtered = dbData.posts.filter(p => p.id !== id);

  if (filtered.length === dbData.posts.length) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  dbData.posts = filtered;
  // Also clean up views tracker
  if (dbData.visitors.postViews) {
    delete dbData.visitors.postViews[id];
  }
  writeDb(dbData);

  res.json({ success: true, message: 'Post deleted successfully.' });
});

// -- CATEGORIES ENDPOINTS --

app.get('/api/categories', (req, res) => {
  const dbData = readDb();
  res.json(dbData.categories);
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const dbData = readDb();
  const { name, slug, description } = req.body;

  if (!name || !slug) {
    return res.status(400).json({ error: 'Name and slug are required.' });
  }

  if (dbData.categories.some(c => c.slug === slug)) {
    return res.status(400).json({ error: 'Category slug must be unique.' });
  }

  const newCat: Category = {
    id: 'cat-' + crypto.randomUUID(),
    name,
    slug,
    description: description || ''
  };

  dbData.categories.push(newCat);
  writeDb(dbData);

  res.status(201).json(newCat);
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const dbData = readDb();
  const catIndex = dbData.categories.findIndex(c => c.id === id);

  if (catIndex === -1) {
    return res.status(404).json({ error: 'Category not found.' });
  }

  const { name, slug, description } = req.body;

  if (slug && slug !== dbData.categories[catIndex].slug && dbData.categories.some(c => c.slug === slug)) {
    return res.status(400).json({ error: 'Category slug must be unique.' });
  }

  dbData.categories[catIndex] = {
    ...dbData.categories[catIndex],
    name: name !== undefined ? name : dbData.categories[catIndex].name,
    slug: slug !== undefined ? slug : dbData.categories[catIndex].slug,
    description: description !== undefined ? description : dbData.categories[catIndex].description
  };

  writeDb(dbData);
  res.json(dbData.categories[catIndex]);
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const dbData = readDb();

  // Guard: don't delete tech category since it's default fallback
  if (id === 'cat-tech') {
    return res.status(400).json({ error: 'Cannot delete the base fallback category.' });
  }

  const filtered = dbData.categories.filter(c => c.id !== id);
  if (filtered.length === dbData.categories.length) {
    return res.status(404).json({ error: 'Category not found.' });
  }

  // Move any posts in this category to default category 'cat-tech'
  dbData.posts.forEach(post => {
    if (post.categoryId === id) {
      post.categoryId = 'cat-tech';
    }
  });

  dbData.categories = filtered;
  writeDb(dbData);

  res.json({ success: true, message: 'Category deleted and posts migrated.' });
});

// -- COMMENTS ENDPOINTS --

app.get('/api/comments', (req, res) => {
  const dbData = readDb();
  const isAdminUser = !!getAdminSession(req);
  const { postId } = req.query;

  let comments = dbData.comments;

  if (postId) {
    comments = comments.filter(c => c.postId === postId);
  }

  if (!isAdminUser) {
    // Visitors only see approved comments
    comments = comments.filter(c => c.status === 'approved');
  }

  res.json(comments);
});

app.post('/api/comments', (req, res) => {
  const dbData = readDb();
  const { postId, author, email, content } = req.body;

  if (!postId || !author || !email || !content) {
    return res.status(400).json({ error: 'All fields (postId, author, email, content) are required.' });
  }

  const post = dbData.posts.find(p => p.id === postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  const newComment: BlogComment = {
    id: 'comm-' + crypto.randomUUID(),
    postId,
    postTitle: post.title,
    author: author.substring(0, 100),
    email: email.substring(0, 150),
    content: content.substring(0, 2000), // sanitization/trim limit
    status: 'pending', // Starts pending admin approval
    createdAt: new Date().toISOString(),
    replies: []
  };

  dbData.comments.push(newComment);
  writeDb(dbData);

  res.status(201).json({ success: true, message: 'Comment submitted. Awaiting approval.', comment: newComment });
});

app.put('/api/admin/comments/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' or 'rejected' or 'pending'

  if (!status || !['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid comment status.' });
  }

  const dbData = readDb();
  const commIndex = dbData.comments.findIndex(c => c.id === id);

  if (commIndex === -1) {
    return res.status(404).json({ error: 'Comment not found.' });
  }

  dbData.comments[commIndex].status = status;
  writeDb(dbData);

  res.json(dbData.comments[commIndex]);
});

app.post('/api/admin/comments/:id/reply', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { content } = req.body;

  if (!content) {
    return res.status(400).json({ error: 'Reply content is required.' });
  }

  const dbData = readDb();
  const commIndex = dbData.comments.findIndex(c => c.id === id);

  if (commIndex === -1) {
    return res.status(404).json({ error: 'Comment not found.' });
  }

  const newReply = {
    id: 'reply-' + crypto.randomUUID(),
    author: 'Admin',
    content: content.substring(0, 2000),
    createdAt: new Date().toISOString(),
    isAdminReply: true
  };

  dbData.comments[commIndex].replies.push(newReply);
  writeDb(dbData);

  res.status(201).json(dbData.comments[commIndex]);
});

app.delete('/api/admin/comments/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const dbData = readDb();
  const filtered = dbData.comments.filter(c => c.id !== id);

  if (filtered.length === dbData.comments.length) {
    return res.status(404).json({ error: 'Comment not found.' });
  }

  dbData.comments = filtered;
  writeDb(dbData);

  res.json({ success: true, message: 'Comment deleted successfully.' });
});

// -- MEDIA LIBRARY ENDPOINTS --

// Setup Multer storage
const uploadStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase();
    const safeBase = crypto.randomUUID();
    cb(null, `${safeBase}${safeExt}`);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp', 'image/svg+xml'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PNG, JPEG, GIF, WebP, and SVG are supported.'));
  }
};

const upload = multer({
  storage: uploadStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

app.get('/api/admin/media', requireAdmin, (req, res) => {
  const dbData = readDb();
  res.json(dbData.media);
});

app.post('/api/admin/media/upload', requireAdmin, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const dbData = readDb();
    const fileUrl = `/uploads/${req.file.filename}`;
    const newMedia: MediaItem = {
      id: 'media-' + crypto.randomUUID(),
      filename: req.file.originalname,
      url: fileUrl,
      size: req.file.size,
      uploadedAt: new Date().toISOString()
    };

    dbData.media.push(newMedia);
    writeDb(dbData);

    res.status(201).json(newMedia);
  });
});

app.delete('/api/admin/media/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const dbData = readDb();
  const mediaIndex = dbData.media.findIndex(m => m.id === id);

  if (mediaIndex === -1) {
    return res.status(404).json({ error: 'Media item not found.' });
  }

  const mediaItem = dbData.media[mediaIndex];
  const filePath = path.join(UPLOADS_DIR, path.basename(mediaItem.url));

  // Delete file from storage
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error('Error deleting physical file:', err);
    }
  }

  dbData.media = dbData.media.filter(m => m.id !== id);
  writeDb(dbData);

  res.json({ success: true, message: 'Media file deleted.' });
});

// -- STATS ENDPOINTS --

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const dbData = readDb();
  const totalPosts = dbData.posts.length;
  const totalCategories = dbData.categories.length;
  const totalComments = dbData.comments.length;
  const pendingComments = dbData.comments.filter(c => c.status === 'pending').length;
  const totalSubscribers = dbData.subscribers ? dbData.subscribers.length : 0;

  res.json({
    totalPosts,
    totalCategories,
    totalComments,
    pendingComments,
    totalSubscribers,
    visitors: dbData.visitors
  });
});

// -- NEWSLETTER & BACKUP/RESTORE --

app.post('/api/newsletter/subscribe', (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const dbData = readDb();
  if (!dbData.subscribers) {
    dbData.subscribers = [];
  }

  if (dbData.subscribers.some(s => s.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ error: 'Email is already subscribed to our newsletter.' });
  }

  dbData.subscribers.push({
    id: 'sub-' + crypto.randomUUID(),
    email: email.trim(),
    subscribedAt: new Date().toISOString()
  });

  writeDb(dbData);
  res.json({ success: true, message: 'Successfully subscribed to the newsletter!' });
});

// Export backup
app.get('/api/admin/backup', requireAdmin, (req, res) => {
  const dbData = readDb();
  res.header('Content-Type', 'application/json');
  res.attachment('blog-backup.json');
  res.send(JSON.stringify(dbData, null, 2));
});

// Restore backup
app.post('/api/admin/restore', requireAdmin, (req, res) => {
  const { backupData } = req.body;
  if (!backupData || typeof backupData !== 'object') {
    return res.status(400).json({ error: 'Invalid backup dataset provided.' });
  }

  // Basic validation of fields
  if (!backupData.settings || !Array.isArray(backupData.posts) || !Array.isArray(backupData.categories)) {
    return res.status(400).json({ error: 'Backup structure is invalid or corrupt.' });
  }

  writeDb(backupData);
  res.json({ success: true, message: 'Database restored successfully!' });
});

// AI Writing Assistance Endpoints
app.post('/api/admin/ai-enhance', requireAdmin, async (req, res) => {
  const { prompt, type } = req.body; // type: 'title', 'excerpt', 'tags', 'outline', 'proofread'
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(400).json({ error: 'AI capabilities are unavailable because GEMINI_API_KEY is not configured in settings.' });
  }

  if (!prompt) {
    return res.status(400).json({ error: 'A prompt is required for AI generation.' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    let fullPrompt = '';

    if (type === 'title') {
      fullPrompt = `You are an expert SEO copywriter. Generate 5 compelling, clickable, search-optimized title headlines based on this concept or draft text:\n\n"${prompt}"\n\nReturn only the titles, numbered 1 to 5. No conversational intro or outro text.`;
    } else if (type === 'excerpt') {
      fullPrompt = `You are a blog editor. Create a highly professional, intriguing 2-sentence blog post summary excerpt (under 160 characters for high-click-through SEO optimization) based on this content:\n\n"${prompt}"\n\nReturn only the excerpt text itself.`;
    } else if (type === 'tags') {
      fullPrompt = `Based on this blog content, extract 5 relevant and search-friendly tags/keywords:\n\n"${prompt}"\n\nReturn them strictly as a comma-separated list without quotes or numbers (e.g., React, CSS, Coding).`;
    } else if (type === 'outline') {
      fullPrompt = `You are a professional Content Director. Generate a clear, structured article section outline with headings and brief ideas for this topic concept:\n\n"${prompt}"\n\nUse standard Markdown.`;
    } else {
      fullPrompt = `Please proofread and professionally polish this text, fixing all syntax, punctuation, flow, and stylistic errors while maintaining the original meaning and tone:\n\n"${prompt}"\n\nReturn only the polished text.`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
    });

    const result = response.text || 'Error: No response generated from AI.';
    res.json({ result });
  } catch (err: any) {
    console.error('Gemini API request failed:', err);
    res.status(500).json({ error: `AI Assist service failed: ${err?.message || String(err)}` });
  }
});

// -------------------------------------------------------------
// SEO DYNAMIC HEAD INJECTION (ROUTING BEFORE STATIC ASSETS)
// -------------------------------------------------------------

app.get('/posts/:slug', (req, res, next) => {
  try {
    const { slug } = req.params;
    const dbData = readDb();
    const post = dbData.posts.find(p => p.slug === slug && p.status === 'published');

    let htmlPath = path.join(process.cwd(), 'index.html');
    if (process.env.NODE_ENV === 'production') {
      htmlPath = path.join(process.cwd(), 'dist', 'index.html');
    }

    if (!fs.existsSync(htmlPath)) {
      return next();
    }

    let html = fs.readFileSync(htmlPath, 'utf8');

    if (post) {
      const siteTitle = dbData.settings.siteTitle || 'The Daily Chronicle';
      const metaTitle = `${post.title} | ${siteTitle}`;
      const metaDesc = post.excerpt || post.content.substring(0, 150).replace(/[#*_`]/g, '') + '...';
      const imageUrl = post.featuredImage || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200';
      const canonicalUrl = `${process.env.APP_URL || req.protocol + '://' + req.get('host')}/posts/${post.slug}`;

      const seoTags = `
  <title>${metaTitle}</title>
  <meta name="description" content="${metaDesc}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:title" content="${metaTitle}" />
  <meta property="og:description" content="${metaDesc}" />
  <meta property="og:image" content="${imageUrl}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:type" content="article" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${metaTitle}" />
  <meta name="twitter:description" content="${metaDesc}" />
  <meta name="twitter:image" content="${imageUrl}" />
  <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "headline": ${JSON.stringify(post.title)},
      "image": [${JSON.stringify(imageUrl)}],
      "datePublished": ${JSON.stringify(post.publishedAt || post.createdAt)},
      "dateModified": ${JSON.stringify(post.updatedAt || post.createdAt)},
      "author": {
        "@type": "Person",
        "name": "Admin"
      },
      "description": ${JSON.stringify(metaDesc)}
    }
  </script>
`;

      // Replace generic elements
      html = html.replace('<title>Blog Platform</title>', '');
      html = html.replace('</head>', `${seoTags}</head>`);
    }

    res.send(html);
  } catch (err) {
    console.error('SEO injection failed:', err);
    next();
  }
});

// Dynamic robots.txt
app.get('/robots.txt', (req, res) => {
  const host = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  let robots = `User-agent: *\n`;
  robots += `Allow: /\n`;
  robots += `Disallow: /admin\n`;
  robots += `Disallow: /api/\n`;
  robots += `\nSitemap: ${host}/sitemap.xml\n`;

  res.header('Content-Type', 'text/plain');
  res.send(robots);
});

// Dynamic XML Sitemap
app.get('/sitemap.xml', (req, res) => {
  const dbData = readDb();
  const host = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;

  const posts = dbData.posts.filter(p => p.status === 'published');
  const categories = dbData.categories;

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

  // Home page
  xml += `  <url>\n    <loc>${host}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;

  // Static pages
  const staticPages = ['about', 'contact', 'privacy', 'terms', 'disclaimer', 'cookies'];
  staticPages.forEach(p => {
    xml += `  <url>\n    <loc>${host}/${p}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>\n`;
  });

  // Categories
  categories.forEach(c => {
    xml += `  <url>\n    <loc>${host}/category/${c.slug}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`;
  });

  // Posts
  posts.forEach(p => {
    const modDate = new Date(p.updatedAt || p.createdAt).toISOString().split('T')[0];
    xml += `  <url>\n    <loc>${host}/posts/${p.slug}</loc>\n    <lastmod>${modDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
  });

  xml += `</urlset>`;
  res.header('Content-Type', 'application/xml');
  res.send(xml);
});

// -------------------------------------------------------------
// TRACKING MIDDLEWARE FOR VISITOR HITS
// -------------------------------------------------------------
app.use((req, res, next) => {
  trackVisitor(req);
  next();
});

// -------------------------------------------------------------
// VITE DEV SERVER OR STATIC PRODUCTION BUILD
// -------------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer();
