import "./main.js";

const btnReintentar = document.getElementById("btnReintentar");
const estadoError = document.getElementById("estadoError");

if (btnReintentar) {
  btnReintentar.addEventListener("click", () => {
    if (estadoError) estadoError.hidden = true;
    window.dispatchEvent(new CustomEvent("s10:reintentar"));
  });
}