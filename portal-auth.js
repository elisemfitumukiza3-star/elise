
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./src/config.js";

/* =========================================================
   LEARNLOOP PORTAL AUTHENTICATION
   Supports both Teacher Portal and School Portal.
   Restores existing sessions after page refresh.
========================================================= */

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

window.learnLoopPortalSupabase = supabase;

const portal = location.pathname.endsWith("school.html")
  ? "school"
  : "teacher";

/* =========================================================
   AUTHENTICATION SCREEN STYLING
========================================================= */

const style = document.createElement("style");

style.textContent = `
  .portal-auth-overlay {
    --accent: ${portal === "school" ? "#e9b957" : "#35b99e"};
    position: fixed;
    inset: 0;
    z-index: 99999;
    display: grid;
    grid-template-columns: 1fr 430px;
    align-items: center;
    gap: 60px;
    padding: 6%;
    overflow-y: auto;
    background:
      linear-gradient(90deg,rgba(3,15,29,.88),rgba(3,15,29,.48)),
      url("${portal === "school"
        ? "https://images.unsplash.com/photo-1562774053-701939374585?w=2000"
        : "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=2000"}")
      center/cover no-repeat;
    font-family: Arial, sans-serif;
  }

  .portal-auth-copy {
    color: white;
    max-width: 650px;
  }

  .portal-auth-brand {
    font-size: 30px;
    font-weight: 900;
    margin-bottom: 55px;
  }

  .portal-auth-brand span {
    color: var(--accent);
  }

  .portal-auth-copy small {
    color: var(--accent);
    font-weight: bold;
    letter-spacing: 3px;
  }

  .portal-auth-copy h1 {
    font-size: clamp(38px,5vw,65px);
    line-height: 1.08;
    margin: 20px 0;
  }

  .portal-auth-copy p {
    color: #e5edf5;
    font-size: 16px;
    line-height: 1.8;
    max-width: 520px;
  }

  .portal-auth-card {
    box-sizing: border-box;
    width: 100%;
    padding: 38px;
    border-radius: 22px;
    background: rgba(255,255,255,.96);
    box-shadow: 0 25px 80px #0006;
    color: #142b42;
  }

  .portal-auth-card h2 {
    font-size: 29px;
    margin: 12px 0;
  }

  .portal-auth-card p {
    color: #687586;
    line-height: 1.6;
  }

  .portal-auth-card label {
    display: block;
    margin: 18px 0 7px;
    font-size: 13px;
    font-weight: bold;
  }

  .portal-auth-card input {
    display: block;
    width: 100%;
    box-sizing: border-box;
    padding: 15px;
    border: 1px solid #d8dee7;
    border-radius: 10px;
    font-size: 14px;
  }

  .portal-auth-card input:focus {
    outline: 2px solid var(--accent);
    border-color: var(--accent);
  }

  .portal-auth-card button {
    width: 100%;
    padding: 16px;
    margin-top: 24px;
    border: 0;
    border-radius: 10px;
    cursor: pointer;
    background: ${portal === "school" ? "#c99b36" : "#168b78"};
    color: white;
    font-weight: bold;
    font-size: 15px;
  }

  .portal-auth-card button:disabled {
    opacity: .65;
    cursor: not-allowed;
  }

  .portal-auth-message {
    min-height: 22px;
    font-size: 13px;
    overflow-wrap: anywhere;
  }

  .portal-auth-overlay[hidden] {
    display: none;
  }

  body.portal-locked .app,
  body.portal-locked main,
  body.portal-locked .sidebar,
  body.portal-locked .portal-layout {
    visibility: hidden !important;
  }

  @media(max-width: 760px) {
    .portal-auth-overlay {
      grid-template-columns: 1fr;
      gap: 25px;
      padding: 25px 18px;
    }

    .portal-auth-brand {
      margin-bottom: 20px;
    }

    .portal-auth-copy h1 {
      font-size: 35px;
    }

    .portal-auth-card {
      max-width: 480px;
      margin: auto;
      padding: 27px;
    }
  }
`;

document.head.appendChild(style);

/* =========================================================
   INITIAL LOCK
   Keep portal content hidden until access is verified.
========================================================= */

document.body.classList.add("portal-locked");

const overlay = document.createElement("div");
overlay.className = "portal-auth-overlay";

