const urlParams = new URLSearchParams(window.location.search);
const recipeId = urlParams.get('id');

let currentRecipe = null;
let currentPortions = 1;
let basePortions = 1;
let baseIngredients = [];

async function loadRecipe() {
    if (!recipeId) {
        showNotFound();
        return;
    }

    try {
        const response = await fetch(`/api/recipes/${recipeId}`);
        
        if (!response.ok) {
            throw new Error('Рецепт не найден');
        }

        const dbRecipe = await response.json();

        currentRecipe = {
            id: dbRecipe.id,
            name: dbRecipe.title,
            category: dbRecipe.category || 'Разное',
            image: dbRecipe.image,
            description: dbRecipe.description,
            time: dbRecipe.cooking_time + ' мин',
            portions: dbRecipe.servings + ' порций',
            ingredients: dbRecipe.ingredients || [],
            steps: dbRecipe.steps || []
        };

        showRecipe();

    } catch (error) {
        console.error('Ошибка загрузки рецепта:', error);
        showNotFound();
    }
}

function showNotFound() {
    const recipeContainer = document.querySelector('.recipe-container');
    if (recipeContainer) {
        recipeContainer.innerHTML = `
            <div class="recipe-not-found" style="text-align: center; padding: 80px 20px;">
                <h2 style="font-size: 28px; color: #563b29; margin-bottom: 15px;">Рецепт не найден</h2>
                <p style="color: #817368; margin-bottom: 25px;">Возможно, вы перешли по неверной ссылке или рецепт был удален.</p>
                <a href="recipes.html" style="display: inline-block; padding: 12px 24px; background: #a97950; color: white; border-radius: 8px; text-decoration: none;">Вернуться к рецептам</a>
            </div>
        `;
    }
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

function showRecipe() {
    if (!currentRecipe) return;

    const recipeImage = document.getElementById('recipeImage');
    const recipeName = document.getElementById('recipeName');
    const recipeCategory = document.getElementById('recipeCategory');
    const recipeDescription = document.getElementById('recipeDescription');
    const recipeTime = document.getElementById('recipeTime');
    const recipePortions = document.getElementById('recipePortions');
    const breadcrumbName = document.getElementById('breadcrumbName');

    if (recipeImage) {
        recipeImage.src = 'images/' + currentRecipe.image;
        recipeImage.alt = currentRecipe.name;
    }

    if (recipeName) recipeName.textContent = currentRecipe.name;
    if (recipeCategory) recipeCategory.textContent = currentRecipe.category;
    if (recipeDescription) recipeDescription.textContent = currentRecipe.description;
    if (recipeTime) recipeTime.textContent = currentRecipe.time;

    const portionsMatch = currentRecipe.portions.match(/\d+/);
    basePortions = portionsMatch ? parseInt(portionsMatch[0]) : 1;
    currentPortions = basePortions;
    
    if (recipePortions) {
        let word = "порций";
        if (currentPortions % 10 === 1 && currentPortions % 100 !== 11) word = "порция";
        else if ([2,3,4].includes(currentPortions % 10) && ![12,13,14].includes(currentPortions % 100)) word = "порции";
        recipePortions.textContent = `${currentPortions} ${word}`;
    }

    baseIngredients = [...currentRecipe.ingredients];

    if (breadcrumbName) breadcrumbName.textContent = currentRecipe.name;

    showIngredients();
    showSteps();
    showSimilarRecipes();
    updateFavoriteButton();
    showComments();
}

function showIngredients() {
    const ingredientsList = document.getElementById('ingredientsList');
    if (!ingredientsList) return;

    ingredientsList.innerHTML = '';
    const ratio = currentPortions / basePortions;

    const fractionMap = {
        '½': 0.5, '⅓': 1/3, '⅔': 2/3, '¼': 0.25, '¾': 0.75,
        '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875
    };

    baseIngredients.forEach(function(ingredient) {
        const li = document.createElement('li');
        
        const newIngredient = ingredient.replace(/([½⅓⅔¼¾⅛⅜⅝⅞]|\d+(?:[.,]\d+)?)/, (match) => {
            let num = fractionMap[match] ? fractionMap[match] : parseFloat(match.replace(',', '.'));
            const newNum = num * ratio;
            
            if (Number.isInteger(newNum)) return newNum;
            return Number(newNum.toFixed(2));
        });

        li.textContent = newIngredient;
        ingredientsList.appendChild(li);
    });
}

function showSteps() {
    const preparationList = document.getElementById('preparationList');
    if (!preparationList) return;
    preparationList.innerHTML = '';

    currentRecipe.steps.forEach(function(step) {
        const li = document.createElement('li');
        li.textContent = step;
        preparationList.appendChild(li);
    });
}

async function showSimilarRecipes() {
    const similarRecipesContainer = document.getElementById('similarRecipes');
    if (!similarRecipesContainer) return;
    similarRecipesContainer.innerHTML = '';

    try {
        const response = await fetch('/api/recipes');
        const allRecipes = await response.json();

        let similar = allRecipes.filter(function(recipe) {
            return recipe.id !== currentRecipe.id && recipe.category === currentRecipe.category;
        }).slice(0, 4);

        if (similar.length < 4) {
            const otherRecipes = allRecipes
                .filter(function(recipe) {
                    return recipe.id !== currentRecipe.id && !similar.some(item => item.id === recipe.id);
                })
                .slice(0, 4 - similar.length);
            similar.push(...otherRecipes);
        }

        similar.forEach(function(dbRecipe) {
            const card = document.createElement('a');
            card.className = 'similar-recipe-card';
            card.href = 'recipe.html?id=' + dbRecipe.id;

            const image = document.createElement('img');
            image.src = 'images/' + dbRecipe.image;
            image.alt = dbRecipe.title;
            image.onerror = function() { this.src = 'images/avatar.png'; };

            const name = document.createElement('h3');
            name.textContent = dbRecipe.title;

            const category = document.createElement('p');
            category.textContent = dbRecipe.category || 'Разное';

            card.appendChild(image);
            card.appendChild(name);
            card.appendChild(category);

            similarRecipesContainer.appendChild(card);
        });
    } catch (error) {
        console.error('Ошибка загрузки похожих рецептов:', error);
    }
}

async function updateFavoriteButton() {
    const favoriteButton = document.getElementById('favoriteButton');
    const favoriteIcon = document.getElementById('favoriteIcon');
    const favoriteText = document.getElementById('favoriteText');

    if (!favoriteButton || !currentRecipe) return;

    const favorites = await getFavoritesFromDB();
    const isFavorite = favorites.includes(String(currentRecipe.id));

    favoriteButton.classList.toggle('active', isFavorite);
    if (favoriteIcon) favoriteIcon.textContent = isFavorite ? '♥' : '♡';
    if (favoriteText) favoriteText.textContent = isFavorite ? 'В избранном' : 'В избранное';
}

async function toggleFavorite() {
    const currentUser = getCurrentUser();

    if (!currentUser || !currentUser.email) {
        alert('Чтобы добавить рецепт в избранное, войдите в аккаунт!');
        window.location.href = 'login.html';
        return;
    }

    if (!currentRecipe) return;

    try {
        const response = await fetch('/api/favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: currentUser.email, 
                recipeId: Number(currentRecipe.id) 
            })
        });

        if (response.ok) {
            await updateFavoriteButton();
        }
    } catch (error) {
        console.error('Ошибка избранного:', error);
    }
}

