const auth = firebase.auth();
const loginBox = document.getElementById("login");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");

// show the login screen only when nobody is signed in
auth.onAuthStateChanged(user => {
  loginBox.hidden = !!user;
});

loginForm.addEventListener("submit", e => {
  e.preventDefault();
  loginError.textContent = "";
  auth
    .signInWithEmailAndPassword(
      document.getElementById("l-email").value.trim(),
      document.getElementById("l-pass").value
    )
    .catch(() => {
      loginError.textContent = "Wrong email or password, or no internet.";
    });
});
