import { useEffect, useMemo, useState } from 'react';
import { Award, MessageCircle, Plus, Send, Star, Trophy, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import FoodImage from '../../components/common/FoodImage';
import RatingChip from '../../components/food/RatingChip';
import VegMark from '../../components/food/VegMark';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { COLLEGE_CHAT_ROOMS } from '../../services/mockData';
import { getSocket } from '../../services/socket';
import { formatCurrency, formatTimeAgo } from '../../utils/formatters';

export default function CommunityPage() {
  const { cafes, reviews, communityMessages, loadCommunityMessages, sendCommunityMessage } = useData();
  const { user, token } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState('chat'); // chat | rankings | reviews
  const [roomId, setRoomId] = useState(COLLEGE_CHAT_ROOMS[0].id);
  const [msgInput, setMsgInput] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (tab !== 'chat' || !roomId || !token) return undefined;

    let active = true;
    const syncRoom = () => {
      const socket = getSocket();
      if (socket?.connected) {
        socket.emit('join:community', { roomId });
      }
      setLoadingChat(true);
      loadCommunityMessages(roomId)
        .catch((err) => {
          if (active) showToast(err.message || 'Could not load room messages', 'error');
        })
        .finally(() => {
          if (active) setLoadingChat(false);
        });
    };

    syncRoom();
    const socket = getSocket();
    socket?.on('connect', syncRoom);

    return () => {
      active = false;
      socket?.off('connect', syncRoom);
      if (socket?.connected) {
        socket.emit('leave:community', { roomId });
      }
    };
  }, [tab, roomId, token, loadCommunityMessages, showToast]);

  const roomMessages = useMemo(
    () => communityMessages.filter((m) => m.roomId === roomId),
    [communityMessages, roomId]
  );
  const rankedCafes = useMemo(
    () => [...cafes].sort((a, b) => b.rating - a.rating),
    [cafes]
  );
  const topDishes = useMemo(() => {
    const items = [];
    cafes.forEach((cafe) => {
      cafe.menu.forEach((item) => {
        if (item.isBestseller || (item.rating || 0) >= 4.5) {
          items.push({ cafe, item });
        }
      });
    });
    return items.sort((a, b) => (b.item.rating || 4) - (a.item.rating || 4)).slice(0, 8);
  }, [cafes]);

  const handleSendMsg = async (e) => {
    e.preventDefault();
    const clean = msgInput.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      await sendCommunityMessage(roomId, clean);
      setMsgInput('');
    } catch (err) {
      showToast(err.message || 'Could not send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 880 }}>
      <div style={{ marginBottom: 14 }}>
        <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={20} color="var(--color-primary)" /> Campus Food Community
        </h1>
        <p className="section-subtitle">
          {user?.college || 'IIT Campus North'} • Hostel chat rooms, top rankings &amp; verified food reviews
        </p>
      </div>
      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid var(--color-border)',
          marginBottom: 16,
          overflowX: 'auto',
        }}
      >
        {[
          { id: 'chat', label: 'College Chat Rooms', icon: MessageCircle },
          { id: 'rankings', label: 'Top Cafes & Dishes', icon: Trophy },
          { id: 'reviews', label: `Reviews Feed (${reviews.length})`, icon: Star },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 14px',
                fontWeight: 800,
                fontSize: 13,
                flexShrink: 0,
                borderBottom: active
                  ? '2.5px solid var(--color-primary)'
                  : '2.5px solid transparent',
                color: active ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              }}
            >
              <Icon size={15} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
      {/* Tab 1: College-wise Chat Rooms */}
      {tab === 'chat' && (
        <div>
          <div className="no-scrollbar" style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 14 }}>
            {COLLEGE_CHAT_ROOMS.map((room) => (
              <button
                key={room.id}
                type="button"
                className={`ck-chip ${roomId === room.id ? 'ck-chip--active' : ''}`}
                onClick={() => setRoomId(room.id)}
              >
                <span>{room.name}</span>
                <span style={{ fontSize: 10, opacity: 0.75 }}>({room.members})</span>
              </button>
            ))}
          </div>
          <div className="card" style={{ padding: 16 }}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                maxHeight: 360,
                overflowY: 'auto',
                marginBottom: 14,
              }}
            >
              {loadingChat && roomMessages.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  Loading room messages...
                </p>
              ) : roomMessages.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  No messages in this room yet. Start the campus food conversation!
                </p>
              ) : (
                roomMessages.map((m) => {
                  const isMe = m.userId ? m.userId === user?.id : m.author === user?.name;
                  return (
                    <div
                      key={m.id}
                      style={{
                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                        maxWidth: '82%',
                        padding: '10px 14px',
                        borderRadius: 12,
                        background: isMe ? 'var(--color-primary-light)' : 'var(--color-bg-subtle)',
                        border: '1px solid var(--color-border)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                        <strong style={{ fontSize: 12, color: 'var(--color-primary)' }}>
                          {m.author}
                        </strong>
                        <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                          {m.hostel} • {formatTimeAgo(m.createdAt)}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--color-text-primary)' }}>{m.text}</div>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={handleSendMsg} style={{ display: 'flex', gap: 8 }}>
              <input
                className="form-input"
                maxLength={500}
                placeholder="Share a craving, deal, or hostel food review..."
                value={msgInput}
                onChange={(e) => setMsgInput(e.target.value)}
                disabled={sending}
              />
              <button type="submit" className="btn btn-primary" disabled={sending || !msgInput.trim()}>
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Tab 2: Top Restaurant Rankings & Top Food Recommendations */}
      {tab === 'rankings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card" style={{ padding: 16 }}>
            <div className="section-header">
              <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
               <Trophy size={17} color="var(--color-primary)" /> Top Campus Cafe Rankings
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {rankedCafes.map((cafe, idx) => (
                <div
                  key={cafe.id}
                  onClick={() => navigate(`/student/restaurant/${cafe.id}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--color-bg-subtle)',
                    cursor: 'pointer',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: idx < 3 ? 'var(--color-primary)' : 'var(--color-border-strong)',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: 13,
                        flexShrink: 0,
                      }}
                    >
                      #{idx + 1}
                    </span>
                    <FoodImage
                      src={cafe.image}
                      alt={cafe.name}
                      style={{ width: 46, height: 46, borderRadius: 8, flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: 14 }}>{cafe.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                        {cafe.cuisines.join(', ')} • {cafe.deliveryTime} mins
                      </div>
                    </div>
                  </div>
                  <RatingChip rating={cafe.rating} count={cafe.ratingCount} compact />
                </div>
              ))}
            </div>
          </section>
          <section className="card" style={{ padding: 16 }}>
            <div className="section-header">
              <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Award size={17} color="var(--color-veg)" /> Top Food Recommendations
              </h2>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                gap: 12,
              }}
            >
              {topDishes.map(({ cafe, item }) => (
                <div
                  key={`${cafe.id}_${item.id}`}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', gap: 10 }}>
                    <FoodImage
                      src={item.image}
                      alt={item.name}
                      style={{ width: 64, height: 64, borderRadius: 8, flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <VegMark isVeg={item.isVeg} size={13} />
                        <strong style={{ fontSize: 13 }}>{item.name}</strong>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                        {cafe.name}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800, marginTop: 4 }}>
                        {formatCurrency(item.price)} • ★ {item.rating}
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm btn-block"
                    style={{ color: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
                    onClick={() => {
                      const res = addItem(cafe, item);
                      if (res?.added) {
                        showToast(`Added ${item.name} from ${cafe.name} to cart`, 'success');
                      }
                    }}
                  >
                    <Plus size={14} /> Add to Cart
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
      {/* Tab 3: Community Reviews Feed */}
      {tab === 'reviews' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reviews.map((rev) => {
            const cafe = cafes.find((c) => c.id === rev.cafeId);
            return (
              <div key={rev.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>{rev.author}</strong>
                    <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginLeft: 6 }}>
                      • {rev.hostel}
                    </span>
                    <div
                      onClick={() => cafe && navigate(`/student/restaurant/${cafe.id}`)}
                      style={{ fontSize: 12, color: 'var(--color-primary)', fontWeight: 700, marginTop: 2, cursor: 'pointer' }}
                    >
                      Ordered from {cafe?.name || 'Campus Cafe'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      className="pill"
                      style={{
                        background:
                          rev.verificationStatus === 'verified'
                            ? 'var(--color-veg-bg)'
                            : 'var(--color-bg-subtle)',
                        color:
                          rev.verificationStatus === 'verified'
                            ? 'var(--color-veg)'
                            : 'var(--color-text-secondary)',
                        fontSize: 11,
                      }}
                    >
                      {rev.verificationStatus === 'verified' ? '✓ Verified' : 'Unverified'}
                    </span>
                    <RatingChip rating={rev.foodRating} compact />
                  </div>
                </div>
                <p style={{ margin: '10px 0 8px', fontSize: 13 }}>{rev.text}</p>
                {rev.photoUrl && (
                  <FoodImage
                    src={rev.photoUrl}
                    alt="Student meal"
                    style={{ width: 120, height: 86, borderRadius: 8, marginBottom: 8 }}
                  />
                )}
                {rev.ownerReply && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'var(--color-bg-subtle)',
                      fontSize: 12,
                      color: 'var(--color-text-secondary)',
                      marginBottom: 6,
                    }}
                  >
                    <strong style={{ color: 'var(--color-text-primary)' }}>Cafe Reply:</strong>{' '}
                    {rev.ownerReply}
                  </div>
                )}
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                  {formatTimeAgo(rev.createdAt)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}