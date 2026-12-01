document.addEventListener("DOMContentLoaded", () => {
    const CURRENT_USER_KEY = "cooklyCurrentUser";

    const profileLink = document.querySelector(".profile-link");
    const getCurrentUser = () => {
        try {
            return JSON.parse(localStorage.getItem(CURRENT_USER_KEY));
        } catch { return null; }
    };

    if (profileLink) {
        const user = getCurrentUser();
        profileLink.href = user ? "profile.html" : "login.html";
    }

    const registerForm = document.getElementById("registerForm");

    if (registerForm) {
        const nameInput = document.getElementById("registerName");
        const emailInput = document.getElementById("registerEmail");
        const passwordInput = document.getElementById("registerPassword");
        const confirmInput = document.getElementById("confirmPassword");
        const errorElement = document.getElementById("registerError");

        const showError = message => { errorElement.textContent = message; };

        const validateName = name => /^[А-ЯЁа-яёA-Za-z\s-]{2,40}$/.test(name.trim());
        const validateEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
        const validatePassword = password => password.length >= 8 && /[A-Za-zА-ЯЁа-яё]/.test(password) && /\d/.test(password) && /[^A-Za-zА-ЯЁа-яё0-9]/.test(password);

        nameInput.addEventListener("input", () => { if (nameInput.value && !validateName(nameInput.value)) showError("Имя должно содержать только буквы..."); else showError(""); });
        emailInput.addEventListener("input", () => { if (emailInput.value && !validateEmail(emailInput.value)) showError("Введите почту в правильном формате."); else showError(""); });

        registerForm.addEventListener("submit", async event => {
            event.preventDefault();
            showError("");

            const name = nameInput.value.trim();
            const email = emailInput.value.trim().toLowerCase();
            const password = passwordInput.value;
            const confirmPassword = confirmInput.value;

            if (!validateName(name)) return showError("Некорректное имя");
            if (!validateEmail(email)) return showError("Некорректный email");
            if (!validatePassword(password)) return showError("Пароль слишком простой");
            if (password !== confirmPassword) return showError("Пароли не совпадают");

            try {
                const response = await fetch('/api/users/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify({
                        id: data.id,
                        name: data.username,
                        email: data.email,
                        avatar: "images/avatar.png"
                    }));
                    window.location.href = "profile.html";
                } else {
                    showError(data.message);
                }
            } catch (error) {
                showError("Ошибка соединения с сервером");
            }
        });
    }

    const loginForm = document.getElementById("loginForm");

    if (loginForm) {
        const errorElement = document.getElementById("loginError");

        loginForm.addEventListener("submit", async event => {
            event.preventDefault();
            errorElement.textContent = "";

            const formData = new FormData(loginForm);
            const email = formData.get("loginEmail")?.trim().toLowerCase();
            const password = formData.get("loginPassword");

            if (!email || !password) {
                errorElement.textContent = "Заполните все поля.";
                return;
            }

            try {
                const response = await fetch('/api/users/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    localStorage.setItem("cooklyCurrentUser", JSON.stringify({
                        id: data.id,
                        name: data.username,
                        email: data.email,
                        avatar: data.avatar || "images/avatar.png"
                    }));
                    
                    errorElement.style.color = "green";
                    errorElement.textContent = "Успешный вход! Перенаправление...";

                    setTimeout(() => {
                        window.location.href = "profile.html";
                    }, 1000);
                } else {
                    errorElement.style.color = "red";
                    errorElement.textContent = data.message || "Ошибка входа";
                }
            } catch (error) {
                errorElement.style.color = "red";
                errorElement.textContent = "Ошибка соединения с сервером";
            }
        });
    }
});