import { useLocation, useNavigate } from 'react-router-dom';
import './Common.css';
export default function Sidebar({ items = [], title = 'Dashboard' }) {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="ck-sidebar hide-mobile" aria-label={title}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            color: 'var(--color-text-muted)',
            padding: '4px 14px 8px',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              className={`ck-sidebar-item ${active ? 'ck-sidebar-item--active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <Icon size={18} />
              <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>
              {item.badge > 0 && (
                <span
                  style={{
                    background: 'var(--color-primary)',
                    color: '#fff',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '2px 7px',
                  }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </aside>
      {/* Mobile Bottom Nav for Dashboard */}
      <nav className="ck-bottom-nav show-mobile-only" aria-label={title}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              className={`ck-bottom-nav__item ${active ? 'ck-bottom-nav__item--active' : ''}`}
              onClick={() => navigate(item.path)}
              style={{ position: 'relative' }}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: '24%',
                    background: 'var(--color-primary)',
                    color: '#fff',
                    borderRadius: 999,
                    fontSize: 10,
                    fontWeight: 800,
                    padding: '1px 5px',
                  }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}