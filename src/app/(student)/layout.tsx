import StudentSidebar from '@/components/StudentSidebar';
import RoleGuard from '@/components/RoleGuard';

export const instant = false;

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col md:flex-row bg-slate-50">
      <StudentSidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <RoleGuard>{children}</RoleGuard>
      </div>
    </div>
  );
}
