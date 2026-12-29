const KEY = "hostel.theme";

/**
 * Runs in <head> before the page is drawn, so there is no flash of the wrong
 * mode. Follows the device until the visitor picks a mode themselves.
 */
export const themeScript = `(function(){
var device=matchMedia("(prefers-color-scheme: dark)");
function saved(){try{return localStorage.getItem("${KEY}")}catch(e){return null}}
function apply(){var s=saved();document.documentElement.dataset.theme=s==="dark"||s==="light"?s:device.matches?"dark":"light"}
apply();
device.addEventListener("change",apply);
addEventListener("storage",function(e){if(e.key==="${KEY}")apply()});
})()`;

export function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Storage can be blocked. The choice then lasts until the page reloads.
  }
}
