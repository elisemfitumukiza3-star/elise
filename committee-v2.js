
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./src/config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);

const COLORS = [
  "#2878df",
  "#e9b957",
  "#28a68a",
  "#8767d8",
  "#e47777",
  "#7791aa"
];

let refreshInProgress = false;

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function showStatus(message, type = "info") {
  let box = $("committeeV2Status");

  if (!box) {
    box = document.createElement("div");
    box.id = "committeeV2Status";

    box.style.cssText = `
      margin:0 0 18px;
      padding:14px 17px;
      border-radius:10px;
      font-size:12px;
      line-height:1.6;
    `;

    document.querySelector(".content")?.prepend(box);
  }

  box.textContent = message;

  box.style.background =
    type === "error" ? "#fff0f0" :
    type === "success" ? "#eaf8f1" : "#edf4ff";

  box.style.color =
    type === "error" ? "#a32f36" :
    type === "success" ? "#176c49" : "#31577e";
}

function updateValue(id, value, note) {
  const element = $(id);
  if (!element) return;

  element.textContent = value;

  const card = element.closest(".executive-kpi");
  const noteElement = card?.querySelector(".executive-kpi-note");

  if (noteElement && note) {
    noteElement.textContent = note;
  }
}

function updateOverviewMetrics(values) {
  const cards = document.querySelectorAll(".metrics .metric");

  const metrics = [
    values.activeMembers,
    values.activeDepartments,
    values.vacancies,
    values.pendingDecisions
  ];

  cards.forEach((card, index) => {
    const number = card.querySelector("strong");
    const note = card.querySelector(".value");

    if (number) number.textContent = metrics[index] ?? "—";
    if (note) note.textContent = "Connected to Committee V2";
  });
}

