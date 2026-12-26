import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, ArrowLeft, Mail, KeyRound, Lock } from 'lucide-react';
import { toast } from 'sonner';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { authService } from '../../services';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [devPreviewToken, setDevPreviewToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email);
      toast.success(res.message);
      if (res.data?.devResetToken) {
        setDevPreviewToken(res.data.devResetToken);
        setToken(res.data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.resetPassword({ token, password });
      toast.success(res.message);
      navigate('/login');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070812] px-4 py-12">
      <Link to="/login" className="mb-6 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white">
          <Compass className="h-5 w-5" />
        </div>
        <span className="font-display text-xl font-extrabold text-[#F8FAFC]">
          Opportunity<span className="text-[#8B5CF6]">Hub</span>
        </span>
      </Link>

      <div className="w-full max-w-md rounded-3xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-7 shadow-card sm:p-9">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8] hover:text-[#A78BFA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to login
        </Link>

        <h1 className="mt-4 font-display text-2xl font-extrabold text-[#F8FAFC]">
          {step === 'request' ? 'Reset Your Password' : 'Enter Reset Token'}
        </h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          {step === 'request'
            ? 'Enter your registered email to generate a secure password reset token.'
            : 'Provide your reset token and choose a strong new password.'}
        </p>

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="mt-6 space-y-4">
            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Button type="submit" loading={loading} className="w-full py-3">
              Generate Reset Token
            </Button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            {devPreviewToken && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/15 p-3 text-xs text-amber-200">
                <strong>Development Mode:</strong> SMTP is not configured, so your reset token is
                pre-filled below for testing.
              </div>
            )}
            <Input
              label="Reset Token"
              icon={KeyRound}
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste reset token"
            />
            <Input
              label="New Password"
              type="password"
              icon={Lock}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, letters + numbers"
            />
            <Button type="submit" loading={loading} className="w-full py-3">
              Update Password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
