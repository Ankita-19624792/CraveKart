import { useState } from 'react';
import {
  ArrowLeft,
  Bike,
  GraduationCap,
  KeyRound,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getRoleHomePath } from '../../routes/ProtectedRoute';
import { authApi } from '../../services/api';

export const PORTAL_CARDS = [
  {
    id: 'student',
    title: 'Student Login',
    badge: 'Campus Diner',
    path: '/login/student',
    icon: GraduationCap,
    accent: '#FC8019',
    accentSoft: '#FFF3E8',
    tagline: 'Order from campus cafes, track live delivery & earn Hybe Points.',
    defaultEmail: 'aarav.sharma@iitcampus.ac.in',
    defaultPhone: '9876543210',
  },
  {
    id: 'admin',
    title: 'Admin Login',
    badge: 'Campus Ops',
    path: '/login/admin',
    icon: ShieldCheck,
    accent: '#1E293B',
    accentSoft: '#F1F5F9',
    tagline: 'Monitor total orders, live orders, active volunteers & top cafes.',
    defaultEmail: 'admin@cravekart.campus.in',
    defaultPhone: '9900112233',
  },
  {
    id: 'volunteer',
    title: 'Volunteer Login',
    badge: 'Delivery Partner',
    path: '/login/volunteer',
    icon: Bike,
    accent: '#1BA672',
    accentSoft: '#E8F8F1',
    tagline: 'View assigned orders, pickup & drop points, and live campus route map.',
    defaultEmail: 'kabir.vol@iitcampus.ac.in',
    defaultPhone: '9811223344',
  },
  {
    id: 'cafe',
    title: 'Cafe Owner Login',
    badge: 'Kitchen Partner',
    path: '/login/cafe',
    icon: Store,
    accent: '#D97706',
    accentSoft: '#FEF3C7',
    tagline: 'Manage current orders, past history, monthly volume & student ratings.',
    defaultEmail: 'biryaniblues@iitcampus.ac.in',
    defaultPhone: '9820011223',
  },
];

