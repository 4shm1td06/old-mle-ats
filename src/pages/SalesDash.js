import React, { useState, useEffect, useMemo } from "react";
import { useSupabase } from "../contexts/SupabaseContext";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from "recharts";

const SalesDashboard = () => {
  const { supabase } = useSupabase();

  // --- Filters ---
  const [clients, setClients] = useState([]);
  const [salesPOCs, setSalesPOCs] = useState([]);
  const [types, setTypes] = useState([]);
  const [practices, setPractices] = useState([]);
  const [modes, setModes] = useState([]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  // --- Options ---
  const [clientOptions, setClientOptions] = useState([]);
  const [salesOptions, setSalesOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [practiceOptions, setPracticeOptions] = useState([]);
  const [modeOptions, setModeOptions] = useState([]);

  // --- Data ---
  const [jobs, setJobs] = useState([]);
  const [clientsMap, setClientsMap] = useState({});
  const [usersMap, setUsersMap] = useState({});
  const [statusFilter, setStatusFilter] = useState("all");

  // Dark mode detection
  const [isDarkMode, setIsDarkMode] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    setIsDarkMode(html.classList.contains("dark"));
  }, []);
  const textColor = isDarkMode ? "white" : "black";

  // Fetch filter options
  useEffect(() => {
    const fetchOptions = async () => {
      const { data: clientData } = await supabase
        .from("clients")
        .select("id, name");
      setClientOptions(clientData.map((c) => ({ value: c.id, label: c.name })));
      setClientsMap(Object.fromEntries(clientData.map((c) => [c.id, c.name])));

      const { data: salesData } = await supabase
        .from("users")
        .select("id, full_name")
        .in("role",["sales", "admin"]);
      setSalesOptions(
        salesData.map((u) => ({ value: u.id, label: u.full_name }))
      );
      setUsersMap(Object.fromEntries(salesData.map((u) => [u.id, u.full_name])));

      const { data: typeData } = await supabase
        .from("jobs")
        .select("employment_type")
        .neq("employment_type", null);
      setTypeOptions(
        [...new Set(typeData.map((t) => t.employment_type))].map((t) => ({
          value: t,
          label: t,
        }))
      );

      const { data: practiceData } = await supabase
        .from("jobs")
        .select("practice")
        .neq("practice", null);
      setPracticeOptions(
        [...new Set(practiceData.map((p) => p.practice))].map((p) => ({
          value: p,
          label: p,
        }))
      );

      const { data: modeData } = await supabase
        .from("jobs")
        .select("mode")
        .neq("mode", null);
      setModeOptions(
        [...new Set(modeData.map((m) => m.mode))].map((m) => ({
          value: m,
          label: m,
        }))
      );
    };
    fetchOptions();
  }, [supabase]);

  // Fetch jobs with filters
  useEffect(() => {
    const fetchJobs = async () => {
      let query = supabase.from("jobs").select("*");

      if (clients.length)
        query = query.in(
          "client_id",
          clients.map((c) => c.value)
        );
      if (salesPOCs.length)
        query = query.in(
          "created_by",
          salesPOCs.map((s) => s.value)
        );
      if (types.length)
        query = query.in(
          "employment_type",
          types.map((t) => t.value)
        );
      if (practices.length)
        query = query.in(
          "practice",
          practices.map((p) => p.value)
        );
      if (modes.length)
        query = query.in(
          "mode",
          modes.map((m) => m.value)
        );

      // ✅ Status filter
      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      // ✅ Date filters
      if (startDate) {
        query = query.gte("created_at", startDate.toISOString());
      }
      if (endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        query = query.lte("created_at", endOfDay.toISOString());
      }

      const { data, error } = await query;
      if (error) console.error("Error fetching jobs:", error);
      setJobs(data || []);
    };

    fetchJobs();
  }, [
    clients,
    salesPOCs,
    types,
    practices,
    modes,
    startDate,
    endDate,
    statusFilter,
    supabase,
  ]);

  // --- Prepare chart data ---
  const chartDataByClient = useMemo(() => {
    const counts = {};

    jobs
      .filter((job) => statusFilter === "all" || job.status === statusFilter)
      .forEach((job) => {
        const clientName = clientsMap[job.client_id] || "Unknown";
        const status = job.status || "Unknown";

        if (!counts[clientName]) counts[clientName] = {};
        counts[clientName][status] = (counts[clientName][status] || 0) + 1;
      });

    return Object.entries(counts)
      .map(([client, statusCounts]) => ({
        client,
        ...statusCounts,
        total: Object.values(statusCounts).reduce((a, b) => a + b, 0),
      }))
      .sort((a, b) => b.total - a.total)
      .map(({ total, ...rest }) => rest);
  }, [jobs, clientsMap, statusFilter]);

  const chartDataBySales = useMemo(() => {
    const counts = {};
    jobs.forEach((job) => {
      const name = usersMap[job.created_by] || "Unknown";
      counts[name] = (counts[name] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([sales, count]) => ({ sales, count }))
      .sort((a, b) => b.count - a.count);
  }, [jobs, usersMap]);

  const chartDataByType = useMemo(() => {
    const counts = {};
    jobs.forEach((job) => {
      const t = job.employment_type || "Unknown";
      counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts).map(([type, count]) => ({ type, count }));
  }, [jobs]);

  const chartDataByPractice = useMemo(() => {
    const counts = {};
    jobs.forEach((job) => {
      const p = job.practice || "Unknown";
      counts[p] = (counts[p] || 0) + 1;
    });
    return Object.entries(counts).map(([practice, count]) => ({
      practice,
      count,
    }));
  }, [jobs]);

  const chartDataByMode = useMemo(() => {
    const counts = {};
    jobs.forEach((job) => {
      const m = job.mode || "Unknown";
      counts[m] = (counts[m] || 0) + 1;
    });
    return Object.entries(counts).map(([mode, count]) => ({ mode, count }));
  }, [jobs]);

  const COLORS = [
    "#8884d8",
    "#82ca9d",
    "#ffc658",
    "#ff8042",
    "#8dd1e1",
    "#a4de6c",
  ];

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Quick Insights</h1>

      {/* Filters */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Select
          className="react-select-container"
          classNamePrefix="react-select"
          options={[
            { value: "all", label: "All" },
            { value: "open", label: "Open" },
            { value: "closed", label: "Closed" },
            { value: "on-hold", label: "On-Hold" },
            { value: "cancelled", label: "Cancelled" },
          ]}
          value={{
            value: statusFilter,
            label:
              statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1),
          }}
          onChange={(selected) =>
            setStatusFilter(selected ? selected.value : "all")
          }
          placeholder="Select Status"
          isClearable
        />
        <Select
            isMulti
            className="react-select-container"
            classNamePrefix="react-select"
            options={clientOptions
              .slice() // create a copy to avoid mutating state
              .sort((a, b) => a.label.localeCompare(b.label))} // sort A → Z
            value={clients}
            onChange={setClients}
            placeholder="Select Clients"
          />
        <Select
          isMulti
          className="react-select-container"
          classNamePrefix="react-select"
          options={salesOptions
            .slice() // create a copy to avoid mutating state
            .sort((a, b) => a.label.localeCompare(b.label)) // sort A → Z
          }
          value={salesPOCs}
          onChange={setSalesPOCs}
          placeholder="Select Sales POC"
        />
        <Select
          isMulti
          className="react-select-container"
          classNamePrefix="react-select"
          options={typeOptions}
          value={types}
          onChange={setTypes}
          placeholder="Select Requirement Type"
        />
        <Select
          isMulti
          className="react-select-container"
          classNamePrefix="react-select"
          options={practiceOptions}
          value={practices}
          onChange={setPractices}
          placeholder="Select Practice"
        />
        <Select
          isMulti
          className="react-select-container"
          classNamePrefix="react-select"
          options={modeOptions}
          value={modes}
          onChange={setModes}
          placeholder="Select Work Mode"
        />
        <div className="flex space-x-2">
          <DatePicker
            selected={startDate}
            onChange={setStartDate}
            selectsStart
            startDate={startDate}
            endDate={endDate}
            placeholderText="Start Date"
            className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          />
          <DatePicker
            selected={endDate}
            onChange={setEndDate}
            selectsEnd
            startDate={startDate}
            endDate={endDate}
            placeholderText="End Date"
            className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          />
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-4 gap-6">
        <div className="col-span-4">
          <h2 className="font-semibold mb-2">Requirements by Client</h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartDataByClient}>
              <Bar dataKey="open" stackId="a" fill="#449acfff" />
              <Bar dataKey="closed" stackId="a" fill="#2aa832e7" />
              <Bar dataKey="on-hold" stackId="a" fill="#eeca3cff" />
              <Bar dataKey="cancelled" stackId="a" fill="#cd1b1bff" />
              <XAxis
                dataKey="client"
                interval={0}
                angle={-45}
                textAnchor="end"
                height={100}
                tick={{ fill: textColor }}
              />
              <YAxis tick={{ fill: textColor }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDarkMode ? "#1f2937" : "#fff",
                  color: textColor,
                }}
              />
              <Legend
                formatter={(value) => (
                  <span style={{ color: textColor }}>{value}</span>
                )}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div>
          <h2 className="font-semibold mb-2 text-black dark:text-white">
            Requirements by Sales POC
          </h2>
          <ResponsiveContainer width="120%" height={400}>
            <BarChart data={chartDataBySales}>
              <XAxis
                dataKey="sales"
                interval={0}
                angle={-45}
                textAnchor="end"
                height={135}
                tick={{ fill: textColor }}
              />
              <YAxis tick={{ fill: textColor }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDarkMode ? "#1f2937" : "#fff",
                  color: textColor,
                }}
              />
              <Bar dataKey="count" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div>
          <h2 className="font-semibold mb-2 text-black dark:text-white">
            Requirement Type
          </h2>
          <ResponsiveContainer width="120%" height={300}>
            <PieChart>
              <Pie
                data={chartDataByType}
                dataKey="count"
                nameKey="type"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label
              >
                {chartDataByType.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                formatter={(value) => value}
              />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div>
          <h2 className="font-semibold mb-2 text-black dark:text-white">
            Work Mode
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartDataByMode}
                dataKey="count"
                nameKey="mode"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label
              >
                {chartDataByMode.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                formatter={(value) => value}
              />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div>
          <h2 className="font-semibold mb-2 text-black dark:text-white">
            Requirements by Practice
          </h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartDataByPractice}>
              <XAxis 
              dataKey="practice" 
              interval={0} 
              angle={-45} 
              textAnchor="end" 
              height={135} 
              tick={{ fill: textColor }} />
              <YAxis tick={{ fill: textColor }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDarkMode ? "#1f2937" : "#fff",
                  color: textColor,
                }}
              />
              <Bar dataKey="count" fill="#ffc658" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default SalesDashboard;