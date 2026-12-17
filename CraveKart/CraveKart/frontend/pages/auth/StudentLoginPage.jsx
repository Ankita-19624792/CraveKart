import { GraduationCap } from 'lucide-react';
import RoleLoginLayout from './RoleLoginLayout';

export default function StudentLoginPage() {
  return (
    <RoleLoginLayout
      role="student"
      title="Student Login"
      subtitle="Order campus meals to your hostel room or library gate"
      badge="Student Portal"
      accent="#FC8019"
      accentSoft="#FFF3E8"
      icon={GraduationCap}
      defaultAuthMethod="otp"
      allowSignup
      highlights={['Campus Cafes', 'Live Order Tracking', 'Hybe Rewards']}
    />
  );
}