export default function RoleLoginLayout({
  role,
  title,
  subtitle,
  badge,
  accent,
  accentSoft,
  icon: RoleIcon,
  allowSignup = true,
  highlights = [],
}) {
  const { signIn, quickSwitchRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const isDev = import.meta.env.DEV;
  const portal = PORTAL_CARDS.find((p) => p.id === role) || PORTAL_CARDS[0];
  const [mode, setMode] = useState('signin'); // signin | signup
  const [email, setEmail] = useState(isDev ? portal.defaultEmail : '');
  const [password, setPassword] = useState(isDev ? 'Pass@1234' : '');
  const [phone, setPhone] = useState(isDev ? portal.defaultPhone : '');
  const [volunteerCode, setVolunteerCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  // Role-specific sign-up / selection fields
  const [fullName, setFullName] = useState('');
  const [college, setCollege] = useState('IIT Campus North');
  const [hostel, setHostel] = useState('Aryabhatta Hostel');
  const [vehicle, setVehicle] = useState('Campus Cycle');
  const [cafeName, setCafeName] = useState('');
  const [fssai, setFssai] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.includes('@') || !password || (mode === 'signup' && password.length < 8)) {
      showToast(
        mode === 'signup'
          ? 'Enter a valid email and password (min 8 chars)'
          : 'Enter your registered email and password',
        'error'
      );
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        showToast('Please enter your full name', 'error');
        return;
      }
      if (role === 'volunteer' && !volunteerCode.trim()) {
        showToast('Volunteer invite code from Campus Admin is required', 'error');
        return;
      }
      if (role === 'cafe' && (!cafeName.trim() || !fssai.trim())) {
        showToast('Cafe name and FSSAI licence number are required', 'error');
        return;
      }
    }

    setSubmitting(true);
    try {
      const apiRole = role === 'cafe' ? 'cafe_owner' : role;
      const payload =
        mode === 'signup'
          ? {
              name: fullName.trim(),
              email: email.trim().toLowerCase(),
              password,
              phone: phone.trim(),
              college: college.trim(),
              hostel: role === 'student' ? hostel.trim() : '',
              vehicle: role === 'volunteer' ? vehicle : undefined,
              volunteerCode: role === 'volunteer' ? volunteerCode.trim() : undefined,
              role: apiRole,
              ...(role === 'cafe'
                ? {
                    cafeProfile: {
                      name: cafeName.trim(),
                      fssai: fssai.trim(),
                      phone: phone.trim(),
                    },
                  }
                : {}),
            }
          : {
              email: email.trim().toLowerCase(),
              password,
              expectedRole: apiRole,
            };

      const data =
        mode === 'signup' ? await authApi.register(payload) : await authApi.login(payload);

      if (!data.token || !data.user) {
        throw new Error('The server did not return a valid login session.');
      }

      const loggedUser = signIn({
        authenticatedUser: data.user,
        authToken: data.token,
      });

      showToast(
        mode === 'signup'
          ? `Account created! Welcome to CraveKart (${portal.title.replace(' Login', '')})`
          : `Signed in as ${loggedUser.name}`,
        'success'
      );
      navigate(getRoleHomePath(loggedUser.role));
    } catch (error) {
      showToast(error.message || 'Authentication failed. Check backend server.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async () => {
    setSubmitting(true);
    try {
      const loggedUser = await quickSwitchRole(role);
      showToast(`Signed in via backend as ${loggedUser.name}`, 'success');
      navigate(getRoleHomePath(loggedUser.role));
    } catch (error) {
      showToast(error.message || 'Could not sign in with demo account.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const otherPortals = PORTAL_CARDS.filter((p) => p.id !== role);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg-page)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 460, overflow: 'hidden' }}>
        {/* Role-Colored Header Strip */}
        <div style={{ background: accent, color: '#fff', padding: '18px 22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Link
              to="/auth"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 700,
                color: 'rgba(255,255,255,0.9)',
                background: 'rgba(255,255,255,0.16)',
                padding: '5px 10px',
                borderRadius: 999,
              }}
            >
              <ArrowLeft size={14} /> All 4 Logins
            </Link>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                background: 'rgba(255,255,255,0.2)',
                padding: '4px 10px',
                borderRadius: 999,
                letterSpacing: '0.03em',
              }}
            >
              {badge}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 12,
                background: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <RoleIcon size={24} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>{title}</h1>
              <p style={{ margin: '2px 0 0', fontSize: 12, opacity: 0.92 }}>{subtitle}</p>
            </div>
          </div>

          {highlights.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
              {highlights.map((h) => (
                <span
                  key={h}
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: 'rgba(255,255,255,0.16)',
                    padding: '3px 9px',
                    borderRadius: 999,
                  }}
                >
                  {h}
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ padding: 22 }}>
          {allowSignup && (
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
                Register
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit}>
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
                  <label className="form-label">Phone Number</label>
                  <input
                    type="tel"
                    className="form-input"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">College / Campus *</label>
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
                {role === 'volunteer' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Delivery Mode *</label>
                      <select
                        className="form-select"
                        value={vehicle}
                        onChange={(e) => setVehicle(e.target.value)}
                      >
                        <option value="Campus Cycle">Campus Cycle</option>
                        <option value="Electric Scooter">Electric Scooter</option>
                        <option value="Walking Express">Walking Express</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Admin Volunteer Invite Code *</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Enter invite code from Campus Admin"
                        value={volunteerCode}
                        onChange={(e) => setVolunteerCode(e.target.value)}
                      />
                    </div>
                  </>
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

            <div className="form-group">
              <label className="form-label">
                {role === 'admin' ? 'Admin Email' : role === 'cafe' ? 'Cafe Partner Email' : 'Campus Email'}
              </label>
              <input
                type="email"
                className="form-input"
                placeholder={isDev ? portal.defaultEmail : 'name@campus.ac.in'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label">
                  Password {mode === 'signup' ? '(min 8 chars)' : ''}
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  style={{ fontSize: 12, fontWeight: 700, color: accent }}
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

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-lg btn-block"
              style={{ background: accent, color: '#fff' }}
            >
              <KeyRound size={17} />
              <span>
                {submitting
                  ? 'Connecting to Server...'
                  : mode === 'signup'
                    ? `Register ${portal.title.replace(' Login', '')}`
                    : `Sign In to ${portal.title.replace(' Login', '')}`}
              </span>
            </button>
          </form>

          {/* 1-Click Instant Backend Demo Access (Development Only) */}
          {isDev && (
            <div
              style={{
                marginTop: 16,
                padding: 12,
                borderRadius: 10,
                background: accentSoft,
                border: `1px dashed ${accent}`,
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, color: accent, marginBottom: 4 }}>
                INSTANT BACKEND DEMO ACCESS (DEV ONLY)
              </div>
              <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
                Seeded account: <code>{portal.defaultEmail}</code>
              </div>
              <button
                type="button"
                disabled={submitting}
                className="btn btn-sm btn-block"
                style={{ background: '#fff', color: accent, border: `1px solid ${accent}` }}
                onClick={handleQuickDemo}
              >
                <RoleIcon size={15} />
                <span>Enter Demo {portal.title.replace(' Login', '')} Dashboard</span>
              </button>
            </div>
          )}

          {/* Switch to the other 3 login pages */}
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--color-border)' }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--color-text-muted)',
                textAlign: 'center',
                marginBottom: 8,
              }}
            >
              SWITCH TO ANOTHER LOGIN PAGE
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {otherPortals.map((other) => {
                const OtherIcon = other.icon;
                return (
                  <button
                    key={other.id}
                    type="button"
                    onClick={() => navigate(other.path)}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: 11, padding: '7px 6px' }}
                  >
                    <OtherIcon size={13} color={other.accent} />
                    <span>{other.title.replace(' Login', '')}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <Modal isOpen={forgotOpen} onClose={() => setForgotOpen(false)} title="Password Reset">
        <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
          Self-service reset emails are not enabled in this build. Please contact your Campus Admin to reset your password.
        </p>
        <div className="form-group">
          <input
            type="email"
            className="form-input"
            placeholder="name@campus.ac.in"
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
          />
        </div>
        <button
          className="btn btn-primary btn-block"
          onClick={() => {
            showToast('Password reset requires Campus Admin assistance in this build.', 'info');
            setForgotOpen(false);
          }}
        >
          Acknowledge
        </button>
      </Modal>
    </div>
  );
}
