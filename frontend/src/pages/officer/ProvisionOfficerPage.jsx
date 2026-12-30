import { useState } from 'react';
import { Eye, EyeOff, ShieldCheck, UserPlus } from 'lucide-react';
import { provisionOfficerApi } from '../../api/authApi';
import { getApiErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

export default function ProvisionOfficerPage() {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdOfficer, setCreatedOfficer] = useState(null);

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid institutional email address.';
    }
    if (!PASSWORD_REGEX.test(form.password)) {
      nextErrors.password =
        'Password must be at least 8 characters with uppercase, lowercase, and a number.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await provisionOfficerApi({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      setCreatedOfficer(res.data.user);
      setForm({ name: '', email: '', password: '' });
      toast.success(
        `Placement officer account created for ${res.data.user.email}.`,
        'Officer Provisioned'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to provision placement officer.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">
          Provision Placement Officer
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Secure administrative onboarding for authorized Placement Cell coordinators.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-sm text-brand-900">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
        <p>
          Public registration is strictly restricted to students. Only authenticated
          Placement Officers can provision additional officer accounts.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="officer-name" className="block text-sm font-semibold text-slate-800">
              Officer Full Name <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="officer-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                setErrors((p) => ({ ...p, name: '' }));
              }}
              aria-invalid={Boolean(errors.name)}
              placeholder="e.g., Dr. Priya Nair"
              className="field-input mt-1.5"
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="officer-email" className="block text-sm font-semibold text-slate-800">
              Official Email <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="officer-email"
              type="email"
              required
              spellCheck="false"
              value={form.email}
              onChange={(e) => {
                setForm((p) => ({ ...p, email: e.target.value }));
                setErrors((p) => ({ ...p, email: '' }));
              }}
              aria-invalid={Boolean(errors.email)}
              placeholder="officer@college.edu"
              className="field-input mt-1.5"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="officer-password"
              className="block text-sm font-semibold text-slate-800"
            >
              Temporary Password <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Minimum 8 characters with uppercase, lowercase, and at least one number.
            </p>
            <div className="relative mt-1.5">
              <input
                id="officer-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={(e) => {
                  setForm((p) => ({ ...p, password: e.target.value }));
                  setErrors((p) => ({ ...p, password: '' }));
                }}
                aria-invalid={Boolean(errors.password)}
                placeholder="Enter strong password"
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
            {errors.password && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Provisioning Account...' : 'Create Placement Officer'}
          </button>
        </form>

        {createdOfficer && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-bold">New Officer Account Ready</p>
            <p className="mt-1">
              {createdOfficer.name} ({createdOfficer.email}) can now sign in via the Login
              page.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
