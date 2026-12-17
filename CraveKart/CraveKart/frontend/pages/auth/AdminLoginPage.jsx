import { ShieldCheck } from 'lucide-react';
import RoleLoginLayout from './RoleLoginLayout';

export default function AdminLoginPage() {
  return (
    <RoleLoginLayout
      role="admin"
      title="Admin Login"
      subtitle="Campus operations command center & live analytics"
      badge="Admin Access"
      accent="#1E293B"
      accentSoft="#F1F5F9"
      icon={ShieldCheck}
      defaultAuthMethod="email"
      allowSignup={false}
      highlights={['Total & Live Orders', 'Active Volunteers', 'Top Restaurants']}
    />
  );
}
