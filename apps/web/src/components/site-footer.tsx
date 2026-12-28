import { STUDENT } from '@/lib/student';

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="container-page flex flex-col gap-1 py-6 text-sm text-muted sm:flex-row sm:justify-between">
        <p className="font-semibold text-ink">
          {STUDENT.name} | Registration No: {STUDENT.registrationNumber}
        </p>
        <p>CSC337 Advanced Web Technologies, COMSATS University Islamabad</p>
      </div>
    </footer>
  );
}
