import { useEffect, useState } from 'react';
import { Award, Copy, Gift, History, RefreshCw, Tag } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatTimeAgo } from '../../utils/formatters';

export default function HybeRewardsPage() {
  const {
    hybePoints,
    pointValueInr,
    hybeTransactions,
    completedOrdersCount,
    ordersUntilNextCoupon,
    coupons,
    rewardCatalog,
    redeemHybeReward,
    refreshLoyalty,
  } = useData();
  const { showToast } = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const [redeemingId, setRedeemingId] = useState(null);

  useEffect(() => {
    setRefreshing(true);
    refreshLoyalty().finally(() => setRefreshing(false));
  }, [refreshLoyalty]);

  const milestoneTarget = 10;
  const milestoneProgress =
    completedOrdersCount > 0 && completedOrdersCount % milestoneTarget === 0
      ? milestoneTarget
      : completedOrdersCount % milestoneTarget;
  const progressPct = Math.round((milestoneProgress / milestoneTarget) * 100);

  const handleRedeem = async (reward) => {
    setRedeemingId(reward.id);
    try {
      const res = await redeemHybeReward(reward);
      if (res.ok) {
        showToast(
          `Unlocked ${res.coupon?.code || 'reward'}! Added to your Coupon Wallet.`,
          'success'
        );
      } else {
        showToast(res.error || 'Could not redeem reward', 'error');
      }
    } finally {
      setRedeemingId(null);
    }
  };

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    showToast(`Copied coupon code ${code}`, 'success');
  };

  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 820 }}>
      {/* Hybe Points Balance Hero */}
      <div
        className="card"
        style={{
          padding: 22,
          marginBottom: 16,
          background: 'linear-gradient(135deg, #282C3F 0%, #3F4461 100%)',
          color: '#fff',
          border: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 700, textTransform: 'uppercase' }}>
              Hybe Points Balance
            </div>
            <div style={{ fontSize: 34, fontWeight: 900, marginTop: 4, color: '#FC8019' }}>
              {hybePoints} <span style={{ fontSize: 16, color: '#fff' }}>pts</span>
            </div>
            <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>
              Worth ₹{hybePoints * (pointValueInr || 1)} in checkout discounts • Earn 10% back as points
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: 'rgba(252, 128, 25, 0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Award size={30} color="#FC8019" />
            </div>
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                refreshLoyalty().finally(() => setRefreshing(false));
              }}
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'rgba(255,255,255,0.85)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <RefreshCw size={12} /> {refreshing ? 'Syncing...' : 'Sync Wallet'}
            </button>
          </div>
        </div>
      </div>

      {/* 10-Order Milestone Tracker */}
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <strong style={{ fontSize: 15 }}>10-Order Campus Milestone Tracker</strong>
          <span style={{ fontWeight: 800, color: 'var(--color-primary)', fontSize: 13 }}>
            {milestoneProgress} / {milestoneTarget} Orders ({completedOrdersCount} total)
          </span>
        </div>
        <div
          style={{
            height: 10,
            borderRadius: 999,
            background: 'var(--color-bg-subtle)',
            overflow: 'hidden',
            marginBottom: 8,
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              background: 'var(--color-primary)',
              borderRadius: 999,
              transition: 'width 0.3s ease',
            }}
          />
        </div>
        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          Complete {ordersUntilNextCoupon} more delivered order(s) to unlock a bonus ₹100 Hybe Meal Pass!
        </div>
      </div>

      {/* Redeem Rewards */}
      <section style={{ marginBottom: 20 }}>
        <div className="section-header">
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Gift size={18} color="var(--color-primary)" /> Redeem Rewards
          </h2>
        </div>
        {rewardCatalog.length === 0 ? (
          <div className="card" style={{ padding: 16, fontSize: 13, color: 'var(--color-text-secondary)' }}>
            {refreshing ? 'Loading rewards catalog...' : 'No rewards available right now.'}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: 12,
            }}
          >
            {rewardCatalog.map((rew) => {
              const canAfford = hybePoints >= rew.cost;
              const isRedeeming = redeemingId === rew.id;
              return (
                <div
                  key={rew.id}
                  className="card"
                  style={{
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <span
                      className="pill"
                      style={{
                        background: 'var(--color-primary-light)',
                        color: 'var(--color-primary)',
                        marginBottom: 8,
                      }}
                    >
                      {rew.cost} Hybe Points
                    </span>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>{rew.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                      {rew.description}
                    </div>
                  </div>
                  <button
                    className="btn btn-primary btn-sm btn-block"
                    disabled={!canAfford || isRedeeming}
                    onClick={() => handleRedeem(rew)}
                  >
                    {isRedeeming
                      ? 'Redeeming...'
                      : canAfford
                        ? `Redeem for ${rew.cost} pts`
                        : `Need ${rew.cost - hybePoints} more pts`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Coupon Wallet & Active Offers */}
      <section style={{ marginBottom: 20 }}>
        <div className="section-header">
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Tag size={18} color="var(--color-primary)" /> Coupon Wallet &amp; Offers ({coupons.length})
          </h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {coupons.map((c) => (
            <div
              key={c.code}
              className="card"
              style={{
                padding: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      background: 'var(--color-primary-light)',
                      color: 'var(--color-primary)',
                      fontWeight: 900,
                      fontSize: 12,
                      padding: '3px 9px',
                      borderRadius: 6,
                      border: '1px dashed var(--color-primary)',
                    }}
                  >
                    {c.code}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{c.expiry}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, marginTop: 6 }}>{c.title}</div>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                  {c.description}
                </div>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => copyCoupon(c.code)}
              >
                <Copy size={13} /> Copy
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Transaction History */}
      <section className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <History size={17} color="var(--color-text-secondary)" />
          <strong style={{ fontSize: 15 }}>Points Transaction History</strong>
        </div>
        {hybeTransactions.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
            No points transactions yet. Complete a delivered order to earn 10% back as Hybe Points!
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {hybeTransactions.map((tx) => (
              <div
                key={tx.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: 10,
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{tx.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                    {formatTimeAgo(tx.createdAt)}
                  </div>
                </div>
                <strong
                  style={{
                    fontSize: 14,
                    color: tx.points >= 0 ? 'var(--color-veg)' : 'var(--color-error)',
                  }}
                >
                  {tx.points >= 0 ? `+${tx.points}` : tx.points} pts
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
