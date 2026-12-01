/* Unlocks the dashboard. GitHub Pages cannot ask for a password itself, so
 * the JSON lives encrypted in vault/*.bin and is decrypted here. Nothing is
 * fetched until the password works. The password is kept for this tab only. */
(function () {
  "use strict";

  const themeBtn = document.getElementById("themeToggle");
  function applyTheme(dark) {
    if (dark) document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    if (!themeBtn) return;
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    themeBtn.setAttribute("aria-label", dark ? "Turn off dark mode" : "Turn on dark mode");
  }
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const dark = document.documentElement.getAttribute("data-theme") !== "dark";
      applyTheme(dark);
      try { localStorage.setItem("baps-ndc-theme", dark ? "dark" : "light"); } catch (e) {}
    });
  }

  const SESSION = "baps-ndc-gate";
  const ITERATIONS = 150000;
  const form = document.getElementById("gateForm");
  const input = document.getElementById("gatePassword");
  const showBtn = document.getElementById("gateShow");
  const error = document.getElementById("gateError");

  if (showBtn && input) {
    showBtn.addEventListener("click", () => {
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      showBtn.textContent = showing ? "Show" : "Hide";
      showBtn.setAttribute("aria-pressed", showing ? "false" : "true");
      showBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      input.focus();
    });
  }

  function showError(text) {
    error.hidden = false;
    error.textContent = text;
  }

  async function deriveKey(password, salt) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: salt, iterations: ITERATIONS, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
  }

  async function decryptBuf(key, buf) {
    const bytes = new Uint8Array(buf);
    const magic = new TextDecoder().decode(bytes.slice(0, 5));
    if (magic !== "BAPS1") throw new Error("This locked file is not a dashboard vault.");
    const iv = bytes.slice(21, 33);
    const payload = bytes.slice(33);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, payload);
    return JSON.parse(new TextDecoder().decode(plain));
  }

  async function loadVault(password) {
    if (!crypto.subtle) {
      throw new Error("Open this page at http://127.0.0.1 or http://localhost. A network address such as the computer name cannot unlock the vault.");
    }
    const names = ["data", "history", "notes", "qa"];
    const bufs = [];
    for (const name of names) {
      let res;
      try {
        res = await fetch("vault/" + name + ".bin", { cache: "no-store" });
      } catch (e) {
        throw new Error("Could not read vault/" + name + ".bin. Start the server inside the project folder, then open http://127.0.0.1 and the port it prints.");
      }
      if (!res.ok) {
        throw new Error("vault/" + name + ".bin is missing (" + res.status + "). Pull the latest main and serve this folder, not a copy of index.html.");
      }
      bufs.push(await res.arrayBuffer());
    }
    const passwordText = password.trim();
    const keys = new Map();
    const decoded = [];
    for (let i = 0; i < bufs.length; i++) {
      const salt = new Uint8Array(bufs[i]).slice(5, 21);
      const saltId = Array.from(salt).join(",");
      let key = keys.get(saltId);
      if (!key) {
        key = await deriveKey(passwordText, salt);
        keys.set(saltId, key);
      }
      try {
        decoded.push(await decryptBuf(key, bufs[i]));
      } catch (e) {
        if (e && e.message && e.message.indexOf("locked file") !== -1) throw e;
        throw new Error("That password is not right. Capitals matter.");
      }
    }
    return decoded;
  }

  function openDashboard(parts) {
    document.body.classList.remove("is-locked");
    const lock = document.getElementById("lockDashboard");
    if (lock && !lock._wired) {
      lock._wired = true;
      lock.addEventListener("click", () => {
        sessionStorage.removeItem(SESSION);
        location.reload();
      });
    }
    if (typeof window.startNDC === "function") window.startNDC(parts[0], parts[1], parts[2]);
    if (typeof window.startQA === "function") window.startQA(parts[3]);
  }

  async function unlock(password) {
    error.hidden = true;
    const parts = await loadVault(password);
    sessionStorage.setItem(SESSION, password);
    openDashboard(parts);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const password = input.value;
    const button = form.querySelector("button");
    button.disabled = true;
    unlock(password)
      .catch((err) => {
        sessionStorage.removeItem(SESSION);
        showError(err && err.message ? err.message : "That password is not right.");
        button.disabled = false;
        input.focus();
      });
  });

  const saved = sessionStorage.getItem(SESSION);
  if (saved) {
    unlock(saved).catch(() => {
      sessionStorage.removeItem(SESSION);
      input.focus();
    });
  } else {
    input.focus();
  }
})();
