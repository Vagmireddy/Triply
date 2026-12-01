import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { authAPI } from '../../services/api';

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword(data);
      setDemoToken(res.data?.data?.demoResetToken || null);
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-white rounded-2xl shadow-card border border-gray-100 p-8"
    >
      {submitted ? (
        <div className="text-center py-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="font-heading font-bold text-2xl text-navy mb-2">Check your inbox!</h1>
          <p className="font-body text-sm text-text-secondary mb-6">
            If an account exists for that email, we&apos;ve sent instructions to reset your password.
          </p>
          {demoToken && (
            <div className="mb-6 p-3 rounded-xl bg-sky/40 text-left">
              <p className="text-xs font-semibold text-navy mb-1">Development reset link:</p>
              <Link
                to={`/reset-password?token=${encodeURIComponent(demoToken)}`}
                className="text-xs text-blue-primary underline break-all"
              >
                Continue to Reset Password →
              </Link>
            </div>
          )}
          <Link to="/login" className="btn-primary w-full justify-center">
            Back to Login
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-7">
            <h1 className="font-heading font-bold text-2xl text-navy">Forgot password?</h1>
            <p className="font-body text-sm text-text-secondary mt-1">
              Enter your email address and we&apos;ll send you a reset link.
            </p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              leftIcon={<Mail className="w-4 h-4" />}
              error={errors.email?.message}
              {...register('email')}
            />
            <Button type="submit" fullWidth loading={loading}>
              Send Reset Link
            </Button>
          </form>
          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-body text-text-secondary hover:text-navy transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to login
            </Link>
          </div>
        </>
      )}
    </motion.div>
  );
}
