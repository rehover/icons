/**
 * Applies the saved theme before the browser paints.
 *
 * A Client Component reading `localStorage` would either cause a hydration
 * mismatch or, deferred to an effect, flash the wrong theme for a frame. This
 * script runs synchronously during HTML parsing — before React exists and
 * before anything is painted — so the first frame is already correct.
 *
 * The `try/catch` matters: `localStorage` throws outright in some privacy
 * modes, and a theme preference is not worth breaking the page over.
 */
const SCRIPT = `(function(){try{var t=localStorage.getItem("rehover-theme");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t)}}catch(e){}})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}

/** Where the preference lives. Shared with the toggle so they cannot drift. */
export const THEME_STORAGE_KEY = "rehover-theme";
