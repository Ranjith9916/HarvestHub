import React, { useState, useEffect } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  MapPin,
  Sprout,
  ShoppingBag,
  Building2,
  Tractor,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { SERVICE_CATEGORIES } from '../data/marketplaceData';

const ACCOUNT_TYPES = [
  {
    id: 'Farmer',
    label: 'Farmer',
    hint: 'Sell harvests & pre-book crops',
    icon: Sprout,
  },
  {
    id: 'Consumer/Buyer',
    label: 'Consumer/Buyer',
    hint: 'Buy fresh produce & join group pools',
    icon: ShoppingBag,
  },
  {
    id: 'Retailer/Wholesaler',
    label: 'Retailer/Wholesaler',
    hint: 'Bulk orders, RFQs & price negotiation',
    icon: Building2,
  },
  {
    id: 'Agricultural Service Provider',
    label: 'Agricultural Service Provider',
    hint: 'Offer tractors, soil tests & logistics',
    icon: Tractor,
  },
];

const PASSWORD_CHECKS = [
  { id: 'len', label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { id: 'upper', label: '1 uppercase letter (A–Z)', test: (v) => /[A-Z]/.test(v) },
  { id: 'lower', label: '1 lowercase letter (a–z)', test: (v) => /[a-z]/.test(v) },
  { id: 'num', label: '1 number (0–9)', test: (v) => /\d/.test(v) },
  { id: 'sym', label: '1 special character (!@#$...)', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidMobile(mobile) {
  const digits = mobile.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

const LOGIN_ROLES = [
  'All Accounts',
  'Farmer',
  'Consumer/Buyer',
  'Retailer/Wholesaler',
  'Agricultural Service Provider',
];

export function LoginPage({ onLogin, onNavigate }) {
  const [identifier, setIdentifier] = useState(() => localStorage.getItem('hh_remember_email') || '');
  const [password, setPassword] = useState('');
  const [loginRole, setLoginRole] = useState('All Accounts');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('hh_remember_email')));
  const [viewMode, setViewMode] = useState('login'); // 'login' | 'forgot'
  const [forgotEmail, setForgotEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const val = identifier.trim();
    if (!val) nextErrors.identifier = 'Email or mobile number is required.';
    else if (!isValidEmail(val) && !isValidMobile(val)) {
      nextErrors.identifier = 'Enter a valid email address or mobile number.';
    }
    if (!password) nextErrors.password = 'Password is required.';

    setErrors(nextErrors);
    setFormError('');
    setSuccessMsg('');
    if (Object.keys(nextErrors).length > 0) return;

    setIsLoading(true);
    try {
      const result = await onLogin({
        identifier: val,
        password,
        rememberMe,
        expectedRole: loginRole === 'All Accounts' ? null : loginRole,
      });
      if (!result?.ok) {
        setFormError(result?.error || 'Sign in failed.');
        return;
      }
      setSuccessMsg(`Signed in as ${result.user?.name || val}. Returning to HarvestHub...`);
      setTimeout(() => onNavigate('home'), 400);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!forgotEmail.trim()) nextErrors.forgotEmail = 'Email is required.';
    else if (!isValidEmail(forgotEmail)) nextErrors.forgotEmail = 'Enter a valid email address.';

    setErrors(nextErrors);
    setFormError('');
    setSuccessMsg('');
    if (Object.keys(nextErrors).length > 0) return;

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setSuccessMsg(
        `Password reset instructions have been prepared for ${forgotEmail.trim()}. Please check your registered inbox.`
      );
    }, 450);
  };

  return (
    <main className="auth-section">
      <div className="container">
        <div className="auth-shell auth-shell--narrow">
          <aside className="auth-aside">
            <span className="badge badge-green">HarvestHub Account Access</span>
            <h1 className="auth-aside__title">Welcome back to HarvestHub.</h1>
            <p className="auth-aside__desc">
              Sign in to manage produce listings, place retail or bulk orders, track group buying pools, or book agricultural services.
            </p>
            <ul className="auth-aside__list">
              <li className="auth-aside__item">
                <ShieldCheck size={18} color="#9ce0b5" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Role-based access for Farmers, Consumers/Buyers, Retailers/Wholesalers, and Service Providers.</span>
              </li>
              <li className="auth-aside__item">
                <Sprout size={18} color="#9ce0b5" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>From Farm to Market, Everything in One Place.</span>
              </li>
            </ul>
          </aside>

          <section className="auth-card">
            {viewMode === 'login' ? (
              <>
                <h2 className="auth-card__title">Sign In to Your Account</h2>
                <p className="auth-card__sub">
                  Enter your registered email or mobile number and password to continue.
                </p>

                <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
                  {formError && (
                    <div className="alert-banner alert-banner--error" role="alert" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                        <span>{formError}</span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onNavigate('register')}
                      >
                        Register Now
                      </button>
                    </div>
                  )}
                  {successMsg && (
                    <div className="alert-banner alert-banner--success" role="status">
                      <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label" htmlFor="login-role">Login As</label>
                    <select
                      id="login-role"
                      className="form-select input-rounded"
                      value={loginRole}
                      onChange={(e) => setLoginRole(e.target.value)}
                    >
                      {LOGIN_ROLES.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="login-email">Email or Mobile Number</label>
                    <div className="input-with-icon">
                      <Mail size={16} className="input-icon-left" />
                      <input
                        id="login-email"
                        type="text"
                        autoComplete="username"
                        className={`form-input input-rounded ${errors.identifier ? 'form-input--error' : ''}`}
                        placeholder="you@example.com or +91 98765 43210"
                        value={identifier}
                        onChange={(e) => {
                          setIdentifier(e.target.value);
                          if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: '' }));
                        }}
                        aria-invalid={Boolean(errors.identifier)}
                      />
                    </div>
                    {errors.identifier && (
                      <span className="field-error">
                        <AlertCircle size={13} /> {errors.identifier}
                      </span>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="login-password">Password</label>
                    <div className="input-with-icon input-with-icon--toggle">
                      <Lock size={16} className="input-icon-left" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        className={`form-input input-rounded ${errors.password ? 'form-input--error' : ''}`}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                        }}
                        aria-invalid={Boolean(errors.password)}
                      />
                      <button
                        type="button"
                        className="input-toggle-btn"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                    {errors.password && (
                      <span className="field-error">
                        <AlertCircle size={13} /> {errors.password}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', color: 'var(--ink-700)', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        style={{ accentColor: 'var(--green-600)', width: 16, height: 16 }}
                      />
                      Remember me
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('forgot');
                        setErrors({});
                        setFormError('');
                        setSuccessMsg('');
                        setForgotEmail(isValidEmail(identifier) ? identifier : '');
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--green-600)',
                        fontSize: '0.86rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={isLoading}
                    style={{ width: '100%', marginTop: '0.25rem' }}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 size={18} className="spin" />
                        Signing in...
                      </>
                    ) : (
                      'Login'
                    )}
                  </button>
                </form>

                <div style={{ marginTop: '1.35rem', paddingTop: '1.15rem', borderTop: '1px solid var(--border-soft)', textAlign: 'center', fontSize: '0.9rem', color: 'var(--ink-600)' }}>
                  New to HarvestHub?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--forest-900)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    Register an account
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ paddingLeft: 0, marginBottom: '0.5rem' }}
                  onClick={() => {
                    setViewMode('login');
                    setErrors({});
                    setFormError('');
                    setSuccessMsg('');
                  }}
                >
                  <ArrowLeft size={15} />
                  Back to Login
                </button>
                <h2 className="auth-card__title">Reset Your Password</h2>
                <p className="auth-card__sub">
                  Enter the email linked to your HarvestHub account to receive reset instructions.
                </p>

                <form className="auth-form" onSubmit={handleForgotSubmit} noValidate>
                  {successMsg && (
                    <div className="alert-banner alert-banner--success" role="status">
                      <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label" htmlFor="forgot-email">Email</label>
                    <div className="input-with-icon">
                      <Mail size={16} className="input-icon-left" />
                      <input
                        id="forgot-email"
                        type="email"
                        className={`form-input input-rounded ${errors.forgotEmail ? 'form-input--error' : ''}`}
                        placeholder="you@example.com"
                        value={forgotEmail}
                        onChange={(e) => {
                          setForgotEmail(e.target.value);
                          if (errors.forgotEmail) setErrors({});
                        }}
                      />
                    </div>
                    {errors.forgotEmail && (
                      <span className="field-error">
                        <AlertCircle size={13} /> {errors.forgotEmail}
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-forest btn-lg"
                    disabled={isLoading}
                    style={{ width: '100%' }}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 size={18} className="spin" />
                        Sending reset link...
                      </>
                    ) : (
                      'Send Reset Instructions'
                    )}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export function RegisterPage({ defaultAccountType = 'Consumer/Buyer', onRegister, onNavigate }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    location: '',
    accountType: ACCOUNT_TYPES.some((t) => t.id === defaultAccountType)
      ? defaultAccountType
      : 'Consumer/Buyer',
    // Farmer fields
    farmName: '',
    farmLocation: '',
    mainCrops: '',
    farmSize: '',
    verificationDocName: '',
    verificationDocSize: '',
    // Service Provider fields
    businessName: '',
    serviceCategories: [],
    serviceLocation: '',
    serviceDescription: '',
    equipmentOffered: '',
  });

  useEffect(() => {
    if (ACCOUNT_TYPES.some((t) => t.id === defaultAccountType)) {
      setForm((prev) => ({ ...prev, accountType: defaultAccountType }));
    }
  }, [defaultAccountType]);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const toggleServiceCategory = (categoryName) => {
    setForm((prev) => {
      const exists = prev.serviceCategories.includes(categoryName);
      const next = exists
        ? prev.serviceCategories.filter((c) => c !== categoryName)
        : [...prev.serviceCategories, categoryName];
      return { ...prev, serviceCategories: next };
    });
    if (errors.serviceCategories) {
      setErrors((prev) => ({ ...prev, serviceCategories: '' }));
    }
  };

  const handleDocUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    setForm((prev) => ({
      ...prev,
      verificationDocName: file.name,
      verificationDocSize: `${kb} KB`,
    }));
    if (errors.verificationDocName) {
      setErrors((prev) => ({ ...prev, verificationDocName: '' }));
    }
  };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required.';
    if (!form.email.trim()) e.email = 'Email is required.';
    else if (!isValidEmail(form.email)) e.email = 'Enter a valid email address.';

    if (!form.mobile.trim()) e.mobile = 'Mobile number is required.';
    else if (!isValidMobile(form.mobile)) e.mobile = 'Enter a valid 10–15 digit mobile number.';

    const allPwdRulesPass = PASSWORD_CHECKS.every((rule) => rule.test(form.password));
    if (!form.password) e.password = 'Password is required.';
    else if (!allPwdRulesPass) e.password = 'Password must meet all requirements below.';

    if (!form.confirmPassword) e.confirmPassword = 'Confirm your password.';
    else if (form.confirmPassword !== form.password) e.confirmPassword = 'Passwords do not match.';

    if (!form.location.trim()) e.location = 'Location is required.';

    if (!ACCOUNT_TYPES.some((t) => t.id === form.accountType)) {
      e.accountType = 'Select a valid HarvestHub account type.';
    }

    if (form.accountType === 'Farmer') {
      if (!form.farmName.trim()) e.farmName = 'Farm name is required.';
      if (!form.farmLocation.trim()) e.farmLocation = 'Farm location is required.';
      if (!form.mainCrops.trim()) e.mainCrops = 'Specify at least one main crop.';
      if (!form.farmSize.trim()) e.farmSize = 'Farm size is required.';
      if (!form.verificationDocName) e.verificationDocName = 'Upload a farm verification document.';
    }

    if (form.accountType === 'Agricultural Service Provider') {
      if (!form.businessName.trim()) e.businessName = 'Business name is required.';
      if (form.serviceCategories.length === 0) e.serviceCategories = 'Select at least one service category.';
      if (!form.serviceLocation.trim()) e.serviceLocation = 'Service location is required.';
      if (!form.serviceDescription.trim()) e.serviceDescription = 'Provide a short service description.';
      if (!form.equipmentOffered.trim()) e.equipmentOffered = 'List equipment or services offered.';
    }

    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    setFormError('');
    setSuccessMsg('');

    if (Object.keys(nextErrors).length > 0) {
      setFormError('Please review the highlighted fields before submitting.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await onRegister(form);
      if (!result?.ok) {
        setFormError(result?.error || 'Registration failed.');
        return;
      }
      setSuccessMsg(`Account created for ${form.fullName.trim()} (${form.accountType}). Redirecting...`);
      setTimeout(() => onNavigate('home'), 500);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="auth-section">
      <div className="container">
        <div className="auth-shell">
          <aside className="auth-aside">
            <span className="badge badge-green">Join HarvestHub</span>
            <h1 className="auth-aside__title">Create your agricultural marketplace account.</h1>
            <p className="auth-aside__desc">
              Choose the role that fits how you buy, sell, or support harvests on HarvestHub.
            </p>
            <ul className="auth-aside__list">
              <li className="auth-aside__item">
                <Sprout size={18} color="#9ce0b5" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Farmers:</strong> Publish harvests, list upcoming crops for pre-booking, and verify your farm profile.
                </div>
              </li>
              <li className="auth-aside__item">
                <ShoppingBag size={18} color="#9ce0b5" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Consumers &amp; Wholesalers:</strong> Shop farm-direct, join group buying pools, or request bulk quotations.
                </div>
              </li>
              <li className="auth-aside__item">
                <Tractor size={18} color="#9ce0b5" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Agricultural Service Providers:</strong> Offer tractor rentals, soil testing, irrigation repair, spraying, or transport.
                </div>
              </li>
            </ul>
          </aside>

          <section className="auth-card">
            <h2 className="auth-card__title">Create Account</h2>
            <p className="auth-card__sub">
              Complete the details below. Only public buyer, farmer, wholesale, and service provider accounts can be registered here.
            </p>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {formError && (
                <div className="alert-banner alert-banner--error" role="alert">
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{formError}</span>
                </div>
              )}
              {successMsg && (
                <div className="alert-banner alert-banner--success" role="status">
                  <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Account Type Selection */}
              <div className="form-group">
                <label className="form-label">Select Account Type</label>
                <div className="role-grid">
                  {ACCOUNT_TYPES.map((role) => {
                    const Icon = role.icon;
                    const selected = form.accountType === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        className={`role-option ${selected ? 'role-option--selected' : ''}`}
                        onClick={() => updateField('accountType', role.id)}
                        aria-pressed={selected}
                      >
                        <div className="role-option__icon">
                          <Icon size={17} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--forest-900)' }}>
                            {role.label}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--ink-600)', marginTop: 2 }}>
                            {role.hint}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {errors.accountType && (
                  <span className="field-error">
                    <AlertCircle size={13} /> {errors.accountType}
                  </span>
                )}
              </div>

              {/* Core Registration Fields */}
              <div className="auth-row-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-name">Full Name</label>
                  <div className="input-with-icon">
                    <User size={16} className="input-icon-left" />
                    <input
                      id="reg-name"
                      type="text"
                      className={`form-input input-rounded ${errors.fullName ? 'form-input--error' : ''}`}
                      placeholder="Enter your full name"
                      value={form.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                    />
                  </div>
                  {errors.fullName && (
                    <span className="field-error">
                      <AlertCircle size={13} /> {errors.fullName}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-email">Email</label>
                  <div className="input-with-icon">
                    <Mail size={16} className="input-icon-left" />
                    <input
                      id="reg-email"
                      type="email"
                      className={`form-input input-rounded ${errors.email ? 'form-input--error' : ''}`}
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                    />
                  </div>
                  {errors.email && (
                    <span className="field-error">
                      <AlertCircle size={13} /> {errors.email}
                    </span>
                  )}
                </div>
              </div>

              <div className="auth-row-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-mobile">Mobile Number</label>
                  <div className="input-with-icon">
                    <Phone size={16} className="input-icon-left" />
                    <input
                      id="reg-mobile"
                      type="tel"
                      className={`form-input input-rounded ${errors.mobile ? 'form-input--error' : ''}`}
                      placeholder="+91 98765 43210"
                      value={form.mobile}
                      onChange={(e) => updateField('mobile', e.target.value)}
                    />
                  </div>
                  {errors.mobile && (
                    <span className="field-error">
                      <AlertCircle size={13} /> {errors.mobile}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-location">Location</label>
                  <div className="input-with-icon">
                    <MapPin size={16} className="input-icon-left" />
                    <input
                      id="reg-location"
                      type="text"
                      className={`form-input input-rounded ${errors.location ? 'form-input--error' : ''}`}
                      placeholder="City, District, State"
                      value={form.location}
                      onChange={(e) => updateField('location', e.target.value)}
                    />
                  </div>
                  {errors.location && (
                    <span className="field-error">
                      <AlertCircle size={13} /> {errors.location}
                    </span>
                  )}
                </div>
              </div>

              <div className="auth-row-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-password">Password</label>
                  <div className="input-with-icon input-with-icon--toggle">
                    <Lock size={16} className="input-icon-left" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      className={`form-input input-rounded ${errors.password ? 'form-input--error' : ''}`}
                      placeholder="Create a strong password"
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                    />
                    <button
                      type="button"
                      className="input-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {errors.password && (
                    <span className="field-error">
                      <AlertCircle size={13} /> {errors.password}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
                  <div className="input-with-icon input-with-icon--toggle">
                    <Lock size={16} className="input-icon-left" />
                    <input
                      id="reg-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      className={`form-input input-rounded ${errors.confirmPassword ? 'form-input--error' : ''}`}
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      onChange={(e) => updateField('confirmPassword', e.target.value)}
                    />
                    <button
                      type="button"
                      className="input-toggle-btn"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <span className="field-error">
                      <AlertCircle size={13} /> {errors.confirmPassword}
                    </span>
                  )}
                </div>
              </div>

              {/* Password Requirements */}
              <div className="pwd-rules" aria-label="Password requirements">
                {PASSWORD_CHECKS.map((rule) => {
                  const met = rule.test(form.password);
                  return (
                    <div key={rule.id} className={`pwd-rule ${met ? 'pwd-rule--met' : ''}`}>
                      <CheckCircle2 size={14} color={met ? 'var(--green-600)' : 'var(--ink-400)'} />
                      <span>{rule.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Farmer-specific fields */}
              {form.accountType === 'Farmer' && (
                <div className="role-subpanel">
                  <div className="role-subpanel__head">
                    <h3 className="role-subpanel__title">Farmer Registration Details</h3>
                    <span className="badge badge-green">Farmer</span>
                  </div>

                  <div className="auth-row-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="farm-name">Farm Name</label>
                      <input
                        id="farm-name"
                        type="text"
                        className={`form-input input-rounded ${errors.farmName ? 'form-input--error' : ''}`}
                        placeholder="Farm or FPO name"
                        value={form.farmName}
                        onChange={(e) => updateField('farmName', e.target.value)}
                      />
                      {errors.farmName && (
                        <span className="field-error">
                          <AlertCircle size={13} /> {errors.farmName}
                        </span>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="farm-location">Farm Location</label>
                      <input
                        id="farm-location"
                        type="text"
                        className={`form-input input-rounded ${errors.farmLocation ? 'form-input--error' : ''}`}
                        placeholder="Village, Taluk, District"
                        value={form.farmLocation}
                        onChange={(e) => updateField('farmLocation', e.target.value)}
                      />
                      {errors.farmLocation && (
                        <span className="field-error">
                          <AlertCircle size={13} /> {errors.farmLocation}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="auth-row-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="farm-crops">Main Crops</label>
                      <input
                        id="farm-crops"
                        type="text"
                        className={`form-input input-rounded ${errors.mainCrops ? 'form-input--error' : ''}`}
                        placeholder="e.g., Tomatoes, Turmeric, Paddy"
                        value={form.mainCrops}
                        onChange={(e) => updateField('mainCrops', e.target.value)}
                      />
                      {errors.mainCrops && (
                        <span className="field-error">
                          <AlertCircle size={13} /> {errors.mainCrops}
                        </span>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="farm-size">Farm Size</label>
                      <input
                        id="farm-size"
                        type="text"
                        className={`form-input input-rounded ${errors.farmSize ? 'form-input--error' : ''}`}
                        placeholder="e.g., 12 acres"
                        value={form.farmSize}
                        onChange={(e) => updateField('farmSize', e.target.value)}
                      />
                      {errors.farmSize && (
                        <span className="field-error">
                          <AlertCircle size={13} /> {errors.farmSize}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="farm-doc">
                      Verification Document Upload (Land record, FPO certificate, or ID)
                    </label>
                    <label
                      htmlFor="farm-doc"
                      className={`upload-drop ${errors.verificationDocName ? 'form-input--error' : ''}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.86rem', color: 'var(--ink-700)' }}>
                        <Upload size={17} color="var(--green-600)" />
                        <span>
                          {form.verificationDocName
                            ? `${form.verificationDocName} (${form.verificationDocSize})`
                            : 'Choose PDF, JPG, or PNG verification document'}
                        </span>
                      </div>
                      <span className="badge badge-cream">Browse</span>
                    </label>
                    <input
                      id="farm-doc"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleDocUpload}
                      style={{ display: 'none' }}
                    />
                    {errors.verificationDocName && (
                      <span className="field-error">
                        <AlertCircle size={13} /> {errors.verificationDocName}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Service Provider-specific fields */}
              {form.accountType === 'Agricultural Service Provider' && (
                <div className="role-subpanel">
                  <div className="role-subpanel__head">
                    <h3 className="role-subpanel__title">Agricultural Service Provider Details</h3>
                    <span className="badge badge-green">Service Provider</span>
                  </div>

                  <div className="auth-row-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="sp-business">Business Name</label>
                      <input
                        id="sp-business"
                        type="text"
                        className={`form-input input-rounded ${errors.businessName ? 'form-input--error' : ''}`}
                        placeholder="Registered business or operator name"
                        value={form.businessName}
                        onChange={(e) => updateField('businessName', e.target.value)}
                      />
                      {errors.businessName && (
                        <span className="field-error">
                          <AlertCircle size={13} /> {errors.businessName}
                        </span>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="sp-location">Service Location / Coverage</label>
                      <input
                        id="sp-location"
                        type="text"
                        className={`form-input input-rounded ${errors.serviceLocation ? 'form-input--error' : ''}`}
                        placeholder="Districts or zones served"
                        value={form.serviceLocation}
                        onChange={(e) => updateField('serviceLocation', e.target.value)}
                      />
                      {errors.serviceLocation && (
                        <span className="field-error">
                          <AlertCircle size={13} /> {errors.serviceLocation}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Service Categories</label>
                    <div className="service-chips">
                      {SERVICE_CATEGORIES.map((srv) => {
                        const selected = form.serviceCategories.includes(srv.name);
                        return (
                          <button
                            key={srv.id}
                            type="button"
                            className={`service-chip ${selected ? 'service-chip--selected' : ''}`}
                            onClick={() => toggleServiceCategory(srv.name)}
                            aria-pressed={selected}
                          >
                            {srv.name}
                          </button>
                        );
                      })}
                    </div>
                    {errors.serviceCategories && (
                      <span className="field-error">
                        <AlertCircle size={13} /> {errors.serviceCategories}
                      </span>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="sp-equipment">Equipment or Services Offered</label>
                    <input
                      id="sp-equipment"
                      type="text"
                      className={`form-input input-rounded ${errors.equipmentOffered ? 'form-input--error' : ''}`}
                      placeholder="e.g., 55 HP Tractor + Rotavator, Soil NPK Lab Kit, Reefer Van"
                      value={form.equipmentOffered}
                      onChange={(e) => updateField('equipmentOffered', e.target.value)}
                    />
                    {errors.equipmentOffered && (
                      <span className="field-error">
                        <AlertCircle size={13} /> {errors.equipmentOffered}
                      </span>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="sp-desc">Description</label>
                    <textarea
                      id="sp-desc"
                      rows={2}
                      className={`form-textarea input-rounded ${errors.serviceDescription ? 'form-textarea--error' : ''}`}
                      placeholder="Briefly describe your experience, service rates, and availability..."
                      value={form.serviceDescription}
                      onChange={(e) => updateField('serviceDescription', e.target.value)}
                    />
                    {errors.serviceDescription && (
                      <span className="field-error">
                        <AlertCircle size={13} /> {errors.serviceDescription}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={isLoading}
                style={{ width: '100%', marginTop: '0.25rem' }}
              >
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="spin" />
                    Creating account...
                  </>
                ) : (
                  'Create HarvestHub Account'
                )}
              </button>
            </form>

            <div style={{ marginTop: '1.35rem', paddingTop: '1.15rem', borderTop: '1px solid var(--border-soft)', textAlign: 'center', fontSize: '0.9rem', color: 'var(--ink-600)' }}>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => onNavigate('login')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--forest-900)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                Login here
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
