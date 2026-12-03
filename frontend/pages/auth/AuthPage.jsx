import { useEffect, useState } from 'react';
import { Bike, GraduationCap, KeyRound, Phone, Store } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
const ROLES = [
  { id: 'student', label: 'Student', icon: GraduationCap },
  { id: 'cafe', label: 'Cafe Owner', icon: Store },
  { id: 'volunteer', label: 'Volunteer', icon: Bike },
];
export default function AuthPage() {
  const { signIn, quickSwitchRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [mode, setMode] = useState('signin'); // signin | signup
  const [authMethod, setAuthMethod] = useState('otp'); // otp | email
  const [phone, setPhone] = useState('9876543210');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  // Sign-up fields
  const [fullName, setFullName] = useState('');
  const [college, setCollege] = useState('IIT Campus North');
  const [hostel, setHostel] = useState('Aryabhatta Hostel');
  const [fssai, setFssai] = useState('');
  const [cafeName, setCafeName] = useState('');
  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);
  const navigateByRole = (targetRole) => {
    if (targetRole === 'cafe') navigate('/cafe/dashboard');
    else if (targetRole === 'volunteer') navigate('/volunteer/dashboard');
    else navigate('/student/home');
  };
  const handleSendOtp = () => {
    if (phone.replace(/\D/g, '').length < 10) {
      showToast('Enter a valid 10-digit mobile number', 'error');
      return;
    }
    setOtpSent(true);
    setResendTimer(30);
    showToast('OTP sent! Use demo code 1234', 'success');
  };
  const handleVerifyAndSubmit = (e) => {
    e.preventDefault();
    if (authMethod === 'otp') {
      if (!otpSent) {
        handleSendOtp();
        return;
      }
      if (otp.trim() !== '1234') {
        showToast('Invalid OTP. Use demo OTP 1234', 'error');
        return;
      }
    } else {
      if (!email.includes('@') || password.length < 4) {
        showToast('Enter a valid email and password (min 4 chars)', 'error');
        return;
      }
    }
    if (mode === 'signup') {
      if (!fullName.trim()) {
        showToast('Please enter your name', 'error');
        return;
      }
      if (role === 'cafe' && (!cafeName.trim() || !fssai.trim())) {
        showToast('Cafe name and FSSAI licence number are required', 'error');
        return;
      }
    }
    const profileOverrides = {};
    if (mode === 'signup') {
      profileOverrides.name = fullName.trim();
      profileOverrides.college = college;
      if (role === 'student') profileOverrides.hostel = hostel;
      if (role === 'cafe') {
        profileOverrides.cafeName = cafeName.trim();
        profileOverrides.fssai = fssai.trim();
      }
    }
    signIn({
      role,
      phone,
      email: email || undefined,
      profileOverrides,
    });
    showToast(`Welcome to CraveKart (${role})!`, 'success');
    navigateByRole(role);
  };
  const handleQuickDemo = (demoRole) => {
    quickSwitchRole(demoRole);
    showToast(`Signed in as demo ${demoRole}`, 'success');
    navigateByRole(demoRole);
  };
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg-page)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: 24 }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div className="ck-brand">
            <span className="ck-brand-badge">C</span>
            <span>CraveKart</span>
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--color-primary)',
              background: 'var(--color-primary-light)',
              padding: '4px 10px',
              borderRadius: 999,
            }}
          >
            Campus Edition
          </span>
        </div>
        <h1 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 800 }}>
          {mode === 'signin' ? 'Sign in to CraveKart' : 'Create your account'}
        </h1>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
          Choose your role and continue with phone OTP or email.
        </p>
        {/* Role Selector */}
        <div style={{ marginBottom: 18 }}>
          <div className="form-label" style={{ marginBottom: 6 }}>
            I AM A
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {ROLES.map((r) => {
              const Icon = r.icon;
              const active = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  style={{
                    padding: '10px 8px',
                    borderRadius: 10,
                    border: `1.5px solid ${active ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    background: active ? 'var(--color-primary-light)' : '#fff',
                    color: active ? 'var(--color-primary)' : 'var(--color-text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    fontWeight: 700,
                    fontSize: 12,
                  }}
                >
                  <Icon size={18} />
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        {/* Sign in / Sign up toggle */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: 'var(--color-bg-subtle)',
            borderRadius: 8,
            padding: 3,
            marginBottom: 16,
          }}
        >
          <button
            type="button"
            onClick={() => setMode('signin')}
            style={{
              padding: '8px',
              borderRadius: 6,
              fontWeight: 700,
              fontSize: 13,
              background: mode === 'signin' ? '#fff' : 'transparent',
              color: mode === 'signin' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
              boxShadow: mode === 'signin' ? 'var(--shadow-subtle)' : 'none',
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            style={{
              padding: '8px',
              borderRadius: 6,
              fontWeight: 700,
              fontSize: 13,
              background: mode === 'signup' ? '#fff' : 'transparent',
              color: mode === 'signup' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
              boxShadow: mode === 'signup' ? 'var(--shadow-subtle)' : 'none',
            }}
          >
            Sign Up
          </button>
        </div>
        <form onSubmit={handleVerifyAndSubmit}>
          {mode === 'signup' && (
            <>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  className="form-input"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">College / University *</label>
                <input
                  className="form-input"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                />
              </div>
              {role === 'student' && (
                <div className="form-group">
                  <label className="form-label">Hostel Details *</label>
                  <input
                    className="form-input"
                    placeholder="e.g. Aryabhatta Hostel, Room 314"
                    value={hostel}
                    onChange={(e) => setHostel(e.target.value)}
                  />
                </div>
              )}
              {role === 'cafe' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Cafe / Canteen Name *</label>
                    <input
                      className="form-input"
                      placeholder="e.g. Campus Maggi Point"
                      value={cafeName}
                      onChange={(e) => setCafeName(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">FSSAI Licence Number *</label>
                    <input
                      className="form-input"
                      placeholder="14-digit FSSAI number"
                      value={fssai}
                      onChange={(e) => setFssai(e.target.value)}
                    />
                  </div>
                </>
              )}
            </>
          )}
          {authMethod === 'otp' ? (
            <>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div
                    style={{
                      padding: '0 12px',
                      border: '1px solid var(--color-border-strong)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'center',
                      fontWeight: 700,
                      color: 'var(--color-text-secondary)',
                      background: 'var(--color-bg-subtle)',
                    }}
                  >
                    +91
                  </div>
                  <input
                    type="tel"
                    className="form-input"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
              {otpSent && (
                <div className="form-group animate-fade">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label">Enter 4-digit OTP (Demo: 1234)</label>
                    <button
                      type="button"
                      disabled={resendTimer > 0}
                      onClick={handleSendOtp}
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: resendTimer > 0 ? 'var(--color-text-muted)' : 'var(--color-primary)',
                      }}
                    >
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={4}
                    className="form-input"
                    placeholder="1234"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                  />
                </div>
              )}
              <button type="submit" className="btn btn-primary btn-lg btn-block">
                <Phone size={17} />
                <span>{otpSent ? 'Verify OTP & Continue' : 'Send OTP'}</span>
              </button>
            </>
          ) : (
            <>
              <div className="form-group">
                <label className="form-label">College Email</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="name@college.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label">Password</label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-primary)' }}
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block">
                <KeyRound size={17} />
                <span>Continue with Email</span>
              </button>
            </>
          )}
        </form>
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button
            type="button"
            className="btn-ghost"
            style={{ fontSize: 12, fontWeight: 700 }}
            onClick={() => setAuthMethod((m) => (m === 'otp' ? 'email' : 'otp'))}
          >
            {authMethod === 'otp'
              ? 'Use Email & Password instead'
              : 'Use Phone Number & OTP instead'}
          </button>
        </div>
        {/* Instant 1-Click Demo Login */}
        <div
          style={{
            marginTop: 20,
            paddingTop: 16,
            borderTop: '1px dashed var(--color-border)',
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--color-text-muted)',
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            QUICK 1-CLICK DEMO ACCESS
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleQuickDemo('student')}
            >
              Student
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleQuickDemo('cafe')}
            >
              Cafe Owner
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleQuickDemo('volunteer')}
            >
              Volunteer
            </button>
          </div>
        </div>
      </div>
      {/* Forgot Password Modal */}
      <Modal isOpen={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset Password">
        <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
          Enter your registered college email to receive a password reset link.
        </p>
        <div className="form-group">
          <input
            type="email"
            className="form-input"
            placeholder="you@college.ac.in"
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
          />
        </div>
        <button
          className="btn btn-primary btn-block"
          onClick={() => {
            showToast('Password reset link sent to your email', 'success');
            setForgotOpen(false);
          }}
        >
          Send Reset Link
        </button>
      </Modal>
    </div>
  );
}