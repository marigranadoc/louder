import "@fontsource-variable/inter";
const params = new URLSearchParams(location.hash.slice(1));
if (
  location.pathname === "/" &&
  !params.has("access_token") &&
  !params.has("error") &&
  !new URLSearchParams(location.search).has("org")
)
  import("./Landing.jsx");
else import("./main.jsx");
