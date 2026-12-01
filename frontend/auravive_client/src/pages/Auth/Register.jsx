\import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { getErrorMessage, getFieldErrors } from '../../utils/apiErrors';

// Maps the server's field names to this form's field names.
const SERVER_TO_FORM_FIELD = {
  email: 'email',
  username: 'username',
  password: 'password',
  password2: 'confirmPassword',
  first_name: 'firstName',
  last_name: 'lastName',
};

const inputClass = (error) =>
  `w-full px-4 py-3 rounded-lg border ${
    error ? 'border-red-500' : 'border-gray-300'
  } focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors`;

const Field = ({ id, label, error, hint, children }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-2">
      {label}
    </label>
    {children}
    {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    {error && (
      <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-600">
        {error.message}
      </p>
    )}
  </div>
);

const PasswordInput = ({
  id,
  registration,
  show,
  onToggle,
  error,
  placeholder,
  autoComplete,
}) => (
  <div className="relative">
    <input
      id={id}
      {...registration}
      type={show ? 'text' : 'password'}
      autoComplete={autoComplete}
      placeholder={placeholder}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${inputClass(error)} pr-12`}
    />
    <button
      type="button"
      onClick={onToggle}
      aria-label={show ? 'Hide password' : 'Show password'}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
    >
      {show ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
    </button>
  </div>
);

const Register = () => {
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await registerUser({
        email: data.email.trim(),
        username: data.username.trim(),
        first_name: data.firstName.trim(),
        last_name: data.lastName.trim(),
        password: data.password,
        password2: data.confirmPassword,
      });

      toast.success('Account created successfully! Please sign in.');
      navigate('/login', { state: { registeredEmail: data.email.trim() } });
    } catch (error) {
      // Show each server message next to the field it belongs to.
      const fieldErrors = getFieldErrors(error);
      let highlighted = false;

      Object.entries(fieldErrors).forEach(([serverField, message]) => {
        const formField = SERVER_TO_FORM_FIELD[serverField];

        if (formField) {
          setError(formField, { type: 'server', message });
          highlighted = true;
        }
      });

      toast.error(
        highlighted
          ? 'Please fix the highlighted fields.'
          : getErrorMessage(error, 'Registration failed. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4 py-12">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block">
            <h1 className="text-4xl font-bold text-indigo-600">Auravive</h1>
          </Link>
          <p className="text-gray-600 mt-2">Start your wellness journey today</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="reg-first-name" label="First Name" error={errors.firstName}>
                <input
                  id="reg-first-name"
                  {...register('firstName', { required: 'First name is required' })}
                  autoComplete="given-name"
                  aria-invalid={!!errors.firstName}
                  className={inputClass(errors.firstName)}
                  placeholder="First name"
                />
              </Field>

              <Field id="reg-last-name" label="Last Name" error={errors.lastName}>
                <input
                  id="reg-last-name"
                  {...register('lastName', { required: 'Last name is required' })}
                  autoComplete="family-name"
                  aria-invalid={!!errors.lastName}
                  className={inputClass(errors.lastName)}
                  placeholder="Last name"
                />
              </Field>
            </div>

            <Field
              id="reg-username"
              label="Username"
              error={errors.username}
              hint="Letters, numbers and . @ + - _ only. No spaces."
            >
              <input
                id="reg-username"
                {...register('username', {
                  required: 'Username is required',
                  minLength: {
                    value: 3,
                    message: 'Username must be at least 3 characters',
                  },
                  pattern: {
                    value: /^[\w.@+-]+$/,
                    message: 'Use only letters, numbers and . @ + - _ (no spaces)',
                  },
                })}
                autoComplete="username"
                aria-invalid={!!errors.username}
                aria-describedby={errors.username ? 'reg-username-error' : undefined}
                className={inputClass(errors.username)}
                placeholder="Choose a username"
              />
            </Field>

            <Field id="reg-email" label="Email Address" error={errors.email}>
              <input
                id="reg-email"
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Please enter a valid email address',
                  },
                })}
                type="email"
                autoComplete="email"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'reg-email-error' : undefined}
                className={inputClass(errors.email)}
                placeholder="you@example.com"
              />
            </Field>

            <Field
              id="reg-password"
              label="Password"
              error={errors.password}
              hint="At least 8 characters. Avoid common passwords and all-number passwords."
            >
              <PasswordInput
                id="reg-password"
                registration={register('password', {
                  required: 'Password is required',
                  minLength: {
                    value: 8,
                    message: 'Password must be at least 8 characters',
                  },
                })}
                show={showPassword}
                onToggle={() => setShowPassword(!showPassword)}
                error={errors.password}
                placeholder="Create a strong password"
                autoComplete="new-password"
              />
            </Field>

            <Field
              id="reg-confirm-password"
              label="Confirm Password"
              error={errors.confirmPassword}
            >
              <PasswordInput
                id="reg-confirm-password"
                registration={register('confirmPassword', {
                  required: 'Please confirm your password',
                  validate: (value) =>
                    value === watch('password') || 'Passwords do not match',
                })}
                show={showConfirmPassword}
                onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                error={errors.confirmPassword}
                placeholder="Confirm your password"
                autoComplete="new-password"
              />
            </Field>

            {/* Age confirmation */}
            <div className="pt-2">
              <div className="flex items-start space-x-2">
                <input
                  type="checkbox"
                  id="isAdult"
                  {...register('isAdult', {
                    required: 'You must be 18 or older to create an account',
                  })}
                  className="mt-1 w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                />
                <label htmlFor="isAdult" className="text-sm text-gray-600">
                  I confirm that I am 18 years or older
                </label>
              </div>
              {errors.isAdult && (
                <p role="alert" className="mt-1 text-sm text-red-600">
                  {errors.isAdult.message}
                </p>
              )}
            </div>

            {/* Terms and Conditions */}
            <div>
              <div className="flex items-start space-x-2">
                <input
                  type="checkbox"
                  id="agreeToTerms"
                  {...register('agreeToTerms', {
                    required: 'Please agree to the Terms of Service and Privacy Policy',
                  })}
                  className="mt-1 w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                />
                <label htmlFor="agreeToTerms" className="text-sm text-gray-600">
                  I agree to the{' '}
                  <Link to="/terms" className="text-indigo-600 hover:text-indigo-700 font-medium">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-indigo-600 hover:text-indigo-700 font-medium">
                    Privacy Policy
                  </Link>
                </label>
              </div>
              {errors.agreeToTerms && (
                <p role="alert" className="mt-1 text-sm text-red-600">
                  {errors.agreeToTerms.message}
                </p>
              )}
            </div>

            {/* Create Account Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          {/* Safety note */}
          <p className="mt-4 text-xs text-gray-500 text-center">
            Auravive offers wellness support and is not an emergency service. If
            you are in danger or in crisis, call 999 or 112, or Kenya Red Cross
            on 1199.{' '}
            <Link to="/help" className="text-indigo-600 hover:text-indigo-700 font-medium">
              Find help now
            </Link>
          </p>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="text-indigo-600 hover:text-indigo-700 font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;