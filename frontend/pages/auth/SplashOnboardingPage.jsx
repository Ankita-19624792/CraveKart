import { useState } from 'react';
import { ArrowRight, Bike, Sparkles, Store, UtensilsCrossed } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
const SLIDES = [
  {
    icon: UtensilsCrossed,
    title: 'Hostel Cravings, Delivered Fast',
    desc: 'Order freshly cooked meals from your campus canteens and cafes straight to your hostel room or library gate.',
    accent: '#FC8019',
  },
  {
    icon: Sparkles,
    title: 'Earn Hybe Points Every Order',
    desc: 'Collect Hybe Points on every meal and verified photo review. Unlock instant discounts and free hostel deliveries.',
    accent: '#1BA672',
  },
  {
    icon: Bike,
    title: 'Built for Campus & Volunteers',
    desc: 'Students, Cafe Owners, and Student Volunteers connect in one seamless ordering loop across your college.',
    accent: '#282C3F',
  },
];
export default function SplashOnboardingPage() {
  const [step, setStep] = useState(0);
  const { completeOnboarding, quickSwitchRole } = useAuth();
  const navigate = useNavigate();
  const slide = SLIDES[step];
  const Icon = slide.icon;
  const handleFinish = () => {
    completeOnboarding();
    navigate('/auth');
  };
  const handleQuickDemo = (role) => {
    quickSwitchRole(role);
    navigate(
      role === 'cafe'
        ? '/cafe/dashboard'
        : role === 'volunteer'
          ? '/volunteer/dashboard'
          : '/student/home'
    );
  };
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 32,
          }}
        >
          <div className="ck-brand">
            <span className="ck-brand-badge">C</span>
            <span>CraveKart</span>
          </div>
          <button
            onClick={handleFinish}
            style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-secondary)' }}
          >
            Skip
          </button>
        </div>
        { /* Slide Card */ }
        <div
          className="card"
          style={{
            padding: '36px 24px',
            textAlign: 'center',
            background: 'var(--color-bg-subtle)',
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: 24,
              background: slide.accent,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
              boxShadow: 'var(--shadow-floating)',
            }}
          >
            <Icon size={40} />
          </div>
          <h1 style={{ margin: '0 0 10px', fontSize: 22, fontWeight: 800 }}>{slide.title}</h1>
          <p
            style={{
              margin: 0,
              fontSize: 14,
              color: 'var(--color-text-secondary)',
              lineHeight: 1.55,
            }}
          >
            {slide.desc}
          </p>
          {/* Dots */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
            {SLIDES.map((_, i) => (
              <button
                key={i}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setStep(i)}
                style={{
                  width: i === step ? 24 : 8,
                  height: 8,
                  borderRadius: 999,
                  background: i === step ? 'var(--color-primary)' : 'var(--color-border-strong)',
                  transition: 'all 0.2s ease',
                }}
              />
            ))}
          </div>
        </div>
        {step < SLIDES.length - 1 ? (
          <button
            className="btn btn-primary btn-lg btn-block"
            onClick={() => setStep((s) => s + 1)}
          >
            <span>Next</span>
            <ArrowRight size={18} />
          </button>
        ) : (
          <button className="btn btn-primary btn-lg btn-block" onClick={handleFinish}>
            <span>Get Started</span>
            <ArrowRight size={18} />
          </button>
        )}
        {/* Instant P0 role demo strip */}
        <div style={{ marginTop: 28, textAlign: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 10 }}>
            INSTANT DEMO LOGIN
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => handleQuickDemo('student')}>
              Student
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => handleQuickDemo('cafe')}>
              <Store size={13} /> Cafe
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => handleQuickDemo('volunteer')}>
              <Bike size={13} /> Volunteer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}