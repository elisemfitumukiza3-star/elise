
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

let hostCurrentUserId = null;
let hostAccessRecords = [];

function installHostStyles() {
  const style = document.createElement("style");
  style.textContent = `
    .host-stat-grid {
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:14px;
      margin-bottom:18px;
    }
    .host-stat-card {
      background:#fff;
      border:1px solid #e6edf5;
      border-radius:13px;
      padding:19px;
    }
    .host-stat-card span {
      display:block;
      color:#75849a;
      font-size:11px;
    }
    .host-stat-card strong {
      display:block;
      color:#06284b;
      font-size:27px;
      margin-top:9px;
    }
    .host-grid {
      display:grid;
      grid-template-columns:1fr 1fr;
      gap:17px;
      margin-bottom:18px;
    }
    .host-form {
      display:grid;
      gap:9px;
    }
    .host-form label {
      color:#52677f;
      font-size:11px;
      font-weight:700;
    }
    .host-form input,.host-directory-panel input {
      width:100%;
      min-width:0;
      padding:11px 12px;
      border:1px solid #dce5ef;
      border-radius:8px;
      background:#f9fbfe;
      color:#142c4c;
      outline:none;
    }
    .host-form input:focus,.host-directory-panel input:focus {
      border-color:#2878df;
    }
    .host-form button,.host-refresh-button {
      border:0;
      border-radius:8px;
      background:#06284b;
      color:white;
      padding:12px 15px;
      font-weight:700;
      font-size:11px;
    }
    .host-safeguard {
      padding:13px 0;
      border-bottom:1px solid #edf1f6;
    }
    .host-safeguard:last-child {border:0}
    .host-safeguard strong {
      color:#06284b;
      font-size:12px;
    }
    .host-safeguard p {
      color:#75849a;
      font-size:11px;
      line-height:1.6;
      margin:6px 0 0;
    }
    .host-directory-panel {margin-bottom:18px}
    .host-table-wrap {overflow-x:auto}
    .host-table {
      width:100%;
      border-collapse:collapse;
      font-size:11px;
      text-align:left;
    }
    .host-table th,.host-table td {
      padding:12px 10px;
      border-bottom:1px solid #edf1f6;
      white-space:nowrap;
    }
    .host-table th {
      color:#75849a;
      font-size:10px;
      text-transform:uppercase;
    }
    .host-table td {color:#40566f}
    .host-table button {
      border:0;
      border-radius:6px;
      padding:7px 10px;
      font-size:10px;
      font-weight:700;
      background:#edf4ff;
      color:#174f88;
    }
    .host-table button.suspend {
      background:#fff0f0;
      color:#a32f36;
    }
    .host-role-host {color:#9b762c;font-weight:800}
    .host-status-active {color:#168052;font-weight:800}
    .host-status-suspended {color:#a32f36;font-weight:800}
    .host-status-pending {color:#a47c2c;font-weight:800}
    .host-audit-item {
      padding:13px 0;
      border-bottom:1px solid #edf1f6;
      font-size:11px;
      color:#40566f;
    }
    .host-audit-item:last-child {border:0}
    .host-audit-item small {
      display:block;
      color:#8795a7;
      margin-top:5px;
    }
    .host-notice {
      padding:14px;
      background:#fff0f0;
      color:#a32f36;
      border-radius:9px;
      margin-bottom:15px;
      font-size:12px;
    }
    @media(max-width:760px) {
      .host-grid {grid-template-columns:1fr}
      .host-stat-grid {grid-template-columns:1fr}
    }
  `;
  document.head.appendChild(style);
}

async function recordHostAudit(action, entityId, details = {}) {
  const { error } = await supabase
    .from("committee_v2_audit_log")
    .insert({
      actor_user_id: hostCurrentUserId,
      action,
      entity_type: "committee_access",
      entity_id: entityId,
      details
    });

  if (error) {
    console.error("Host audit recording failed:", error);
    throw new Error("The change could not be fully audited: " + error.message);
  }
}

function renderHostAccessDirectory() {
  const body = $("hostAccessTableBody");
  if (!body) return;

  const query = ($("hostAccessSearch")?.value || "").toLowerCase();

  const filtered = hostAccessRecords.filter(item =>
    [
      item.display_name,
      item.email,
      item.user_id,
      item.access_role,
      item.status
    ].join(" ").toLowerCase().includes(query)
  );

  if (!filtered.length) {
    body.innerHTML = `
      <tr><td colspan="6">No matching Committee access records.</td></tr>
    `;
    return;
  }

  body.innerHTML = filtered.map(item => {
    const isHost = item.access_role === "host";
    const statusClass = `host-status-${escapeHTML(item.status)}`;
    const actionButton = isHost
      ? `<span class="host-role-host">Protected Host</span>`
      : item.status === "active"
        ? `<button class="suspend" data-host-action="suspend" data-id="${escapeHTML(item.id)}">Suspend</button>`
        : `<button data-host-action="activate" data-id="${escapeHTML(item.id)}">Activate</button>`;

    return `
      <tr>
        <td>
          <strong>${escapeHTML(item.display_name || "Unnamed member")}</strong>
          <small style="display:block;color:#8795a7">${escapeHTML(item.user_id)}</small>
        </td>
        <td>${escapeHTML(item.email || "—")}</td>
        <td>${isHost ? "Host" : "Committee Member"}</td>
        <td><span class="${statusClass}">${escapeHTML(item.status)}</span></td>
        <td>${item.created_at ? new Date(item.created_at).toLocaleDateString() : "—"}</td>
        <td>${actionButton}</td>
      </tr>
    `;
  }).join("");
}

