/**
 * Some phones lay the installed app out at desktop width (about 980px) because "Desktop site" is
 * turned on in the browser, and that setting ignores the page's mobile viewport. Everything then
 * looks tiny. This runs before the first paint: in the installed app on a touch screen, if the
 * page is much wider than the screen, it zooms the page so the phone layout fills the screen.
 * CSS divides screen-height (dvh) and screen-width (--vw) sizes by --app-zoom to match.
 */
const SCRIPT = `(function(){var d=document.documentElement,last=0;function fit(){try{var sa=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;if(!sa||!matchMedia("(pointer: coarse)").matches)return;var s=screen.width;if(!s||s===last)return;last=s;d.style.zoom="";d.classList.remove("app-zoom");var w=d.clientWidth;if(w>s*1.2){var z=w/s;d.style.zoom=String(z);d.style.setProperty("--app-zoom",String(z));d.style.setProperty("--vw",s/100+"px");d.classList.add("app-zoom")}else{d.style.removeProperty("--app-zoom");d.style.removeProperty("--vw")}}catch(e){}}fit();addEventListener("resize",fit)})();`;

export function AppFit() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