const favoriteButton = document.getElementById('favoriteButton');
if (favoriteButton) {
    favoriteButton.addEventListener('click', toggleFavorite);
}

let selectedRating = 5;

async function showComments() {
    const commentsList = document.getElementById('commentsList');
    const commentsCount = document.getElementById('commentsCount');
    if (!commentsList || !currentRecipe) return;

    try {
        const response = await fetch(`/api/comments/${currentRecipe.id}`);
        const comments = await response.json();

        if (commentsCount) commentsCount.textContent = 'Комментариев: ' + comments.length;

        commentsList.innerHTML = '';
        if (comments.length === 0) {
            commentsList.textContent = 'Пока нет комментариев. Будьте первым!';
            return;
        }

        const currentUser = getCurrentUser();

        comments.forEach(comment => {
            const item = document.createElement('div');
            item.className = 'comment-item';

            const header = document.createElement('div');
            header.className = 'comment-header';

            const author = document.createElement('strong');
            author.textContent = comment.name || 'Пользователь';

            const date = document.createElement('span');
            if (comment.created_at) {
                date.textContent = new Date(comment.created_at).toLocaleDateString('ru-RU');
            }

            header.append(author, date);

            if (currentUser && String(currentUser.id) === String(comment.user_id)) {
                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = "Удалить";
                deleteBtn.style.cssText = "background: none; border: none; color: #c77d6e; font-size: 11px; cursor: pointer; text-decoration: underline; padding: 0; margin-left: 10px;";
                
                deleteBtn.addEventListener('click', async () => {
                    if (!confirm("Удалить ваш комментарий?")) return;
                    await fetch(`/api/comments/${comment.id}`, { method: 'DELETE' });
                    showComments();
                });
                header.appendChild(deleteBtn);
            }

            const rating = document.createElement('div');
            rating.className = 'comment-rating';
            const ratingValue = Math.min(5, Math.max(0, Number(comment.rating) || 0));
            rating.textContent = '★'.repeat(ratingValue) + '☆'.repeat(5 - ratingValue);

            const text = document.createElement('p');
            text.textContent = comment.text || '';

            item.append(header, rating, text);
            commentsList.appendChild(item);
        });
    } catch (error) {
        console.error('Ошибка загрузки комментариев:', error);
        commentsList.textContent = 'Ошибка загрузки комментариев.';
    }
}