async function loadHostAuditActivity() {
  const container = $("hostAuditList");
  if (!container) return;

  const { data, error } = await supabase
    .from("committee_v2_audit_log")
    .select("id,actor_user_id,action,entity_type,details,created_at")
    .order("created_at", { ascending:false })
    .limit(30);

  if (error) throw error;

  if (!data?.length) {
    container.textContent = "No administrative activity has been recorded yet.";
    return;
  }

  container.innerHTML = data.map(item => `
    <div class="host-audit-item">
      <strong>${escapeHTML(item.action)}</strong>
      <span> · ${escapeHTML(item.entity_type)}</span>
      <small>
        ${escapeHTML(item.actor_user_id || "System")} ·
        ${item.created_at ? new Date(item.created_at).toLocaleString() : ""}
      </small>
    </div>
  `).join("");
}

async function loadHostCommandCentre() {
  const workspace = $("hostCommandWorkspace");
  const denied = $("hostAccessDenied");
  if (!workspace || !denied) return;

  try {
    const { data:{user}, error:userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!user) throw new Error("Host session not found.");

    const { data: ownAccess, error:accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (accessError) throw accessError;

    if (
      !ownAccess ||
      ownAccess.access_role !== "host" ||
      ownAccess.status !== "active"
    ) {
      workspace.hidden = true;
      denied.hidden = false;
      return;
    }

    hostCurrentUserId = user.id;
    workspace.hidden = false;
    denied.hidden = true;

    const { data, error } = await supabase
      .from("committee_v2_access")
      .select("id,user_id,access_role,status,display_name,email,created_at")
      .order("created_at", { ascending:false });

    if (error) throw error;

    hostAccessRecords = data || [];

    const active = hostAccessRecords.filter(item => item.status === "active").length;
    const restricted = hostAccessRecords.filter(item => item.status !== "active").length;

    $("hostTotalAccess").textContent = hostAccessRecords.length;
    $("hostActiveAccess").textContent = active;
    $("hostRestrictedAccess").textContent = restricted;

    renderHostAccessDirectory();
    await loadHostAuditActivity();

  } catch (error) {
    console.error("Host Command Centre error:", error);
    denied.hidden = false;
    denied.textContent = "Host Command Centre could not load: " + error.message;
  }
}

async function handleHostGrantAccess(event) {
  event.preventDefault();

  const message = $("hostGrantMessage");
  const userId = $("hostNewUserId").value.trim();
  const displayName = $("hostNewDisplayName").value.trim();
  const email = $("hostNewEmail").value.trim();

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    message.textContent = "Enter a valid Supabase Auth UUID.";
    return;
  }

  message.textContent = "Checking account...";

  try {
    const { data: existing, error:lookupError } = await supabase
      .from("committee_v2_access")
      .select("id,access_role,status")
      .eq("user_id", userId)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (existing?.access_role === "host") {
      throw new Error("This account already has protected Host access. It cannot be changed here.");
    }

    let saved;

    if (existing) {
      const { data, error } = await supabase
        .from("committee_v2_access")
        .update({
          status:"active",
          display_name:displayName || null,
          email:email || null
        })
        .eq("id", existing.id)
        .select("id")
        .single();

      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await supabase
        .from("committee_v2_access")
        .insert({
          user_id:userId,
          access_role:"committee_member",
          status:"active",
          display_name:displayName || null,
          email:email || null
        })
        .select("id")
        .single();

      if (error) throw error;
      saved = data;
    }

    await recordHostAudit(
      existing ? "committee_member_reactivated" : "committee_member_access_granted",
      saved.id,
      { user_id:userId, display_name:displayName, email }
    );

    $("hostGrantAccessForm").reset();
    message.textContent = "Committee Member access successfully activated.";
    await loadHostCommandCentre();

  } catch (error) {
    console.error(error);
    message.textContent = error.message;
  }
}

async function handleHostAccessAction(event) {
  const button = event.target.closest("button[data-host-action]");
  if (!button) return;

  const record = hostAccessRecords.find(item => item.id === button.dataset.id);
  if (!record || record.access_role === "host") {
    showStatus("Protected Host access cannot be changed here.", "error");
    return;
  }

  const nextStatus = button.dataset.hostAction === "suspend"
    ? "suspended"
    : "active";

  const confirmed = window.confirm(
    `${nextStatus === "suspended" ? "Suspend" : "Activate"} access for ${record.display_name || record.user_id}?`
  );
  if (!confirmed) return;

  button.disabled = true;

  try {
    const { error } = await supabase
      .from("committee_v2_access")
      .update({ status:nextStatus })
      .eq("id", record.id)
      .neq("access_role", "host");

    if (error) throw error;

    await recordHostAudit(
      nextStatus === "suspended"
        ? "committee_member_suspended"
        : "committee_member_activated",
      record.id,
      { user_id:record.user_id, previous_status:record.status, new_status:nextStatus }
    );

    await loadHostCommandCentre();
    showStatus("Committee access updated and audit record created.", "success");

  } catch (error) {
    console.error(error);
    showStatus("Access update failed: " + error.message, "error");
    button.disabled = false;
  }
}

