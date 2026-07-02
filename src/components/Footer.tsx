import { useState, FormEvent } from 'react';
import { useRouter } from '../lib/router';
import { api } from '../lib/api';
import { Twitter, Github, Linkedin, Facebook, Send, ShieldCheck } from 'lucide-react';

interface FooterProps {
  siteTitle: string;
  siteDescription: string;
  contactEmail: string;
  socialLinks: {
    twitter: string;
    github: string;
    linkedin: string;
    facebook: string;
  };
}

export default function Footer({ siteTitle, siteDescription, contactEmail, socialLinks }: FooterProps) {
  const { navigate } = useRouter();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subStatus, setSubStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;

    setSubmitting(true);
    setSubStatus({ type: null, message: '' });

    try {
      const res = await api.subscribeNewsletter(newsletterEmail);
      setSubStatus({ type: 'success', message: res.message || 'Subscribed successfully!' });
      setNewsletterEmail('');
    } catch (err: any) {
      setSubStatus({ type: 'error', message: err.message || 'Subscription failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-white text-slate-900 dark:bg-zinc-950 border-t border-slate-100 dark:border-zinc-900 transition-colors">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Col 1: Brand & Description */}
          <div className="space-y-4">
            <span className="font-display text-lg font-bold tracking-tighter uppercase text-slate-900 dark:text-white">
              {siteTitle || 'PROSE.'}
            </span>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              {siteDescription || 'A premium space for articles, tutorials, and creative insights.'}
            </p>
            <div className="flex space-x-3 pt-2">
              {socialLinks?.twitter && (
                <a href={socialLinks.twitter} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors" title="Twitter/X">
                  <Twitter className="w-4 h-4" />
                </a>
              )}
              {socialLinks?.github && (
                <a href={socialLinks.github} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors" title="GitHub">
                  <Github className="w-4 h-4" />
                </a>
              )}
              {socialLinks?.linkedin && (
                <a href={socialLinks.linkedin} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors" title="LinkedIn">
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {socialLinks?.facebook && (
                <a href={socialLinks.facebook} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors" title="Facebook">
                  <Facebook className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Col 2: Navigation Links */}
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-200 uppercase tracking-widest mb-4 font-display">Resources</h3>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-zinc-400">
              <li>
                <button onClick={() => navigate('/')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors">Home Feed</button>
              </li>
              <li>
                <button onClick={() => navigate('/about')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors">About Platform</button>
              </li>
              <li>
                <button onClick={() => navigate('/contact')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors">Contact Desk</button>
              </li>
              <li>
                <button onClick={() => navigate('/sitemap')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors">Sitemap Tree</button>
              </li>
            </ul>
          </div>

          {/* Col 3: Legals */}
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-200 uppercase tracking-widest mb-4 font-display">Legal Policies</h3>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-zinc-400">
              <li>
                <button onClick={() => navigate('/privacy')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors">Privacy Policy</button>
              </li>
              <li>
                <button onClick={() => navigate('/terms')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors">Terms &amp; Conditions</button>
              </li>
              <li>
                <button onClick={() => navigate('/disclaimer')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors">Disclaimer Statement</button>
              </li>
              <li>
                <button onClick={() => navigate('/cookies')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors">Cookie Policy</button>
              </li>
            </ul>
          </div>

          {/* Col 4: Newsletter */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-200 uppercase tracking-widest font-display">Join the Newsletter</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Subscribe to receive latest development and lifestyle articles directly in your inbox.
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                placeholder="Enter email address..."
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="w-full rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-100"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-black hover:bg-slate-800 text-xs px-4 py-2 font-bold text-white flex items-center justify-center gap-1 cursor-pointer transition-all disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-slate-200"
              >
                {submitting ? '...' : <Send className="w-3.5 h-3.5" />}
              </button>
            </form>
            {subStatus.type && (
              <p className={`text-[10px] ${subStatus.type === 'success' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {subStatus.message}
              </p>
            )}
          </div>

        </div>

        {/* Bottom copyright */}
        <div className="mt-12 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 dark:text-zinc-500 dark:border-zinc-900">
          <p>&copy; {new Date().getFullYear()} {siteTitle}. All rights reserved.</p>
          <div className="flex items-center gap-1.5 mt-2 sm:mt-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-500" />
            <span className="text-[10px]">Secure AES SSL Encryption Active</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
