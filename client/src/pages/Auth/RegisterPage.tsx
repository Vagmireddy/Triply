import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
import { User, Mail, Lock, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { registerUser, clearError } from '../../store/slices/authSlice';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import OAuthButtons from '../../components/auth/OAuthButtons';
import { cn } from '../../utils';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine(v => v, 'You must accept the terms to continue'),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error } = useAppSelector(state => state.auth);
  const [registered, setRegistered] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { acceptTerms: false },
  });

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const passwordVal = watch('password') || '';
  const strengthScore =
    (passwordVal.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(passwordVal) ? 1 : 0) +
    (/[0-9]/.test(passwordVal) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(passwordVal) ? 1 : 0);

  const strengthLabel =
    strengthScore <= 1 ? 'Weak' : strengthScore <= 2 ? 'Fair' : strengthScore === 3 ? 'Good' : 'Strong';
  const strengthColor =
    strengthScore <= 1
      ? 'bg-red-400'
      : strengthScore <= 2
        ? 'bg-amber-400'
        : strengthScore === 3
          ? 'bg-blue-primary'
          : 'bg-emerald-500';

  const onSubmit = async (data: RegisterForm) => {
    const result = await dispatch(
      registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
        confirmPassword: data.confirmPassword,
      })
    );
    if (registerUser.fulfilled.match(result)) {
      setRegistered(true);
      setTimeout(() => navigate('/my-trips'), 800);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-white rounded-2xl shadow-card border border-gray-100 p-8"
    >
      <div className="mb-7">
        <h1 className="font-heading font-bold text-2xl text-navy">Create your account</h1>
        <p className="font-body text-sm text-text-secondary mt-1">
          Start organising your trips, itineraries and travel budgets.
        </p>
      </div>

      {registered && (
        <div className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-700 font-body">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Account created! Redirecting to your workspace...</span>
        </div>
      )}

      {error && (
        <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-100 flex items-center gap-2.5 text-sm text-red-600 font-body">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full name"
          placeholder="Alex Journey"
          leftIcon={<User className="w-4 h-4" />}
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          leftIcon={<Mail className="w-4 h-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <Input
            label="Password"
            type="password"
            placeholder="At least 8 characters"
            leftIcon={<Lock className="w-4 h-4" />}
            error={errors.password?.message}
            {...register('password')}
          />
          {passwordVal && (
            <div className="mt-2">
              <div className="flex gap-1.5 h-1.5">
                {[1, 2, 3, 4].map(idx => (
                  <div
                    key={idx}
                    className={cn(
                      'flex-1 rounded-full transition-colors',
                      idx <= strengthScore ? strengthColor : 'bg-gray-200'
                    )}
                  />
                ))}
              </div>
              <p className="text-xs font-body text-text-secondary mt-1">
                Password strength: <span className="font-semibold text-navy">{strengthLabel}</span>
              </p>
            </div>
          )}
        </div>

        <Input
          label="Confirm password"
          type="password"
          placeholder="Re-enter password"
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <div>
          <label className="flex items-start gap-2.5 cursor-pointer text-xs font-body text-text-secondary">
            <input
              type="checkbox"
              className="mt-0.5 w-4 h-4 rounded border-gray-300 text-blue-primary focus:ring-blue-primary"
              {...register('acceptTerms')}
            />
            <span>
              I agree to TRIPLY&apos;s{' '}
              <Link to="/support" className="text-blue-primary hover:underline">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/support" className="text-blue-primary hover:underline">
                Privacy Policy
              </Link>.
            </span>
          </label>
          {errors.acceptTerms && (
            <p className="mt-1 text-xs text-red-500">{errors.acceptTerms.message}</p>
          )}
        </div>

        <Button type="submit" fullWidth loading={loading} rightIcon={<ArrowRight className="w-4 h-4" />}>
          Create Account
        </Button>
      </form>

      <div className="mt-5">
        <OAuthButtons mode="register" />
      </div>

      <p className="text-center text-sm font-body text-text-secondary mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-blue-primary font-semibold hover:underline">
          Log in
        </Link>
      </p>
    </motion.div>
  );
}