function installHostCommandCentre() {
  installHostStyles();

  $("hostGrantAccessForm")?.addEventListener("submit", handleHostGrantAccess);
  $("hostAccessTableBody")?.addEventListener("click", handleHostAccessAction);
  $("hostAccessSearch")?.addEventListener("input", renderHostAccessDirectory);
  $("hostRefreshButton")?.addEventListener("click", loadHostCommandCentre);

  loadHostCommandCentre();
}

let governancePositions = [];
let governanceDepartments = [];
let governanceAppointments = [];

function renderGovernanceDepartments() {
  const select = $("governancePositionDepartment");
  if (!select) return;

  select.innerHTML = `
    <option value="">No department assigned</option>
    ${governanceDepartments.map(department => `
      <option value="${escapeHTML(department.id)}">
        ${escapeHTML(department.name)}
      </option>
    `).join("")}
  `;
}

function renderGovernancePositions() {
  const body = $("governancePositionsBody");
  if (!body) return;

  const query = ($("governancePositionSearch")?.value || "")
    .trim().toLowerCase();

  const filtered = governancePositions.filter(position => {
    const department = governanceDepartments.find(
      item => item.id === position.department_id
    );

    const holder = governanceAppointments.find(
      item => item.position_id === position.id &&
        item.status === "active"
    );

    return [
      position.title,
      position.seniority_level,
      department?.name,
      holder?.appointee_name,
      position.status
    ].join(" ").toLowerCase().includes(query);
  });

  if (!filtered.length) {
    body.innerHTML = `
      <tr><td colspan="6">No leadership offices found.</td></tr>
    `;
    return;
  }

  body.innerHTML = filtered.map(position => {
    const department = governanceDepartments.find(
      item => item.id === position.department_id
    );

    const holder = governanceAppointments.find(
      item => item.position_id === position.id &&
        item.status === "active"
    );

    let action = "";

    if (position.status === "occupied") {
      action = `<span class="host-role-host">Managed by appointment</span>`;
    } else if (position.status === "suspended") {
      action = `
        <button data-governance-action="restore"
          data-id="${escapeHTML(position.id)}">
          Restore office
        </button>
      `;
    } else {
      action = `
        <button class="suspend"
          data-governance-action="suspend"
          data-id="${escapeHTML(position.id)}">
          Suspend office
        </button>
      `;
    }

    return `
      <tr>
        <td>
          <strong>${escapeHTML(position.title)}</strong>
          <small style="display:block;color:#8795a7">
            ${escapeHTML(position.description || "No mandate description")}
          </small>
        </td>
        <td>${escapeHTML(position.seniority_level || "—")}</td>
        <td>${escapeHTML(department?.name || "Unassigned")}</td>
        <td>${escapeHTML(holder?.appointee_name || "No active appointment")}</td>
        <td>
          <span class="host-status-${escapeHTML(position.status)}">
            ${escapeHTML(position.status)}
          </span>
        </td>
        <td>${action}</td>
      </tr>
    `;
  }).join("");
}

