import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HelpCircle, ChevronDown, Send, CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const FAQS = [
  {
    q: 'How do I create a day-by-day itinerary?',
    a: 'Click "Plan a Trip" in the navigation bar, complete the 5-step trip setup, and TRIPLY automatically generates your itinerary days based on your travel dates.',
  },
  {
    q: 'Can I reorder activities inside an itinerary day?',
    a: 'Yes! Open your trip itinerary builder and drag any activity card or use the move up/down buttons. Changes save automatically to your account.',
  },
  {
    q: 'How does the Travel Budget Planner work?',
    a: 'Select any of your trips on the Budget page to log expenses across Transportation, Accommodation, Food, Activities, Shopping, and Miscellaneous. Charts update automatically.',
  },
  {
    q: 'Are my saved places and trips private?',
    a: 'Yes. All trips, itineraries, budgets, and saved wishlists are scoped strictly to your authenticated user account.',
  },
  {
    q: 'Can I duplicate an existing trip?',
    a: 'Yes. On the My Trips dashboard, click the copy icon on any trip card to duplicate its structure and itinerary as a fresh draft.',
  },
  {
    q: 'How do interactive maps and weather work without API keys?',
    a: 'TRIPLY uses OpenStreetMap previews and realistic demo weather data by default, and seamlessly upgrades when Google Maps or OpenWeather keys are configured in environment variables.',
  },
];

export default function SupportPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [sent, setSent] = useState(false);
  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    setContact({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="page-container py-10 max-w-4xl space-y-10">
      <PageHeader
        title="Help & Support"
        subtitle="Answers to common questions and direct feedback to the TRIPLY team."
      />

      {/* FAQ Accordion */}
      <div className="card p-6 sm:p-8 space-y-3">
        <h2 className="font-heading font-bold text-xl text-navy flex items-center gap-2 mb-4">
          <HelpCircle className="w-5 h-5 text-blue-primary" /> Frequently Asked Questions
        </h2>
        {FAQS.map((faq, idx) => {
          const open = openIdx === idx;
          return (
            <div key={faq.q} className="border border-gray-100 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 bg-offwhite hover:bg-sky/30 transition-colors"
              >
                <span className="font-heading font-semibold text-sm text-navy">{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-text-secondary transition-transform flex-shrink-0 ${
                    open ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {open && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <p className="px-5 py-4 text-sm font-body text-text-secondary bg-white">
                      {faq.a}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Contact / Feedback Form */}
      <div className="card p-6 sm:p-8">
        <h2 className="font-heading font-bold text-xl text-navy mb-2">Send Feedback or Contact Us</h2>
        <p className="font-body text-sm text-text-secondary mb-6">
          Have a feature suggestion or need assistance with a trip? Drop us a message below.
        </p>

        {sent ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <h3 className="font-heading font-bold text-navy">Message received!</h3>
            <p className="text-sm font-body text-text-secondary mt-1">
              Thank you for reaching out. Our team will get back to you shortly.
            </p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => setSent(false)}>
              Send another message
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Your Name"
                required
                value={contact.name}
                onChange={e => setContact({ ...contact, name: e.target.value })}
              />
              <Input
                label="Email Address"
                type="email"
                required
                value={contact.email}
                onChange={e => setContact({ ...contact, email: e.target.value })}
              />
            </div>
            <Input
              label="Subject"
              required
              value={contact.subject}
              onChange={e => setContact({ ...contact, subject: e.target.value })}
            />
            <div>
              <label className="label">Message *</label>
              <textarea
                rows={4}
                required
                value={contact.message}
                onChange={e => setContact({ ...contact, message: e.target.value })}
                className="input-field resize-none"
                placeholder="Tell us how we can help..."
              />
            </div>
            <Button type="submit" leftIcon={<Send className="w-4 h-4" />}>
              Submit Message
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
