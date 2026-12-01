import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
import { Mail, Lock, AlertCircle, ArrowRight } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { loginUser, clearError } from '../../store/slices/authSlice';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import OAuthButtons from '../../components/auth/OAuthButtons';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const oauthError = searchParams.get('oauth_error');
  const { loading, error } = useAppSelector(state => state.auth);
  const [rememberMe, setRememberMe] = useState(true);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const onSubmit = async (data: LoginForm) => {
    const result = await dispatch(loginUser(data));
    if (loginUser.fulfilled.match(result)) {
      if (rememberMe) {
        localStorage.setItem('triply_remember_email', data.email);
      } else {
        localStorage.removeItem('triply_remember_email');
      }
      navigate('/dashboard');
    }
  };

  const fillDemo = () => {
    setValue('email', 'demo@triply.app');
    setValue('password', 'Demo@123');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-white rounded-2xl shadow-card border border-gray-100 p-8"
    >
      <div className="mb-8">
        <h1 className="font-heading font-bold text-2xl text-navy">Welcome back</h1>
        <p className="font-body text-sm text-text-secondary mt-1">
          Sign in to access your trips, itineraries and travel budgets.
        </p>
      </div>

      {(error || oauthError) && (
        <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-100 flex items-center gap-2.5 text-sm text-red-600 font-body">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{oauthError || error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          leftIcon={<Mail className="w-4 h-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 cursor-pointer font-body text-text-secondary">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={e => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 text-blue-primary focus:ring-blue-primary"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-blue-primary hover:underline font-medium font-body">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth loading={loading} rightIcon={<ArrowRight className="w-4 h-4" />}>
          Log In
        </Button>
      </form>

      <div className="mt-5">
        <OAuthButtons mode="login" />
      </div>

      <div className="mt-5 pt-5 border-t border-gray-100">
        <button
          type="button"
          onClick={fillDemo}
          className="w-full py-2.5 px-4 rounded-xl bg-offwhite hover:bg-sky/50 text-xs font-body font-medium text-navy transition-colors"
        >
          Use Demo Credentials (demo@triply.app / Demo@123)
        </button>
      </div>

      <p className="text-center text-sm font-body text-text-secondary mt-6">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="text-blue-primary font-semibold hover:underline">
          Create an account
        </Link>
      </p>
    </motion.div>
  );
}