const ratingButtons = document.querySelectorAll('#ratingSelect button');
ratingButtons.forEach(function(button) {
    button.addEventListener('click', function() {
        selectedRating = Number(button.dataset.rating);
        ratingButtons.forEach(item => item.classList.toggle('active', Number(item.dataset.rating) <= selectedRating));
    });
});

const commentForm = document.getElementById('commentForm');
if (commentForm) {
    commentForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        const loginMessage = document.getElementById('loginMessage');
        const commentText = document.getElementById('commentText');
        const currentUser = getCurrentUser();

        if (!currentUser || !currentUser.email) {
            if (loginMessage) loginMessage.textContent = 'Чтобы оставить комментарий, необходимо войти в аккаунт.';
            return;
        }

        const text = commentText?.value.trim();
        if (!text) {
            if (loginMessage) loginMessage.textContent = 'Напишите комментарий.';
            return;
        }

        try {
            const response = await fetch('/api/comments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    email: currentUser.email, 
                    recipeId: currentRecipe.id,
                    text: text,
                    rating: selectedRating
                })
            });

            if (response.ok) {
                commentForm.reset();
                selectedRating = 5;
                ratingButtons.forEach(btn => btn.classList.toggle('active', Number(btn.dataset.rating) <= 5));
                if (loginMessage) loginMessage.textContent = 'Комментарий успешно добавлен!';
                showComments();
            }
        } catch (error) {
            console.error('Ошибка отправки:', error);
        }
    });
}

const commentsSort = document.getElementById('commentsSort');
if (commentsSort) {
    commentsSort.addEventListener('change', async function() {
        const commentsList = document.getElementById('commentsList');
        if (!commentsList) return;

        const response = await fetch(`/api/comments/${currentRecipe.id}`);
        let comments = await response.json();

        const sortType = commentsSort.value;
        if (sortType === 'newest') comments.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        if (sortType === 'oldest') comments.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        if (sortType === 'rating') comments.sort((a, b) => Number(b.rating) - Number(a.rating));

        commentsList.innerHTML = '';
        if (comments.length === 0) {
            commentsList.textContent = 'Пока нет комментариев. Будьте первым!';
            return;
        }

        const currentUser = getCurrentUser();
        comments.forEach(comment => {
            const item = document.createElement('div');
            item.className = 'comment-item';
            const header = document.createElement('div');
            header.className = 'comment-header';
            const author = document.createElement('strong');
            author.textContent = comment.name || 'Пользователь';
            const date = document.createElement('span');
            if (comment.created_at) date.textContent = new Date(comment.created_at).toLocaleDateString('ru-RU');
            header.append(author, date);
            
            if (currentUser && String(currentUser.id) === String(comment.user_id)) {
                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = "Удалить";
                deleteBtn.style.cssText = "background: none; border: none; color: #c77d6e; font-size: 11px; cursor: pointer; text-decoration: underline; padding: 0; margin-left: 10px;";
                deleteBtn.addEventListener('click', async () => {
                    if (!confirm("Удалить ваш комментарий?")) return;
                    await fetch(`/api/comments/${comment.id}`, { method: 'DELETE' });
                    commentsSort.dispatchEvent(new Event('change'));
                });
                header.appendChild(deleteBtn);
            }

            const rating = document.createElement('div');
            rating.className = 'comment-rating';
            const ratingValue = Math.min(5, Math.max(0, Number(comment.rating) || 0));
            rating.textContent = '★'.repeat(ratingValue) + '☆'.repeat(5 - ratingValue);

            const text = document.createElement('p');
            text.textContent = comment.text || '';

            item.append(header, rating, text);
            commentsList.appendChild(item);
        });
    });
}

const decreaseBtn = document.getElementById('decreasePortions');
const increaseBtn = document.getElementById('increasePortions');

if (decreaseBtn && increaseBtn) {
    decreaseBtn.addEventListener('click', () => {
        if (currentPortions > 1) {
            currentPortions--;
            const recipePortions = document.getElementById('recipePortions');
            if (recipePortions) {
                let word = "порций";
                if (currentPortions % 10 === 1 && currentPortions % 100 !== 11) word = "порция";
                else if ([2,3,4].includes(currentPortions % 10) && ![12,13,14].includes(currentPortions % 100)) word = "порции";
                recipePortions.textContent = `${currentPortions} ${word}`;
            }
            showIngredients();
        }
    });

    increaseBtn.addEventListener('click', () => {
        currentPortions++;
        const recipePortions = document.getElementById('recipePortions');
        if (recipePortions) {
            let word = "порций";
            if (currentPortions % 10 === 1 && currentPortions % 100 !== 11) word = "порция";
            else if ([2,3,4].includes(currentPortions % 10) && ![12,13,14].includes(currentPortions % 100)) word = "порции";
            recipePortions.textContent = `${currentPortions} ${word}`;
        }
        showIngredients();
    });
}

loadRecipe();