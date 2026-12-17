
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./src/config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

window.learnLoopPortalSupabase = supabase;

const style = document.createElement("style");
style.textContent = `
.portal-auth-overlay{--accent:#49d6bd;position:fixed;inset:0;z-index:99999;display:grid;grid-template-columns:1fr 430px;align-items:center;gap:55px;padding:6%;overflow:auto;background:linear-gradient(90deg,rgba(3,15,29,.9),rgba(3,15,29,.5)),url("https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=2000") center/cover no-repeat;font-family:Arial,sans-serif}
.portal-auth-copy{color:white;max-width:650px}.portal-auth-brand{font-size:30px;font-weight:900;margin-bottom:45px}.portal-auth-brand span{color:#49d6bd}.portal-auth-copy small{color:#49d6bd;font-weight:bold;letter-spacing:3px}.portal-auth-copy h1{font-size:clamp(38px,5vw,65px);line-height:1.08;margin:20px 0}.portal-auth-copy p{color:#e5edf5;line-height:1.8;max-width:520px}
.portal-auth-card{box-sizing:border-box;width:100%;padding:34px;border-radius:22px;background:#111b2e;color:#eef3ff;border:1px solid #34425c;box-shadow:0 25px 80px #0008}.portal-auth-card h2{font-size:27px;margin:8px 0}.portal-auth-card p{color:#aab7cf;line-height:1.6}.portal-auth-card label{display:block;margin:17px 0 7px;font-size:13px;font-weight:bold}.portal-auth-card input{display:block;width:100%;box-sizing:border-box;padding:14px;border:1px solid #34425c;border-radius:10px;background:#0b1424;color:white;font-size:14px}.portal-auth-card button{padding:13px;border:1px solid #34425c;border-radius:10px;cursor:pointer;color:white;font-weight:bold}.portal-auth-mode{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:17px 0}.portal-auth-mode button{background:#17243a}.portal-auth-mode button[aria-pressed=true]{background:#23443f;border-color:#49d6bd;color:#a9eadf}.portal-auth-submit{width:100%;margin-top:20px;background:#168b78;border:0!important}.portal-auth-message{min-height:38px;font-size:13px;overflow-wrap:anywhere}.portal-auth-overlay[hidden]{display:none}body.portal-locked #teacherApp,body.portal-locked #privateTeacherApp{visibility:hidden!important}
@media(max-width:760px){.portal-auth-overlay{grid-template-columns:1fr;gap:20px;padding:24px 17px}.portal-auth-brand{margin-bottom:14px}.portal-auth-copy h1{font-size:34px}.portal-auth-card{max-width:480px;margin:auto;padding:25px}}
`;
document.head.appendChild(style);
document.body.classList.add("portal-locked");

const overlay = document.createElement("div");
overlay.className = "portal-auth-overlay";
overlay.innerHTML = `
 <div class="portal-auth-copy">
  <div class="portal-auth-brand">LearnLoop<span>®</span></div>
  <small>LEARN • SHARE • GROW</small>
  <h1>Teach with purpose. Inspire progress.</h1>
  <p>One secure entry point for school-employed teachers and independent private teachers. Each workspace keeps its own records and permissions.</p>
 </div>
 <section class="portal-auth-card">
  <h2>Teacher sign in</h2>
  <p>Select the account type you want to access.</p>
  <div class="portal-auth-mode">
   <button type="button" id="modeSchool" aria-pressed="true">School teacher</button>
   <button type="button" id="modePrivate" aria-pressed="false">Private teacher</button>
  </div>
  <form id="portalLoginForm">
   <label for="portalEmail">Email address</label>
   <input id="portalEmail" type="email" required autocomplete="username" placeholder="you@example.com">
   <label for="portalPassword">Password</label>
   <input id="portalPassword" type="password" required autocomplete="current-password" placeholder="Your password">
   <button type="button" id="portalForgotPasswordButton" style="background:transparent;color:#8be2d2;border:0;padding:8px 0;margin-top:8px">Forgot your password?</button>
   <button class="portal-auth-submit" id="portalLoginButton" type="submit">Sign in</button>
  </form>
  <p id="portalAuthMessage" class="portal-auth-message" role="status"></p>
  <p style="text-align:center;font-size:11px">LearnLoop · LEARN • SHARE • GROW</p>
 </section>`;
document.body.appendChild(overlay);