overlay.innerHTML = `
  <div class="portal-auth-copy">
    <div class="portal-auth-brand">LearnLoop<span>®</span></div>

    <small>
      ${portal === "school"
        ? "LEARNLOOP INSTITUTIONAL NETWORK"
        : "LEARNLOOP EDUCATION NETWORK"}
    </small>

    <h1>
      ${portal === "school"
        ? "Lead your institution. Shape the future."
        : "Teach with purpose. Inspire progress."}
    </h1>

    <p>
      ${portal === "school"
        ? "Manage your institution, empower educators and support every learner through one connected workspace."
        : "Manage your classes, lessons, assessments and student progress through one professional teaching workspace."}
    </p>
  </div>

  <section class="portal-auth-card">
    <h2>Welcome back</h2>
    <p>Sign in with your approved ${portal} account.</p>

    <form id="portalLoginForm">
      <label for="portalEmail">Email address</label>

      <input
        id="portalEmail"
        type="email"
        placeholder="Enter your email address"
        required
        autocomplete="username"
      >

      <label for="portalPassword">Password</label>

      <input
        id="portalPassword"
        type="password"
        placeholder="Enter your password"
        required
        autocomplete="current-password"
      >

      <button
        type="button"
        id="portalForgotPasswordButton"
        style="background:transparent;color:#168b78;padding:8px 0;margin-top:8px;text-align:right;font-size:13px"
      >
        Forgot your password?
      </button>

      <button id="portalLoginButton" type="submit">
        Sign In
      </button>
    </form>

    <p id="portalAuthMessage"
       class="portal-auth-message"
       role="status"></p>

    <p style="text-align:center;font-size:11px">
      LearnLoop · LEARN • SHARE • GROW
    </p>
  </section>
`;

document.body.appendChild(overlay);

/* =========================================================
   ELEMENT REFERENCES
========================================================= */

const form = document.getElementById("portalLoginForm");
const message = document.getElementById("portalAuthMessage");
const loginButton = document.getElementById("portalLoginButton");

function showMessage(text) {
  message.textContent = text || "";
}

/* =========================================================
   AUTHENTICATION STATE
========================================================= */

let authRevision = 0;
let authorizedUserId = null;
let pendingAuthorizationUserId = null;
let pendingAuthorizationPromise = null;

function lockPortal(messageText = "") {
  authRevision++;
  authorizedUserId = null;

  document.documentElement.dataset.portalAuthorized = "false";
  document.body.dataset.portalAuthorized = "false";

  document.body.classList.add("portal-locked");
  overlay.hidden = false;

  if (messageText) {
    showMessage(messageText);
  }
}

/* =========================================================
   PASSWORD RESET
========================================================= */

