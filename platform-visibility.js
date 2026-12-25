import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./src/config.js";

/*
 * LearnLoop Rwanda — public visibility policy consumer (Phase 2)
 * This module reads only the safe, public visibility projection returned by
 * get_learnloop_public_visibility(). It never reads the Host-only settings table.
 * Public display controls are not authorization controls: private data must
 * remain protected by Supabase RLS and Storage policies.
 */

const DEFAULTS = Object.freeze({
  public_school_directory: true,
  public_teacher_profiles: false,
  public_learning_previews: true,
  public_announcements: true,
  public_career_vacancies: true,
  public_feed_previews: true,
  public_platform_statistics: false,
  public_committee_directory: false
});

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
});

const STYLE_ID = "ll-public-visibility-style";
function installStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .ll-global-visibility-hidden{display:none!important}
    .ll-public-policy-status{display:flex;align-items:flex-start;gap:12px;margin:14px 0;padding:13px 15px;border:1px solid rgba(128,112,255,.28);border-radius:14px;background:linear-gradient(135deg,rgba(85,72,232,.13),rgba(32,184,153,.07));color:inherit;font:inherit}
    .ll-public-policy-status .ll-policy-icon{flex:0 0 30px;width:30px;height:30px;display:grid;place-items:center;border-radius:9px;background:rgba(128,112,255,.16);color:#a99eff;font-weight:800}
    .ll-public-policy-status strong{display:block;font-size:13px;margin-bottom:3px}
    .ll-public-policy-status span{display:block;font-size:12px;line-height:1.55;opacity:.78}
  `;
  document.head.append(style);
}

function setVisibility(selector, visible, policyKey) {
  document.querySelectorAll(selector).forEach((element) => {
    element.classList.toggle("ll-global-visibility-hidden", !visible);
    element.dataset.llVisibilityPolicy = policyKey;
    element.dataset.llVisibilityAllowed = String(visible);
    if (!visible) element.setAttribute("aria-hidden", "true");
    else element.removeAttribute("aria-hidden");
  });
}

function applyPublicVisibility(policies) {
  // Existing public homepage modules with a direct, unambiguous match.
  setVisibility("#ll-public-stats", policies.public_platform_statistics, "public_platform_statistics");
  setVisibility("#ll-learning-experiences", policies.public_learning_previews, "public_learning_previews");
  setVisibility("#ll-community", policies.public_feed_previews, "public_feed_previews");
  if (!policies.public_learning_previews) {
    document.querySelectorAll('a[href="#ll-academy"], a[href="#ll-library"], a[href="#ll-video-learning"], a[href="#ll-community"]').forEach((link) => {
      const item = link.closest("li") || link;
      item.classList.add("ll-global-visibility-hidden");
      item.dataset.llVisibilityPolicy = "public_learning_previews";
    });
  }

  // Future/optional public directory and announcement surfaces. These selectors
  // intentionally do not target private portal records or internal navigation.
  setVisibility(
    '[data-public-school-directory], #publicSchoolDirectory, .public-school-directory',
    policies.public_school_directory,
    "public_school_directory"
  );
  setVisibility(
    '[data-public-teacher-profiles], #publicTeacherProfiles, .public-teacher-profiles',
    policies.public_teacher_profiles,
    "public_teacher_profiles"
  );
  setVisibility(
    '[data-public-announcements], #publicAnnouncements, .public-announcements',
    policies.public_announcements,
    "public_announcements"
  );
  setVisibility(
    '[data-public-committee-directory], #publicCommitteeDirectory, .public-committee-directory',
    policies.public_committee_directory,
    "public_committee_directory"
  );
  setVisibility(
    '[data-public-feed-preview], #publicFeedPreview, .public-feed-preview',
    policies.public_feed_previews,
    "public_feed_previews"
  );

  // Careers links are a public entry point to vacancies. Hiding them does not
  // revoke applicant access or alter application records.
  document.querySelectorAll('a[href*="careers.html"]').forEach((link) => {
    const visible = policies.public_career_vacancies;
    const item = link.closest("li") || link;
    item.classList.toggle("ll-global-visibility-hidden", !visible);
    item.dataset.llVisibilityPolicy = "public_career_vacancies";
    item.dataset.llVisibilityAllowed = String(visible);
    if (!visible) item.setAttribute("aria-hidden", "true");
    else item.removeAttribute("aria-hidden");
  });
}

function addWorkspacePolicyStatus(policies) {
  const path = location.pathname.toLowerCase();
  let target = null;
  let key = null;
  let title = "Public directory policy";
  let description = "This global setting controls whether approved public listings may appear. It does not publish individual records automatically.";

  if (path.endsWith("school.html")) {
    target = document.querySelector("#dashboardWorkspace");
    key = "public_school_directory";
    title = "Public school directory policy";
  } else if (path.endsWith("teacher.html")) {
    target = document.querySelector("#portalLayout .content");
    key = "public_teacher_profiles";
    title = "Public teacher profile policy";
  } else if (path.endsWith("committee.html")) {
    target = document.querySelector("#overview");
    key = "public_committee_directory";
    title = "Public committee directory policy";
  }
  if (!target || !key || target.querySelector("[data-ll-public-policy-status]")) return;

  const allowed = !!policies[key];
  const note = document.createElement("aside");
  note.className = "ll-public-policy-status";
  note.dataset.llPublicPolicyStatus = key;
  note.innerHTML = `<span class="ll-policy-icon">${allowed ? "✓" : "—"}</span><div><strong>${title}: ${allowed ? "allowed by global policy" : "not currently allowed"}</strong><span>${description}</span></div>`;
  if (path.endsWith("teacher.html")) {
    const anchor = target.querySelector("#teacherDashboardMetrics");
    if (anchor) target.insertBefore(note, anchor);
    else target.prepend(note);
  } else if (target.firstElementChild) {
    target.insertBefore(note, target.firstElementChild.nextSibling);
  } else {
    target.append(note);
  }
}

async function loadPolicies() {
  try {
    const { data, error } = await supabase.rpc("get_learnloop_public_visibility");
    if (error) throw error;
    const supplied = data && typeof data === "object" && !Array.isArray(data) ? data : {};
    return { ...DEFAULTS, ...Object.fromEntries(Object.keys(DEFAULTS).map((key) => [key, typeof supplied[key] === "boolean" ? supplied[key] : DEFAULTS[key]])) };
  } catch (error) {
    console.warn("LearnLoop public visibility settings could not be loaded; safe defaults are being used.", error);
    return { ...DEFAULTS };
  }
}

installStyles();
window.LearnLoopVisibilityReady = loadPolicies().then((policies) => {
  window.LearnLoopPublicVisibility = Object.freeze({ ...policies });
  applyPublicVisibility(policies);
  addWorkspacePolicyStatus(policies);
  return window.LearnLoopPublicVisibility;
});
