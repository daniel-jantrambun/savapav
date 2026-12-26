import { NavLink } from "react-router";

type Item = { to: string; label: string; icon: string };

const NAV: (Item & { admin: boolean })[] = [
  { to: "/", label: "Mon plan", icon: "📅", admin: false },
  { to: "/activites", label: "Activités", icon: "📈", admin: false },
  { to: "/graphes", label: "Graphes", icon: "📊", admin: false },
  { to: "/comptes", label: "Comptes", icon: "👥", admin: true },
  { to: "/profil", label: "Profil", icon: "👤", admin: false },
];

/** Pages du menu. Celle des comptes est réservée aux administrateurs. */
export function navItems(isAdmin: boolean): Item[] {
  return NAV.filter((item) => !item.admin || isAdmin);
}

export function Header({ items, name }: { items: Item[]; name: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <span className="font-semibold">🏃 Savapav</span>
        <nav className="hidden gap-1 sm:flex">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm ${isActive ? "bg-surface-2 font-medium text-ink" : "text-ink-2 hover:text-ink"}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <span className="text-sm text-ink-3 sm:hidden">{name}</span>
      </div>
    </header>
  );
}

/** Barre d'onglets en bas sur téléphone. */
export function TabBar({ items }: { items: Item[] }) {
  return (
    <nav
      className={`fixed inset-x-0 bottom-0 z-10 grid border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden ${
        items.length === 5 ? "grid-cols-5" : "grid-cols-4"
      }`}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 py-2 text-xs ${isActive ? "font-medium text-accent" : "text-ink-3"}`
          }
        >
          <span aria-hidden className="text-lg leading-none">
            {item.icon}
          </span>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
