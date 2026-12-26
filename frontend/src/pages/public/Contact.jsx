import { useState } from 'react';
import { Mail, MapPin, MessageSquare, Send } from 'lucide-react';
import { toast } from 'sonner';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast.error('Please fill in all required fields.');
      return;
    }
    setSubmitted(true);
    toast.success('Thank you! Your inquiry has been noted.');
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#070812]">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
            Contact OpportunityHub
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#94A3B8]">
            Have questions about organizer verification, student accounts, or campus partnerships?
            Send us a message below.
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-5">
          <div className="space-y-4 md:col-span-2">
            {[
              {
                icon: Mail,
                title: 'Email Support',
                detail: 'support@opportunityhub.example.com',
              },
              {
                icon: MessageSquare,
                title: 'Organizer Inquiries',
                detail: 'Register as an organizer to request verification inside the portal.',
              },
              {
                icon: MapPin,
                title: 'Availability',
                detail: 'Remote-first platform supporting universities and student clubs.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#C4B5FD]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-[#F8FAFC]">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{item.detail}</p>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-6 shadow-soft sm:p-8 md:col-span-3"
          >
            <Input
              label="Full Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name"
            />
            <Input
              label="Email Address"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@university.edu"
            />
            <Input
              label="Subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="How can we help?"
            />
            <div>
              <label htmlFor="contact-msg" className="label-text">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                id="contact-msg"
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Write your message here..."
                className="input-field resize-y"
              />
            </div>

            {submitted && (
              <p className="rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
                Message captured locally (configure an email provider to enable live outbound mail).
              </p>
            )}

            <Button type="submit" icon={Send} className="w-full">
              Send Message
            </Button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;