async function loadGovernanceWorkspace() {
  const workspace = $("governanceWorkspace");
  const message = $("governanceMessage");
  if (!workspace || !message) return;

  message.textContent = "Verifying Host authority and loading governance...";

  try {
    const { data:{user}, error:userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Your session has expired.");

    const { data: access, error:accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (accessError) throw accessError;

    if (
      !access ||
      access.access_role !== "host" ||
      access.status !== "active"
    ) {
      workspace.hidden = true;
      message.textContent = "Host authorisation is required to manage governance.";
      return;
    }

    hostCurrentUserId = user.id;
    workspace.hidden = false;

    const [positionsResult, departmentsResult, appointmentsResult] =
      await Promise.all([
        supabase
          .from("committee_v2_positions")
          .select("id,department_id,title,description,seniority_level,status,created_at")
          .order("created_at", { ascending:false }),

        supabase
          .from("committee_v2_departments")
          .select("id,name,status")
          .order("name"),

        supabase
          .from("committee_v2_appointments")
          .select("id,position_id,user_id,appointee_name,start_date,end_date,status,created_at")
          .order("created_at", { ascending:false })
      ]);

    if (positionsResult.error) throw positionsResult.error;
    if (departmentsResult.error) throw departmentsResult.error;
    if (appointmentsResult.error) throw appointmentsResult.error;

    governancePositions = positionsResult.data || [];
    governanceDepartments = departmentsResult.data || [];
    governanceAppointments = appointmentsResult.data || [];

    const occupied = governancePositions.filter(
      item => item.status === "occupied"
    ).length;

    const vacant = governancePositions.filter(
      item => item.status === "vacant"
    ).length;

    $("governanceTotalPositions").textContent =
      governancePositions.length;

    $("governanceOccupiedPositions").textContent = occupied;
    $("governanceVacantPositions").textContent = vacant;

    renderGovernanceDepartments();
    renderGovernancePositions();

    message.textContent =
      `Governance updated successfully · ${new Date().toLocaleTimeString()}`;

  } catch (error) {
    console.error("Governance workspace error:", error);
    workspace.hidden = true;
    message.textContent = "Governance could not load: " + error.message;
  }
}

async function handleGovernancePositionCreate(event) {
  event.preventDefault();

  const form = $("governancePositionForm");
  const button = form.querySelector('button[type="submit"]');

  const title = $("governancePositionTitle").value.trim();
  const seniority = $("governancePositionLevel").value;
  const departmentId =
    $("governancePositionDepartment").value || null;
  const description =
    $("governancePositionDescription").value.trim();

  if (!title || !seniority) return;

  button.disabled = true;
  button.textContent = "Creating office...";

  try {
    const { data, error } = await supabase
      .from("committee_v2_positions")
      .insert({
        title,
        seniority_level:seniority,
        department_id:departmentId,
        description:description || null,
        status:"vacant"
      })
      .select("id,title")
      .single();

    if (error) throw error;

    await recordHostAudit(
      "leadership_position_created",
      data.id,
      {
        title:data.title,
        seniority_level:seniority,
        department_id:departmentId
      }
    );

    form.reset();
    await loadGovernanceWorkspace();

    showStatus(
      `Leadership office "${data.title}" created successfully.`,
      "success"
    );

  } catch (error) {
    console.error(error);
    showStatus(
      "Could not create leadership office: " + error.message,
      "error"
    );
  } finally {
    button.disabled = false;
    button.textContent = "Create official position";
  }
}

async function handleGovernancePositionAction(event) {
  const button = event.target.closest(
    "button[data-governance-action]"
  );

  if (!button) return;

  const position = governancePositions.find(
    item => item.id === button.dataset.id
  );

  if (!position) return;

  if (position.status === "occupied") {
    showStatus(
      "This office has an active appointment. Complete the appointment before changing its status.",
      "error"
    );
    return;
  }

  const nextStatus =
    button.dataset.governanceAction === "suspend"
      ? "suspended"
      : "vacant";

  const confirmed = window.confirm(
    `${nextStatus === "suspended" ? "Suspend" : "Restore"} the office "${position.title}"?`
  );

  if (!confirmed) return;

  button.disabled = true;

  try {
    const { error } = await supabase
      .from("committee_v2_positions")
      .update({ status:nextStatus })
      .eq("id", position.id)
      .neq("status", "occupied");

    if (error) throw error;

    await recordHostAudit(
      nextStatus === "suspended"
        ? "leadership_position_suspended"
        : "leadership_position_restored",
      position.id,
      {
        title:position.title,
        previous_status:position.status,
        new_status:nextStatus
      }
    );

    await loadGovernanceWorkspace();

    showStatus(
      `Office "${position.title}" is now ${nextStatus}.`,
      "success"
    );

  } catch (error) {
    console.error(error);
    showStatus(
      "Could not update office: " + error.message,
      "error"
    );
    button.disabled = false;
  }
}

function installGovernanceWorkspace() {
  $("governancePositionForm")?.addEventListener(
    "submit",
    handleGovernancePositionCreate
  );

  $("governancePositionsBody")?.addEventListener(
    "click",
    handleGovernancePositionAction
  );

  $("governancePositionSearch")?.addEventListener(
    "input",
    renderGovernancePositions
  );

  $("governanceRefreshButton")?.addEventListener(
    "click",
    loadGovernanceWorkspace
  );

  loadGovernanceWorkspace();
}

let committeeMemberDirectory = [];

function renderCommitteeMemberDirectory() {
  const body = $("membersDirectoryBody");
  if (!body) return;

  const query = (
    $("membersDirectorySearch")?.value || ""
  ).trim().toLowerCase();

  const filtered = committeeMemberDirectory.filter(member => {
    const searchable = [
      member.display_name,
      member.email,
      member.legacy_role,
      member.legacy_responsibilities,
      member.status,
      member.user_id
    ].join(" ").toLowerCase();

    return searchable.includes(query);
  });

  if (!filtered.length) {
    body.innerHTML = `
      <tr>
        <td colspan="6">
          No matching Committee members found.
        </td>
      </tr>
    `;
    return;
  }

  body.innerHTML = filtered.map(member => {
    const displayName =
      member.display_name ||
      member.email?.split("@")[0] ||
      "Unnamed member";

    return `
      <tr>
        <td>
          <strong>${escapeHTML(displayName)}</strong>
          <small style="display:block;color:#8795a7">
            ${escapeHTML(member.user_id)}
          </small>
        </td>

        <td>${escapeHTML(member.email || "—")}</td>

        <td>
          ${escapeHTML(member.legacy_role || "Committee Member")}
        </td>

        <td style="white-space:normal;min-width:180px">
          ${escapeHTML(member.legacy_responsibilities || "Not specified")}
        </td>

        <td>
          <span class="host-status-${escapeHTML(member.status)}">
            ${escapeHTML(member.status)}
          </span>
        </td>

        <td>
          ${member.created_at
            ? new Date(member.created_at).toLocaleDateString()
            : "—"}
        </td>
      </tr>
    `;
  }).join("");
}

async function loadCommitteeMembers() {
  const workspace = $("membersWorkspace");
  const message = $("membersWorkspaceMessage");

  if (!workspace || !message) return;

  message.textContent = "Verifying Host authority and loading members...";

  try {
    const { data:{user}, error:userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Your session has expired.");

    const { data:access, error:accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (accessError) throw accessError;

    if (
      !access ||
      access.access_role !== "host" ||
      access.status !== "active"
    ) {
      workspace.hidden = true;
      message.textContent =
        "Host authorisation is required to view the official member directory.";
      return;
    }

    const { data, error } = await supabase
      .from("committee_v2_access")
      .select(`
        id,
        user_id,
        access_role,
        status,
        display_name,
        email,
        legacy_role,
        legacy_responsibilities,
        created_at
      `)
      .neq("access_role", "host")
      .order("created_at", { ascending:false });

    if (error) throw error;

    committeeMemberDirectory = data || [];

    const active = committeeMemberDirectory.filter(
      member => member.status === "active"
    ).length;

    const suspended = committeeMemberDirectory.filter(
      member => member.status === "suspended"
    ).length;

    $("membersTotalCount").textContent =
      committeeMemberDirectory.length;

    $("membersActiveCount").textContent = active;
    $("membersSuspendedCount").textContent = suspended;

    workspace.hidden = false;
    renderCommitteeMemberDirectory();

    message.textContent =
      `Member directory updated successfully · ${new Date().toLocaleTimeString()}`;

  } catch (error) {
    console.error("Committee member directory error:", error);
    workspace.hidden = true;
    message.textContent =
      "Could not load Committee members: " + error.message;
  }
}

function installCommitteeMembersWorkspace() {
  $("membersRefreshButton")?.addEventListener(
    "click",
    loadCommitteeMembers
  );

  $("membersDirectorySearch")?.addEventListener(
    "input",
    renderCommitteeMemberDirectory
  );

  loadCommitteeMembers();
}


let appointmentMembers = [];
let appointmentPositions = [];
let appointmentRecords = [];
let appointmentNominations = [];
let appointmentAuthorities = [];
let appointmentEvents = [];
let appointmentCurrentUser = null;
let appointmentIsHost = false;
let appointmentIsExecutive = false;

async function loadAppointmentsWorkspace() {
  const workspace = $("appointmentsWorkspace");
  const message = $("appointmentsMessage");
  if (!workspace || !message) return;

  message.textContent = "Verifying appointment authority...";

  try {
    const { data: { user }, error: userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Your session has expired.");

    appointmentCurrentUser = user;

    const { data: access, error: accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (accessError) throw accessError;

    appointmentIsHost =
      access?.access_role === "host" &&
      access?.status === "active";

    const { data: ownAuthority, error: ownAuthorityError } =
      await supabase
        .from("committee_v2_appointment_authorities")
        .select("user_id,status")
        .eq("user_id", user.id)
        .maybeSingle();

    if (ownAuthorityError) throw ownAuthorityError;

    appointmentIsExecutive =
      ownAuthority?.status === "active" &&
      access?.status === "active";

    if (!appointmentIsHost && !appointmentIsExecutive) {
      workspace.hidden = true;
      message.textContent =
        "Executive appointment authority is required to access this workspace.";
      return;
    }

    workspace.hidden = false;

    const [
      membersResult,
      positionsResult,
      appointmentsResult,
      nominationsResult,
      authoritiesResult,
      eventsResult
    ] = await Promise.all([
      supabase
        .from("committee_v2_access")
        .select("user_id,display_name,email,legacy_role,status,access_role")
        .eq("status", "active")
        .neq("access_role", "host")
        .order("display_name"),

      supabase
        .from("committee_v2_positions")
        .select("id,title,seniority_level,status,department_id")
        .order("title"),

      supabase
        .from("committee_v2_appointments")
        .select("id,position_id,user_id,appointee_name,start_date,end_date,status,created_at")
        .order("created_at", { ascending: false }),

      supabase
        .from("committee_v2_appointment_nominations")
        .select("*")
        .order("created_at", { ascending: false }),

      appointmentIsHost
        ? supabase
            .from("committee_v2_appointment_authorities")
            .select("user_id,authority_title,status,created_at")
            .order("created_at", { ascending: false })
        : supabase
            .from("committee_v2_appointment_authorities")
            .select("user_id,authority_title,status,created_at")
            .eq("user_id", user.id),

      supabase
        .from("committee_v2_appointment_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100)
    ]);

    for (const result of [
      membersResult,
      positionsResult,
      appointmentsResult,
      nominationsResult,
      authoritiesResult,
      eventsResult
    ]) {
      if (result.error) throw result.error;
    }

    appointmentMembers = membersResult.data || [];
    appointmentPositions = positionsResult.data || [];
    appointmentRecords = appointmentsResult.data || [];
    appointmentNominations = nominationsResult.data || [];
    appointmentAuthorities = authoritiesResult.data || [];
    appointmentEvents = eventsResult.data || [];

    renderAppointmentOptions();
    renderAppointmentAuthorityOptions();
    renderAppointmentAuthorities();
    renderAppointmentReviewQueue();
    renderAppointmentTables();
    renderAppointmentEvents();

    $("appointmentAuthorityPanel").hidden = !appointmentIsHost;

    $("appointmentsActiveCount").textContent =
      appointmentRecords.filter(item => item.status === "active").length;

    $("appointmentsVacantCount").textContent =
      appointmentPositions.filter(item => item.status === "vacant").length;

    $("appointmentsPendingCount").textContent =
      appointmentNominations.filter(item => item.status === "pending").length;

    $("appointmentsEligibleCount").textContent =
      appointmentMembers.length;

    const nominationForm = $("appointmentNominationForm");
    if (nominationForm) {
      nominationForm.hidden = false;
    }

    message.textContent =
      `Appointment system updated · ${new Date().toLocaleTimeString()}`;

  } catch (error) {
    console.error("Appointment system error:", error);
    workspace.hidden = true;
    message.textContent =
      "Appointment system could not load: " + error.message;
  }
}

function renderAppointmentOptions() {
  const memberSelect = $("appointmentMember");
  const positionSelect = $("appointmentPosition");

  if (memberSelect) {
    memberSelect.innerHTML = `
      <option value="">Select an active Committee member</option>
      ${appointmentMembers.map(member => `
        <option value="${escapeHTML(member.user_id)}">
          ${escapeHTML(
            member.display_name ||
            member.email ||
            member.user_id
          )}
          ${member.legacy_role
            ? " — " + escapeHTML(member.legacy_role)
            : ""}
        </option>
      `).join("")}
    `;
    memberSelect.disabled = appointmentMembers.length === 0;
  }

  if (positionSelect) {
    const vacant = appointmentPositions.filter(
      position => position.status === "vacant"
    );

    positionSelect.innerHTML = `
      <option value="">Select a vacant office</option>
      ${vacant.map(position => `
        <option value="${escapeHTML(position.id)}">
          ${escapeHTML(position.title)}
          — ${escapeHTML(position.seniority_level || "General")}
        </option>
      `).join("")}
    `;

    positionSelect.disabled = vacant.length === 0;
  }
}

function renderAppointmentAuthorityOptions() {
  const select = $("appointmentAuthorityMember");
  if (!select) return;

  const currentAuthorities = new Set(
    appointmentAuthorities
      .filter(item => item.status === "active")
      .map(item => item.user_id)
  );

  select.innerHTML = `
    <option value="">Select an active Committee member</option>
    ${appointmentMembers
      .filter(member => !currentAuthorities.has(member.user_id))
      .map(member => `
        <option value="${escapeHTML(member.user_id)}">
          ${escapeHTML(
            member.display_name ||
            member.email ||
            member.user_id
          )}
        </option>
      `).join("")}
  `;
}

function renderAppointmentAuthorities() {
  const body = $("appointmentAuthoritiesBody");
  if (!body) return;

  if (!appointmentIsHost) {
    body.innerHTML =
      `<tr><td colspan="4">Executive authority management is reserved for the Host.</td></tr>`;
    return;
  }

  body.innerHTML = appointmentAuthorities.length
    ? appointmentAuthorities.map(authority => {
        const member = appointmentMembers.find(
          item => item.user_id === authority.user_id
        );

        return `
          <tr>
            <td>
              <strong>${escapeHTML(
                member?.display_name ||
                member?.email ||
                authority.user_id
              )}</strong>
              <small style="display:block;color:#8795a7">
                ${escapeHTML(member?.email || authority.user_id)}
              </small>
            </td>
            <td>${escapeHTML(authority.authority_title)}</td>
            <td>${escapeHTML(authority.status)}</td>
            <td>
              <button
                type="button"
                data-authority-action="${authority.status === "active" ? "suspend" : "activate"}"
                data-authority-user="${escapeHTML(authority.user_id)}">
                ${authority.status === "active" ? "Suspend" : "Activate"}
              </button>
            </td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="4">No executive approvers designated yet.</td></tr>`;
}

function renderAppointmentReviewQueue() {
  const body = $("appointmentReviewBody");
  if (!body) return;

  const pending = appointmentNominations.filter(
    item => item.status === "pending"
  );

  body.innerHTML = pending.length
    ? pending.map(item => {
        const member = appointmentMembers.find(
          person => person.user_id === item.nominee_user_id
        );
        const position = appointmentPositions.find(
          office => office.id === item.position_id
        );

        const canDecide = appointmentIsHost || appointmentIsExecutive;

        return `
          <tr>
            <td>
              <strong>${escapeHTML(
                member?.display_name ||
                member?.email ||
                "Committee member"
              )}</strong>
            </td>
            <td>${escapeHTML(position?.title || "Office unavailable")}</td>
            <td style="white-space:normal;min-width:190px">
              ${escapeHTML(item.rationale)}
              ${item.mandate
                ? `<small style="display:block;margin-top:6px">Mandate: ${escapeHTML(item.mandate)}</small>`
                : ""}
            </td>
            <td>
              ${escapeHTML(item.proposed_start_date)}
              <small style="display:block;color:#8795a7">
                to ${escapeHTML(item.proposed_end_date || "Open term")}
              </small>
            </td>
            <td>${item.created_at
              ? new Date(item.created_at).toLocaleDateString()
              : "—"}</td>
            <td>
              ${canDecide ? `
                <button type="button"
                  data-nomination-decision="approved"
                  data-nomination-id="${escapeHTML(item.id)}">
                  Approve
                </button>
                <button type="button"
                  data-nomination-decision="rejected"
                  data-nomination-id="${escapeHTML(item.id)}">
                  Reject
                </button>
              ` : "Review only"}
            </td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="6">There are no pending nominations.</td></tr>`;
}

function renderAppointmentTables() {
  const activeBody = $("appointmentsActiveBody");
  const historyBody = $("appointmentsHistoryBody");

  const active = appointmentRecords.filter(
    item => item.status === "active"
  );

  if (activeBody) {
    activeBody.innerHTML = active.length
      ? active.map(item => {
          const position = appointmentPositions.find(
            office => office.id === item.position_id
          );

          return `
            <tr>
              <td>${escapeHTML(item.appointee_name || "Member")}</td>
              <td>${escapeHTML(position?.title || "Office unavailable")}</td>
              <td>${escapeHTML(item.start_date || "—")}</td>
              <td>${escapeHTML(item.end_date || "Open term")}</td>
              <td><span class="host-status-active">Active</span></td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="5">No active appointments yet.</td></tr>`;
  }

  const query = (
    $("appointmentsHistorySearch")?.value || ""
  ).trim().toLowerCase();

  const filtered = appointmentRecords.filter(item => {
    const position = appointmentPositions.find(
      office => office.id === item.position_id
    );

    return [
      item.appointee_name,
      position?.title,
      item.status,
      item.start_date,
      item.end_date
    ].join(" ").toLowerCase().includes(query);
  });

  if (historyBody) {
    historyBody.innerHTML = filtered.length
      ? filtered.map(item => {
          const position = appointmentPositions.find(
            office => office.id === item.position_id
          );

          return `
            <tr>
              <td>${escapeHTML(item.appointee_name || "Member")}</td>
              <td>${escapeHTML(position?.title || "Office unavailable")}</td>
              <td>${escapeHTML(item.start_date || "—")}</td>
              <td>${escapeHTML(item.end_date || "—")}</td>
              <td>${escapeHTML(item.status)}</td>
              <td>${item.created_at
                ? new Date(item.created_at).toLocaleDateString()
                : "—"}</td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="6">No appointment history found.</td></tr>`;
  }
}

function renderAppointmentEvents() {
  const body = $("appointmentEventsBody");
  if (!body) return;

  body.innerHTML = appointmentEvents.length
    ? appointmentEvents.map(event => {
        const nomination = appointmentNominations.find(
          item => item.id === event.nomination_id
        );

        const position = appointmentPositions.find(
          item => item.id === nomination?.position_id
        );

        return `
          <tr>
            <td><strong>${escapeHTML(event.event_type)}</strong></td>
            <td>${escapeHTML(position?.title || event.nomination_id)}</td>
            <td style="white-space:normal">
              ${escapeHTML(JSON.stringify(event.details || {}))}
            </td>
            <td>${event.created_at
              ? new Date(event.created_at).toLocaleString()
              : "—"}</td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="4">No appointment events recorded yet.</td></tr>`;
}

async function handleAppointmentNomination(event) {
  event.preventDefault();

  const button = $("appointmentNominationButton");
  const nomineeId = $("appointmentMember").value;
  const positionId = $("appointmentPosition").value;
  const rationale = $("appointmentRationale").value.trim();
  const mandate = $("appointmentMandate").value.trim();
  const startDate = $("appointmentStartDate").value;
  const endDate = $("appointmentEndDate").value || null;

  if (!nomineeId || !positionId || !rationale || !startDate) {
    showStatus("Complete all required nomination details.", "error");
    return;
  }

  if (endDate && endDate < startDate) {
    showStatus("The proposed end date cannot precede the start date.", "error");
    return;
  }

  button.disabled = true;
  button.textContent = "Submitting nomination...";

  try {
    const { data, error } = await supabase.rpc(
      "committee_v2_submit_appointment_nomination_v1",
      {
        p_position_id: positionId,
        p_nominee_user_id: nomineeId,
        p_rationale: rationale,
        p_mandate: mandate || null,
        p_start_date: startDate,
        p_end_date: endDate
      }
    );

    if (error) throw error;

    $("appointmentNominationForm").reset();

    await loadAppointmentsWorkspace();

    showStatus(
      "Nomination submitted successfully. It is now awaiting executive approval.",
      "success"
    );
  } catch (error) {
    console.error("Nomination submission failed:", error);
    showStatus(
      "Nomination could not be submitted: " + error.message,
      "error"
    );
  } finally {
    button.disabled = false;
    button.textContent = "Submit for executive review";
  }
}

async function handleAppointmentDecision(event) {
  const button = event.target.closest("[data-nomination-decision]");
  if (!button) return;

  const decision = button.dataset.nominationDecision;
  const nominationId = button.dataset.nominationId;

  const nomination = appointmentNominations.find(
    item => item.id === nominationId
  );

  if (!nomination || nomination.status !== "pending") {
    showStatus("This nomination is no longer pending.", "error");
    await loadAppointmentsWorkspace();
    return;
  }

  const note = window.prompt(
    decision === "approved"
      ? "Enter the executive approval note:"
      : "Enter the reason for rejecting this nomination:"
  );

  if (note === null) return;

  if (decision === "rejected" && !note.trim()) {
    showStatus("A reason is required when rejecting a nomination.", "error");
    return;
  }

  if (!window.confirm(
    `Confirm ${decision} for this appointment nomination?`
  )) return;

  button.disabled = true;

  try {
    const { error } = await supabase.rpc(
      "committee_v2_decide_appointment_v1",
      {
        p_nomination_id: nominationId,
        p_decision: decision,
        p_decision_note: note.trim() || null
      }
    );

    if (error) throw error;

    await Promise.all([
      loadAppointmentsWorkspace(),
      loadGovernanceWorkspace()
    ]);

    showStatus(
      decision === "approved"
        ? "Executive approval recorded. The official appointment has been created."
        : "Nomination rejected. The decision has been recorded.",
      "success"
    );
  } catch (error) {
    console.error("Executive decision failed:", error);
    showStatus(
      "The executive decision could not be completed: " + error.message,
      "error"
    );
    await loadAppointmentsWorkspace();
  }
}

async function handleAppointmentAuthority(event) {
  const button = event.target.closest("[data-authority-action]");
  if (!button || !appointmentIsHost) return;

  const userId = button.dataset.authorityUser;
  const action = button.dataset.authorityAction;

  const existing = appointmentAuthorities.find(
    item => item.user_id === userId
  );

  if (!existing) return;

  const nextStatus = action === "suspend" ? "suspended" : "active";

  if (!window.confirm(
    `${nextStatus === "suspended" ? "Suspend" : "Reactivate"} this executive approval authority?`
  )) return;

  button.disabled = true;

  try {
    const { error } = await supabase
      .from("committee_v2_appointment_authorities")
      .update({ status: nextStatus })
      .eq("user_id", userId);

    if (error) throw error;

    await loadAppointmentsWorkspace();

    showStatus(
      `Executive authority ${nextStatus === "active" ? "activated" : "suspended"}.`,
      "success"
    );
  } catch (error) {
    showStatus("Authority update failed: " + error.message, "error");
  }
}

async function handleAppointmentAuthorityGrant(event) {
  event.preventDefault();

  if (!appointmentIsHost) return;

  const userId = $("appointmentAuthorityMember").value;
  const title = $("appointmentAuthorityTitle").value.trim();

  if (!userId || !title) {
    showStatus("Select a member and enter an authority title.", "error");
    return;
  }

  try {
    const { error } = await supabase
      .from("committee_v2_appointment_authorities")
      .upsert({
        user_id: userId,
        authority_title: title,
        status: "active",
        appointed_by: appointmentCurrentUser.id
      }, { onConflict: "user_id" });

    if (error) throw error;

    $("appointmentAuthorityForm").reset();
    $("appointmentAuthorityTitle").value = "Executive Approver";

    await loadAppointmentsWorkspace();

    showStatus(
      "Executive appointment authority granted successfully.",
      "success"
    );
  } catch (error) {
    console.error("Executive authority grant failed:", error);
    showStatus(
      "Could not grant executive authority: " + error.message,
      "error"
    );
  }
}

function installAppointmentsWorkspace() {
  $("appointmentNominationForm")?.addEventListener(
    "submit",
    handleAppointmentNomination
  );

  $("appointmentAuthorityForm")?.addEventListener(
    "submit",
    handleAppointmentAuthorityGrant
  );

  $("appointmentReviewBody")?.addEventListener(
    "click",
    handleAppointmentDecision
  );

  $("appointmentAuthoritiesBody")?.addEventListener(
    "click",
    handleAppointmentAuthority
  );

  $("appointmentsRefreshButton")?.addEventListener(
    "click",
    loadAppointmentsWorkspace
  );

  $("appointmentsHistorySearch")?.addEventListener(
    "input",
    renderAppointmentTables
  );

  loadAppointmentsWorkspace();
}

async function startCommitteeV2() {
  installChartStyles();
  await loadCommitteeAnalytics();
  installHostCommandCentre();
    installGovernanceWorkspace();
  installCommitteeMembersWorkspace();
    installAppointmentsWorkspace();
  
  // Refresh after returning to the tab.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) loadCommitteeAnalytics();
  });

  // Periodic refresh without requiring a page reload.
  window.setInterval(loadCommitteeAnalytics, 60000);
}

startCommitteeV2();