function renderDonut(id, entries) {
  const container = $(id);
  if (!container) return;

  const total = entries.reduce(
    (sum, item) => sum + item.value, 0
  );

  let current = 0;

  const segments = total
    ? entries.map((item, index) => {
        const start = current;
        current += item.value / total * 100;

        return `${COLORS[index % COLORS.length]} ${start}% ${current}%`;
      })
    : ["#e9eef5 0% 100%"];

  container.innerHTML = `
    <div class="v2-donut-layout">
      <div class="v2-donut"
        style="background:conic-gradient(${segments.join(",")})">
        <div class="v2-donut-center">
          <strong>${total}</strong>
          <small>${total ? "RECORDS" : "NO RECORDS"}</small>
        </div>
      </div>

      <div class="v2-legend">
        ${entries.map((item, index) => `
          <div>
            <span class="v2-dot"
              style="background:${COLORS[index % COLORS.length]}"></span>
            <span>${escapeHTML(item.label)}</span>
            <strong>${item.value}</strong>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderBars(id, entries, suffix = "") {
  const container = $(id);
  if (!container) return;

  if (!entries.length) {
    container.innerHTML = `
      <div class="v2-empty">
        No records available yet. This chart will update when records are added.
      </div>
    `;
    return;
  }

  const maximum = Math.max(
    1, ...entries.map(item => item.value)
  );

  container.innerHTML = `
    <div class="v2-bars">
      ${entries.map((item, index) => {
        const percent = item.value / maximum * 100;

        return `
          <div class="v2-bar-row">
            <div class="v2-bar-heading">
              <span>${escapeHTML(item.label)}</span>
              <strong>${item.value}${suffix}</strong>
            </div>

            <div class="v2-bar-track">
              <div class="v2-bar-fill"
                style="
                  width:${percent}%;
                  background:${COLORS[index % COLORS.length]};
                ">
              </div>
            </div>

            ${item.detail ? `
              <small>${escapeHTML(item.detail)}</small>
            ` : ""}
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderActivityLine(id, entries) {
  const container = $(id);
  if (!container) return;

  const width = 420;
  const height = 190;
  const left = 35;
  const right = 400;
  const top = 18;
  const bottom = 145;

  const maximum = Math.max(
    1, ...entries.map(item => item.value)
  );

  const points = entries.map((item, index) => {
    const x = left + index * (right - left) /
      Math.max(1, entries.length - 1);

    const y = bottom - item.value / maximum * (bottom - top);

    return { x, y, ...item };
  });

  const path = points.map((point, index) =>
    `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
  ).join(" ");

  const hasRecords = entries.some(item => item.value > 0);

  container.innerHTML = `
    <div class="v2-line-wrap">
      <svg viewBox="0 0 ${width} ${height}" role="img"
        aria-label="Monthly committee activity">
        ${[35,70,105,145].map(y => `
          <line x1="${left}" y1="${y}" x2="${right}" y2="${y}"
            stroke="#e8eef5" stroke-dasharray="4 5"/>
        `).join("")}

        <path d="${path}"
          fill="none"
          stroke="#2878df"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"/>

        ${points.map(point => `
          <circle cx="${point.x}" cy="${point.y}" r="4"
            fill="#2878df"/>
          <text x="${point.x}" y="166"
            text-anchor="middle">${escapeHTML(point.label)}</text>
        `).join("")}

        ${!hasRecords ? `
          <text x="210" y="85" text-anchor="middle"
            fill="#75849a" font-size="12">
            Awaiting activity records
          </text>
        ` : ""}
      </svg>
    </div>
    <p class="v2-chart-note">
      Activity combines submitted reports and proposed decisions.
    </p>
  `;
}

function countStatus(records, status) {
  return records.filter(
    item => String(item.status || "").toLowerCase() === status
  ).length;
}

function renderHealthMonitor(values) {
  const statuses = document.querySelectorAll(
    ".executive-monitor-status"
  );

  const labels = [
    values.positions.length
      ? `${values.occupiedPositions}/${values.positions.length} positions occupied`
      : "Awaiting position records",

    values.departments.length
      ? `${values.activeDepartments} active departments`
      : "Awaiting department records",

    `${values.reports.length} reports recorded`,

    `${values.activeAppointments} active appointments`,

    values.decisions.length
      ? `${values.implementedDecisions}/${values.decisions.length} decisions implemented`
      : "Awaiting decision records"
  ];

  statuses.forEach((element, index) => {
    if (labels[index]) element.textContent = labels[index];
  });
}

async function getRows(table, columns = "*") {
  const { data, error } = await supabase
    .from(table)
    .select(columns);

  if (error) {
    throw new Error(`${table}: ${error.message}`);
  }

  return data || [];
}

function buildMonthlyActivity(reports, decisions) {
  const months = [];

  for (let offset = 5; offset >= 0; offset--) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - offset);

    const key =
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    months.push({
      key,
      label: date.toLocaleDateString("en", { month: "short" }),
      value: 0
    });
  }

  const activity = [
    ...reports.map(item => item.created_at),
    ...decisions.map(item => item.proposed_at || item.created_at)
  ];

  activity.forEach(value => {
    if (!value) return;

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return;

    const key =
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    const month = months.find(item => item.key === key);
    if (month) month.value++;
  });

  return months;
}

function drawDashboard(data) {
  const {
    access,
    positions,
    appointments,
    departments,
    recruitment,
    responsibilities,
    reports,
    decisions
  } = data;

  const activeMembers = access.filter(
    item => item.status === "active"
  ).length;

  const activeDepartments = departments.filter(
    item => item.status === "active"
  ).length;

  const occupiedPositions = positions.filter(
    item => item.status === "occupied"
  ).length;

  const vacancies = positions.filter(
    item => item.status === "vacant"
  ).length;

  const activeAppointments = appointments.filter(
    item => item.status === "active"
  ).length;

  const activeResponsibilities = responsibilities.filter(
    item => ["pending", "ongoing"].includes(item.status)
  ).length;

  const pendingDecisions = countStatus(decisions, "pending");
  const implementedDecisions = countStatus(decisions, "implemented");

  updateOverviewMetrics({
    activeMembers,
    activeDepartments,
    vacancies,
    pendingDecisions
  });

  updateValue(
    "execLeadershipCount",
    positions.length,
    `${occupiedPositions} occupied · ${vacancies} vacant`
  );

  updateValue(
    "execAppointmentCount",
    activeAppointments,
    "Active appointments"
  );

  updateValue(
    "execDutyCount",
    activeResponsibilities,
    "Pending or ongoing responsibilities"
  );

  updateValue(
    "execReportCount",
    reports.length,
    "Recorded committee reports"
  );

  // 1. Leadership composition
  renderDonut("execLeadershipChart", [
    { label: "Occupied", value: occupiedPositions },
    { label: "Vacant", value: vacancies },
    {
      label: "Suspended",
      value: countStatus(positions, "suspended")
    }
  ]);

  // 2. Department performance
  const departmentPerformance = departments.map(department => {
    const duties = responsibilities.filter(
      item => item.department_id === department.id
    );

    const completed = duties.filter(
      item => item.status === "completed"
    ).length;

    const percentage = duties.length
      ? Math.round(completed / duties.length * 100)
      : 0;

    const reportCount = reports.filter(
      item => item.department_id === department.id
    ).length;

    return {
      label: department.name,
      value: percentage,
      detail: `${completed}/${duties.length} duties completed · ${reportCount} reports`
    };
  });

  renderBars("execDepartmentChart", departmentPerformance, "%");

  // 3. Recruitment pipeline
  renderBars("execRecruitmentChart", [
    { label: "Submitted", value: countStatus(recruitment, "submitted") },
    { label: "Reviewing", value: countStatus(recruitment, "reviewing") },
    { label: "Shortlisted", value: countStatus(recruitment, "shortlisted") },
    { label: "Selected", value: countStatus(recruitment, "selected") },
    { label: "Rejected", value: countStatus(recruitment, "rejected") },
    { label: "Withdrawn", value: countStatus(recruitment, "withdrawn") }
  ]);

  // 4. Monthly activity trend
  renderActivityLine(
    "execActivityChart",
    buildMonthlyActivity(reports, decisions)
  );

  // 5. Responsibilities and accountability
  const today = new Date().toISOString().slice(0, 10);

  const overdue = responsibilities.filter(item =>
    item.status === "overdue" ||
    (
      item.due_date &&
      item.due_date < today &&
      !["completed", "cancelled"].includes(item.status)
    )
  ).length;

  renderBars("execAccountabilityChart", [
    {
      label: "Completed",
      value: countStatus(responsibilities, "completed")
    },
    {
      label: "Ongoing",
      value: countStatus(responsibilities, "ongoing")
    },
    {
      label: "Overdue",
      value: overdue
    },
    {
      label: "Pending",
      value: countStatus(responsibilities, "pending")
    },
    {
      label: "Cancelled",
      value: countStatus(responsibilities, "cancelled")
    }
  ]);

  // 6. Decisions and resolutions
  renderDonut("execDecisionChart", [
    { label: "Pending", value: pendingDecisions },
    { label: "Approved", value: countStatus(decisions, "approved") },
    { label: "Rejected", value: countStatus(decisions, "rejected") },
    { label: "Implemented", value: implementedDecisions },
    { label: "Withdrawn", value: countStatus(decisions, "withdrawn") }
  ]);

  renderHealthMonitor({
    positions,
    occupiedPositions,
    departments,
    activeDepartments,
    reports,
    activeAppointments,
    decisions,
    implementedDecisions
  });

  showStatus(
    `Executive analytics updated successfully · ${new Date().toLocaleTimeString()}`,
    "success"
  );
}

async function loadCommitteeAnalytics() {
  if (refreshInProgress) return;
  refreshInProgress = true;

  try {
    const {
      data: { session },
      error: sessionError
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session) {
      showStatus(
        "No active LearnLoop login was found. Sign in to LearnLoop first, then return to the Committee workspace.",
        "error"
      );
      return;
    }

    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Your login session could not be verified.");

    const { data: access, error: accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status,display_name")
      .eq("user_id", user.id)
      .maybeSingle();

    if (accessError) throw accessError;

    if (!access || access.status !== "active") {
      showStatus(
        "Your account does not have active Committee V2 access. Contact the LearnLoop Host.",
        "error"
      );
      return;
    }

    if (access.access_role !== "host") {
      showStatus(
        "Your Committee account is active. Executive-wide analytics are currently restricted to the Host.",
        "error"
      );
      return;
    }

    const [
      accessRows,
      positions,
      appointments,
      departments,
      recruitment,
      responsibilities,
      reports,
      decisions
    ] = await Promise.all([
      getRows("committee_v2_access", "user_id,status,access_role"),
      getRows("committee_v2_positions", "id,title,status,department_id"),
      getRows("committee_v2_appointments", "id,position_id,status,start_date,end_date"),
      getRows("committee_v2_departments", "id,name,status"),
      getRows("committee_v2_recruitment", "id,status,position_id,created_at"),
      getRows("committee_v2_responsibilities", "id,department_id,status,due_date,created_at"),
      getRows("committee_v2_reports", "id,department_id,status,created_at"),
      getRows("committee_v2_decisions", "id,status,proposed_at,created_at")
    ]);

    drawDashboard({
      access: accessRows,
      positions,
      appointments,
      departments,
      recruitment,
      responsibilities,
      reports,
      decisions
    });

  } catch (error) {
    console.error("Committee V2 analytics error:", error);

    showStatus(
      `Committee analytics could not load: ${error.message}`,
      "error"
    );

  } finally {
    refreshInProgress = false;
  }
}

function installChartStyles() {
  const style = document.createElement("style");

  style.textContent = `
    .v2-donut-layout {
      display:flex;
      justify-content:center;
      align-items:center;
      flex-wrap:wrap;
      gap:22px;
      min-height:190px;
    }

    .v2-donut {
      width:150px;
      height:150px;
      border-radius:50%;
      position:relative;
      flex-shrink:0;
    }

    .v2-donut::after {
      content:"";
      position:absolute;
      inset:29px;
      background:white;
      border-radius:50%;
    }

    .v2-donut-center {
      position:absolute;
      inset:0;
      z-index:1;
      display:flex;
      align-items:center;
      justify-content:center;
      flex-direction:column;
    }

    .v2-donut-center strong {
      color:#06284b;
      font-size:23px;
    }

    .v2-donut-center small {
      color:#75849a;
      font-size:9px;
    }

    .v2-legend {
      display:grid;
      gap:10px;
      min-width:120px;
    }

    .v2-legend > div {
      display:flex;
      align-items:center;
      gap:8px;
      font-size:11px;
      color:#53667d;
    }

    .v2-legend strong {
      margin-left:auto;
      color:#06284b;
    }

    .v2-dot {
      width:9px;
      height:9px;
      border-radius:3px;
      flex-shrink:0;
    }

    .v2-bars {
      display:grid;
      gap:16px;
      padding:10px 0;
    }

    .v2-bar-heading {
      display:flex;
      justify-content:space-between;
      gap:10px;
      font-size:11px;
      color:#52677f;
      margin-bottom:7px;
    }

    .v2-bar-heading strong {
      color:#06284b;
    }

    .v2-bar-track {
      height:10px;
      background:#edf2f8;
      border-radius:20px;
      overflow:hidden;
    }

    .v2-bar-fill {
      height:100%;
      border-radius:20px;
      min-width:0;
      transition:width .3s ease;
    }

    .v2-bar-row small {
      display:block;
      margin-top:5px;
      color:#8290a2;
      font-size:10px;
    }

    .v2-empty {
      min-height:150px;
      display:grid;
      place-items:center;
      text-align:center;
      color:#75849a;
      font-size:12px;
      padding:20px;
      background:#f8fafd;
      border:1px dashed #dce5ef;
      border-radius:10px;
    }

    .v2-line-wrap svg {
      width:100%;
      max-width:100%;
      display:block;
    }

    .v2-line-wrap text {
      fill:#75849a;
      font-size:10px;
    }

    .v2-chart-note {
      color:#75849a;
      font-size:10px;
      text-align:center;
    }
  `;

  document.head.appendChild(style);
}

async function startCommitteeV2() {
  installChartStyles();
  await loadCommitteeAnalytics();

  // Refresh after returning to the tab.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) loadCommitteeAnalytics();
  });

  // Periodic refresh without requiring a page reload.
  window.setInterval(loadCommitteeAnalytics, 60000);
}

startCommitteeV2();
