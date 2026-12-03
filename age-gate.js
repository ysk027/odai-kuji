const AGE_CONFIRMATION_KEY = "kotoba-kuji-age-confirmed";
const continueButton = document.querySelector("#age-yes");
const declineButton = document.querySelector("#age-no");
const ageMessage = document.querySelector("#age-message");

try {
  if (sessionStorage.getItem(AGE_CONFIRMATION_KEY) === "true") {
    window.location.replace("./app.html");
  }
} catch (error) {
  ageMessage.textContent = `年齢確認の状態を保存できません: ${error.message}`;
  continueButton.disabled = true;
}

continueButton.addEventListener("click", () => {
  try {
    sessionStorage.setItem(AGE_CONFIRMATION_KEY, "true");
    window.location.replace("./app.html");
  } catch (error) {
    ageMessage.textContent = `確認を保存できません: ${error.message}`;
  }
});

declineButton.addEventListener("click", () => {
  continueButton.hidden = true;
  declineButton.disabled = true;
  ageMessage.textContent = "18歳未満の方は閲覧できません。";
});
