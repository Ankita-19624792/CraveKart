import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getRoleHomePath } from '../../routes/ProtectedRoute';
import { PORTAL_CARDS } from './RoleLoginLayout';

export default function AuthPage() {
  const { quickSwitchRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState(null);

  const handleQuickDemo = async (e, role, label) => {
    e.stopPropagation();
    setLoadingRole(role);
    try {
      await quickSwitchRole(role);
      showToast(`Signed in as demo ${label}`, 'success');
      navigate(getRoleHomePath(role));
    } catch (error) {
      showToast(error.message || 'Could not reach backend server.', 'error');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg-page)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div style={{ width: '100%', maxWidth: 880 }}>
        {/* Brand Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 22,
          }}
        >
          <div className="ck-brand" style={{ fontSize: 22 }}>
            <span className="ck-brand-badge" style={{ width: 38, height: 38, fontSize: 18 }}>
              C
            </span>
            <span>CraveKart</span>
          </div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--color-primary)',
              background: 'var(--color-primary-light)',
              padding: '6px 14px',
              borderRadius: 999,
            }}
          >
            4 Role Login Portals • MongoDB Connected
          </span>
        </div>

        <div className="card" style={{ padding: 24, marginBottom: 16 }}>
          <h1 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 900 }}>
            Choose Your Login Portal
          </h1>
          <p style={{ margin: '0 0 22px', fontSize: 14, color: 'var(--color-text-secondary)' }}>
            Select your account type below to open its dedicated login page and role-specific dashboard.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 14,
            }}
          >
            {PORTAL_CARDS.map((portal) => {
              const Icon = portal.icon;
              const isBusy = loadingRole === portal.id;
              return (
                <div
                  key={portal.id}
                  onClick={() => navigate(portal.path)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') navigate(portal.path);
                  }}
                  className="card"
                  style={{
                    padding: 18,
                    cursor: 'pointer',
                    border: '1.5px solid var(--color-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 12,
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          background: portal.accentSoft,
                          color: portal.accent,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={22} />
                      </div>
                      <span
                        className="pill"
                        style={{
                          background: portal.accentSoft,
                          color: portal.accent,
                          fontWeight: 800,
                        }}
                      >
                        {portal.badge}
                      </span>
                    </div>
                    <h2 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 800 }}>
                      {portal.title}
                    </h2>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13,
                        color: 'var(--color-text-secondary)',
                        lineHeight: 1.45,
                      }}
                    >
                      {portal.tagline}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(portal.path);
                      }}
                      className="btn btn-sm"
                      style={{
                        flex: 1,
                        background: portal.accent,
                        color: '#fff',
                      }}
                    >
                      <span>Open Login</span>
                      <ArrowRight size={14} />
                    </button>
                    {import.meta.env.DEV && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) =>
                          handleQuickDemo(e, portal.id, portal.title.replace(' Login', ''))
                        }
                        className="btn btn-secondary btn-sm"
                        title={`Instant 1-click demo ${portal.id} login`}
                      >
                        {isBusy ? '...' : 'Demo'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
