import './Common.css';
export default function Footer() {
  return (
    <footer className="ck-footer hide-mobile">
      <div className="ck-footer-inner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span className="ck-brand-badge">C</span>
            <strong style={{ color: '#fff', fontSize: 18 }}>CraveKart</strong>
          </div>
          <p style={{ fontSize: 12, margin: 0, lineHeight: 1.6 }}>
            Campus-first food delivery built for hostel cravings, cafe partners, and student
            delivery volunteers.
          </p>
        </div>
        <div>
          <h4 style={{ color: '#fff', margin: '0 0 10px', fontSize: 13 }}>Campus Hubs</h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 12, lineHeight: 2 }}>
            <li>Student Activity Centre</li>
            <li>Aryabhatta & Gargi Hostels</li>
            <li>Academic Block Plaza</li>
            <li>Library Courtyard</li>
          </ul>
        </div>
        <div>
          <h4 style={{ color: '#fff', margin: '0 0 10px', fontSize: 13 }}>For Partners</h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 12, lineHeight: 2 }}>
            <li>Cafe Owner Console</li>
            <li>Volunteer Delivery Network</li>
            <li>FSSAI Quality Standards</li>
            <li>Hybe Rewards Program</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}