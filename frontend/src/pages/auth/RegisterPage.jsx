import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, ShieldCheck, UserPlus } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    cgpa: '',
    password: '',
    confirmPassword: '',
  });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const refs = {
    name: useRef(null),
    email: useRef(null),
    cgpa: useRef(null),
    password: useRef(null),
    confirmPassword: useRef(null),
  };

  const validateField = (name, value, currentForm = form) => {
    if (name === 'name') {
      if (!value.trim() || value.trim().length < 2) {
        return 'Full name must be at least 2 characters.';
      }
    }
    if (name === 'email') {
      if (!value.trim()) return 'Email address is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        return 'Enter an email address in the format you@example.com.';
      }
    }
    if (name === 'cgpa') {
      const num = Number(value);
      if (value === '' || Number.isNaN(num) || num < 0 || num > 10) {
        return 'Enter a valid CGPA between 0.00 and 10.00.';
      }
    }
    if (name === 'password') {
      if (!value) return 'Password is required.';
      if (!PASSWORD_REGEX.test(value)) {
        return 'Password must be at least 8 characters with uppercase, lowercase, and a number.';
      }
    }
    if (name === 'confirmPassword') {
      if (!value) return 'Please confirm your password.';
      if (value !== currentForm.password) return 'Passwords do not match.';
    }
    return '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextForm = { ...form, [name]: value };
    setForm(nextForm);
    setServerError('');

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value, nextForm),
      }));
    }
    if (name === 'password' && touched.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField('confirmPassword', nextForm.confirmPassword, nextForm),
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const fieldNames = ['name', 'email', 'cgpa', 'password', 'confirmPassword'];
    const nextErrors = {};
    const nextTouched = {};
    for (const key of fieldNames) {
      nextTouched[key] = true;
      nextErrors[key] = validateField(key, form[key], form);
    }
    setTouched(nextTouched);
    setErrors(nextErrors);

    const firstInvalid = fieldNames.find((key) => Boolean(nextErrors[key]));
    if (firstInvalid) {
      refs[firstInvalid]?.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        cgpa: Number(form.cgpa),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      toast.success(`Welcome to CampusBridge, ${createdUser.name}!`, 'Account Created');
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Could not complete registration.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-elevated">
          <div className="text-center">
            <div
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white"
              aria-hidden="true"
            >
              <UserPlus className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-navy-900">
              Student Registration
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Register as a student to check drive eligibility and submit applications.
            </p>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-2.5 text-xs text-brand-800">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <span>
              Public registration automatically assigns the <strong>Student</strong> role.
              Placement officer accounts are provisioned securely by administrators.
            </span>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-semibold text-slate-800">
                Full Name <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <input
                ref={refs.name}
                id="reg-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                value={form.name}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(touched.name && errors.name)}
                aria-describedby={touched.name && errors.name ? 'reg-name-err' : undefined}
                placeholder="e.g., Aarav Sharma"
                className="field-input mt-1.5"
              />
              {touched.name && errors.name && (
                <p id="reg-name-err" className="mt-1 text-xs font-medium text-rose-600">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-800">
                  Email Address <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <input
                  ref={refs.email}
                  id="reg-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  spellCheck="false"
                  enterKeyHint="next"
                  value={form.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={Boolean(touched.email && errors.email)}
                  aria-describedby={touched.email && errors.email ? 'reg-email-err' : undefined}
                  placeholder="student@college.edu"
                  className="field-input mt-1.5"
                />
                {touched.email && errors.email && (
                  <p id="reg-email-err" className="mt-1 text-xs font-medium text-rose-600">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-cgpa" className="block text-sm font-semibold text-slate-800">
                  CGPA (0–10) <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <input
                  ref={refs.cgpa}
                  id="reg-cgpa"
                  name="cgpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  required
                  enterKeyHint="next"
                  value={form.cgpa}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={Boolean(touched.cgpa && errors.cgpa)}
                  aria-describedby={touched.cgpa && errors.cgpa ? 'reg-cgpa-err' : undefined}
                  placeholder="8.45"
                  className="field-input mt-1.5 tabular-nums"
                />
                {touched.cgpa && errors.cgpa && (
                  <p id="reg-cgpa-err" className="mt-1 text-xs font-medium text-rose-600">
                    {errors.cgpa}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-semibold text-slate-800">
                Password <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <p id="reg-password-rules" className="mt-0.5 text-xs text-slate-500">
                Minimum 8 characters with uppercase, lowercase, and at least one number.
              </p>
              <div className="relative mt-1.5">
                <input
                  ref={refs.password}
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  enterKeyHint="next"
                  value={form.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={Boolean(touched.password && errors.password)}
                  aria-describedby={
                    touched.password && errors.password
                      ? 'reg-password-rules reg-password-err'
                      : 'reg-password-rules'
                  }
                  placeholder="Create a strong password"
                  className="field-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {touched.password && errors.password && (
                <p id="reg-password-err" className="mt-1 text-xs font-medium text-rose-600">
                  {errors.password}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-semibold text-slate-800">
                Confirm Password <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={refs.confirmPassword}
                  id="reg-confirm"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  enterKeyHint="done"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={Boolean(touched.confirmPassword && errors.confirmPassword)}
                  aria-describedby={
                    touched.confirmPassword && errors.confirmPassword
                      ? 'reg-confirm-err'
                      : undefined
                  }
                  placeholder="Re-enter your password"
                  className="field-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-pressed={showConfirm}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {touched.confirmPassword && errors.confirmPassword && (
                <p id="reg-confirm-err" className="mt-1 text-xs font-medium text-rose-600">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Creating Account...' : 'Create Student Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">
              Sign in here
            </Link>
          </p>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
