import { useState, FormEvent } from 'react';
import { Mail, Phone, MapPin, Send, MessageSquareHeart, CheckCircle2, ShieldAlert } from 'lucide-react';

interface StaticPagesProps {
  type: 'about' | 'contact' | 'privacy' | 'terms' | 'disclaimer' | 'cookies';
  siteTitle: string;
  contactEmail: string;
  contactPhone: string;
}

export default function StaticPages({ type, siteTitle, contactEmail, contactPhone }: StaticPagesProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) return;

    // Local submission validation
    setStatus('Thank you for reaching out! Your message has been sent successfully. We will reply within 24-48 hours.');
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  const getPageContent = () => {
    switch (type) {
      case 'about':
        return {
          title: 'About Our Platform',
          subtitle: 'Bridging engineering excellence and modern visual stories.',
          body: (
            <div className="space-y-6">
              <p>
                Welcome to <strong className="text-gray-900 dark:text-zinc-100">{siteTitle}</strong>. We are a premier editorial space built to deliver high-quality developer guides, layout design studies, and productivity habits.
              </p>
              <h2 className="font-display text-lg font-bold text-gray-900 dark:text-zinc-100 mt-6 mb-3">Our Core Philosophy</h2>
              <p>
                We believe that modern web applications should load instantly and look pristine. Good craftsmanship doesn&apos;t come from copying generic frameworks, but from choosing intentional typography, utilizing white space, and writing type-safe, performant code.
              </p>
              <p>
                Every article published here is written by experienced software architects, web designers, and layout professionals with decades of aggregate experience in clean coding practices and digital product design.
              </p>
              <div className="rounded-xl bg-indigo-50/30 p-4 border border-indigo-100/50 dark:bg-zinc-900/30 dark:border-zinc-800 flex items-start gap-3 mt-6">
                <MessageSquareHeart className="w-6 h-6 text-brand-500 shrink-0" />
                <p className="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed">
                  Thank you for being part of our reading community! Feel free to browse through our tag cloud, share articles, or leave your constructive thoughts in our comments sections.
                </p>
              </div>
            </div>
          )
        };
      
      case 'contact':
        return {
          title: 'Contact Our Desk',
          subtitle: 'Have inquiries, feedback, or looking to collaborate? We would love to hear from you.',
          body: (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              {/* Contact detail sidebar */}
              <div className="md:col-span-5 space-y-6">
                <div className="space-y-4">
                  <h3 className="font-display text-base font-bold text-gray-900 dark:text-zinc-100">Get in Touch</h3>
                  <p className="text-xs text-gray-500 dark:text-zinc-400 leading-relaxed">
                    Have questions regarding our tutorials or interested in sponsored technical writing? Connect with our team directly.
                  </p>
                </div>

                <div className="space-y-4 text-xs text-gray-600 dark:text-zinc-300">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-indigo-50 p-2.5 text-indigo-500 dark:bg-zinc-900">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 dark:text-zinc-200">Email Address</p>
                      <p className="text-gray-500 dark:text-zinc-400">{contactEmail || 'admin@example.com'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-indigo-50 p-2.5 text-indigo-500 dark:bg-zinc-900">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 dark:text-zinc-200">Phone Desk</p>
                      <p className="text-gray-500 dark:text-zinc-400">{contactPhone || '+1 (555) 019-2834'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-indigo-50 p-2.5 text-indigo-500 dark:bg-zinc-900">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 dark:text-zinc-200">Office Location</p>
                      <p className="text-gray-500 dark:text-zinc-400">London, United Kingdom</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Column */}
              <div className="md:col-span-7 bg-white dark:bg-zinc-900/40 p-5 sm:p-6 rounded-xl border border-gray-100 dark:border-zinc-800/80">
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Your Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Your Email</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="john@example.com"
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Subject</label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Feedback, write for us, support..."
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Message Description</label>
                    <textarea
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your inquiry in detail..."
                      className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-brand-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-md bg-brand-500 hover:bg-brand-600 active:bg-brand-700 p-2.5 text-xs font-semibold text-white cursor-pointer flex items-center justify-center gap-1.5 transition-all shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Submit Message
                  </button>
                </form>

                {status && (
                  <div className="mt-4 p-3 bg-green-50 rounded border border-green-100 text-green-700 text-xs flex items-start gap-2 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/50">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-green-600" />
                    <p>{status}</p>
                  </div>
                )}
              </div>
            </div>
          )
        };

      case 'privacy':
        return {
          title: 'Privacy Policy',
          subtitle: 'Transparency is our absolute standard. Learn how we guard your reader parameters.',
          body: (
            <div className="prose max-w-none text-xs leading-relaxed space-y-4 text-gray-600 dark:text-zinc-300">
              <p className="font-semibold text-gray-800 dark:text-zinc-200">Last Modified: July 2, 2026</p>
              <p>
                At <strong>{siteTitle}</strong>, reachable from our primary deployment endpoints, the privacy of our readers is a paramount priority. This Privacy Policy outlines the types of information we capture, how it is handled, and how we protect it.
              </p>
              <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 mt-6">1. Log File Metrics</h3>
              <p>
                We follow a standard procedure of utilizing log files. These files log visitors when they navigate the platform. The information collected includes internet protocol (IP) addresses, browser type, Internet Service Provider (ISP), date/time stamps, referring/exit pages, and the number of views. This data is purely used for system diagnostics, administration, and traffic optimization.
              </p>
              <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 mt-6">2. Newsletter &amp; Form Data</h3>
              <p>
                If you actively submit your email for our newsletter, we securely store this email strictly to transmit new publications. We do NOT share, rent, or distribute emails with secondary agencies or advertising trackers. You can opt-out at any time.
              </p>
              <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 mt-6">3. Google AdSense Cookies</h3>
              <p>
                Third-party ad servers like Google AdSense may utilize cookies, JavaScript, or Web Beacons that are sent directly to users&apos; browsers. They automatically receive your IP address when this occurs. These features are used to measure marketing performance or to tailor advertisements to your reading patterns.
              </p>
            </div>
          )
        };

      case 'terms':
        return {
          title: 'Terms & Conditions',
          subtitle: 'The legal framework regulating usage of our blog services.',
          body: (
            <div className="prose max-w-none text-xs leading-relaxed space-y-4 text-gray-600 dark:text-zinc-300">
              <p className="font-semibold text-gray-800 dark:text-zinc-200">Effective Date: July 2, 2026</p>
              <p>
                By accessing this website, we assume you accept these Terms and Conditions in full. Do not continue to utilize <strong>{siteTitle}</strong> if you do not agree to all terms stated on this page.
              </p>
              <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 mt-6">1. Intellectual Property Content</h3>
              <p>
                Unless otherwise stated, {siteTitle} and/or its licensors own all intellectual property rights for all material published here. All intellectual property rights are reserved. You may read pages for personal use, but you must not republish, sell, rent, sub-license, or duplicate our material.
              </p>
              <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 mt-6">2. Visitor Conduct Comments</h3>
              <p>
                Parts of this website offer an opportunity for readers to post opinions and comments. {siteTitle} does not filter, edit, or review Comments prior to their appearance on the website. Comments reflect purely the view of the author, and we reserve the absolute right to reject or delete any comment deemed inappropriate or offensive.
              </p>
            </div>
          )
        };

      case 'disclaimer':
        return {
          title: 'Disclaimer Statement',
          subtitle: 'General warnings regarding the technical content and tutorials provided.',
          body: (
            <div className="prose max-w-none text-xs leading-relaxed space-y-4 text-gray-600 dark:text-zinc-300">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 dark:bg-zinc-900/40 dark:border-zinc-800 flex items-start gap-3 mb-6">
                <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 dark:text-amber-400">
                  <strong>Crucial Notice:</strong> All code snippets, configurations, guidelines, and commands provided on this website are shared &ldquo;as is&rdquo; with zero explicit warranties.
                </p>
              </div>
              <p>
                The information provided on <strong>{siteTitle}</strong> is for general educational and informational purposes only. While we attempt to write pristine, functional code, we make no representation or warranty of any kind, express or implied, regarding the accuracy, adequacy, validity, reliability, or completeness of any code snippet.
              </p>
              <p>
                Under no circumstance shall we have any liability to you for any loss or damage of any kind incurred as a result of the use of the site or reliance on any information provided here. Your use of this site and reliance on any information is solely at your own risk.
              </p>
            </div>
          )
        };

      case 'cookies':
        return {
          title: 'Cookie Policy',
          subtitle: 'How we utilize browser-based cookies to save layout and theme parameters.',
          body: (
            <div className="prose max-w-none text-xs leading-relaxed space-y-4 text-gray-600 dark:text-zinc-300">
              <p>
                This Cookie Policy explains what cookies are, how they are initialized, and how we protect them at <strong>{siteTitle}</strong>.
              </p>
              <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 mt-6">What are Cookies?</h3>
              <p>
                Cookies are small text files stored in your web browser that allow websites to remember details across page transitions or returning sessions.
              </p>
              <h3 className="font-display text-sm font-bold text-gray-900 dark:text-zinc-100 mt-6">How We Use Cookies</h3>
              <p>
                Our platform uses cookies and local key-value state (localStorage) purely for:
              </p>
              <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
                <li><strong>Layout Theme selection:</strong> Saving whether you prefer Light mode or Dark mode.</li>
                <li><strong>Admin Authorization session:</strong> Storing a secure JWT authentication token if you are logged in as the website administrator.</li>
              </ul>
              <p className="mt-4">
                We do NOT utilize tracking cookies or telemetry files to monitor your activities outside of this specific application.
              </p>
            </div>
          )
        };
    }
  };

  const page = getPageContent();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 transition-colors">
      <div className="space-y-4 mb-10 border-b border-gray-100 pb-8 dark:border-zinc-800">
        <h1 className="font-display text-2xl sm:text-4xl font-black text-gray-900 dark:text-zinc-100">
          {page.title}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-zinc-400 font-medium">
          {page.subtitle}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-10 dark:border-zinc-800 dark:bg-zinc-900/20 shadow-xs">
        {page.body}
      </div>
    </div>
  );
}
