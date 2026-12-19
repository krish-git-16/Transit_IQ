
import {
  LayoutDashboard,
  Map,
  Route,
  Clock,
  Bookmark,
  Settings,
  BusFront,
  Navigation
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Journey Planner", path: "/journey-planner", icon: Route },
  { name: "Live Tracking", path: "/live-tracking", icon: Map },
  { name: "Nearby Stops", path: "/nearby-stops", icon: Navigation },
  { name: "Saved Journeys", path: "/saved-journeys", icon: Bookmark },
  { name: "History", path: "/history", icon: Clock },
];

function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-slate-800 bg-slate-950 text-white">

      <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
        <div className="rounded-xl bg-blue-600 p-2">
          <BusFront size={24} />
        </div>

        <div>
          <h1 className="text-xl font-bold text-white">
            TransitIQ
          </h1>
          <p className="text-xs text-slate-400">
            Smart Mobility
          </p>
        </div>
      </div>

      <div className="flex-1 px-4 py-6">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 p-4">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
              isActive
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`
          }
        >
          <Settings size={19} />
          Settings
        </NavLink>

        <div className="mt-4 rounded-xl bg-slate-900 p-3">
          <p className="text-sm font-medium">TransitIQ</p>
          <p className="mt-1 text-xs text-slate-500">
            Delhi Transport Network
          </p>
        </div>
      </div>

    </aside>
  );
}

export default Sidebar;
