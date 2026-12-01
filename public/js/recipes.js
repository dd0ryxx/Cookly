const recipesGrid = document.getElementById('recipesGrid');
const recipeSearch = document.getElementById('recipeSearch');
const searchButton = document.getElementById('searchButton');
const filterButtons = document.querySelectorAll('.filter-button');
const pagination = document.getElementById('pagination');
const recipesEmpty = document.getElementById('recipesEmpty');

const recipesPerPage = 12;

let allRecipes = [];
let currentCategory = 'Все';
let currentSearch = '';
let currentRecipePage = 1;
let recipeFavorites = [];

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem('cooklyCurrentUser') || 'null');
    } catch (error) {
        return null;
    }
}

async function getSavedFavorites() {
    const currentUser = getCurrentUser();

    if (!currentUser || !currentUser.email) {
        return [];
    }

    try {
        const response = await fetch(`/api/favorites/${encodeURIComponent(currentUser.email)}`);
        if (!response.ok) return [];
        
        const favorites = await response.json();
        return favorites.map(fav => String(fav.id));
    } catch (error) {
        console.error('Ошибка загрузки избранного:', error);
        return [];
    }
}

async function loadRecipes() {
    try {
        const response = await fetch('/api/recipes');
        if (!response.ok) throw new Error('Ошибка сервера');

        const dbRecipes = await response.json();

        allRecipes = dbRecipes.map(recipe => ({
            id: recipe.id,                     
            name: recipe.title,                
            image: recipe.image,
            time: recipe.cooking_time + ' мин',
            portions: recipe.servings + ' порций',
            category: recipe.category || 'Разное'
        }));

        await renderRecipes();

    } catch (error) {
        console.error('Ошибка загрузки:', error);
        if (recipesEmpty) {
            recipesEmpty.textContent = 'Не удалось загрузить рецепты. Проверьте, запущен ли сервер.';
            recipesEmpty.style.display = 'block';
        }
    }
}

function getFilteredRecipes() {
    return allRecipes.filter(function(recipe) {
        const matchesCategory =
            currentCategory === 'Все' ||
            recipe.category === currentCategory;

        const matchesSearch =
            recipe.name.toLowerCase().includes(currentSearch);

        return matchesCategory && matchesSearch;
    });
}

async function renderRecipes() {
    if (!recipesGrid) return;

    recipeFavorites = await getSavedFavorites();

    const filteredRecipes = getFilteredRecipes();

    const startIndex = (currentRecipePage - 1) * recipesPerPage;

    const visibleRecipes = filteredRecipes.slice(
        startIndex,
        startIndex + recipesPerPage
    );

    recipesGrid.innerHTML = '';

    visibleRecipes.forEach(function(recipe) {
        const isFavorite = recipeFavorites.includes(String(recipe.id));

        const card = document.createElement('article');
        card.className = 'catalog-recipe-card';

        card.innerHTML = `
            <a href="recipe.html?id=${recipe.id}" class="catalog-recipe-link">
                <img
                    src="images/${recipe.image}"
                    alt="${recipe.name}"
                    class="catalog-recipe-image"
                    onerror="this.src='images/avatar.png'"
                >

                <div class="catalog-recipe-info">
                    <h3>${recipe.name}</h3>

                    <div class="catalog-recipe-details">
                        <span>
                            <img src="images/clock.png" alt="">
                            ${recipe.time}
                        </span>

                        <span>
                            <img src="images/portions.png" alt="">
                            ${recipe.portions}
                        </span>
                    </div>
                </div>
            </a>

            <button
                class="catalog-favorite ${isFavorite ? 'active' : ''}"
                type="button"
                data-recipe-id="${recipe.id}"
                aria-label="${isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}"
            >
                ${isFavorite ? '♥' : '♡'}
            </button>
        `;

        recipesGrid.appendChild(card);
    });

    if (recipesEmpty) {
        recipesEmpty.style.display =
            filteredRecipes.length === 0 ? 'block' : 'none';
    }

    renderPagination(filteredRecipes.length);

    document.querySelectorAll('.catalog-favorite').forEach(function(button) {
        button.addEventListener('click', function(event) {
            event.preventDefault();
            event.stopPropagation();

            toggleRecipeFavorite(this.dataset.recipeId);
        });
    });
}

async function toggleRecipeFavorite(recipeId) {
    const currentUser = getCurrentUser();

    if (!currentUser || !currentUser.email) {
        alert('Чтобы добавить рецепт в избранное, войдите в аккаунт!');
        window.location.href = 'login.html';
        return;
    }

    try {
        const response = await fetch('/api/favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: currentUser.email,
                recipeId: Number(recipeId) 
            })
        });

        const data = await response.json();

        if (response.ok) {
            await renderRecipes();
        } else {
            alert('Ошибка: ' + data.message);
        }
    } catch (error) {
        console.error('Ошибка избранного:', error);
    }
}

function renderPagination(totalRecipes) {
    if (!pagination) return;

    pagination.innerHTML = '';

    const totalPages = Math.ceil(totalRecipes / recipesPerPage);

    if (totalPages <= 1) return;

    for (let page = 1; page <= totalPages; page++) {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'pagination-button';

        if (page === currentRecipePage) {
            button.classList.add('active');
        }

        button.textContent = page;

        button.addEventListener('click', function() {
            currentRecipePage = page;
            renderRecipes(); 

            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });

        pagination.appendChild(button);
    }
}

if (recipeSearch) {
    recipeSearch.addEventListener('input', function() {
        currentSearch = this.value.trim().toLowerCase();
        currentRecipePage = 1;
        renderRecipes();
    });
}

if (searchButton) {
    searchButton.addEventListener('click', function() {
        currentSearch = recipeSearch
            ? recipeSearch.value.trim().toLowerCase()
            : '';

        currentRecipePage = 1;
        renderRecipes();
    });
}

filterButtons.forEach(function(button) {
    button.addEventListener('click', function() {
        filterButtons.forEach(function(item) {
            item.classList.remove('active');
        });

        this.classList.add('active');

        currentCategory = this.dataset.category;
        currentRecipePage = 1;

        renderRecipes();
    });
});

if (recipesGrid) {
    loadRecipes();
}