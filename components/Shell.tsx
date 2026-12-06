import Link from "next/link";
import LogoutButton from "./LogoutButton";
import type { Role } from "@/lib/session";

const LINKS = [
  { href: "/dashboard", label: "Home" },
  { href: "/sections/notices", label: "Notices" },
  { href: "/sections/timetable", label: "Timetable" },
  { href: "/sections/activities", label: "Activities" },
  { href: "/sections/materials", label: "Materials" },
  { href: "/sections/diagrams", label: "Diagrams" },
];

export default function Shell({ name, role, children }: { name: string; role: Role; children: React.ReactNode }) {
  const links = role === "student" ? LINKS : [...LINKS, { href: "/manage/students", label: "Students" }];
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-cyan-500/20 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/dashboard" className="text-lg font-bold text-cyan-400">Raisoniuns</Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-400 sm:inline">
              {name} · {role.toUpperCase()}
            </span>
            <LogoutButton />
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3 text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="whitespace-nowrap rounded-full border border-slate-700 px-3 py-1 hover:border-cyan-400 hover:text-cyan-300"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
