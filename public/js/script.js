const currentPage = window.location.pathname.split('/').pop() || 'index.html';

const navigationLinks = document.querySelectorAll(
    '.navigation a, .footer-navigation a'
);

navigationLinks.forEach(link => {
    if (link.getAttribute('href') === currentPage) {
        link.classList.add('active');
    }
});

document.querySelectorAll('img').forEach(image => {
    image.addEventListener('error', function () {
        console.log(
            'Не удалось загрузить изображение: ' + image.src
        );
    });
});

document.addEventListener("DOMContentLoaded", () => {
    const profileLink = document.querySelector(".profile-link");

    if (!profileLink) return;

    const headerAvatar = profileLink.querySelector("img");

    let currentUser = null;

    try {
        currentUser = JSON.parse(
            localStorage.getItem("cooklyCurrentUser")
        );
    } catch (error) {
        currentUser = null;
    }

    profileLink.href = currentUser
        ? "profile.html"
        : "login.html";

    if (!headerAvatar) return;

    if (currentUser && currentUser.avatar) {
        headerAvatar.src = currentUser.avatar;
        headerAvatar.alt = "Мой профиль";

        headerAvatar.classList.add("user-avatar");

    } else {
        headerAvatar.src = "images/avatar.png";
        headerAvatar.alt = "Войти";

        headerAvatar.classList.remove("user-avatar");
    }
});
