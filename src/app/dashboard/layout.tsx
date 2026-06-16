import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Anchor,
  CalendarDays,
  ClipboardList,
  Code2,
  LayoutDashboard,
  LogOut,
  Package,
  QrCode,
  Ship,
  Users,
  Waves,
} from "lucide-react";
import { getDashboardContext } from "@/lib/auth";
import { logout } from "./actions";
import NavLink from "./NavLink";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/bookings", label: "Bookings", icon: ClipboardList },
  { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/dashboard/checkin", label: "Check-in", icon: QrCode },
  { href: "/dashboard/customers", label: "Customers", icon: Users },
  { href: "/dashboard/fleet", label: "Fleet", icon: Ship },
  { href: "/dashboard/addons", label: "Add-ons", icon: Package, managerOnly: true },
  { href: "/dashboard/settings", label: "Widget & settings", icon: Code2, managerOnly: true },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");
  const { session, marina } = ctx;

  const items = NAV.filter((n) => !n.managerOnly || session.role !== "staff");

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Sidebar */}
      <aside className="lg:w-64 lg:shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 lg:min-h-screen lg:sticky lg:top-0 lg:h-screen flex lg:flex-col">
        <div className="p-4 lg:p-5 flex items-center gap-3 border-b border-slate-100 shrink-0">
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: marina.brandColor }}
          >
            <Anchor size={18} />
          </span>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 text-sm leading-tight truncate">
              {marina.name}
            </div>
            <div className="text-xs text-slate-400">{marina.lake}</div>
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1 p-2 lg:p-3 overflow-x-auto flex-1">
          {items.map(({ href, label, icon: Icon, exact }) => (
            <NavLink key={href} href={href} exact={exact}>
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:block p-3 border-t border-slate-100">
          <div className="px-3 py-2">
            <div className="text-sm font-semibold text-slate-800">{session.name}</div>
            <div className="text-xs text-slate-400 capitalize">{session.role}</div>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
            >
              <LogOut size={16} /> Sign out
            </button>
          </form>
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-slate-600"
          >
            <Waves size={13} /> lakepass consumer site →
          </Link>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