const $ = id => document.getElementById(id);
const form = $("portalLoginForm");
const message = $("portalAuthMessage");
const loginButton = $("portalLoginButton");

let selectedMode = localStorage.getItem("ll_teacher_workspace_mode") === "private"
  ? "private"
  : "school";

let authAttempt = 0;

function setMode(mode) {
  selectedMode = mode;
  localStorage.setItem("ll_teacher_workspace_mode", mode);

  $("modeSchool").setAttribute("aria-pressed", String(mode === "school"));
  $("modePrivate").setAttribute("aria-pressed", String(mode === "private"));

  message.textContent = mode === "school"
    ? "Sign in with your active school staff account."
    : "Sign in with your approved private-teacher account.";
}

$("modeSchool").onclick = () => setMode("school");
$("modePrivate").onclick = () => setMode("private");
setMode(selectedMode);

function showMessage(text) {
  message.textContent = text;
}

async function resetPassword() {
  const email = $("portalEmail").value.trim();
  const button = $("portalForgotPasswordButton");

  if (!email) {
    showMessage("Enter your account email address first.");
    $("portalEmail").focus();
    return;
  }

  button.disabled = true;
  button.textContent = "Sending…";

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/reset-password.html`
    });

    if (error) throw error;

    showMessage("If an account exists for that email, a reset link has been sent.");
  } catch (e) {
    showMessage(e.message || "Unable to send the reset email.");
  } finally {
    button.disabled = false;
    button.textContent = "Forgot your password?";
  }
}

$("portalForgotPasswordButton").onclick = resetPassword;

async function authorize(user, mode = selectedMode) {
  if (!user) {
    authAttempt++;
    document.documentElement.dataset.portalAuthorized = "false";
    document.body.dataset.portalAuthorized = "false";
    document.body.classList.add("portal-locked");
    overlay.hidden = false;
    return;
  }

  const attempt = ++authAttempt;

  document.body.classList.add("portal-locked");
  overlay.hidden = false;

  showMessage(
    "Checking your " +
    (mode === "private" ? "private-teacher" : "school-teacher") +
    " access…"
  );

  try {
    let access = null;
    let displayName = "";

    if (mode === "private") {
      const { data: teacher, error: teacherError } = await supabase
        .from("teachers")
        .select("id,user_id,full_name,subject,school_id,status")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();

      if (attempt !== authAttempt) return;

      if (teacherError) {
        throw new Error(
          "Unable to verify your private-teacher record: " +
          teacherError.message
        );
      }

      if (!teacher) {
        throw new Error(
          "No active private-teacher record was found for this account. Check your teacher approval status."
        );
      }

      const { data: allowed, error: permissionError } =
        await supabase.rpc("private_teacher_can_manage");

      if (attempt !== authAttempt) return;

      if (permissionError) {
        throw new Error(
          "The private-teacher approval check failed: " +
          permissionError.message
        );
      }

      if (allowed !== true) {
        throw new Error(
          "Your private-teacher account is not currently approved to manage classes."
        );
      }

      const { data: profile, error: profileError } = await supabase
        .from("private_teacher_profiles")
        .select("display_name,professional_title")
        .eq("teacher_id", user.id)
        .maybeSingle();

      if (attempt !== authAttempt) return;

      if (profileError) {
        console.warn(
          "Private teacher profile could not be read:",
          profileError
        );
      }

      access = {
        workspace_type: "private",
        teacher_id: user.id,
        teacher_record: teacher,
        profile: profile || null
      };

      displayName =
        profile?.display_name ||
        teacher.full_name ||
        "Private teacher";

    } else {
      const { data: staff, error: staffError } = await supabase
        .from("school_staff")
        .select("id,school_id,full_name,email,position,access_role,account_status,status,user_id,phone,qualifications,teacher_code,employment_type,subject")
        .eq("user_id", user.id)
        .eq("account_status", "active")
        .eq("status", "active")
        .maybeSingle();

      if (attempt !== authAttempt) return;

      if (staffError) {
        throw new Error(
          "Unable to verify your school staff account: " +
          staffError.message
        );
      }

      if (staff) {
        const today = new Date().toISOString().slice(0, 10);

        const { data: appointment, error: appointmentError } =
          await supabase
            .from("school_staff_appointments")
            .select("id,school_id,staff_id,position_id,department_id,employment_type,start_date,end_date,status")
            .eq("school_id", staff.school_id)
            .eq("staff_id", staff.id)
            .eq("status", "active")
            .lte("start_date", today)
            .or(`end_date.is.null,end_date.gte.${today}`)
            .order("start_date", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (attempt !== authAttempt) return;

        if (appointmentError) {
          throw new Error(
            "Unable to verify your current school appointment: " +
            appointmentError.message
          );
        }

        if (!appointment) {
          throw new Error(
            "Your school staff account is active, but no current approved appointment was found."
          );
        }

        const { data: position, error: positionError } = await supabase
          .from("school_positions")
          .select("id,title,category,workspace_template,is_active")
          .eq("id", appointment.position_id)
          .eq("school_id", staff.school_id)
          .eq("is_active", true)
          .maybeSingle();

        if (attempt !== authAttempt) return;

        if (positionError) {
          throw new Error(
            "Unable to load your assigned school position: " +
            positionError.message
          );
        }

        if (!position) {
          throw new Error(
            "Your current appointment has no active workspace position."
          );
        }

        const { data: workspaceAccess, error: workspaceError } =
          await supabase
            .from("school_position_workspace_access")
            .select("workspace_key,can_access,permissions")
            .eq("school_id", staff.school_id)
            .eq("position_id", position.id)
            .eq("workspace_key", position.workspace_template)
            .maybeSingle();

        if (attempt !== authAttempt) return;

        if (workspaceError) {
          throw new Error(
            "Unable to load your school workspace permissions: " +
            workspaceError.message
          );
        }

        if (!workspaceAccess?.can_access) {
          throw new Error(
            "Your assigned position does not currently have access to the teacher workspace."
          );
        }

        access = {
          ...staff,
          staff_member: true,
          appointment,
          position_record: position,
          workspace_access: workspaceAccess,
          workspace_template: position.workspace_template,
          staff_position_title: position.title
        };

        displayName = staff.full_name || "Teacher";

      } else {
        const { data: teacher, error: teacherError } = await supabase
          .from("teachers")
          .select("id,user_id,full_name,subject,school_id,status")
          .eq("user_id", user.id)
          .eq("status", "active")
          .not("school_id", "is", null)
          .maybeSingle();

        if (attempt !== authAttempt) return;

        if (teacherError) {
          throw new Error(
            "Unable to verify your registered school teacher account: " +
            teacherError.message
          );
        }

        if (!teacher) {
          throw new Error(
            "No active school-teacher appointment was found. Choose Private teacher if this is an independent teaching account."
          );
        }

        access = teacher;
        displayName = teacher.full_name || "Teacher";
      }
    }

    if (attempt !== authAttempt) return;

    document.documentElement.dataset.portalAuthorized = "true";
    document.body.dataset.portalAuthorized = "true";
    document.body.dataset.portalUserId = user.id;

    overlay.hidden = true;
    document.body.classList.remove("portal-locked");

    window.dispatchEvent(
      new CustomEvent("portal:authorized", {
        detail: {
          portal: "teacher",
          workspaceType: mode,
          user,
          access,
          displayName
        }
      })
    );

  } catch (e) {
    if (attempt !== authAttempt) return;

    console.error("LearnLoop teacher authorization failed:", e);
    showMessage(
      e.message || "Unable to verify teacher access. Please try again."
    );
  }
}

form.addEventListener("submit", async e => {
  e.preventDefault();

  loginButton.disabled = true;
  loginButton.textContent = "Signing in…";
  showMessage("");

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: $("portalEmail").value.trim(),
      password: $("portalPassword").value
    });

    if (error) throw error;

    localStorage.setItem("ll_teacher_workspace_mode", selectedMode);

    await authorize(data.user, selectedMode);

  } catch (e) {
    showMessage(e.message || "Sign in failed.");

  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Sign in";
  }
});

supabase.auth.onAuthStateChange((_event, session) => {
  if (!session?.user) {
    authorize(null);
    return;
  }

  queueMicrotask(() => authorize(session.user, selectedMode));
});

supabase.auth.getSession()
  .then(({ data, error }) => {
    if (error) {
      showMessage("Unable to restore your session: " + error.message);
      return;
    }

    if (data.session?.user) {
      authorize(data.session.user, selectedMode);
    } else {
      authorize(null);
    }
  })
  .catch(e => {
    showMessage("Unable to restore your session: " + e.message);
  });
