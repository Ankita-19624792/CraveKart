import { Bike, Compass, MapPin, Navigation } from 'lucide-react';

const CAFE_COORDS = {
  'cafe-1': { x: 110, y: 80, zone: 'Dewsis Cafe' },
  'cafe-2': { x: 210, y: 120, zone: 'Cafe-96' },
  'cafe-3': { x: 150, y: 195, zone: "Auntie's Kitchen" },
  'cafe-4': { x: 280, y: 75, zone: 'Yamuna Canteen' },
  'cafe-5': { x: 460, y: 70, zone: 'Sports Complex' },
  'cafe-6': { x: 355, y: 170, zone: 'KNGH Zone' },
  'cafe-7': { x: 320, y: 125, zone: 'Library Courtyard' },
  'cafe-8': { x: 90, y: 240, zone: 'Campus Gate 1' },
};

const DROP_COORDS = {
  'Aryabhatta Hostel': { x: 520, y: 135 },
  'IH-B': { x: 495, y: 215 },
  'Gargi Hostel': { x: 410, y: 245 },
  DJGH: { x: 545, y: 85 },
  'Ramanujan Block': { x: 455, y: 155 },
  'Central Library': { x: 320, y: 125 },
  'Faculty Quarters': { x: 550, y: 245 },
};

function getDropCoord(hostelName = '') {
  const match = Object.keys(DROP_COORDS).find((k) =>
    hostelName.toLowerCase().includes(k.toLowerCase())
  );
  return DROP_COORDS[match] || { x: 500, y: 190 };
}

function getProgressByStatus(status) {
  if (status === 'picked_up') return 0.35;
  if (status === 'on_the_way') return 0.72;
  if (status === 'delivered') return 1;
  return 0.08;
}

