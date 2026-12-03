const AGE_CONFIRMATION_KEY = "kotoba-kuji-age-confirmed";

try {
  if (sessionStorage.getItem(AGE_CONFIRMATION_KEY) !== "true") {
    document.documentElement.style.visibility = "hidden";
    window.location.replace("./index.html");
  }
} catch {
  document.documentElement.style.visibility = "hidden";
  window.location.replace("./index.html");
}
