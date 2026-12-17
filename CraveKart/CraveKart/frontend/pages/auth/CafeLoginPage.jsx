import { Store } from 'lucide-react';
import RoleLoginLayout from './RoleLoginLayout';

export default function CafeLoginPage() {
  return (
    <RoleLoginLayout
      role="cafe"
      title="Cafe Owner Login"
      subtitle="Track current orders, past orders, monthly volume & ratings"
      badge="Cafe Partner"
      accent="#D97706"
      accentSoft="#FEF3C7"
      icon={Store}
      defaultAuthMethod="email"
      allowSignup
      highlights={['Current & Past Orders', 'Monthly Orders', 'Ratings & Reviews']}
    />
  );
}