async function sendPortalPasswordReset() {
  const email = document.getElementById("portalEmail").value.trim();
  const button = document.getElementById("portalForgotPasswordButton");

  if (!email) {
    showMessage("Enter your account email address first.");
    document.getElementById("portalEmail").focus();
    return;
  }

  button.disabled = true;
  button.textContent = "Sending...";

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password.html`
    });

    if (error) throw error;

    showMessage(
      "If an account exists for that email, a password reset link has been sent. Check your inbox."
    );
  } catch (error) {
    showMessage(error.message || "Unable to send the password reset email.");
  } finally {
    button.disabled = false;
    button.textContent = "Forgot your password?";
  }
}

document
  .getElementById("portalForgotPasswordButton")
  .addEventListener("click", sendPortalPasswordReset);

/* =========================================================
   VERIFY SCHOOL OR TEACHER AUTHORIZATION

   IMPORTANT:
   Existing database approval checks are preserved.
========================================================= */

async function authorize(user) {
  if (!user) {
    lockPortal();
    return;
  }

  const revision = ++authRevision;

  lockPortalForVerification();

  let access = null;
  let displayName = "";

  if (portal === "school") {

    const { data, error } = await supabase
      .from("schools")
      .select("id, school_name, email, location, logo_url, status, profile_data")
      .eq("owner_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (revision !== authRevision) return;

    if (error) {
      showMessage("Unable to verify this school account. Please try again.");
      return;
    }

    access = data;
    displayName = data?.school_name || "";

  } else {

    const { data: registeredTeacher, error: teacherError } = await supabase
      .from("teachers")
      .select("id, user_id, full_name, subject, school_id, status")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (revision !== authRevision) return;

    if (teacherError) {
      showMessage("Unable to verify this teacher account. Please try again.");
      return;
    }

    if (registeredTeacher) {

      access = registeredTeacher;
      displayName = registeredTeacher.full_name || "";

    } else {

      const { data: schoolTeacher, error: staffError } = await supabase
        .from("school_staff")
        .select("id, school_id, full_name, position, access_role, account_status, status")
        .eq("user_id", user.id)
        .eq("account_status", "active")
        .eq("status", "active")
        .maybeSingle();

      if (revision !== authRevision) return;

      if (staffError) {
        showMessage("Unable to verify this teacher account. Please try again.");
        return;
      }

      access = schoolTeacher;
      displayName = schoolTeacher?.full_name || "";
    }
  }

  if (revision !== authRevision) return;

  if (!access) {
    showMessage(
      "This account is not approved for this portal. Contact the relevant school or administrator."
    );
    return;
  }

  /* Authorization successful */

  authorizedUserId = user.id;

  document.documentElement.dataset.portalAuthorized = "true";
  document.body.dataset.portalAuthorized = "true";

  overlay.hidden = true;
  document.body.classList.remove("portal-locked");

  showMessage("");

  window.dispatchEvent(new CustomEvent("portal:authorized", {
    detail: {
      portal,
      user,
      access,
      displayName
    }
  }));
}

/* Lock while checking database authorization. */
function lockPortalForVerification() {
  document.body.classList.add("portal-locked");
  overlay.hidden = false;
  showMessage("Restoring your session and checking portal access...");
}

/* =========================================================
   HANDLE EXISTING OR NEW SUPABASE SESSIONS
========================================================= */

async function handleSession(session) {
  const user = session?.user;

  if (!user) {
    pendingAuthorizationUserId = null;
    pendingAuthorizationPromise = null;
    lockPortal();
    return;
  }

  /* Already authorized in this page session. */
  if (
    authorizedUserId === user.id &&
    document.body.dataset.portalAuthorized === "true"
  ) {
    return;
  }

  /* Avoid duplicate authorization queries for the same user. */
  if (
    pendingAuthorizationUserId === user.id &&
    pendingAuthorizationPromise
  ) {
    return pendingAuthorizationPromise;
  }

  pendingAuthorizationUserId = user.id;

  const task = authorize(user);
  pendingAuthorizationPromise = task;

  try {
    await task;
  } finally {
    if (pendingAuthorizationPromise === task) {
      pendingAuthorizationUserId = null;
      pendingAuthorizationPromise = null;
    }
  }
}

/* =========================================================
   RESTORE SESSION AUTOMATICALLY AFTER PAGE RELOAD

   This is the important correction.
========================================================= */

supabase.auth.onAuthStateChange((event, session) => {

  if (event === "SIGNED_OUT" || !session?.user) {
    pendingAuthorizationUserId = null;
    pendingAuthorizationPromise = null;
    lockPortal();
    return;
  }

  if (
    event === "SIGNED_IN" ||
    event === "TOKEN_REFRESHED" ||
    event === "USER_UPDATED"
  ) {
    /*
      Do not perform Supabase database queries directly
      inside the onAuthStateChange callback.
    */
    setTimeout(() => {
      handleSession(session);
    }, 0);
  }
});

/* =========================================================
   CHECK THE STORED SESSION WHEN THE PAGE LOADS
========================================================= */

async function restorePortalSession() {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      showMessage("Unable to restore your session. Please sign in again.");
      return;
    }

    if (data?.session?.user) {
      await handleSession(data.session);
    } else {
      lockPortal();
    }

  } catch (error) {
    console.error("Portal session restoration error:", error);
    showMessage("Unable to restore your session. Please sign in again.");
  }
}

/* =========================================================
   LOGIN FORM
========================================================= */

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginButton.disabled = true;
  loginButton.textContent = "Signing in...";
  showMessage("");

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: document.getElementById("portalEmail").value.trim(),
      password: document.getElementById("portalPassword").value
    });

    if (error) {
      showMessage(error.message);
      return;
    }

    await handleSession(data.session);

  } catch (error) {
    console.error("Portal login error:", error);
    showMessage(error.message || "Unable to sign in. Please try again.");

  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Sign In";
  }
});

/* =========================================================
   START SESSION RESTORATION
========================================================= */

lockPortal();
restorePortalSession();
