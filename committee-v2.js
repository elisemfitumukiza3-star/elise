import { createClient } from "@supabase/supabase-js";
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

async function lookupCommitteeAccount() {
  const emailInput = $("hostNewEmail");
  const userIdInput = $("hostNewUserId");
  const nameInput = $("hostNewDisplayName");
  const message = $("hostAccountLookupMessage");
  const findButton = $("hostFindAccountButton");
  const nextButton = $("hostGrantAccessForm")?.querySelector(
    "[data-wizard-next]"
  );

  const email = emailInput?.value.trim().toLowerCase();

  if (!emailInput?.checkValidity()) {
    emailInput?.reportValidity();
    return;
  }

  findButton.disabled = true;
  if (nextButton) nextButton.disabled = true;

  userIdInput.value = "";
  nameInput.value = "";
  message.textContent = "Searching LearnLoop accounts...";

  try {
    const { data, error } = await supabase.functions.invoke(
      "committee-user-lookup",
      { body: { email } }
    );

    if (error) throw error;
    if (!data?.user_id) {
      throw new Error(data?.error || "Account could not be verified.");
    }

    userIdInput.value = data.user_id;
    emailInput.value = data.email || email;
    nameInput.value = data.display_name || "";

    $("hostConfirmMemberName").textContent =
      data.display_name || "LearnLoop account found";
    $("hostConfirmMemberEmail").textContent = data.email || email;

    message.textContent =
      "LearnLoop account verified. You can continue.";

    if (nextButton) nextButton.disabled = false;

  } catch (error) {
    console.error("Committee account lookup:", error);
    message.textContent =
      error.message || "Could not verify this account.";
  } finally {
    findButton.disabled = false;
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


const OFFICE_TESTING_ROLES = [
  {
    key: "vice-chairperson",
    title: "Vice Chairperson",
    mandate: "Governance oversight, institutional structure and coordination.",
    permissions: [
      "governance.office_details.manage",
      "governance.structure.review",
      "departments.manage",
      "teams.manage",
      "reports.manage",
      "decisions.manage",
      "recruitment.manage",
      "responsibilities.manage"
    ]
  },
  {
    key: "secretary-general",
    title: "Secretary General",
    mandate: "Institutional records, meetings, decisions and announcements.",
    permissions: [
      "records.manage",
      "decisions.manage",
      "reports.manage",
      "meetings.manage",
      "announcements.manage",
      "responsibilities.manage"
    ]
  },
  {
    key: "treasurer",
    title: "Treasurer / Finance Officer",
    mandate: "Financial administration and financial reporting.",
    permissions: [
      "finance.manage",
      "reports.manage",
      "responsibilities.manage"
    ]
  },
  {
    key: "education",
    title: "Director of Education",
    mandate: "Education programmes, teams and recruitment.",
    permissions: [
      "education.manage",
      "teams.manage",
      "recruitment.manage",
      "reports.manage",
      "responsibilities.manage"
    ]
  },
  {
    key: "partnerships",
    title: "Director of Partnerships",
    mandate: "Partnership development and coordination.",
    permissions: [
      "partnerships.manage",
      "teams.manage",
      "reports.manage",
      "responsibilities.manage"
    ]
  },
  {
    key: "technology",
    title: "Director of Technology",
    mandate: "Technology operations and technical coordination.",
    permissions: [
      "technology.manage",
      "teams.manage",
      "reports.manage",
      "responsibilities.manage"
    ]
  },
  {
    key: "communications",
    title: "Director of Communications",
    mandate: "Communications, announcements and publications.",
    permissions: [
      "communications.manage",
      "announcements.manage",
      "publications.manage",
      "reports.manage",
      "responsibilities.manage"
    ]
  },
  {
    key: "welfare",
    title: "Director of Welfare & Safeguarding",
    mandate: "Member welfare and institutional safeguarding.",
    permissions: [
      "welfare.manage",
      "safeguarding.manage",
      "reports.manage",
      "responsibilities.manage"
    ]
  }
];



async function renderOfficeTestingPreview(office) {
  if (!hostCurrentUserId) {
    showStatus(
      "Host authority must be verified before testing.",
      "error"
    );
    return;
  }

  const preview = $("officeTestingPreview");
  const title = $("officeTestingPreviewTitle");
  const body = $("officeTestingPreviewBody");

  if (!preview || !title || !body) return;

  title.textContent = office.title;
  preview.hidden = false;
  body.innerHTML = `
    <p>Loading ${escapeHTML(office.title)} workspace...</p>
  `;

  preview.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });

  try {
    // Find the official position record.
    const { data: positions, error: positionError } =
      await supabase
        .from("committee_v2_positions")
        .select("id,title,status")
        .eq("title", office.title)
        .limit(2);

    if (positionError) throw positionError;

    if (!positions?.length) {
      body.innerHTML = `
        <div class="placeholder">
          <h3>Office not registered</h3>
          <p>
            Create the official position in Governance & Leadership
            before loading its workspace.
          </p>
        </div>
      `;
      return;
    }

    if (positions.length > 1) {
      throw new Error(
        "More than one position has this exact title. Resolve the duplicate position records first."
      );
    }

    const position = positions[0];

    // Load records assigned to this office.
    const [
      responsibilitiesResult,
      reportsResult,
      decisionsResult
    ] = await Promise.all([
      supabase
        .from("committee_v2_responsibilities")
        .select("*")
        .eq("office_position_id", position.id)
        .order("created_at", { ascending: false })
        .limit(10),

      supabase
        .from("committee_v2_reports")
        .select("*")
        .eq("office_position_id", position.id)
        .order("created_at", { ascending: false })
        .limit(10),

      supabase
        .from("committee_v2_decisions")
        .select("*")
        .eq("office_position_id", position.id)
        .order("created_at", { ascending: false })
        .limit(10)
    ]);

    if (responsibilitiesResult.error) {
      throw responsibilitiesResult.error;
    }

    if (reportsResult.error) throw reportsResult.error;
    if (decisionsResult.error) throw decisionsResult.error;

    const responsibilities = responsibilitiesResult.data || [];
    const reports = reportsResult.data || [];
    const decisions = decisionsResult.data || [];
    let financeRecordCount = 0;
    let safeguardingCaseCount = 0;
    let viceChairpersonOverview = null;

    if (office.key === "vice-chairperson") {
      const [departmentsResult, positionsResult, appointmentsResult] =
        await Promise.all([
          supabase
            .from("committee_v2_departments")
            .select("id,name,status")
            .order("name"),
          supabase
            .from("committee_v2_positions")
            .select("id,title,status,department_id,recruitment_open")
            .order("title"),
          supabase
            .from("committee_v2_appointments")
            .select("id,position_id,status")
            .eq("status", "active")
        ]);

      if (departmentsResult.error) throw departmentsResult.error;
      if (positionsResult.error) throw positionsResult.error;
      if (appointmentsResult.error) throw appointmentsResult.error;

      const departments = departmentsResult.data || [];
      const positions = positionsResult.data || [];
      const activeAppointments = appointmentsResult.data || [];
      const departmentById = new Map(
        departments.map(item => [item.id, item.name])
      );

      viceChairpersonOverview = {
        departments,
        positions,
        activeAppointments: activeAppointments.length,
        vacantPositions: positions.filter(item =>
          String(item.status || "").toLowerCase() === "vacant"
        ).length,
        openRecruitment: positions.filter(item =>
          item.recruitment_open === true
        ).length,
        departmentById
      };
    }

    if (office.key === "treasurer") {
      const { count, error } = await supabase
        .from("committee_v2_finance_records")
        .select("id", { count: "exact", head: true })
        .eq("office_position_id", position.id);

      if (error) throw error;
      financeRecordCount = count || 0;
    }

    if (office.key === "welfare") {
      const { count, error } = await supabase
        .from("committee_v2_safeguarding_cases")
        .select("id", { count: "exact", head: true })
        .eq("office_position_id", position.id);

      if (error) throw error;
      safeguardingCaseCount = count || 0;
    }
    const activeResponsibilities = responsibilities.filter(item =>
      ["pending", "ongoing"].includes(
        String(item.status || "").toLowerCase()
      )
    ).length;

    const implementedDecisions = decisions.filter(item =>
      String(item.status || "").toLowerCase() === "implemented"
    ).length;

    const restrictedOffice = [
      "treasurer",
      "welfare"
    ].includes(office.key);

    const recordTitle = item =>
      item.title ||
      item.name ||
      item.subject ||
      item.summary ||
      item.description ||
      "Untitled record";

    const recordList = (records, label) => {
      if (!records.length) {
        return `
          <div class="v2-empty">
            No ${label.toLowerCase()} have been recorded for this office yet.
          </div>
        `;
      }

      return `
        <div style="display:grid;gap:10px">
          ${records.map(item => `
          <article
  data-duty-id="${escapeHTML(item.id || "")}"
  data-duty-status="${escapeHTML(item.status || "pending")}"
  style="
              padding:13px;
              border:1px solid #455675;
              border-radius:10px;
              background:#22344f;
            ">
              <strong>${escapeHTML(recordTitle(item))}</strong>
              <p style="margin:7px 0">
                Status:
                ${escapeHTML(item.status || "Not specified")}
              </p>
              <small>
                ${item.created_at
                  ? escapeHTML(new Date(item.created_at).toLocaleDateString())
                  : "Date not available"}
              </small>
            </article>
          `).join("")}
        </div>
      `;
    };

    body.innerHTML = `
      <div class="host-safeguard" style="
        padding:14px;
        margin-bottom:18px;
        border:1px solid #526889;
        border-radius:10px;
        background:#172943;
      ">
        <strong>Host testing mode</strong>
        <p>
          Your authenticated identity remains Platform Host.
          This is a read-only office preview, not impersonation
          of an appointed office holder.
        </p>
      </div>

      <p>${escapeHTML(office.mandate)}</p>

      <div class="host-stat-grid">
        <article class="host-stat-card">
          <span>Office status</span>
          <strong>${escapeHTML(position.status || "Unspecified")}</strong>
        </article>

        <article class="host-stat-card">
          <span>Responsibilities</span>
          <strong>${responsibilities.length}</strong>
        </article>

        <article class="host-stat-card">
          <span>Active responsibilities</span>
          <strong>${activeResponsibilities}</strong>
        </article>

        <article class="host-stat-card">
          <span>Reports</span>
          <strong>${reports.length}</strong>
        </article>

        <article class="host-stat-card">
          <span>Decisions</span>
          <strong>${decisions.length}</strong>
        </article>

        <article class="host-stat-card">
          <span>Implemented decisions</span>
          <strong>${implementedDecisions}</strong>
        </article>
      </div>

     ${office.key === "vice-chairperson" && viceChairpersonOverview ? `
  <section style="margin-top:22px">
    <h3>Governance & institutional oversight</h3>
    <div class="host-stat-grid">
      <article class="host-stat-card">
        <span>Departments</span>
        <strong>${viceChairpersonOverview.departments.length}</strong>
      </article>
      <article class="host-stat-card">
        <span>Leadership positions</span>
        <strong>${viceChairpersonOverview.positions.length}</strong>
      </article>
      <article class="host-stat-card">
        <span>Active appointments</span>
        <strong>${viceChairpersonOverview.activeAppointments}</strong>
      </article>
      <article class="host-stat-card">
        <span>Vacant positions</span>
        <strong>${viceChairpersonOverview.vacantPositions}</strong>
      </article>
      <article class="host-stat-card">
        <span>Recruitment-open positions</span>
        <strong>${viceChairpersonOverview.openRecruitment}</strong>
      </article>
    </div>
    <h4 style="margin:20px 0 10px">Department directory</h4>
    ${viceChairpersonOverview.departments.length ? `
      <div style="display:grid;gap:8px">
        ${viceChairpersonOverview.departments.map(department => `
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:11px 13px;border:1px solid #455675;border-radius:9px;background:#22344f">
            <strong>${escapeHTML(department.name || "Unnamed department")}</strong>
            <span>${escapeHTML(department.status || "Status not set")}</span>
          </div>
        `).join("")}
      </div>
    ` : `<p class="v2-empty">No departments have been registered yet.</p>`}
    <h4 style="margin:20px 0 10px">Leadership position directory</h4>
    ${viceChairpersonOverview.positions.length ? `
      <div style="display:grid;gap:8px">
        ${viceChairpersonOverview.positions.map(item => `
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:11px 13px;border:1px solid #455675;border-radius:9px;background:#22344f">
            <span>
              <strong>${escapeHTML(item.title || "Untitled position")}</strong>
              <small style="display:block;margin-top:4px">${escapeHTML(viceChairpersonOverview.departmentById.get(item.department_id) || "No department assigned")}</small>
            </span>
            <span>${escapeHTML(item.status || "Status not set")}</span>
          </div>
        `).join("")}
      </div>
    ` : `<p class="v2-empty">No leadership positions have been registered yet.</p>`}
  </section>
` : ""}

     ${office.key === "treasurer" ? `
  <section style="margin-top:22px">
    <h3>Finance Office — Protected Preview</h3>
    <div class="host-stat-grid">
      <article class="host-stat-card">
        <span>Financial records</span>
        <strong>${financeRecordCount}</strong>
      </article>
    </div>
    <p class="muted">
      Read-only Host preview. Financial record details are not displayed here.
    </p>
  </section>
` : office.key === "welfare" ? `
  <section style="margin-top:22px">
    <h3>Welfare & Safeguarding — Protected Preview</h3>
    <div class="host-stat-grid">
      <article class="host-stat-card">
        <span>Registered cases</span>
        <strong>${safeguardingCaseCount}</strong>
      </article>
    </div>
    <p class="muted">
      Read-only Host preview. Confidential case details are not displayed here.
    </p>
  </section>
` : `
  <section style="margin-top:22px">
    <h3>Office responsibilities</h3>
    ${recordList(responsibilities, "Responsibilities")}
  </section>
  <section style="margin-top:22px">
    <h3>Office reports</h3>
    ${recordList(reports, "Reports")}
  </section>
  <section style="margin-top:22px">
    <h3>Office decisions</h3>
    ${recordList(decisions, "Decisions")}
  </section>
`}

      <section style="margin-top:22px">
        <h3>Office permission structure</h3>
        <ul>
          ${office.permissions.map(permission => `
            <li>${escapeHTML(permission)}</li>
          `).join("")}
        </ul>
      </section>
    `;

    // Add editable responsibility controls only to offices that are not
    // restricted to a read-only Host preview.
    if (!restrictedOffice) {
      installOfficeResponsibilityActions(body, office, position);
    }
  } catch (error) {
    console.error("Office testing workspace error:", error);

    body.innerHTML = `
      <div class="placeholder">
        <h3>Workspace could not load</h3>
        <p>${escapeHTML(error.message)}</p>
        <p>
          Check the database schema and office-specific access policies.
        </p>
      </div>
    `;
  }
}
function installOfficeResponsibilityActions(body, office, position) {
  const section = [...body.querySelectorAll("section")]
    .find(item =>
      item.querySelector("h3")?.textContent.trim() ===
      "Office responsibilities"
    );

  if (!section) return;

  const records = section.querySelector("div");

  section.insertAdjacentHTML("afterbegin", `
    <form data-office-duty-form
      data-position-id="${escapeHTML(position.id)}"
      data-office-key="${escapeHTML(office.key)}"
      style="
        display:grid;
        gap:12px;
        padding:18px;
        margin-bottom:18px;
        border:1px solid #455675;
        border-radius:12px;
        background:#172943;
      ">
      <h4 style="margin:0">Create responsibility</h4>

      <input name="title" required maxlength="180"
        placeholder="Responsibility title"
        style="padding:12px;border-radius:8px">

      <textarea name="description" rows="3"
        placeholder="Describe the expected work"
        style="padding:12px;border-radius:8px"></textarea>

      <select name="priority"
        style="padding:12px;border-radius:8px">
        <option value="normal">Normal priority</option>
        <option value="low">Low priority</option>
        <option value="high">High priority</option>
        <option value="urgent">Urgent</option>
      </select>

      <label>Due date</label>

      <input type="date" name="due_date">

      <button type="submit"
        style="padding:12px;border:0;border-radius:8px;
        background:#5548e8;color:white;font-weight:700">
        Create responsibility
      </button>

      <p data-duty-message aria-live="polite"></p>
    </form>
  `);

  section.querySelectorAll("article[data-duty-id]").forEach(article => {
    const current = article.dataset.dutyStatus;
    const statuses = ["pending", "ongoing", "completed", "cancelled"];

    article.insertAdjacentHTML("beforeend", `
      <label style="display:block;margin-top:12px">
        Update progress
        <select
          data-duty-status
          data-id="${escapeHTML(article.dataset.dutyId)}"
          data-position-id="${escapeHTML(position.id)}"
          style="display:block;padding:9px;margin-top:6px;border-radius:7px">
          ${statuses.map(status => `
            <option value="${status}"
              ${current === status ? "selected" : ""}>
              ${status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          `).join("")}
        </select>
      </label>
    `);
  });

  if (body.dataset.dutyActionsInstalled === "true") return;
  body.dataset.dutyActionsInstalled = "true";

  body.addEventListener("submit", async event => {
    const form = event.target.closest("[data-office-duty-form]");
    if (!form) return;

    event.preventDefault();

    const message = form.querySelector("[data-duty-message]");
    const button = form.querySelector('button[type="submit"]');
    const title = form.elements.title.value.trim();

    if (!title) {
      message.textContent = "Enter a responsibility title.";
      return;
    }

    button.disabled = true;
    message.textContent = "Saving responsibility...";

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Your session has expired.");

      const payload = {
        office_position_id: form.dataset.positionId,
        title,
        description: form.elements.description.value.trim() || null,
        priority: form.elements.priority.value,
        due_date: form.elements.due_date.value || null,
        status: "pending",
        created_by: user.id
      };

      const { error } = await supabase
        .from("committee_v2_responsibilities")
        .insert(payload);

      if (error) throw error;

      showStatus("Responsibility created successfully.", "success");

      const office = OFFICE_TESTING_ROLES.find(
        item => item.key === form.dataset.officeKey
      );

      if (office) await renderOfficeTestingPreview(office);

    } catch (error) {
      console.error("Responsibility creation:", error);
      message.textContent = error.message;
      button.disabled = false;
    }
  });

  body.addEventListener("change", async event => {
    const select = event.target.closest("select[data-duty-status]");
    if (!select) return;

    select.disabled = true;

    try {
      const completed = select.value === "completed";

      const { data, error } = await supabase
        .from("committee_v2_responsibilities")
        .update({
          status: select.value,
          completed_at: completed ? new Date().toISOString() : null
        })
        .eq("id", select.dataset.id)
        .eq("office_position_id", select.dataset.positionId)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("Update was not authorized or the record was not found.");

      showStatus("Responsibility progress updated.", "success");

      const office = OFFICE_TESTING_ROLES.find(item =>
        item.key === body.querySelector("[data-office-duty-form]")
          ?.dataset.officeKey
      );

      if (office) await renderOfficeTestingPreview(office);

    } catch (error) {
      showStatus("Progress update failed: " + error.message, "error");
      select.disabled = false;
    }
  });
}

function installOfficeTestingAccess() {
  const cards = $("officeTestingCards");

  if (!cards || cards.dataset.installed === "true") return;

  cards.dataset.installed = "true";

  cards.addEventListener("click", event => {
    const button = event.target.closest("[data-office-test]");

    if (!button || !cards.contains(button)) return;

    if (button.dataset.officeTest === "host") {
      const preview = $("officeTestingPreview");
      if (preview) preview.hidden = true;

      $("hostCommandWorkspace")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      showStatus(
        "Platform Host Command Centre selected. Your Host identity and permissions remain unchanged.",
        "success"
      );
      return;
    }

    const office = OFFICE_TESTING_ROLES.find(
      item => item.key === button.dataset.officeTest
    );

    if (!office) return;

    renderOfficeTestingPreview(office);
  });

  $("officeTestingExit")?.addEventListener("click", () => {
    $("officeTestingPreview").hidden = true;
    cards.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
  });
}

function installHostCommandCentre() {
  installHostStyles();
  installOfficeTestingAccess();

  const form = $("hostGrantAccessForm");

  installLearnLoopFormWizard(form);

  form?.addEventListener("submit", handleHostGrantAccess);

  $("hostAccessTableBody")?.addEventListener(
    "click",
    handleHostAccessAction
  );

  $("hostAccessSearch")?.addEventListener(
    "input",
    renderHostAccessDirectory
  );

  $("hostRefreshButton")?.addEventListener(
    "click",
    loadHostCommandCentre
  );

  $("hostFindAccountButton")?.addEventListener(
    "click",
    lookupCommitteeAccount
  );

  $("hostNewEmail")?.addEventListener("input", () => {
    $("hostNewUserId").value = "";
    $("hostNewDisplayName").value = "";

    $("hostConfirmMemberName").textContent =
      "Account not verified";

    $("hostConfirmMemberEmail").textContent = "";

    $("hostAccountLookupMessage").textContent =
      "Verify the new email address before continuing.";

    const next = form?.querySelector("[data-wizard-next]");
    if (next) next.disabled = true;
  });

  form?.addEventListener("reset", () => {
    const next = form.querySelector("[data-wizard-next]");
    if (next) next.disabled = true;

    $("hostNewUserId").value = "";
    $("hostAccountLookupMessage").textContent = "";

    $("hostConfirmMemberName").textContent =
      "Account not verified";

    $("hostConfirmMemberEmail").textContent = "";
  });

  loadHostCommandCentre();
}


let governancePositions = [];
let governanceDepartments = [];
let governanceAppointments = [];
let governanceCanEditDetails = false;
let governanceIsHost = false;

const GOVERNANCE_PROTECTED_OFFICES = [
  "vice chairperson",
  "secretary general",
  "treasurer / finance officer",
  "director of education",
  "director of partnerships",
    "director of technology",
  "director of communications",
  "director of welfare & safeguarding"
];

function isGovernanceProtectedOffice(position) {
  return GOVERNANCE_PROTECTED_OFFICES.includes(
    String(position?.title || "").trim().toLowerCase()
  );
}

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

       const editAction =
      governanceCanEditDetails && !isGovernanceProtectedOffice(position)
        ? `
          <button data-governance-action="edit"
            data-id="${escapeHTML(position.id)}">
            Edit details
          </button>
        `
        : "";

    let statusAction = "";

    if (governanceIsHost) {
      if (position.status === "occupied") {
        statusAction = `<span class="host-role-host">Managed by appointment</span>`;
      } else if (position.status === "suspended") {
        statusAction = `
          <button data-governance-action="restore"
            data-id="${escapeHTML(position.id)}">
            Restore office
          </button>
        `;
      } else {
        statusAction = `
          <button class="suspend"
            data-governance-action="suspend"
            data-id="${escapeHTML(position.id)}">
            Suspend office
          </button>
        `;
      }
    } else {
      statusAction = `<span class="muted">Host-controlled status</span>`;
    }

    const action = `${editAction}${statusAction}`;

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

    governanceIsHost =
      access?.access_role === "host" &&
      access?.status === "active";

    const { data: canEdit, error:permissionError } =
      await supabase.rpc(
        "committee_v2_has_permission_v1",
        { p_permission_key:"governance.office_details.manage" }
      );

    if (permissionError) throw permissionError;

    governanceCanEditDetails = Boolean(canEdit);

    if (!governanceIsHost && !governanceCanEditDetails) {
      workspace.hidden = true;
      message.textContent =
        "This workspace requires an authorised Host or senior office appointment.";
      return;
    }

    if (governanceIsHost) {
      hostCurrentUserId = user.id;
    }

    workspace.hidden = false;

    const createForm = $("governancePositionForm");
    if (createForm?.closest(".panel")) {
      createForm.closest(".panel").hidden = !governanceIsHost;
    }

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
function closeGovernancePositionEditor() {
  const modal = $("governanceEditModal");
  if (modal) {
    modal.hidden = true;
    modal.style.display = "none";
  }
}

function openGovernancePositionEditor(position) {
  if (!position || !governanceCanEditDetails) return;

  if (isGovernanceProtectedOffice(position)) {
    showStatus(
      "Only the Platform Host can edit a senior leadership office.",
      "error"
    );
    return;
  }

  $("governanceEditPositionId").value = position.id;
  $("governanceEditTitle").textContent = position.title;
  $("governanceEditDescription").value = position.description || "";

  const departmentSelect = $("governanceEditDepartment");

  departmentSelect.innerHTML = `
    <option value="">No department assigned</option>
    ${governanceDepartments.map(department => `
      <option value="${escapeHTML(department.id)}">
        ${escapeHTML(department.name)}
      </option>
    `).join("")}
  `;

  departmentSelect.value = position.department_id || "";

  $("governanceEditMessage").textContent = "";

  const modal = $("governanceEditModal");
  modal.hidden = false;
  modal.style.display = "flex";
}

async function handleGovernancePositionEdit(event) {
  event.preventDefault();

  const positionId = $("governanceEditPositionId").value;
  const departmentId =
    $("governanceEditDepartment").value || null;
  const description =
    $("governanceEditDescription").value.trim();

  const button = $("governanceEditSave");
  const message = $("governanceEditMessage");

  if (!positionId) {
    message.textContent = "No office was selected.";
    return;
  }

  button.disabled = true;
  button.textContent = "Saving changes...";
  message.textContent = "Updating official office details...";

  try {
    const { data, error } = await supabase.rpc(
      "committee_v2_update_position_details_v1",
      {
        p_position_id:positionId,
        p_department_id:departmentId,
        p_description:description || null
      }
    );

    if (error) throw error;
    if (!data?.success) {
      throw new Error("The office update was not confirmed.");
    }

    closeGovernancePositionEditor();

    await loadGovernanceWorkspace();

    showStatus(
      "Office details updated successfully. The governance record and audit log have been updated.",
      "success"
    );

  } catch (error) {
    console.error("Office details update failed:", error);
    message.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Save office changes";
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
  if (button.dataset.governanceAction === "edit") {
    openGovernancePositionEditor(position);
    return;
  }

  if (!governanceIsHost) {
    showStatus(
      "Only the Platform Host can change office status.",
      "error"
    );
    return;
  }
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
  installLearnLoopFormWizard($("governancePositionForm"));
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
  $("governanceEditForm")?.addEventListener(
    "submit",
    handleGovernancePositionEdit
  );

  $("governanceEditClose")?.addEventListener(
    "click",
    closeGovernancePositionEditor
  );

  $("governanceEditCancel")?.addEventListener(
    "click",
    closeGovernancePositionEditor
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
let officeAssistantRecords = [];
let appointmentNotificationRecords = [];
let appointmentsCurrentUserId = null;
let appointmentsIsHost = false;
let appointmentsOwnOffices = [];

const SENIOR_OFFICE_TITLES = [
  "vice chairperson",
  "secretary general",
  "treasurer / finance officer",
  "director of education",
  "director of partnerships",
  "director of technology",
  "director of communications",
  "director of welfare & safeguarding"
];

function isSeniorOffice(position) {
  return SENIOR_OFFICE_TITLES.includes(
    String(position?.title || "").trim().toLowerCase()
  );
}

function getAppointmentPosition(appointment) {
  return appointmentPositions.find(
    position => position.id === appointment.position_id
  );
}

function getAppointmentMember(userId) {
  return appointmentMembers.find(
    member => member.user_id === userId
  );
}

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

    appointmentsCurrentUserId = user.id;

    const { data: access, error: accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (accessError) throw accessError;

    appointmentsIsHost =
      access?.access_role === "host" &&
      access?.status === "active";

    const [
      membersResult,
      positionsResult,
      appointmentsResult,
      assistantsResult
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
        .from("committee_v2_office_assistants")
        .select("*")
        .order("created_at", { ascending: false })
    ]);

    if (membersResult.error) throw membersResult.error;
    if (positionsResult.error) throw positionsResult.error;
    if (appointmentsResult.error) throw appointmentsResult.error;
    if (assistantsResult.error) throw assistantsResult.error;

    appointmentMembers = membersResult.data || [];
    appointmentPositions = positionsResult.data || [];
    appointmentRecords = appointmentsResult.data || [];
    officeAssistantRecords = assistantsResult.data || [];
appointmentNotificationRecords = [];

if (appointmentsIsHost) {
  const { data: notifications, error:notificationError } =
    await supabase
      .from("committee_v2_appointment_notifications")
      .select("id,appointment_id,recipient_email,status,attempts,last_error,sent_at,updated_at")
      .order("created_at", { ascending:false });

  if (notificationError) throw notificationError;

  appointmentNotificationRecords = notifications || [];
}
    appointmentsOwnOffices = appointmentRecords.filter(item => {
      const position = getAppointmentPosition(item);

      return (
        item.user_id === user.id &&
        item.status === "active" &&
        isSeniorOffice(position)
      );
    });

    if (!appointmentsIsHost && !appointmentsOwnOffices.length) {
      workspace.hidden = true;
      message.textContent =
        "This workspace is available to the Platform Host and appointed senior office holders.";
      return;
    }

    workspace.hidden = false;

    const hostPanel = $("seniorAppointmentHostPanel");
    if (hostPanel) hostPanel.hidden = !appointmentsIsHost;

    const assistantPanel = $("officeAssistantPanel");
    if (assistantPanel) {
      assistantPanel.hidden = appointmentsOwnOffices.length === 0;
    }

    renderAppointmentOptions();
    renderAppointmentTables();
    renderOfficeAssistantWorkspace();
    renderAppointmentNotifications();

    const seniorAppointments = appointmentRecords.filter(item =>
      isSeniorOffice(getAppointmentPosition(item))
    );

    const seniorPositions = appointmentPositions.filter(isSeniorOffice);

    $("appointmentsActiveCount").textContent =
      seniorAppointments.filter(item => item.status === "active").length;

    $("appointmentsVacantCount").textContent =
      seniorPositions.filter(item => item.status === "vacant").length;

    $("appointmentsEligibleCount").textContent =
      appointmentMembers.length;

    message.textContent =
      `${appointmentsIsHost ? "Host appointment command" : "Senior office workspace"} updated · ${new Date().toLocaleTimeString()}`;

  } catch (error) {
    console.error("Appointments workspace error:", error);
    workspace.hidden = true;
    message.textContent =
      "Appointments could not load: " + error.message;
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
          ${escapeHTML(member.display_name || member.email || member.user_id)}
          ${member.legacy_role ? " — " + escapeHTML(member.legacy_role) : ""}
        </option>
      `).join("")}
    `;
    memberSelect.disabled = appointmentMembers.length === 0;
  }

  if (positionSelect) {
    const isVacant = position =>
      String(position.status || "").trim().toLowerCase() === "vacant";

    positionSelect.innerHTML = `
      <option value="">Select a leadership office</option>
      ${appointmentPositions.map(position => `
        <option
          value="${escapeHTML(position.id)}"
          ${isVacant(position) ? "" : "disabled"}
        >
          ${escapeHTML(position.title)}
          — ${isVacant(position) ? "Available" : escapeHTML(position.status || "Unavailable")}
        </option>
      `).join("")}
    `;

    positionSelect.disabled = appointmentPositions.length === 0;
  }

  if (!appointmentPositions.length) {
    $("appointmentsMessage").textContent =
      "No leadership office records were returned. Check the Governance workspace.";
  } else if (!appointmentPositions.some(position =>
    String(position.status || "").trim().toLowerCase() === "vacant"
  )) {
    $("appointmentsMessage").textContent =
      "Leadership offices were loaded, but none currently have vacant status. Check their status in Governance.";
  }
}

function renderAppointmentTables() {
  const activeBody = $("appointmentsActiveBody");
  const historyBody = $("appointmentsHistoryBody");

  const seniorAppointments = appointmentRecords.filter(item =>
    isSeniorOffice(getAppointmentPosition(item))
  );

  const active = seniorAppointments.filter(
    item => item.status === "active"
  );

  if (activeBody) {
    activeBody.innerHTML = active.length
      ? active.map(item => {
          const position = getAppointmentPosition(item);
          const member = getAppointmentMember(item.user_id);

          return `
            <tr>
              <td>${escapeHTML(
                item.appointee_name ||
                member?.display_name ||
                member?.email ||
                "Former member"
              )}</td>
              <td>${escapeHTML(position?.title || "Position unavailable")}</td>
              <td>${escapeHTML(item.start_date || "—")}</td>
              <td>${escapeHTML(item.end_date || "Open term")}</td>
              <td><span class="host-status-active">Active</span></td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="5">No senior leadership appointments yet.</td></tr>`;
  }

  const query = (
    $("appointmentsHistorySearch")?.value || ""
  ).trim().toLowerCase();

  const filtered = seniorAppointments.filter(item => {
    const position = getAppointmentPosition(item);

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
          const position = getAppointmentPosition(item);

          return `
            <tr>
              <td>${escapeHTML(item.appointee_name || "Member")}</td>
              <td>${escapeHTML(position?.title || "Position unavailable")}</td>
              <td>${escapeHTML(item.start_date || "—")}</td>
              <td>${escapeHTML(item.end_date || "—")}</td>
              <td>${escapeHTML(item.status || "—")}</td>
              <td>${item.created_at
                ? new Date(item.created_at).toLocaleDateString()
                : "—"}</td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="6">No appointment history found.</td></tr>`;
  }
}
function renderAppointmentNotifications() {
  const panel = $("appointmentNotificationsPanel");
  const body = $("appointmentNotificationsBody");

  if (!panel || !body) return;

  panel.hidden = !appointmentsIsHost;

  if (!appointmentsIsHost) return;

  const records = appointmentRecords.filter(item =>
    isSeniorOffice(getAppointmentPosition(item))
  );

  if (!records.length) {
    body.innerHTML = `
      <tr><td colspan="7">
        No senior appointment records are available yet.
      </td></tr>
    `;
    return;
  }

  body.innerHTML = records.map(appointment => {
    const position = getAppointmentPosition(appointment);
    const member = getAppointmentMember(appointment.user_id);

    const notification = appointmentNotificationRecords.find(
      item => item.appointment_id === appointment.id
    );

    const email = notification?.recipient_email || member?.email || "";
    const status = notification?.status || "not_sent";

    let statusLabel = "Not yet notified";
    let action = "Send email";

    if (status === "sent") {
      statusLabel = "Sent successfully";
      action = "";
    } else if (status === "failed") {
      statusLabel = "Delivery failed";
      action = "Retry email";
    } else if (status === "pending") {
      statusLabel = "Pending — review required";
      action = "";
    }

    return `
      <tr>
        <td>${escapeHTML(
          appointment.appointee_name ||
          member?.display_name ||
          "Committee member"
        )}</td>
        <td>${escapeHTML(position?.title || "Office unavailable")}</td>
        <td>${escapeHTML(email || "Email unavailable")}</td>
        <td>
          <span class="host-status-${status === "sent" ? "active" : "pending"}">
            ${escapeHTML(statusLabel)}
          </span>
          ${notification?.last_error ? `
            <small style="display:block;color:#a33;margin-top:5px">
              ${escapeHTML(notification.last_error)}
            </small>
          ` : ""}
        </td>
        <td>${Number(notification?.attempts || 0)}</td>
        <td>${notification?.sent_at
          ? new Date(notification.sent_at).toLocaleString()
          : "—"}</td>
        <td>
          ${action ? `
            <button type="button"
              data-appointment-notification="${escapeHTML(appointment.id)}">
              ${action}
            </button>
          ` : "—"}
        </td>
      </tr>
    `;
  }).join("");
}
function renderOfficeAssistantWorkspace() {
  const body = $("officeAssistantsBody");
  const title = $("officeAssistantAuthorityTitle");
  const description = $("officeAssistantAuthorityDescription");

  if (!body) return;

  const selectedOfficeId =
    $("officeAssistantLeaderAppointment")?.value ||
    (appointmentsOwnOffices.length === 1
      ? appointmentsOwnOffices[0].id
      : "");

  const selectedOffice = appointmentsOwnOffices.find(
    item => item.id === selectedOfficeId
  );

  const position = selectedOffice
    ? getAppointmentPosition(selectedOffice)
    : null;

  if (title) {
    title.textContent = position?.title || "Your leadership office";
  }

  if (description) {
    description.textContent = position
      ? `You may appoint and manage assistants for ${position.title} only.`
      : "Select your active office to manage its assistants.";
  }

  const records = officeAssistantRecords.filter(item =>
    item.leader_appointment_id === selectedOfficeId
  );

  body.innerHTML = records.length
    ? records.map(item => {
        const member = getAppointmentMember(item.assistant_user_id);

        return `
          <tr>
            <td>${escapeHTML(
              member?.display_name ||
              member?.email ||
              item.assistant_user_id
            )}</td>
            <td>
  ${escapeHTML(item.responsibilities || "Not specified")}
  <br>
  <small>
    Permissions:
    ${escapeHTML(
      (item.permission_keys || []).join(", ") || "None assigned"
    )}
  </small>
</td>
            <td>${item.created_at
              ? new Date(item.created_at).toLocaleDateString()
              : "—"}</td>
            <td>${escapeHTML(item.status || "—")}</td>
            <td>
              ${item.status === "active" ? `
                <button type="button"
                  class="host-refresh-button"
                  data-end-office-assistant="${escapeHTML(item.id)}">
                  End appointment
                </button>
              ` : "—"}
            </td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="5">No assistants recorded for this office yet.</td></tr>`;
}


async function handleGrantAppointment(event) {
  event.preventDefault();

  if (!appointmentsIsHost) {
    showStatus("Only the Platform Host can appoint senior leaders.", "error");
    return;
  }

  const form = $("grantAppointmentForm");
  const button = $("grantAppointmentButton");
  const userId = $("appointmentMember").value;
  const positionId = $("appointmentPosition").value;
  const startDate = $("appointmentStartDate").value;
  const endDate = $("appointmentEndDate").value || null;
  const mandate = $("appointmentMandate").value.trim();

  const member = appointmentMembers.find(item => item.user_id === userId);
  const position = appointmentPositions.find(item => item.id === positionId);

  if (!member || !position || !isSeniorOffice(position)) {
    showStatus("Select an active member and one of the eight senior offices.", "error");
    return;
  }

  if (String(position.status || "").trim().toLowerCase() !== "vacant") {
    showStatus("This office is not vacant. Refresh the workspace.", "error");
    return;
  }

  if (!startDate || (endDate && endDate < startDate)) {
    showStatus("Check the appointment dates.", "error");
    return;
  }

  if (appointmentRecords.some(item =>
    item.position_id === positionId && item.status === "active"
  )) {
    showStatus("This office already has an active appointment.", "error");
    await loadAppointmentsWorkspace();
    return;
  }

  button.disabled = true;
  button.textContent = "Processing appointment...";

  let appointmentId = null;
  let positionUpdated = false;

  try {
    const appointeeName =
      member.display_name || member.email || "Committee member";

    const { data: appointment, error: appointmentError } =
      await supabase
        .from("committee_v2_appointments")
        .insert({
          position_id: positionId,
          user_id: userId,
          appointee_name: appointeeName,
          start_date: startDate,
          end_date: endDate,
          mandate: mandate || null,
          status: "active"
        })
        .select("id")
        .single();

    if (appointmentError) throw appointmentError;

    appointmentId = appointment.id;

    const { data: updatedPosition, error: positionError } =
      await supabase
        .from("committee_v2_positions")
        .update({ status: "occupied" })
        .eq("id", positionId)
        .eq("status", "vacant")
        .select("id")
        .maybeSingle();

    if (positionError) throw positionError;
    if (!updatedPosition) {
      throw new Error("The office was no longer vacant.");
    }

    positionUpdated = true;

    await recordHostAudit(
      "leadership_member_appointed",
      appointmentId,
      {
        user_id: userId,
        appointee_name: appointeeName,
        position_id: positionId,
        position_title: position.title,
        start_date: startDate,
        end_date: endDate,
        mandate,
        appointment_authority: "platform_host"
      }
    );

  } catch (error) {
    console.error("Appointment recording failed:", error);

    if (appointmentId) {
      if (positionUpdated) {
        await supabase
          .from("committee_v2_positions")
          .update({ status: "vacant" })
          .eq("id", positionId)
          .eq("status", "occupied");
      }

      await supabase
        .from("committee_v2_appointments")
        .delete()
        .eq("id", appointmentId);
    }

    await loadAppointmentsWorkspace();

    showStatus(
      "Appointment could not be completed: " + error.message,
      "error"
    );
    button.disabled = false;
    button.textContent = "Confirm Host Appointment";
    return;
  }

  // The appointment is now recorded. Email failure must not undo it.
  let emailMessage = "Official email delivery needs attention.";
  let emailType = "error";

  try {
    const { data: emailResult, error: emailError } =
      await supabase.functions.invoke(
        "send-committee-appointment",
        {
          body: { appointment_id: appointmentId }
        }
      );

    if (!emailError && emailResult?.success) {
      emailMessage = emailResult.already_sent
        ? "The official notification was already sent."
        : "Official appointment email sent to " + member.email;
      emailType = "success";
    } else {
      console.error("Appointment email failed:", emailError || emailResult);
    }
  } catch (emailError) {
    console.error("Appointment email error:", emailError);
  }

  form.reset();

  await Promise.all([
    loadAppointmentsWorkspace(),
    loadGovernanceWorkspace()
  ]);

  showStatus(
    `${member.display_name || member.email} appointed as ${position.title}. ${emailMessage}`,
    emailType
  );

  button.disabled = false;
  button.textContent = "Confirm Host Appointment";
}
async function handleAppointmentNotificationRetry(appointmentId, button) {
  if (!appointmentsIsHost) {
    showStatus("Only the Platform Host can send appointment notifications.", "error");
    return;
  }

  const appointment = appointmentRecords.find(
    item => item.id === appointmentId
  );

  if (!appointment || !isSeniorOffice(getAppointmentPosition(appointment))) {
    showStatus("The selected senior appointment could not be found.", "error");
    return;
  }

  const existing = appointmentNotificationRecords.find(
    item => item.appointment_id === appointmentId
  );

  if (existing?.status === "sent" || existing?.status === "pending") {
    showStatus(
      "This notification is already sent or pending review. It will not be sent again automatically.",
      "error"
    );
    return;
  }

  if (!confirm("Send or retry the official appointment email for this office holder?")) {
    return;
  }

  button.disabled = true;
  button.textContent = "Sending...";

  try {
    const { data, error } = await supabase.functions.invoke(
      "send-committee-appointment",
      {
        body: { appointment_id: appointmentId }
      }
    );

    if (error) throw error;
    if (!data?.success) {
      throw new Error(data?.error || "The email provider did not confirm delivery.");
    }

    await loadAppointmentsWorkspace();

    showStatus(
      data.already_sent
        ? "The notification was already sent."
        : "The appointment notification was sent successfully.",
      "success"
    );

  } catch (error) {
    console.error("Appointment notification action failed:", error);
    showStatus("Notification could not be sent: " + error.message, "error");
    button.disabled = false;
    button.textContent = existing?.status === "failed"
      ? "Retry email"
      : "Send email";
  }
}


async function handleOfficeAssistantSubmit(event) {
  event.preventDefault();

  const officeId = $("officeAssistantLeaderAppointment").value;
  const assistantId = $("officeAssistantMember").value;

  const responsibilities =
    $("officeAssistantResponsibilities").value.trim();

  const permissionKeys = [
    ...document.querySelectorAll(
      'input[name="assistantPermission"]:checked'
    )
  ].map(input => input.value);

  const ownOffice = appointmentsOwnOffices.find(
    item => item.id === officeId
  );

  if (!ownOffice || ownOffice.status !== "active") {
    showStatus(
      "You can only appoint assistants to your own active office.",
      "error"
    );
    return;
  }

  if (!assistantId || assistantId === appointmentsCurrentUserId) {
    showStatus("Select another active Committee member.", "error");
    return;
  }

  if (!permissionKeys.length) {
    showStatus(
      "Select at least one delegated permission.",
      "error"
    );
    return;
  }

  const allowedPermissions = [
    "responsibilities.manage",
    "reports.manage",
    "decisions.manage"
  ];

  if (!permissionKeys.every(key => allowedPermissions.includes(key))) {
    showStatus("Invalid delegated permission selected.", "error");
    return;
  }

  const button = $("officeAssistantSubmit");
  button.disabled = true;
  button.textContent = "Recording appointment...";

  try {
    // Existing secure appointment workflow
    const { error } = await supabase.rpc(
      "committee_v2_appoint_office_assistant_v1",
      {
        p_leader_appointment_id: officeId,
        p_assistant_user_id: assistantId,
        p_responsibilities: responsibilities || null
      }
    );

    if (error) throw error;

    // Retrieve the assistant record created for this office.
    const { data: assistant, error: lookupError } = await supabase
      .from("committee_v2_office_assistants")
      .select("id")
      .eq("leader_appointment_id", officeId)
      .eq("assistant_user_id", assistantId)
      .eq("status", "active")
      .is("ended_at", null)
      .order("created_at", { ascending:false })
      .limit(1)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (!assistant) {
      throw new Error(
        "Appointment recorded, but the assistant record could not be retrieved."
      );
    }

    // Grant only the selected permissions.
    const { data: permissionSaved, error: permissionError } =
      await supabase.rpc(
        "committee_v2_set_assistant_permissions_v1",
        {
          p_assistant_record_id: assistant.id,
          p_permission_keys: permissionKeys
        }
      );

    if (permissionError) throw permissionError;
    if (permissionSaved !== true) {
      throw new Error("Delegated permissions were not confirmed.");
    }

    $("officeAssistantForm").reset();

    await loadAppointmentsWorkspace();

    showStatus(
      "Assistant appointed successfully. Selected permissions have been assigned.",
      "success"
    );

  } catch (error) {
    console.error("Office assistant appointment failed:", error);

    showStatus(
      "Assistant appointment or permission assignment failed: " +
      error.message,
      "error"
    );

  } finally {
    button.disabled = false;
    button.textContent = "Appoint Office Assistant";
  }
}

async function handleEndOfficeAssistant(assistantRecordId) {
  if (!assistantRecordId) return;

  if (!confirm("End this assistant's appointment in your office?")) {
    return;
  }

  try {
    const { error } = await supabase.rpc(
      "committee_v2_end_office_assistant_v1",
      {
        p_assistant_record_id: assistantRecordId
      }
    );

    if (error) throw error;

    await loadAppointmentsWorkspace();

    showStatus("The office assistant appointment has ended.", "success");

  } catch (error) {
    console.error("Ending assistant appointment failed:", error);

    showStatus(
      "Could not end this assistant appointment: " + error.message,
      "error"
    );
  }
}

function installAppointmentsWorkspace() {
  $("grantAppointmentForm")?.addEventListener(
    "submit",
    handleGrantAppointment
  );

  $("officeAssistantForm")?.addEventListener(
    "submit",
    handleOfficeAssistantSubmit
  );

  $("appointmentsRefreshButton")?.addEventListener(
    "click",
    loadAppointmentsWorkspace
  );

  $("appointmentsHistorySearch")?.addEventListener(
    "input",
    renderAppointmentTables
  );

  $("officeAssistantLeaderAppointment")?.addEventListener(
    "change",
    renderOfficeAssistantWorkspace
  );

  $("officeAssistantsBody")?.addEventListener("click", event => {
    const button = event.target.closest("[data-end-office-assistant]");
    if (!button) return;

    handleEndOfficeAssistant(
      button.dataset.endOfficeAssistant
    );
  });

    $("appointmentNotificationsRefresh")?.addEventListener(
    "click",
    loadAppointmentsWorkspace
  );

  $("appointmentNotificationsBody")?.addEventListener("click", event => {
    const button = event.target.closest(
      "button[data-appointment-notification]"
    );

    if (!button) return;

    handleAppointmentNotificationRetry(
      button.dataset.appointmentNotification,
      button
    );
  });
  loadAppointmentsWorkspace();
}
// ============================================
// RECRUITMENT & VACANCIES WORKSPACE
// ============================================

let recruitmentPositions = [];
let recruitmentApplications = [];
let recruitmentCurrentUser = null;
let recruitmentCanManage = false;

function recruitmentIsSenior(position) {
  return isSeniorOffice(position);
}

function renderRecruitmentWorkspace() {
  const today = new Date().toISOString().slice(0, 10);
  const openPositions = recruitmentPositions.filter(position =>
    position.status === "vacant" && position.recruitment_open &&
    (!position.recruitment_deadline || position.recruitment_deadline >= today)
  );
  const closedPositions = recruitmentPositions.filter(position =>
    !openPositions.some(open => open.id === position.id)
  );
  const count = status => recruitmentApplications.filter(item => item.status === status).length;
  const setText = (id, value) => { const node = $(id); if (node) node.textContent = value; };
  setText("recruitmentVacancyCount", openPositions.length);
  setText("recruitmentApplicationCount", recruitmentApplications.length);
  setText("recruitmentPendingCount", recruitmentApplications.filter(item => ["submitted", "reviewing"].includes(item.status)).length);
  setText("recruitmentSelectedCount", count("selected"));
  setText("recruitmentOpenKpi", openPositions.length);
  setText("recruitmentApplicationsKpi", recruitmentApplications.length);
  setText("recruitmentShortlistedKpi", count("shortlisted"));
  setText("recruitmentAwaitingKpi", recruitmentApplications.filter(item => ["submitted", "reviewing"].includes(item.status)).length);
  const createButton = $("recruitmentCreateVacancy");
  if (createButton) createButton.hidden = !recruitmentCanManage;

  const positionSelect = $("recruitmentPosition");
  if (positionSelect) {
    const manageable = recruitmentPositions.filter(position => position.status === "vacant" && (!recruitmentIsSenior(position) || appointmentsIsHost));
    positionSelect.innerHTML = `<option value="">Select a vacant office</option>${manageable.map(position => `<option value="${escapeHTML(position.id)}">${escapeHTML(position.title)}</option>`).join("")}`;
  }
  const applySelect = $("recruitmentApplyPosition");
  if (applySelect) applySelect.innerHTML = `<option value="">Select an available vacancy</option>${openPositions.map(position => `<option value="${escapeHTML(position.id)}">${escapeHTML(position.title)}</option>`).join("")}`;

  const vacancyCard = position => {
    const isOpen = openPositions.some(item => item.id === position.id);
    const applicantCount = recruitmentApplications.filter(item => item.position_id === position.id).length;
    return `<article class="ll-vacancy-card"><div class="ll-vacancy-icon">▣</div><div class="ll-vacancy-main"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><strong>${escapeHTML(position.title)}</strong><span class="ll-vacancy-status" style="${isOpen ? "" : "background:#fff2df;color:#a46513"}">${isOpen ? "OPEN" : "CLOSED / DRAFT"}</span></div><p>${escapeHTML(position.recruitment_description || position.description || "No vacancy description provided.")}</p><div class="ll-vacancy-meta"><span>${applicantCount} applications</span><span>Deadline: ${escapeHTML(position.recruitment_deadline || "Not specified")}</span></div>${recruitmentCanManage && position.status === "vacant" ? `<div class="ll-vacancy-actions"><button type="button" data-vacancy-toggle="${escapeHTML(position.id)}" data-open="${isOpen ? "false" : "true"}">${isOpen ? "Close vacancy" : "Publish / reopen"}</button></div>` : ""}</div></article>`;
  };
  const vacancyList = $("recruitmentVacancyList");
  if (vacancyList) vacancyList.innerHTML = recruitmentPositions.length ? recruitmentPositions.map(vacancyCard).join("") : `<p class="muted">No committee vacancies yet. Authorised officers can create and publish the first vacancy.</p>`;
  const archived = $("recruitmentArchivedList");
  if (archived) archived.innerHTML = closedPositions.length ? closedPositions.map(vacancyCard).join("") : `<p class="muted">There are no closed vacancies.</p>`;

  const applicationRows = items => items.length ? items.map(application => {
    const position = recruitmentPositions.find(item => item.id === application.position_id);
    const finalStatus = ["selected", "rejected", "withdrawn"].includes(application.status);
    const date = application.created_at ? new Date(application.created_at).toLocaleDateString() : "—";
    const actions = finalStatus ? "Finalised" : recruitmentCanManage ? `<div class="ll-vacancy-actions"><button type="button" data-recruitment-review="reviewing" data-id="${escapeHTML(application.id)}">Review</button><button type="button" data-recruitment-review="shortlisted" data-id="${escapeHTML(application.id)}">Shortlist</button><button type="button" data-recruitment-review="selected" data-id="${escapeHTML(application.id)}">Select</button><button type="button" data-recruitment-review="rejected" data-id="${escapeHTML(application.id)}">Reject</button></div>` : application.applicant_user_id === recruitmentCurrentUser?.id ? `<button type="button" class="ll-app-action" data-recruitment-withdraw="${escapeHTML(application.id)}">Withdraw application</button>` : "—";
    return `<tr><td><strong>${escapeHTML(application.applicant_name || "Applicant")}</strong><small style="display:block">${escapeHTML(application.applicant_email || "")}</small></td><td>${escapeHTML(position?.title || "Position unavailable")}</td><td>${escapeHTML(application.application_reference || "—")}</td><td>${escapeHTML(application.qualifications || "Not supplied")}</td><td><span class="ll-vacancy-status">${escapeHTML(application.status || "submitted")}</span></td><td>${date}</td><td>${actions}</td></tr>`;
  }).join("") : `<tr><td colspan="7">No applications in this view.</td></tr>`;
  const body = $("recruitmentApplicationsBody");
  if (body) body.innerHTML = applicationRows(recruitmentApplications.filter(item => item.status !== "withdrawn"));
  const withdrawn = $("recruitmentWithdrawnBody");
  if (withdrawn) withdrawn.innerHTML = recruitmentApplications.filter(item => item.status === "withdrawn").map(item => {
    const pos = recruitmentPositions.find(p => p.id === item.position_id);
    return `<tr><td>${escapeHTML(item.applicant_name || "Applicant")}</td><td>${escapeHTML(pos?.title || "—")}</td><td>${escapeHTML(item.application_reference || "—")}</td><td>${item.created_at ? new Date(item.created_at).toLocaleDateString() : "—"}</td></tr>`;
  }).join("") || `<tr><td colspan="4">No withdrawn applications.</td></tr>`;
}

async function loadRecruitmentWorkspace() {
  const message = $("recruitmentMessage");

  try {
    const { data: { user }, error:userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Please sign in first.");

    recruitmentCurrentUser = user;

    const { data: access, error:accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (accessError) throw accessError;

    appointmentsIsHost =
      access?.access_role === "host" &&
      access?.status === "active";

    const { data: permission, error:permissionError } =
      await supabase.rpc(
        "committee_v2_has_permission_v1",
        { p_permission_key:"recruitment.manage" }
      );

    if (permissionError) throw permissionError;

    recruitmentCanManage =
      appointmentsIsHost || Boolean(permission);

    const [positionsResult, applicationsResult] =
      await Promise.all([
        supabase.from("committee_v2_positions")
          .select("id,title,status,department_id,description,recruitment_open,recruitment_deadline,recruitment_description")
          .order("title"),

        supabase.from("committee_v2_recruitment")
          .select("*")
          .order("created_at", { ascending:false })
      ]);

    if (positionsResult.error) throw positionsResult.error;
    if (applicationsResult.error) throw applicationsResult.error;

    recruitmentPositions = positionsResult.data || [];

    const allApplications = applicationsResult.data || [];

    recruitmentApplications = recruitmentCanManage
      ? allApplications
      : allApplications.filter(item =>
          item.applicant_user_id === user.id
        );

    $("recruitmentManagementPanel").hidden = !recruitmentCanManage;
    $("recruitmentReviewPanel").hidden = !recruitmentCanManage;

    const name =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split("@")[0] ||
      "";

   if (
  $("recruitmentApplicantName") &&
  !$("recruitmentApplicantName").value
) {
  $("recruitmentApplicantName").value = name;
}
    renderRecruitmentWorkspace();

if (appointmentsIsHost) {
  await loadUnifiedRecruitmentRegister();
}

message.textContent =
  "Recruitment workspace loaded successfully.";
  } catch (error) {
    console.error("Recruitment loading error:", error);
    message.textContent = "Recruitment could not load: " + error.message;
  }
}

async function handleRecruitmentVacancyPublish(event) {
  event.preventDefault();

  if (!recruitmentCanManage) return;

  const positionId = $("recruitmentPosition").value;
  const deadline = $("recruitmentDeadline").value || null;
  const description = $("recruitmentDescription").value.trim();
  const button = $("recruitmentPublishButton");

  if (!positionId || !description) {
    showStatus("Select an office and provide its vacancy description.", "error");
    return;
  }

  button.disabled = true;

  try {
    const { data, error } = await supabase.rpc(
      "committee_v2_set_vacancy_v1",
      {
        p_position_id:positionId,
        p_open:true,
        p_deadline:deadline,
        p_description:description
      }
    );

    if (error) throw error;
    if (!data?.success) throw new Error("Vacancy publication was not confirmed.");

    $("recruitmentVacancyForm").reset();

    await loadRecruitmentWorkspace();

    showStatus("Vacancy successfully published.", "success");

  } catch (error) {
    showStatus("Could not publish vacancy: " + error.message, "error");
  } finally {
    button.disabled = false;
  }
}

async function handleRecruitmentApplication(event) {
  event.preventDefault();

  const button = $("recruitmentApplyButton");
  const message = $("recruitmentApplicationMessage");

  const positionId = $("recruitmentApplyPosition").value;
  const name = $("recruitmentApplicantName").value.trim();
  const qualifications = $("recruitmentQualifications").value.trim();
  const motivation = $("recruitmentMotivation").value.trim();

  if (!positionId || !name || !motivation) {
    message.textContent = "Complete all required application fields.";
    return;
  }

  button.disabled = true;
  button.textContent = "Submitting application...";

  try {
    const { data, error } = await supabase.rpc(
      "committee_v2_submit_application_v1",
      {
        p_position_id:positionId,
        p_applicant_name:name,
        p_qualifications:qualifications || null,
        p_application_data:{ motivation }
      }
    );

    if (error) throw error;

    message.textContent =
      "Application submitted successfully. Your reference is " +
      data.application_reference;

       $("recruitmentApplicationForm").reset();

    // Refresh the workspace without delaying submission completion.
    loadRecruitmentWorkspace().catch(error => {
      console.error("Recruitment refresh failed:", error);
    });
  } catch (error) {
    message.textContent = "Application failed: " + error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Submit Application";
  }
}

async function handleRecruitmentReview(event) {
  const button = event.target.closest("[data-recruitment-review]");
  if (!button || !recruitmentCanManage) return;
  const application = recruitmentApplications.find(item => item.id === button.dataset.id);
  if (!application) return;
  const nextStatus = button.dataset.recruitmentReview;
  if (!["reviewing", "shortlisted", "selected", "rejected"].includes(nextStatus)) return;
  button.disabled = true;
  try {
    const { error } = await supabase.from("committee_v2_recruitment")
      .update({ status: nextStatus })
      .eq("id", application.id);
    if (error) throw error;
    await loadRecruitmentWorkspace();
    showStatus(`Application status updated to ${nextStatus}.`, "success");
  } catch (error) {
    showStatus("Application review could not be saved: " + error.message, "error");
  } finally {
    button.disabled = false;
  }
}

function installRecruitmentInteractions() {
  const section = $("recruitment");
  if (!section || section.dataset.recruitmentBound === "true") return;
  section.dataset.recruitmentBound = "true";
  $("mainNavigation")?.addEventListener("click", event => {
    const navButton = event.target.closest('button[data-section="recruitment"]');
    if (navButton) loadRecruitmentWorkspace();
  });
  const vacancyForm = $("recruitmentVacancyForm");
  vacancyForm?.addEventListener("submit", handleRecruitmentVacancyPublish);
  let vacancyStep = 0;
  const vacancySteps = [...(vacancyForm?.querySelectorAll("[data-wizard-step]") || [])];
  const paintVacancyStep = () => {
    vacancySteps.forEach((step, index) => { step.hidden = index !== vacancyStep; });
    const progress = Math.round(((vacancyStep + 1) / Math.max(vacancySteps.length, 1)) * 100);
    if ($("vacancyWizardStepLabel")) $("vacancyWizardStepLabel").textContent = `Step ${vacancyStep + 1} of ${vacancySteps.length}`;
    if ($("vacancyWizardPercent")) $("vacancyWizardPercent").textContent = `${progress}%`;
    if ($("vacancyWizardProgressBar")) $("vacancyWizardProgressBar").style.width = `${progress}%`;
    if ($("vacancyWizardBack")) $("vacancyWizardBack").hidden = vacancyStep === 0;
    if ($("vacancyWizardNext")) $("vacancyWizardNext").hidden = vacancyStep === vacancySteps.length - 1;
    if ($("recruitmentPublishButton")) $("recruitmentPublishButton").hidden = vacancyStep !== vacancySteps.length - 1;
  };
  $("vacancyWizardNext")?.addEventListener("click", () => {
    const controls = [...(vacancySteps[vacancyStep]?.querySelectorAll("input,select,textarea") || [])];
    const invalid = controls.find(control => !control.checkValidity());
    if (invalid) { invalid.reportValidity(); return; }
    vacancyStep = Math.min(vacancyStep + 1, vacancySteps.length - 1); paintVacancyStep();
  });
  $("vacancyWizardBack")?.addEventListener("click", () => { vacancyStep = Math.max(0, vacancyStep - 1); paintVacancyStep(); });
  vacancyForm?.addEventListener("reset", () => { vacancyStep = 0; setTimeout(paintVacancyStep, 0); });
  paintVacancyStep();
  $("recruitmentRefresh")?.addEventListener("click", loadRecruitmentWorkspace);
  $("unifiedRecruitmentRefresh")?.addEventListener("click", loadUnifiedRecruitmentRegister);
  section.addEventListener("click", async event => {
    const tab = event.target.closest("[data-recruitment-tab]");
    if (tab) {
      section.querySelectorAll("[data-recruitment-tab]").forEach(item => item.classList.toggle("active", item === tab));
      section.querySelectorAll("[data-recruitment-view]").forEach(view => { view.hidden = view.dataset.recruitmentView !== tab.dataset.recruitmentTab; });
      if (tab.dataset.recruitmentTab === "applications" && !recruitmentCanManage) showStatus("You do not have permission to review applications.", "error");
      return;
    }
    const toggle = event.target.closest("[data-vacancy-toggle]");
    if (toggle && recruitmentCanManage) {
      toggle.disabled = true;
      try {
        const { data, error } = await supabase.rpc("committee_v2_set_vacancy_v1", {
          p_position_id: toggle.dataset.vacancyToggle,
          p_open: toggle.dataset.open === "true",
          p_deadline: recruitmentPositions.find(item => item.id === toggle.dataset.vacancyToggle)?.recruitment_deadline || null,
          p_description: recruitmentPositions.find(item => item.id === toggle.dataset.vacancyToggle)?.recruitment_description || recruitmentPositions.find(item => item.id === toggle.dataset.vacancyToggle)?.description || ""
        });
        if (error) throw error;
        if (data?.success === false) throw new Error("Vacancy status was not updated.");
        await loadRecruitmentWorkspace();
      } catch (error) { showStatus("Vacancy could not be updated: " + error.message, "error"); }
      finally { toggle.disabled = false; }
      return;
    }
    const withdraw = event.target.closest("[data-recruitment-withdraw]");
    if (withdraw && recruitmentCurrentUser) {
      const own = recruitmentApplications.find(item => item.id === withdraw.dataset.recruitmentWithdraw && item.applicant_user_id === recruitmentCurrentUser.id);
      if (!own) return;
      withdraw.disabled = true;
      try {
        const { error } = await supabase.from("committee_v2_recruitment").update({status:"withdrawn"}).eq("id", own.id);
        if (error) throw error;
        await loadRecruitmentWorkspace();
        showStatus("Your application has been withdrawn.", "success");
      } catch (error) { showStatus("Application could not be withdrawn: " + error.message, "error"); }
      finally { withdraw.disabled = false; }
      return;
    }
    if (event.target.closest("[data-recruitment-review]")) await handleRecruitmentReview(event);
  });
  $("recruitmentCreateVacancy")?.addEventListener("click", event => {
    window.LearnLoopCommitteeFormDrawer?.open($("recruitmentVacancyForm"), event.currentTarget);
  });
}

// ============================================
// OFFICE-HOLDER WORKSPACES
// ============================================

let officeWorkspaceUser = null;
let officeWorkspaceAppointments = [];
let officeWorkspacePermissions = [];
let officeWorkspacePosition = null;
let officeWorkspaceAssistant = null;
let officeHolderWorkspaces = [];

const OFFICE_WORKSPACE_CONFIG = {
  "vice chairperson": {
    key: "vice-chairperson",
    title: "Vice Chairperson",
    description: "Governance oversight, institutional structure and coordination.",
    modules: [
      "Governance oversight",
      "Department directory",
      "Teams and coordination",
      "Reports and performance",
      "Decisions and resolutions",
      "Recruitment oversight",
      "Responsibilities and work plans"
    ],
    sections: [
      "governance",
      "departments",
      "teams",
      "reports",
      "decisions",
      "recruitment",
      "responsibilities"
    ]
  },
  "secretary general": {
    key: "secretary-general",
    title: "Secretary General",
    description: "Institutional records, meetings, decisions and announcements.",
    modules: [
      "Institutional records",
      "Meetings and minutes",
      "Decisions and resolutions",
      "Reports and correspondence",
      "Announcements",
      "Responsibilities and work plans"
    ],
    sections: [
      "records",
      "meetings",
      "decisions",
      "reports",
      "announcements",
      "responsibilities"
    ]
  },
  "treasurer / finance officer": {
    key: "treasurer",
    title: "Treasurer / Finance Officer",
    description: "Financial administration and financial reporting.",
    restricted: true,
    modules: [
      "Finance register",
      "Budget and expenditure oversight",
      "Financial reports",
      "Responsibilities and work plans"
    ],
    sections: [
      "finance",
      "reports",
      "responsibilities"
    ]
  },
  "director of education": {
    key: "education",
    title: "Director of Education",
    description: "Education programmes, teams and recruitment.",
    modules: [
      "Education programmes",
      "Teams and coordinators",
      "Recruitment and vacancies",
      "Reports and performance",
      "Responsibilities and work plans"
    ],
    sections: [
      "education",
      "teams",
      "recruitment",
      "reports",
      "responsibilities"
    ]
  },
  "director of partnerships": {
    key: "partnerships",
    title: "Director of Partnerships",
    description: "Partnership development and coordination.",
    modules: [
      "Partnership pipeline",
      "Teams and coordination",
      "Reports and performance",
      "Responsibilities and work plans"
    ],
    sections: [
      "partnerships",
      "teams",
      "reports",
      "responsibilities"
    ]
  },
  "director of technology": {
    key: "technology",
    title: "Director of Technology",
    description: "Technology operations and technical coordination.",
    modules: [
      "Technology operations",
      "Systems and technical teams",
      "Reports and performance",
      "Responsibilities and work plans"
    ],
    sections: [
      "technology",
      "teams",
      "reports",
      "responsibilities"
    ]
  },
  "director of communications": {
    key: "communications",
    title: "Director of Communications",
    description: "Communications, announcements and publications.",
    modules: [
      "Communications strategy",
      "Announcements",
      "Publications and media",
      "Reports and performance",
      "Responsibilities and work plans"
    ],
    sections: [
      "communications",
      "announcements",
      "publications",
      "reports",
      "responsibilities"
    ]
  },
  "director of welfare & safeguarding": {
    key: "welfare",
    title: "Director of Welfare & Safeguarding",
    description: "Member welfare and institutional safeguarding.",
    restricted: true,
    modules: [
      "Member welfare",
      "Safeguarding register",
      "Reports and follow-up",
      "Responsibilities and work plans"
    ],
    sections: [
      "welfare",
      "safeguarding",
      "reports",
      "responsibilities"
    ]
  }
};

function normalizeOfficeTitle(value) {
  return String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getOfficeWorkspaceConfig(position) {
  const title = normalizeOfficeTitle(
    typeof position === "string" ? position : position?.title
  );

  return OFFICE_WORKSPACE_CONFIG[title] || null;
}

function renderOfficeWorkspaceNavigation(config) {
  const navigation = $("officeWorkspaceNavigation");
  if (!navigation) return;

  const labels = {
    governance: "Governance oversight",
    departments: "Departments",
    teams: "Teams",
    reports: "Reports",
    decisions: "Decisions",
    recruitment: "Recruitment",
    responsibilities: "Responsibilities",
    records: "Institutional records",
    meetings: "Meetings",
    announcements: "Announcements",
    finance: "Finance",
    education: "Education programmes",
    partnerships: "Partnerships",
    technology: "Technology operations",
    communications: "Communications",
    publications: "Publications",
    welfare: "Member welfare",
    safeguarding: "Safeguarding"
  };

  navigation.innerHTML = config.sections.map(section => `
    <button type="button"
      data-office-section="${escapeHTML(section)}">
      ${escapeHTML(labels[section] || section)}
    </button>
  `).join("");
}

function renderOfficeWorkspaceOverview() {
  const overview = $("officeWorkspaceOverview");
  if (!overview || !officeWorkspacePosition) return;

  const config = getOfficeWorkspaceConfig(officeWorkspacePosition);
  if (!config) return;

  const responsibilities = officeWorkspaceAppointments.length
    ? "Active office appointment"
    : "No active appointment";

  overview.innerHTML = `
    <div class="host-stat-grid">
      <article class="host-stat-card">
        <span>Office</span>
        <strong>${escapeHTML(config.title)}</strong>
      </article>
      <article class="host-stat-card">
        <span>Appointment status</span>
        <strong>${escapeHTML(responsibilities)}</strong>
      </article>
      <article class="host-stat-card">
        <span>Delegated permissions</span>
        <strong>${officeWorkspacePermissions.length}</strong>
      </article>
    </div>
    <p>${escapeHTML(config.description)}</p>
  `;
}

async function loadOfficeWorkspace() {
  const workspace = $("officeHolderWorkspace");
  const message = $("officeWorkspaceMessage");

  if (!workspace || !message) return;

  message.textContent = "Verifying your appointment and permissions...";

  try {
    const { data:{user}, error:userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Your session has expired.");

    officeWorkspaceUser = user;

    const { data: access, error:accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (accessError) throw accessError;

    const isHost =
      access?.access_role === "host" &&
      access?.status === "active";

    const [
      positionsResult,
      appointmentsResult
    ] = await Promise.all([
      supabase
        .from("committee_v2_positions")
        .select("id,title,status,department_id")
        .order("title"),

      supabase
        .from("committee_v2_appointments")
        .select("id,position_id,user_id,appointee_name,start_date,end_date,status,created_at")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("created_at", { ascending:false })
    ]);

    if (positionsResult.error) throw positionsResult.error;
    if (appointmentsResult.error) throw appointmentsResult.error;

    const positions = positionsResult.data || [];
    officeWorkspaceAppointments = appointmentsResult.data || [];

    const activeOffice = officeWorkspaceAppointments
      .map(appointment => ({
        appointment,
        position: positions.find(
          position => position.id === appointment.position_id
        )
      }))
      .find(item => getOfficeWorkspaceConfig(item.position));

    if (!activeOffice) {
      workspace.hidden = true;
      message.textContent = isHost
        ? "No senior office is currently appointed to this account. Use Host testing mode to preview office workspaces."
        : "No active senior office appointment was found for your account.";
      return;
    }

    officeWorkspacePosition = activeOffice.position;

    const config = getOfficeWorkspaceConfig(officeWorkspacePosition);

    const { data: assistant, error:assistantError } = await supabase
      .from("committee_v2_office_assistants")
      .select("*")
      .eq("assistant_user_id", user.id)
      .eq("status", "active")
      .is("ended_at", null)
      .order("created_at", { ascending:false })
      .limit(1)
      .maybeSingle();

    if (assistantError) throw assistantError;

    officeWorkspaceAssistant = assistant || null;

    officeWorkspacePermissions = [];

    if (officeWorkspaceAssistant) {
      officeWorkspacePermissions =
        officeWorkspaceAssistant.permission_keys || [];
    }

    workspace.hidden = false;

    $("officeWorkspaceTitle").textContent = config.title;
    $("officeWorkspaceDescription").textContent =
      config.description;

    renderOfficeWorkspaceNavigation(config);
    renderOfficeWorkspaceOverview();

    message.textContent =
      `${config.title} workspace loaded successfully.`;

  } catch (error) {
    console.error("Office workspace error:", error);
    workspace.hidden = true;
    message.textContent =
      "Office workspace could not load: " + error.message;
  }
}

function installOfficeWorkspace() {
  $("officeWorkspaceRefresh")?.addEventListener(
    "click",
    loadOfficeWorkspace
  );

  $("officeWorkspaceNavigation")?.addEventListener(
    "click",
    event => {
      const button = event.target.closest("[data-office-section]");
      if (!button) return;

      const section = button.dataset.officeSection;

      showStatus(
        `${section.replaceAll("_", " ")} workspace selected.`,
        "success"
      );
    }
  );

  loadOfficeWorkspace();
}


// ============================================
// SPECIALIST OFFICE WORKSPACES
// ============================================

let specialistOfficeRecords = [];
let specialistOfficePosition = null;
let specialistOfficeAppointment = null;

function setSpecialistOfficeMessage(message, isError = false) {
  const element = $("specialistOfficeMessage");
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#c74646" : "";
}

async function loadSpecialistOfficeWorkspace() {
  const workspace = $("specialistOfficeWorkspace");
  if (!workspace) return;

  setSpecialistOfficeMessage(
    "Verifying specialist office authority..."
  );

  try {
    const { data:{user}, error:userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Your session has expired.");

    const { data: positions, error:positionError } = await supabase
      .from("committee_v2_positions")
      .select("id,title,status")
      .order("title");

    if (positionError) throw positionError;

    const { data: appointments, error:appointmentError } =
      await supabase
        .from("committee_v2_appointments")
        .select("id,position_id,user_id,appointee_name,status,start_date,end_date")
        .eq("user_id", user.id)
        .eq("status", "active");

    if (appointmentError) throw appointmentError;

    const specialist = (appointments || [])
      .map(appointment => ({
        appointment,
        position: (positions || []).find(
          item => item.id === appointment.position_id
        )
      }))
      .find(item => {
        const config = getOfficeWorkspaceConfig(item.position);
        return config && ["treasurer", "welfare"].includes(config.key);
      });

    if (!specialist) {
      workspace.hidden = true;
      setSpecialistOfficeMessage(
        "This protected workspace is only available to the appointed Treasurer or Director of Welfare & Safeguarding."
      );
      return;
    }

    specialistOfficeAppointment = specialist.appointment;
    specialistOfficePosition = specialist.position;

    workspace.hidden = false;

    const config = getOfficeWorkspaceConfig(specialistOfficePosition);

    $("specialistOfficeTitle").textContent = config.title;

    if (config.key === "treasurer") {
      await loadFinanceOfficeWorkspace();
    } else {
      await loadSafeguardingOfficeWorkspace();
    }

  } catch (error) {
    console.error("Specialist office workspace error:", error);
    workspace.hidden = true;
    setSpecialistOfficeMessage(
      "Specialist office workspace could not load: " + error.message,
      true
    );
  }
}

async function loadFinanceOfficeWorkspace() {
  const body = $("financeRecordsBody");
  if (!body || !specialistOfficePosition) return;

  setSpecialistOfficeMessage("Loading finance records...");

  try {
    const { data, error } = await supabase
      .from("committee_v2_finance_records")
      .select("id,office_position_id,record_type,description,amount,currency,record_date,reference,created_at")
      .eq("office_position_id", specialistOfficePosition.id)
      .order("record_date", { ascending:false })
      .limit(100);

    if (error) throw error;

    specialistOfficeRecords = data || [];

    body.innerHTML = specialistOfficeRecords.length
      ? specialistOfficeRecords.map(item => `
          <tr>
            <td>${escapeHTML(item.record_date || "—")}</td>
            <td>${escapeHTML(item.record_type || "—")}</td>
            <td>${escapeHTML(item.description || "—")}</td>
            <td>${escapeHTML(item.currency || "RWF")}</td>
            <td>${Number(item.amount || 0).toLocaleString()}</td>
            <td>${escapeHTML(item.reference || "—")}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="6">No finance records have been recorded.</td></tr>`;

    const totalIncome = specialistOfficeRecords
      .filter(item => item.record_type === "income")
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const totalExpense = specialistOfficeRecords
      .filter(item => item.record_type === "expense")
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    $("financeTotalIncome").textContent =
      totalIncome.toLocaleString();

    $("financeTotalExpenses").textContent =
      totalExpense.toLocaleString();

    $("financeNetBalance").textContent =
      (totalIncome - totalExpense).toLocaleString();

    setSpecialistOfficeMessage(
      "Finance office records loaded successfully."
    );

  } catch (error) {
    console.error("Finance workspace error:", error);
    setSpecialistOfficeMessage(
      "Finance records could not load: " + error.message,
      true
    );
  }
}

async function loadSafeguardingOfficeWorkspace() {
  const body = $("safeguardingCasesBody");
  if (!body || !specialistOfficePosition) return;

  setSpecialistOfficeMessage(
    "Loading confidential safeguarding case register..."
  );

  try {
    const { data, error } = await supabase
      .from("committee_v2_safeguarding_cases")
      .select("id,office_position_id,case_reference,category,status,priority,created_at,updated_at")
      .eq("office_position_id", specialistOfficePosition.id)
      .order("created_at", { ascending:false })
      .limit(100);

    if (error) throw error;

    specialistOfficeRecords = data || [];

    body.innerHTML = specialistOfficeRecords.length
      ? specialistOfficeRecords.map(item => `
          <tr>
            <td>${escapeHTML(item.case_reference || "—")}</td>
            <td>${escapeHTML(item.category || "—")}</td>
            <td>${escapeHTML(item.priority || "—")}</td>
            <td>${escapeHTML(item.status || "—")}</td>
            <td>${item.created_at
              ? new Date(item.created_at).toLocaleDateString()
              : "—"}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="5">No safeguarding cases have been recorded.</td></tr>`;

    $("safeguardingTotalCases").textContent =
      specialistOfficeRecords.length;

    $("safeguardingOpenCases").textContent =
      specialistOfficeRecords.filter(item =>
        !["closed", "resolved"].includes(
          String(item.status || "").toLowerCase()
        )
      ).length;

    setSpecialistOfficeMessage(
      "Confidential safeguarding register loaded."
    );

  } catch (error) {
    console.error("Safeguarding workspace error:", error);
    setSpecialistOfficeMessage(
      "Safeguarding register could not load: " + error.message,
      true
    );
  }
}

let teacherSupportRecords = [];
let selectedPlatformSupport = null;
let teacherSupportView = "all";

function setTeacherSupportMessage(message, isError = false) {
  const el = $("teacherSupportMessage");
  if (el) {
    el.textContent = message || "";
    el.style.color = isError ? "#ff929c" : "#9aabc8";
  }
}

function supportText(value, fallback = "—") {
  return value === null || value === undefined || value === "" ? fallback : String(value);
}

function supportDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function supportReference(item) {
  return item.ticket_reference || item.request_reference || item.reference ||
    (item.id ? `LL-SUP-${String(item.id).slice(0, 8).toUpperCase()}` : "Support request");
}

function renderTeacherSupportList() {
  const list = $("teacherSupportList");
  if (!list) return;
  const status = $("teacherSupportFilter")?.value || "all";
  const query = String($("teacherSupportSearch")?.value || "").trim().toLowerCase();
  let records = teacherSupportRecords.filter(item => {
    const itemStatus = String(item.status || "open").toLowerCase();
    if (status !== "all" && itemStatus !== status) return false;
    if (teacherSupportView === "unread" && item.admin_reply) return false;
    if (!query) return true;
    return [supportReference(item), item.requester_name, item.requester_email,
      item.subject, item.category, item.message, item.source_workspace]
      .some(value => String(value || "").toLowerCase().includes(query));
  });
  const count = $("teacherSupportCount");
  if (count) count.textContent = String(records.length);
  list.innerHTML = records.length ? records.map(item => `
    <button type="button" class="ll-support-ticket ${selectedPlatformSupport?.id === item.id ? "active" : ""}"
      data-support-id="${escapeHTML(item.id)}" aria-current="${selectedPlatformSupport?.id === item.id ? "true" : "false"}">
      <div class="ll-support-ticket-meta"><span>${escapeHTML(supportReference(item))}</span><span>${escapeHTML(supportDate(item.created_at))}</span></div>
      <strong>${escapeHTML(supportText(item.subject, "Support request"))}</strong>
      <small>${escapeHTML(supportText(item.requester_name, item.requester_email || "LearnLoop user"))} · ${escapeHTML(supportText(item.source_workspace, "LearnLoop"))}</small>
      <div class="ll-support-ticket-meta" style="margin-top:7px"><span class="ll-support-pill">${escapeHTML(String(item.status || "open").replaceAll("_", " "))}</span><span>${item.admin_reply ? "Replied" : "Needs reply"}</span></div>
    </button>`).join("") : `<div class="ll-support-empty" style="padding:28px 12px"><div>⌕</div><p>No matching support requests.</p></div>`;
}

async function loadTeacherSupportRequests() {
  setTeacherSupportMessage("Loading support requests…");
  const list = $("teacherSupportList");
  if (list) list.innerHTML = "";
  const { data, error } = await supabase.from("platform_support_requests")
    .select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw error;
  teacherSupportRecords = data || [];
  const total = teacherSupportRecords.length;
  const open = teacherSupportRecords.filter(x => String(x.status || "open").toLowerCase() === "open").length;
  const progress = teacherSupportRecords.filter(x => String(x.status || "").toLowerCase() === "in_progress").length;
  const resolved = teacherSupportRecords.filter(x => String(x.status || "").toLowerCase() === "resolved").length;
  if ($("supportTotal")) $("supportTotal").textContent = total.toLocaleString();
  if ($("supportOpen")) $("supportOpen").textContent = open.toLocaleString();
  if ($("supportProgress")) $("supportProgress").textContent = progress.toLocaleString();
  if ($("supportResolved")) $("supportResolved").textContent = resolved.toLocaleString();
  renderTeacherSupportList();
  setTeacherSupportMessage(total ? `${total} support request${total === 1 ? "" : "s"} loaded.` : "No support requests have been submitted yet.");
  if (selectedPlatformSupport) {
    const refreshed = teacherSupportRecords.find(x => x.id === selectedPlatformSupport.id);
    if (refreshed) openTeacherSupportRequest(refreshed.id);
    else clearTeacherSupportDetails();
  }
}

function clearTeacherSupportDetails() {
  selectedPlatformSupport = null;
  const conversation = $("teacherSupportConversation");
  if (conversation) conversation.innerHTML = `<div class="ll-support-empty"><div>✉</div><h2>Select a support request</h2><p>Choose a request from the inbox to read the conversation and reply.</p></div>`;
  if ($("teacherSupportDetails")) $("teacherSupportDetails").hidden = true;
  renderTeacherSupportList();
}

function openTeacherSupportRequest(id) {
  const item = teacherSupportRecords.find(record => String(record.id) === String(id));
  if (!item) return;
  selectedPlatformSupport = item;
  const conversation = $("teacherSupportConversation");
  if (conversation) {
    const original = escapeHTML(supportText(item.message, "No message content was provided.")).replace(/\n/g, "<br>");
    const reply = item.admin_reply ? `<article class="ll-support-message admin"><small>LearnLoop Support · ${escapeHTML(supportDate(item.replied_at))}</small><p>${escapeHTML(item.admin_reply)}</p></article>` : "";
    const attachment = item.attachment_path ? `<p style="color:#9cabc6;font-size:11px;margin-top:10px">Attachment recorded: ${escapeHTML(item.attachment_path)}</p>` : "";
    conversation.innerHTML = `
      <header class="ll-support-conversation-head"><span class="eyebrow">${escapeHTML(supportReference(item))} · ${escapeHTML(supportText(item.source_workspace, "LearnLoop"))}</span><h2>${escapeHTML(supportText(item.subject, "Support request"))}</h2><p>${escapeHTML(supportText(item.requester_name, "Requester"))} · ${escapeHTML(supportText(item.requester_email))}</p></header>
      <div class="ll-support-thread"><article class="ll-support-message"><small>${escapeHTML(supportText(item.requester_name, "Requester"))} · ${escapeHTML(supportDate(item.created_at))}</small><p>${original}</p>${attachment}</article>${reply || `<p style="color:#91a0bd;font-size:12px">No official response has been sent yet.</p>`}</div>
      <div class="ll-support-reply"><textarea id="supportReplyInput" rows="4" placeholder="Reply to the requester…">${escapeHTML(item.admin_reply || "")}</textarea><div class="ll-support-reply-foot"><span>Official reply · visible to requester</span><button type="button" id="teacherSupportSendReply">➤ Send reply</button></div></div>`;
    $("teacherSupportSendReply")?.addEventListener("click", saveTeacherSupportResponse);
  }
  if ($("teacherSupportDetails")) $("teacherSupportDetails").hidden = false;
  if ($("supportDetailName")) $("supportDetailName").textContent = supportText(item.requester_name);
  if ($("supportDetailEmail")) { $("supportDetailEmail").textContent = supportText(item.requester_email); $("supportDetailEmail").href = item.requester_email ? `mailto:${encodeURIComponent(item.requester_email)}` : "#"; }
  if ($("supportDetailReference")) $("supportDetailReference").textContent = supportReference(item);
  if ($("supportDetailSource")) $("supportDetailSource").textContent = supportText(item.source_workspace, "LearnLoop");
  if ($("supportDetailCategory")) $("supportDetailCategory").textContent = supportText(item.category);
  if ($("supportDetailDate")) $("supportDetailDate").textContent = supportDate(item.created_at);
  if ($("supportStatusSelect")) $("supportStatusSelect").value = item.status || "open";
  if ($("supportDetailActivity")) $("supportDetailActivity").textContent = item.replied_at ? `Last replied ${supportDate(item.replied_at)}` : "Awaiting first official response.";
  if ($("teacherSupportSaveMessage")) $("teacherSupportSaveMessage").textContent = "";
  renderTeacherSupportList();
}

async function saveTeacherSupportResponse() {
  if (!selectedPlatformSupport) return;
  const button = $("teacherSupportSendReply") || $("teacherSupportSaveReply");
  const reply = String($("supportReplyInput")?.value || "").trim();
  const status = $("supportStatusSelect")?.value || selectedPlatformSupport.status || "open";
  if (button) { button.disabled = true; button.textContent = "Saving…"; }
  const saveMessage = $("teacherSupportSaveMessage");
  if (saveMessage) saveMessage.textContent = "Saving support update…";
  try {
    const { data: authData } = await supabase.auth.getUser();
    const update = { status, updated_at: new Date().toISOString() };
    if (reply) {
      update.admin_reply = reply;
      update.replied_by = authData?.user?.id || null;
      update.replied_at = new Date().toISOString();
    }
    const { error } = await supabase.from("platform_support_requests").update(update).eq("id", selectedPlatformSupport.id);
    if (error) throw error;
    if (saveMessage) saveMessage.textContent = "Support request updated successfully.";
    await loadTeacherSupportRequests();
  } catch (error) {
    console.error("Support request update failed:", error);
    if (saveMessage) saveMessage.textContent = `Could not save: ${error.message}`;
  } finally {
    if (button) { button.disabled = false; button.textContent = button.id === "teacherSupportSendReply" ? "➤ Send reply" : "Save response & status"; }
  }
}

async function installTeacherSupportInbox() {
  const nav = $("teacherSupportNav");
  if (!nav) return;
  nav.hidden = true;
  try {
    const { data: allowed, error } = await supabase.rpc("can_manage_teacher_support");
    if (error) throw error;
    if (allowed !== true) return;
    nav.hidden = false;
    $("teacherSupportRefresh")?.addEventListener("click", () => loadTeacherSupportRequests().catch(error => setTeacherSupportMessage(error.message, true)));
    $("teacherSupportFilter")?.addEventListener("change", renderTeacherSupportList);
    $("teacherSupportSearch")?.addEventListener("input", renderTeacherSupportList);
    $("teacherSupportList")?.addEventListener("click", event => {
      const button = event.target.closest("[data-support-id]");
      if (button) openTeacherSupportRequest(button.dataset.supportId);
    });
    document.querySelectorAll("[data-support-view]").forEach(button => button.addEventListener("click", () => {
      teacherSupportView = button.dataset.supportView || "all";
      document.querySelectorAll("[data-support-view]").forEach(item => item.classList.toggle("active", item === button));
      renderTeacherSupportList();
    }));
    $("teacherSupportSaveReply")?.addEventListener("click", saveTeacherSupportResponse);
    $("teacherSupportCloseDetails")?.addEventListener("click", clearTeacherSupportDetails);
    await loadTeacherSupportRequests();
  } catch (error) {
    console.error("Support Center initialization failed:", error);
    setTeacherSupportMessage("Support Center could not load: " + error.message, true);
  }
}


function officeWorkspaceStyles() {
  if ($("officeHolderWorkspaceStyles")) return;

  const style = document.createElement("style");
  style.id = "officeHolderWorkspaceStyles";
  style.textContent = `
    #officeHolderWorkspaceArea {
      display:grid;
      gap:22px;
      margin-bottom:25px;
    }

    .office-live-card {
      background:#101d30;
      color:#e9f0fb;
      border:1px solid #293c57;
      border-radius:16px;
      padding:22px;
      box-shadow:0 10px 30px #06172b20;
    }

    .office-live-card h2,
    .office-live-card h3 {
      color:#f3d38f;
      margin:0 0 10px;
    }

    .office-live-card p,
    .office-live-card small {
      color:#b9c8dc;
      line-height:1.65;
    }

    .office-live-grid {
      display:grid;
      grid-template-columns:repeat(4,minmax(0,1fr));
      gap:12px;
      margin:18px 0;
    }

    .office-live-stat {
      background:#1a2c45;
      border:1px solid #354a67;
      border-radius:11px;
      padding:14px;
    }

    .office-live-stat span {
      display:block;
      color:#aebfd4;
      font-size:11px;
    }

    .office-live-stat strong {
      display:block;
      font-size:23px;
      color:white;
      margin-top:7px;
    }

    .office-live-modules {
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:12px;
      margin:18px 0;
    }

    .office-live-module {
      background:#192b43;
      border:1px solid #354a67;
      border-radius:10px;
      padding:15px;
    }

    .office-live-form {
      display:grid;
      gap:11px;
      margin-top:14px;
    }

    .office-live-form input,
    .office-live-form textarea,
    .office-live-form select {
      width:100%;
      padding:12px;
      border:1px solid #435875;
      border-radius:8px;
      background:#0c192b;
      color:white;
      font:inherit;
    }

    .office-live-form textarea {
      min-height:95px;
      resize:vertical;
    }

    .office-live-form button {
      padding:12px 17px;
      border:0;
      border-radius:8px;
      background:#e9b957;
      color:#14243a;
      font-weight:800;
    }

    .office-live-list {
      display:grid;
      gap:10px;
      margin-top:14px;
    }

    .office-live-record {
      padding:13px;
      border:1px solid #354a67;
      border-radius:9px;
      background:#192b43;
    }

    .office-live-message {
      min-height:20px;
      color:#f3d38f;
      font-size:12px;
    }

    @media(max-width:850px) {
      .office-live-grid {
        grid-template-columns:repeat(2,minmax(0,1fr));
      }
    }

    @media(max-width:520px) {
      .office-live-modules,
      .office-live-grid {
        grid-template-columns:1fr 1fr;
      }

      .office-live-card {
        padding:15px;
      }
    }
  `;

  document.head.appendChild(style);
}

function officeWorkspaceRecordList(records) {
  if (!records.length) {
    return `<p class="muted">No records have been added yet.</p>`;
  }

  return `
    <div class="office-live-list">
      ${records.map(record => `
        <article class="office-live-record">
          <strong>${escapeHTML(record.title || "Untitled record")}</strong>
          <p>${escapeHTML(record.description || record.summary || "")}</p>
          <small>
            ${escapeHTML(record.status || "Recorded")}
            ·
            ${record.created_at
              ? escapeHTML(new Date(record.created_at).toLocaleDateString())
              : ""}
          </small>
        </article>
      `).join("")}
    </div>
  `;
}

async function officeWorkspacePermission(positionId, permission) {
  const { data, error } = await supabase.rpc(
    "committee_v2_can_manage_office",
    {
      p_position_id: positionId,
      p_permission_key: permission
    }
  );

  if (error) throw error;
  return data === true;
}

async function loadOfficeWorkspaceRecords(appointment) {
  const positionId = appointment.position_id;

  const [duties, reports, decisions] = await Promise.all([
    supabase
      .from("committee_v2_responsibilities")
      .select("*")
      .eq("office_position_id", positionId)
      .order("created_at", { ascending:false }),

    supabase
      .from("committee_v2_reports")
      .select("*")
      .eq("office_position_id", positionId)
      .order("created_at", { ascending:false }),

    supabase
      .from("committee_v2_decisions")
      .select("*")
      .eq("office_position_id", positionId)
      .order("created_at", { ascending:false })
  ]);

  if (duties.error) throw duties.error;
  if (reports.error) throw reports.error;
  if (decisions.error) throw decisions.error;

  return {
    duties:duties.data || [],
    reports:reports.data || [],
    decisions:decisions.data || []
  };
}

async function renderOfficeHolderCard(appointment, position) {
  const config = getOfficeWorkspaceConfig(position);
  if (!config) return "";

  const records = await loadOfficeWorkspaceRecords(appointment);

  const canManageDuties = await officeWorkspacePermission(
    position.id,
    "responsibilities.manage"
  );

  const canManageReports = await officeWorkspacePermission(
    position.id,
    "reports.manage"
  );

  const canManageDecisions = await officeWorkspacePermission(
    position.id,
    "decisions.manage"
  );

  const restrictedNotice = config.restricted
    ? `
      <div class="office-live-module">
        <h3>Protected office area</h3>
        <p>
          Dedicated ${config.key === "treasurer" ? "finance" : "safeguarding"}
          records require their own restricted database tables and
          access policies. This workspace does not expose confidential records.
        </p>
      </div>
    `
    : "";

  return `
    <article class="office-live-card"
      data-office-appointment="${escapeHTML(appointment.id)}">

      <div>
        <small>LEARNLOOP COMMITTEE · OFFICIAL OFFICE WORKSPACE</small>
        <h2>${escapeHTML(position.title)}</h2>
        <p>${escapeHTML(config.description)}</p>
        <small>
          Appointment: ${escapeHTML(appointment.appointee_name)}
          · Active appointment
        </small>
      </div>

      <div class="office-live-grid">
        <div class="office-live-stat">
          <span>Responsibilities</span>
          <strong>${records.duties.length}</strong>
        </div>
        <div class="office-live-stat">
          <span>Reports</span>
          <strong>${records.reports.length}</strong>
        </div>
        <div class="office-live-stat">
          <span>Decisions</span>
          <strong>${records.decisions.length}</strong>
        </div>
        <div class="office-live-stat">
          <span>Pending duties</span>
          <strong>${records.duties.filter(
            item => ["pending","ongoing"].includes(item.status)
          ).length}</strong>
        </div>
      </div>

      <h3>Office departments and modules</h3>
      <div class="office-live-modules">
        ${config.modules.map((module, index) => `
          <div class="office-live-module">
            <small>MODULE ${String(index + 1).padStart(2,"0")}</small>
            <strong>${escapeHTML(module)}</strong>
          </div>
        `).join("")}
      </div>

      ${restrictedNotice}

      <section>
        <h3>Responsibilities and work plans</h3>
        ${canManageDuties ? `
          <form class="office-live-form" data-office-form="duty">
            <input name="title" required maxlength="180"
              placeholder="Responsibility title">
            <textarea name="description"
              placeholder="Describe the expected work and outcome"></textarea>
            <select name="priority">
              <option value="normal">Normal priority</option>
              <option value="high">High priority</option>
              <option value="urgent">Urgent</option>
            </select>
            <input type="date" name="due_date">
            <button type="submit">Create responsibility</button>
          </form>
        ` : `<p>You have read-only responsibility access.</p>`}
        <div class="office-live-records">
          ${officeWorkspaceRecordList(records.duties)}
        </div>
      </section>

      <section style="margin-top:22px">
        <h3>Office reports</h3>
        ${canManageReports ? `
          <form class="office-live-form" data-office-form="report">
            <input name="title" required maxlength="180"
              placeholder="Report title">
            <select name="report_type">
              <option value="progress">Progress report</option>
              <option value="monthly">Monthly report</option>
              <option value="activity">Activity report</option>
              <option value="general">General report</option>
            </select>
            <textarea name="summary" required
              placeholder="Write a non-confidential office summary"></textarea>
            <button type="submit">Submit office report</button>
          </form>
        ` : `<p>You do not have office report submission permission.</p>`}
        <div class="office-live-records">
          ${officeWorkspaceRecordList(records.reports)}
        </div>
      </section>

      <section style="margin-top:22px">
        <h3>Decisions and resolutions</h3>
        ${canManageDecisions ? `
          <form class="office-live-form" data-office-form="decision">
            <input name="title" required maxlength="180"
              placeholder="Decision title">
            <textarea name="description"
              placeholder="Background and purpose"></textarea>
            <textarea name="resolution_text"
              placeholder="Proposed resolution"></textarea>
            <input type="date" name="implementation_due">
            <button type="submit">Propose decision</button>
          </form>
        ` : `<p>You do not have decision submission permission.</p>`}
        <div class="office-live-records">
          ${officeWorkspaceRecordList(records.decisions)}
        </div>
      </section>

      <p class="office-live-message" aria-live="polite"></p>
    </article>
  `;
}

async function saveOfficeWorkspaceForm(form, appointment) {
  const card = form.closest("[data-office-appointment]");
  const message = card?.querySelector(".office-live-message");
  const button = form.querySelector("button[type='submit']");

  const type = form.dataset.officeForm;
  const values = Object.fromEntries(new FormData(form).entries());

  button.disabled = true;
  button.textContent = "Saving...";

  try {
    const { data:{user}, error:authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) throw new Error("Your session has expired.");

    let table;
    let payload;

    if (type === "duty") {
      table = "committee_v2_responsibilities";
      payload = {
        office_position_id:appointment.position_id,
        created_by:user.id,
        title:values.title.trim(),
        description:values.description.trim() || null,
        priority:values.priority,
        due_date:values.due_date || null,
        status:"pending"
      };
    } else if (type === "report") {
      table = "committee_v2_reports";
      payload = {
        office_position_id:appointment.position_id,
        submitted_by:user.id,
        title:values.title.trim(),
        report_type:values.report_type,
        summary:values.summary.trim(),
        report_data:{}
      };
    } else if (type === "decision") {
      table = "committee_v2_decisions";
      payload = {
        office_position_id:appointment.position_id,
        proposed_by:user.id,
        title:values.title.trim(),
        description:values.description.trim() || null,
        resolution_text:values.resolution_text.trim() || null,
        implementation_due:values.implementation_due || null,
        status:"pending"
      };
    } else {
      throw new Error("Unknown office form.");
    }

    const { error } = await supabase
      .from(table)
      .insert(payload);

    if (error) throw error;

    message.textContent = "Saved successfully.";
    await installOfficeHolderWorkspaces();
  } catch (error) {
    console.error("Office workspace save failed:", error);
    message.textContent = "Could not save: " + error.message;
  } finally {
    button.disabled = false;
    button.textContent =
      type === "duty" ? "Create responsibility" :
      type === "report" ? "Submit office report" :
      "Propose decision";
  }
}


const OFFICE_DASHBOARD_SECTIONS = {
  "vice-chairperson": ["overview", "office-workspace", "governance", "departments", "projects", "meetings", "recruitment", "members", "duties", "performance", "decisions", "certificates", "settings"],
  "secretary-general": ["overview", "office-workspace", "governance", "meetings", "announcements", "members", "duties", "performance", "decisions", "certificates", "settings"],
  treasurer: ["overview", "office-workspace", "projects", "performance", "duties", "decisions", "certificates", "settings"],
  education: ["overview", "office-workspace", "departments", "projects", "recruitment", "members", "duties", "performance", "decisions", "certificates", "settings"],
  partnerships: ["overview", "office-workspace", "departments", "projects", "recruitment", "members", "duties", "performance", "decisions", "certificates", "settings"],
  technology: ["overview", "office-workspace", "projects", "meetings", "duties", "performance", "decisions", "settings"],
  communications: ["overview", "office-workspace", "meetings", "announcements", "duties", "performance", "decisions", "certificates", "settings"],
  welfare: ["overview", "office-workspace", "duties", "performance", "decisions", "settings"]
};

function installOfficeWorkspaceNavigation(views) {
  const navigation = $("mainNavigation");
  const officeButton = $("officeWorkspaceNav");
  const officeSection = $("office-workspace");
  if (!navigation || !officeButton || !officeSection) return;

  const allowed = new Set(views.flatMap(view =>
    OFFICE_DASHBOARD_SECTIONS[view.config.key] ||
    ["overview", "office-workspace", "duties", "performance", "decisions", "settings"]
  ));

  // Reuse the original Committee V2 sidebar. Never create a second sidebar.
  navigation.querySelectorAll("button[data-section]").forEach(button => {
    const visible = allowed.has(button.dataset.section);
    button.hidden = !visible;
    button.style.display = visible ? "" : "none";
  });

  document.querySelectorAll(".workspace-section").forEach(section => {
    const visible = allowed.has(section.id);
    section.hidden = !visible;
    section.style.setProperty("display", visible ? "" : "none", "important");
    if (!visible) section.classList.remove("active");
  });

  officeButton.hidden = false;
  officeButton.style.display = "";
  officeButton.innerHTML = '<span class="nav-icon">MY</span> My Office Workspace';
  officeSection.hidden = false;
  officeSection.style.removeProperty("display");
}

function ensureOfficeWorkspaceArea() {
  const section = $("office-workspace");
  if (!section) return null;
  let area = $("officeWorkspaceArea");
  if (!area) {
    area = document.createElement("div");
    area.id = "officeWorkspaceArea";
    const heading = section.querySelector(".heading");
    if (heading) heading.insertAdjacentElement("afterend", area);
    else section.prepend(area);
  }
  return area;
}

function officeWorkspaceDashboardMarkup(views, user) {
  const allModules = [...new Set(views.flatMap(view => view.config.modules || []))];
  return `
    <section class="office-live-card office-dashboard-hero">
      <small>LEARNLOOP RWANDA · PERSONAL LEADERSHIP WORKSPACE</small>
      <h2>Welcome to My Office Workspace</h2>
      <p>Your authorised office dashboard brings together your mandate, responsibilities, reports, decisions and the Committee V2 tools assigned to your office.</p>
      <div class="office-live-grid">
        <div class="office-live-stat"><span>Active office appointments</span><strong>${views.length}</strong></div>
        <div class="office-live-stat"><span>Office modules</span><strong>${allModules.length}</strong></div>
        <div class="office-live-stat"><span>Account</span><strong style="font-size:13px">${escapeHTML(user.email || "Verified member")}</strong></div>
        <div class="office-live-stat"><span>Workspace access</span><strong style="font-size:15px">Verified</strong></div>
      </div>
      <div class="office-live-modules">
        ${allModules.map((module, index) => `
          <div class="office-live-module"><small>OFFICE MODULE ${String(index + 1).padStart(2, "0")}</small><strong>${escapeHTML(module)}</strong></div>
        `).join("")}
      </div>
      <div class="office-dashboard-shortcuts">
        <button type="button" data-office-open-section="duties">Responsibilities & Duties</button>
        <button type="button" data-office-open-section="performance">Reports & Performance</button>
        <button type="button" data-office-open-section="decisions">Decisions & Resolutions</button>
      </div>
    </section>
  `;
}

async function installOfficeHolderWorkspaces() {
  officeWorkspaceStyles();
  $("llRoleOfficePortal")?.remove();
  document.body.classList.remove("ll-role-portal-mode");

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) return;

    const { data: access, error: accessError } = await supabase
      .from("committee_v2_access")
      .select("access_role,status")
      .eq("user_id", user.id)
      .maybeSingle();
    if (accessError) throw accessError;
    if (!access || access.status !== "active") return;

    // The Host keeps the complete Host dashboard and its read-only office test mode.
    if (access.access_role === "host") return;

    const { data: appointments, error } = await supabase
      .from("committee_v2_appointments")
      .select("id, position_id, user_id, appointee_name, start_date, end_date, status, approval_status")
      .eq("user_id", user.id)
      .eq("status", "active");
    if (error) throw error;

    const today = new Date().toISOString().slice(0, 10);
    const active = (appointments || []).filter(item =>
      (!item.start_date || item.start_date <= today) &&
      (!item.end_date || item.end_date >= today) &&
      (!item.approval_status || ["approved", "active"].includes(String(item.approval_status).toLowerCase()))
    );

    const views = [];
    for (const appointment of active) {
      const { data: position, error: positionError } = await supabase
        .from("committee_v2_positions")
        .select("id,title,description,status")
        .eq("id", appointment.position_id)
        .maybeSingle();
      if (positionError) throw positionError;
      if (!position) continue;
      const config = getOfficeWorkspaceConfig(position);
      if (!config) continue;
      const markup = await renderOfficeHolderCard(appointment, position);
      if (markup) views.push({ appointment, position, config, markup });
    }

    if (!views.length) {
      console.info("No active senior office appointment was found for this account.");
      return;
    }

    const section = $("office-workspace");
    const heading = $("officeWorkspaceHeading");
    const mandate = $("officeWorkspaceMandate");
    const message = $("officeWorkspaceMessage");
    const area = ensureOfficeWorkspaceArea();
    if (!section || !area) return;

    installOfficeWorkspaceNavigation(views);
    if (heading) heading.textContent = views.length === 1 ? `${views[0].position.title} Workspace` : "My Office Workspaces";
    if (mandate) mandate.textContent = views.map(view => view.config.description).join(" · ");

    area.innerHTML = officeWorkspaceDashboardMarkup(views, user) + views.map(view => view.markup).join("");
    if (message) {
      message.textContent = "Your active office appointment and Committee access have been verified.";
      message.hidden = false;
    }

    if (area.dataset.officeFormsBound !== "true") {
      area.dataset.officeFormsBound = "true";
      area.addEventListener("submit", event => {
        const form = event.target.closest("form[data-office-form]");
        if (!form) return;
        event.preventDefault();
        const appointmentId = form.closest("[data-office-appointment]")?.dataset.officeAppointment;
        const appointment = officeHolderWorkspaces.find(item => item.id === appointmentId);
        if (appointment) saveOfficeWorkspaceForm(form, appointment);
      });
      area.addEventListener("click", event => {
        const button = event.target.closest("[data-office-open-section]");
        if (!button) return;
        const navButton = navigationButtonForOfficeSection(button.dataset.officeOpenSection);
        if (navButton) navButton.click();
      });
    }

    officeHolderWorkspaces = views.map(item => item.appointment);

    // Treasurer and Welfare keep their existing specialist forms and registers.
    if (views.some(view => ["treasurer", "welfare"].includes(view.config.key))) {
      await installSpecialistOfficeWorkspace();
    }

    const officeNav = $("officeWorkspaceNav");
    if (typeof window.openSection === "function") window.openSection("office-workspace", officeNav);
    else {
      document.querySelectorAll(".workspace-section").forEach(item => item.classList.remove("active"));
      section.classList.add("active");
      officeNav?.classList.add("active");
    }
  } catch (error) {
    console.error("Role-specific office workspace failed:", error);
    showStatus("Office workspace could not be loaded: " + error.message, "error");
  }
}

function navigationButtonForOfficeSection(sectionId) {
  return [...document.querySelectorAll("#mainNavigation button[data-section]")]
    .find(button => button.dataset.section === sectionId) || null;
}

function configKey(value) {
  return String(value || "office")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-");
}

// ============================================
// TREASURER + WELFARE SPECIALIST WORKSPACES
// ============================================

let specialistOfficeAppointments = {
  treasurer: null,
  welfare: null
};

function installSpecialistOfficeStyles() {
  if ($("specialistOfficeStyles")) return;

  const style = document.createElement("style");
  style.id = "specialistOfficeStyles";

  style.textContent = `
    #office-workspace .panel,
    #office-workspace .metric {
      background:#101d30;
      color:#e9f0fb;
      border:1px solid #293c57;
      box-shadow:none;
    }

    #office-workspace .panel h2,
    #office-workspace .panel h3,
    #office-workspace .metric strong {
      color:#f3d38f;
    }

    #office-workspace .muted,
    #office-workspace .metric small {
      color:#b9c8dc;
    }

    #office-workspace input,
    #office-workspace textarea,
    #office-workspace select {
      width:100%;
      padding:12px;
      margin:6px 0 13px;
      border:1px solid #435875;
      border-radius:8px;
      background:#0c192b;
      color:#fff;
      font:inherit;
    }

    #office-workspace button {
      padding:11px 16px;
      border:0;
      border-radius:8px;
      background:#e9b957;
      color:#14243a;
      font-weight:750;
      cursor:pointer;
    }

    #office-workspace button:disabled {
      opacity:.55;
      cursor:not-allowed;
    }

    .specialist-record {
      background:#192b43;
      border:1px solid #354a67;
      border-radius:10px;
      padding:15px;
      margin-top:12px;
      color:#e9f0fb;
    }

    .specialist-record strong {
      color:#f3d38f;
    }

    .specialist-record p {
      color:#c4d1e1;
      line-height:1.6;
      overflow-wrap:anywhere;
    }

    .specialist-actions {
      display:flex;
      flex-wrap:wrap;
      gap:8px;
      margin-top:12px;
    }

    .specialist-actions button.secondary {
      background:#354a67;
      color:#fff;
    }

    .specialist-status {
      display:inline-block;
      padding:5px 9px;
      border-radius:20px;
      background:#263e5d;
      color:#f3d38f;
      font-size:11px;
    }
  `;

  document.head.appendChild(style);
}

function specialistMessage(id, message, isError = false) {
  const element = $(id);
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#ff9999" : "#a8e4c1";
}

async function getSpecialistUser() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!user) throw new Error("Your session has expired. Please sign in again.");

  return user;
}

async function loadSpecialistAppointments() {
  const user = await getSpecialistUser();

  const { data: appointments, error } = await supabase
    .from("committee_v2_appointments")
    .select(`
      id,
      position_id,
      user_id,
      appointee_name,
      start_date,
      end_date,
      status,
      approval_status
    `)
    .eq("user_id", user.id)
    .eq("status", "active");

  if (error) throw error;

  const today = new Date().toISOString().slice(0, 10);

  const activeAppointments = (appointments || []).filter(item =>
    (!item.start_date || item.start_date <= today) &&
    (!item.end_date || item.end_date >= today) &&
    (
      !item.approval_status ||
      ["approved", "active"].includes(
        String(item.approval_status).toLowerCase()
      )
    )
  );

  const result = {
    treasurer: null,
    welfare: null
  };

  for (const appointment of activeAppointments) {
    const { data: position, error: positionError } = await supabase
      .from("committee_v2_positions")
      .select("id,title")
      .eq("id", appointment.position_id)
      .maybeSingle();

    if (positionError) throw positionError;
    if (!position) continue;

    const title = String(position.title || "").trim().toLowerCase();

    if (title === "treasurer / finance officer") {
      result.treasurer = appointment;
    }

    if (title === "director of welfare & safeguarding") {
      result.welfare = appointment;
    }
  }

  specialistOfficeAppointments = result;

  return { user, result };
}

// ============================================
// FINANCE REGISTER
// ============================================

async function loadFinanceRecords() {
  const appointment = specialistOfficeAppointments.treasurer;

  if (!appointment) return;

  const container = $("financeRecordsList");
  if (container) container.textContent = "Loading financial records...";

  const { data: records, error } = await supabase
    .from("committee_v2_finance_records")
    .select(`
      id,
      record_type,
      category,
      description,
      amount,
      currency,
      reference_number,
      status,
      submitted_by,
      approved_by,
      approved_at,
      created_at
    `)
    .eq("office_position_id", appointment.position_id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  const rows = records || [];

  $("financeTotalRecords").textContent = rows.length;

  $("financePendingRecords").textContent =
    rows.filter(item => item.status === "submitted").length;

  if (!container) return;

  if (!rows.length) {
    container.innerHTML = `
      <p class="muted">No financial records have been submitted yet.</p>
    `;
    return;
  }

  container.innerHTML = rows.map(record => {
    const amount = Number(record.amount).toLocaleString();

    const canReview =
      record.status === "submitted";

    return `
      <article class="specialist-record">
        <strong>${escapeHTML(record.category)}</strong>

        <p>
          ${escapeHTML(record.record_type.toUpperCase())}
          · ${escapeHTML(record.currency)} ${amount}
        </p>

        <p>${escapeHTML(record.description)}</p>

        <small>
          Reference:
          ${escapeHTML(record.reference_number || "Not provided")}
        </small>

        <p>
          <span class="specialist-status">
            ${escapeHTML(record.status)}
          </span>
        </p>

        <small>
          Recorded:
          ${record.created_at
            ? escapeHTML(new Date(record.created_at).toLocaleDateString())
            : "—"}
        </small>

        ${canReview ? `
          <div class="specialist-actions">
            <button
              type="button"
              data-finance-action="approve"
              data-finance-id="${escapeHTML(record.id)}">
              Approve
            </button>

            <button
              type="button"
              class="secondary"
              data-finance-action="reject"
              data-finance-id="${escapeHTML(record.id)}">
              Reject
            </button>
          </div>
        ` : ""}
      </article>
    `;
  }).join("");
}

async function submitFinanceRecord(event) {
  event.preventDefault();

  const appointment = specialistOfficeAppointments.treasurer;
  const form = $("financeRecordForm");
  const button = form?.querySelector("button[type='submit']");

  if (!appointment || !form || !button) return;

  const amount = Number($("financeAmount").value);

  if (!Number.isFinite(amount) || amount <= 0) {
    specialistMessage("financeFormMessage", "Enter a valid positive amount.", true);
    return;
  }

  const user = await getSpecialistUser();

  button.disabled = true;
  button.textContent = "Submitting...";

  try {
    const payload = {
      office_position_id: appointment.position_id,
      record_type: $("financeRecordType").value,
      category: $("financeCategory").value.trim(),
      description: $("financeDescription").value.trim(),
      amount,
      currency: $("financeCurrency").value,
      reference_number: $("financeReference").value.trim() || null,
      status: "submitted",
      submitted_by: user.id
    };

    const { error } = await supabase
      .from("committee_v2_finance_records")
      .insert(payload);

    if (error) throw error;

    form.reset();

    specialistMessage(
      "financeFormMessage",
      "Financial record submitted successfully. It is awaiting review."
    );

    await loadFinanceRecords();

  } catch (error) {
    console.error("Finance submission failed:", error);

    specialistMessage(
      "financeFormMessage",
      "Could not submit record: " + error.message,
      true
    );

  } finally {
    button.disabled = false;
    button.textContent = "Submit financial record";
  }
}

async function handleFinanceReview(event) {
  const button = event.target.closest("[data-finance-action]");
  if (!button) return;

  const appointment = specialistOfficeAppointments.treasurer;
  if (!appointment) return;

  const action = button.dataset.financeAction;
  const recordId = button.dataset.financeId;

  if (!["approve", "reject"].includes(action) || !recordId) return;

  const user = await getSpecialistUser();

  if (!confirm(
    action === "approve"
      ? "Approve this financial record? You cannot approve your own submission."
      : "Reject this financial record?"
  )) return;

  button.disabled = true;

  try {
    const update = {
      status: action === "approve" ? "approved" : "rejected",
      approved_by: user.id,
      approved_at: action === "approve"
        ? new Date().toISOString()
        : null,
      updated_at: new Date().toISOString()
    };

    let query = supabase
      .from("committee_v2_finance_records")
      .update(update)
      .eq("id", recordId)
      .eq("office_position_id", appointment.position_id)
      .eq("status", "submitted");

    const { data, error } = await query.select("id").maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error(
        "The record was not updated. Check approval permission and whether you submitted it yourself."
      );
    }

    await loadFinanceRecords();

    showStatus(
      action === "approve"
        ? "Financial record approved."
        : "Financial record rejected.",
      "success"
    );

  } catch (error) {
    console.error("Finance review failed:", error);

    showStatus(
      "Finance review failed: " + error.message,
      "error"
    );

  } finally {
    button.disabled = false;
  }
}

// ============================================
// WELFARE & SAFEGUARDING REGISTER
// ============================================

async function loadSafeguardingCases() {
  const appointment = specialistOfficeAppointments.welfare;

  if (!appointment) return;

  const container = $("safeguardingCasesList");
  if (container) container.textContent = "Loading restricted case register...";

  const { data: cases, error } = await supabase
    .from("committee_v2_safeguarding_cases")
    .select(`
      id,
      case_reference,
      category,
      priority,
      summary,
      status,
      created_at
    `)
    .eq("office_position_id", appointment.position_id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  if (!container) return;

  if (!cases?.length) {
    container.innerHTML = `
      <p class="muted">No safeguarding cases have been registered.</p>
    `;
    return;
  }

  container.innerHTML = cases.map(item => `
    <article class="specialist-record">
      <strong>${escapeHTML(item.case_reference)}</strong>

      <p>
        ${escapeHTML(item.category)}
        · Priority: ${escapeHTML(item.priority)}
      </p>

      <p>${escapeHTML(item.summary)}</p>

      <p>
        <span class="specialist-status">
          ${escapeHTML(item.status)}
        </span>
      </p>

      <label>
        Update case status
        <select
          data-case-status="${escapeHTML(item.id)}"
          aria-label="Update case status">
          ${["new", "reviewing", "referred", "resolved", "closed"]
            .map(status => `
              <option value="${status}"
                ${item.status === status ? "selected" : ""}>
                ${status.replace("_", " ")}
              </option>
            `).join("")}
        </select>
      </label>
    </article>
  `).join("");
}

async function submitSafeguardingCase(event) {
  event.preventDefault();

  const appointment = specialistOfficeAppointments.welfare;
  const form = $("safeguardingCaseForm");
  const button = form?.querySelector("button[type='submit']");

  if (!appointment || !form || !button) return;

  const summary = $("safeguardingSummary").value.trim();

  if (!summary) {
    specialistMessage(
      "safeguardingFormMessage",
      "Enter a brief non-identifying summary.",
      true
    );
    return;
  }

  const user = await getSpecialistUser();

  button.disabled = true;
  button.textContent = "Registering...";

  try {
    const payload = {
      office_position_id: appointment.position_id,
      category: $("safeguardingCategory").value,
      priority: $("safeguardingPriority").value,
      summary,
      status: "new",
      created_by: user.id
    };

    const { error } = await supabase
      .from("committee_v2_safeguarding_cases")
      .insert(payload);

    if (error) throw error;

    form.reset();

    specialistMessage(
      "safeguardingFormMessage",
      "Concern registered successfully."
    );

    await loadSafeguardingCases();

  } catch (error) {
    console.error("Safeguarding registration failed:", error);

    specialistMessage(
      "safeguardingFormMessage",
      "Could not register concern: " + error.message,
      true
    );

  } finally {
    button.disabled = false;
    button.textContent = "Register concern";
  }
}

async function updateSafeguardingStatus(select) {
  const appointment = specialistOfficeAppointments.welfare;
  if (!appointment || !select) return;

  const allowed = [
    "new",
    "reviewing",
    "referred",
    "resolved",
    "closed"
  ];

  if (!allowed.includes(select.value)) return;

  const previousValue = select.dataset.previousValue || "new";
  select.disabled = true;

  try {
    const { data, error } = await supabase
      .from("committee_v2_safeguarding_cases")
      .update({
        status: select.value,
        updated_at: new Date().toISOString()
      })
      .eq("id", select.dataset.caseStatus)
      .eq("office_position_id", appointment.position_id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new Error("The case could not be updated.");

    select.dataset.previousValue = select.value;

    showStatus("Safeguarding case status updated.", "success");

  } catch (error) {
    select.value = previousValue;

    showStatus(
      "Could not update case status: " + error.message,
      "error"
    );

  } finally {
    select.disabled = false;
  }
}

// ============================================
// INSTALL AND AUTHORIZE SPECIALIST WORKSPACES
// ============================================

async function installSpecialistOfficeWorkspace() {
  const section = $("office-workspace");
  const nav = $("officeWorkspaceNav");
  const message = $("officeWorkspaceMessage");

  if (!section || !nav || !message) return;

  installSpecialistOfficeStyles();

  // Keep the specialist area hidden until appointment verification succeeds.
  nav.hidden = true;
  section.hidden = true;

  $("treasurerOfficePanel").hidden = true;
  $("welfareOfficePanel").hidden = true;

  try {
    const { user, result } = await loadSpecialistAppointments();

    const hasTreasurer = Boolean(result.treasurer);
    const hasWelfare = Boolean(result.welfare);

    if (!hasTreasurer && !hasWelfare) {
      message.textContent =
        "No active Treasurer or Welfare & Safeguarding appointment is assigned to this account.";
      return;
    }

    nav.hidden = false;
    section.hidden = false;

    $("treasurerOfficePanel").hidden = !hasTreasurer;
    $("welfareOfficePanel").hidden = !hasWelfare;

    const titles = [];

    if (hasTreasurer) titles.push("Treasurer / Finance Officer");
    if (hasWelfare) titles.push("Director of Welfare & Safeguarding");

    $("officeWorkspaceHeading").textContent =
      titles.join(" and ");

    $("officeWorkspaceMandate").textContent =
      "Authorised specialist workspace · " + user.email;

    message.textContent =
      "Your active office appointment has been verified.";

    if (hasTreasurer) {
      await loadFinanceRecords();
    }

    if (hasWelfare) {
      await loadSafeguardingCases();
    }

    // Connect forms only once.
    const financeForm = $("financeRecordForm");

    if (financeForm && financeForm.dataset.installed !== "true") {
      financeForm.dataset.installed = "true";
      financeForm.addEventListener("submit", submitFinanceRecord);
    }

    const safeguardingForm = $("safeguardingCaseForm");

    if (
      safeguardingForm &&
      safeguardingForm.dataset.installed !== "true"
    ) {
      safeguardingForm.dataset.installed = "true";
      safeguardingForm.addEventListener(
        "submit",
        submitSafeguardingCase
      );
    }

    const financeList = $("financeRecordsList");

    if (financeList && financeList.dataset.installed !== "true") {
      financeList.dataset.installed = "true";
      financeList.addEventListener("click", handleFinanceReview);
    }

    const caseList = $("safeguardingCasesList");

    if (caseList && caseList.dataset.installed !== "true") {
      caseList.dataset.installed = "true";

      caseList.addEventListener("change", event => {
        const select = event.target.closest("[data-case-status]");
        if (select) updateSafeguardingStatus(select);
      });
    }

    $("financeRefreshButton")?.addEventListener(
      "click",
      loadFinanceRecords
    );

    $("safeguardingRefreshButton")?.addEventListener(
      "click",
      loadSafeguardingCases
    );

  } catch (error) {
    console.error("Specialist office workspace failed:", error);

    nav.hidden = true;
    section.hidden = true;

    message.textContent =
      "Specialist workspace could not be verified: " + error.message;

    showStatus(
      "Specialist workspace error: " + error.message,
      "error"
    );
  }
}



/**
 * Installs the top-right Committee account menu.
 * This function was missing in the uploaded file even though startCommitteeV2()
 * already called it. Keep this definition above startCommitteeV2().
 */
async function installCommitteeAccountMenu() {
  const menu = $("committeeAccountMenu");
  const trigger = $("committeeAccountTrigger");
  const dropdown = $("committeeAccountDropdown");
  const darkButton = $("committeeDarkModeButton");
  const profileButton = $("committeeProfileButton");
  const logoutButton = $("committeeLogoutButton");
  const profileDialog = $("committeeProfileDialog");

  if (!menu || !trigger || !dropdown) {
    console.warn("Committee account menu markup is incomplete.", {
      menuFound: !!menu,
      triggerFound: !!trigger,
      dropdownFound: !!dropdown
    });
    return;
  }

  // Prevent duplicate listeners if startup is ever run more than once.
  if (trigger.dataset.llAccountMenuBound !== "true") {
    trigger.dataset.llAccountMenuBound = "true";

    trigger.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();

      const opening = dropdown.hidden;
      dropdown.hidden = !opening;
      trigger.setAttribute("aria-expanded", String(opening));
    });

    dropdown.addEventListener("click", event => {
      event.stopPropagation();
    });

    document.addEventListener("click", event => {
      if (!menu.contains(event.target)) {
        dropdown.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Restore the saved theme without allowing storage restrictions to break
  // the account menu.
  const applyTheme = dark => {
    document.body.classList.toggle("committee-light-mode", !dark);
    darkButton?.setAttribute("aria-pressed", String(dark));

    try {
      localStorage.setItem("committee-dark-mode", dark ? "on" : "off");
    } catch (error) {
      console.warn("Could not save Committee theme preference:", error);
    }
  };

  let darkMode = true;
  try {
    darkMode = localStorage.getItem("committee-dark-mode") !== "off";
  } catch (error) {
    console.warn("Could not read Committee theme preference:", error);
  }
  document.body.classList.toggle("committee-light-mode", !darkMode);
  darkButton?.setAttribute("aria-pressed", String(darkMode));

  if (darkButton && darkButton.dataset.llThemeBound !== "true") {
    darkButton.dataset.llThemeBound = "true";
    darkButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      applyTheme(document.body.classList.contains("committee-light-mode"));
    });
  }

  if (profileButton && profileButton.dataset.llProfileBound !== "true") {
    profileButton.dataset.llProfileBound = "true";
    profileButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      dropdown.hidden = true;
      trigger.setAttribute("aria-expanded", "false");

      if (profileDialog?.showModal) {
        if (!profileDialog.open) profileDialog.showModal();
      } else if (profileDialog) {
        profileDialog.hidden = false;
      } else {
        showStatus("The Committee profile dialog was not found.", "error");
      }
    });
  }

  for (const closeId of ["committeeProfileClose", "committeeProfileDone"]) {
    const closeButton = $(closeId);
    if (closeButton && closeButton.dataset.llProfileCloseBound !== "true") {
      closeButton.dataset.llProfileCloseBound = "true";
      closeButton.addEventListener("click", event => {
        event.preventDefault();
        if (profileDialog?.close) profileDialog.close();
        else if (profileDialog) profileDialog.hidden = true;
      });
    }
  }

  if (profileDialog && profileDialog.dataset.llBackdropBound !== "true") {
    profileDialog.dataset.llBackdropBound = "true";
    profileDialog.addEventListener("click", event => {
      if (event.target === profileDialog && profileDialog.open) {
        profileDialog.close();
      }
    });
  }

  if (logoutButton && logoutButton.dataset.llLogoutBound !== "true") {
    logoutButton.dataset.llLogoutBound = "true";
    logoutButton.addEventListener("click", async event => {
      event.preventDefault();
      event.stopPropagation();

      const label = logoutButton.querySelector("span:last-child");
      const originalLabel = label?.textContent || logoutButton.textContent.trim();
      logoutButton.disabled = true;
      if (label) label.textContent = "Signing out...";
      else logoutButton.textContent = "Signing out...";

      try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        window.location.replace("./index.html");
      } catch (error) {
        console.error("Committee logout failed:", error);
        logoutButton.disabled = false;
        if (label) label.textContent = originalLabel;
        else logoutButton.textContent = originalLabel;
        showStatus("Logout failed: " + error.message, "error");
      }
    });
  }

  // Populate the account identity shown in the trigger and dropdown.
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;

    if (user) {
      const metadata = user.user_metadata || {};
      const name =
        metadata.display_name ||
        metadata.full_name ||
        metadata.name ||
        user.email?.split("@")[0] ||
        "LearnLoop Member";

      const nameElement = $("committeeAccountName");
      const emailElement = $("committeeAccountEmail");
      const avatarElement = $("committeeAccountAvatar");
      const greetingElement = $("committeeAccountGreeting");

      if (nameElement) nameElement.textContent = name;
      if (emailElement) emailElement.textContent = user.email || "";
      if (avatarElement) {
        avatarElement.textContent = name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map(part => part.charAt(0).toUpperCase())
          .join("") || "LL";
      }
      if (greetingElement) greetingElement.textContent = `Hello, ${name}`;
    }
  } catch (error) {
    console.warn("Committee account details could not be loaded:", error);
  }

  console.info("Committee account menu installed.");
}



/* =========================================================
   DEPARTMENTS & TEAMS WORKSPACE
   Added as a self-contained module; existing workspaces remain intact.
   ========================================================= */

let departmentWorkspaceUser = null;
let departmentWorkspaceIsHost = false;
let departmentRows = [];
let departmentTeamRows = [];
let departmentMembershipRows = [];
let departmentTeamMembershipRows = [];
let departmentAppointmentRows = [];
let departmentMemberOptions = [];
let selectedDepartmentId = "";

function installDepartmentWorkspaceStyles() {
  if (document.getElementById("ll-department-workspace-styles")) return;
  const style = document.createElement("style");
  style.id = "ll-department-workspace-styles";
  style.textContent = `
    #departments .dw-shell{display:grid;gap:18px;color:var(--text-color,#e8edf7)}
    #departments .dw-panel{background:var(--card-bg,#17243a);border:1px solid var(--border-color,#30415d);border-radius:14px;padding:18px;min-width:0}
    #departments .dw-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    #departments .dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
    #departments .dw-metric{padding:15px;border:1px solid var(--border-color,#30415d);border-radius:11px;background:var(--panel-bg,#1d2d47)}
    #departments .dw-metric small{display:block;color:var(--muted-color,#9aabc2);font-size:11px}
    #departments .dw-metric strong{display:block;font-size:24px;margin-top:6px}
    #departments .dw-form{display:grid;gap:10px}
    #departments .dw-form label{display:grid;gap:5px;font-size:11px;font-weight:700;color:var(--muted-color,#aab8cc)}
    #departments .dw-form input,#departments .dw-form textarea,#departments .dw-form select,#departments .dw-toolbar input,#departments .dw-toolbar select{width:100%;min-width:0;padding:10px 11px;border:1px solid var(--border-color,#40516d);border-radius:8px;background:var(--input-bg,#101d31);color:var(--text-color,#edf2fb);font:inherit}
    #departments .dw-form textarea{min-height:75px;resize:vertical}
    #departments .dw-actions{display:flex;gap:8px;flex-wrap:wrap}
    #departments .dw-btn{border:0;border-radius:8px;padding:10px 14px;background:#5548e8;color:#fff;font-weight:700;cursor:pointer}
    #departments .dw-btn.secondary{background:#34445f}
    #departments .dw-btn:disabled{opacity:.55;cursor:wait}
    #departments .dw-toolbar{display:flex;gap:10px;flex-wrap:wrap}
    #departments .dw-toolbar>*{flex:1;min-width:160px}
    #departments .dw-list{display:grid;gap:9px}
    #departments .dw-item{padding:13px;border:1px solid var(--border-color,#344762);border-radius:10px;background:var(--panel-bg,#1c2b43);display:grid;gap:8px}
    #departments .dw-item-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
    #departments .dw-item p{margin:0;color:var(--muted-color,#a8b6ca);font-size:12px;line-height:1.55}
    #departments .dw-tag{font-size:10px;padding:4px 8px;border-radius:20px;background:#293d5c;color:#c7d8f1;white-space:nowrap}
    #departments .dw-muted{color:var(--muted-color,#9aabc2);font-size:12px}
    #departments .dw-message{font-size:12px;min-height:18px}
    @media(max-width:760px){#departments .dw-grid{grid-template-columns:1fr}#departments .dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `;
  document.head.appendChild(style);
}

function departmentWorkspaceMarkup() {
  return `
    <div class="dw-shell">
      <div>
        <h2 style="margin:0 0 6px">Departments &amp; Teams</h2>
        <p class="dw-muted">Manage institutional departments, teams, memberships and departmental appointments.</p>
      </div>
      <div id="dwAccessMessage" class="dw-message" aria-live="polite"></div>
      <div class="dw-metrics">
        <div class="dw-metric"><small>Total departments</small><strong id="dwTotalDepartments">0</strong></div>
        <div class="dw-metric"><small>Active departments</small><strong id="dwActiveDepartments">0</strong></div>
        <div class="dw-metric"><small>Teams</small><strong id="dwTotalTeams">0</strong></div>
        <div class="dw-metric"><small>Active appointments</small><strong id="dwActiveAppointments">0</strong></div>
      </div>
      <section class="dw-panel">
        <div class="dw-toolbar">
          <input id="dwSearch" type="search" placeholder="Search departments">
          <select id="dwStatusFilter"><option value="all">All statuses</option><option value="active">Active</option><option value="under_review">Under review</option><option value="inactive">Inactive</option><option value="archived">Archived</option></select>
        </div>
        <div id="dwDepartmentList" class="dw-list" style="margin-top:14px"></div>
      </section>
      <div id="dwHostTools" class="dw-grid" hidden>
        <section class="dw-panel">
          <h3 id="dwDepartmentFormTitle">Create department</h3>
          <form id="dwDepartmentForm" class="dw-form">
            <input type="hidden" name="id">
            <label>Department name<input name="name" required maxlength="140"></label>
            <label>Department code<input name="department_code" required maxlength="40"></label>
            <label>Description<textarea name="description"></textarea></label>
            <label>Mission<textarea name="mission"></textarea></label>
            <label>Vision<textarea name="vision"></textarea></label>
            <label>Objectives<textarea name="objectives"></textarea></label>
            <label>Status<select name="status"><option value="active">Active</option><option value="under_review">Under review</option><option value="inactive">Inactive</option><option value="archived">Archived</option></select></label>
            <div class="dw-actions"><button class="dw-btn" type="submit">Save department</button><button class="dw-btn secondary" type="button" id="dwDepartmentReset">Clear</button></div>
            <div class="dw-message" id="dwDepartmentMessage" aria-live="polite"></div>
          </form>
        </section>
        <section class="dw-panel">
          <h3>Create team</h3>
          <form id="dwTeamForm" class="dw-form">
            <label>Team name<input name="name" required maxlength="140"></label>
            <label>Description<textarea name="description"></textarea></label>
            <label>Department<select name="department_id" id="dwTeamDepartment"></select></label>
            <label>Team leader<select name="team_leader_user_id" id="dwTeamLeader"><option value="">No leader assigned</option></select></label>
            <label>Member capacity<input name="member_limit" type="number" min="1" max="500" value="20" required></label>
            <div class="dw-actions"><button class="dw-btn" type="submit">Create team</button></div>
            <div class="dw-message" id="dwTeamMessage" aria-live="polite"></div>
          </form>
        </section>
        <section class="dw-panel">
          <h3>Manage department membership</h3>
          <form id="dwMembershipForm" class="dw-form">
            <label>Department<select name="department_id" id="dwMembershipDepartment" required></select></label>
            <label>Committee member<select name="user_id" id="dwMembershipUser" required></select></label>
            <label>Membership type<select name="membership_type"><option value="member">Member</option><option value="coordinator">Coordinator</option><option value="advisor">Advisor</option><option value="volunteer">Volunteer</option></select></label>
            <label>Responsibilities<textarea name="responsibilities"></textarea></label>
            <div class="dw-actions"><button class="dw-btn" type="submit">Add or update member</button></div>
            <div class="dw-message" id="dwMembershipMessage" aria-live="polite"></div>
          </form>
        </section>
        <section class="dw-panel">
          <h3>Assign member to a team</h3>
          <form id="dwTeamMemberForm" class="dw-form">
            <label>Team<select name="team_id" id="dwTeamMemberTeam" required></select></label>
            <label>Committee member<select name="member_user_id" id="dwTeamMemberUser" required></select></label>
            <label><span>Primary team</span><select name="is_primary"><option value="false">No</option><option value="true">Yes</option></select></label>
            <div class="dw-actions"><button class="dw-btn" type="submit">Assign to team</button></div>
            <div class="dw-message" id="dwTeamMemberMessage" aria-live="polite"></div>
          </form>
        </section>
        <section class="dw-panel">
          <h3>Appoint department leader</h3>
          <form id="dwAppointmentForm" class="dw-form">
            <label>Department<select name="department_id" id="dwAppointmentDepartment" required></select></label>
            <label>Committee member<select name="user_id" id="dwAppointmentUser" required></select></label>
            <label>Position title<input name="position_title" required maxlength="140" placeholder="e.g. Department Coordinator"></label>
            <label>Appointment type<select name="appointment_type"><option value="permanent">Permanent</option><option value="acting">Acting</option><option value="temporary">Temporary</option></select></label>
            <label>Responsibilities<textarea name="responsibilities"></textarea></label>
            <label>Mandate<textarea name="mandate"></textarea></label>
            <label>Start date<input name="start_date" type="date"></label>
            <label>End date<input name="end_date" type="date"></label>
            <div class="dw-actions"><button class="dw-btn" type="submit">Create appointment</button></div>
            <div class="dw-message" id="dwAppointmentMessage" aria-live="polite"></div>
          </form>
        </section>
      </div>
      <div class="dw-grid">
        <section class="dw-panel">
          <h3>Teams directory</h3>
          <div id="dwTeamList" class="dw-list"></div>
        </section>
        <section class="dw-panel">
          <h3>Department appointments</h3>
          <div id="dwAppointmentList" class="dw-list"></div>
        </section>
        <section class="dw-panel">
          <h3>Department membership directory</h3>
          <div id="dwMembershipList" class="dw-list"></div>
        </section>
        <section class="dw-panel">
          <h3>Team membership directory</h3>
          <div id="dwTeamMembershipList" class="dw-list"></div>
        </section>
      </div>
    </div>`;
}

function dwMessage(id, message, error = false) {
  const node = document.getElementById(id);
  if (!node) return;
  node.textContent = message || "";
  node.style.color = error ? "#ff9b9b" : "#69d6a0";
}

function dwText(value) {
  return escapeHTML(value == null ? "" : String(value));
}

async function loadDepartmentWorkspace() {
  const section = document.getElementById("departments");
  if (!section) return;
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) {
    section.innerHTML = '<p class="dw-muted">Sign in to access the Committee workspace.</p>';
    return;
  }
  departmentWorkspaceUser = user;
  const { data: access, error: accessError } = await supabase
    .from("committee_v2_access")
    .select("access_role,status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (accessError) throw accessError;
  if (!access || access.status !== "active") {
    section.innerHTML = '<p class="dw-muted">Your Committee V2 access is not active.</p>';
    return;
  }
  departmentWorkspaceIsHost = access.access_role === "host";
  installDepartmentWorkspaceStyles();
  if (!section.querySelector(".dw-shell")) section.innerHTML = departmentWorkspaceMarkup();
  const toolsPanel = document.getElementById("dwHostTools");
  if (toolsPanel) toolsPanel.hidden = !departmentWorkspaceIsHost;
  await refreshDepartmentWorkspace();
  bindDepartmentWorkspaceEvents();
}

async function refreshDepartmentWorkspace() {
  const [departments, teams, memberships, teamMemberships, appointments, members] = await Promise.all([
    supabase.from("committee_departments").select("*").order("name"),
    supabase.from("committee_teams").select("id,name,description,department_id,team_leader_user_id,member_limit,is_active").order("name"),
    supabase.from("committee_department_memberships").select("id,department_id,user_id,membership_type,status,responsibilities"),
    departmentWorkspaceIsHost
      ? supabase.from("committee_team_memberships").select("id,team_id,member_user_id,is_primary")
      : Promise.resolve({ data: [], error: null }),
    supabase.from("committee_department_appointments").select("id,department_id,user_id,position_title,appointment_type,responsibilities,mandate,start_date,end_date,status").order("created_at", { ascending: false }),
    supabase.from("committee_portal_members").select("user_id,email,role,active").eq("active", true)
  ]);
  for (const result of [departments, teams, memberships, teamMemberships, appointments, members]) {
    if (result.error) throw result.error;
  }
  departmentRows = departments.data || [];
  departmentTeamRows = teams.data || [];
  departmentMembershipRows = memberships.data || [];
  departmentTeamMembershipRows = teamMemberships.data || [];
  departmentAppointmentRows = appointments.data || [];
  departmentMemberOptions = members.data || [];
  renderDepartmentWorkspace();
}

function renderDepartmentWorkspace() {
  const activeDepartments = departmentRows.filter(row => row.status === "active").length;
  const activeAppointments = departmentAppointmentRows.filter(row => row.status === "active").length;
  const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  set("dwTotalDepartments", departmentRows.length);
  set("dwActiveDepartments", activeDepartments);
  set("dwTotalTeams", departmentTeamRows.length);
  set("dwActiveAppointments", activeAppointments);

  const search = (document.getElementById("dwSearch")?.value || "").toLowerCase();
  const status = document.getElementById("dwStatusFilter")?.value || "all";
  const visible = departmentRows.filter(row =>
    (status === "all" || row.status === status) &&
    [row.name, row.department_code, row.description].join(" ").toLowerCase().includes(search)
  );
  const directory = document.getElementById("dwDepartmentList");
  if (directory) directory.innerHTML = visible.length ? visible.map(row => {
    const teams = departmentTeamRows.filter(team => team.department_id === row.id).length;
    const members = departmentMembershipRows.filter(item => item.department_id === row.id && item.status === "active").length;
    const appointments = departmentAppointmentRows.filter(item => item.department_id === row.id && item.status === "active").length;
    return `<article class="dw-item">
      <div class="dw-item-head"><strong>${dwText(row.name)}</strong><span class="dw-tag">${dwText(row.status)}</span></div>
      <p><b>${dwText(row.department_code)}</b> · ${teams} teams · ${members} active memberships · ${appointments} appointments</p>
      ${row.description ? `<p>${dwText(row.description)}</p>` : ""}
      ${row.mission ? `<p><b>Mission:</b> ${dwText(row.mission)}</p>` : ""}
      ${departmentWorkspaceIsHost ? `<div class="dw-actions"><button type="button" class="dw-btn secondary" data-dw-edit="${dwText(row.id)}">Edit department</button></div>` : ""}
    </article>`;
  }).join("") : '<p class="dw-muted">No departments match your search.</p>';

  const departmentOptions = '<option value="">Select department</option>' + departmentRows.filter(d => d.status !== "archived").map(d => `<option value="${dwText(d.id)}">${dwText(d.name)}</option>`).join("");
  ["dwTeamDepartment", "dwAppointmentDepartment", "dwMembershipDepartment"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const old = el.value;
      el.innerHTML = departmentOptions;
      if (old) el.value = old;
    }
  });
  const userOptions = '<option value="">Select committee member</option>' + departmentMemberOptions.map(m => `<option value="${dwText(m.user_id)}">${dwText(m.email || m.user_id)} · ${dwText(m.role || "member")}</option>`).join("");
  ["dwTeamLeader", "dwAppointmentUser", "dwMembershipUser", "dwTeamMemberUser"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const old = el.value;
      el.innerHTML = (id === "dwTeamLeader" ? '<option value="">No leader assigned</option>' : userOptions) + (id === "dwTeamLeader" ? userOptions.replace('<option value="">Select committee member</option>', "") : "");
      if (old) el.value = old;
    }
  });

  const teamSelect = document.getElementById("dwTeamMemberTeam");
  if (teamSelect) {
    const old = teamSelect.value;
    teamSelect.innerHTML = '<option value="">Select team</option>' + departmentTeamRows.map(t => `<option value="${dwText(t.id)}">${dwText(t.name)}</option>`).join("");
    if (old) teamSelect.value = old;
  }

  const teamList = document.getElementById("dwTeamList");
  if (teamList) teamList.innerHTML = departmentTeamRows.length ? departmentTeamRows.map(team => {
    const dept = departmentRows.find(d => d.id === team.department_id);
    const leader = departmentMemberOptions.find(m => m.user_id === team.team_leader_user_id);
    return `<article class="dw-item"><div class="dw-item-head"><strong>${dwText(team.name)}</strong><span class="dw-tag">${team.is_active ? "Active" : "Inactive"}</span></div><p>${dwText(dept?.name || "No department assigned")} · Capacity: ${dwText(team.member_limit)}</p><p>Leader: ${dwText(leader?.email || "Not assigned")}</p>${team.description ? `<p>${dwText(team.description)}</p>` : ""}</article>`;
  }).join("") : '<p class="dw-muted">No teams have been created yet.</p>';

  const appointmentList = document.getElementById("dwAppointmentList");
  if (appointmentList) appointmentList.innerHTML = departmentAppointmentRows.length ? departmentAppointmentRows.map(item => {
    const dept = departmentRows.find(d => d.id === item.department_id);
    const member = departmentMemberOptions.find(m => m.user_id === item.user_id);
    return `<article class="dw-item"><div class="dw-item-head"><strong>${dwText(item.position_title)}</strong><span class="dw-tag">${dwText(item.status)}</span></div><p>${dwText(dept?.name || "Department")} · ${dwText(member?.email || item.user_id)} · ${dwText(item.appointment_type)}</p><p>${dwText(item.start_date || "Start date not set")} – ${dwText(item.end_date || "No end date")}</p>${item.responsibilities ? `<p>${dwText(item.responsibilities)}</p>` : ""}${departmentWorkspaceIsHost && item.status === "active" ? `<div class="dw-actions"><button type="button" class="dw-btn secondary" data-dw-appointment-status="${dwText(item.id)}" data-status="ended">End appointment</button><button type="button" class="dw-btn secondary" data-dw-appointment-status="${dwText(item.id)}" data-status="revoked">Revoke</button></div>` : ""}</article>`;
  }).join("") : '<p class="dw-muted">No department appointments have been recorded.</p>';

  const membershipList = document.getElementById("dwMembershipList");
  if (membershipList) membershipList.innerHTML = departmentMembershipRows.length ? departmentMembershipRows.map(item => {
    const dept = departmentRows.find(d => d.id === item.department_id);
    const member = departmentMemberOptions.find(m => m.user_id === item.user_id);
    return `<article class="dw-item"><div class="dw-item-head"><strong>${dwText(member?.email || item.user_id)}</strong><span class="dw-tag">${dwText(item.status)}</span></div><p>${dwText(dept?.name || "Department")} · ${dwText(item.membership_type)}</p>${item.responsibilities ? `<p>${dwText(item.responsibilities)}</p>` : ""}</article>`;
  }).join("") : '<p class="dw-muted">No department memberships recorded.</p>';

  const teamMembershipList = document.getElementById("dwTeamMembershipList");
  if (teamMembershipList) teamMembershipList.innerHTML = departmentTeamMembershipRows.length ? departmentTeamMembershipRows.map(item => {
    const team = departmentTeamRows.find(t => t.id === item.team_id);
    const member = departmentMemberOptions.find(m => m.user_id === item.member_user_id);
    return `<article class="dw-item"><strong>${dwText(member?.email || item.member_user_id)}</strong><p>${dwText(team?.name || "Team")} · ${item.is_primary ? "Primary team" : "Additional team"}</p></article>`;
  }).join("") : '<p class="dw-muted">No team assignments recorded.</p>';
}

function bindDepartmentWorkspaceEvents() {
  const section = document.getElementById("departments");
  if (!section || section.dataset.dwEventsBound === "true") return;
  section.dataset.dwEventsBound = "true";

  section.addEventListener("input", event => {
    if (event.target.id === "dwSearch") renderDepartmentWorkspace();
  });
  section.addEventListener("change", event => {
    if (event.target.id === "dwStatusFilter") renderDepartmentWorkspace();
  });
  section.addEventListener("click", async event => {
    const appointmentAction = event.target.closest("[data-dw-appointment-status]");
    if (appointmentAction && departmentWorkspaceIsHost) {
      const { error } = await supabase.from("committee_department_appointments")
        .update({ status: appointmentAction.dataset.status })
        .eq("id", appointmentAction.dataset.dwAppointmentStatus);
      if (error) { dwMessage("dwAccessMessage", error.message, true); return; }
      dwMessage("dwAccessMessage", `Appointment ${appointmentAction.dataset.status}.`);
      await refreshDepartmentWorkspace();
      return;
    }
    const edit = event.target.closest("[data-dw-edit]");
    if (!edit || !departmentWorkspaceIsHost) return;
    const row = departmentRows.find(item => item.id === edit.dataset.dwEdit);
    if (!row) return;
    const form = document.getElementById("dwDepartmentForm");
    for (const [key, value] of Object.entries(row)) {
      const input = form?.elements.namedItem(key);
      if (input && typeof value === "string") input.value = value;
    }
    document.getElementById("dwDepartmentFormTitle").textContent = "Edit department";
    form?.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.getElementById("dwDepartmentReset")?.addEventListener("click", () => {
    document.getElementById("dwDepartmentForm")?.reset();
    document.getElementById("dwDepartmentFormTitle").textContent = "Create department";
  });

  document.getElementById("dwDepartmentForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!departmentWorkspaceIsHost) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const id = values.id;
    delete values.id;
    values.name = values.name.trim();
    values.department_code = values.department_code.trim().toUpperCase();
    if (!id) values.created_by = departmentWorkspaceUser.id;
    else delete values.created_by;
    const messageId = "dwDepartmentMessage";
    dwMessage(messageId, "Saving department...");
    const query = id
      ? supabase.from("committee_departments").update(values).eq("id", id)
      : supabase.from("committee_departments").insert(values);
    const { error } = await query;
    if (error) { dwMessage(messageId, error.message, true); return; }
    form.reset();
    document.getElementById("dwDepartmentFormTitle").textContent = "Create department";
    dwMessage(messageId, "Department saved successfully.");
    await refreshDepartmentWorkspace();
  });

  document.getElementById("dwTeamForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!departmentWorkspaceIsHost) return;
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const payload = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      department_id: values.department_id || null,
      team_leader_user_id: values.team_leader_user_id || null,
      member_limit: Number(values.member_limit),
      is_active: true
    };
    dwMessage("dwTeamMessage", "Creating team...");
    const { error } = await supabase.from("committee_teams").insert(payload);
    if (error) { dwMessage("dwTeamMessage", error.message, true); return; }
    event.currentTarget.reset();
    dwMessage("dwTeamMessage", "Team created successfully.");
    await refreshDepartmentWorkspace();
  });

  document.getElementById("dwMembershipForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!departmentWorkspaceIsHost) return;
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const payload = { department_id: values.department_id, user_id: values.user_id,
      membership_type: values.membership_type, status: "active",
      responsibilities: values.responsibilities.trim() || null,
      added_by: departmentWorkspaceUser.id, joined_at: new Date().toISOString() };
    const { error } = await supabase.from("committee_department_memberships")
      .upsert(payload, { onConflict: "department_id,user_id" });
    if (error) { dwMessage("dwMembershipMessage", error.message, true); return; }
    event.currentTarget.reset();
    dwMessage("dwMembershipMessage", "Department membership saved.");
    await refreshDepartmentWorkspace();
  });

  document.getElementById("dwTeamMemberForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!departmentWorkspaceIsHost) return;
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const payload = { team_id: values.team_id, member_user_id: values.member_user_id,
      is_primary: values.is_primary === "true", assigned_by: departmentWorkspaceUser.id,
      assigned_at: new Date().toISOString() };
    const { error } = await supabase.from("committee_team_memberships")
      .upsert(payload, { onConflict: "team_id,member_user_id" });
    if (error) { dwMessage("dwTeamMemberMessage", error.message, true); return; }
    event.currentTarget.reset();
    dwMessage("dwTeamMemberMessage", "Member assigned to team.");
    await refreshDepartmentWorkspace();
  });

  document.getElementById("dwAppointmentForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!departmentWorkspaceIsHost) return;
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const payload = {
      department_id: values.department_id,
      user_id: values.user_id,
      position_title: values.position_title.trim(),
      appointment_type: values.appointment_type,
      responsibilities: values.responsibilities.trim() || null,
      mandate: values.mandate.trim() || null,
      start_date: values.start_date || null,
      end_date: values.end_date || null,
      status: "active",
      appointed_by: departmentWorkspaceUser.id
    };
    dwMessage("dwAppointmentMessage", "Creating appointment...");
    const { error } = await supabase.from("committee_department_appointments").insert(payload);
    if (error) { dwMessage("dwAppointmentMessage", error.message, true); return; }
    event.currentTarget.reset();
    dwMessage("dwAppointmentMessage", "Department appointment created.");
    await refreshDepartmentWorkspace();
  });
}

async function installDepartmentWorkspace() {
  const section = document.getElementById("departments");
  if (!section) {
    console.info("Departments section is not present on this page.");
    return;
  }
  try {
    await loadDepartmentWorkspace();
  } catch (error) {
    console.error("Departments & Teams workspace failed:", error);
    const message = document.getElementById("dwAccessMessage");
    if (message) {
      message.textContent = "Departments workspace could not load: " + error.message;
      message.style.color = "#ff9b9b";
    } else {
      section.insertAdjacentHTML("afterbegin", `<p role="alert">Departments workspace could not load: ${dwText(error.message)}</p>`);
    }
  }
}




/* =========================================================
   COMMITTEE DELIVERY, MEETINGS, DOCUMENTS & TRUST CENTRE
   New modules use the existing Supabase client and V2 access table.
   ========================================================= */

const llOpsState = { user:null, host:false, departments:[], projects:[], tasks:[], meetings:[], attendance:[], meetingMembers:[], announcements:[], documents:[], upgrades:[], verifications:[], upgradeCatalog:[] };
const llOpsText = value => escapeHTML(value == null ? "" : String(value));
const llOpsMessage = (id, msg, bad=false) => { const n=document.getElementById(id); if(n){n.textContent=msg||"";n.style.color=bad?"#ff9b9b":"#69d6a0";} };
const llOpsOptions = (rows, label="name") => rows.map(r=>`<option value="${llOpsText(r.id)}">${llOpsText(r[label])}</option>`).join("");

function installCommitteeOpsStyles(){
 if(document.getElementById('ll-ops-styles')) return;
 const st=document.createElement('style');st.id='ll-ops-styles';st.textContent=`
 .ll-ops{display:grid;gap:16px}.ll-ops-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;align-items:start}
 .ll-ops-panel{background:var(--card-bg,#17243a);border:1px solid var(--border-color,#30415d);border-radius:14px;padding:16px;min-width:0}
 .ll-ops-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ll-ops-form label{display:grid;gap:5px;font-size:11px;font-weight:700;color:var(--muted-color,#aab8cc)}
 .ll-ops-form input,.ll-ops-form select,.ll-ops-form textarea{width:100%;min-width:0;padding:10px;border-radius:8px;border:1px solid var(--border-color,#40516d);background:var(--input-bg,#101d31);color:var(--text-color,#edf2fb);font:inherit}
 .ll-ops-form .wide{grid-column:1/-1}.ll-ops-form button,.ll-ops-btn{border:0;border-radius:8px;padding:10px 13px;background:#5548e8;color:white;font-weight:700;cursor:pointer}.ll-ops-btn.secondary{background:#34445f}
 .ll-ops-list{display:grid;gap:9px}.ll-ops-item{padding:13px;border:1px solid var(--border-color,#344762);border-radius:10px;background:var(--panel-bg,#1c2b43);display:grid;gap:7px;min-width:0}
 .ll-ops-item p{margin:0;color:var(--muted-color,#a8b6ca);font-size:12px;line-height:1.5;overflow-wrap:anywhere}.ll-ops-item-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.ll-ops-tag{font-size:10px;border-radius:20px;padding:4px 8px;background:#293d5c;color:#c7d8f1;white-space:nowrap}
 .ll-ops-muted{font-size:12px;color:var(--muted-color,#9aabc2)}.ll-ops-actions{display:flex;gap:7px;flex-wrap:wrap}.ll-ops-message{min-height:18px;font-size:12px}
 @media(max-width:650px){.ll-ops-form{grid-template-columns:1fr}.ll-ops-form .wide{grid-column:auto}}
 `;document.head.appendChild(st);
}

async function llOpsAccess(){
 const {data:{user},error:uerr}=await supabase.auth.getUser();if(uerr)throw uerr;if(!user)throw new Error('Please sign in again.');
 const {data:access,error:aerr}=await supabase.from('committee_v2_access').select('access_role,status').eq('user_id',user.id).maybeSingle();if(aerr)throw aerr;
 if(!access||access.status!=='active')throw new Error('Your Committee Workspace access is not active.');
 llOpsState.user=user;llOpsState.host=access.access_role==='host';
}

function projectsMarkup(){return `<div class="ll-ops"><div class="ll-ops-message" id="llProjectsMessage" aria-live="polite"></div>
 <div class="ll-ops-grid"><article class="ll-ops-panel" id="llProjectCreatePanel"><h2>Create project</h2><form id="llProjectForm" class="ll-ops-form">
 <label>Project name<input name="project_name" required maxlength="160"></label><label>Department<select name="department_id" id="llProjectDepartment" required></select></label>
 <label>Project leader (user UUID)<input name="project_leader" placeholder="Optional account UUID"></label><label>Status<select name="status"><option value="planned">Planned</option><option value="active">Active</option><option value="on_hold">On hold</option></select></label>
 <label>Start date<input name="start_date" type="date"></label><label>End date<input name="end_date" type="date"></label><label>Budget (RWF)<input name="budget" type="number" min="0" step="1"></label><label>Progress (%)<input name="progress" type="number" min="0" max="100" value="0"></label>
 <label class="wide">Description<textarea name="description" rows="2"></textarea></label><label class="wide">Objectives<textarea name="objectives" rows="2"></textarea></label><button type="submit">Save project</button></form></article>
 <article class="ll-ops-panel" id="llTaskCreatePanel"><h2>Create task</h2><form id="llTaskForm" class="ll-ops-form">
 <label>Project<select name="project_id" id="llTaskProject" required></select></label><label>Task title<input name="title" required maxlength="160"></label><label>Assigned user UUID<input name="assigned_to" placeholder="Optional"></label><label>Priority<select name="priority"><option>low</option><option selected>medium</option><option>high</option><option>urgent</option></select></label>
 <label>Due date<input name="due_date" type="date"></label><label>Status<select name="status"><option>pending</option><option>in_progress</option><option>blocked</option></select></label><label class="wide">Description<textarea name="description" rows="2"></textarea></label><button type="submit">Create task</button></form></article></div>
 <article class="ll-ops-panel"><div class="ll-ops-item-head"><h2>Projects</h2><button class="ll-ops-btn secondary" id="llProjectsRefresh" type="button">Refresh</button></div><div id="llProjectList" class="ll-ops-list">Loading projects…</div></article>
 <article class="ll-ops-panel"><h2>Tasks</h2><div id="llTaskList" class="ll-ops-list">Loading tasks…</div></article></div>`}

async function refreshProjects(){
 const [d,p,t]=await Promise.all([supabase.from('committee_departments').select('id,name').order('name'),supabase.from('committee_department_projects').select('*').order('created_at',{ascending:false}),supabase.from('committee_department_project_tasks').select('*').order('due_date',{ascending:true})]);
 for(const x of [d,p,t])if(x.error)throw x.error;llOpsState.departments=d.data||[];llOpsState.projects=p.data||[];llOpsState.tasks=t.data||[];
 const dept=document.getElementById('llProjectDepartment');if(dept){const old=dept.value;dept.innerHTML='<option value="">Select department</option>'+llOpsOptions(llOpsState.departments);if(old)dept.value=old;}
 const proj=document.getElementById('llTaskProject');if(proj){const old=proj.value;proj.innerHTML='<option value="">Select project</option>'+llOpsOptions(llOpsState.projects,'project_name');if(old)proj.value=old;}
 const pl=document.getElementById('llProjectList');if(pl)pl.innerHTML=llOpsState.projects.length?llOpsState.projects.map(x=>{const dep=llOpsState.departments.find(d=>d.id===x.department_id);return `<div class="ll-ops-item"><div class="ll-ops-item-head"><strong>${llOpsText(x.project_name)}</strong><span class="ll-ops-tag">${llOpsText(x.status)}</span></div><p>${llOpsText(dep?.name||'Department')} · ${Number(x.progress)||0}% complete · ${llOpsText(x.start_date||'No start date')} – ${llOpsText(x.end_date||'No end date')}</p><p>${llOpsText(x.description||'')}</p><div class="ll-ops-actions">${llOpsState.host?`<button class="ll-ops-btn secondary" data-ll-project-progress="${llOpsText(x.id)}">Update progress</button>`:''}</div></div>`}).join(''):'<p class="ll-ops-muted">No projects recorded yet.</p>';
 const tl=document.getElementById('llTaskList');if(tl)tl.innerHTML=llOpsState.tasks.length?llOpsState.tasks.map(x=>`<div class="ll-ops-item"><div class="ll-ops-item-head"><strong>${llOpsText(x.title)}</strong><span class="ll-ops-tag">${llOpsText(x.status)}</span></div><p>${llOpsText(x.priority)} priority · Due ${llOpsText(x.due_date||'not set')} · Assigned: ${llOpsText(x.assigned_to||'unassigned')}</p><p>${llOpsText(x.description||'')}</p>${llOpsState.host?`<div class="ll-ops-actions"><button class="ll-ops-btn secondary" data-ll-task-status="${llOpsText(x.id)}" data-next-status="${x.status==='completed'?'in_progress':'completed'}">Mark ${x.status==='completed'?'in progress':'completed'}</button></div>`:''}</div>`).join(''):'<p class="ll-ops-muted">No tasks recorded yet.</p>';
}
async function installProjectsWorkspace(){const s=document.getElementById('projects');if(!s)return;try{await llOpsAccess();installCommitteeOpsStyles();s.innerHTML=`<div class="heading"><div><span class="eyebrow">Department delivery</span><h1>Projects &amp; Tasks</h1><p>Plan work, assign tasks and monitor delivery.</p></div></div>${projectsMarkup()}`;if(!llOpsState.host){document.getElementById('llProjectCreatePanel').hidden=true;document.getElementById('llTaskCreatePanel').hidden=true;}await refreshProjects();
 document.getElementById('llProjectsRefresh').onclick=()=>refreshProjects().catch(e=>llOpsMessage('llProjectsMessage',e.message,true));
 document.getElementById('llProjectForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const v=Object.fromEntries(new FormData(e.currentTarget));const payload={...v,budget:v.budget?Number(v.budget):null,progress:Number(v.progress||0),created_by:llOpsState.user.id};const {error}=await supabase.from('committee_department_projects').insert(payload);if(error){llOpsMessage('llProjectsMessage',error.message,true);return;}e.currentTarget.reset();llOpsMessage('llProjectsMessage','Project created.');await refreshProjects();});
 document.getElementById('llTaskForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const v=Object.fromEntries(new FormData(e.currentTarget));const payload={...v,assigned_to:v.assigned_to||null,due_date:v.due_date||null,created_by:llOpsState.user.id};const {error}=await supabase.from('committee_department_project_tasks').insert(payload);if(error){llOpsMessage('llProjectsMessage',error.message,true);return;}e.currentTarget.reset();llOpsMessage('llProjectsMessage','Task created.');await refreshProjects();});
 s.addEventListener('click',async e=>{const task=e.target.closest('[data-ll-task-status]');if(task){const {error}=await supabase.from('committee_department_project_tasks').update({status:task.dataset.nextStatus,completed_at:task.dataset.nextStatus==='completed'?new Date().toISOString():null}).eq('id',task.dataset.llTaskStatus);if(error)llOpsMessage('llProjectsMessage',error.message,true);else await refreshProjects();}const prog=e.target.closest('[data-ll-project-progress]');if(prog&&llOpsState.host){const value=prompt('Enter project progress from 0 to 100:');if(value===null)return;const n=Number(value);if(!Number.isInteger(n)||n<0||n>100){llOpsMessage('llProjectsMessage','Progress must be a whole number from 0 to 100.',true);return;}const {error}=await supabase.from('committee_department_projects').update({progress:n}).eq('id',prog.dataset.llProjectProgress);if(error)llOpsMessage('llProjectsMessage',error.message,true);else await refreshProjects();}});
 }catch(e){s.innerHTML=`<div class="heading"><h1>Projects &amp; Tasks</h1></div><p role="alert">${llOpsText(e.message)}</p>`;}}

function meetingsMarkup(){return `<div class="ll-ops"><p class="ll-ops-message" id="llMeetingsMessage" aria-live="polite"></p><article class="ll-ops-panel" id="llMeetingCreatePanel"><h2>Schedule a meeting</h2><form id="llMeetingForm" class="ll-ops-form"><label>Department<select name="department_id" id="llMeetingDepartment" required></select></label><label>Meeting title<input name="title" required></label><label>Type<select name="meeting_type"><option>regular</option><option>emergency</option><option>planning</option><option>review</option><option>training</option><option>other</option></select></label><label>Location or meeting link<input name="location_or_link"></label><label>Start<input name="scheduled_start" type="datetime-local" required></label><label>End<input name="scheduled_end" type="datetime-local"></label><label class="wide">Agenda<textarea name="agenda" rows="3"></textarea></label><label class="wide">Description<textarea name="description" rows="2"></textarea></label><button type="submit">Schedule meeting</button></form></article><article class="ll-ops-panel" id="llAttendanceAdminPanel"><h2>Record member attendance</h2><form id="llAttendanceForm" class="ll-ops-form"><label>Meeting<select name="meeting_id" id="llAttendanceMeeting" required></select></label><label>Committee member<select name="user_id" id="llAttendanceMember" required></select></label><label>Status<select name="attendance_status"><option>present</option><option>absent</option><option>apology</option><option>late</option><option>excused</option></select></label><label>Notes<input name="notes"></label><button type="submit">Save attendance</button></form></article><article class="ll-ops-panel"><div class="ll-ops-item-head"><h2>Meetings &amp; attendance</h2><button id="llMeetingsRefresh" class="ll-ops-btn secondary" type="button">Refresh</button></div><div id="llMeetingsList" class="ll-ops-list">Loading…</div></article></div>`}
async function refreshMeetings(){const [d,m,a,members]=await Promise.all([supabase.from('committee_departments').select('id,name').order('name'),supabase.from('committee_department_meetings').select('*').order('scheduled_start',{ascending:false}),supabase.from('committee_department_meeting_attendance').select('*'),supabase.from('committee_portal_members').select('user_id,email,role').eq('active',true)]);for(const x of [d,m,a,members])if(x.error)throw x.error;llOpsState.departments=d.data||[];llOpsState.meetings=m.data||[];llOpsState.attendance=a.data||[];llOpsState.meetingMembers=members.data||[];const sel=document.getElementById('llMeetingDepartment');if(sel)sel.innerHTML='<option value="">Select department</option>'+llOpsOptions(llOpsState.departments);const ms=document.getElementById('llAttendanceMeeting');if(ms)ms.innerHTML='<option value="">Select meeting</option>'+llOpsState.meetings.map(x=>`<option value="${llOpsText(x.id)}">${llOpsText(x.title)}</option>`).join('');const us=document.getElementById('llAttendanceMember');if(us)us.innerHTML='<option value="">Select member</option>'+llOpsState.meetingMembers.map(x=>`<option value="${llOpsText(x.user_id)}">${llOpsText(x.email||x.user_id)} · ${llOpsText(x.role)}</option>`).join('');const list=document.getElementById('llMeetingsList');if(list)list.innerHTML=llOpsState.meetings.length?llOpsState.meetings.map(m=>`<div class="ll-ops-item"><div class="ll-ops-item-head"><strong>${llOpsText(m.title)}</strong><span class="ll-ops-tag">${llOpsText(m.status)}</span></div><p>${llOpsText(m.meeting_type)} · ${llOpsText(m.scheduled_start||'Time not set')} · ${llOpsText(m.location_or_link||'Location not set')}</p><p><b>Agenda:</b> ${llOpsText(m.agenda||'Not provided')}</p><div class="ll-ops-actions">${llOpsState.host?`<button class="ll-ops-btn secondary" data-ll-meeting-complete="${llOpsText(m.id)}">Mark completed</button>`:''}<button class="ll-ops-btn secondary" data-ll-attendance="${llOpsText(m.id)}">Record my attendance</button>${llOpsState.host?`<button class="ll-ops-btn secondary" data-ll-meeting-notes="${llOpsText(m.id)}">Update minutes &amp; decisions</button>`:''}</div></div>`).join(''):'<p class="ll-ops-muted">No meetings scheduled.</p>';}
async function installMeetingsWorkspace(){let s=document.getElementById('meetings');if(!s){const after=document.getElementById('projects');if(!after)return;s=document.createElement('section');s.className='workspace-section';s.id='meetings';after.insertAdjacentElement('afterend',s);const nav=document.getElementById('mainNavigation');if(nav&&!nav.querySelector('[data-section="meetings"]')){const b=document.createElement('button');b.dataset.section='meetings';b.innerHTML='<span class="nav-icon">07</span> Meetings & Attendance';nav.insertBefore(b,nav.querySelector('[data-section="recruitment"]'));}}try{await llOpsAccess();installCommitteeOpsStyles();s.innerHTML=`<div class="heading"><div><span class="eyebrow">Coordination & accountability</span><h1>Meetings &amp; Attendance</h1><p>Schedule department meetings, maintain agendas and record attendance.</p></div></div>${meetingsMarkup()}`;if(!llOpsState.host){document.getElementById('llMeetingCreatePanel').hidden=true;document.getElementById('llAttendanceAdminPanel').hidden=true;}await refreshMeetings();document.getElementById('llMeetingsRefresh').onclick=()=>refreshMeetings().catch(e=>llOpsMessage('llMeetingsMessage',e.message,true));document.getElementById('llAttendanceForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const v=Object.fromEntries(new FormData(e.currentTarget));v.recorded_by=llOpsState.user.id;const {error}=await supabase.from('committee_department_meeting_attendance').upsert(v,{onConflict:'meeting_id,user_id'});if(error){llOpsMessage('llMeetingsMessage',error.message,true);return;}e.currentTarget.reset();llOpsMessage('llMeetingsMessage','Attendance saved.');await refreshMeetings();});document.getElementById('llMeetingForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const v=Object.fromEntries(new FormData(e.currentTarget));v.created_by=llOpsState.user.id;v.scheduled_start=new Date(v.scheduled_start).toISOString();v.scheduled_end=v.scheduled_end?new Date(v.scheduled_end).toISOString():null;const {error}=await supabase.from('committee_department_meetings').insert(v);if(error){llOpsMessage('llMeetingsMessage',error.message,true);return;}e.currentTarget.reset();llOpsMessage('llMeetingsMessage','Meeting scheduled.');await refreshMeetings();});s.addEventListener('click',async e=>{const done=e.target.closest('[data-ll-meeting-complete]');if(done&&llOpsState.host){const {error}=await supabase.from('committee_department_meetings').update({status:'completed'}).eq('id',done.dataset.llMeetingComplete);if(error)llOpsMessage('llMeetingsMessage',error.message,true);else await refreshMeetings();}const att=e.target.closest('[data-ll-attendance]');if(att){const {error}=await supabase.from('committee_department_meeting_attendance').upsert({meeting_id:att.dataset.llAttendance,user_id:llOpsState.user.id,attendance_status:'present',recorded_by:llOpsState.user.id},{onConflict:'meeting_id,user_id'});if(error)llOpsMessage('llMeetingsMessage',error.message,true);else llOpsMessage('llMeetingsMessage','Your attendance has been recorded.');}const notes=e.target.closest('[data-ll-meeting-notes]');if(notes&&llOpsState.host){const row=llOpsState.meetings.find(x=>x.id===notes.dataset.llMeetingNotes);if(!row)return;const meeting_minutes=prompt('Enter meeting minutes:',row.meeting_minutes||'');if(meeting_minutes===null)return;const decisions=prompt('Enter decisions and resolutions:',row.decisions||'');if(decisions===null)return;const action_items=prompt('Enter action items:',row.action_items||'');if(action_items===null)return;const {error}=await supabase.from('committee_department_meetings').update({meeting_minutes,decisions,action_items}).eq('id',row.id);if(error)llOpsMessage('llMeetingsMessage',error.message,true);else{llOpsMessage('llMeetingsMessage','Meeting minutes and decisions saved.');await refreshMeetings();}}});}catch(e){s.innerHTML=`<div class="heading"><h1>Meetings &amp; Attendance</h1></div><p role="alert">${llOpsText(e.message)}</p>`;}}

function announcementsMarkup(){return `<div class="ll-ops"><p class="ll-ops-message" id="llAnnounceMessage" aria-live="polite"></p><article class="ll-ops-panel" id="llAnnouncementCreatePanel"><h2>Publish announcement</h2><form id="llAnnouncementForm" class="ll-ops-form"><label>Department<select name="department_id" id="llAnnouncementDepartment"><option value="">All committee</option></select></label><label>Title<input name="title" required></label><label>Type<select name="announcement_type"><option>general</option><option>urgent</option><option>deadline</option><option>policy_update</option><option>event</option><option>achievement</option></select></label><label>Priority<select name="priority"><option>low</option><option selected>normal</option><option>high</option><option>critical</option></select></label><label class="wide">Message<textarea name="content" rows="4" required></textarea></label><label>Expiry date<input name="expires_at" type="datetime-local"></label><button type="submit">Publish</button></form></article><article class="ll-ops-panel" id="llDocumentUploadPanel"><h2>Upload department document</h2><form id="llDocumentForm" class="ll-ops-form"><label>Department<select name="department_id" id="llDocumentDepartment" required></select></label><label>Document type<select name="document_type"><option>policy</option><option>report</option><option>meeting_minutes</option><option>strategy</option><option>budget</option><option>plan</option><option>agreement</option><option>training_material</option><option>other</option></select></label><label>Title<input name="title" required></label><label>Visibility<select name="visibility"><option value="department">Department only</option><option value="committee">Committee</option><option value="restricted">Restricted</option></select></label><label class="wide">Description<textarea name="description" rows="2"></textarea></label><label class="wide">File<input name="file" type="file" required accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg"></label><button type="submit">Upload document</button></form><p class="ll-ops-message" id="llDocumentMessage"></p></article><article class="ll-ops-panel"><h2>Department documents</h2><div id="llDocumentsList" class="ll-ops-list">Loading documents…</div></article><article class="ll-ops-panel"><div class="ll-ops-item-head"><h2>Announcements</h2><button id="llAnnouncementsRefresh" class="ll-ops-btn secondary" type="button">Refresh</button></div><div id="llAnnouncementsList" class="ll-ops-list">Loading…</div></article></div>`}
async function refreshAnnouncements(){const [d,a,docs]=await Promise.all([supabase.from('committee_departments').select('id,name').order('name'),supabase.from('committee_department_announcements').select('*').order('created_at',{ascending:false}),supabase.from('committee_department_documents').select('*').order('created_at',{ascending:false})]);for(const x of [d,a,docs])if(x.error)throw x.error;llOpsState.departments=d.data||[];llOpsState.announcements=a.data||[];llOpsState.documents=docs.data||[];const sel=document.getElementById('llAnnouncementDepartment');if(sel)sel.innerHTML='<option value="">All committee</option>'+llOpsOptions(llOpsState.departments);const dsel=document.getElementById('llDocumentDepartment');if(dsel)dsel.innerHTML='<option value="">Select department</option>'+llOpsOptions(llOpsState.departments);const dl=document.getElementById('llDocumentsList');if(dl)dl.innerHTML=llOpsState.documents.length?llOpsState.documents.map(d=>`<div class="ll-ops-item"><strong>${llOpsText(d.title)}</strong><p>${llOpsText(d.document_type)} · ${llOpsText(d.visibility)} · ${llOpsText(d.file_name)}</p><button class="ll-ops-btn secondary" data-ll-document-download="${llOpsText(d.id)}">Download securely</button></div>`).join(''):'<p class="ll-ops-muted">No documents uploaded.</p>';const list=document.getElementById('llAnnouncementsList');if(list)list.innerHTML=llOpsState.announcements.length?llOpsState.announcements.map(a=>`<div class="ll-ops-item"><div class="ll-ops-item-head"><strong>${llOpsText(a.title)}</strong><span class="ll-ops-tag">${llOpsText(a.priority)}</span></div><p>${llOpsText(a.announcement_type)} · ${a.is_published?'Published':'Draft'} · ${llOpsText(a.published_at||a.created_at)}</p><p>${llOpsText(a.content)}</p></div>`).join(''):'<p class="ll-ops-muted">No announcements yet.</p>';}
async function installAnnouncementsWorkspace(){let s=document.getElementById('announcements');if(!s){const after=document.getElementById('meetings');if(!after)return;s=document.createElement('section');s.className='workspace-section';s.id='announcements';after.insertAdjacentElement('afterend',s);const nav=document.getElementById('mainNavigation');if(nav&&!nav.querySelector('[data-section="announcements"]')){const b=document.createElement('button');b.dataset.section='announcements';b.innerHTML='<span class="nav-icon">08</span> Announcements';nav.insertBefore(b,nav.querySelector('[data-section="recruitment"]'));}}try{await llOpsAccess();installCommitteeOpsStyles();s.innerHTML=`<div class="heading"><div><span class="eyebrow">Internal communications</span><h1>Documents &amp; Announcements</h1><p>Publish official department notices and manage securely stored documents.</p></div></div>${announcementsMarkup()}`;if(!llOpsState.host){document.getElementById('llAnnouncementCreatePanel').hidden=true;document.getElementById('llDocumentUploadPanel').hidden=true;}await refreshAnnouncements();document.getElementById('llAnnouncementsRefresh').onclick=()=>refreshAnnouncements().catch(e=>llOpsMessage('llAnnounceMessage',e.message,true));document.getElementById('llAnnouncementForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const v=Object.fromEntries(new FormData(e.currentTarget));v.created_by=llOpsState.user.id;v.is_published=true;v.published_at=new Date().toISOString();v.expires_at=v.expires_at?new Date(v.expires_at).toISOString():null;const {error}=await supabase.from('committee_department_announcements').insert(v);if(error){llOpsMessage('llAnnounceMessage',error.message,true);return;}e.currentTarget.reset();llOpsMessage('llAnnounceMessage','Announcement published.');await refreshAnnouncements();});document.getElementById('llDocumentForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const fd=new FormData(e.currentTarget);const file=fd.get('file');if(!file||!file.size)return;const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const path=`${fd.get('department_id')}/${crypto.randomUUID()}-${safeName}`;llOpsMessage('llDocumentMessage','Uploading document…');const {error:uploadError}=await supabase.storage.from('committee-department-documents').upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});if(uploadError){llOpsMessage('llDocumentMessage',uploadError.message,true);return;}const {error:rowError}=await supabase.from('committee_department_documents').insert({department_id:fd.get('department_id'),title:fd.get('title'),description:fd.get('description')||null,document_type:fd.get('document_type'),storage_path:path,file_name:file.name,mime_type:file.type||null,file_size_bytes:file.size,visibility:fd.get('visibility'),uploaded_by:llOpsState.user.id});if(rowError){await supabase.storage.from('committee-department-documents').remove([path]);llOpsMessage('llDocumentMessage','File record could not be saved: '+rowError.message,true);return;}e.currentTarget.reset();llOpsMessage('llDocumentMessage','Document uploaded securely.');await refreshAnnouncements();});s.addEventListener('click',async e=>{const b=e.target.closest('[data-ll-document-download]');if(!b)return;const row=llOpsState.documents.find(x=>x.id===b.dataset.llDocumentDownload);if(!row)return;const {data,error}=await supabase.storage.from('committee-department-documents').createSignedUrl(row.storage_path,90);if(error){llOpsMessage('llAnnounceMessage',error.message,true);return;}const link=document.createElement('a');link.href=data.signedUrl;link.target='_blank';link.rel='noopener';link.click();});}catch(e){s.innerHTML=`<div class="heading"><h1>Documents &amp; Announcements</h1></div><p role="alert">${llOpsText(e.message)}</p>`;}}

function upgradeMarkup(){return `
<style id="ll-upgrade-centre-styles">
#upgrade-centre{color:#17233a;min-width:0}#upgrade-centre .ll-upgrade-shell{display:grid;gap:16px;min-width:0}
#upgrade-centre .ll-upgrade-hero{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:22px 25px;border:1px solid #dce4f0;border-radius:17px;background:linear-gradient(115deg,#fff 0%,#f5f8ff 62%,#f1edff 100%);box-shadow:0 10px 28px #1b31500d}
#upgrade-centre .ll-upgrade-hero .eyebrow{color:#6655d9;letter-spacing:1.5px;font-size:9px;font-weight:900}#upgrade-centre .ll-upgrade-hero h1{margin:5px 0;color:#15223a;font-size:clamp(22px,2.4vw,30px)}#upgrade-centre .ll-upgrade-hero p{margin:0;color:#718099;font-size:11px;line-height:1.55;max-width:760px}
#upgrade-centre .ll-upgrade-host{display:inline-flex;align-items:center;gap:7px;padding:9px 13px;border-radius:30px;background:#edf9f4;border:1px solid #c7ecdc;color:#137b58;font-size:10px;font-weight:900;white-space:nowrap}
#upgrade-centre .ll-upgrade-message{min-height:16px;margin:0;color:#16815d;font-size:11px}#upgrade-centre .ll-upgrade-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px}#upgrade-centre .ll-upgrade-stat{padding:15px 17px;border:1px solid #e1e8f2;border-radius:13px;background:#fff;min-width:0;box-shadow:0 5px 16px #172d4b08}#upgrade-centre .ll-upgrade-stat span{display:block;color:#77859a;font-size:10px;font-weight:800}#upgrade-centre .ll-upgrade-stat strong{display:block;margin-top:6px;color:#182842;font-size:26px;line-height:1.1}#upgrade-centre .ll-upgrade-stat small{display:block;margin-top:5px;color:#9aa5b5;font-size:9px}
#upgrade-centre .ll-upgrade-panel{min-width:0;padding:17px;border:1px solid #e0e7f1;border-radius:15px;background:#fff;box-shadow:0 7px 22px #172d4b08}#upgrade-centre .ll-upgrade-panel-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:13px}#upgrade-centre .ll-upgrade-panel h2{margin:0;color:#1a2942;font-size:15px}#upgrade-centre .ll-upgrade-panel-head p{margin:4px 0 0;color:#8290a3;font-size:10px;line-height:1.45}#upgrade-centre .ll-upgrade-count{font-size:10px;color:#66758b;font-weight:800}
#upgrade-centre .ll-catalog-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}#upgrade-centre .ll-catalog-item{padding:14px;border:1px solid #e1e7f0;border-radius:12px;background:linear-gradient(145deg,#fff,#f9fbff);display:grid;gap:9px;min-width:0}#upgrade-centre .ll-catalog-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}#upgrade-centre .ll-catalog-title{font-weight:850;color:#1a2942;font-size:12px}#upgrade-centre .ll-catalog-code{color:#98a3b3;font-size:9px;margin-top:3px}#upgrade-centre .ll-catalog-fields{display:grid;grid-template-columns:1fr 130px 90px;gap:8px}#upgrade-centre .ll-catalog-item label,#upgrade-centre .ll-upgrade-detail label{display:grid;gap:5px;color:#738198;font-size:9px;font-weight:800}#upgrade-centre input,#upgrade-centre select,#upgrade-centre textarea{width:100%;min-width:0;border:1px solid #dce4ef;border-radius:8px;background:#fbfcff;color:#1d2b43;padding:9px 10px;font:inherit;font-size:10px;outline:none}#upgrade-centre input:focus,#upgrade-centre select:focus,#upgrade-centre textarea:focus{border-color:#7568e8;box-shadow:0 0 0 3px #7568e81a}#upgrade-centre .ll-catalog-item .ll-catalog-description{min-height:52px;resize:vertical}#upgrade-centre .ll-upgrade-btn{border:0;border-radius:8px;padding:9px 12px;background:#5746d8;color:#fff;font-size:10px;font-weight:850;cursor:pointer}#upgrade-centre .ll-upgrade-btn.secondary{background:#eef1fa;color:#43516c;border:1px solid #dfe5f0}#upgrade-centre .ll-upgrade-btn.danger{background:#fff0f1;color:#a23b4d;border:1px solid #f2d6dc}#upgrade-centre .ll-upgrade-btn:disabled{opacity:.45;cursor:not-allowed}
#upgrade-centre .ll-upgrade-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px;border:1px solid #e3e9f2;border-radius:11px;background:#f8faff;margin-bottom:12px}#upgrade-centre .ll-upgrade-toolbar input{flex:1;min-width:190px}#upgrade-centre .ll-upgrade-table-wrap{overflow:auto;border:1px solid #e3e9f2;border-radius:11px}#upgrade-centre .ll-upgrade-table{width:100%;border-collapse:collapse;min-width:940px;font-size:10px;text-align:left}#upgrade-centre .ll-upgrade-table th{background:#f4f7fc;color:#718098;padding:11px 10px;white-space:nowrap;font-size:9px;text-transform:uppercase}#upgrade-centre .ll-upgrade-table td{padding:11px 10px;border-top:1px solid #edf1f6;color:#46556c;vertical-align:middle}#upgrade-centre .ll-upgrade-table .requester{font-weight:850;color:#1b2941}#upgrade-centre .ll-upgrade-table small{display:block;color:#8c98a9;font-size:9px;margin-top:3px}#upgrade-centre .ll-upgrade-chip{display:inline-flex;padding:4px 7px;border:1px solid #dce4ef;border-radius:20px;background:#f2f5fa;color:#63718a;font-size:9px;font-weight:850;text-transform:capitalize;white-space:nowrap}#upgrade-centre .ll-upgrade-chip.good{background:#eaf8f1;border-color:#c8ecda;color:#16815d}#upgrade-centre .ll-upgrade-chip.warn{background:#fff7e8;border-color:#f2dfb5;color:#9a6b16}#upgrade-centre .ll-upgrade-chip.bad{background:#fff0f2;border-color:#f2d3d9;color:#a23b4d}#upgrade-centre .ll-upgrade-chip.info{background:#eef2ff;border-color:#d9defd;color:#5c56b8}
#upgrade-centre .ll-upgrade-row-actions{display:flex;gap:5px;align-items:center}#upgrade-centre .ll-upgrade-row-actions button{border:1px solid #dce3ee;border-radius:7px;background:#f3f5fb;color:#42516a;padding:7px 9px;font-size:9px;font-weight:850;cursor:pointer}#upgrade-centre .ll-upgrade-row-actions button.primary{background:#5746d8;border-color:#5746d8;color:white}
#upgrade-centre .ll-upgrade-note{padding:11px 13px;border:1px solid #f0dfb6;border-radius:9px;background:#fff9ed;color:#86611e;font-size:10px;line-height:1.5}#upgrade-centre .ll-upgrade-empty{padding:24px 12px;text-align:center;border:1px dashed #d8e1ee;border-radius:10px;color:#8794a7;font-size:10px}
#upgrade-centre .ll-upgrade-detail{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(260px,.8fr);gap:14px}#upgrade-centre .ll-detail-card{padding:15px;border:1px solid #e2e8f1;border-radius:12px;background:#fbfcff;min-width:0}#upgrade-centre .ll-detail-card h3{margin:0 0 12px;color:#1d2b43;font-size:12px}#upgrade-centre .ll-detail-list{display:grid;gap:9px}#upgrade-centre .ll-detail-row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #edf1f6;font-size:10px;color:#718098}#upgrade-centre .ll-detail-row strong{color:#26364f;text-align:right;overflow-wrap:anywhere}#upgrade-centre .ll-detail-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}#upgrade-centre .ll-upgrade-modal{position:fixed;inset:0;z-index:9999;background:#0b173080;display:none;align-items:center;justify-content:center;padding:20px}#upgrade-centre .ll-upgrade-modal.open{display:flex}#upgrade-centre .ll-upgrade-modal-box{width:min(1080px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:17px;padding:20px;box-shadow:0 24px 70px #09152c55}#upgrade-centre .ll-modal-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:14px}#upgrade-centre .ll-modal-head h2{margin:0;color:#1b2941;font-size:19px}#upgrade-centre .ll-modal-head p{margin:5px 0;color:#8491a3;font-size:10px}
#upgrade-centre .ll-upgrade-verify-panel{display:grid;gap:9px}#upgrade-centre .ll-upgrade-record{padding:12px;border:1px solid #e2e8f1;border-radius:10px;background:#fbfcff;display:grid;gap:8px}#upgrade-centre .ll-upgrade-record-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}#upgrade-centre .ll-upgrade-record strong{color:#1b2941;font-size:11px}#upgrade-centre .ll-upgrade-meta{display:flex;gap:7px;flex-wrap:wrap;color:#8793a5;font-size:9px}#upgrade-centre .ll-upgrade-details{margin:0;color:#66758b;font-size:10px;line-height:1.5}#upgrade-centre .ll-upgrade-actions{display:flex;gap:6px;flex-wrap:wrap}#upgrade-centre .ll-upgrade-actions button{border:1px solid #dce3ee;border-radius:7px;background:#f1f4fa;color:#42516a;padding:7px 9px;font-size:9px;font-weight:850;cursor:pointer}#upgrade-centre .ll-upgrade-actions button.primary{background:#5746d8;color:#fff;border-color:#5746d8}#upgrade-centre .ll-upgrade-actions button.danger{background:#fff0f2;color:#a23b4d;border-color:#f2d3d9}
@media(max-width:850px){#upgrade-centre .ll-upgrade-stats{grid-template-columns:repeat(2,minmax(0,1fr))}#upgrade-centre .ll-upgrade-detail{grid-template-columns:1fr}}@media(max-width:650px){#upgrade-centre .ll-catalog-grid{grid-template-columns:1fr}#upgrade-centre .ll-catalog-fields{grid-template-columns:1fr 1fr}#upgrade-centre .ll-catalog-fields label:first-child{grid-column:1/-1}#upgrade-centre .ll-upgrade-hero{align-items:flex-start;flex-direction:column}}
</style>
<style id="ll-upgrade-centre-dark-theme">
/* LearnLoop Upgrade Centre — dark theme overrides */
#upgrade-centre{color:#e8eefb!important;color-scheme:dark}
#upgrade-centre .ll-upgrade-shell{color:#e8eefb}
#upgrade-centre .ll-upgrade-hero,
#upgrade-centre .ll-upgrade-stat,
#upgrade-centre .ll-upgrade-panel,
#upgrade-centre .ll-catalog-item,
#upgrade-centre .ll-detail-card,
#upgrade-centre .ll-upgrade-record,
#upgrade-centre .ll-upgrade-modal-box{background:#111e32!important;border-color:#2a3b56!important;color:#e8eefb!important;box-shadow:0 12px 30px #02081755}
#upgrade-centre .ll-upgrade-hero{background:linear-gradient(115deg,#101c30 0%,#14233b 62%,#211d43 100%)!important}
#upgrade-centre .ll-upgrade-hero h1,
#upgrade-centre .ll-upgrade-panel h2,
#upgrade-centre .ll-detail-card h3,
#upgrade-centre .ll-modal-head h2,
#upgrade-centre .ll-catalog-title,
#upgrade-centre .ll-upgrade-record strong,
#upgrade-centre .ll-detail-row strong,
#upgrade-centre .ll-upgrade-table .requester{color:#f2f5ff!important}
#upgrade-centre .ll-upgrade-hero p,
#upgrade-centre .ll-upgrade-panel-head p,
#upgrade-centre .ll-upgrade-stat span,
#upgrade-centre .ll-upgrade-stat small,
#upgrade-centre .ll-catalog-code,
#upgrade-centre .ll-catalog-item label,
#upgrade-centre .ll-upgrade-detail label,
#upgrade-centre .ll-upgrade-count,
#upgrade-centre .ll-detail-row,
#upgrade-centre .ll-upgrade-meta,
#upgrade-centre .ll-upgrade-details,
#upgrade-centre .ll-upgrade-table td,
#upgrade-centre .ll-upgrade-table small,
#upgrade-centre .ll-modal-head p{color:#aab9d0!important}
#upgrade-centre input,
#upgrade-centre select,
#upgrade-centre textarea{background:#091525!important;color:#edf3ff!important;border:1px solid #344967!important;color-scheme:dark}
#upgrade-centre input::placeholder,
#upgrade-centre textarea::placeholder{color:#8192ac!important}
#upgrade-centre input:focus,
#upgrade-centre select:focus,
#upgrade-centre textarea:focus{border-color:#8878ff!important;box-shadow:0 0 0 3px #8878ff2b!important}
#upgrade-centre select option{background:#101d31;color:#edf3ff}
#upgrade-centre .ll-upgrade-toolbar{background:#0d192b!important;border-color:#2a3b56!important}
#upgrade-centre .ll-upgrade-table-wrap{border-color:#2a3b56!important;background:#0d192b!important}
#upgrade-centre .ll-upgrade-table th{background:#172740!important;color:#aebbd0!important}
#upgrade-centre .ll-upgrade-table td{border-top-color:#263852!important;color:#c4d0e2!important}
#upgrade-centre .ll-detail-card{background:#0e1a2d!important}
#upgrade-centre .ll-detail-row{border-bottom-color:#293b55!important}
#upgrade-centre .ll-upgrade-chip{background:#1b2a42!important;border-color:#3a4d6a!important;color:#c5d1e4!important}
#upgrade-centre .ll-upgrade-chip.good{background:#10372f!important;border-color:#1c6b56!important;color:#72e0b6!important}
#upgrade-centre .ll-upgrade-chip.warn{background:#3a2c16!important;border-color:#715522!important;color:#f2ca76!important}
#upgrade-centre .ll-upgrade-chip.bad{background:#3b1d2a!important;border-color:#713348!important;color:#ff9bb0!important}
#upgrade-centre .ll-upgrade-chip.info{background:#24234b!important;border-color:#49468c!important;color:#c1bcff!important}
#upgrade-centre .ll-upgrade-btn.secondary,
#upgrade-centre .ll-upgrade-row-actions button,
#upgrade-centre .ll-upgrade-actions button{background:#1a2a43!important;border-color:#3a4d6b!important;color:#e0e9f8!important}
#upgrade-centre .ll-upgrade-btn.danger,
#upgrade-centre .ll-upgrade-row-actions button.danger,
#upgrade-centre .ll-upgrade-actions button.danger{background:#3a1d2a!important;border-color:#74384c!important;color:#ffb4c2!important}
#upgrade-centre .ll-upgrade-note{background:#382d19!important;border-color:#6e582d!important;color:#f2d38c!important}
#upgrade-centre .ll-upgrade-empty{border-color:#40516b!important;color:#9eafc7!important;background:#0d192b!important}
#upgrade-centre .ll-upgrade-modal{background:#020817c9!important}
#upgrade-centre .ll-upgrade-modal-box{background:#101c30!important;border:1px solid #344763!important}
#upgrade-centre details>summary{color:#bcb4ff!important}
#upgrade-centre .ll-upgrade-host{background:#12352f!important;border-color:#236b58!important;color:#8ce5c3!important}
#upgrade-centre .ll-upgrade-message{color:#81dfb8!important}
#upgrade-centre .ll-upgrade-table tr:hover td{background:#172740!important}
@media(max-width:650px){#upgrade-centre .ll-upgrade-hero{background:linear-gradient(115deg,#101c30,#211d43)!important}}
</style>
<div class="ll-upgrade-shell">
 <header class="ll-upgrade-hero"><div><span class="eyebrow">LEARNLOOP RWANDA · HOST OPERATIONS</span><h1>Upgrade &amp; Services Centre</h1><p>Manage the service catalogue, set prices, review school and teacher orders, verify payments and coordinate fulfilment from one workspace.</p></div><span class="ll-upgrade-host">● Verified Host Workspace</span></header>
 <p id="llUpgradeMessage" class="ll-upgrade-message" aria-live="polite"></p>
 <div class="ll-upgrade-stats"><div class="ll-upgrade-stat"><span>Total Upgrade Requests</span><strong id="llUpgradeTotal">0</strong><small>All requester accounts</small></div><div class="ll-upgrade-stat"><span>Awaiting Review</span><strong id="llUpgradePending">0</strong><small>Submitted or under review</small></div><div class="ll-upgrade-stat"><span>Awaiting Payment</span><strong id="llUpgradePayments">0</strong><small>Approved quotations not paid</small></div><div class="ll-upgrade-stat"><span>Catalogue Services</span><strong id="llCatalogTotal">0</strong><small>Published service entries</small></div></div>
 <section class="ll-upgrade-panel"><div class="ll-upgrade-panel-head"><div><h2>Service Catalogue &amp; Price Management</h2><p>Set the official service description, price, currency and availability. Prices are shared with school and teacher catalogues.</p></div><span class="ll-upgrade-count" id="llCatalogCount">0 services</span></div><div id="llCatalogGrid" class="ll-catalog-grid"><div class="ll-upgrade-empty">Loading service catalogue…</div></div>
 <details style="margin-top:14px"><summary style="cursor:pointer;color:#594bc8;font-size:11px;font-weight:850">＋ Add a new service to the catalogue</summary><form id="llCatalogAddForm" class="ll-catalog-item" style="margin-top:10px"><div class="ll-catalog-fields"><label>Feature code<input name="feature_code" required pattern="[a-z0-9_]+" placeholder="e.g. school_training"></label><label>Service name<input name="title" required maxlength="100"></label><label>Price (RWF)<input name="price_amount" type="number" min="0" step="0.01" placeholder="Leave blank for quotation"></label></div><label>Description<textarea name="description" rows="2" class="ll-catalog-description"></textarea></label><button class="ll-upgrade-btn" type="submit">Add service</button></form></details></section>
 <section class="ll-upgrade-panel"><div class="ll-upgrade-panel-head"><div><h2>Upgrade Orders</h2><p>Open an order to inspect the requester, prepare a price quotation, verify payment and approve feature access.</p></div><span class="ll-upgrade-count" id="llUpgradeCount">0 records</span></div><div class="ll-upgrade-toolbar"><input id="llUpgradeSearch" type="search" placeholder="Search requester, email, school or reference…"><select id="llUpgradeTypeFilter"><option value="">All account types</option><option value="school">Schools</option><option value="teacher">Teachers</option><option value="student">Students</option></select><select id="llUpgradeStatusFilter"><option value="">All request statuses</option><option value="submitted">Submitted</option><option value="under_review">Under review</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option></select><select id="llUpgradePaymentFilter"><option value="">All payment statuses</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select><button id="llUpgradeRefresh" class="ll-upgrade-btn" type="button">↻ Refresh</button></div><div class="ll-upgrade-table-wrap"><table class="ll-upgrade-table"><thead><tr><th>Order</th><th>Requester</th><th>Type</th><th>Services</th><th>Quoted total</th><th>Payment</th><th>Order status</th><th>Date</th><th>Action</th></tr></thead><tbody id="llUpgradeRequestRows"><tr><td colspan="9">Loading upgrade orders…</td></tr></tbody></table></div></section>
 <section class="ll-upgrade-panel"><div class="ll-upgrade-panel-head"><div><h2>LearnLoop Verified Applications</h2><p>Identity verification remains separate from paid feature orders.</p></div><span class="ll-upgrade-count" id="llVerifiedCount">0 applications</span></div><div class="ll-upgrade-note">Payment must be checked against the actual payment record before it is marked as paid. Do not enter sensitive identity-document details in review notes.</div><div id="llVerifiedRequests" class="ll-upgrade-verify-panel" style="margin-top:11px"><div class="ll-upgrade-empty">Loading verification applications…</div></div></section>
 <div id="llUpgradeOrderModal" class="ll-upgrade-modal" aria-hidden="true"><div class="ll-upgrade-modal-box"><div class="ll-modal-head"><div><span class="eyebrow" style="color:#6655d9;font-size:9px;font-weight:900;letter-spacing:1px">ORDER FULFILMENT · HOST ADMIN</span><h2>Order Details</h2><p id="llOrderSubtitle">Select an order to review its details.</p></div><button type="button" class="ll-upgrade-btn secondary" id="llOrderClose">Close</button></div><div id="llUpgradeOrderDetail"><div class="ll-upgrade-empty">No order selected.</div></div></div></div>
</div>`}
function llUpgradeDate(value){if(!value)return 'Date not recorded';const d=new Date(value);return Number.isNaN(d.getTime())?'Date not recorded':d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});}
function llUpgradeChip(value){const v=String(value||'unknown').toLowerCase();const tone=['paid','approved','verified','active'].includes(v)?'good':['pending','submitted','under_review','pending_payment'].includes(v)?'warn':['rejected','revoked','failed','refunded','cancelled','expired'].includes(v)?'bad':'info';return `<span class="ll-upgrade-chip ${tone}">${llOpsText(v==='pending'?'Pending payment':v.replaceAll('_',' '))}</span>`;}
function llUpgradeMoney(features){const codes=Array.isArray(features)?features:[];const rows=codes.map(code=>(llOpsState.upgradeCatalog||[]).find(c=>c.feature_code===code));if(!codes.length||rows.some(x=>!x||x.price_amount==null))return 'Awaiting quotation';const currency=rows[0]?.currency||'RWF';const total=rows.reduce((sum,x)=>sum+Number(x.price_amount||0),0);return `${llOpsText(currency)} ${total.toLocaleString(undefined,{maximumFractionDigits:2})}`;}
function llUpgradeTrendSvg(rows){const types=['school','teacher','student'];const colors={school:'#1596ff',teacher:'#9147ff',student:'#d89b2b'};const now=new Date();const months=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);months.push({key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,label:d.toLocaleDateString(undefined,{month:'short'})});}const counts=Object.fromEntries(types.map(t=>[t,months.map(m=>rows.filter(r=>r.requester_type===t&&String(r.created_at||'').slice(0,7)===m.key).length)]));const max=Math.max(4,...Object.values(counts).flat());const w=520,h=170,left=30,right=10,top=12,bottom=25,plotW=w-left-right,plotH=h-top-bottom;const y=v=>top+plotH-(v/max)*plotH;const x=i=>left+i*(plotW/(months.length-1));const grid=[0,.25,.5,.75,1].map(k=>{const val=Math.round(max*k);return `<line x1="${left}" y1="${y(val)}" x2="${w-right}" y2="${y(val)}" stroke="#e8edf5"/><text x="${left-7}" y="${y(val)+3}" text-anchor="end">${val}</text>`}).join('');const lines=types.map(t=>{const pts=counts[t].map((v,i)=>`${x(i)},${y(v)}`).join(' ');return `<polyline points="${pts}" fill="none" stroke="${colors[t]}" stroke-width="2.5"/>`}).join('');const labels=months.map((m,i)=>`<text x="${x(i)}" y="${h-5}" text-anchor="middle">${m.label}</text>`).join('');return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Monthly requests">${grid}${lines}${labels}</svg>`;}
function renderUpgradeRecords(){
 const q=(document.getElementById('llUpgradeSearch')?.value||'').trim().toLowerCase(),sf=document.getElementById('llUpgradeStatusFilter')?.value||'',pf=document.getElementById('llUpgradePaymentFilter')?.value||'',tf=document.getElementById('llUpgradeTypeFilter')?.value||'';
 const upgrades=llOpsState.upgrades.filter(x=>{const hay=[x.requester_name,x.requester_email,x.requester_type,x.requested_features,x.details,x.payment_reference,x.id].join(' ').toLowerCase();return(!q||hay.includes(q))&&(!sf||x.status===sf)&&(!pf||x.payment_status===pf)&&(!tf||x.requester_type===tf);});
 const pending=llOpsState.upgrades.filter(x=>['submitted','under_review'].includes(x.status)).length,payments=llOpsState.upgrades.filter(x=>x.payment_status==='pending'&&x.status==='approved').length;
 document.getElementById('llUpgradeTotal').textContent=llOpsState.upgrades.length;document.getElementById('llUpgradePending').textContent=pending;document.getElementById('llUpgradePayments').textContent=payments;document.getElementById('llCatalogTotal').textContent=llOpsState.upgradeCatalog.length;document.getElementById('llCatalogCount').textContent=`${llOpsState.upgradeCatalog.length} services`;document.getElementById('llUpgradeCount').textContent=`${upgrades.length} orders`;document.getElementById('llVerifiedCount').textContent=`${llOpsState.verifications.length} applications`;
 const catalog=document.getElementById('llCatalogGrid');if(catalog)catalog.innerHTML=llOpsState.upgradeCatalog.length?llOpsState.upgradeCatalog.map(c=>`<form class="ll-catalog-item" data-catalog-form="${llOpsText(c.feature_code)}"><div class="ll-catalog-top"><div><div class="ll-catalog-title">${llOpsText(c.title)}</div><div class="ll-catalog-code">${llOpsText(c.feature_code)}</div></div>${llUpgradeChip(c.is_active?'active':'inactive')}</div><div class="ll-catalog-fields"><label>Service name<input name="title" required maxlength="100" value="${llOpsText(c.title)}"></label><label>Price (RWF)<input name="price_amount" type="number" min="0" step="0.01" value="${c.price_amount==null?'':Number(c.price_amount)}" placeholder="Not set"></label><label>Currency<select name="currency"><option value="RWF" ${(c.currency||'RWF')==='RWF'?'selected':''}>RWF</option><option value="USD" ${c.currency==='USD'?'selected':''}>USD</option><option value="EUR" ${c.currency==='EUR'?'selected':''}>EUR</option></select></label></div><label>Description<textarea name="description" rows="2" class="ll-catalog-description">${llOpsText(c.description||'')}</textarea></label><div class="ll-upgrade-row-actions"><label style="display:flex;align-items:center;gap:6px;margin-right:auto"><input name="is_active" type="checkbox" style="width:auto" ${c.is_active?'checked':''}> Published</label><button class="ll-upgrade-btn" type="submit">Save service</button></div></form>`).join(''):'<div class="ll-upgrade-empty">No catalogue services found. Add the first service below.</div>';
 const tbody=document.getElementById('llUpgradeRequestRows');tbody.innerHTML=upgrades.length?upgrades.map((x,i)=>{const features=(x.requested_features||[]).map(code=>(llOpsState.upgradeCatalog.find(z=>z.feature_code===code)?.title)||code).join(', ');const amount=x.quoted_total!=null?`${llOpsText(x.quote_currency||'RWF')} ${Number(x.quoted_total).toLocaleString()}`:llUpgradeMoney(x.requested_features);return `<tr><td><strong>#${i+1}</strong><small>${llOpsText(String(x.id).slice(0,8))}</small></td><td><span class="requester">${llOpsText(x.requester_name||'Unnamed requester')}</span><small>${llOpsText(x.requester_email||'Email unavailable')}</small></td><td>${llOpsText(x.requester_type||'—')}</td><td>${llOpsText(features||'Not specified')}</td><td><strong>${amount}</strong></td><td>${llUpgradeChip(x.payment_status)}</td><td>${llUpgradeChip(x.status)}</td><td>${llOpsText(llUpgradeDate(x.created_at))}</td><td><div class="ll-upgrade-row-actions"><button class="primary" data-ll-order-open="${llOpsText(x.id)}">Open order</button></div></td></tr>`}).join(''):'<tr><td colspan="9"><div class="ll-upgrade-empty">No upgrade orders match these filters.</div></td></tr>';
 const vr=document.getElementById('llVerifiedRequests');vr.innerHTML=llOpsState.verifications.length?llOpsState.verifications.map(x=>`<article class="ll-upgrade-record"><div class="ll-upgrade-record-top"><strong>${llOpsText(x.applicant_name||'Unnamed applicant')}</strong>${llUpgradeChip(x.status)}</div><div class="ll-upgrade-meta"><span>Account ID: ${llOpsText(x.user_id)}</span><span>Submitted ${llOpsText(llUpgradeDate(x.created_at))}</span></div><p class="ll-upgrade-details"><b>Identity method:</b> ${llOpsText(x.identity_method||'Not specified')} · <b>Payment:</b> ${llUpgradeChip(x.payment_status)}</p><p class="ll-upgrade-details"><b>Reference:</b> ${llOpsText(x.payment_reference||'Not recorded')} · <b>Notes:</b> ${llOpsText(x.review_notes||'None')}</p>${llOpsState.host?`<div class="ll-upgrade-actions">${x.status==='submitted'?`<button data-ll-verified-start="${llOpsText(x.id)}">Start review</button>`:''}${x.payment_status!=='paid'&&!['rejected','revoked'].includes(x.status)?`<button data-ll-confirm-verified-payment="${llOpsText(x.id)}">Confirm payment</button>`:''}<button class="primary" data-ll-verified-review="${llOpsText(x.id)}" data-review="verified" ${x.payment_status!=='paid'?'disabled':''}>Approve &amp; verify</button>${!['rejected','revoked','verified'].includes(x.status)?`<button class="danger" data-ll-verified-review="${llOpsText(x.id)}" data-review="rejected">Reject</button>`:''}${x.status==='verified'?`<button class="danger" data-ll-verified-review="${llOpsText(x.id)}" data-review="revoked">Revoke</button>`:''}</div>`:''}</article>`).join(''):'<div class="ll-upgrade-empty">No verification applications.</div>';
}
function openUpgradeOrder(id){const row=llOpsState.upgrades.find(x=>x.id===id);if(!row)return;const modal=document.getElementById('llUpgradeOrderModal'),detail=document.getElementById('llUpgradeOrderDetail');document.getElementById('llOrderSubtitle').textContent=`Order ${row.id} · ${row.requester_type||'Requester'} · ${llUpgradeDate(row.created_at)}`;const codes=row.requested_features||[],items=codes.map(code=>{const c=llOpsState.upgradeCatalog.find(z=>z.feature_code===code);return {code,title:c?.title||code,description:c?.description||'',price:c?.price_amount,currency:c?.currency||'RWF'};});const quote=row.quoted_total!=null?Number(row.quoted_total):null;detail.innerHTML=`<div class="ll-upgrade-detail"><div class="ll-detail-card"><h3>Ordered Services</h3><div class="ll-detail-list">${items.map(x=>`<div class="ll-detail-row"><span><b>${llOpsText(x.title)}</b><br><small>${llOpsText(x.description)}</small></span><strong>${x.price==null?'Awaiting quote':`${llOpsText(x.currency)} ${Number(x.price).toLocaleString()}`}</strong></div>`).join('')}</div><h3 style="margin-top:18px">Requester Information</h3><div class="ll-detail-list"><div class="ll-detail-row"><span>Institution / requester</span><strong>${llOpsText(row.requester_name||'—')}</strong></div><div class="ll-detail-row"><span>Email</span><strong>${llOpsText(row.requester_email||'—')}</strong></div><div class="ll-detail-row"><span>Account type</span><strong>${llOpsText(row.requester_type||'—')}</strong></div><div class="ll-detail-row"><span>Account ID</span><strong>${llOpsText(row.requester_user_id||'—')}</strong></div><div class="ll-detail-row"><span>Request reason</span><strong>${llOpsText(row.details||'Not provided')}</strong></div></div></div><div class="ll-detail-card"><h3>Fulfilment &amp; Payment</h3><div class="ll-detail-list"><div class="ll-detail-row"><span>Order status</span><strong>${llUpgradeChip(row.status)}</strong></div><div class="ll-detail-row"><span>Payment status</span><strong>${llUpgradeChip(row.payment_status)}</strong></div><div class="ll-detail-row"><span>Quotation</span><strong>${quote==null?'Not prepared':`${llOpsText(row.quote_currency||'RWF')} ${quote.toLocaleString()}`}</strong></div><div class="ll-detail-row"><span>Payment reference</span><strong>${llOpsText(row.payment_reference||'Not recorded')}</strong></div><div class="ll-detail-row"><span>Quoted features</span><strong>${llOpsText((row.quoted_features||[]).join(', ')||'Not prepared')}</strong></div></div><div class="ll-upgrade-note" style="margin-top:12px">Only mark payment as received after checking the transaction independently. Feature access is granted by the approved database workflow, not by changing a screen status.</div>${llOpsState.host?`<div class="ll-detail-actions"><button class="ll-upgrade-btn secondary" data-order-review="${llOpsText(row.id)}" ${['rejected','cancelled'].includes(row.status)?'disabled':''}>Mark under review</button><button class="ll-upgrade-btn" data-order-quote="${llOpsText(row.id)}" ${['rejected','cancelled'].includes(row.status)?'disabled':''}>Prepare quotation</button>${row.quoted_total!=null&&Number(row.quoted_total)>0&&row.payment_status!=='paid'?`<button class="ll-upgrade-btn secondary" data-order-paid="${llOpsText(row.id)}">Verify payment</button>`:''}${row.quoted_total!=null&&(Number(row.quoted_total)===0||row.payment_status==='paid')&&row.status!=='approved'?`<button class="ll-upgrade-btn" data-order-approve="${llOpsText(row.id)}">Approve &amp; activate</button>`:''}<button class="ll-upgrade-btn danger" data-order-reject="${llOpsText(row.id)}" ${['rejected','cancelled','approved'].includes(row.status)?'disabled':''}>Reject order</button></div>`:''}</div></div>`;modal.classList.add('open');modal.setAttribute('aria-hidden','false');}
async function installUpgradeCentre(){const s=document.getElementById('upgrade-centre');if(!s)return;try{await llOpsAccess();installCommitteeOpsStyles();s.innerHTML=upgradeMarkup();const [u,v,c]=await Promise.all([supabase.from('committee_upgrade_requests').select('*').order('created_at',{ascending:false}),supabase.from('committee_verified_applications').select('*').order('created_at',{ascending:false}),supabase.from('committee_upgrade_catalog').select('feature_code,title,description,price_amount,currency,is_active').order('title')]);for(const x of [u,v,c])if(x.error)throw x.error;llOpsState.upgrades=u.data||[];llOpsState.verifications=v.data||[];llOpsState.upgradeCatalog=c.data||[];if(!llOpsState.host){document.getElementById('llUpgradeMessage').textContent='Read-only view. Host permission is required to edit prices, quotations or payments.';document.getElementById('llCatalogAddForm').hidden=true;}renderUpgradeRecords();
 document.getElementById('llUpgradeRefresh').onclick=()=>installUpgradeCentre();['llUpgradeSearch','llUpgradeStatusFilter','llUpgradePaymentFilter','llUpgradeTypeFilter'].forEach(id=>document.getElementById(id).addEventListener(id==='llUpgradeSearch'?'input':'change',renderUpgradeRecords));
 const modal=document.getElementById('llUpgradeOrderModal');document.getElementById('llOrderClose').onclick=()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true');};modal.addEventListener('click',e=>{if(e.target===modal){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');}});
 const catalogGrid=document.getElementById('llCatalogGrid');catalogGrid.addEventListener('submit',async e=>{const form=e.target.closest('[data-catalog-form]');if(!form)return;e.preventDefault();if(!llOpsState.host)return;const fd=new FormData(form),code=form.dataset.catalogForm;const amount=String(fd.get('price_amount')||'').trim();const payload={feature_code:code,title:String(fd.get('title')).trim(),description:String(fd.get('description')||'').trim()||null,price_amount:amount===''?null:Number(amount),currency:String(fd.get('currency')||'RWF'),is_active:fd.get('is_active')==='on'};if(amount!==''&&(!Number.isFinite(payload.price_amount)||payload.price_amount<0)){llOpsMessage('llUpgradeMessage','Enter a valid non-negative price.',true);return;}const {error}=await supabase.from('committee_upgrade_catalog').upsert(payload,{onConflict:'feature_code'});if(error){llOpsMessage('llUpgradeMessage','Could not save service: '+error.message,true);return;}llOpsMessage('llUpgradeMessage',`${payload.title} saved. Published catalogue prices are now available to requester workspaces.`);await installUpgradeCentre();});
 document.getElementById('llCatalogAddForm').addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const fd=new FormData(e.currentTarget),code=String(fd.get('feature_code')||'').trim().toLowerCase(),amount=String(fd.get('price_amount')||'').trim();if(!/^[a-z0-9_]+$/.test(code)){llOpsMessage('llUpgradeMessage','Feature code must use lowercase letters, numbers and underscores.',true);return;}const payload={feature_code:code,title:String(fd.get('title')).trim(),description:String(fd.get('description')||'').trim()||null,price_amount:amount===''?null:Number(amount),currency:'RWF',is_active:true};if(amount!==''&&(!Number.isFinite(payload.price_amount)||payload.price_amount<0)){llOpsMessage('llUpgradeMessage','Enter a valid non-negative price.',true);return;}const {error}=await supabase.from('committee_upgrade_catalog').insert(payload);if(error){llOpsMessage('llUpgradeMessage','Could not add service: '+error.message,true);return;}llOpsMessage('llUpgradeMessage','New service added to the catalogue.');await installUpgradeCentre();});
 const orders=document.getElementById('llUpgradeRequestRows');orders.addEventListener('click',e=>{const b=e.target.closest('[data-ll-order-open]');if(b)openUpgradeOrder(b.dataset.llOrderOpen);});
 document.getElementById('llUpgradeOrderDetail').addEventListener('click',async e=>{if(!llOpsState.host)return;const b=e.target.closest('[data-order-review],[data-order-quote],[data-order-paid],[data-order-approve],[data-order-reject]');if(!b)return;const id=b.dataset.orderReview||b.dataset.orderQuote||b.dataset.orderPaid||b.dataset.orderApprove||b.dataset.orderReject;const row=llOpsState.upgrades.find(x=>x.id===id);if(!row)return;b.disabled=true;try{if(b.hasAttribute('data-order-review')){const {error}=await supabase.from('committee_upgrade_requests').update({status:'under_review',reviewed_by:llOpsState.user.id,reviewed_at:new Date().toISOString()}).eq('id',id);if(error)throw error;llOpsMessage('llUpgradeMessage','Order moved to review.');}
 else if(b.hasAttribute('data-order-quote')){const {data,error}=await supabase.rpc('prepare_committee_upgrade_quote',{p_request_id:id});if(error)throw error;llOpsMessage('llUpgradeMessage',`Quotation prepared: ${data?.currency||'RWF'} ${Number(data?.total||0).toLocaleString()}. ${data?.already_owned?.length||0} already-owned service(s) excluded.`);}
 else if(b.hasAttribute('data-order-paid')){const ref=prompt('Enter the verified transaction reference after independently confirming the payment:');if(!ref||!ref.trim())return;const {error}=await supabase.from('committee_upgrade_requests').update({payment_status:'paid',payment_reference:ref.trim(),payment_confirmed_by:llOpsState.user.id,payment_confirmed_at:new Date().toISOString()}).eq('id',id);if(error)throw error;llOpsMessage('llUpgradeMessage','Payment verification recorded.');}
 else if(b.hasAttribute('data-order-approve')){if(row.quoted_total>0&&row.payment_status!=='paid')throw new Error('Payment must be verified before activation.');const {error}=await supabase.rpc('approve_committee_upgrade_request',{p_request_id:id});if(error)throw error;llOpsMessage('llUpgradeMessage','Order approved and eligible feature entitlements activated.');}
 else if(b.hasAttribute('data-order-reject')){if(!confirm('Reject this upgrade order?'))return;const {error}=await supabase.from('committee_upgrade_requests').update({status:'rejected',reviewed_by:llOpsState.user.id,reviewed_at:new Date().toISOString()}).eq('id',id);if(error)throw error;llOpsMessage('llUpgradeMessage','Order rejected.');}
 await installUpgradeCentre();openUpgradeOrder(id);
 }catch(err){llOpsMessage('llUpgradeMessage',err.message||'Order action failed.',true);b.disabled=false;}});
 if(s.dataset.llUpgradeEventsBound!=='true'){s.dataset.llUpgradeEventsBound='true';s.addEventListener('click',async e=>{if(!llOpsState.host)return;const start=e.target.closest('[data-ll-verified-start]');if(start){const {error}=await supabase.from('committee_verified_applications').update({status:'under_review',reviewed_by:llOpsState.user.id,reviewed_at:new Date().toISOString()}).eq('id',start.dataset.llVerifiedStart);if(error){llOpsMessage('llUpgradeMessage',error.message,true);return;}await installUpgradeCentre();return;}const pay=e.target.closest('[data-ll-confirm-verified-payment]');if(pay){const ref=prompt('Enter the payment reference after confirming receipt:');if(!ref?.trim())return;const {error}=await supabase.from('committee_verified_applications').update({payment_status:'paid',payment_reference:ref.trim(),payment_confirmed_by:llOpsState.user.id,payment_confirmed_at:new Date().toISOString()}).eq('id',pay.dataset.llConfirmVerifiedPayment);if(error){llOpsMessage('llUpgradeMessage',error.message,true);return;}await installUpgradeCentre();return;}const ver=e.target.closest('[data-ll-verified-review]');if(ver){const row=llOpsState.verifications.find(x=>x.id===ver.dataset.llVerifiedReview);if(!row)return;if(ver.dataset.review==='verified'&&row.payment_status!=='paid'){llOpsMessage('llUpgradeMessage','Payment must be confirmed first.',true);return;}if(ver.dataset.review==='verified'){const {error}=await supabase.rpc('approve_learnloop_verified_application',{p_application_id:row.id});if(error){llOpsMessage('llUpgradeMessage',error.message,true);return;}}else if(ver.dataset.review==='revoked'){const {error}=await supabase.rpc('revoke_learnloop_verified_application',{p_application_id:row.id});if(error){llOpsMessage('llUpgradeMessage',error.message,true);return;}}else{const {error}=await supabase.from('committee_verified_applications').update({status:'rejected',reviewed_by:llOpsState.user.id,reviewed_at:new Date().toISOString()}).eq('id',row.id);if(error){llOpsMessage('llUpgradeMessage',error.message,true);return;}}await installUpgradeCentre();}});}
 }catch(e){s.innerHTML=`<div class="heading"><h1>Upgrade &amp; Services Centre</h1></div><p role="alert">${llOpsText(e.message)}. Confirm that the upgrade database migrations and host permissions are available.</p>`;}}



function performanceMarkup(){return `<div class="ll-ops"><p id="llPerformanceMessage" class="ll-ops-message" aria-live="polite"></p><div class="ll-ops-grid"><article class="ll-ops-panel" id="llKpiCreatePanel"><h2>Record KPI</h2><form id="llKpiForm" class="ll-ops-form"><label>Department<select name="department_id" id="llKpiDepartment" required></select></label><label>Project (optional)<select name="project_id" id="llKpiProject"><option value="">No project</option></select></label><label>Indicator<input name="indicator_name" required></label><label>Unit<input name="measurement_unit" placeholder="%, learners, RWF"></label><label>Target<input name="target_value" type="number" step="any"></label><label>Actual<input name="actual_value" type="number" step="any"></label><label>Reporting period<select name="reporting_period"><option>weekly</option><option>monthly</option><option>quarterly</option><option>annually</option><option>custom</option></select></label><label>Status<select name="status"><option>active</option><option>achieved</option><option>behind_target</option><option>paused</option></select></label><label>Period start<input name="period_start" type="date"></label><label>Period end<input name="period_end" type="date"></label><label class="wide">Description<textarea name="description" rows="2"></textarea></label><button type="submit">Save KPI</button></form></article><article class="ll-ops-panel" id="llFinancePanel"><h2>Record budget</h2><form id="llBudgetForm" class="ll-ops-form"><label>Department<select name="department_id" id="llBudgetDepartment" required></select></label><label>Project (optional)<select name="project_id" id="llBudgetProject"><option value="">No project</option></select></label><label>Budget name<input name="budget_name" required></label><label>Fiscal year<input name="fiscal_year" type="number" min="2020" max="2100" required></label><label>Period<select name="budget_period"><option>monthly</option><option>quarterly</option><option selected>annual</option><option>project</option></select></label><label>Allocated amount (RWF)<input name="allocated_amount" type="number" min="0" step="0.01" required></label><label>Reserved amount (RWF)<input name="reserved_amount" type="number" min="0" step="0.01" value="0"></label><label>Start date<input name="start_date" type="date"></label><label>End date<input name="end_date" type="date"></label><button type="submit">Save budget draft</button></form><h2 style="margin-top:22px">Record transaction</h2><form id="llTransactionForm" class="ll-ops-form"><label>Department<select name="department_id" id="llTransactionDepartment" required></select></label><label>Project (optional)<select name="project_id" id="llTransactionProject"><option value="">No project</option></select></label><label>Type<select name="transaction_type"><option>expense</option><option>income</option><option>grant</option><option>donation</option><option>reimbursement</option><option>transfer</option></select></label><label>Category<input name="category" required></label><label>Amount (RWF)<input name="amount" type="number" min="0.01" step="0.01" required></label><label>Date<input name="transaction_date" type="date" required></label><label>Reference<input name="reference_number"></label><label class="wide">Description<textarea name="description" rows="2"></textarea></label><button type="submit">Submit transaction for approval</button></form></article></div><article class="ll-ops-panel"><h2>Department KPIs</h2><div id="llKpiList" class="ll-ops-list">Loading KPIs…</div></article><article class="ll-ops-panel" id="llBudgetListPanel"><h2>Budgets &amp; financial transactions</h2><div id="llBudgetList" class="ll-ops-list">Loading budgets…</div><div id="llTransactionList" class="ll-ops-list" style="margin-top:12px">Loading transactions…</div></article></div>`}

/* RESPONSIBILITIES & DUTIES — task console */
async function installResponsibilitiesWorkspace() {
  const section = document.getElementById("duties");
  if (!section) return;
  installCommitteeOpsStyles();
  section.innerHTML = `
    <div class="heading ll-duty-heading">
      <div><span class="eyebrow">COMMITTEE OPERATIONS</span><h1>Responsibilities &amp; Duties</h1>
      <p>Assign, monitor and verify committee responsibilities in one workspace.</p></div>
      <div class="ll-duty-head-actions">
        <button type="button" class="ll-ops-btn secondary" id="llDutyRefresh">↻ Refresh</button>
        <button type="button" class="ll-ops-btn" id="llDutyCreate">＋ Create Duty</button>
      </div>
    </div>
    <div class="ll-duty-toolbar">
      <input id="llDutySearch" type="search" placeholder="⌕  Search duties, departments or descriptions…">
      <select id="llDutyDepartment"><option value="">All Departments</option></select>
      <select id="llDutyStatusFilter"><option value="">All Statuses</option><option value="pending">To Do</option><option value="ongoing">In Progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>
      <select id="llDutySort"><option value="due">Sort by: Due Date</option><option value="newest">Sort by: Newest</option><option value="priority">Sort by: Priority</option></select>
    </div>
    <div class="ll-duty-layout">
      <main class="ll-duty-main">
        <div class="ll-duty-table-wrap"><table class="ll-duty-table">
          <thead><tr><th><input type="checkbox" disabled aria-label="Select all"></th><th>Priority</th><th>Duty / Responsibility</th><th>Department / Office</th><th>Status</th><th>Due Date</th><th>Created</th><th>Action</th></tr></thead>
          <tbody id="llDutyRows"><tr><td colspan="8">Loading responsibilities…</td></tr></tbody>
        </table></div>
        <div class="ll-duty-foot"><span id="llDutyCount">Loading…</span><span>Showing all records permitted by your committee access.</span></div>
      </main>
      <aside class="ll-duty-aside">
        <section class="ll-duty-sidecard"><div class="ll-duty-sidehead"><h3>Filters</h3><button type="button" id="llDutyClear">Clear all</button></div>
          <p class="ll-duty-filter-label">Status</p><div id="llDutyStatusCounts" class="ll-duty-filter-list"></div>
          <p class="ll-duty-filter-label">Priority</p><div id="llDutyPriorityCounts" class="ll-duty-filter-list"></div>
        </section>
        <section class="ll-duty-sidecard ll-duty-quick"><h3>Quick Stats</h3>
          <div class="ll-duty-ring" id="llDutyRing"><strong>0%</strong><small>Complete</small></div>
          <div class="ll-duty-stat"><span>Total duties</span><b id="llDutyTotal">0</b></div>
          <div class="ll-duty-stat"><span>My duties</span><b id="llDutyMine">0</b></div>
          <div class="ll-duty-stat"><span>Overdue</span><b class="is-danger" id="llDutyOverdue">0</b></div>
          <div class="ll-duty-stat"><span>Completed this week</span><b class="is-good" id="llDutyWeek">0</b></div>
        </section>
        <section class="ll-duty-sidecard"><h3>Recent Updates</h3><div id="llDutyRecent" class="ll-duty-recent"><p>Loading activity…</p></div></section>
      </aside>
    </div>
    <div class="ll-duty-drawer-backdrop" id="llDutyBackdrop"></div>
    <aside class="ll-duty-drawer" id="llDutyDrawer" aria-label="Create duty" aria-hidden="true">
      <div class="ll-duty-drawer-head"><div><span class="eyebrow">NEW ASSIGNMENT</span><h2>Create Duty</h2><p>Record a committee responsibility.</p></div><button type="button" id="llDutyClose" aria-label="Close">×</button></div>
      <form id="llDutyForm" class="ll-duty-form">
        <label>Duty title<input name="title" required maxlength="180" placeholder="Enter responsibility title"></label>
        <label>Description<textarea name="description" rows="4" placeholder="Describe the expected work and deliverable"></textarea></label>
        <label>Department<select name="department_id" id="llDutyFormDepartment"><option value="">General Committee</option></select></label>
        <label>Priority<select name="priority"><option value="normal">Normal</option><option value="low">Low</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
        <label>Due date<input type="date" name="due_date"></label>
        <div class="ll-duty-form-note" id="llDutyFormMessage" aria-live="polite"></div>
        <div class="ll-duty-form-actions"><button type="button" class="ll-ops-btn secondary" id="llDutyCancel">Cancel</button><button type="submit" class="ll-ops-btn">Save Duty</button></div>
      </form>
    </aside>`;
  installDutyConsoleStyles();
  const state = { duties: [], departments: [], userId: null };
  const el = id => document.getElementById(id);
  const openDrawer = () => { el("llDutyDrawer").classList.add("open"); el("llDutyBackdrop").classList.add("open"); el("llDutyDrawer").setAttribute("aria-hidden","false"); };
  const closeDrawer = () => { el("llDutyDrawer").classList.remove("open"); el("llDutyBackdrop").classList.remove("open"); el("llDutyDrawer").setAttribute("aria-hidden","true"); };
  const fmt = value => value ? new Date(value).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}) : "—";
  const overdue = d => d.due_date && new Date(d.due_date+"T23:59:59") < new Date() && !["completed","cancelled"].includes(d.status);
  const statusLabel = v => ({pending:"To Do",ongoing:"In Progress",completed:"Done",cancelled:"Cancelled"})[v] || v || "To Do";
  function render() {
    const q=(el("llDutySearch").value||"").toLowerCase().trim(), dep=el("llDutyDepartment").value, st=el("llDutyStatusFilter").value, sort=el("llDutySort").value;
    let rows=state.duties.filter(d => (!dep||d.department_id===dep)&&(!st||d.status===st)&&(!q||[d.title,d.description,d.department_name].some(v=>(v||"").toLowerCase().includes(q))));
    rows.sort((a,b)=>sort==="newest"?new Date(b.created_at||0)-new Date(a.created_at||0):sort==="priority"?({urgent:0,high:1,normal:2,low:3}[a.priority]??4)-({urgent:0,high:1,normal:2,low:3}[b.priority]??4):(a.due_date||"9999").localeCompare(b.due_date||"9999"));
    el("llDutyRows").innerHTML=rows.length?rows.map(d=>`<tr>
      <td><input type="checkbox" disabled aria-label="Duty row"></td>
      <td><span class="ll-duty-priority p-${escapeHTML(d.priority||"normal")}">⚑</span></td>
      <td><strong>${escapeHTML(d.title||"Untitled duty")}</strong><small>${escapeHTML((d.description||"").slice(0,105))}</small></td>
      <td>${escapeHTML(d.department_name||"Committee-wide")}</td>
      <td><span class="ll-duty-status s-${escapeHTML(d.status||"pending")}">${escapeHTML(statusLabel(d.status))}</span></td>
      <td class="${overdue(d)?"is-danger":""}">${fmt(d.due_date)}${overdue(d)?" · Overdue":""}</td>
      <td>${fmt(d.created_at)}</td>
      <td><select class="ll-duty-row-status" data-duty-status="${escapeHTML(d.id)}" aria-label="Update duty status"><option value="pending" ${d.status==="pending"?"selected":""}>To Do</option><option value="ongoing" ${d.status==="ongoing"?"selected":""}>In Progress</option><option value="completed" ${d.status==="completed"?"selected":""}>Done</option><option value="cancelled" ${d.status==="cancelled"?"selected":""}>Cancel</option></select></td>
    </tr>`).join(""):`<tr><td colspan="8" class="ll-duty-empty">No responsibilities match these filters.</td></tr>`;
    el("llDutyCount").textContent=`Showing ${rows.length} of ${state.duties.length} duties`;
    const total=state.duties.length, done=state.duties.filter(d=>d.status==="completed").length, pct=total?Math.round(done/total*100):0;
    el("llDutyTotal").textContent=total; el("llDutyMine").textContent=state.duties.filter(d=>d.created_by===state.userId).length;
    el("llDutyOverdue").textContent=state.duties.filter(overdue).length;
    const week=Date.now()-7*86400000; el("llDutyWeek").textContent=state.duties.filter(d=>d.status==="completed"&&new Date(d.completed_at||d.updated_at||d.created_at||0).getTime()>=week).length;
    el("llDutyRing").style.background=`conic-gradient(#62bfd0 ${pct*3.6}deg,#30394e 0deg)`; el("llDutyRing").querySelector("strong").textContent=pct+"%";
    const statuses=[["pending","To Do"],["ongoing","In Progress"],["completed","Done"],["cancelled","Cancelled"]];
    el("llDutyStatusCounts").innerHTML=statuses.map(([k,l])=>`<button type="button" data-duty-filter-status="${k}"><span>${l}</span><b>${state.duties.filter(d=>d.status===k).length}</b></button>`).join("");
    const priorities=["urgent","high","normal","low"]; el("llDutyPriorityCounts").innerHTML=priorities.map(k=>`<div><span>${k[0].toUpperCase()+k.slice(1)}</span><b>${state.duties.filter(d=>d.priority===k).length}</b></div>`).join("");
    el("llDutyRecent").innerHTML=state.duties.slice().sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)).slice(0,5).map(d=>`<div><i>●</i><span><b>${escapeHTML(d.title||"Duty updated")}</b><small>${escapeHTML(statusLabel(d.status))} · ${fmt(d.created_at)}</small></span></div>`).join("")||"<p>No recent updates.</p>";
  }
  async function refresh() {
    el("llDutyRows").innerHTML='<tr><td colspan="8">Loading responsibilities…</td></tr>';
    const [{data:{user},error:userError}, dep, duties]=await Promise.all([
      supabase.auth.getUser(),
      supabase.from("committee_departments").select("id,name").order("name"),
      supabase.from("committee_v2_responsibilities").select("*").order("created_at",{ascending:false})
    ]);
    if(userError)throw userError; if(dep.error)throw dep.error; if(duties.error)throw duties.error;
    state.userId=user?.id||null; state.departments=dep.data||[];
    const map=new Map(state.departments.map(d=>[d.id,d.name]));
    state.duties=(duties.data||[]).map(d=>({...d,department_name:map.get(d.department_id)||null}));
    const opts='<option value="">All Departments</option>'+state.departments.map(d=>`<option value="${escapeHTML(d.id)}">${escapeHTML(d.name)}</option>`).join("");
    el("llDutyDepartment").innerHTML=opts;
    el("llDutyFormDepartment").innerHTML='<option value="">General Committee</option>'+state.departments.map(d=>`<option value="${escapeHTML(d.id)}">${escapeHTML(d.name)}</option>`).join("");
    render();
  }
  ["llDutySearch","llDutyDepartment","llDutyStatusFilter","llDutySort"].forEach(id=>el(id).addEventListener(id==="llDutySearch"?"input":"change",render));
  el("llDutyCreate").addEventListener("click",openDrawer); el("llDutyClose").addEventListener("click",closeDrawer); el("llDutyCancel").addEventListener("click",closeDrawer); el("llDutyBackdrop").addEventListener("click",closeDrawer);
  el("llDutyClear").addEventListener("click",()=>{el("llDutySearch").value="";el("llDutyDepartment").value="";el("llDutyStatusFilter").value="";el("llDutySort").value="due";render();});
  el("llDutyStatusCounts").addEventListener("click",e=>{const b=e.target.closest("[data-duty-filter-status]");if(b){el("llDutyStatusFilter").value=b.dataset.dutyFilterStatus;render();}});
  el("llDutyRefresh").addEventListener("click",()=>refresh().catch(e=>showStatus("Could not refresh duties: "+e.message,"error")));
  el("llDutyRows").addEventListener("change",async e=>{const sel=e.target.closest("[data-duty-status]");if(!sel)return;sel.disabled=true;const next=sel.value;const patch={status:next};if(next==="completed")patch.completed_at=new Date().toISOString();else patch.completed_at=null;const {data,error}=await supabase.from("committee_v2_responsibilities").update(patch).eq("id",sel.dataset.dutyStatus).select("id").maybeSingle();if(error||!data){showStatus("Duty update failed: "+(error?.message||"Not authorised."),"error");sel.disabled=false;return;}showStatus("Duty status updated.","success");await refresh();});
  el("llDutyForm").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,btn=form.querySelector('[type="submit"]'),msg=el("llDutyFormMessage"),v=Object.fromEntries(new FormData(form));if(!v.title.trim())return;btn.disabled=true;msg.textContent="Saving duty…";try{if(!state.userId)throw new Error("Please sign in again.");const payload={title:v.title.trim(),description:v.description.trim()||null,department_id:v.department_id||null,priority:v.priority,due_date:v.due_date||null,status:"pending",created_by:state.userId};const {error}=await supabase.from("committee_v2_responsibilities").insert(payload);if(error)throw error;form.reset();closeDrawer();showStatus("Duty created successfully.","success");await refresh();}catch(err){msg.textContent=err.message;}finally{btn.disabled=false;}});
  try { await refresh(); } catch(e) { el("llDutyRows").innerHTML=`<tr><td colspan="8" class="ll-duty-empty">Unable to load duties: ${escapeHTML(e.message)}</td></tr>`; }
}
function installDutyConsoleStyles() {
  if(document.getElementById("llDutyConsoleStyles"))return;
  const style=document.createElement("style");style.id="llDutyConsoleStyles";style.textContent=`
  #duties{color:#e8edf7}#duties .ll-duty-heading{display:flex;justify-content:space-between;align-items:center;gap:16px}#duties .ll-duty-head-actions{display:flex;gap:9px}
  #duties .ll-duty-toolbar{display:grid;grid-template-columns:minmax(220px,1fr) 180px 160px 170px;gap:10px;margin:18px 0;padding:13px;background:#121a2b;border:1px solid #27334c;border-radius:11px}
  #duties input,#duties select{background:#0b1222;color:#e8edf7;border:1px solid #2c3b59;border-radius:7px;padding:10px;min-width:0}#duties .ll-duty-layout{display:grid;grid-template-columns:minmax(0,1fr) 282px;gap:18px;align-items:start}
  #duties .ll-duty-main{min-width:0;background:#0a1020;border:1px solid #202b42;border-radius:12px;overflow:hidden}#duties .ll-duty-table-wrap{overflow:auto}
  #duties .ll-duty-table{width:100%;border-collapse:collapse;min-width:820px;font-size:12px}#duties .ll-duty-table th{background:#151e31;color:#dce4f2;text-align:left;padding:14px 10px;white-space:nowrap;border-bottom:1px solid #34415a}
  #duties .ll-duty-table td{padding:15px 10px;border-bottom:1px solid #1c263a;color:#cbd4e4;vertical-align:middle}#duties .ll-duty-table td strong{display:block;color:#f1f4fa;font-size:12px}#duties .ll-duty-table td small{display:block;color:#8995aa;margin-top:5px;max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #duties .ll-duty-priority{font-size:18px}.ll-duty-priority.p-urgent,.ll-duty-priority.p-high{color:#ed6574}.ll-duty-priority.p-normal{color:#e8ad54}.ll-duty-priority.p-low{color:#65b7c7}
  #duties .ll-duty-status{display:inline-block;padding:6px 9px;border-radius:5px;background:#263249;color:#cbd5e5;white-space:nowrap}.ll-duty-status.s-ongoing{background:#18384a;color:#71c6d6}.ll-duty-status.s-completed{background:#173b32;color:#7bd5b0}.ll-duty-status.s-pending{background:#33384a;color:#d1d7e2}.ll-duty-status.s-cancelled{background:#3b2931;color:#e6a0aa}
  #duties .ll-duty-row-status{max-width:116px;padding:7px;font-size:11px}#duties .is-danger{color:#f06b78!important}#duties .is-good{color:#69cba5!important}
  #duties .ll-duty-foot{display:flex;justify-content:space-between;gap:10px;padding:13px 16px;color:#8e9ab0;font-size:11px}#duties .ll-duty-aside{display:grid;gap:13px}
  #duties .ll-duty-sidecard{background:#1a2032;border:1px solid #303a50;border-radius:11px;padding:17px;color:#e6ebf5}#duties .ll-duty-sidecard h3{font-size:13px;margin:0 0 16px}
  #duties .ll-duty-sidehead{display:flex;justify-content:space-between;align-items:center}#duties .ll-duty-sidehead button{background:none;border:0;color:#72c3d2;font-size:11px;cursor:pointer}
  #duties .ll-duty-filter-label{font-size:11px;color:#8995aa;margin:13px 0 7px}#duties .ll-duty-filter-list{display:grid;gap:8px}#duties .ll-duty-filter-list button,#duties .ll-duty-filter-list div{display:flex;justify-content:space-between;align-items:center;background:none;border:0;color:#cbd4e4;font-size:11px;padding:2px;cursor:pointer}#duties .ll-duty-filter-list b{color:#8995aa;font-weight:500}
  #duties .ll-duty-ring{width:108px;height:108px;border-radius:50%;margin:8px auto 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:inset 0 0 0 8px #1a2032}#duties .ll-duty-ring strong{font-size:23px;color:#6bc3d2}#duties .ll-duty-ring small{font-size:10px;color:#8d9ab0}
  #duties .ll-duty-stat{display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid #30394c;font-size:11px;color:#aab4c5}#duties .ll-duty-stat b{color:#edf2fa;font-size:12px}
  #duties .ll-duty-recent{display:grid;gap:13px}#duties .ll-duty-recent>div{display:flex;gap:9px;font-size:11px}#duties .ll-duty-recent i{color:#6bc3d2;font-style:normal}#duties .ll-duty-recent b{display:block;color:#dfe6f2;font-weight:600}#duties .ll-duty-recent small{display:block;color:#8d99ad;margin-top:4px}
  #duties .ll-duty-empty{text-align:center;padding:28px!important;color:#9aa6ba!important}
  #duties .ll-duty-drawer-backdrop{position:fixed;inset:0;background:#030817a8;z-index:9998;opacity:0;pointer-events:none;transition:.2s}#duties .ll-duty-drawer-backdrop.open{opacity:1;pointer-events:auto}
  #duties .ll-duty-drawer{position:fixed;z-index:9999;right:0;top:0;height:100vh;width:min(470px,94vw);background:#141d30;border-left:1px solid #35415b;box-shadow:-15px 0 45px #0008;transform:translateX(105%);transition:transform .25s;overflow:auto;padding:23px}#duties .ll-duty-drawer.open{transform:translateX(0)}
  #duties .ll-duty-drawer-head{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #35415b;padding-bottom:17px}#duties .ll-duty-drawer-head h2{margin:5px 0;color:#f4f6fb}#duties .ll-duty-drawer-head p{margin:0;color:#9ba8bd;font-size:12px}#duties .ll-duty-drawer-head button{background:none;border:0;color:#eaf0fa;font-size:28px;cursor:pointer}
  #duties .ll-duty-form{display:grid;gap:16px;padding-top:20px}#duties .ll-duty-form label{display:grid;gap:7px;color:#dce4f0;font-size:12px}#duties .ll-duty-form input,#duties .ll-duty-form textarea,#duties .ll-duty-form select{width:100%;padding:12px;background:#0b1324;border:1px solid #35445f;color:#f2f5fa;border-radius:8px;font:inherit}#duties .ll-duty-form textarea{resize:vertical}
  #duties .ll-duty-form-note{color:#e5bf78;font-size:12px;min-height:18px}#duties .ll-duty-form-actions{display:flex;justify-content:flex-end;gap:9px;border-top:1px solid #35415a;padding-top:16px}
  .ll-cert-dialog-backdrop{position:fixed;inset:0;z-index:99999;background:#020617d9;display:grid;place-items:center;padding:18px}.ll-cert-dialog{width:min(560px,100%);max-height:90vh;overflow:auto;background:#101b38;border:1px solid #485a91;border-radius:16px;padding:20px;box-shadow:0 25px 80px #0009}.ll-cert-issue-form{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ll-cert-issue-form label{display:grid;gap:6px;font-size:12px;color:#cbd5f1;font-weight:700}.ll-cert-issue-form input,.ll-cert-issue-form select{width:100%;min-width:0;padding:11px;border-radius:8px;border:1px solid #3b4b73;background:#08132b;color:#f4f6ff;font:inherit}.ll-cert-issue-form small,.ll-cert-dialog-hint{color:#9eadd6;font-weight:400}.ll-cert-dialog-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:9px;margin-top:8px}.ll-cert-dialog-hint{grid-column:1/-1;font-size:11px;line-height:1.5}.ll-cert-status{display:inline-block;padding:4px 9px;border-radius:20px;background:#075e49;color:#a8ffe0;font-size:10px;text-transform:capitalize}.ll-cert-status.revoked{background:#713b29;color:#ffd1a8}.ll-cert-primary:disabled{cursor:not-allowed;filter:grayscale(.4)}@media(max-width:560px){.ll-cert-issue-form{grid-template-columns:1fr}.ll-cert-issue-form label,.ll-cert-dialog-actions,.ll-cert-dialog-hint{grid-column:1/-1}}
 
 @media(max-width:1050px){#duties .ll-duty-layout{grid-template-columns:1fr}#duties .ll-duty-aside{grid-template-columns:repeat(2,minmax(0,1fr))}#duties .ll-duty-aside section:last-child{grid-column:1/-1}}
  @media(max-width:700px){#duties .ll-duty-toolbar{grid-template-columns:1fr 1fr}#duties .ll-duty-toolbar input{grid-column:1/-1}#duties .ll-duty-aside{grid-template-columns:1fr}#duties .ll-duty-aside section:last-child{grid-column:auto}#duties .ll-duty-heading{align-items:flex-start;flex-direction:column}#duties .ll-duty-foot{flex-direction:column}}
  `;
  document.head.appendChild(style);
}

async function installPerformanceWorkspace(){const s=document.getElementById('performance');if(!s)return;try{await llOpsAccess();installCommitteeOpsStyles();s.innerHTML=`<div class="heading"><div><span class="eyebrow">Results, accountability & finance</span><h1>Reports &amp; Performance</h1><p>Track department KPIs and manage restricted financial records.</p></div><button id="llPerformanceRefresh" class="ll-ops-btn secondary" type="button">Refresh</button></div>${performanceMarkup()}`;if(!llOpsState.host){document.getElementById('llKpiCreatePanel').hidden=true;document.getElementById('llFinancePanel').hidden=true;document.getElementById('llBudgetListPanel').hidden=true;}await refreshPerformance();document.getElementById('llPerformanceRefresh').onclick=()=>refreshPerformance().catch(e=>llOpsMessage('llPerformanceMessage',e.message,true));document.getElementById('llKpiForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const v=Object.fromEntries(new FormData(e.currentTarget));const payload={...v,project_id:v.project_id||null,target_value:v.target_value===''?null:Number(v.target_value),actual_value:v.actual_value===''?null:Number(v.actual_value),period_start:v.period_start||null,period_end:v.period_end||null,recorded_by:llOpsState.user.id};const {error}=await supabase.from('committee_department_kpis').insert(payload);if(error){llOpsMessage('llPerformanceMessage',error.message,true);return;}e.currentTarget.reset();llOpsMessage('llPerformanceMessage','KPI saved.');await refreshPerformance();});
 document.getElementById('llBudgetForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const v=Object.fromEntries(new FormData(e.currentTarget));const payload={...v,project_id:v.project_id||null,fiscal_year:Number(v.fiscal_year),allocated_amount:Number(v.allocated_amount),reserved_amount:Number(v.reserved_amount||0),start_date:v.start_date||null,end_date:v.end_date||null,currency:'RWF',status:'draft',created_by:llOpsState.user.id};const {error}=await supabase.from('committee_department_budgets').insert(payload);if(error){llOpsMessage('llPerformanceMessage',error.message,true);return;}e.currentTarget.reset();llOpsMessage('llPerformanceMessage','Budget draft saved.');await refreshPerformance();});
 document.getElementById('llTransactionForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!llOpsState.host)return;const v=Object.fromEntries(new FormData(e.currentTarget));const payload={...v,project_id:v.project_id||null,amount:Number(v.amount),currency:'RWF',recorded_by:llOpsState.user.id,approval_status:'pending'};const {error}=await supabase.from('committee_department_transactions').insert(payload);if(error){llOpsMessage('llPerformanceMessage',error.message,true);return;}e.currentTarget.reset();llOpsMessage('llPerformanceMessage','Transaction submitted for approval.');await refreshPerformance();});
 s.addEventListener('click',async e=>{if(!llOpsState.host)return;const b=e.target.closest('[data-ll-budget-review]');if(b){const status=b.dataset.next;const {error}=await supabase.from('committee_department_budgets').update({status,approved_by:llOpsState.user.id,approved_at:status==='approved'?new Date().toISOString():null}).eq('id',b.dataset.llBudgetReview);if(error)llOpsMessage('llPerformanceMessage',error.message,true);else await refreshPerformance();}const t=e.target.closest('[data-ll-transaction-review]');if(t){const status=t.dataset.next;const {error}=await supabase.from('committee_department_transactions').update({approval_status:status,approved_by:llOpsState.user.id,approved_at:new Date().toISOString()}).eq('id',t.dataset.llTransactionReview);if(error)llOpsMessage('llPerformanceMessage',error.message,true);else await refreshPerformance();}});
 }catch(e){s.innerHTML=`<div class="heading"><h1>Reports &amp; Performance</h1></div><p role="alert">${llOpsText(e.message)}</p>`;}}
async function refreshPerformance(){const [d,p,k]=await Promise.all([supabase.from('committee_departments').select('id,name').order('name'),supabase.from('committee_department_projects').select('id,project_name,department_id').order('project_name'),supabase.from('committee_department_kpis').select('*').order('created_at',{ascending:false})]);for(const x of [d,p,k])if(x.error)throw x.error;llOpsState.departments=d.data||[];llOpsState.projects=p.data||[];const opts='<option value="">Select department</option>'+llOpsOptions(llOpsState.departments);['llKpiDepartment','llBudgetDepartment','llTransactionDepartment'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML=opts;});const po='<option value="">No project</option>'+llOpsOptions(llOpsState.projects,'project_name');['llKpiProject','llBudgetProject','llTransactionProject'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML=po;});const kl=document.getElementById('llKpiList');if(kl)kl.innerHTML=(k.data||[]).length?k.data.map(x=>`<div class="ll-ops-item"><div class="ll-ops-item-head"><strong>${llOpsText(x.indicator_name)}</strong><span class="ll-ops-tag">${llOpsText(x.status)}</span></div><p>Target: ${llOpsText(x.target_value??'—')} ${llOpsText(x.measurement_unit||'')} · Actual: ${llOpsText(x.actual_value??'—')} · ${llOpsText(x.reporting_period)}</p><p>${llOpsText(x.description||'')}</p></div>`).join(''):'<p class="ll-ops-muted">No KPIs recorded.</p>';if(!llOpsState.host)return;const [b,t]=await Promise.all([supabase.from('committee_department_budgets').select('*').order('created_at',{ascending:false}),supabase.from('committee_department_transactions').select('*').order('transaction_date',{ascending:false})]);for(const x of [b,t])if(x.error)throw x.error;const bl=document.getElementById('llBudgetList');if(bl)bl.innerHTML=(b.data||[]).length?b.data.map(x=>`<div class="ll-ops-item"><div class="ll-ops-item-head"><strong>${llOpsText(x.budget_name)}</strong><span class="ll-ops-tag">${llOpsText(x.status)}</span></div><p>FY ${llOpsText(x.fiscal_year)} · Allocated RWF ${Number(x.allocated_amount).toLocaleString()} · Reserved RWF ${Number(x.reserved_amount).toLocaleString()}</p>${x.status==='draft'?`<div class="ll-ops-actions"><button class="ll-ops-btn secondary" data-ll-budget-review="${llOpsText(x.id)}" data-next="submitted">Submit for approval</button></div>`:x.status==='submitted'?`<div class="ll-ops-actions"><button class="ll-ops-btn secondary" data-ll-budget-review="${llOpsText(x.id)}" data-next="approved">Approve</button><button class="ll-ops-btn secondary" data-ll-budget-review="${llOpsText(x.id)}" data-next="rejected">Reject</button></div>`:''}</div>`).join(''):'<p class="ll-ops-muted">No budgets recorded.</p>';const tl=document.getElementById('llTransactionList');if(tl)tl.innerHTML=(t.data||[]).length?t.data.map(x=>`<div class="ll-ops-item"><div class="ll-ops-item-head"><strong>${llOpsText(x.transaction_type)} · RWF ${Number(x.amount).toLocaleString()}</strong><span class="ll-ops-tag">${llOpsText(x.approval_status)}</span></div><p>${llOpsText(x.category)} · ${llOpsText(x.transaction_date)} · ${llOpsText(x.reference_number||'No reference')}</p><p>${llOpsText(x.description||'')}</p>${x.approval_status==='pending'?`<div class="ll-ops-actions"><button class="ll-ops-btn secondary" data-ll-transaction-review="${llOpsText(x.id)}" data-next="approved">Approve</button><button class="ll-ops-btn secondary" data-ll-transaction-review="${llOpsText(x.id)}" data-next="rejected">Reject</button></div>`:''}</div>`).join(''):'<p class="ll-ops-muted">No transactions recorded.</p>';}

/* DECISIONS & RESOLUTIONS — governance register */
async function installDecisionsWorkspace() {
  const section = document.getElementById("decisions");
  if (!section) return;

  try {
    await llOpsAccess();
    installCommitteeOpsStyles();
    section.innerHTML = `
      <div class="ll-decision-shell">
        <header class="ll-decision-hero">
          <div><span class="ll-decision-kicker">LEARNLOOP RWANDA · GOVERNANCE</span><h1>Decisions &amp; Resolutions</h1><p>Governance. Oversight. Accountable action.</p></div>
          <div class="ll-decision-live"><span></span><div><b>REGISTER STATUS</b><small>Live committee records</small></div><button type="button" id="llDecisionRefresh" aria-label="Refresh register">↻</button></div>
        </header>
        <div id="llDecisionMessage" class="ll-ops-message" aria-live="polite"></div>
        <div class="ll-decision-stats">
          <article class="ll-decision-kpi"><span class="ll-decision-icon">▤</span><div><small>TOTAL DECISIONS</small><strong id="llDecisionTotal">0</strong><em>All accessible records</em></div></article>
          <article class="ll-decision-kpi"><span class="ll-decision-icon">◷</span><div><small>DECISIONS PENDING</small><strong id="llDecisionPending">0</strong><em>Awaiting review</em></div></article>
          <article class="ll-decision-kpi"><span class="ll-decision-icon">✓</span><div><small>APPROVED</small><strong id="llDecisionApproved">0</strong><em>Authorised resolutions</em></div></article>
          <article class="ll-decision-kpi"><span class="ll-decision-icon">▣</span><div><small>IMPLEMENTED</small><strong id="llDecisionImplemented">0</strong><em>Marked completed</em></div></article>
          <article class="ll-decision-kpi"><span class="ll-decision-icon">◉</span><div><small>REGISTER HEALTH</small><strong id="llDecisionHealth">—</strong><em>Based on implementation</em></div></article>
        </div>
        <div class="ll-decision-dashboard-grid">
          <article class="ll-decision-panel ll-decision-health-panel">
            <div class="ll-decision-panel-title"><div><small>REGISTER OVERVIEW</small><h2>Decision status</h2></div><span class="ll-decision-dot">● Live</span></div>
            <div class="ll-decision-chart-row"><div class="ll-decision-donut" id="llDecisionDonut"><div><strong id="llDecisionDonutTotal">0</strong><small>Total</small></div></div><div class="ll-decision-legend" id="llDecisionLegend"></div></div>
            <a href="#llDecisionRegister" class="ll-decision-text-link">View full register <span>→</span></a>
          </article>
          <article class="ll-decision-panel ll-decision-queue-panel">
            <div class="ll-decision-panel-title"><div><small>REVIEW WORKFLOW</small><h2>Decision queue</h2></div><span class="ll-decision-count-pill" id="llDecisionQueueCount">0 pending</span></div>
            <div id="llDecisionQueue" class="ll-decision-queue"><p class="ll-ops-muted">Loading decisions…</p></div>
            <a href="#llDecisionRegister" class="ll-decision-text-link">View all decisions <span>→</span></a>
          </article>
          <article class="ll-decision-panel ll-decision-gates-panel">
            <div class="ll-decision-panel-title"><div><small>GOVERNANCE CONTROL</small><h2>Approval gates</h2></div><span class="ll-decision-shield">◇</span></div>
            <div class="ll-decision-gate" id="llDecisionGateReview"><span>Pending review</span><div><i></i></div><b>0</b></div>
            <div class="ll-decision-gate" id="llDecisionGateApproved"><span>Approved</span><div><i></i></div><b>0</b></div>
            <div class="ll-decision-gate" id="llDecisionGateImplemented"><span>Implemented</span><div><i></i></div><b>0</b></div>
            <p class="ll-decision-footnote">Approval actions remain restricted by the existing committee access policies.</p>
          </article>
        </div>
        <div class="ll-decision-lower-grid">
          <article class="ll-decision-panel ll-decision-create-panel">
            <div class="ll-decision-panel-title"><div><small>QUICK ACTION</small><h2>Submit a decision</h2></div><span class="ll-decision-action-icon">＋</span></div>
            ${llOpsState.host ? `
              <form id="llDecisionForm" class="ll-ops-form ll-decision-form">
                <label class="wide">Decision title<input name="title" required maxlength="180" placeholder="Enter a clear decision title"></label>
                <label class="wide">Background and description<textarea name="description" rows="2" placeholder="Context, discussion and purpose"></textarea></label>
                <label class="wide">Proposed resolution<textarea name="resolution_text" rows="3" placeholder="Write the exact resolution being proposed"></textarea></label>
                <label>Implementation due date<input name="implementation_due" type="date"></label>
                <div class="ll-decision-form-action"><button type="submit" class="ll-ops-btn">＋ Submit proposal</button></div>
              </form>` : `<p class="ll-decision-footnote">You can review records available to your account. Proposal creation and approval are controlled by your committee permissions.</p>`}
          </article>
          <article class="ll-decision-panel ll-decision-process-panel">
            <div class="ll-decision-panel-title"><div><small>ACCOUNTABILITY</small><h2>Resolution lifecycle</h2></div></div>
            <div class="ll-decision-lifecycle"><span>01</span><div><b>Pending</b><small>Submitted for review</small></div><i>→</i><span>02</span><div><b>Approved</b><small>Decision authorised</small></div><i>→</i><span>03</span><div><b>Implemented</b><small>Action completed</small></div></div>
            <p class="ll-decision-footnote">Rejected and withdrawn records remain in the register for accountability.</p>
          </article>
        </div>
        <article class="ll-decision-panel ll-decision-register-panel" id="llDecisionRegister">
          <div class="ll-decision-register-head"><div><small>OFFICIAL GOVERNANCE RECORD</small><h2>Decision register</h2><p>Search and filter proposals, resolutions and their current status.</p></div><div class="ll-decision-filters"><input id="llDecisionSearch" type="search" placeholder="⌕ Search decisions…"><select id="llDecisionStatus"><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="implemented">Implemented</option><option value="withdrawn">Withdrawn</option></select></div></div>
          <div id="llDecisionRows" class="ll-ops-list"><p class="ll-ops-muted">Loading decisions…</p></div>
          <div id="llDecisionCount" class="ll-ops-muted"></div>
        </article>
      </div>`;

    const state = { rows: [] };
    const dateLabel = value => value ? new Date(value + (String(value).length === 10 ? "T00:00:00" : "")).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}) : "Not recorded";
    const statusLabel = value => ({pending:"Pending",approved:"Approved",rejected:"Rejected",implemented:"Implemented",withdrawn:"Withdrawn"})[value] || value || "Pending";
    const count = status => state.rows.filter(row => row.status === status).length;

    function render() {
      const q = (document.getElementById("llDecisionSearch")?.value || "").trim().toLowerCase();
      const status = document.getElementById("llDecisionStatus")?.value || "";
      const rows = state.rows.filter(row => {
        const text = [row.title,row.description,row.resolution_text,row.status].join(" ").toLowerCase();
        return (!q || text.includes(q)) && (!status || row.status === status);
      });
      const total=state.rows.length, pending=count("pending"), approved=count("approved"), implemented=count("implemented");
      document.getElementById("llDecisionTotal").textContent=total;
      document.getElementById("llDecisionPending").textContent=pending;
      document.getElementById("llDecisionApproved").textContent=approved;
      document.getElementById("llDecisionImplemented").textContent=implemented;
      const pct=total?Math.round(implemented/total*100):0;
      document.getElementById("llDecisionHealth").textContent=total?pct+"%":"—";
      document.getElementById("llDecisionDonutTotal").textContent=total;
      const rejected=count("rejected"), withdrawn=count("withdrawn");
      const colors={pending:"#ed9b52",approved:"#d94b70",implemented:"#35b58b",rejected:"#8c5268",withdrawn:"#68758a"};
      const values=[["pending","Pending",pending],["approved","Approved",approved],["implemented","Implemented",implemented],["rejected","Rejected",rejected],["withdrawn","Withdrawn",withdrawn]];
      let angle=0;const stops=values.map(([key,label,n])=>{const from=angle;angle+=total?n/total*360:0;return `${colors[key]} ${from}deg ${angle}deg`;});
      document.getElementById("llDecisionDonut").style.background=total?`conic-gradient(${stops.join(",")})`:"conic-gradient(#263348 0deg 360deg)";
      document.getElementById("llDecisionLegend").innerHTML=values.map(([key,label,n])=>`<div><i style="background:${colors[key]}"></i><span>${label}</span><b>${n}</b></div>`).join("");
      document.getElementById("llDecisionQueueCount").textContent=`${pending} pending`;
      document.getElementById("llDecisionQueue").innerHTML=state.rows.filter(r=>r.status==="pending").slice(0,5).map((row,i)=>`<div class="ll-decision-queue-row"><span class="ll-decision-queue-no">${String(i+1).padStart(2,"0")}</span><div><b>${llOpsText(row.title||"Untitled decision")}</b><small>${llOpsText(dateLabel(row.proposed_at||row.created_at))}</small></div><em>Pending</em></div>`).join("")||'<p class="ll-ops-muted">No decisions are awaiting review.</p>';
      [["llDecisionGateReview",pending],["llDecisionGateApproved",approved],["llDecisionGateImplemented",implemented]].forEach(([id,n])=>{const el=document.getElementById(id);el.querySelector("b").textContent=n;el.querySelector("i").style.width=(total?Math.round(n/total*100):0)+"%";});
      const host=llOpsState.host;
      document.getElementById("llDecisionRows").innerHTML=rows.length?rows.map(row=>`
        <article class="ll-ops-item ll-decision-record">
          <div class="ll-ops-item-head"><div><small class="ll-decision-ref">DECISION RECORD · ${llOpsText(String(row.id||"").slice(0,8).toUpperCase())}</small><h3>${llOpsText(row.title||"Untitled decision")}</h3></div><span class="ll-ops-tag ll-decision-status status-${llOpsText(row.status||"pending")}">${llOpsText(statusLabel(row.status))}</span></div>
          ${row.description?`<p><strong>Background</strong><br>${llOpsText(row.description)}</p>`:""}
          ${row.resolution_text?`<p><strong>Resolution</strong><br>${llOpsText(row.resolution_text)}</p>`:'<p class="ll-ops-muted">No resolution text has been recorded.</p>'}
          <div class="ll-decision-meta"><span>Proposed: ${llOpsText(dateLabel(row.proposed_at||row.created_at))}</span><span>Decision date: ${llOpsText(dateLabel(row.decided_at))}</span><span>Implementation due: ${llOpsText(dateLabel(row.implementation_due))}</span></div>
          ${host?`<div class="ll-ops-actions ll-decision-actions">${row.status==="pending"?`<button type="button" class="ll-ops-btn" data-ll-decision-action="approved" data-id="${llOpsText(row.id)}">Approve</button><button type="button" class="ll-ops-btn secondary" data-ll-decision-action="rejected" data-id="${llOpsText(row.id)}">Reject</button><button type="button" class="ll-ops-btn secondary" data-ll-decision-action="withdrawn" data-id="${llOpsText(row.id)}">Withdraw</button>`:""}${row.status==="approved"?`<button type="button" class="ll-ops-btn" data-ll-decision-action="implemented" data-id="${llOpsText(row.id)}">Mark implemented</button><button type="button" class="ll-ops-btn secondary" data-ll-decision-action="withdrawn" data-id="${llOpsText(row.id)}">Withdraw</button>`:""}</div>`:""}
        </article>`).join(""):'<p class="ll-ops-muted">No decisions match this search or status filter.</p>';
      document.getElementById("llDecisionCount").textContent=`Showing ${rows.length} of ${state.rows.length} accessible decision records.`;
    }

    async function refresh() {
      const list = document.getElementById("llDecisionRows");
      if (list) list.innerHTML = '<p class="ll-ops-muted">Refreshing decision register…</p>';
      const { data, error } = await supabase.from("committee_v2_decisions").select("*").order("created_at", { ascending:false });
      if (error) throw error;
      state.rows = data || [];
      render();
    }

    document.getElementById("llDecisionRefresh").onclick = () => refresh().catch(error => llOpsMessage("llDecisionMessage", error.message, true));
    document.getElementById("llDecisionSearch").addEventListener("input", render);
    document.getElementById("llDecisionStatus").addEventListener("change", render);

    const form = document.getElementById("llDecisionForm");
    form?.addEventListener("submit", async event => {
      event.preventDefault();
      if (!llOpsState.host || !llOpsState.user) return;
      const button = form.querySelector("button[type='submit']");
      const values = Object.fromEntries(new FormData(form).entries());
      button.disabled = true;
      button.textContent = "Saving…";
      try {
        const payload = {
          title: values.title.trim(),
          description: values.description.trim() || null,
          resolution_text: values.resolution_text.trim() || null,
          proposed_by: llOpsState.user.id,
          proposed_at: new Date().toISOString(),
          implementation_due: values.implementation_due || null,
          status: "pending"
        };
        const { error } = await supabase.from("committee_v2_decisions").insert(payload);
        if (error) throw error;
        form.reset();
        llOpsMessage("llDecisionMessage", "Decision proposal saved. It is now Pending review.");
        await refresh();
      } catch (error) {
        llOpsMessage("llDecisionMessage", "Could not save decision: " + error.message, true);
      } finally {
        button.disabled = false;
        button.textContent = "Save decision proposal";
      }
    });

    section.addEventListener("click", async event => {
      const button = event.target.closest("[data-ll-decision-action]");
      if (!button || !llOpsState.host) return;
      const nextStatus = button.dataset.llDecisionAction;
      const row = state.rows.find(item => String(item.id) === button.dataset.id);
      if (!row) return;
      const confirmText = nextStatus === "implemented" ? "Mark this resolution as implemented?" : `${nextStatus[0].toUpperCase()+nextStatus.slice(1)} this decision?`;
      if (!window.confirm(confirmText)) return;
      button.disabled = true;
      const payload = { status: nextStatus };
      if (["approved","rejected"].includes(nextStatus)) payload.decided_at = new Date().toISOString();
      if (nextStatus === "approved") payload.approved_by = llOpsState.user.id;
      const { error } = await supabase.from("committee_v2_decisions").update(payload).eq("id", row.id);
      if (error) {
        llOpsMessage("llDecisionMessage", "Decision update failed: " + error.message, true);
        button.disabled = false;
        return;
      }
      llOpsMessage("llDecisionMessage", `Decision status updated to ${statusLabel(nextStatus)}.`);
      await refresh();
    });

    installDecisionWorkspaceStyles();
    await refresh();
  } catch (error) {
    console.error("Decisions and resolutions workspace failed:", error);
    section.innerHTML = `<div class="heading"><h1>Decisions &amp; Resolutions</h1></div><p role="alert">${llOpsText(error.message)}</p>`;
  }
}

function installDecisionWorkspaceStyles() {
  if (document.getElementById("ll-decision-styles")) return;
  const style = document.createElement("style");
  style.id = "ll-decision-styles";
  style.textContent = `
    #decisions{color:#e8edf7!important;background:#050d1a;border-radius:16px;padding:18px;min-height:80vh}
    #decisions .ll-decision-shell{max-width:1600px;margin:auto;color:#e8edf7;font-family:Inter,system-ui,sans-serif}
    #decisions .ll-decision-hero{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:8px 4px 22px;border-bottom:1px solid #1b2a40}
    #decisions .ll-decision-kicker,#decisions .ll-decision-panel-title small,#decisions .ll-decision-register-head small{font-size:9px;letter-spacing:1.5px;color:#d75a7b;font-weight:800}
    #decisions .ll-decision-hero h1{font-size:clamp(25px,3vw,38px);margin:7px 0 3px;color:#f5f7fc;letter-spacing:-1px}
    #decisions .ll-decision-hero p{margin:0;color:#9baac0;font-size:13px}
    #decisions .ll-decision-live{display:flex;align-items:center;gap:10px;padding:10px 13px;border:1px solid #26364c;background:#0a1627;border-radius:10px;min-width:190px}
    #decisions .ll-decision-live>span{width:8px;height:8px;border-radius:50%;background:#35c58f;box-shadow:0 0 12px #35c58f}
    #decisions .ll-decision-live div{display:grid;gap:3px;flex:1}#decisions .ll-decision-live b{font-size:9px;letter-spacing:1px}#decisions .ll-decision-live small{font-size:10px;color:#8fa0b7}
    #decisions .ll-decision-live button{border:0;background:transparent;color:#e45c80;font-size:20px;cursor:pointer}
    #decisions .ll-decision-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:15px 0}
    #decisions .ll-decision-kpi,#decisions .ll-decision-panel{background:linear-gradient(145deg,#101d30,#0a1525);border:1px solid #24334a;border-radius:11px;box-shadow:0 8px 24px #0003}
    #decisions .ll-decision-kpi{display:flex;align-items:center;gap:12px;padding:15px;min-height:88px}
    #decisions .ll-decision-icon{width:40px;height:40px;display:grid;place-items:center;border-radius:50%;background:#51263d66;border:1px solid #a6416266;color:#ed6284;font-size:21px;flex:none}
    #decisions .ll-decision-kpi div{display:grid;gap:4px;min-width:0}#decisions .ll-decision-kpi small{font-size:9px;color:#9aaac0;letter-spacing:.6px}#decisions .ll-decision-kpi strong{font-size:24px;color:#fff;line-height:1.1}#decisions .ll-decision-kpi em{font-size:9px;color:#8e9eb3;font-style:normal}
    #decisions .ll-decision-dashboard-grid{display:grid;grid-template-columns:1fr 1.3fr 1.25fr;gap:10px;margin-bottom:10px}
    #decisions .ll-decision-panel{padding:15px;min-width:0}#decisions .ll-decision-panel-title{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px}
    #decisions .ll-decision-panel-title h2,#decisions .ll-decision-register-head h2{font-size:15px;margin:4px 0 0;color:#f1f4fa}
    #decisions .ll-decision-dot{font-size:10px;color:#55c89b}#decisions .ll-decision-count-pill{font-size:9px;color:#f4a1b6;border:1px solid #71374e;background:#351b2d;padding:5px 8px;border-radius:20px}
    #decisions .ll-decision-chart-row{display:flex;align-items:center;justify-content:center;gap:20px;min-height:155px}
    #decisions .ll-decision-donut{width:136px;height:136px;border-radius:50%;display:grid;place-items:center;position:relative;flex:none}
    #decisions .ll-decision-donut:before{content:"";position:absolute;inset:18px;background:#0c192a;border-radius:50%;border:1px solid #26364b}
    #decisions .ll-decision-donut>div{z-index:1;display:grid;text-align:center;gap:2px}#decisions .ll-decision-donut strong{font-size:25px;color:#fff}#decisions .ll-decision-donut small{font-size:10px;color:#9aaac0}
    #decisions .ll-decision-legend{display:grid;gap:9px;flex:1;min-width:95px}#decisions .ll-decision-legend div{display:grid;grid-template-columns:8px 1fr auto;gap:7px;align-items:center;font-size:10px;color:#b8c3d3}#decisions .ll-decision-legend i{width:7px;height:7px;border-radius:50%}#decisions .ll-decision-legend b{color:#fff;font-size:10px}
    #decisions .ll-decision-text-link{display:inline-flex;gap:8px;color:#e35b7e;text-decoration:none;font-size:10px;margin-top:12px;font-weight:700}#decisions .ll-decision-text-link span{font-size:14px;line-height:10px}
    #decisions .ll-decision-queue{display:grid;gap:0;min-height:155px}#decisions .ll-decision-queue-row{display:grid;grid-template-columns:25px 1fr auto;gap:8px;align-items:center;padding:9px 0;border-bottom:1px solid #1d2a3d}
    #decisions .ll-decision-queue-no{font-size:10px;color:#8292aa}#decisions .ll-decision-queue-row div{display:grid;gap:3px;min-width:0}#decisions .ll-decision-queue-row b{font-size:10px;color:#e5ebf4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#decisions .ll-decision-queue-row small{font-size:9px;color:#8798af}#decisions .ll-decision-queue-row em{font-size:9px;color:#f0a35d;font-style:normal;background:#573b2a55;padding:4px 7px;border-radius:5px}
    #decisions .ll-decision-shield,#decisions .ll-decision-action-icon{color:#ec6485;font-size:22px}
    #decisions .ll-decision-gate{display:grid;grid-template-columns:100px 1fr 20px;gap:9px;align-items:center;margin:18px 0;font-size:10px;color:#bdc8d7}#decisions .ll-decision-gate>div{height:5px;border-radius:9px;background:#26364b;overflow:hidden}#decisions .ll-decision-gate i{display:block;height:100%;background:linear-gradient(90deg,#c53e65,#e66d8b);border-radius:9px;width:0}#decisions .ll-decision-gate b{text-align:right;color:#fff}
    #decisions .ll-decision-lower-grid{display:grid;grid-template-columns:1.15fr 1fr;gap:10px;margin-bottom:10px}
    #decisions .ll-decision-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}#decisions .ll-decision-form .wide{grid-column:1/-1}#decisions .ll-decision-form label{display:grid;gap:5px;color:#aebbd0;font-size:10px}#decisions .ll-decision-form input,#decisions .ll-decision-form textarea,#decisions .ll-decision-filters input,#decisions .ll-decision-filters select{width:100%;background:#091526;color:#edf2fa;border:1px solid #2b3b52;border-radius:7px;padding:9px;font:inherit;font-size:11px;min-width:0}#decisions .ll-decision-form textarea{resize:vertical}
    #decisions .ll-decision-form-action{display:flex;align-items:end}#decisions .ll-decision-form-action button{width:100%;background:#a93659;border-color:#d65378;color:#fff}#decisions .ll-decision-footnote{font-size:10px;line-height:1.6;color:#8fa0b7;margin:12px 0 0}
    #decisions .ll-decision-lifecycle{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:105px}#decisions .ll-decision-lifecycle>span{width:27px;height:27px;display:grid;place-items:center;border-radius:50%;background:#48243a;color:#f07b98;font-size:9px;flex:none}#decisions .ll-decision-lifecycle div{display:grid;gap:4px}#decisions .ll-decision-lifecycle b{font-size:10px;color:#e9eef6}#decisions .ll-decision-lifecycle small{font-size:8px;color:#8d9db3}#decisions .ll-decision-lifecycle i{font-style:normal;color:#d75a7b}
    #decisions .ll-decision-register-head{display:flex;justify-content:space-between;gap:15px;align-items:end;margin-bottom:14px}#decisions .ll-decision-register-head p{font-size:10px;color:#8fa0b7;margin:5px 0 0}#decisions .ll-decision-filters{display:flex;gap:8px;min-width:min(420px,50%)}
    #decisions .ll-decision-record{background:#0b1829;border:1px solid #26364c;border-radius:9px;padding:14px;margin:9px 0}#decisions .ll-decision-record h3{font-size:14px;color:#f1f4fa;margin:4px 0 0}#decisions .ll-decision-ref{font-size:9px;letter-spacing:1px;color:#d76583}#decisions .ll-decision-meta{display:flex;gap:8px 18px;flex-wrap:wrap;font-size:10px;color:#8fa0b7}#decisions .ll-decision-status{border-radius:20px;padding:5px 9px;font-size:9px}#decisions .ll-decision-status.status-pending{background:#543a26;color:#ffc47d}#decisions .ll-decision-status.status-approved{background:#51243a;color:#ffb4c7}#decisions .ll-decision-status.status-rejected{background:#542e39;color:#ffd1d8}#decisions .ll-decision-status.status-implemented{background:#174b3d;color:#b9f2d9}#decisions .ll-decision-status.status-withdrawn{background:#343e50;color:#d0d9e7}
    #decisions .ll-decision-actions{padding-top:10px}#decisions .ll-ops-btn{background:#a93659;border-color:#d65378;color:#fff}#decisions .ll-ops-btn.secondary{background:#17263a;border-color:#34465e;color:#dce5f1}#decisions .ll-ops-muted{color:#91a1b7!important;font-size:11px}#decisions .ll-ops-message{margin:8px 0}
    @media(max-width:1050px){#decisions .ll-decision-stats{grid-template-columns:repeat(3,1fr)}#decisions .ll-decision-dashboard-grid{grid-template-columns:1fr 1fr}#decisions .ll-decision-gates-panel{grid-column:1/-1}}
    @media(max-width:700px){#decisions{padding:10px}#decisions .ll-decision-hero{align-items:flex-start;flex-direction:column}#decisions .ll-decision-stats{grid-template-columns:repeat(2,1fr)}#decisions .ll-decision-dashboard-grid,#decisions .ll-decision-lower-grid{grid-template-columns:1fr}#decisions .ll-decision-gates-panel{grid-column:auto}#decisions .ll-decision-register-head{display:grid}#decisions .ll-decision-filters{min-width:0;display:grid;grid-template-columns:1fr}#decisions .ll-decision-form{grid-template-columns:1fr}#decisions .ll-decision-form .wide{grid-column:auto}#decisions .ll-decision-lifecycle{flex-wrap:wrap;justify-content:flex-start}#decisions .ll-decision-chart-row{justify-content:flex-start;gap:12px}}
  `;
  document.head.appendChild(style);
}

function renumberCommitteeNavigation(){const nav=document.getElementById('mainNavigation');if(!nav)return;let n=0;nav.querySelectorAll('button[data-section]').forEach(button=>{n++;const icon=button.querySelector('.nav-icon');if(icon)icon.textContent=String(n).padStart(2,'0');});}


/* CERTIFICATES & RESOLUTIONS — appreciation certificate workspace */
function certificateDate(value) {
  return value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Date not recorded';
}

function certificateKindLabel(type) {
  return ({ partnership: 'Partnership Appreciation', recognition: 'Appreciation', service: 'Service Appreciation', leadership: 'Leadership Appreciation', honorary: 'Honorary Appreciation', training: 'Training Recognition', other: 'Special Appreciation' })[type] || 'Certificate of Appreciation';
}

function certificateRecipientDisplay(value) {
  const name = String(value || '').trim();
  return !name || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(name) || name.includes('@') ? 'Recipient name required' : name;
}

function certificateMarkup(record) {
  const recipient = escapeHTML(certificateRecipientDisplay(record.recipient_name));
  const title = escapeHTML(record.certificate_title || 'Certificate of Appreciation');
  const reference = escapeHTML(record.certificate_reference || 'Reference unavailable');
  const typeLabel = escapeHTML(certificateKindLabel(record.certificate_type));
  const date = escapeHTML(certificateDate(record.issued_at));
  const logoUrl = escapeHTML(new URL('/learnloop-icon.png.png', window.location.origin).href);
  const revoked = record.status === 'revoked';
  return `<article class="ll-award-certificate ${revoked ? 'is-revoked' : ''}">
    <div class="ll-award-inner">
      <header class="ll-award-header"><img class="ll-award-logo" src="${logoUrl}" alt="LearnLoop Rwanda logo"><div class="ll-award-brand">LEARNLOOP <span>RWANDA</span><small>LEARN • SHARE • GROW</small></div></header>
      <div class="ll-award-rule"><i></i><b>✦</b><i></i></div>
      <div class="ll-award-kicker">${typeLabel}</div>
      <h1>CERTIFICATE OF APPRECIATION</h1>
      <p class="ll-award-presented">THIS CERTIFICATE IS PROUDLY PRESENTED TO</p>
      <div class="ll-award-recipient">${recipient}</div>
      <div class="ll-award-gold-line"></div>
      <p class="ll-award-message">With sincere gratitude, LearnLoop Rwanda recognises and celebrates your valuable contribution, generosity, dedication and commitment.</p>
      <p class="ll-award-message ll-award-message-secondary">Your support strengthens our shared mission of making knowledge accessible, connecting communities and creating opportunities to learn, share and grow. We deeply appreciate the positive difference you have made and thank you for being part of the LearnLoop Rwanda journey.</p>
      <div class="ll-award-title">${title}</div>
      <div class="ll-award-footer">
        <div class="ll-award-sign"><div class="ll-award-signature">E. Mfitumukiza</div><span></span><b>Platform Administrator</b><small>Illustrative sample · not an authorised signature</small></div>
        <div class="ll-award-seal"><strong>LL</strong><small>WITH GRATITUDE</small></div>
        <div class="ll-award-sign"><div class="ll-award-signature">M. Nahimana</div><span></span><b>Academic Coordinator</b><small>Illustrative sample · not an authorised signature</small></div>
      </div>
      <div class="ll-award-bottom"><span>ISSUED ${date.toUpperCase()}</span><span>${reference}</span><span>KNOWLEDGE IS BETTER WHEN IT IS SERVED</span></div>
      <div class="ll-award-qr"><div class="ll-award-qr-pattern" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><b>QR VERIFICATION</b><small>Future secure verification</small></div>
      ${revoked ? '<div class="ll-award-revoked">REVOKED — NOT VALID</div>' : ''}
    </div>
  </article>`;
}

function printCommitteeCertificate(record) {
  const printWindow = window.open('', '_blank', 'width=1200,height=850');
  if (!printWindow) {
    alert('The certificate print window was blocked. Allow pop-ups for this site, then try again.');
    return;
  }
  const markup = certificateMarkup(record);
  printWindow.document.open();
  printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHTML(record.certificate_reference || 'LearnLoop Certificate')}</title><style>
    @page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;font-family:Georgia,'Times New Roman',serif;color:#f8edc8}.ll-award-certificate{width:100%;height:190mm;max-height:190mm;padding:9mm;background:#08152b;position:relative;overflow:hidden;print-color-adjust:exact;-webkit-print-color-adjust:exact}.ll-award-inner{height:100%;border:3px solid #c9a85b;outline:1px solid #7e612c;outline-offset:-7px;padding:10mm 16mm 8mm;text-align:center;position:relative;background:radial-gradient(ellipse at center,#182b48,#08152b 72%)}.ll-award-header{display:flex;align-items:center;justify-content:center;gap:5mm}.ll-award-logo{width:18mm;height:18mm;object-fit:contain;border-radius:50%;background:#fff;padding:1mm}.ll-award-brand{font:700 17pt Arial,sans-serif;letter-spacing:5px;color:#f5e5b6;text-align:left}.ll-award-brand span{color:#d6b66a}.ll-award-brand small{display:block;font:7pt Arial,sans-serif;letter-spacing:3px;color:#d7bd7b;margin-top:2mm}.ll-award-rule{display:flex;align-items:center;justify-content:center;gap:12px;color:#d7b768;margin:4mm auto}.ll-award-rule i{width:24mm;border-top:1px solid #a88945}.ll-award-kicker{font:700 9pt Arial,sans-serif;letter-spacing:4px;color:#d7b768;margin-top:3mm}.ll-award-certificate h1{font-size:25pt;letter-spacing:3px;margin:3mm 0;color:#f4dfaa}.ll-award-presented{font:9pt Arial,sans-serif;letter-spacing:2px;color:#d7c99f;margin:4mm 0 2mm}.ll-award-recipient{font-size:29pt;font-weight:bold;color:#fff4d4;margin:2mm auto;max-width:80%;overflow-wrap:anywhere}.ll-award-gold-line{width:65mm;border-top:2px solid #c8a75a;margin:3mm auto}.ll-award-message{font-size:10.5pt;line-height:1.45;color:#e7dfc9;max-width:205mm;margin:3mm auto 1mm}.ll-award-message-secondary{font-size:9.5pt;color:#cfc5a9;max-width:210mm;margin:1mm auto 2mm}.ll-award-title{font:700 10pt Arial,sans-serif;letter-spacing:1px;color:#e4c77e}.ll-award-footer{display:flex;align-items:end;justify-content:space-between;margin:7mm auto 4mm;max-width:210mm}.ll-award-sign{width:65mm;display:grid;gap:2px;color:#f2e6c7}.ll-award-signature{font:italic 19pt 'Brush Script MT','Segoe Script',cursive;color:#e8d7aa;line-height:1.1;margin-bottom:1mm}.ll-award-sign span{border-top:1px solid #bda15c;margin-bottom:2mm}.ll-award-sign b{font:700 9pt Arial,sans-serif}.ll-award-sign small{font:8pt Arial,sans-serif;color:#c6b88f}.ll-award-seal{width:23mm;height:23mm;border:2px solid #d6b76b;border-radius:50%;display:grid;align-content:center;justify-items:center;color:#f3d98e;box-shadow:0 0 0 3px #5e4b28,0 0 0 5px #c5a45b}.ll-award-seal strong{font:700 17pt Georgia}.ll-award-seal small{font:5pt Arial;letter-spacing:1px}.ll-award-bottom{display:flex;justify-content:space-between;border-top:1px solid #6d5a32;padding-top:3mm;font:7pt Arial,sans-serif;letter-spacing:1px;color:#d2bd83}.ll-award-qr{position:absolute;right:12mm;top:12mm;width:25mm;display:grid;justify-items:center;gap:1mm;color:#dfca91;font:6pt Arial,sans-serif;text-align:center}.ll-award-qr-pattern{width:17mm;height:17mm;border:2px solid #e5d8b4;background:repeating-conic-gradient(#e5d8b4 0 25%,#14223a 0 50%) 0/4mm 4mm;position:relative}.ll-award-qr-pattern i{position:absolute;width:5mm;height:5mm;background:#e5d8b4;border:1mm solid #14223a;outline:1px solid #e5d8b4}.ll-award-qr-pattern i:nth-child(1){top:1mm;left:1mm}.ll-award-qr-pattern i:nth-child(2){top:1mm;right:1mm}.ll-award-qr-pattern i:nth-child(3){bottom:1mm;left:1mm}.ll-award-qr-pattern i:nth-child(4){top:2mm;left:2mm;width:3mm;height:3mm;background:#14223a}.ll-award-qr-pattern i:nth-child(5){top:2mm;right:2mm;width:3mm;height:3mm;background:#14223a}.ll-award-qr-pattern i:nth-child(6){bottom:2mm;left:2mm;width:3mm;height:3mm;background:#14223a}.ll-award-qr-pattern i:nth-child(n+7){display:none}.ll-award-revoked{position:absolute;inset:45% 0 auto;transform:rotate(-12deg);background:#8b1e2d;color:#fff;padding:4mm;font:bold 24pt Arial,sans-serif;letter-spacing:4px}.is-revoked{filter:grayscale(.45)}
    @media screen{body{padding:16px;background:#e9edf4}.ll-award-certificate{max-width:1100px;margin:auto;box-shadow:0 8px 35px #0004}}
  </style></head><body>${markup}<script>window.onload=()=>setTimeout(()=>window.print(),350);<\/script></body></html>`);
  printWindow.document.close();
}

function openCommitteeCertificate(record) {
  document.getElementById('llCertViewDialog')?.remove();
  const modal = document.createElement('div');
  modal.id = 'llCertViewDialog';
  modal.className = 'll-cert-dialog-backdrop ll-cert-view-backdrop';
  modal.innerHTML = `<section class="ll-cert-view-dialog" role="dialog" aria-modal="true" aria-label="Certificate preview">
    <div class="ll-cert-view-toolbar"><div><b>Certificate preview</b><small>${escapeHTML(record.certificate_reference)}</small></div><div class="ll-cert-view-actions"><button type="button" class="ll-cert-outline" data-cert-copy>Copy reference</button><button type="button" class="ll-cert-outline" data-cert-print>Print</button><button type="button" class="ll-cert-primary" data-cert-pdf>Save as PDF</button><button type="button" class="ll-cert-text-button" data-cert-close>Close ✕</button></div></div>
    <div class="ll-cert-preview-stage">${certificateMarkup(record)}</div>
    <p class="ll-cert-preview-note">The QR area is a reserved design element. Online verification is not active yet. “Save as PDF” opens your browser print dialog; choose “Save as PDF”.</p>
    ${record.status === 'revoked' ? '<p class="ll-cert-revoked-note">This certificate is revoked and is not valid for recognition.</p>' : ''}
  </section>`;
  document.body.appendChild(modal);
  const close=()=>modal.remove();
  modal.querySelector('[data-cert-close]').onclick=close;
  modal.addEventListener('click',e=>{if(e.target===modal)close();});
  modal.querySelector('[data-cert-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(record.certificate_reference||'');modal.querySelector('[data-cert-copy]').textContent='Copied';}catch(error){alert('Copy was unavailable in this browser. Reference: '+(record.certificate_reference||''));}};
  modal.querySelector('[data-cert-print]').onclick=()=>printCommitteeCertificate(record);
  modal.querySelector('[data-cert-pdf]').onclick=()=>printCommitteeCertificate(record);
  document.addEventListener('keydown',function esc(e){if(e.key==='Escape'&&document.getElementById('llCertViewDialog')===modal){close();document.removeEventListener('keydown',esc);}});
}

async function installCertificatesWorkspace() {
  const section = document.getElementById('certificates');
  if (!section) return;
  try {
    await llOpsAccess();
    section.innerHTML = `
      <div class="ll-cert-shell">
        <header class="ll-cert-topbar"><div class="ll-cert-workspace-chip">✥ &nbsp; LL Committee Workspace</div><div class="ll-cert-user-chip"><span class="ll-cert-user-dot">LL</span><span>Committee Workspace<br><small>Authorised access</small></span></div></header>
        <div class="ll-cert-heading"><div class="ll-cert-heading-icon">✦</div><div><h1>Certificates &amp; Recognition</h1><p>Thank people and recognise organisations that support LearnLoop Rwanda</p></div><div class="ll-cert-heading-actions"><button type="button" class="ll-cert-primary" id="llCertIssue">✦ &nbsp; Issue Appreciation Certificate</button><button type="button" class="ll-cert-outline" id="llCertIssuePartner">♧ &nbsp; Thank a Partner</button><button type="button" class="ll-cert-outline" id="llCertNewResolution">⚒ &nbsp; New Resolution</button></div></div>
        <div id="llCertMessage" class="ll-cert-message" aria-live="polite"></div>
        <div class="ll-cert-kpis">
          <article class="ll-cert-kpi blue"><span>✦</span><div><strong id="llCertIssued">—</strong><b>Certificates Issued</b><small>Live committee certificate records</small></div></article>
          <article class="ll-cert-kpi purple"><span>⚒</span><div><strong id="llCertResolutionTotal">0</strong><b>Resolutions</b><small>Accessible committee records</small></div></article>
          <article class="ll-cert-kpi green"><span>✓</span><div><strong id="llCertApproved">0</strong><b>Approved Resolutions</b><small>Authorised decisions</small></div></article>
          <article class="ll-cert-kpi amber"><span>★</span><div><strong id="llCertPending">0</strong><b>Pending Review</b><small>Awaiting committee action</small></div></article>
        </div>
        <div class="ll-cert-main-grid">
          <section class="ll-cert-panel ll-cert-recent"><div class="ll-cert-panel-head"><h2>✦ &nbsp; Appreciation Certificate Register</h2><span class="ll-cert-link-muted">View saved certificates</span></div><div class="ll-cert-table-wrap"><table><thead><tr><th>#</th><th>Certificate No.</th><th>Recipient</th><th>Recognition</th><th>Issue Date</th><th>Status</th><th>Actions</th></tr></thead><tbody id="llCertRows"><tr><td colspan="7" class="ll-cert-empty">Loading committee certificate records…</td></tr></tbody></table></div></section>
          <section class="ll-cert-panel ll-cert-latest"><div class="ll-cert-panel-head"><h2>⚒ &nbsp; Latest Resolutions</h2><button type="button" class="ll-cert-text-button" id="llCertViewResolutions">View all →</button></div><div id="llCertLatestList" class="ll-cert-latest-list"><p class="ll-cert-empty">Loading resolutions…</p></div></section>
          <section class="ll-cert-panel ll-cert-management"><div class="ll-cert-panel-head"><h2>★ &nbsp; Recognition Management</h2></div><div class="ll-cert-management-body"><div class="ll-cert-cap-icon">✦</div><div><p>Issue formal certificates of appreciation to individuals, committee contributors and partner organisations.</p><ul><li>Thank volunteers, members and leaders</li><li>Recognise partner organisations and institutions</li><li>View the saved certificate before printing</li><li>Print or save a landscape PDF</li><li>Track issued and revoked certificates</li></ul><small class="ll-cert-note">Issuance and revocation remain restricted to the LearnLoop Host.</small></div></div><p class="ll-cert-note">Partner appreciation certificates issued: <strong id="llCertPartnerCount">0</strong></p><button type="button" class="ll-cert-primary ll-cert-wide" id="llCertManage">Open certificate register →</button><button type="button" class="ll-cert-outline ll-cert-wide" id="llCertPartnerQuick">Issue partner appreciation →</button></section>
          <section class="ll-cert-panel ll-cert-create"><div class="ll-cert-panel-head"><h2>⚒ &nbsp; Create a Resolution</h2></div><p>Record a new committee resolution using the official governance register.</p><div class="ll-cert-create-steps"><span>1</span> Open decision register</div><div class="ll-cert-create-steps"><span>2</span> Submit proposal and supporting details</div><div class="ll-cert-create-steps"><span>3</span> Follow review and implementation status</div><button type="button" class="ll-cert-primary ll-cert-wide" id="llCertCreateResolution">⚒ &nbsp; Submit Resolution</button></section>
          <section class="ll-cert-panel ll-cert-stats"><div class="ll-cert-panel-head"><h2>▥ &nbsp; Certificates &amp; Resolutions Stats</h2></div><div class="ll-cert-stats-body"><div class="ll-cert-donut" id="llCertDonut"><div><strong id="llCertDonutTotal">0</strong><small>Resolutions</small></div></div><div class="ll-cert-legend"><div><i class="blue"></i><span>Certificates</span><b id="llCertLegendCertificates">0</b></div><div><i class="purple"></i><span>Resolutions</span><b id="llCertLegendTotal">0</b></div><div><i class="green"></i><span>Approved</span><b id="llCertLegendApproved">0</b></div><div><i class="amber"></i><span>Pending</span><b id="llCertLegendPending">0</b></div></div></div></section>
        </div>
      </div>`;
    installCertificatesWorkspaceStyles();
    installCertificateAwardStyles();
    const showMessage = msg => { const el=document.getElementById('llCertMessage'); if(el) el.textContent=msg; };
    const goDecisions = () => { const nav=document.querySelector('[data-section="decisions"]'); if(nav) nav.click(); else document.getElementById('decisions')?.scrollIntoView({behavior:'smooth'}); };
    document.getElementById('llCertNewResolution').onclick=goDecisions;
    document.getElementById('llCertCreateResolution').onclick=goDecisions;
    document.getElementById('llCertViewResolutions').onclick=goDecisions;
    const issueButton=document.getElementById('llCertIssue');
    if(!llOpsState.host){issueButton.disabled=true;issueButton.title='Only the LearnLoop host can issue committee certificates';issueButton.style.opacity='.55';}
    const openIssue=(partnerMode=false)=>{
      if(!llOpsState.host){showMessage('Only the LearnLoop host can issue committee certificates.');return;}
      document.getElementById('llCertIssueDialog')?.remove();
      const dialog=document.createElement('div');dialog.id='llCertIssueDialog';dialog.className='ll-cert-dialog-backdrop';
      dialog.innerHTML=`<section class="ll-cert-dialog" role="dialog" aria-modal="true" aria-labelledby="llCertIssueTitle"><div class="ll-cert-panel-head"><h2 id="llCertIssueTitle">Issue Certificate of Appreciation</h2><button type="button" class="ll-cert-text-button" id="llCertCloseDialog">Close ✕</button></div><form id="llCertIssueForm" class="ll-cert-issue-form">
        <label>Who are we thanking?<select name="recipient_kind"><option value="person">An individual</option><option value="partnership">A partner organisation / institution</option></select></label>
        <label>Recipient full name / organisation<input name="recipient_name" required maxlength="180" autocomplete="name" placeholder="Enter a person's name or organisation name"><small>Enter a display name, not an email address.</small></label>
        <label>Recipient account UUID <small>(optional — individuals only)</small><input name="recipient_user_id" placeholder="Leave blank if no account is linked"></label>
        <label>Certificate title<input name="certificate_title" required maxlength="180" value="Certificate of Appreciation" placeholder="Certificate of Appreciation"></label>
        <label>Recognition category<select name="certificate_type"><option value="recognition">General appreciation</option><option value="partnership">Partnership appreciation</option><option value="service">Committee service</option><option value="leadership">Leadership appreciation</option><option value="honorary">Honorary appreciation</option><option value="other">Other appreciation</option></select></label>
        <div class="ll-cert-dialog-actions"><button type="button" class="ll-cert-outline" id="llCertCancelIssue">Cancel</button><button type="submit" class="ll-cert-primary">Issue certificate</button></div>
        <p class="ll-cert-dialog-hint">A unique reference and issue date will be saved. The certificate thanks the recipient; it is not an academic qualification. QR space is reserved for a future secure verification service.</p></form></section>`;
      document.body.appendChild(dialog);
      const close=()=>dialog.remove();dialog.querySelector('#llCertCloseDialog').onclick=close;dialog.querySelector('#llCertCancelIssue').onclick=close;dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
      const kind=dialog.querySelector('[name="recipient_kind"]'), type=dialog.querySelector('[name="certificate_type"]'), account=dialog.querySelector('[name="recipient_user_id"]');
      if(partnerMode){kind.value="partnership";type.value="partnership";account.disabled=true;}
      kind.addEventListener('change',()=>{if(kind.value==='partnership'){type.value='partnership';account.value='';account.disabled=true;}else{account.disabled=false;if(type.value==='partnership')type.value='recognition';}});
      dialog.querySelector('form').onsubmit=async e=>{
        e.preventDefault();const form=e.currentTarget;const submit=form.querySelector('[type="submit"]');submit.disabled=true;submit.textContent='Issuing…';
        const v=Object.fromEntries(new FormData(form));
        const recipientName=String(v.recipient_name||'').trim();
        if(!recipientName || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientName) || recipientName.includes('@')){
          const nameField=form.querySelector('[name="recipient_name"]');
          nameField.setCustomValidity('Enter the recipient’s full name or organisation name, not an email address.');
          nameField.reportValidity();nameField.addEventListener('input',()=>nameField.setCustomValidity(''),{once:true});
          submit.disabled=false;submit.textContent='Issue certificate';return;
        }
        const reference=`LL-CERT-${new Date().getFullYear()}-${crypto.randomUUID().replace(/-/g,'').slice(0,8).toUpperCase()}`;
        const record={recipient_name:recipientName,recipient_user_id:v.recipient_kind==='person'?(v.recipient_user_id.trim()||null):null,certificate_title:v.certificate_title.trim(),certificate_type:v.recipient_kind==='partnership'?'partnership':v.certificate_type,certificate_reference:reference,issued_by:llOpsState.user.id,status:'issued'};
        const {error}=await supabase.from('committee_v2_certificates').insert(record);
        if(error){showMessage('Certificate was not issued: '+error.message);submit.disabled=false;submit.textContent='Issue certificate';return;}
        close();showMessage(`Certificate ${reference} was issued successfully.`);await refreshCommitteeCertificates();
      };
      dialog.querySelector('input[name="recipient_name"]').focus();
    };
    issueButton.onclick=()=>openIssue(false);
    document.getElementById('llCertIssuePartner').onclick=()=>openIssue(true);
    document.getElementById('llCertPartnerQuick').onclick=()=>openIssue(true);
    document.getElementById('llCertManage').onclick=()=>document.getElementById('llCertRows')?.scrollIntoView({behavior:'smooth',block:'center'});
    await refreshCommitteeCertificates();
    const {data,error}=await supabase.from('committee_v2_decisions').select('id,title,status,proposed_at,created_at,decided_at,implementation_due').order('created_at',{ascending:false});
    if(error) throw error;
    const rows=data||[], count=status=>rows.filter(r=>r.status===status).length;
    const approved=count('approved'), pending=count('pending');
    document.getElementById('llCertResolutionTotal').textContent=rows.length;
    document.getElementById('llCertApproved').textContent=approved;
    document.getElementById('llCertPending').textContent=pending;
    document.getElementById('llCertDonutTotal').textContent=rows.length;
    document.getElementById('llCertLegendTotal').textContent=rows.length;
    document.getElementById('llCertLegendApproved').textContent=approved;
    document.getElementById('llCertLegendPending').textContent=pending;
    const total=rows.length, implemented=count('implemented'), rejected=count('rejected'), withdrawn=count('withdrawn');
    const colors={approved:'#16b981',pending:'#f5ad32',implemented:'#3878ff',rejected:'#e35d75',withdrawn:'#64748b'};
    let a=0;const segments=[['approved',approved],['pending',pending],['implemented',implemented],['rejected',rejected],['withdrawn',withdrawn]].map(([k,n])=>{const from=a;a+=total?n/total*360:0;return `${colors[k]} ${from}deg ${a}deg`;});
    document.getElementById('llCertDonut').style.background=total?`conic-gradient(${segments.join(',')})`:'conic-gradient(#27334f 0deg 360deg)';
    const label=s=>({approved:'Approved',pending:'Pending',implemented:'Implemented',rejected:'Rejected',withdrawn:'Withdrawn'}[s]||s||'Pending');
    const date=v=>v?new Date(v).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'Date not recorded';
    document.getElementById('llCertLatestList').innerHTML=rows.slice(0,5).map(r=>`<article class="ll-cert-resolution-row"><div><small>${escapeHTML(String(r.id).slice(0,8).toUpperCase())}</small><b>${escapeHTML(r.title||'Untitled resolution')}</b><span>${escapeHTML(date(r.decided_at||r.proposed_at||r.created_at))}</span></div><em class="${escapeHTML(r.status||'pending')}">${escapeHTML(label(r.status))}</em></article>`).join('')||'<p class="ll-cert-empty">No resolutions have been recorded yet.</p>';
  } catch (error) {
    console.error('Certificates and resolutions workspace failed:',error);
    const msg=document.getElementById('llCertMessage'); if(msg)msg.textContent='Could not load resolution records: '+error.message;
    const list=document.getElementById('llCertLatestList');if(list)list.innerHTML='<p class="ll-cert-empty">Resolution records could not be loaded.</p>';
  }
}

async function refreshCommitteeCertificates(){
  const {data,error}=await supabase.from('committee_v2_certificates').select('id,recipient_name,certificate_title,certificate_type,certificate_reference,issued_at,status,issued_by,recipient_user_id').order('issued_at',{ascending:false}).limit(100);
  if(error)throw error;
  const rows=data||[];const count=document.getElementById('llCertIssued');if(count)count.textContent=rows.length;
  const partnerCount=rows.filter(r=>r.certificate_type==='partnership').length;
  const partnerMetric=document.getElementById('llCertPartnerCount');if(partnerMetric)partnerMetric.textContent=partnerCount;
  const legend=document.getElementById('llCertLegendCertificates');if(legend)legend.textContent=rows.length;
  const body=document.getElementById('llCertRows');if(!body)return;
  const fmt=v=>v?new Date(v).toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'}):'—';
  body.innerHTML=rows.slice(0,100).map((r,i)=>`<tr><td>${i+1}</td><td><strong>${escapeHTML(r.certificate_reference)}</strong></td><td>${escapeHTML(certificateRecipientDisplay(r.recipient_name))}</td><td><strong>${escapeHTML(r.certificate_title||'Certificate of Appreciation')}</strong><small class="ll-cert-type-note">${escapeHTML(certificateKindLabel(r.certificate_type))}</small></td><td>${escapeHTML(fmt(r.issued_at))}</td><td><span class="ll-cert-status ${r.status==='issued'?'issued':'revoked'}">${escapeHTML(r.status)}</span></td><td><button type="button" class="ll-cert-row-action" data-cert-view="${escapeHTML(r.id)}">View</button>${llOpsState.host&&String(r.recipient_name||'').includes('@')?` <button type="button" class="ll-cert-row-action" data-cert-fix-name="${escapeHTML(r.id)}">Fix name</button>`:''}${llOpsState.host&&r.status==='issued'?` <button type="button" class="ll-cert-row-action revoke" data-cert-revoke="${escapeHTML(r.id)}">Revoke</button>`:''}</td></tr>`).join('')||'<tr><td colspan="7" class="ll-cert-empty">No committee appreciation certificates have been issued yet.</td></tr>';
  body.onclick=async event=>{
    const view=event.target.closest('[data-cert-view]');
    if(view){const record=rows.find(r=>r.id===view.dataset.certView);if(record)openCommitteeCertificate(record);return;}
    const fixName=event.target.closest('[data-cert-fix-name]');
    if(fixName){
      if(!llOpsState.host){showStatus('Only the LearnLoop Host can correct certificate recipient names.','error');return;}
      const record=rows.find(r=>r.id===fixName.dataset.certFixName);if(!record)return;
      const correctedName=window.prompt('Enter the recipient’s full name or organisation name (not an email address):', '');
      if(correctedName===null)return;
      const cleanName=correctedName.trim();
      if(!cleanName||cleanName.includes('@')){alert('Please enter a valid full name or organisation name, not an email address.');return;}
      fixName.disabled=true;
      const {error}=await supabase.from('committee_v2_certificates').update({recipient_name:cleanName}).eq('id',record.id);
      if(error){showStatus('Recipient name could not be corrected: '+error.message,'error');fixName.disabled=false;return;}
      showStatus('Certificate recipient name corrected.','success');await refreshCommitteeCertificates();return;
    }
    const revoke=event.target.closest('[data-cert-revoke]');
    if(revoke){
      if(!llOpsState.host){showStatus('Only the LearnLoop Host can revoke certificates.','error');return;}
      const record=rows.find(r=>r.id===revoke.dataset.certRevoke);if(!record)return;
      if(!window.confirm(`Revoke certificate ${record.certificate_reference} for ${record.recipient_name}?`))return;
      revoke.disabled=true;
      const {error}=await supabase.from('committee_v2_certificates').update({status:'revoked'}).eq('id',record.id);
      if(error){showStatus('Certificate could not be revoked: '+error.message,'error');revoke.disabled=false;return;}
      showStatus('Certificate revoked. The saved preview will display a revoked warning.','success');
      await refreshCommitteeCertificates();
    }
  };
}

function installCertificateAwardStyles(){
 if(document.getElementById('ll-award-styles'))return;
 const style=document.createElement('style');style.id='ll-award-styles';style.textContent=`
 .ll-cert-type-note{display:block;color:#aab8dc;font-size:9px;margin-top:4px}.ll-cert-row-action{border:1px solid #8065d8;border-radius:7px;padding:7px 10px;background:#30245d;color:#f6edff;font-weight:800;cursor:pointer;font-size:10px}.ll-cert-row-action.revoke{background:#57252d;border-color:#a24c59;color:#ffe1e4}
 .ll-cert-dialog-backdrop{position:fixed;inset:0;z-index:99999;background:#030817d9;display:grid;place-items:center;padding:18px;overflow:auto}.ll-cert-dialog{width:min(620px,100%);background:#101b38;border:1px solid #6d5ab0;border-radius:16px;padding:20px;color:#f4f6ff;box-shadow:0 25px 80px #0009}.ll-cert-issue-form{display:grid;gap:13px}.ll-cert-issue-form label{display:grid;gap:6px;font-size:12px;font-weight:700;color:#dfe5ff}.ll-cert-issue-form input,.ll-cert-issue-form select{width:100%;padding:11px 12px;border-radius:8px;border:1px solid #40517c;background:#09142c;color:#fff}.ll-cert-dialog-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:5px}.ll-cert-dialog-hint{font-size:11px;line-height:1.6;color:#aab8dc;margin:0}.ll-cert-view-dialog{width:min(1240px,100%);max-height:96vh;overflow:auto;background:#0a1227;border:1px solid #66549c;border-radius:15px;padding:16px;color:#fff}.ll-cert-view-toolbar{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:12px}.ll-cert-view-toolbar>div:first-child{display:grid;gap:4px}.ll-cert-view-toolbar small,.ll-cert-preview-note{font-size:11px;color:#b7c3e3}.ll-cert-view-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ll-cert-preview-stage{background:#e9edf4;padding:15px;border-radius:10px;overflow:auto}.ll-award-certificate{width:100%;aspect-ratio:1.414/1;min-height:490px;padding:13px;background:#08152b;color:#f8edc8;position:relative;overflow:hidden;box-shadow:0 10px 35px #0005;font-family:Georgia,'Times New Roman',serif}.ll-award-inner{height:100%;min-height:464px;border:3px solid #c9a85b;outline:1px solid #7e612c;outline-offset:-7px;padding:2.5% 7% 1.5%;text-align:center;position:relative;background:radial-gradient(ellipse at center,#182b48,#08152b 72%)}.ll-award-header{display:flex;align-items:center;justify-content:center;gap:14px}.ll-award-logo{width:clamp(54px,6vw,78px);height:clamp(54px,6vw,78px);object-fit:contain;border-radius:50%;background:#fff;padding:4px;box-shadow:0 0 0 2px #c9a85b}.ll-award-brand{font:700 clamp(13px,1.5vw,20px) Arial,sans-serif;letter-spacing:5px;color:#f5e5b6;text-align:left}.ll-award-brand span{color:#d6b66a}.ll-award-brand small{display:block;font:8px Arial,sans-serif;letter-spacing:3px;color:#d7bd7b;margin-top:5px}.ll-award-rule{display:flex;align-items:center;justify-content:center;gap:12px;color:#d7b768;margin:7px auto}.ll-award-rule i{width:75px;border-top:1px solid #a88945}.ll-award-kicker{font:700 10px Arial,sans-serif;letter-spacing:4px;color:#d7b768;margin-top:8px}.ll-award-certificate h1{font-size:clamp(21px,3vw,36px);letter-spacing:3px;margin:9px 0;color:#f4dfaa}.ll-award-presented{font:10px Arial,sans-serif;letter-spacing:2px;color:#d7c99f;margin:13px 0 4px}.ll-award-recipient{font-size:clamp(24px,3.4vw,42px);font-weight:bold;color:#fff4d4;margin:6px auto;max-width:80%;overflow-wrap:anywhere}.ll-award-gold-line{width:220px;border-top:2px solid #c8a75a;margin:9px auto}.ll-award-message{font-size:clamp(11px,1.05vw,14px);line-height:1.45;color:#e7dfc9;max-width:850px;margin:9px auto 3px}.ll-award-message-secondary{font-size:clamp(10px,.95vw,12px);line-height:1.45;color:#cfc5a9;max-width:900px;margin:3px auto 5px}.ll-award-title{font:700 12px Arial,sans-serif;letter-spacing:1px;color:#e4c77e}.ll-award-footer{display:flex;align-items:end;justify-content:space-between;margin:20px auto 12px;max-width:850px}.ll-award-sign{width:29%;display:grid;gap:3px;color:#f2e6c7}.ll-award-signature{font:italic 25px 'Brush Script MT','Segoe Script',cursive;color:#e8d7aa;line-height:1.1;margin-bottom:3px}.ll-award-sign span{border-top:1px solid #bda15c;margin-bottom:3px}.ll-award-sign b{font:700 11px Arial,sans-serif}.ll-award-sign small{font:9px Arial,sans-serif;color:#c6b88f}.ll-award-seal{width:66px;height:66px;border:2px solid #d6b76b;border-radius:50%;display:grid;align-content:center;justify-items:center;color:#f3d98e;box-shadow:0 0 0 3px #5e4b28,0 0 0 5px #c5a45b;flex:none}.ll-award-seal strong{font:700 23px Georgia}.ll-award-seal small{font:6px Arial;letter-spacing:1px}.ll-award-bottom{display:flex;justify-content:space-between;border-top:1px solid #6d5a32;padding-top:7px;font:8px Arial,sans-serif;letter-spacing:1px;color:#d2bd83}.ll-award-qr{position:absolute;right:2.5%;top:5%;width:90px;display:grid;justify-items:center;gap:4px;color:#dfca91;font:7px Arial,sans-serif;text-align:center}.ll-award-qr-pattern{width:52px;height:52px;border:2px solid #e5d8b4;background:repeating-conic-gradient(#e5d8b4 0 25%,#14223a 0 50%) 0/12px 12px;position:relative}.ll-award-qr-pattern i{position:absolute;width:16px;height:16px;background:#e5d8b4;border:3px solid #14223a;outline:1px solid #e5d8b4}.ll-award-qr-pattern i:nth-child(1){top:3px;left:3px}.ll-award-qr-pattern i:nth-child(2){top:3px;right:3px}.ll-award-qr-pattern i:nth-child(3){bottom:3px;left:3px}.ll-award-qr-pattern i:nth-child(4){top:6px;left:6px;width:10px;height:10px;background:#14223a}.ll-award-qr-pattern i:nth-child(5){top:6px;right:6px;width:10px;height:10px;background:#14223a}.ll-award-qr-pattern i:nth-child(6){bottom:6px;left:6px;width:10px;height:10px;background:#14223a}.ll-award-qr-pattern i:nth-child(n+7){display:none}.ll-award-revoked{position:absolute;inset:43% 0 auto;transform:rotate(-10deg);background:#8b1e2d;color:#fff;padding:10px;font:bold 25px Arial,sans-serif;letter-spacing:4px}.ll-award-certificate.is-revoked{filter:grayscale(.45)}.ll-cert-revoked-note{color:#ff9ca8;font-weight:800}.ll-cert-preview-note{margin:10px 2px 0;line-height:1.5}
 @media(max-width:760px){.ll-cert-view-toolbar{align-items:flex-start;flex-direction:column}.ll-award-certificate{min-width:720px}.ll-cert-preview-stage{overflow:auto}}
 `;document.head.appendChild(style);
}

function installCertificatesWorkspaceStyles(){
 if(document.getElementById('ll-cert-workspace-styles'))return;
 const style=document.createElement('style');style.id='ll-cert-workspace-styles';style.textContent=`
 #certificates{background:#050b1b!important;color:#f4f6ff!important;padding:0!important;border-radius:16px;min-height:85vh;overflow:hidden}
 .ll-cert-shell{background:radial-gradient(ellipse at 65% 0%,#17234a 0%,#080f25 42%,#050b1b 100%);padding:18px 20px 24px;min-height:85vh;color:#f4f6ff;font-family:inherit}
 .ll-cert-topbar{display:flex;justify-content:space-between;align-items:center;padding:0 4px 16px;border-bottom:1px solid #29365c}.ll-cert-workspace-chip{background:#172b68;border:1px solid #304b9a;border-radius:10px;padding:10px 16px;font-weight:800}.ll-cert-user-chip{display:flex;gap:10px;align-items:center;font-weight:700;font-size:12px}.ll-cert-user-chip small{color:#aeb9e0;font-weight:500}.ll-cert-user-dot{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#6042e9;font-weight:900}
 .ll-cert-heading{display:flex;align-items:center;gap:16px;padding:24px 2px 20px}.ll-cert-heading-icon{font-size:42px;color:#7654ff}.ll-cert-heading h1{font-size:clamp(23px,2.3vw,32px);margin:0 0 4px;color:#fff}.ll-cert-heading p{margin:0;color:#b9c5ee;font-size:13px}.ll-cert-heading-actions{margin-left:auto;display:flex;gap:12px}.ll-cert-primary,.ll-cert-outline{border:1px solid #6a4bff;border-radius:9px;padding:12px 16px;font-weight:800;color:#fff;cursor:pointer;background:linear-gradient(120deg,#6739f5,#4522d5);box-shadow:0 8px 24px #4828b944}.ll-cert-outline{background:#0b1530;border-color:#5a4b9c}.ll-cert-primary:hover,.ll-cert-outline:hover{filter:brightness(1.15)}.ll-cert-message{min-height:0;color:#f6c66b;font-size:12px;padding:0 2px}.ll-cert-message:not(:empty){padding:10px 12px;margin-bottom:12px;background:#372b19;border:1px solid #715526;border-radius:8px}
 .ll-cert-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:18px}.ll-cert-kpi{min-height:112px;border:1px solid #26365f;border-radius:12px;background:linear-gradient(145deg,#152346,#0d1730);padding:16px;display:flex;align-items:center;gap:14px;box-shadow:0 12px 30px #0002}.ll-cert-kpi>span{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font-size:27px;font-weight:900;background:#285ce8;color:white}.ll-cert-kpi.purple>span{background:#7040e9}.ll-cert-kpi.green>span{background:#0caa79}.ll-cert-kpi.amber>span{background:#e5a329}.ll-cert-kpi strong{display:block;font-size:29px;line-height:1.1}.ll-cert-kpi b{display:block;font-size:13px}.ll-cert-kpi small{display:block;color:#9eadd6;font-size:10px;margin-top:6px}
 .ll-cert-main-grid{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(280px,.9fr);gap:16px;align-items:start}.ll-cert-panel{background:linear-gradient(145deg,#101b38,#0a132a);border:1px solid #293b68;border-radius:12px;padding:13px;box-shadow:0 12px 30px #0002;min-width:0}.ll-cert-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 2px 12px;border-bottom:1px solid #26365b;margin-bottom:10px}.ll-cert-panel-head h2{font-size:16px;margin:0;color:#f5f6ff}.ll-cert-link-muted,.ll-cert-text-button{font-size:12px;color:#a47aff;font-weight:800}.ll-cert-text-button{background:none;border:0;cursor:pointer}.ll-cert-table-wrap{overflow:auto}.ll-cert-table-wrap table{width:100%;border-collapse:collapse;min-width:610px;font-size:11px}.ll-cert-table-wrap th{text-align:left;color:#dce3ff;background:#1b2850;padding:11px 9px}.ll-cert-table-wrap td{padding:13px 9px;border-bottom:1px solid #1d2b4a;color:#dce4ff}.ll-cert-empty{text-align:center!important;color:#a8b5d8!important;padding:25px 14px!important;line-height:1.6}
 .ll-cert-latest-list{display:grid;gap:0}.ll-cert-resolution-row{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:12px 4px;border-bottom:1px solid #263452}.ll-cert-resolution-row>div{display:grid;gap:4px;min-width:0}.ll-cert-resolution-row small{font-size:10px;color:#aab6dc}.ll-cert-resolution-row b{font-size:12px;line-height:1.35}.ll-cert-resolution-row span{font-size:10px;color:#aab6dc}.ll-cert-resolution-row em{font-size:10px;font-style:normal;border-radius:20px;padding:5px 9px;background:#34415d;white-space:nowrap}.ll-cert-resolution-row em.approved,.ll-cert-resolution-row em.implemented{background:#075e49;color:#a8ffe0}.ll-cert-resolution-row em.pending{background:#244a9d;color:#c8d8ff}.ll-cert-resolution-row em.rejected{background:#713b29;color:#ffd1a8}
 .ll-cert-management-body{display:grid;grid-template-columns:130px 1fr;gap:14px;align-items:center}.ll-cert-cap-icon{height:128px;border-radius:10px;background:linear-gradient(145deg,#24385e,#101a33);display:grid;place-items:center;font-size:62px;color:#bba2ff}.ll-cert-management-body p{font-size:12px;color:#cbd5f1;margin:0 0 8px}.ll-cert-management-body ul{padding-left:17px;margin:0;color:#e4e9fb;font-size:11px;line-height:1.9}.ll-cert-note{display:block;color:#aab7da;font-size:10px;margin-top:9px;line-height:1.5}.ll-cert-wide{width:100%;margin-top:12px}.ll-cert-create>p{font-size:12px;color:#c6d1f1}.ll-cert-create-steps{display:flex;align-items:center;gap:9px;font-size:11px;color:#dce4ff;padding:9px 0;border-bottom:1px solid #263452}.ll-cert-create-steps span{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#5537d8;font-weight:800}.ll-cert-stats-body{display:flex;align-items:center;justify-content:space-around;gap:16px;padding:10px 0}.ll-cert-donut{width:150px;height:150px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#27334f 0deg 360deg);flex:none;position:relative}.ll-cert-donut:before{content:'';position:absolute;inset:17px;border-radius:50%;background:#0c1630}.ll-cert-donut>div{position:relative;text-align:center}.ll-cert-donut strong{display:block;font-size:22px}.ll-cert-donut small{font-size:11px;color:#c1cbea}.ll-cert-legend{display:grid;gap:12px;font-size:11px}.ll-cert-legend div{display:grid;grid-template-columns:12px auto;gap:7px;align-items:center}.ll-cert-legend i{width:10px;height:10px;border-radius:50%}.ll-cert-legend i.blue{background:#3878ff}.ll-cert-legend i.purple{background:#8b50f6}.ll-cert-legend i.green{background:#16b981}.ll-cert-legend i.amber{background:#f5ad32}.ll-cert-legend b{grid-column:2;color:#9eadd6;font-size:10px;font-weight:500}
 @media(max-width:1050px){.ll-cert-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.ll-cert-heading{flex-wrap:wrap}.ll-cert-heading-actions{width:100%;margin-left:0}.ll-cert-main-grid{grid-template-columns:1fr 1fr}.ll-cert-recent{grid-column:1/-1}}
 @media(max-width:680px){.ll-cert-shell{padding:12px}.ll-cert-topbar{display:none}.ll-cert-heading{align-items:flex-start;padding-top:10px}.ll-cert-heading-icon{font-size:30px}.ll-cert-heading-actions{flex-direction:column}.ll-cert-heading-actions button{width:100%}.ll-cert-kpis{grid-template-columns:1fr 1fr;gap:8px}.ll-cert-kpi{padding:10px;gap:9px;min-height:96px}.ll-cert-kpi>span{width:38px;height:38px;font-size:19px}.ll-cert-kpi strong{font-size:22px}.ll-cert-kpi b{font-size:11px}.ll-cert-kpi small{font-size:9px}.ll-cert-main-grid{grid-template-columns:1fr}.ll-cert-recent{grid-column:auto}.ll-cert-management-body{grid-template-columns:1fr}.ll-cert-cap-icon{height:85px}.ll-cert-stats-body{justify-content:flex-start}.ll-cert-donut{width:125px;height:125px}}
 `;document.head.appendChild(style);
}


/* =========================================================
   PLATFORM ADMINISTRATION — host-only dashboard
   Reference-matched visual system; all displayed counts are
   loaded from existing tables. Unknown service health is never
   presented as healthy.
========================================================= */
function installPlatformAdminStyles(){
 if(document.getElementById('ll-platform-admin-styles'))return;
 const st=document.createElement('style');st.id='ll-platform-admin-styles';st.textContent=`
 #administration{padding:0!important;background:#070d1d!important;color:#f4f6ff!important;min-height:calc(100vh - 80px);border-radius:16px;overflow:hidden}
 #administration .llpa-shell{display:grid;grid-template-columns:224px minmax(0,1fr);min-height:calc(100vh - 110px);background:#080f21;color:#f4f6ff;font-family:Inter,system-ui,sans-serif}
 #administration .llpa-side{background:linear-gradient(180deg,#101a38,#091329);border-right:1px solid #26365b;padding:18px 12px;display:flex;flex-direction:column;gap:12px}
 #administration .llpa-brand{display:flex;align-items:center;gap:10px;padding:6px 7px 18px;border-bottom:1px solid #293757}
 #administration .llpa-logo{width:44px;height:44px;object-fit:contain}.llpa-brand strong{display:block;font-size:14px}.llpa-brand small{display:block;color:#aebbe0;font-size:9px;letter-spacing:1px;margin-top:3px}
 #administration .llpa-nav{display:grid;gap:5px}#administration .llpa-nav button{border:0;background:transparent;color:#cbd5f2;text-align:left;padding:11px 10px;border-radius:9px;display:flex;align-items:center;gap:11px;font-size:12px;font-weight:650;cursor:pointer}#administration .llpa-nav button span{width:20px;text-align:center;font-size:16px}#administration .llpa-nav button.active,#administration .llpa-nav button:hover{background:linear-gradient(90deg,#5427cf,#302080);color:white;box-shadow:inset 3px 0 #bd8aff}
 #administration .llpa-quick{border-top:1px solid #293757;padding-top:12px;margin-top:4px}#administration .llpa-quick h3{color:#a98bff;font-size:13px;margin:5px 7px 8px}#administration .llpa-quick button{display:block;width:100%;text-align:left;border:0;background:none;color:#cbd5f2;padding:8px;font-size:11px;cursor:pointer}
 #administration .llpa-promo{margin-top:auto;border:1px solid #5032c6;border-radius:13px;padding:13px 10px;text-align:center;background:linear-gradient(155deg,#39208d,#111c42 70%)}#administration .llpa-promo b{font-size:12px}#administration .llpa-promo p{font-size:12px;line-height:1.5;color:#f0eaff}
 #administration .llpa-main{min-width:0;padding:17px;background:#080f21}#administration .llpa-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:15px}#administration .llpa-top h2{font-size:20px;margin:0}#administration .llpa-top p{margin:3px 0 0;color:#9eadd1;font-size:11px}#administration .llpa-host{border:1px solid #6542d9;background:#25145e;color:#e9dcff;border-radius:24px;padding:8px 14px;font-size:10px;font-weight:800;white-space:nowrap}
 #administration .llpa-hero{border:1px solid #4050b8;border-radius:15px;padding:20px 24px;background:radial-gradient(ellipse at 80% 0%,#5861d8 0%,transparent 40%),linear-gradient(110deg,#122f83,#164fbd 55%,#25156e);margin-bottom:12px;position:relative;overflow:hidden}#administration .llpa-hero:after{content:'🇷🇼';position:absolute;right:22px;bottom:3px;font-size:75px;opacity:.75}#administration .llpa-hero h1{font-size:21px;margin:0 0 6px;position:relative;z-index:1}#administration .llpa-hero p{font-size:12px;margin:0 0 13px;color:#e0e8ff;position:relative;z-index:1}#administration .llpa-live{font-size:11px;color:#e5edff;position:relative;z-index:1}#administration .llpa-live i{display:inline-block;width:9px;height:9px;border-radius:50%;background:#19d77c;margin-right:7px}
 #administration .llpa-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px;margin-bottom:12px}#administration .llpa-kpi{min-width:0;border:1px solid #2c467b;border-radius:13px;padding:12px;background:linear-gradient(145deg,#0e2a56,#101b36);display:flex;align-items:center;gap:10px}#administration .llpa-kpi:nth-child(2){background:linear-gradient(145deg,#064c4b,#102a3b);border-color:#176b69}#administration .llpa-kpi:nth-child(3){background:linear-gradient(145deg,#32158e,#151d48);border-color:#5531c4}#administration .llpa-kpi:nth-child(4){background:linear-gradient(145deg,#69400e,#30223a);border-color:#91601e}#administration .llpa-kpi:nth-child(5){background:linear-gradient(145deg,#651b3d,#30182f);border-color:#8a315b}#administration .llpa-kpi-icon{width:48px;height:48px;flex:none;border-radius:12px;background:#1451a8;display:grid;place-items:center;font-size:23px}#administration .llpa-kpi:nth-child(2) .llpa-kpi-icon{background:#087b68}#administration .llpa-kpi:nth-child(3) .llpa-kpi-icon{background:#5523c5}#administration .llpa-kpi:nth-child(4) .llpa-kpi-icon{background:#c07a13}#administration .llpa-kpi:nth-child(5) .llpa-kpi-icon{background:#b52b5b}#administration .llpa-kpi small{display:block;font-size:10px;color:#d5def5}#administration .llpa-kpi strong{display:block;font-size:22px;margin:3px 0}#administration .llpa-kpi em{font-size:9px;color:#b7c7e8;font-style:normal}
 #administration .llpa-panels{display:grid;grid-template-columns:1.45fr 1fr .8fr;gap:10px;margin-bottom:12px}#administration .llpa-panel{background:linear-gradient(145deg,#101b36,#0c152b);border:1px solid #2b3c62;border-radius:14px;padding:14px;min-width:0}#administration .llpa-panel h3{font-size:14px;margin:0 0 12px}#administration .llpa-panel .llpa-muted{color:#93a4c8;font-size:10px;line-height:1.5}#administration .llpa-empty{min-height:155px;display:grid;place-items:center;text-align:center;color:#9eafd2;font-size:11px;padding:15px;border:1px dashed #35496f;border-radius:10px}
 #administration .llpa-cert-body{display:flex;align-items:center;justify-content:center;gap:16px;min-height:155px}#administration .llpa-donut{width:128px;height:128px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#2682ff 0 42%,#f4b323 42% 74%,#8753ec 74% 100%);position:relative;flex:none}#administration .llpa-donut:before{content:'';position:absolute;inset:17px;background:#101a33;border-radius:50%}#administration .llpa-donut div{position:relative;text-align:center}#administration .llpa-donut b{font-size:22px;display:block}#administration .llpa-donut small{font-size:9px;color:#b8c7e4}#administration .llpa-legend{display:grid;gap:10px;font-size:10px;color:#dce5fb}#administration .llpa-legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}
 #administration .llpa-status{display:grid;gap:11px;font-size:10px}#administration .llpa-status div{display:flex;justify-content:space-between;gap:8px}#administration .llpa-status b{font-weight:700;color:#f1c56b}#administration .llpa-management{margin:12px 0}#administration .llpa-management h3{font-size:15px;margin:0 0 9px}#administration .llpa-tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}#administration .llpa-tile{border:1px solid #293b63;border-radius:12px;background:linear-gradient(145deg,#142342,#0d1730);color:white;text-align:left;padding:10px;display:flex;align-items:center;gap:9px;min-width:0;cursor:pointer}#administration .llpa-tile:hover{border-color:#7658e9;transform:translateY(-1px)}#administration .llpa-tile>span{width:40px;height:40px;flex:none;border-radius:10px;background:#164a9a;display:grid;place-items:center;font-size:20px}#administration .llpa-tile:nth-child(2)>span{background:#08745e}#administration .llpa-tile:nth-child(3)>span{background:#4a26b6}#administration .llpa-tile:nth-child(4)>span{background:#174e9c}#administration .llpa-tile:nth-child(5)>span{background:#2452b0}#administration .llpa-tile b{font-size:10px;display:block}#administration .llpa-tile small{display:block;color:#aab9d8;font-size:9px;line-height:1.35;margin-top:4px}
 #administration .llpa-lower{display:grid;grid-template-columns:1.35fr 1fr .8fr;gap:10px}#administration .llpa-activity{display:grid;gap:10px;font-size:10px}#administration .llpa-activity div{display:flex;justify-content:space-between;gap:8px;color:#dce5fb}#administration .llpa-activity small{color:#9aaaca}#administration .llpa-notice{padding:12px;border:1px solid #8a671d;background:#3a2b13;border-radius:10px;color:#ffe39b;font-size:11px;line-height:1.5}#administration .llpa-action{border:1px solid #5740bb;background:#2b1a70;color:white;border-radius:8px;padding:8px 10px;font-size:10px;font-weight:700;cursor:pointer}
 #administration .llpa-subview{display:none}#administration .llpa-subview.active{display:block}#administration .llpa-subview h2{font-size:19px}#administration .llpa-table{width:100%;border-collapse:collapse;font-size:11px}#administration .llpa-table th,#administration .llpa-table td{text-align:left;padding:10px;border-bottom:1px solid #2b3d60;overflow-wrap:anywhere}#administration .llpa-table th{color:#9eb0d3}
 @media(max-width:1200px){#administration .llpa-kpis{grid-template-columns:repeat(3,1fr)}#administration .llpa-panels,#administration .llpa-lower{grid-template-columns:1fr 1fr}#administration .llpa-tiles{grid-template-columns:repeat(3,1fr)}}
 @media(max-width:760px){#administration .llpa-shell{grid-template-columns:1fr}#administration .llpa-side{padding:10px}#administration .llpa-brand{padding-bottom:9px}#administration .llpa-nav{grid-template-columns:repeat(2,minmax(0,1fr))}#administration .llpa-nav button{font-size:10px;padding:8px}#administration .llpa-promo{display:none}#administration .llpa-main{padding:10px}#administration .llpa-kpis{grid-template-columns:repeat(2,1fr)}#administration .llpa-panels,#administration .llpa-lower{grid-template-columns:1fr}#administration .llpa-tiles{grid-template-columns:repeat(2,1fr)}#administration .llpa-hero{padding:16px}#administration .llpa-hero:after{font-size:45px}}
 @media(max-width:420px){#administration .llpa-kpis{grid-template-columns:1fr}#administration .llpa-tiles{grid-template-columns:1fr}#administration .llpa-top{align-items:flex-start;flex-direction:column}}
 `;document.head.appendChild(st);
}

async function installPlatformAdministrationWorkspace(){
 const section=document.getElementById('administration');if(!section)return;
 try{
  const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Please sign in to continue.');
  const {data:access,error:accessError}=await supabase.from('committee_v2_access').select('access_role,status,display_name,email').eq('user_id',user.id).maybeSingle();if(accessError)throw accessError;
  if(!access||access.status!=='active'||access.access_role!=='host'){
   section.innerHTML='<div style="padding:28px;background:#101a33;border:1px solid #34466d;border-radius:14px;color:#f4f6ff"><h1>Platform Administration</h1><p style="color:#aab9d8">This workspace is restricted to the LearnLoop platform host.</p></div>';return;
  }
  installPlatformAdminStyles();
  const nav=[['overview','⌂','Overview'],['users','♟','Users & Accounts'],['roles','⬡','Roles & Permissions'],['security','▣','Security & Audit Logs'],['configuration','⚙','Platform Configuration'],['features','✣','Features & Modules'],['data','▤','Data & Records'],['integrations','☁','Integrations & Services'],['notifications','♧','System Notifications'],['maintenance','🔧','Maintenance & Recovery']];
  section.innerHTML=`<div class="llpa-shell"><aside class="llpa-side"><div class="llpa-brand"><img class="llpa-logo" src="/learnloop-icon.png.png" alt=""><div><strong>LearnLoop Rwanda</strong><small>LEARN • SHARE • GROW</small></div></div><nav class="llpa-nav" id="llpaNav">${nav.map((n,i)=>`<button type="button" data-view="${n[0]}" class="${i===0?'active':''}"><span>${n[1]}</span>${n[2]}</button>`).join('')}</nav><div class="llpa-quick"><h3>Quick Actions</h3><button type="button" data-view="data">⇩ &nbsp; Export Data</button><button type="button" data-view="security">▤ &nbsp; View Audit Logs</button><button type="button" id="llpaRefreshQuick">⌁ &nbsp; Refresh Dashboard</button><button type="button" data-view="notifications">➤ &nbsp; Send Announcement</button></div><div class="llpa-promo"><b>🎓 LearnLoop Rwanda</b><p>Knowledge Is Better<br>When It Is Served</p><small>Global Learning Community from Rwanda</small></div></aside><main class="llpa-main"><div class="llpa-top"><div><h2>Platform Administration</h2><p>Complete control. Greater impact.</p></div><span class="llpa-host">♛ &nbsp; Host Access Only</span></div><div class="llpa-subview active" data-pane="overview"><section class="llpa-hero"><h1>Platform Administration Overview</h1><p>Monitor, manage and secure the LearnLoop platform from one central dashboard.</p><div class="llpa-live"><i></i> Database connected &nbsp;•&nbsp; Last updated: <span id="llpaUpdated">Loading…</span></div></section><div class="llpa-kpis"><article class="llpa-kpi"><span class="llpa-kpi-icon">👥</span><div><small>Total Users</small><strong id="llpaUsers">—</strong><em>Platform directory not connected</em></div></article><article class="llpa-kpi"><span class="llpa-kpi-icon">🏫</span><div><small>Schools</small><strong id="llpaSchools">—</strong><em>Registered schools</em></div></article><article class="llpa-kpi"><span class="llpa-kpi-icon">👥</span><div><small>Committee Members</small><strong id="llpaMembers">—</strong><em>Active access records</em></div></article><article class="llpa-kpi"><span class="llpa-kpi-icon">📄</span><div><small>Pending Requests</small><strong id="llpaPending">—</strong><em>Pending committee access</em></div></article><article class="llpa-kpi"><span class="llpa-kpi-icon">🛡️</span><div><small>System Alerts</small><strong id="llpaAlerts">—</strong><em>Requires verified alert source</em></div></article></div><div class="llpa-panels"><article class="llpa-panel"><h3>▥ &nbsp; Platform Activity Trends</h3><div class="llpa-empty">Activity analytics will appear here when platform-wide user and learner event data is connected.</div></article><article class="llpa-panel"><h3>◉ &nbsp; Certificate Overview</h3><div class="llpa-cert-body"><div class="llpa-donut"><div><b id="llpaCertTotal">0</b><small>Total issued</small></div></div><div class="llpa-legend"><div><i style="background:#2682ff"></i>Appreciation</div><div><i style="background:#f4b323"></i>Partnership</div><div><i style="background:#8753ec"></i>Service</div></div></div><button type="button" class="llpa-action" data-open-certificates>◉ &nbsp; View Certificate Register →</button></article><article class="llpa-panel"><h3>⌁ &nbsp; System Status</h3><div class="llpa-status"><div>Database (Supabase)<b id="llpaDbStatus">Connected</b></div><div>Email Service<b>Not verified</b></div><div>File Storage<b>Not verified</b></div><div>Website (Vercel)<b>Not verified</b></div><div>CDN (Cloudflare)<b>Not verified</b></div></div><p class="llpa-muted">Only the database connection is checked from this workspace. Other services require secure health-check endpoints.</p></article></div><section class="llpa-management"><h3>▥ Management Sections</h3><div class="llpa-tiles">${nav.slice(1).map(n=>`<button type="button" class="llpa-tile" data-view="${n[0]}"><span>${n[1]}</span><div><b>${n[2]}</b><small>${({'users':'Manage users, search and view details.','roles':'Control access and assign roles.','security':'Review activity and security events.','configuration':'Branding, settings and preferences.','features':'Enable or manage platform features.','data':'Export, manage and protect data.','integrations':'Monitor connected services.','notifications':'Manage alerts and announcements.','maintenance':'Plan maintenance and recovery.'})[n[0]]}</small></div></button>`).join('')}<button type="button" class="llpa-tile" data-view="analytics"><span>▥</span><div><b>Platform Analytics</b><small>View detailed platform reports.</small></div></button></div></section><div class="llpa-lower"><article class="llpa-panel"><h3>Recent Administrative Activity</h3><div id="llpaActivity" class="llpa-activity"><span class="llpa-muted">Loading audit activity…</span></div></article><article class="llpa-panel"><h3>♟ Important Notifications</h3><div class="llpa-notice">No scheduled maintenance notice is configured in this workspace. Add a verified notice before displaying a maintenance schedule.</div></article><article class="llpa-panel"><h3>🎧 Need Help?</h3><p class="llpa-muted">Use the LearnLoop support channel for platform assistance.</p><button class="llpa-action" type="button" data-view="notifications">Open notifications</button></article></div></div><div class="llpa-subview" data-pane="users"><h2>Users & Accounts</h2><p class="llpa-muted">Committee access directory. Platform-wide learner accounts require a dedicated secure directory.</p><div class="llpa-panel"><div id="llpaUserList">Loading committee access records…</div></div></div><div class="llpa-subview" data-pane="roles"><h2>Roles & Permissions</h2><div class="llpa-panel"><p>Review host and committee access assignments. Role changes must continue to use the existing host-protected access controls.</p><div id="llpaRoleList">Loading role summary…</div></div></div><div class="llpa-subview" data-pane="security"><h2>Security & Audit Logs</h2><div class="llpa-panel"><div id="llpaAuditFull">Loading audit log…</div></div></div><div class="llpa-subview" data-pane="configuration"><h2>Platform Configuration</h2><div class="llpa-panel"><p>Branding, platform settings and preferences will be managed here after the configuration schema and audit requirements are connected.</p></div></div><div class="llpa-subview" data-pane="features"><h2>Features & Modules</h2><div class="llpa-panel"><p>Feature availability controls will be connected to the platform feature registry. No module is changed by this dashboard preview.</p></div></div><div class="llpa-subview" data-pane="data"><h2>Data & Records</h2><div class="llpa-panel"><p>Data exports must be scoped, logged and protected. A verified export workflow is not configured yet.</p></div></div><div class="llpa-subview" data-pane="integrations"><h2>Integrations & Services</h2><div class="llpa-panel"><p>Service health checks require secure server-side endpoints. No credentials or secrets are exposed in this browser workspace.</p></div></div><div class="llpa-subview" data-pane="notifications"><h2>System Notifications</h2><div class="llpa-panel"><p>System announcements and alert delivery will be connected after confirming the notification table and delivery service.</p></div></div><div class="llpa-subview" data-pane="maintenance"><h2>Maintenance & Recovery</h2><div class="llpa-panel"><p>Backup schedules and recovery status must come from verified backup infrastructure. No backup date is assumed.</p></div></div><div class="llpa-subview" data-pane="analytics"><h2>Platform Analytics</h2><div class="llpa-panel"><p>Platform-wide analytics will appear when learner, school and user event sources are connected.</p></div></div></main></div>`;
  const showPane=(key)=>{section.querySelectorAll('.llpa-subview').forEach(p=>p.classList.toggle('active',p.dataset.pane===key));section.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===key));const title=nav.find(n=>n[0]===key)?.[2]||(key==='analytics'?'Platform Analytics':'Overview');const h=section.querySelector('.llpa-top h2');if(h)h.textContent=key==='overview'?'Platform Administration':title;};
  section.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showPane(b.dataset.view)));
  section.querySelector('[data-open-certificates]')?.addEventListener('click',()=>{const b=document.querySelector('#mainNavigation [data-section="certificates"]');if(b)b.click();});
  const load=async()=>{
   const [a,c,school]=await Promise.all([supabase.from('committee_v2_access').select('user_id,access_role,status,display_name,email,created_at').order('created_at',{ascending:false}),supabase.from('committee_v2_certificates').select('id,certificate_type,status,issued_at,recipient_name,certificate_title,certificate_reference').order('issued_at',{ascending:false}),supabase.from('schools').select('id',{count:'exact',head:true})]);
   if(a.error)throw a.error;const accessRows=a.data||[];const active=accessRows.filter(x=>x.status==='active'&&x.access_role!=='host');const pending=accessRows.filter(x=>x.status==='pending');
   section.querySelector('#llpaMembers').textContent=active.length.toLocaleString();section.querySelector('#llpaPending').textContent=pending.length.toLocaleString();section.querySelector('#llpaUsers').textContent='—';section.querySelector('#llpaSchools').textContent=school.error?'—':String(school.count??0);section.querySelector('#llpaAlerts').textContent='—';
   const certRows=c.error?[]:(c.data||[]).filter(x=>x.status==='issued');section.querySelector('#llpaCertTotal').textContent=certRows.length.toLocaleString();
   const certTypes={recognition:0,partnership:0,service:0};certRows.forEach(x=>{if(x.certificate_type==='partnership')certTypes.partnership++;else if(x.certificate_type==='service')certTypes.service++;else certTypes.recognition++;});const total=certRows.length||1;const donut=section.querySelector('.llpa-donut');if(donut)donut.style.background=`conic-gradient(#2682ff 0 ${certTypes.recognition/total*100}%,#f4b323 ${certTypes.recognition/total*100}% ${(certTypes.recognition+certTypes.partnership)/total*100}%,#8753ec ${(certTypes.recognition+certTypes.partnership)/total*100}% 100%)`;
   section.querySelector('#llpaUpdated').textContent=new Date().toLocaleString();
   const rows=accessRows.slice(0,30);section.querySelector('#llpaUserList').innerHTML=`<table class="llpa-table"><thead><tr><th>Account</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${escapeHTML(x.display_name||x.user_id||'—')}</td><td>${escapeHTML(x.email||'—')}</td><td>${escapeHTML(x.access_role||'—')}</td><td>${escapeHTML(x.status||'—')}</td></tr>`).join('')||'<tr><td colspan="4">No access records found.</td></tr>'}</tbody></table>`;
   const roles={};accessRows.forEach(x=>roles[x.access_role||'unknown']=(roles[x.access_role||'unknown']||0)+1);section.querySelector('#llpaRoleList').innerHTML=Object.entries(roles).map(([k,v])=>`<p>${escapeHTML(k)}: <b>${v}</b></p>`).join('')||'No roles found.';
   const audit=await supabase.from('committee_v2_audit_log').select('id,actor_user_id,action,entity_type,details,created_at').order('created_at',{ascending:false}).limit(30);
   const auditHTML=audit.error?`<p class="llpa-muted">Audit log unavailable: ${escapeHTML(audit.error.message)}</p>`:(audit.data||[]).map(x=>`<div><span>● &nbsp;${escapeHTML(x.action||'Administrative event')} · ${escapeHTML(x.entity_type||'record')}</span><small>${x.created_at?new Date(x.created_at).toLocaleString():''}</small></div>`).join('')||'<p class="llpa-muted">No administrative activity recorded yet.</p>';
   section.querySelector('#llpaActivity').innerHTML=auditHTML.split('</div>').slice(0,5).join('</div>')+(auditHTML.includes('</div>')?'</div>':'');section.querySelector('#llpaAuditFull').innerHTML=`<div class="llpa-activity">${auditHTML}</div>`;
   if(school.error)section.querySelector('#llpaSchools').title='School count is unavailable to this account.';
   if(c.error)section.querySelector('#llpaCertTotal').title='Certificate register could not be queried.';
  };
  await load();section.querySelector('#llpaRefreshQuick').onclick=()=>load().catch(e=>console.error('Platform admin refresh failed',e));
 }catch(error){console.error('Platform Administration failed:',error);section.innerHTML=`<div style="padding:24px;background:#101a33;color:#f4f6ff;border:1px solid #633e74;border-radius:14px"><h1>Platform Administration</h1><p style="color:#ffb4b4">Dashboard could not load: ${escapeHTML(error.message)}</p><p style="color:#aab9d8">This area is restricted to the active LearnLoop host account.</p></div>`;}
}



/* =========================================================
   LEARNLOOP GLOBAL SETTINGS CENTRE — PHASE 1
   Host-only: dashboard, platform identity and visibility.
   Settings are stored in learnloop_platform_settings.
   This does not itself change other workspaces until those
   workspaces are connected to read the relevant policies.
========================================================= */
const LL_GLOBAL_SETTINGS_DEFAULTS = {
  platform_identity: {
    platform_name: 'LearnLoop Rwanda',
    slogan: 'LEARN • SHARE • GROW',
    description: 'A global learning community from Rwanda.',
    logo_url: '/learnloop-icon.png.png',
    primary_color: '#5548e8',
    accent_color: '#20b899',
    default_theme: 'dark',
    default_language: 'en',
    homepage_notice: ''
  },
  visibility_policies: {
    public_school_directory: true,
    public_teacher_profiles: false,
    public_learning_previews: true,
    public_announcements: true,
    public_career_vacancies: true,
    public_feed_previews: true,
    public_platform_statistics: false,
    public_committee_directory: false
  }
};

function installGlobalSettingsStyles(){
  if(document.getElementById('ll-global-settings-styles')) return;
  const st=document.createElement('style');st.id='ll-global-settings-styles';st.textContent=`
  #settings{background:#080f20!important;color:#f3f5ff!important;padding:0!important;border-radius:16px;overflow:hidden}
  #settings .llgs{--bg:#080f20;--panel:#111d34;--panel2:#172541;--line:#2a3b5c;--muted:#a8b7d4;--purple:#6554e8;--teal:#21b995;color:#f3f5ff;padding:clamp(14px,2vw,25px);display:grid;gap:18px;font-family:Inter,system-ui,sans-serif}
  #settings .llgs *{box-sizing:border-box}#settings .llgs-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}#settings .llgs-kicker{font-size:10px;letter-spacing:1.8px;text-transform:uppercase;color:#a99aff;font-weight:900}#settings .llgs h1{font-size:clamp(23px,3vw,32px);margin:5px 0;color:#fff}#settings .llgs p{color:var(--muted);line-height:1.6;font-size:12px;margin:5px 0}#settings .llgs-host{border:1px solid #5948b4;background:#21194b;color:#e6deff;border-radius:30px;padding:9px 13px;font-size:10px;font-weight:850;white-space:nowrap}
  #settings .llgs-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px}#settings .llgs-stat{border:1px solid var(--line);background:linear-gradient(145deg,#152442,#101a30);padding:15px;border-radius:13px;min-width:0}#settings .llgs-stat small{display:block;color:var(--muted);font-size:10px}#settings .llgs-stat strong{display:block;font-size:22px;margin:7px 0 2px;color:#fff}#settings .llgs-stat em{font-size:9px;color:#8fa2c5;font-style:normal}
  #settings .llgs-tabs{display:flex;gap:7px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:10px}#settings .llgs-tabs button{border:1px solid transparent;border-radius:9px;background:#111d34;color:#b9c5df;padding:10px 13px;font-size:11px;font-weight:800;cursor:pointer}#settings .llgs-tabs button.active{background:#30246f;border-color:#7663ec;color:#fff}
  #settings .llgs-pane{display:none;gap:15px}#settings .llgs-pane.active{display:grid}#settings .llgs-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}#settings .llgs-card{background:linear-gradient(145deg,#14223d,#101a2f);border:1px solid var(--line);border-radius:14px;padding:17px;min-width:0}#settings .llgs-card h2{font-size:15px;margin:0 0 5px;color:#fff}#settings .llgs-card h3{font-size:12px;margin:0;color:#f4f6ff}#settings .llgs-card .llgs-help{font-size:10px;color:var(--muted);margin:0 0 14px}
  #settings .llgs-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#settings .llgs-field{display:grid;gap:6px;min-width:0}#settings .llgs-field.wide{grid-column:1/-1}#settings .llgs-field label{font-size:10px;color:#c4cfea;font-weight:750}#settings .llgs-field input,#settings .llgs-field select,#settings .llgs-field textarea{width:100%;min-width:0;border:1px solid #344969;border-radius:9px;padding:11px 12px;background:#091427;color:#f7f8ff;font:inherit;font-size:12px;outline:none}#settings .llgs-field input:focus,#settings .llgs-field select:focus,#settings .llgs-field textarea:focus{border-color:#8574ff;box-shadow:0 0 0 3px #6554e822}#settings .llgs-field input[type=color]{height:43px;padding:4px}
  #settings .llgs-toggle-list{display:grid;gap:0}#settings .llgs-toggle{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 0;border-bottom:1px solid #293957}#settings .llgs-toggle:last-child{border-bottom:0}#settings .llgs-toggle strong{display:block;font-size:11px;color:#edf2ff}#settings .llgs-toggle small{display:block;color:var(--muted);font-size:9px;line-height:1.45;margin-top:3px;max-width:510px}#settings .llgs-toggle input{appearance:none;width:42px;height:24px;flex:0 0 42px;border-radius:20px;background:#394761;border:1px solid #52627e;position:relative;cursor:pointer;transition:.18s}#settings .llgs-toggle input:before{content:'';position:absolute;width:16px;height:16px;border-radius:50%;background:#d7deec;top:3px;left:3px;transition:.18s}#settings .llgs-toggle input:checked{background:#5548e8;border-color:#9b8cff}#settings .llgs-toggle input:checked:before{left:21px;background:white}
  #settings .llgs-actions{display:flex;align-items:center;justify-content:flex-end;gap:9px;flex-wrap:wrap;margin-top:14px}#settings .llgs-btn{border:1px solid #405274;border-radius:9px;padding:10px 14px;background:#1a2944;color:#e8edff;font-size:11px;font-weight:850;cursor:pointer}#settings .llgs-btn.primary{background:linear-gradient(110deg,#5745df,#7657ec);border-color:#8976ff;color:#fff}#settings .llgs-btn:disabled{opacity:.55;cursor:wait}#settings .llgs-message{min-height:18px;font-size:11px;color:#75dfb8}#settings .llgs-message.error{color:#ff9b9b}
  #settings .llgs-callout{border:1px solid #6c592f;background:#282316;border-radius:11px;padding:13px;color:#f5e2ae;font-size:10px;line-height:1.6}#settings .llgs-protected{border:1px solid #285d58;background:#102b2a;border-radius:11px;padding:13px;color:#b8f1e1;font-size:10px;line-height:1.6}#settings .llgs-preview{border:1px solid #394d75;border-radius:12px;padding:16px;background:radial-gradient(circle at 85% 0%,#33276c 0,transparent 43%),#0a1428;display:flex;align-items:center;gap:13px;min-width:0}#settings .llgs-preview img{width:54px;height:54px;object-fit:contain;border-radius:13px;background:#fff;padding:4px}#settings .llgs-preview strong{display:block;font-size:15px;color:#fff}#settings .llgs-preview small{display:block;color:#b5c3e1;font-size:10px;margin-top:4px}#settings .llgs-empty{color:#aab8d4;font-size:11px;padding:15px;border:1px dashed #3b4c6d;border-radius:10px}
  #settings .llgs-result{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border:1px solid #2a3b5c;border-radius:9px;background:#0c172b;margin-top:7px;color:#eaf0ff;font-size:11px}#settings .llgs-result button{border:1px solid #7663ec;background:#30246f;color:#fff;border-radius:8px;padding:7px 10px;font-size:10px;font-weight:800;cursor:pointer}#settings .llgs-integration{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid #293957}#settings .llgs-integration:last-child{border-bottom:0}#settings .llgs-integration strong{display:block;color:#f1f4ff;font-size:11px}#settings .llgs-integration small{display:block;color:var(--muted);font-size:9px;line-height:1.5;margin-top:3px}#settings .llgs-integration label{display:flex;align-items:center;gap:7px;color:#dbe5ff;font-size:10px}#settings .llgs-integration input{accent-color:#6554e8}#settings .llgs-status{display:inline-flex;border:1px solid #66562d;background:#292315;color:#f5dfa3;border-radius:30px;padding:5px 8px;font-size:9px;font-weight:800;margin-top:6px}
  /* Screenshot-inspired Users & Integrations workspace */
  #settings .llgs-access-layout{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(280px,.8fr);gap:14px;align-items:start}
  #settings .llgs-toolbar{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin:12px 0 14px}
  #settings .llgs-toolbar input,#settings .llgs-toolbar select{background:#090d19;border:1px solid #34394c;border-radius:9px;color:#f5f6ff;padding:10px 12px;font-size:11px;min-width:0}
  #settings .llgs-toolbar input{flex:1;min-width:180px}
  #settings .llgs-table-wrap{overflow:auto;border:1px solid #30364a;border-radius:12px;background:#0b1020}
  #settings .llgs-table{width:100%;border-collapse:collapse;min-width:620px}
  #settings .llgs-table th{font-size:9px;letter-spacing:.8px;text-transform:uppercase;color:#9ca9c4;text-align:left;padding:12px;border-bottom:1px solid #30364a}
  #settings .llgs-table td{font-size:11px;color:#e8ecf8;padding:12px;border-bottom:1px solid #222b40;vertical-align:middle}
  #settings .llgs-table tr:last-child td{border-bottom:0}
  #settings .llgs-person{display:flex;align-items:center;gap:9px;min-width:160px}
  #settings .llgs-avatar{width:29px;height:29px;border-radius:50%;display:grid;place-items:center;background:#30276b;color:#fff;font-weight:900;font-size:10px;flex:0 0 auto}
  #settings .llgs-pill{display:inline-flex;border-radius:20px;padding:4px 8px;font-size:9px;font-weight:850;background:#123c35;color:#83e6c6;border:1px solid #216d5d}
  #settings .llgs-pill.pending{background:#392e16;color:#f5d98b;border-color:#705a2a}
  #settings .llgs-row-actions{display:flex;gap:5px;flex-wrap:wrap}
  #settings .llgs-row-actions button{border:1px solid #414a65;background:#171f33;color:#e6eaff;border-radius:7px;padding:6px 8px;font-size:9px;cursor:pointer}
  #settings .llgs-drawer-card{background:linear-gradient(160deg,#17172b,#101626);border:1px solid #48416f;border-radius:14px;padding:16px;position:sticky;top:12px}
  #settings .llgs-drawer-card h3{font-size:14px;margin:0 0 5px;color:white}
  #settings .llgs-drawer-card .llgs-help{margin-bottom:13px}
  #settings .llgs-role-list{display:grid;gap:8px;margin-top:13px}
  #settings .llgs-role-item{border:1px solid #303a55;background:#111a2e;border-radius:10px;padding:10px 11px}
  #settings .llgs-role-item b{font-size:10px;color:#f4f5ff;display:block;text-transform:capitalize}
  #settings .llgs-role-item small{font-size:9px;color:#aebbd5;line-height:1.45;display:block;margin-top:3px}
  #settings .llgs-app-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:12px 0}
  #settings .llgs-app-tabs{display:flex;gap:5px;flex-wrap:wrap}
  #settings .llgs-app-tabs span{padding:7px 11px;border-radius:8px;background:#0b1222;color:#aebbd3;font-size:10px;border:1px solid #2d3850}
  #settings .llgs-app-tabs span.active{background:#24204d;border-color:#6857dc;color:#fff}
  #settings .llgs-app-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
  #settings .llgs-app-card{display:flex;align-items:center;gap:10px;min-width:0;padding:12px;border:1px solid #30374a;border-radius:11px;background:#151923;transition:.18s}
  #settings .llgs-app-card.connected{border-color:#285c4c;background:linear-gradient(110deg,#17221f,#171923)}
  #settings .llgs-app-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:9px;background:#252b3c;color:#e8eaff;font-size:12px;font-weight:900;flex:0 0 auto}
  #settings .llgs-app-meta{min-width:0;flex:1}
  #settings .llgs-app-meta b{display:block;font-size:10px;color:#f1f3fb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #settings .llgs-app-meta small{display:block;color:#94a2bd;font-size:8px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #settings .llgs-app-action{border:1px solid #48516a;background:#252b3a;color:#fff;border-radius:7px;padding:6px 8px;font-size:9px;font-weight:800;cursor:pointer;white-space:nowrap}
  #settings .llgs-app-action:disabled{opacity:.55;cursor:default}
  #settings .llgs-app-state{font-size:8px;color:#56d5a4;font-weight:850;white-space:nowrap}
  #settings .llgs-app-state.off{color:#a5afc3}
  #settings .llgs-app-card .llgs-app-more{border:0;background:transparent;color:#929bb1;font-size:16px;cursor:pointer;padding:3px}
  @media(max-width:1000px){#settings .llgs-app-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:760px){#settings .llgs-access-layout{grid-template-columns:1fr}#settings .llgs-drawer-card{position:static}#settings .llgs-app-grid{grid-template-columns:1fr}}
  @media(max-width:900px){#settings .llgs-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:650px){#settings .llgs-grid,#settings .llgs-fields{grid-template-columns:1fr}#settings .llgs-field.wide{grid-column:auto}#settings .llgs-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `;document.head.appendChild(st);
}

async function installGlobalSettingsCentre(){
  const section=document.getElementById('settings');if(!section)return;
  try{
    await llOpsAccess();
    installGlobalSettingsStyles();
    if(!llOpsState.host){section.innerHTML=`<div class="llgs"><div class="llgs-card"><span class="llgs-kicker">Restricted settings</span><h1>Global Settings Centre</h1><p>Global platform settings are reserved for the LearnLoop Host. Your office-specific preferences will be provided separately.</p></div></div>`;return;}
    section.innerHTML=`<div class="llgs">
      <header class="llgs-head"><div><span class="llgs-kicker">LearnLoop Rwanda · Global control room</span><h1>Platform Settings Centre</h1><p>Manage the platform identity and public visibility rules from one secure workspace.</p></div><span class="llgs-host">♛ HOST ACCESS ONLY</span></header>
      <div class="llgs-stats"><article class="llgs-stat"><small>Configuration areas</small><strong>03</strong><em>Dashboard · Identity · Visibility</em></article><article class="llgs-stat"><small>Saved setting groups</small><strong id="llgsSavedGroups">—</strong><em>Stored in the platform database</em></article><article class="llgs-stat"><small>Default appearance</small><strong id="llgsThemeSummary">Dark</strong><em>Platform appearance preference</em></article><article class="llgs-stat"><small>Privacy baseline</small><strong>Protected</strong><em>Student records stay private</em></article></div>
      <nav class="llgs-tabs" aria-label="Platform settings sections"><button type="button" class="active" data-llgs-tab="overview">Overview</button><button type="button" data-llgs-tab="identity">Identity &amp; Appearance</button><button type="button" data-llgs-tab="visibility">Visibility &amp; Publishing</button><button type="button" data-llgs-tab="access">Users &amp; Permissions</button><button type="button" data-llgs-tab="apps">App Authentication</button></nav>
      <section class="llgs-pane active" data-llgs-pane="overview"><div class="llgs-grid"><article class="llgs-card"><span class="llgs-kicker">Control centre</span><h2>Global configuration</h2><p class="llgs-help">The first phase establishes the source of truth for LearnLoop's identity and public-facing visibility.</p><div class="llgs-toggle-list"><div class="llgs-toggle"><div><strong>Platform identity</strong><small>Official name, slogan, description, logo and visual defaults.</small></div><button type="button" class="llgs-btn" data-llgs-tab="identity">Configure →</button></div><div class="llgs-toggle"><div><strong>Visibility &amp; publishing</strong><small>Choose which approved public sections may be displayed.</small></div><button type="button" class="llgs-btn" data-llgs-tab="visibility">Configure →</button></div></div></article><article class="llgs-card"><h2>Public identity preview</h2><p class="llgs-help">Preview of the platform brand values currently saved in settings.</p><div class="llgs-preview"><img id="llgsPreviewLogo" src="/learnloop-icon.png.png" alt="LearnLoop logo"><div><strong id="llgsPreviewName">LearnLoop Rwanda</strong><small id="llgsPreviewSlogan">LEARN • SHARE • GROW</small></div></div><p id="llgsPreviewDescription" class="llgs-help" style="margin-top:12px">A global learning community from Rwanda.</p></article></div><article class="llgs-card"><h2>Important implementation boundary</h2><p class="llgs-help">Saving a visibility preference records the Host's intended policy. Individual public pages and workspace modules must be connected to read and enforce that policy in their own interfaces and Supabase Row Level Security. A hidden button is not a security boundary.</p><div class="llgs-protected">Protected by default: student profiles, student records, private messages, school records and account credentials are not made public by these controls.</div></article><div id="llgsOverviewMessage" class="llgs-message" aria-live="polite"></div></section>
      <section class="llgs-pane" data-llgs-pane="identity"><div class="llgs-grid"><article class="llgs-card"><h2>Platform identity</h2><p class="llgs-help">These are the official public-facing brand details for LearnLoop Rwanda.</p><form id="llgsIdentityForm"><div class="llgs-fields"><div class="llgs-field wide"><label for="llgsName">Platform name</label><input id="llgsName" name="platform_name" maxlength="100" required></div><div class="llgs-field wide"><label for="llgsSlogan">Official slogan</label><input id="llgsSlogan" name="slogan" maxlength="140"></div><div class="llgs-field wide"><label for="llgsDescription">Platform description</label><textarea id="llgsDescription" name="description" rows="3" maxlength="500"></textarea></div><div class="llgs-field wide"><label for="llgsLogo">Logo path or public image URL</label><input id="llgsLogo" name="logo_url" maxlength="500" placeholder="/learnloop-icon.png.png"></div><div class="llgs-field"><label for="llgsPrimary">Primary brand colour</label><input id="llgsPrimary" name="primary_color" type="color"></div><div class="llgs-field"><label for="llgsAccent">Accent colour</label><input id="llgsAccent" name="accent_color" type="color"></div><div class="llgs-field"><label for="llgsTheme">Default theme</label><select id="llgsTheme" name="default_theme"><option value="dark">Dark</option><option value="light">Light</option><option value="system">Follow device</option></select></div><div class="llgs-field"><label for="llgsLanguage">Default language</label><select id="llgsLanguage" name="default_language"><option value="en">English</option><option value="fr">Français</option><option value="rw">Kinyarwanda</option></select></div><div class="llgs-field wide"><label for="llgsNotice">Homepage announcement (optional)</label><textarea id="llgsNotice" name="homepage_notice" rows="2" maxlength="500" placeholder="Leave blank when there is no active announcement"></textarea></div></div><div class="llgs-actions"><button type="button" class="llgs-btn" data-llgs-reset="identity">Reset unsaved changes</button><button type="submit" class="llgs-btn primary">Save platform identity</button></div><div id="llgsIdentityMessage" class="llgs-message" aria-live="polite"></div></form></article><article class="llgs-card"><h2>Live brand preview</h2><p class="llgs-help">The preview updates as you edit the form. It does not publish until you save.</p><div class="llgs-preview"><img id="llgsIdentityPreviewLogo" src="/learnloop-icon.png.png" alt="Logo preview"><div><strong id="llgsIdentityPreviewName">LearnLoop Rwanda</strong><small id="llgsIdentityPreviewSlogan">LEARN • SHARE • GROW</small></div></div><p id="llgsIdentityPreviewDescription" class="llgs-help" style="margin-top:12px">A global learning community from Rwanda.</p><div class="llgs-callout">Changing the brand settings here stores the global configuration. Existing HTML headers, page titles, favicons and workspace components will be switched over in the next integration pass so the update can be rolled out consistently.</div></article></div></section>
      <section class="llgs-pane" data-llgs-pane="visibility"><div class="llgs-grid"><article class="llgs-card"><h2>Public content visibility</h2><p class="llgs-help">These options define what may be displayed to visitors who are not signed in. Each affected page must enforce the selected policy.</p><form id="llgsVisibilityForm"><div class="llgs-toggle-list">
      <label class="llgs-toggle"><span><strong>Public school directory</strong><small>Allow published school profiles to appear in the public directory.</small></span><input type="checkbox" name="public_school_directory"></label>
      <label class="llgs-toggle"><span><strong>Public teacher profiles</strong><small>Allow approved teacher profiles to be discoverable by visitors.</small></span><input type="checkbox" name="public_teacher_profiles"></label>
      <label class="llgs-toggle"><span><strong>Learning resource previews</strong><small>Allow explicitly public lesson and resource previews without sign-in.</small></span><input type="checkbox" name="public_learning_previews"></label>
      <label class="llgs-toggle"><span><strong>Public announcements</strong><small>Display announcements marked for public audiences.</small></span><input type="checkbox" name="public_announcements"></label>
      <label class="llgs-toggle"><span><strong>Public career vacancies</strong><small>Show vacancies that have been published for public applications.</small></span><input type="checkbox" name="public_career_vacancies"></label>
      <label class="llgs-toggle"><span><strong>Public feed previews</strong><small>Allow only posts explicitly marked public to appear in public previews.</small></span><input type="checkbox" name="public_feed_previews"></label>
      <label class="llgs-toggle"><span><strong>Public platform statistics</strong><small>Display approved, aggregate platform statistics. Never expose personal records.</small></span><input type="checkbox" name="public_platform_statistics"></label>
      <label class="llgs-toggle"><span><strong>Public committee directory</strong><small>Show only committee information specifically approved for public release.</small></span><input type="checkbox" name="public_committee_directory"></label>
      </div><div class="llgs-actions"><button type="button" class="llgs-btn" data-llgs-reset="visibility">Reset unsaved changes</button><button type="submit" class="llgs-btn primary">Save visibility settings</button></div><div id="llgsVisibilityMessage" class="llgs-message" aria-live="polite"></div></form></article><article class="llgs-card"><h2>Protected information</h2><p class="llgs-help">These are privacy safeguards, not ordinary public visibility switches.</p><div class="llgs-protected"><b>Always private by default</b><br>Student profiles and records, grades, attendance, private messages, account credentials, private school records, payment evidence and confidential committee documents remain restricted to authorized users. This Phase 1 screen does not offer a control to expose them publicly.</div><div class="llgs-callout" style="margin-top:13px"><b>Security reminder</b><br>These settings are configuration records. They do not replace database RLS, storage policies or server-side authorization. Public pages must check the saved policy before rendering content, and sensitive tables must remain protected even if a page is misconfigured.</div></article></div></section>
      <section class="llgs-pane" data-llgs-pane="access"><div class="llgs-access-layout"><article class="llgs-card"><div class="llgs-head"><div><span class="llgs-kicker">Directory management</span><h2>Users &amp; Accounts</h2><p class="llgs-help">Search existing LearnLoop accounts, review delegated access and manage role assignments.</p></div><span class="llgs-host">HOST CONTROL</span></div><div class="llgs-toolbar"><form id="llgsAdminSearchForm" style="display:contents"><input id="llgsAdminSearch" name="query" type="search" maxlength="120" placeholder="⌕  Search accounts by name or email" required><button class="llgs-btn primary" type="submit">Search accounts</button></form><select id="llgsRoleFilter" aria-label="Filter by role"><option value="">All roles</option><option value="platform_operations">Platform Operations</option><option value="support_manager">Support Manager</option><option value="content_moderator">Content Moderator</option><option value="school_support">School Support</option><option value="teacher_support">Teacher Support</option><option value="integration_manager">Integration Manager</option><option value="analytics_viewer">Analytics Viewer</option></select></div><div id="llgsAdminSearchResults" class="llgs-table-wrap"><div class="llgs-empty">Search for an existing account to review and assign access.</div></div><div class="llgs-app-toolbar"><b style="font-size:12px;color:#f4f5ff">Delegated administrators</b><span class="llgs-help">Existing assignments · latest 100</span></div><div id="llgsAdminAssignments" class="llgs-table-wrap"><div class="llgs-empty">Loading assignments…</div></div></article><aside class="llgs-drawer-card"><span class="llgs-kicker">Role assignment</span><h3>Roles &amp; Permissions</h3><p class="llgs-help">Choose an existing account, then assign only the access it needs.</p><form id="llgsAdminAssignForm"><div class="llgs-fields" style="grid-template-columns:1fr"><div class="llgs-field wide"><label for="llgsAdminSelectedUser">Selected account</label><input id="llgsAdminSelectedUser" readonly placeholder="Select an account from search"><input type="hidden" name="user_id" id="llgsAdminSelectedId"></div><div class="llgs-field"><label for="llgsAdminRole">Role</label><select id="llgsAdminRole" name="role_key" required><option value="platform_operations">Platform Operations</option><option value="support_manager">Support Manager</option><option value="content_moderator">Content Moderator</option><option value="school_support">School Support</option><option value="teacher_support">Teacher Support</option><option value="integration_manager">Integration Manager</option><option value="analytics_viewer">Analytics Viewer</option></select></div><div class="llgs-field"><label for="llgsAdminScope">Workspace scope</label><select id="llgsAdminScope" name="scope_key"><option value="global">Global (limited permissions)</option><option value="schools">Schools</option><option value="teachers">Teachers</option><option value="committee">Committee</option><option value="support">Support Centre</option></select></div></div><div class="llgs-actions"><button type="submit" class="llgs-btn primary" style="width:100%">Save role assignment</button></div><div id="llgsAdminAssignMessage" class="llgs-message" aria-live="polite"></div></form><div class="llgs-role-list"><div class="llgs-role-item"><b>Platform Operations</b><small>Routine configuration and operational checks.</small></div><div class="llgs-role-item"><b>Support Manager</b><small>Support queue supervision without automatic access to private learner records.</small></div><div class="llgs-role-item"><b>Content Moderator</b><small>Review reported public content and moderation cases.</small></div><div class="llgs-role-item"><b>School / Teacher Support</b><small>Assistance within the assigned workspace scope.</small></div><div class="llgs-role-item"><b>Integration Manager</b><small>Manage connection setup metadata, not secret values.</small></div><div class="llgs-role-item"><b>Analytics Viewer</b><small>Approved aggregate reports only.</small></div></div><div class="llgs-protected" style="margin-top:12px">The Host remains the only global administrator. Delegated roles cannot grant themselves Host access.</div></aside></div></section>
      <section class="llgs-pane" data-llgs-pane="apps"><article class="llgs-card"><div class="llgs-head"><div><span class="llgs-kicker">Connected workspace</span><h2>Connections</h2><p class="llgs-help">App integrations, custom services and secure authentication providers.</p></div><span class="llgs-host" id="llgsConnectedCount">Connected · —</span></div><div class="llgs-app-toolbar"><div class="llgs-app-tabs"><span class="active">Apps</span><span>Custom</span><span>Sign-in Providers</span><span>API Services</span></div><div class="llgs-help">Only verified server callbacks can mark an app connected.</div></div><div id="llgsIntegrationList" class="llgs-app-grid"><div class="llgs-empty">Loading integration registry…</div></div></article><div class="llgs-grid"><article class="llgs-card"><h2>Authentication &amp; security</h2><div class="llgs-protected"><b>Secrets stay server-side</b><br>Client secrets, refresh tokens, API keys and webhook signing secrets belong in Supabase Edge Function secrets or an equivalent secret manager. Never place them in browser storage, HTML or frontend JavaScript.</div><div class="llgs-callout" style="margin-top:12px"><b>Sign-in provider vs app integration</b><br>Google, Microsoft and GitHub sign-in providers are configured in Supabase Authentication. Google Classroom, Zoom, Moodle and other services require separate OAuth consent, redirect URIs, scopes and server-side token handling.</div></article><article class="llgs-card"><h2>Connection activity</h2><p class="llgs-help">Connection events are recorded by trusted server-side callbacks. This browser cannot authenticate an app on its own.</p><div id="llgsIntegrationActivity" class="llgs-empty">No verified connection events have been recorded yet.</div></article></div></section>
    </div>`;

    const defaults=JSON.parse(JSON.stringify(LL_GLOBAL_SETTINGS_DEFAULTS));
    let saved={platform_identity:{...defaults.platform_identity},visibility_policies:{...defaults.visibility_policies}};
    const setMsg=(id,msg,bad=false)=>{const el=document.getElementById(id);if(el){el.textContent=msg||'';el.classList.toggle('error',!!bad);}};
    const showTab=key=>{section.querySelectorAll('[data-llgs-pane]').forEach(x=>x.classList.toggle('active',x.dataset.llgsPane===key));section.querySelectorAll('.llgs-tabs [data-llgs-tab]').forEach(x=>x.classList.toggle('active',x.dataset.llgsTab===key));};
    section.querySelectorAll('[data-llgs-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.llgsTab)));
    const identityForm=document.getElementById('llgsIdentityForm'),visibilityForm=document.getElementById('llgsVisibilityForm');
    const updatePreview=()=>{const v=Object.fromEntries(new FormData(identityForm));const name=v.platform_name||'LearnLoop Rwanda',slogan=v.slogan||'LEARN • SHARE • GROW',desc=v.description||'';for(const id of ['llgsIdentityPreviewName','llgsPreviewName'])document.getElementById(id).textContent=name;for(const id of ['llgsIdentityPreviewSlogan','llgsPreviewSlogan'])document.getElementById(id).textContent=slogan;for(const id of ['llgsIdentityPreviewDescription','llgsPreviewDescription'])document.getElementById(id).textContent=desc;for(const id of ['llgsIdentityPreviewLogo','llgsPreviewLogo'])document.getElementById(id).src=v.logo_url||'/learnloop-icon.png.png';};
    const fillIdentity=()=>{for(const [k,v] of Object.entries(saved.platform_identity)){const el=identityForm.elements.namedItem(k);if(el)el.value=v??'';}updatePreview();document.getElementById('llgsThemeSummary').textContent=({dark:'Dark',light:'Light',system:'Device'}[saved.platform_identity.default_theme]||'Dark');};
    const fillVisibility=()=>{for(const [k,v] of Object.entries(saved.visibility_policies)){const el=visibilityForm.elements.namedItem(k);if(el)el.checked=!!v;}};
    identityForm.addEventListener('input',updatePreview);
    const readSettings=async()=>{
      const {data,error}=await supabase.from('learnloop_platform_settings').select('setting_key,setting_value').in('setting_key',['platform_identity','visibility_policies']);
      if(error)throw error;
      (data||[]).forEach(row=>{if(row.setting_key==='platform_identity'&&row.setting_value&&typeof row.setting_value==='object')saved.platform_identity={...defaults.platform_identity,...row.setting_value};if(row.setting_key==='visibility_policies'&&row.setting_value&&typeof row.setting_value==='object')saved.visibility_policies={...defaults.visibility_policies,...row.setting_value};});
      fillIdentity();fillVisibility();document.getElementById('llgsSavedGroups').textContent=String((data||[]).length)+' / 2';
    };
    const saveGroup=async(key,value,messageId,button)=>{
      button.disabled=true;const original=button.textContent;button.textContent='Saving…';setMsg(messageId,'');
      try{
        const {error}=await supabase.from('learnloop_platform_settings').upsert({setting_key:key,setting_value:value,updated_by:llOpsState.user.id,updated_at:new Date().toISOString()},{onConflict:'setting_key'});
        if(error)throw error;
        saved[key]=value;
        const audit=await supabase.from('committee_v2_audit_log').insert({actor_user_id:llOpsState.user.id,action:`Updated global ${key.replace('_',' ')} settings`,entity_type:'platform_setting',entity_id:null,details:{setting_key:key,changed_fields:Object.keys(value)}});
        if(audit.error)console.warn('Settings saved but audit event could not be recorded:',audit.error.message);
        setMsg(messageId,'Settings saved successfully.');document.getElementById('llgsSavedGroups').textContent='2 / 2';
        if(key==='platform_identity'){document.getElementById('llgsThemeSummary').textContent=({dark:'Dark',light:'Light',system:'Device'}[value.default_theme]||'Dark');updatePreview();}
      }catch(error){console.error('Global settings save failed:',error);setMsg(messageId,'Could not save settings: '+error.message,true);}
      finally{button.disabled=false;button.textContent=original;}
    };
    identityForm.addEventListener('submit',e=>{e.preventDefault();const v=Object.fromEntries(new FormData(identityForm));v.platform_name=String(v.platform_name||'').trim();v.logo_url=String(v.logo_url||'').trim()||'/learnloop-icon.png.png';if(!v.platform_name){setMsg('llgsIdentityMessage','Platform name is required.',true);return;}saveGroup('platform_identity',v,'llgsIdentityMessage',identityForm.querySelector('[type="submit"]'));});
    visibilityForm.addEventListener('submit',e=>{e.preventDefault();const v={};for(const el of visibilityForm.querySelectorAll('input[type="checkbox"]'))v[el.name]=el.checked;saveGroup('visibility_policies',v,'llgsVisibilityMessage',visibilityForm.querySelector('[type="submit"]'));});
    section.querySelectorAll('[data-llgs-reset]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.llgsReset==='identity')fillIdentity();else fillVisibility();setMsg(b.dataset.llgsReset==='identity'?'llgsIdentityMessage':'llgsVisibilityMessage','Unsaved changes reset to the last saved values.');}));
    const adminSearchForm=document.getElementById('llgsAdminSearchForm');
    const adminAssignForm=document.getElementById('llgsAdminAssignForm');
    const safeText=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    adminSearchForm.addEventListener('submit',async e=>{
      e.preventDefault();const query=String(new FormData(adminSearchForm).get('query')||'').trim();const box=document.getElementById('llgsAdminSearchResults');box.textContent='Searching…';
      try{const {data,error}=await supabase.rpc('learnloop_admin_search_users',{p_query:query,p_limit:20});if(error)throw error;if(!data?.length){box.textContent='No matching accounts found.';return;}box.innerHTML=`<table class="llgs-table"><thead><tr><th>Account</th><th>Email</th><th>Account ID</th><th>Action</th></tr></thead><tbody>${data.map(u=>`<tr><td><div class="llgs-person"><span class="llgs-avatar">${safeText((u.display_name||u.email||'U').slice(0,1).toUpperCase())}</span><b>${safeText(u.display_name||u.email||u.user_id)}</b></div></td><td>${safeText(u.email||'No email')}</td><td><small>${safeText(u.user_id)}</small></td><td><button type="button" class="llgs-btn" data-select-admin="${safeText(u.user_id)}" data-admin-label="${safeText((u.display_name||u.email||u.user_id)+' · '+(u.email||''))}">Select</button></td></tr>`).join('')}</tbody></table>`;box.querySelectorAll('[data-select-admin]').forEach(b=>b.addEventListener('click',()=>{document.getElementById('llgsAdminSelectedId').value=b.dataset.selectAdmin;document.getElementById('llgsAdminSelectedUser').value=b.dataset.adminLabel;setMsg('llgsAdminAssignMessage','Account selected. Choose a role and scope.');}));}
      catch(error){box.textContent='Account search unavailable: '+error.message;}
    });
    adminAssignForm.addEventListener('submit',async e=>{
      e.preventDefault();const userId=document.getElementById('llgsAdminSelectedId').value;const roleKey=document.getElementById('llgsAdminRole').value;const scopeKey=document.getElementById('llgsAdminScope').value;const msg=document.getElementById('llgsAdminAssignMessage');if(!userId){setMsg('llgsAdminAssignMessage','Search and select an account first.',true);return;}const btn=adminAssignForm.querySelector('[type="submit"]');btn.disabled=true;
      try{const {error}=await supabase.from('learnloop_admin_assignments').upsert({user_id:userId,role_key:roleKey,scope_key:scopeKey,status:'active',assigned_by:llOpsState.user.id,updated_at:new Date().toISOString()},{onConflict:'user_id,role_key,scope_key'});if(error)throw error;setMsg('llgsAdminAssignMessage','Role assignment saved. It grants only permissions enforced by the matching server-side checks.');await loadAdminAssignments();await writeSettingsAudit('Assigned '+roleKey+' to '+userId);}
      catch(error){setMsg('llgsAdminAssignMessage','Could not save assignment: '+error.message,true);}finally{btn.disabled=false;}
    });
    async function loadAdminAssignments(){const box=document.getElementById('llgsAdminAssignments');try{const {data,error}=await supabase.from('learnloop_admin_assignments').select('id,user_id,role_key,scope_key,status,created_at').order('created_at',{ascending:false}).limit(100);if(error)throw error;if(!data?.length){box.textContent='No delegated administrators have been assigned.';return;}box.innerHTML=`<table class="llgs-table"><thead><tr><th>Assigned role</th><th>User ID</th><th>Scope</th><th>Status</th><th>Action</th></tr></thead><tbody>${data.map(a=>`<tr><td><b style="text-transform:capitalize">${safeText(a.role_key.replaceAll('_',' '))}</b></td><td><small>${safeText(a.user_id)}</small></td><td>${safeText(a.scope_key)}</td><td><span class="llgs-pill ${a.status==='active'?'':'pending'}">${safeText(a.status)}</span></td><td><button type="button" class="llgs-btn" data-toggle-assignment="${safeText(a.id)}" data-next-status="${a.status==='active'?'suspended':'active'}">${a.status==='active'?'Suspend':'Reactivate'}</button></td></tr>`).join('')}</tbody></table>`;box.querySelectorAll('[data-toggle-assignment]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;try{const {error}=await supabase.from('learnloop_admin_assignments').update({status:b.dataset.nextStatus,updated_at:new Date().toISOString()}).eq('id',b.dataset.toggleAssignment);if(error)throw error;await loadAdminAssignments();await writeSettingsAudit('Changed delegated administrator status to '+b.dataset.nextStatus);}catch(error){box.insertAdjacentHTML('afterbegin',`<p class="llgs-message error">${safeText(error.message)}</p>`);} }));}catch(error){box.textContent='Could not load assignments: '+error.message;}}
    async function loadIntegrations(){const box=document.getElementById('llgsIntegrationList');try{const {data,error}=await supabase.from('learnloop_integrations').select('provider_key,display_name,auth_method,scopes,is_enabled,connection_status,setup_note').order('display_name');if(error)throw error;box.innerHTML=(data||[]).map(i=>{const connected=i.connection_status==='connected';const initials=(i.display_name||i.provider_key).split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();return `<article class="llgs-app-card ${connected?'connected':''}"><span class="llgs-app-icon">${safeText(initials)}</span><div class="llgs-app-meta"><b>${safeText(i.display_name)}</b><small>${safeText(i.auth_method.toUpperCase())} · ${safeText((i.scopes||[]).join(', ')||'Scopes not configured')}</small><span class="llgs-app-state ${connected?'':'off'}">● ${safeText(connected?'Connected':i.connection_status==='error'?'Connection error':i.connection_status==='pending'?'Awaiting callback':'Not connected')}</span></div><label class="llgs-app-action"><input type="checkbox" data-integration-enabled="${safeText(i.provider_key)}" ${i.is_enabled?'checked':''} style="accent-color:#6554e8"> ${i.is_enabled?'Enabled':'Enable'}</label></article>`;}).join('')||'<div class="llgs-empty">No integration providers configured.</div>';const connectedCount=(data||[]).filter(i=>i.connection_status==='connected').length;const count=document.getElementById('llgsConnectedCount');if(count)count.textContent=`Connected · ${connectedCount}`;box.querySelectorAll('[data-integration-enabled]').forEach(input=>input.addEventListener('change',async()=>{input.disabled=true;try{const {error}=await supabase.from('learnloop_integrations').update({is_enabled:input.checked,updated_by:llOpsState.user.id,updated_at:new Date().toISOString()}).eq('provider_key',input.dataset.integrationEnabled);if(error)throw error;await writeSettingsAudit('Changed integration availability: '+input.dataset.integrationEnabled);}catch(error){input.checked=!input.checked;setMsg('llgsGlobalMessage','Could not update integration: '+error.message,true);}finally{input.disabled=false;}}));}catch(error){box.textContent='Integration registry unavailable: '+error.message;}}
    async function writeSettingsAudit(action){try{const {error}=await supabase.from('committee_v2_audit_log').insert({actor_user_id:llOpsState.user.id,action,entity_type:'platform_settings',entity_id:null,details:{source:'global_settings_centre'}});if(error)console.warn('Audit entry was not recorded:',error.message);}catch(e){console.warn('Audit write failed:',e.message);}}
    await readSettings();
    await Promise.all([loadAdminAssignments(),loadIntegrations()]);
  }catch(error){console.error('Global Settings Centre failed:',error);section.innerHTML=`<div class="llgs"><article class="llgs-card"><span class="llgs-kicker">Global settings</span><h1>Settings Centre could not load</h1><p>${escapeHTML(error.message)}</p><div class="llgs-callout">If the settings database table has not been created yet, run the supplied <b>learnloop-platform-settings-phase1.sql</b> migration in Supabase, then refresh this page.</div></article></div>`;}
}


async function startCommitteeV2() {
  // Run each startup operation independently.
  // One failure must not prevent the other workspace features from loading.
  async function safeStartup(name, task) {
    try {
      await task();
    } catch (error) {
      console.error(`${name} failed:`, error);
    }
  }

  // 1. Install essential interface elements first.
  installChartStyles();

  await safeStartup(
    "Committee account menu",
    () => installCommitteeAccountMenu()
  );

  await safeStartup(
    "Host command centre",
    () => installHostCommandCentre()
  );

  await safeStartup(
    "Governance workspace",
    () => installGovernanceWorkspace()
  );

  await safeStartup(
    "Committee members workspace",
    () => installCommitteeMembersWorkspace()
  );

  await safeStartup(
    "Appointments workspace",
    () => installAppointmentsWorkspace()
  );

  await safeStartup(
    "Departments and teams workspace",
    () => installDepartmentWorkspace()
  );

  await safeStartup("Projects and tasks workspace", () => installProjectsWorkspace());
  await safeStartup("Meetings and attendance workspace", () => installMeetingsWorkspace());
  await safeStartup("Documents and announcements workspace", () => installAnnouncementsWorkspace());
  await safeStartup("Upgrades and LearnLoop Verified centre", () => installUpgradeCentre());
  await safeStartup("Responsibilities and duties workspace", () => installResponsibilitiesWorkspace());
  await safeStartup("Reports and performance workspace", () => installPerformanceWorkspace());
  await safeStartup("Decisions and resolutions workspace", () => installDecisionsWorkspace());
  await safeStartup("Certificates and resolutions workspace", () => installCertificatesWorkspace());
  await safeStartup("Platform Administration workspace", () => installPlatformAdministrationWorkspace());
  await safeStartup("Global Settings Centre", () => installGlobalSettingsCentre());
  renumberCommitteeNavigation();

  await safeStartup(
    "Office holder workspaces",
    () => installOfficeHolderWorkspaces()
  );

  await safeStartup(
    "Recruitment workspace",
    () => installRecruitmentWorkspace()
  );

  await safeStartup(
    "Teacher support inbox",
    () => installTeacherSupportInbox()
  );

  await safeStartup(
    "Host access directory",
    () => renderHostAccessDirectory()
  );

  // 2. Load dashboard data separately.
  await safeStartup(
    "Committee analytics",
    () => loadCommitteeAnalytics()
  );

  // 3. Load audit activity independently.
  await safeStartup(
    "Host audit activity",
    async () => {
      await loadHostAuditActivity();
    }
  );

  // 4. Refresh dashboard data when the user returns to the tab.
  if (!window.__llCommitteeVisibilityHandlerInstalled) {
    window.__llCommitteeVisibilityHandlerInstalled = true;

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        safeStartup(
          "Committee analytics refresh",
          () => loadCommitteeAnalytics()
        );
      }
    });
  }

  // 5. Periodic dashboard refresh.
  if (!window.__llCommitteeRefreshInstalled) {
    window.__llCommitteeRefreshInstalled = true;

    window.setInterval(() => {
      safeStartup(
        "Periodic committee analytics refresh",
        () => loadCommitteeAnalytics()
      );
    }, 60000);
  }

  console.info("LearnLoop Committee workspace startup completed.");
}

startCommitteeV2();


// ============================================
// UNIVERSAL COMMITTEE RIGHT-SIDE FORM DRAWERS
// Every workspace form opens from the right; existing form listeners and IDs are preserved.
(function installCommitteeFormDrawers(){
  if (window.__llCommitteeFormDrawersInstalled) return;
  window.__llCommitteeFormDrawersInstalled = true;
  const root = document.createElement("div");
  root.className = "ll-form-drawer-root";
  root.innerHTML = `<div class="ll-form-drawer-backdrop" data-form-drawer-close></div><aside class="ll-form-drawer" role="dialog" aria-modal="true" aria-labelledby="llFormDrawerTitle"><header class="ll-form-drawer-head"><div><small>Committee workspace</small><h2 id="llFormDrawerTitle">Complete form</h2></div><button type="button" class="ll-form-drawer-close" aria-label="Close form" data-form-drawer-close>×</button></header><div class="ll-form-drawer-body" id="llFormDrawerBody"></div></aside>`;
  document.body.appendChild(root);
  const body = root.querySelector("#llFormDrawerBody");
  let activeForm = null, placeholder = null, activeTrigger = null;
  const labelFor = form => {
    const explicit = form.dataset.drawerTitle;
    if (explicit) return explicit;
    const id = form.id || "";
    const labels = {recruitmentVacancyForm:"Create or publish vacancy",departmentForm:"Create department",departmentTeamForm:"Create department team",departmentAppointmentForm:"Record department appointment",grantAppointmentForm:"Record appointment",officeAssistantForm:"Assign office assistant",governanceEditForm:"Edit governance position",hostGrantAccessForm:"Grant committee access",financeRecordForm:"Record finance item",safeguardingCaseForm:"Record safeguarding case",llMeetingForm:"Schedule meeting",llAttendanceForm:"Record meeting attendance",llAnnouncementForm:"Publish announcement",llDocumentForm:"Upload committee document",llKpiForm:"Record performance indicator",llBudgetForm:"Create budget",llTransactionForm:"Record financial transaction"};
    return labels[id] || id.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase()) || "Complete form";
  };
  const open = (form, trigger) => {
    if (!form || !form.isConnected) return;
    if (activeForm && activeForm !== form) close();
    activeForm = form; activeTrigger = trigger || null;
    placeholder = document.createComment("committee-form-location");
    form.parentNode.insertBefore(placeholder, form);
    form.classList.add("ll-form-in-drawer");
    form.hidden = false;
    body.appendChild(form);
    root.querySelector("#llFormDrawerTitle").textContent = labelFor(form);
    root.classList.add("open"); document.body.classList.add("ll-form-drawer-open");
    const first = form.querySelector("input:not([type=hidden]),select,textarea,button:not([type=button])");
    setTimeout(()=>first?.focus({preventScroll:true}),80);
  };
  const close = () => {
    if (activeForm && placeholder?.parentNode) {
      placeholder.parentNode.insertBefore(activeForm, placeholder);
      placeholder.remove();
      activeForm.classList.remove("ll-form-in-drawer");
      activeForm.hidden = true;
    }
    activeForm = null; placeholder = null;
    root.classList.remove("open"); document.body.classList.remove("ll-form-drawer-open");
    activeTrigger?.focus?.(); activeTrigger = null;
  };
  root.addEventListener("click", e => { if (e.target.closest("[data-form-drawer-close]")) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("open")) close(); });
  document.addEventListener("click", e => {
    const trigger = e.target.closest("[data-form-drawer-open]");
    if (!trigger) return;
    const form = document.getElementById(trigger.dataset.formDrawerOpen);
    if (form) { e.preventDefault(); open(form, trigger); }
  });
  document.addEventListener("reset", e => { if (e.target === activeForm) setTimeout(close, 0); }, true);
  const enhance = scope => {
    const forms = scope.matches?.("form") ? [scope] : [...(scope.querySelectorAll?.("form") || [])];
    forms.forEach(form => {
      if (!form.id || form.dataset.drawerManaged === "true") return;
      const section = form.closest(".workspace-section") || form.closest("#hostCommandCentre,#governance,#departments,#projects,#meetings,#announcements,#performance");
      if (!section) return;
      if (/login|sign.?in|password|reset/i.test(form.id)) return;
      form.dataset.drawerManaged = "true";
      const trigger = document.createElement("button");
      trigger.type = "button"; trigger.className = "ll-drawer-form-trigger";
      trigger.dataset.formDrawerOpen = form.id;
      trigger.textContent = "＋ Open " + labelFor(form);
      form.parentNode.insertBefore(trigger, form);
      form.hidden = true;
    });
  };
  enhance(document);
  const observer = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => { if (node.nodeType === 1) enhance(node); })));
  observer.observe(document.body,{childList:true,subtree:true});
  window.LearnLoopCommitteeFormDrawer = {open,close};
})();

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installRecruitmentInteractions, {once:true}); else installRecruitmentInteractions();
