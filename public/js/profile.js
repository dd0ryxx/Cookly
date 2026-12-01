document.addEventListener("DOMContentLoaded", () => {
    const CURRENT_USER_KEY = "cooklyCurrentUser";
    const defaultAvatar = "images/avatar.png";

    const readStorage = (key, fallback = []) => {
        try {
            const data = JSON.parse(localStorage.getItem(key));
            return data ?? fallback;
        } catch (error) {
            return fallback;
        }
    };

    let currentUser = readStorage(CURRENT_USER_KEY, null);

    if (!currentUser || !currentUser.email) {
        window.location.href = "login.html";
        return;
    }

    let user = {
        id: currentUser.id,
        name: currentUser.name || currentUser.username || "Пользователь",
        email: currentUser.email,
        avatar: currentUser.avatar || defaultAvatar
    };

    const updateCurrentUser = () => {
        currentUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            avatar: user.avatar || defaultAvatar
        };
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
    };

    updateCurrentUser();

    const sidebarName = document.getElementById("sidebarName");
    const sidebarAvatar = document.getElementById("sidebarAvatar");
    const profileAvatar = document.getElementById("profileAvatar");

    const updateUserAppearance = () => {
        if (sidebarName) sidebarName.textContent = user.name;
        
        let avatar = user.avatar || defaultAvatar;
        if (avatar && !avatar.startsWith("images/") && !avatar.startsWith("data:image")) {
            avatar = "images/" + avatar;
        }
        
        if (sidebarAvatar) sidebarAvatar.src = avatar;
        if (profileAvatar) profileAvatar.src = avatar;

        const headerAvatar = document.querySelector(".profile-link img");
        if (headerAvatar) {
            headerAvatar.src = avatar;
            headerAvatar.alt = "Мой профиль";
            headerAvatar.classList.toggle("user-avatar", Boolean(user.avatar));
        }

        const removeAvatarBtn = document.getElementById("removeAvatarBtn");
        if (removeAvatarBtn) {
            const isDefault = !user.avatar || user.avatar.includes("avatar.png");
            removeAvatarBtn.style.display = isDefault ? "none" : "inline-block";
        }
    };

    updateUserAppearance();

    const menuButtons = document.querySelectorAll("[data-section]");
    const sections = document.querySelectorAll(".account-section");

    const openSection = sectionId => {
        sections.forEach(section => {
            section.classList.toggle("active", section.id === sectionId);
        });
        menuButtons.forEach(button => {
            button.classList.toggle("active", button.dataset.section === sectionId);
        });
    };

    menuButtons.forEach(button => {
        button.addEventListener("click", () => {
            const section = button.dataset.section;
            if (section) openSection(section);
        });
    });

    const profileFavoritesGrid = document.getElementById("profileFavoritesGrid");
    const profileFavoritesEmpty = document.getElementById("profileFavoritesEmpty");

    async function renderProfileFavorites() {
        if (!profileFavoritesGrid) return;
        profileFavoritesGrid.innerHTML = "";

        try {
            const response = await fetch(`/api/favorites/${encodeURIComponent(user.email)}`);
            if (!response.ok) throw new Error('Ошибка запроса');
            const favoriteRecipes = await response.json();

            if (favoriteRecipes.length === 0) {
                profileFavoritesGrid.style.display = "none";
                if (profileFavoritesEmpty) profileFavoritesEmpty.style.display = "block";
                return;
            }

            profileFavoritesGrid.style.display = "grid";
            if (profileFavoritesEmpty) profileFavoritesEmpty.style.display = "none";

            favoriteRecipes.forEach(recipe => {
                const card = document.createElement("article");
                card.className = "favorite-card";
                card.innerHTML = `
                    <a href="recipe.html?id=${recipe.id}" class="favorite-card-link">
                        <img src="images/${recipe.image || 'avatar.png'}" alt="${recipe.title}" class="favorite-card-image" onerror="this.src='images/avatar.png'">
                        <div class="favorite-card-info">
                            <h3>${recipe.title}</h3>
                            <div class="favorite-card-details">
                                <span><img src="images/clock.png" alt=""> ${recipe.cooking_time} мин</span>
                                <span><img src="images/portions.png" alt=""> ${recipe.servings} порц.</span>
                            </div>
                        </div>
                    </a>
                `;
                profileFavoritesGrid.appendChild(card);
            });
        } catch (error) {
            console.error('Ошибка загрузки избранного:', error);
            profileFavoritesGrid.style.display = "none";
            if (profileFavoritesEmpty) profileFavoritesEmpty.style.display = "block";
        }
    }

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem(CURRENT_USER_KEY);
            window.location.href = "login.html";
        });
    }

    const avatarInput = document.getElementById("avatarInput");
    if (avatarInput) {
        avatarInput.addEventListener("change", async () => {
            const file = avatarInput.files[0];
            if (!file) return;

            const formData = new FormData();
            formData.append('avatar', file);
            formData.append('email', user.email);

            try {
                const response = await fetch('/api/users/profile', {
                    method: 'PUT',
                    body: formData
                });

                const data = await response.json();

                if (response.ok) {
                    user.avatar = data.avatar; 
                    updateCurrentUser();
                    updateUserAppearance();
                    alert("Аватарка обновлена!");
                } else {
                    alert("Ошибка загрузки аватарки: " + (data.message || ""));
                }
            } catch (error) {
                console.error("Ошибка отправки аватарки:", error);
                alert("Ошибка соединения с сервером");
            }
            avatarInput.value = "";
        });
    }

    const removeAvatarBtn = document.getElementById("removeAvatarBtn");
    if (removeAvatarBtn) {
        removeAvatarBtn.addEventListener("click", () => {
            if (!confirm("Удалить текущую фотографию профиля?")) return;
            user.avatar = defaultAvatar;
            updateCurrentUser();
            updateUserAppearance();
        });
    }

    const profileForm = document.getElementById("profileForm");
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const profilePassword = document.getElementById("profilePassword");
    const profilePasswordConfirm = document.getElementById("profilePasswordConfirm");
    const profileMessage = document.getElementById("profileMessage");

    if (profileName) profileName.value = user.name;
    if (profileEmail) profileEmail.value = user.email;
    if (profilePassword) profilePassword.value = "";
    if (profilePasswordConfirm) profilePasswordConfirm.value = "";

    const validName = name => /^[А-ЯЁа-яёA-Za-z\s-]{2,40}$/.test(name.trim());
    const validEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
    const validPassword = password => password.length >= 8 && /[A-Za-zА-ЯЁа-яё]/.test(password) && /\d/.test(password) && /[^A-Za-zА-ЯЁа-яё0-9]/.test(password);

    if (profileForm) {
        profileForm.addEventListener("submit", async event => {
            event.preventDefault();
            if (profileMessage) {
                profileMessage.textContent = "";
                profileMessage.style.color = "";
            }

            const name = profileName.value.trim();
            const email = profileEmail.value.trim().toLowerCase();
            const password = profilePassword.value;
            const passwordConfirm = profilePasswordConfirm.value;

            if (!validName(name)) {
                profileMessage.textContent = "Имя должно содержать только буквы, пробелы или дефис.";
                return;
            }
            if (!validEmail(email)) {
                profileMessage.textContent = "Введите корректную электронную почту.";
                return;
            }
            if (password || passwordConfirm) {
                if (!validPassword(password)) {
                    profileMessage.textContent = "Новый пароль должен содержать минимум 8 символов, буквы, цифру и специальный знак.";
                    return;
                }
                if (password !== passwordConfirm) {
                    profileMessage.textContent = "Пароли не совпадают.";
                    return;
                }
            }

            try {
                const formData = new FormData();
                formData.append('email', user.email);
                formData.append('name', name);
                if (password) {
                    formData.append('password', password);
                }

                const response = await fetch('/api/users/profile', {
                    method: 'PUT',
                    body: formData
                });

                const data = await response.json();

                if (response.ok) {
                    user.name = data.username;
                    user.email = data.email;
                    if (data.avatar) {
                        user.avatar = data.avatar; 
                    }
                    
                    updateCurrentUser();
                    updateUserAppearance();

                    profilePassword.value = "";
                    profilePasswordConfirm.value = "";
                    profileMessage.style.color = "#56834c";
                    profileMessage.textContent = "Изменения успешно сохранены!";
                } else {
                    profileMessage.style.color = "red";
                    profileMessage.textContent = data.message || "Ошибка сохранения";
                }
            } catch (error) {
                console.error("Ошибка сохранения профиля:", error);
                profileMessage.style.color = "red";
                profileMessage.textContent = "Ошибка соединения с сервером";
            }
        });
    }

    const recipesList = document.getElementById("myRecipesList");
    const recipesEmpty = document.getElementById("recipesEmpty");
    const recipeModal = document.getElementById("recipeModal");
    const recipeForm = document.getElementById("myRecipeForm");
    const addRecipeBtn = document.getElementById("addRecipeBtn");
    const closeRecipeModal = document.getElementById("closeRecipeModal");
    const recipeNameInput = document.getElementById("myRecipeName");
    const recipeTimeInput = document.getElementById("myRecipeTime");
    const recipePortionsInput = document.getElementById("myRecipePortions");
    const recipeImageInput = document.getElementById("myRecipeImage");
    const recipeIngredientsInput = document.getElementById("myRecipeIngredients");
    const recipeStepsInput = document.getElementById("myRecipeSteps");
    const recipeImagePreview = document.getElementById("recipeImagePreview");
    const recipeModalMessage = document.getElementById("recipeModalMessage");
    const recipeCategoryInput = document.getElementById("myRecipeCategory");

    let editingRecipeId = null;

    const getMyRecipesFromDB = async () => {
        try {
            const response = await fetch(`/api/recipes/my/${encodeURIComponent(user.email)}`);
            if (!response.ok) return [];
            return await response.json();
        } catch (error) {
            console.error('Ошибка загрузки моих рецептов:', error);
            return [];
        }
    };

    const formatPortions = value => {
        const number = Number(value);
        if (!Number.isFinite(number) || number <= 0) return `${value} порций`;
        const lastTwo = number % 100;
        const lastOne = number % 10;
        if (lastTwo >= 11 && lastTwo <= 14) return `${number} порций`;
        if (lastOne === 1) return `${number} порция`;
        if (lastOne >= 2 && lastOne <= 4) return `${number} порции`;
        return `${number} порций`;
    };

    const closeModal = () => {
        if (!recipeModal) return;
        recipeModal.classList.remove("open");
        if (recipeForm) recipeForm.reset();
        if (recipeImagePreview) {
            recipeImagePreview.hidden = true;
            recipeImagePreview.removeAttribute("src");
        }
        if (recipeModalMessage) recipeModalMessage.textContent = "";
        editingRecipeId = null;
    };

    if (addRecipeBtn) addRecipeBtn.addEventListener("click", () => {
        if (recipeModal) {
            if (recipeForm) recipeForm.reset();
            editingRecipeId = null;
            if (recipeCategoryInput) recipeCategoryInput.value = 2;
            if (recipeModalTitle) recipeModalTitle.textContent = "Добавить рецепт";
            recipeModal.classList.add("open");
        }
    });
    if (closeRecipeModal) closeRecipeModal.addEventListener("click", closeModal);

    const renderRecipes = async () => {
        if (!recipesList) return;
        const userRecipes = await getMyRecipesFromDB(); 
        recipesList.innerHTML = "";

        if (recipesEmpty) {
            recipesEmpty.style.display = userRecipes.length ? "none" : "block";
        }

        userRecipes.forEach(recipe => {
            const card = document.createElement("article");
            card.className = "my-recipe-card";

            const imageLink = document.createElement("a");
            imageLink.href = "recipe.html?id=" + recipe.id;

            const image = document.createElement("img");
            image.className = "my-recipe-image";
            image.src = "images/" + (recipe.image || defaultAvatar);
            image.alt = recipe.title || "Фото рецепта";
            imageLink.appendChild(image);

            const info = document.createElement("div");
            info.className = "my-recipe-info";

            const title = document.createElement("h3");
            title.className = "my-recipe-title";
            const titleLink = document.createElement("a");
            titleLink.href = "recipe.html?id=" + recipe.id;
            titleLink.textContent = recipe.title || "Без названия";
            titleLink.style.textDecoration = "none";
            titleLink.style.color = "#65452f";
            title.appendChild(titleLink);

            const details = document.createElement("div");
            details.className = "my-recipe-details";

            const time = document.createElement("span");
            time.className = "my-recipe-time";
            const clockIcon = document.createElement("img");
            clockIcon.src = "images/clock.png";
            clockIcon.alt = "";
            const timeText = document.createElement("span");
            timeText.textContent = `${recipe.cooking_time} минут`;
            time.append(clockIcon, timeText);

            const portions = document.createElement("span");
            portions.className = "my-recipe-portions";
            const portionsIcon = document.createElement("img");
            portionsIcon.src = "images/portions.png";
            portionsIcon.alt = "";
            const portionsText = document.createElement("span");
            portionsText.textContent = formatPortions(recipe.servings);
            portions.append(portionsIcon, portionsText);

            details.append(time, portions);

            const ingredients = document.createElement("div");
            ingredients.className = "my-recipe-description";
            const ingredientsTitle = document.createElement("strong");
            ingredientsTitle.textContent = "Ингредиенты";
            const ingredientsText = document.createElement("p");
            ingredientsText.textContent = Array.isArray(recipe.ingredients) 
                ? recipe.ingredients.join(", ") 
                : (recipe.ingredients || "Ингредиенты не указаны.");
            ingredients.append(ingredientsTitle, ingredientsText);

            const steps = document.createElement("div");
            steps.className = "my-recipe-description";
            const stepsTitle = document.createElement("strong");
            stepsTitle.textContent = "Приготовление";
            const stepsList = document.createElement("ol");
            
            const stepsArray = Array.isArray(recipe.steps) ? recipe.steps : (recipe.instructions ? recipe.instructions.split('.').filter(s => s.trim()) : []);
            
            if (stepsArray.length > 0) {
                stepsArray.forEach(step => {
                    const li = document.createElement("li");
                    li.textContent = step;
                    stepsList.appendChild(li);
                });
            } else {
                const li = document.createElement("li");
                li.textContent = "Шаги приготовления не указаны.";
                stepsList.appendChild(li);
            }
            steps.append(stepsTitle, stepsList);

            const actions = document.createElement("div");
            actions.className = "my-recipe-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "edit-recipe-btn";
            editButton.textContent = "Редактировать";

            editButton.addEventListener("click", () => {
                if (!recipeModal || !recipeForm) return;
                recipeForm.reset();
                if (recipeModalMessage) recipeModalMessage.textContent = "";

                editingRecipeId = recipe.id;

                if (recipeModalTitle) recipeModalTitle.textContent = "Редактировать рецепт";

                recipeNameInput.value = recipe.title || "";
                recipeTimeInput.value = recipe.cooking_time || "";
                recipePortionsInput.value = recipe.servings || "";
                if (recipeCategoryInput) recipeCategoryInput.value = recipe.category_id || 2;

                if (recipeIngredientsInput) {
                    recipeIngredientsInput.value = Array.isArray(recipe.ingredients) 
                        ? recipe.ingredients.join("\n") 
                        : (recipe.ingredients || "");
                }
                if (recipeStepsInput) {
                    recipeStepsInput.value = Array.isArray(recipe.steps) 
                        ? recipe.steps.join("\n") 
                        : (recipe.instructions || "");
                }

                if (recipe.image && recipeImagePreview) {
                    recipeImagePreview.src = "images/" + recipe.image;
                    recipeImagePreview.hidden = false;
                }

                recipeModal.classList.add("open");
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-recipe-btn";
            deleteButton.textContent = "Удалить";
            deleteButton.addEventListener("click", async () => {
                if (!confirm("Удалить этот рецепт?")) return;
                
                try {
                    const response = await fetch(`/api/recipes/${recipe.id}`, {
                        method: 'DELETE'
                    });

                    if (response.ok) {
                        await renderRecipes();
                    } else {
                        alert("Не удалось удалить рецепт");
                    }
                } catch (error) {
                    console.error("Ошибка удаления:", error);
                    alert("Ошибка соединения с сервером");
                }
            });

            actions.append(editButton, deleteButton);

            info.append(title, details, ingredients, steps, actions);
            card.append(imageLink, info);
            recipesList.appendChild(card);
        });
    };

    if (recipeForm) {
        recipeForm.addEventListener("submit", async event => {
            event.preventDefault();
            if (recipeModalMessage) recipeModalMessage.textContent = "";

            const name = recipeNameInput.value.trim();
            const time = recipeTimeInput.value.trim();
            const portions = recipePortionsInput.value.trim();
            const categoryId = recipeCategoryInput ? recipeCategoryInput.value : 2;

            const ingredientsRaw = recipeIngredientsInput ? recipeIngredientsInput.value.split("\n").map(i => i.trim()).filter(i => i) : [];
            const stepsRaw = recipeStepsInput ? recipeStepsInput.value.split("\n").map(s => s.trim()).filter(s => s) : [];

            if (!name || !time || !portions) {
                recipeModalMessage.textContent = "Заполните все обязательные поля.";
                return;
            }
            if (ingredientsRaw.length === 0) {
                recipeModalMessage.textContent = "Добавьте ингредиенты рецепта.";
                return;
            }
            if (stepsRaw.length === 0) {
                recipeModalMessage.textContent = "Добавьте шаги приготовления.";
                return;
            }

            const ingredients = ingredientsRaw.map(str => {
                const normalized = str.replace('—', '-');
                const parts = normalized.split('-');
                return {
                    name: parts[0].trim(),
                    amount: parts[1] ? parts[1].trim() : "по вкусу"
                };
            });

            const formData = new FormData();
            formData.append('title', name);
            formData.append('description', "Вкусный домашний рецепт.");
            formData.append('cooking_time', parseInt(time) || 30);
            formData.append('servings', parseInt(portions) || 2);
            formData.append('instructions', stepsRaw.join('. '));
            formData.append('email', user.email);
            formData.append('ingredients', JSON.stringify(ingredients));
            formData.append('category_id', categoryId);

            if (recipeImageInput.files[0]) {
                formData.append('image', recipeImageInput.files[0]);
            }

            const url = editingRecipeId ? `/api/recipes/${editingRecipeId}` : '/api/recipes';
            const method = editingRecipeId ? 'PUT' : 'POST';

            try {
                const response = await fetch(url, {
                    method: method,
                    body: formData
                });

                const data = await response.json();

                if (response.ok) {
                    alert(editingRecipeId ? "Рецепт обновлен!" : "Рецепт успешно добавлен!");
                    closeModal();
                    window.location.reload(); 
                } else {
                    recipeModalMessage.textContent = data.message || "Ошибка при сохранении";
                }
            } catch (error) {
                console.error("Ошибка отправки:", error);
                recipeModalMessage.textContent = "Ошибка соединения с сервером";
            }
        });
    }
  
    renderRecipes();

    const commentsList = document.getElementById("myCommentsList");
    const commentsEmpty = document.getElementById("commentsEmpty");

    const renderComments = async () => {
        if (!commentsList) return;
        try {
            const recipesResponse = await fetch('/api/recipes');
            const allRecipes = await recipesResponse.json();
            let userComments = [];

            for (let recipe of allRecipes) {
                const comResponse = await fetch(`/api/comments/${recipe.id}`);
                const coms = await comResponse.json();
                const filtered = coms.filter(c => c.user_email === user.email);
                filtered.forEach(c => {
                    c.recipeId = recipe.id;
                    c.recipeName = recipe.title;
                });
                userComments = userComments.concat(filtered);
            }

            commentsList.innerHTML = "";
            if (commentsEmpty) {
                commentsEmpty.style.display = userComments.length ? "none" : "block";
            }

            userComments.forEach(comment => {
                const item = document.createElement("article");
                item.className = "my-comment-card";

                const recipeTitle = document.createElement("h3");
                if (comment.recipeId) {
                    const link = document.createElement("a");
                    link.href = `recipe.html?id=${comment.recipeId}`;
                    link.textContent = comment.recipeName || "Рецепт";
                    link.style.color = "#a87950";
                    link.style.textDecoration = "none";
                    recipeTitle.appendChild(link);
                } else {
                    recipeTitle.textContent = "Комментарий к рецепту";
                }

                const text = document.createElement("p");
                text.textContent = comment.text || "";

                const rating = document.createElement("div");
                rating.className = "comment-stars";
                const ratingValue = Math.min(5, Math.max(0, Number(comment.rating) || 0));
                rating.textContent = "★".repeat(ratingValue) + "☆".repeat(5 - ratingValue);

                const date = document.createElement("span");
                date.className = "my-comment-date";
                if (comment.created_at) {
                    date.textContent = new Date(comment.created_at).toLocaleDateString("ru-RU");
                }

                const deleteBtn = document.createElement("button");
                deleteBtn.textContent = "Удалить";
                deleteBtn.style.cssText = "margin-top: 15px; padding: 6px 12px; border: 1px solid #e9b5a8; border-radius: 8px; background: transparent; color: #c77d6e; cursor: pointer; font-family: inherit; font-size: 12px;";
                
                deleteBtn.addEventListener("click", async () => {
                    if (!confirm("Удалить этот комментарий?")) return;
                    await fetch(`/api/comments/${comment.id}`, { method: 'DELETE' });
                    renderComments();
                });

                item.append(recipeTitle, text, rating, date, deleteBtn);
                commentsList.appendChild(item);
            });
        } catch (error) {
            console.error('Ошибка загрузки комментариев:', error);
            if (commentsEmpty) commentsEmpty.style.display = "block";
        }
    };  
    renderComments();
    renderProfileFavorites();
});