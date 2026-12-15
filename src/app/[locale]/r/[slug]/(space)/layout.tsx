import { OrgShell } from "@/components/org/org-shell";

export default function SpaceLayout({ children }: { children: React.ReactNode }) {
  return <OrgShell>{children}</OrgShell>;
}
