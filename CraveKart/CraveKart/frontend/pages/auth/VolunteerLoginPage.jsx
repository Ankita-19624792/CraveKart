import { Bike } from 'lucide-react';
import RoleLoginLayout from './RoleLoginLayout';

export default function VolunteerLoginPage() {
  return (
    <RoleLoginLayout
      role="volunteer"
      title="Volunteer Login"
      subtitle="View assigned orders, pickup cafe, drop hostel & route map"
      badge="Delivery Partner"
      accent="#1BA672"
      accentSoft="#E8F8F1"
      icon={Bike}
      defaultAuthMethod="otp"
      allowSignup
      highlights={['Pickup & Drop Details', 'Interactive Campus Map', 'OTP Handover']}
    />
  );
}
