import React, { useState, useEffect } from "react";
import { useSupabase } from "../contexts/SupabaseContext";
import useDeadlineWarnings from "../hooks/useDeadlineWarnings";
import UpdateNoticeBanner from "../components/UpdateNoticeBanner";
import { useTheme } from "../contexts/ThemeContext";

import SalesDashboard from "./SalesDash";
import RecruitmentDashboard from "./RecruitmentDashboard";

export default function Dashboard() {
  const { supabase } = useSupabase();
  const { theme } = useTheme();

  const [user, setUser] = useState(null);
  const [userInfo, setUserInfo] = useState({});
  const [view, setView] = useState("sales");
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    closedJobs: 0,
    totalCandidates: 0,
  });

  const updateNotice = {
    version: "2.2.8",
    message:
      "new features, improvements, and bug fixes. like pagination on tables and More !",
  };

  const { jobsWithNoProfiles: deadlineWarnings } = useDeadlineWarnings(
    supabase,
    userInfo,
    userInfo.role?.toLowerCase() || ""
  );

  // Detect dark mode
  useEffect(() => {
    const html = document.documentElement;
    setIsDarkMode(html.classList.contains("dark"));
  }, [theme]);

  // Fetch logged-in user and profile
  useEffect(() => {
    const fetchUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("users")
          .select("id, role, full_name")
          .eq("id", user.id)
          .single();
        setUser(profile);
        setUserInfo(profile);
      }
    };
    fetchUser();
  }, [supabase]);

  // Fetch stats
  useEffect(() => {
    const fetchStats = async () => {
      const { data: jobs } = await supabase.from("jobs").select("id, status");
      const { data: candidates } = await supabase
        .from("candidates")
        .select("id");

      if (jobs) {
        setStats({
          totalJobs: jobs.length,
          activeJobs: jobs.filter((j) => j.status === "open").length,
          cancelledJobs: jobs.filter((j) => j.status === "cancelled").length,
          closedJobs: jobs.filter((j) => j.status === "closed").length,
        });
      }
    };
    fetchStats();
  }, [supabase]);

  if (!user) return <div>Loading...</div>;

  return (
    <div className="p-6 bg-gray-100 dark:bg-gradient-to-tr from-[#0f172a] via-[#1e293b] to-[#0f172a] min-h-screen text-black dark:text-white space-y-6">
      {/* Update notice */}
      <UpdateNoticeBanner update={updateNotice} />

      {/* Deadline warning */}
      {deadlineWarnings.length > 0 && (
        <div className="bg-red-500 text-white p-4 rounded-lg shadow-md">
          ⚠ Some jobs have deadlines today/tomorrow and no profiles shared!
        </div>
      )}

      {/* Welcome Banner */}
      <div className="bg-gray-700/40 backdrop-blur-md p-6 rounded-xl shadow-lg">
        <h2 className="text-3xl font-bold">
          Welcome, {userInfo.full_name || "ATS User"}
        </h2>
        <p className="text-sm text-gray-300 mt-1">
          Role: {userInfo.role || "Unknown"}
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-700 p-6 rounded-xl shadow-lg">
          <h3 className="text-lg font-semibold">Total Requirements</h3>
          <p className="text-2xl font-bold">{stats.totalJobs}</p>
        </div>
        <div className="bg-blue-100 dark:bg-blue-900 p-6 rounded-xl shadow-lg">
          <h3 className="text-lg font-semibold">Active Requirements</h3>
          <p className="text-2xl font-bold">{stats.activeJobs}</p>
        </div>
        <div className="bg-red-100 dark:bg-red-900 p-6 rounded-xl shadow-lg">
          <h3 className="text-lg font-semibold">Cancelled Requirements</h3>
          <p className="text-2xl font-bold">{stats.cancelledJobs}</p>
        </div>
        <div className="bg-green-100 dark:bg-green-900 p-6 rounded-xl shadow-lg">
          <h3 className="text-lg font-semibold">Closed Requirements</h3>
          <p className="text-2xl font-bold">{stats.closedJobs}</p>
        </div>
      </div>

      {/* Dashboards by role */}
      {user.role === "admin" ? (
        <div>
          {view === "sales" ? (
            <SalesDashboard
              userRole={user.role}
              userId={user.id}
              isDarkMode={isDarkMode}
            />
          ) : (
            <RecruitmentDashboard
              userRole={user.role}
              userId={user.id}
              isDarkMode={isDarkMode}
            />
          )}
        </div>
      ) : user.role === "sales" || user.role === "recruiter" || user.role === "lead" ? (
        <SalesDashboard
          userRole={user.role}
          userId={user.id}
          isDarkMode={isDarkMode}
        />
      ) : (
        <div>No dashboard available</div>
      )}
    </div>
  );
}
