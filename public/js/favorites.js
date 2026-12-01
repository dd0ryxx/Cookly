document.addEventListener('DOMContentLoaded', function() {
    const favoritesGrid = document.getElementById('favoritesGrid');
    const favoritesEmpty = document.getElementById('favoritesEmpty');

    if (!favoritesGrid) return;

    function getCurrentUser() {
        try {
            return JSON.parse(localStorage.getItem('cooklyCurrentUser') || 'null');
        } catch (error) {
            return null;
        }
    }

    async function getFavoritesFromDB() {
        const currentUser = getCurrentUser();
        if (!currentUser || !currentUser.email) return [];

        try {
            const response = await fetch(`/api/favorites/${encodeURIComponent(currentUser.email)}`);
            if (!response.ok) return [];
            return await response.json();
        } catch (error) {
            console.error('Ошибка загрузки избранного:', error);
            return [];
        }
    }

    async function renderFavorites() {
        const currentUser = getCurrentUser();
        if (!currentUser || !currentUser.email) {
            favoritesGrid.innerHTML = '';
            favoritesGrid.style.display = 'none';
            if (favoritesEmpty) favoritesEmpty.style.display = 'block';
            return;
        }

        const favoriteRecipes = await getFavoritesFromDB();

        favoritesGrid.innerHTML = '';

        if (favoriteRecipes.length === 0) {
            favoritesGrid.style.display = 'none';
            if (favoritesEmpty) favoritesEmpty.style.display = 'block';
            return;
        }

        favoritesGrid.style.display = 'grid';
        if (favoritesEmpty) favoritesEmpty.style.display = 'none';
        favoriteRecipes.forEach(function(recipe) {
            const card = document.createElement('article');
            card.className = 'favorite-card';

            card.innerHTML = `
                <a href="recipe.html?id=${recipe.id}" class="favorite-card-link">
                    <img
                        src="images/${recipe.image || 'avatar.png'}"
                        alt="${recipe.title}"
                        class="favorite-card-image"
                        loading="lazy"
                        onerror="this.src='images/avatar.png'"
                    >

                    <div class="favorite-card-info">
                        <h3>${recipe.title}</h3>

                        <div class="favorite-card-details">
                            <span>
                                <img src="images/clock.png" alt="">
                                ${recipe.cooking_time} мин
                            </span>

                            <span>
                                <img src="images/portions.png" alt="">
                                ${recipe.servings} порц.
                            </span>
                        </div>
                    </div>
                </a>

                <button
                    class="favorite-remove"
                    type="button"
                    data-recipe-id="${recipe.id}"
                    aria-label="Убрать из избранного"
                >
                    ♥
                </button>
            `;

            favoritesGrid.appendChild(card);
        });
    }

    favoritesGrid.addEventListener('click', async function(event) {
        const removeButton = event.target.closest('.favorite-remove');
        if (!removeButton) return;

        const recipeId = removeButton.dataset.recipeId;
        const currentUser = getCurrentUser();

        if (!currentUser || !currentUser.email) return;

        try {
            const response = await fetch('/api/favorites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    email: currentUser.email, 
                    recipeId: Number(recipeId) 
                })
            });

            if (response.ok) {
                await renderFavorites();
            }
        } catch (error) {
            console.error('Ошибка удаления из избранного:', error);
        }
    });

    renderFavorites();
});