export default function CampusRouteMap({ order, distanceLabel = '0.4 km' }) {
  if (!order) return null;

  const pickup = CAFE_COORDS[order.cafeId] || { x: 140, y: 110, zone: order.cafeLocation || 'Cafe' };
  const drop = getDropCoord(order.address?.hostel || '');
  const midX = Math.round((pickup.x + drop.x) / 2);
  const midY = Math.round(Math.min(pickup.y, drop.y) - 35);
  const pathD = `M ${pickup.x} ${pickup.y} Q ${midX} ${Math.max(24, midY)} ${drop.x} ${drop.y}`;

  const t = getProgressByStatus(order.status);
  const ctrlY = Math.max(24, midY);
  const riderX = Math.round(
    (1 - t) * (1 - t) * pickup.x + 2 * (1 - t) * t * midX + t * t * drop.x
  );
  const riderY = Math.round(
    (1 - t) * (1 - t) * pickup.y + 2 * (1 - t) * t * ctrlY + t * t * drop.y
  );

  const etaMins =
    order.status === 'delivered'
      ? 'Arrived'
      : order.status === 'on_the_way'
        ? '2-3 mins'
        : order.status === 'picked_up'
          ? '4-5 mins'
          : '6-8 mins';

  return (
    <div
      style={{
        borderRadius: 12,
        border: '1px solid var(--color-border)',
        overflow: 'hidden',
        background: '#F4F7FA',
      }}
    >
      {/* Map Top Info Strip */}
      <div
        style={{
          padding: '10px 14px',
          background: '#1E293B',
          color: '#fff',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
          <Compass size={15} color="#FC8019" />
          <span>Campus Delivery Route Map</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span>
            Distance: <strong>{distanceLabel}</strong>
          </span>
          <span
            className="pill"
            style={{ background: 'rgba(27, 166, 114, 0.25)', color: '#4ADE80' }}
          >
            ETA: {etaMins}
          </span>
        </div>
      </div>

      {/* Interactive SVG Campus Map */}
      <div style={{ padding: 10 }}>
        <svg
          viewBox="0 0 640 280"
          style={{
            width: '100%',
            height: 'auto',
            minHeight: 190,
            display: 'block',
            borderRadius: 10,
            background: '#E8EEF5',
          }}
        >
          {/* Campus Lawn / Zones */}
          <rect x="20" y="20" width="600" height="240" rx="14" fill="#EFF4FA" stroke="#D5DFEB" />
          <rect x="240" y="95" width="150" height="70" rx="12" fill="#E1F3E8" opacity="0.7" />
          <text x="315" y="135" textAnchor="middle" fill="#1BA672" fontSize="11" fontWeight="700" opacity="0.65">
            Central Campus Green
          </text>

          {/* Campus Road Grid */}
          <path d="M 40 140 L 600 140" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
          <path d="M 190 30 L 190 250" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
          <path d="M 420 30 L 420 250" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
          <path d="M 40 220 L 600 220" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />

          {/* Secondary Campus Landmarks */}
          {Object.entries(CAFE_COORDS).map(([id, c]) => {
            if (id === order.cafeId) return null;
            return (
              <g key={id} opacity="0.45">
                <circle cx={c.x} cy={c.y} r="4" fill="#64748B" />
                <text x={c.x} y={c.y + 13} textAnchor="middle" fill="#475569" fontSize="8.5" fontWeight="600">
                  {c.zone}
                </text>
              </g>
            );
          })}

          {Object.entries(DROP_COORDS).map(([name, d]) => {
            if (order.address?.hostel?.toLowerCase().includes(name.toLowerCase())) return null;
            return (
              <g key={name} opacity="0.45">
                <rect x={d.x - 4} y={d.y - 4} width="8" height="8" rx="2" fill="#64748B" />
                <text x={d.x} y={d.y + 14} textAnchor="middle" fill="#475569" fontSize="8.5" fontWeight="600">
                  {name}
                </text>
              </g>
            );
          })}

          {/* Highlighted Route Path */}
          <path
            d={pathD}
            fill="none"
            stroke="#FC8019"
            strokeWidth="4.5"
            strokeDasharray="8 6"
            strokeLinecap="round"
          />

          {/* Pickup Pin (Cafe) */}
          <g>
            <circle cx={pickup.x} cy={pickup.y} r="18" fill="#FC8019" opacity="0.2" />
            <circle cx={pickup.x} cy={pickup.y} r="12" fill="#FC8019" stroke="#fff" strokeWidth="2.5" />
            <text x={pickup.x} y={pickup.y + 4} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">
              P
            </text>
            <rect
              x={pickup.x - 56}
              y={pickup.y + 16}
              width="112"
              height="20"
              rx="6"
              fill="#282C3F"
            />
            <text x={pickup.x} y={pickup.y + 29} textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="700">
              PICK: {order.cafeName.slice(0, 16)}
            </text>
          </g>

          {/* Drop Pin (Hostel) */}
          <g>
            <circle cx={drop.x} cy={drop.y} r="18" fill="#1BA672" opacity="0.2" />
            <circle cx={drop.x} cy={drop.y} r="12" fill="#1BA672" stroke="#fff" strokeWidth="2.5" />
            <text x={drop.x} y={drop.y + 4} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">
              D
            </text>
            <rect
              x={drop.x - 56}
              y={drop.y - 36}
              width="112"
              height="20"
              rx="6"
              fill="#1BA672"
            />
            <text x={drop.x} y={drop.y - 23} textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="700">
              DROP: {(order.address?.hostel || 'Hostel').slice(0, 15)}
            </text>
          </g>

          {/* Volunteer Live Position Marker */}
          <g>
            <circle cx={riderX} cy={riderY} r="11" fill="#1E293B" stroke="#fff" strokeWidth="2.5" />
            <circle cx={riderX} cy={riderY} r="4" fill="#4ADE80" />
          </g>
        </svg>
      </div>

      {/* Turn-by-Turn Pickup -> Drop Strip */}
      <div
        style={{
          padding: '10px 14px',
          background: '#fff',
          borderTop: '1px solid var(--color-border)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 10,
          fontSize: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
          <MapPin size={15} color="#FC8019" style={{ marginTop: 2, flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#FC8019' }}>STEP 1 • PICKUP FROM</div>
            <div style={{ fontWeight: 800 }}>{order.cafeName}</div>
            <div style={{ color: 'var(--color-text-secondary)' }}>{order.cafeLocation}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
          <Navigation size={15} color="#1BA672" style={{ marginTop: 2, flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#1BA672' }}>STEP 2 • DROP AT</div>
            <div style={{ fontWeight: 800 }}>
              {order.address?.hostel} ({order.address?.room})
            </div>
            <div style={{ color: 'var(--color-text-secondary)' }}>
              {order.address?.block} {order.address?.landmark ? `• ${order.address.landmark}` : ''}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bike size={15} color="#1E293B" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-text-muted)' }}>
              LIVE RIDER STATUS
            </div>
            <div style={{ fontWeight: 800, textTransform: 'capitalize' }}>
              {order.status.replace('_', ' ')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
