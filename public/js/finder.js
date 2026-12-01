const ingredientsGrid = document.getElementById('ingredientsGrid');
const findButton = document.getElementById('findButton');
const matchedRecipes = document.getElementById('matchedRecipes');
const findEmpty = document.getElementById('findEmpty');
const moreRecipesButton = document.getElementById('moreRecipesButton');

let matchedResults = [];
let visibleRecipesCount = 4;
let allRecipesFromDB = []; 

async function loadAllRecipes() {
    try {
        const response = await fetch('/api/recipes');
        allRecipesFromDB = await response.json();
    } catch (error) {
        console.error('Ошибка загрузки рецептов:', error);
    }
}

function getSelectedIngredients() {
    return Array.from(
        ingredientsGrid.querySelectorAll('input:checked')
    ).map(input => input.value.toLowerCase());
}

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
        const favorites = await response.json();
        return favorites.map(fav => String(fav.id));
    } catch (error) {
        return [];
    }
}

async function toggleFavorite(recipeId) {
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

        if (response.ok) {
            await renderMatchedRecipes();
        }
    } catch (error) {
        console.error('Ошибка избранного:', error);
    }
}
function findMatchingRecipes() {
    const selectedIngredients = getSelectedIngredients();

    if (selectedIngredients.length === 0) {
        matchedResults = [];
        matchedRecipes.innerHTML = '';
        findEmpty.textContent = 'Сначала отметьте хотя бы один ингредиент.';
        findEmpty.style.display = 'block';
        moreRecipesButton.hidden = true;
        return;
    }

    matchedResults = allRecipesFromDB
        .map(recipe => {
            const recipeIngredients = recipe.ingredients_list || [];
            const matchingCount = recipeIngredients.filter(ingredient =>
                selectedIngredients.includes(ingredient)
            ).length;

            return {
                ...recipe,
                name: recipe.title,
                time: recipe.cooking_time + ' мин',
                portions: recipe.servings + ' порций',
                matchingCount,
                totalIngredients: recipeIngredients.length
            };
        })
        .filter(recipe => recipe.matchingCount > 0) 
        .sort((a, b) => b.matchingCount - a.matchingCount); 

    visibleRecipesCount = 4;
    renderMatchedRecipes();
}
async function renderMatchedRecipes() {
    matchedRecipes.innerHTML = '';

    if (matchedResults.length === 0) {
        findEmpty.textContent = 'Пока не удалось найти подходящие рецепты. Попробуйте выбрать другие ингредиенты.';
        findEmpty.style.display = 'block';
        moreRecipesButton.hidden = true;
        return;
    }

    findEmpty.style.display = 'none';

    const favorites = await getFavoritesFromDB();

    const visibleRecipes = matchedResults.slice(0, visibleRecipesCount);

    visibleRecipes.forEach(recipe => {
        const isFavorite = favorites.includes(String(recipe.id));

        const card = document.createElement('article');
        card.className = 'matched-recipe-card';

        const link = document.createElement('a');
        link.href = 'recipe.html?id=' + recipe.id;

        const image = document.createElement('img');
        image.className = 'matched-recipe-image';
        image.src = 'images/' + recipe.image;
        image.alt = recipe.name;
        image.onerror = function() { this.src = 'images/avatar.png'; };

        const info = document.createElement('div');
        info.className = 'matched-recipe-info';

        const title = document.createElement('h3');
        title.textContent = recipe.name;

        const details = document.createElement('div');
        details.className = 'matched-recipe-details';

        details.innerHTML = `
            <span>
                <img src="images/clock.png" alt="">
                ${recipe.time}
            </span>
            <span>
                <img src="images/portions.png" alt="">
                ${recipe.portions}
            </span>
        `;

        info.appendChild(title);
        info.appendChild(details);

        link.appendChild(image);
        info.appendChild(details);

        link.appendChild(image);
        link.appendChild(info);

        const favoriteButton = document.createElement('button');
        favoriteButton.className = 'matched-favorite' + (isFavorite ? ' active' : '');
        favoriteButton.type = 'button';
        favoriteButton.textContent = isFavorite ? '♥' : '♡';

        favoriteButton.addEventListener('click', function(event) {
            event.preventDefault();
            toggleFavorite(recipe.id);
        });

        card.appendChild(link);
        card.appendChild(favoriteButton);

        matchedRecipes.appendChild(card);
    });

    moreRecipesButton.hidden = visibleRecipesCount >= matchedResults.length;
}

findButton.addEventListener('click', findMatchingRecipes);

moreRecipesButton.addEventListener('click', function() {
    visibleRecipesCount += 4;
    renderMatchedRecipes();
});

loadAllRecipes();