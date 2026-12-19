
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  MapPin,
  LogOut,
  User,
  LogIn,
} from "lucide-react";

function Topbar() {
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const isLoggedIn = Boolean(
    localStorage.getItem("transitiq_token")
  );

  const handleLogout = () => {
    localStorage.removeItem("transitiq_token");
    setProfileOpen(false);
    navigate("/login", { replace: true });
  };

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8">

      <div>
        <h2 className="text-xl font-semibold text-slate-800">
          Dashboard
        </h2>
        <p className="text-sm text-slate-500">
          Your public transport overview
        </p>
      </div>

      <div className="flex items-center gap-5">

        <div className="hidden items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 md:flex">
          <MapPin size={17} className="text-blue-600" />
          <span className="text-sm text-slate-600">
            Delhi, India
          </span>
        </div>

        <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
          <Search size={20} />
        </button>

        <button className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100">
          <Bell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {isLoggedIn ? (
          <div className="relative">

            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700 hover:bg-blue-200"
              title="Profile"
            >
              K
            </button>

            {profileOpen && (
              <div className="absolute right-0 z-50 mt-3 w-48 rounded-xl border border-slate-200 bg-white py-2 shadow-lg">

                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="font-semibold text-slate-800">
                    TransitIQ User
                  </p>
                  <p className="text-xs text-slate-500">
                    Account
                  </p>
                </div>

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/settings");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-slate-50"
                >
                  <User size={17} />
                  Settings
                </button>

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut size={17} />
                  Logout
                </button>

              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => navigate("/login")}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            <LogIn size={17} />
            Login
          </button>
        )}

      </div>
    </header>
  );
}

export default Topbar;
