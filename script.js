let currentUser = null;
let categories = [];
let books = [];
let notes = [];
let photos = [];
let reflections = [];
let stats = {};
let pdfTexts = {};

let currentBook = null;
let currentCategory = null;
let currentCalendarDate = new Date();
let timer = 0;
let timerInterval = null;
let isRegister = false;
let pendingPhoto = null;

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

document.addEventListener('DOMContentLoaded', function() {
    
    document.getElementById('loginBtn').addEventListener('click', handleLogin);
    document.getElementById('switchMode').addEventListener('click', toggleMode);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    
    document.querySelectorAll('.tab').forEach(function(tab) {
        tab.addEventListener('click', function() {
            switchTab(tab.dataset.tab);
        });
    });
    
    
    document.getElementById('addCategoryBtn').addEventListener('click', showCategoryModal);
    document.getElementById('saveCategoryBtn').addEventListener('click', saveCategory);
    document.getElementById('cancelCategoryBtn').addEventListener('click', closeCategoryModal);
    
    
    document.getElementById('saveBookBtn').addEventListener('click', saveBook);
    document.getElementById('cancelBookBtn').addEventListener('click', closeBookModal);
    document.getElementById('backBtn').addEventListener('click', backToBookshelf);
    
    
    document.getElementById('addPdfBtn').addEventListener('click', function() {
        document.getElementById('pdfFileInput').click();
    });
    document.getElementById('addPhotoBtn').addEventListener('click', function() {
        document.getElementById('photoFileInput').click();
    });
    document.getElementById('pdfFileInput').addEventListener('change', handlePdfUpload);
    document.getElementById('photoFileInput').addEventListener('change', handlePhotoUpload);
    
    
    document.getElementById('searchBtn').addEventListener('click', searchPdf);
    document.getElementById('searchInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') searchPdf();
    });
    
    
    document.getElementById('startBtn').addEventListener('click', startTimer);
    document.getElementById('stopBtn').addEventListener('click', stopTimer);
    
    
    document.getElementById('saveNoteBtn').addEventListener('click', saveNote);
    document.getElementById('cancelNoteBtn').addEventListener('click', closeNoteModal);
    
    
    document.getElementById('savePhotoNoteBtn').addEventListener('click', savePhotoNote);
    document.getElementById('skipPhotoNoteBtn').addEventListener('click', skipPhotoNote);
    
    
    document.getElementById('saveReflectionBtn').addEventListener('click', saveReflection);
    document.getElementById('skipReflectionBtn').addEventListener('click', skipReflection);
    
    
    document.getElementById('prevMonth').addEventListener('click', function() {
        changeMonth(-1);
    });
    document.getElementById('nextMonth').addEventListener('click', function() {
        changeMonth(1);
    });
    
    checkLogin();
});


function toggleMode() {
    isRegister = !isRegister;
    document.getElementById('loginBtn').textContent = isRegister ? 'Register' : 'Login';
    document.getElementById('switchMode').textContent = isRegister ? 
        'Already have an account? Login' : "Don't have an account? Register";
}

function handleLogin() {
    var username = document.getElementById('usernameInput').value.trim();
    var password = document.getElementById('passwordInput').value.trim();
    
    if (!username || !password) {
        alert('Please enter username and password');
        return;
    }
    
    var users = JSON.parse(localStorage.getItem('users') || '{}');
    
    if (isRegister) {
        if (users[username]) {
            alert('Username already exists');
            return;
        }
        users[username] = password;
        localStorage.setItem('users', JSON.stringify(users));
        alert('Registration successful! Please login.');
        toggleMode();
    } else {
        if (users[username] !== password) {
            alert('Invalid username or password');
            return;
        }
        currentUser = username;
        localStorage.setItem('currentUser', username);
        loadData();
        showApp();
    }
}

function checkLogin() {
    var saved = localStorage.getItem('currentUser');
    if (saved) {
        currentUser = saved;
        loadData();
        showApp();
    }
}

function handleLogout() {
    if (timerInterval) {
        alert('Please stop the timer first');
        return;
    }
    currentUser = null;
    localStorage.removeItem('currentUser');
    document.getElementById('mainApp').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('usernameInput').value = '';
    document.getElementById('passwordInput').value = '';
}

function showApp() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('mainApp').style.display = 'block';
    document.getElementById('userName').textContent = currentUser;
    renderCategories();
    renderCalendar();
    updateStats();
    updateBookSelect();
}


function loadData() {
    categories = JSON.parse(localStorage.getItem(currentUser + '_categories') || '[]');
    books = JSON.parse(localStorage.getItem(currentUser + '_books') || '[]');
    notes = JSON.parse(localStorage.getItem(currentUser + '_notes') || '[]');
    photos = JSON.parse(localStorage.getItem(currentUser + '_photos') || '[]');
    reflections = JSON.parse(localStorage.getItem(currentUser + '_reflections') || '[]');
    stats = JSON.parse(localStorage.getItem(currentUser + '_stats') || '{}');
    pdfTexts = JSON.parse(localStorage.getItem(currentUser + '_pdfTexts') || '{}');
}

function saveData() {
    localStorage.setItem(currentUser + '_categories', JSON.stringify(categories));
    localStorage.setItem(currentUser + '_books', JSON.stringify(books));
    localStorage.setItem(currentUser + '_notes', JSON.stringify(notes));
    localStorage.setItem(currentUser + '_photos', JSON.stringify(photos));
    localStorage.setItem(currentUser + '_reflections', JSON.stringify(reflections));
    localStorage.setItem(currentUser + '_stats', JSON.stringify(stats));
    localStorage.setItem(currentUser + '_pdfTexts', JSON.stringify(pdfTexts));
}


function switchTab(tabName) {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.remove('active');
    }
    
    var contents = document.querySelectorAll('.tab-content');
    for (var i = 0; i < contents.length; i++) {
        contents[i].style.display = 'none';
    }
    
    document.getElementById('bookDetail').style.display = 'none';
    
    document.querySelector('.tab[data-tab="' + tabName + '"]').classList.add('active');
    document.getElementById(tabName + 'Tab').style.display = 'block';
    
    if (tabName === 'calendar') renderCalendar();
    if (tabName === 'timer') {
        updateStats();
        updateBookSelect();
    }
}


function showCategoryModal() {
    document.getElementById('categoryModal').style.display = 'flex';
    document.getElementById('categoryNameInput').value = '';
    document.getElementById('categoryNameInput').focus();
}

function closeCategoryModal() {
    document.getElementById('categoryModal').style.display = 'none';
}

function saveCategory() {
    var name = document.getElementById('categoryNameInput').value.trim();
    if (!name) {
        alert('Please enter a category name');
        return;
    }
    
    categories.push({
        id: Date.now(),
        name: name,
        created: new Date().toLocaleDateString()
    });
    
    saveData();
    closeCategoryModal();
    renderCategories();
}

function deleteCategory(id) {
    if (!confirm('Delete this category and all its books?')) return;
    
    var categoryBooks = [];
    for (var i = 0; i < books.length; i++) {
        if (books[i].categoryId === id) {
            categoryBooks.push(books[i]);
        }
    }
    
    for (var i = 0; i < categoryBooks.length; i++) {
        var bookId = categoryBooks[i].id;
        notes = notes.filter(function(n) { return n.bookId !== bookId; });
        photos = photos.filter(function(p) { return p.bookId !== bookId; });
        reflections = reflections.filter(function(r) { return r.bookId !== bookId; });
        delete pdfTexts[bookId];
    }
    
    books = books.filter(function(b) { return b.categoryId !== id; });
    categories = categories.filter(function(c) { return c.id !== id; });
    
    saveData();
    renderCategories();
    updateBookSelect();
}

function toggleCategory(id) {
    var bookList = document.getElementById('books-' + id);
    if (bookList.classList.contains('open')) {
        bookList.classList.remove('open');
    } else {
        bookList.classList.add('open');
    }
}

function renderCategories() {
    var container = document.getElementById('categoryList');
    
    if (categories.length === 0) {
        container.innerHTML = '<p class="empty">No categories yet. Create one to organize your books.</p>';
        return;
    }
    
    var html = '';
    for (var i = 0; i < categories.length; i++) {
        var cat = categories[i];
        var catBooks = [];
        for (var j = 0; j < books.length; j++) {
            if (books[j].categoryId === cat.id) {
                catBooks.push(books[j]);
            }
        }
        
        html += '<div class="category-item">';
        html += '<div class="category-header" onclick="toggleCategory(' + cat.id + ')">';
        html += '<span>' + cat.name + ' (' + catBooks.length + ')</span>';
        html += '<div class="category-actions">';
        html += '<button onclick="event.stopPropagation(); showBookModal(' + cat.id + ')">+ Book</button>';
        html += '<button class="delete-btn" onclick="event.stopPropagation(); deleteCategory(' + cat.id + ')">Delete</button>';
        html += '</div></div>';
        
        html += '<div class="book-list" id="books-' + cat.id + '">';
        if (catBooks.length === 0) {
            html += '<p class="empty">No books in this category.</p>';
        } else {
            for (var j = 0; j < catBooks.length; j++) {
                var book = catBooks[j];
                var bookNotes = notes.filter(function(n) { return n.bookId === book.id; });
                var bookPhotos = photos.filter(function(p) { return p.bookId === book.id; });
                
                html += '<div class="book-item">';
                html += '<div class="book-info" onclick="viewBook(' + book.id + ')">';
                html += '<div class="title">' + book.title + '</div>';
                html += '<div class="author">by ' + book.author + '</div>';
                html += '<div class="meta">Notes: ' + bookNotes.length + ' | Photos: ' + bookPhotos.length + ' | Time: ' + formatTime(book.readingTime || 0) + '</div>';
                html += '</div>';
                html += '<button onclick="event.stopPropagation(); deleteBook(' + book.id + ')">Delete</button>';
                html += '</div>';
            }
        }
        html += '</div></div>';
    }
    
    container.innerHTML = html;
}


function showBookModal(categoryId) {
    currentCategory = categoryId;
    document.getElementById('bookModal').style.display = 'flex';
    document.getElementById('bookTitleInput').value = '';
    document.getElementById('bookAuthorInput').value = '';
    document.getElementById('bookTitleInput').focus();
}

function closeBookModal() {
    document.getElementById('bookModal').style.display = 'none';
    currentCategory = null;
}

function saveBook() {
    var title = document.getElementById('bookTitleInput').value.trim();
    var author = document.getElementById('bookAuthorInput').value.trim();
    
    if (!title) {
        alert('Please enter a book title');
        return;
    }
    
    books.push({
        id: Date.now(),
        categoryId: currentCategory,
        title: title,
        author: author || 'Unknown',
        readingTime: 0,
        created: new Date().toLocaleDateString()
    });
    
    saveData();
    closeBookModal();
    renderCategories();
    updateBookSelect();
}

function deleteBook(id) {
    if (!confirm('Delete this book and all its notes?')) return;
    
    books = books.filter(function(b) { return b.id !== id; });
    notes = notes.filter(function(n) { return n.bookId !== id; });
    photos = photos.filter(function(p) { return p.bookId !== id; });
    reflections = reflections.filter(function(r) { return r.bookId !== id; });
    delete pdfTexts[id];
    
    saveData();
    renderCategories();
    updateBookSelect();
}

function viewBook(id) {
    currentBook = null;
    for (var i = 0; i < books.length; i++) {
        if (books[i].id === id) {
            currentBook = books[i];
            break;
        }
    }
    
    document.getElementById('bookshelfTab').style.display = 'none';
    document.getElementById('bookDetail').style.display = 'block';
    
    document.getElementById('bookInfo').innerHTML = 
        '<h2>' + currentBook.title + '</h2>' +
        '<p>Author: ' + currentBook.author + '</p>' +
        '<p>Reading time: ' + formatTime(currentBook.readingTime || 0) + '</p>' +
        '<p>Added: ' + currentBook.created + '</p>';
    
    var hasPdf = pdfTexts[currentBook.id] && pdfTexts[currentBook.id].length > 0;
    document.getElementById('pdfSection').style.display = hasPdf ? 'block' : 'none';
    document.getElementById('searchResults').innerHTML = '';
    document.getElementById('searchInput').value = '';
    
    renderNotes();
}

function backToBookshelf() {
    document.getElementById('bookDetail').style.display = 'none';
    document.getElementById('bookshelfTab').style.display = 'block';
    currentBook = null;
    renderCategories();
}


function handlePdfUpload(e) {
    var file = e.target.files[0];
    if (!file) return;
    
    alert('Processing PDF... Please wait.');
    
    var reader = new FileReader();
    reader.onload = function(event) {
        var typedArray = new Uint8Array(event.target.result);
        
        pdfjsLib.getDocument(typedArray).promise.then(function(pdf) {
            var pages = [];
            var totalPages = pdf.numPages;
            var pagesProcessed = 0;
            
            for (var i = 1; i <= totalPages; i++) {
                (function(pageNum) {
                    pdf.getPage(pageNum).then(function(page) {
                        page.getTextContent().then(function(textContent) {
                            var text = '';
                            for (var j = 0; j < textContent.items.length; j++) {
                                text += textContent.items[j].str + ' ';
                            }
                            pages[pageNum - 1] = { page: pageNum, text: text };
                            pagesProcessed++;
                            
                            if (pagesProcessed === totalPages) {
                                if (!pdfTexts[currentBook.id]) pdfTexts[currentBook.id] = [];
                                pdfTexts[currentBook.id] = pdfTexts[currentBook.id].concat(pages);
                                saveData();
                                document.getElementById('pdfSection').style.display = 'block';
                                alert('PDF added! ' + totalPages + ' pages.');
                            }
                        });
                    });
                })(i);
            }
        }).catch(function(err) {
            console.error(err);
            alert('Error processing PDF');
        });
    };
    reader.readAsArrayBuffer(file);
    
    e.target.value = '';
}

function searchPdf() {
    var query = document.getElementById('searchInput').value.trim().toLowerCase();
    if (!query) {
        alert('Please enter a search term');
        return;
    }
    
    var pages = pdfTexts[currentBook.id];
    if (!pages || pages.length === 0) {
        alert('No PDF content to search');
        return;
    }
    
    var results = [];
    for (var i = 0; i < pages.length; i++) {
        var p = pages[i];
        var lowerText = p.text.toLowerCase();
        if (lowerText.indexOf(query) !== -1) {
            var idx = lowerText.indexOf(query);
            var start = Math.max(0, idx - 60);
            var end = Math.min(p.text.length, idx + query.length + 60);
            var context = p.text.substring(start, end);
            if (start > 0) context = '...' + context;
            if (end < p.text.length) context = context + '...';
            
            results.push({ page: p.page, context: context });
        }
    }
    
    var container = document.getElementById('searchResults');
    
    if (results.length === 0) {
        container.innerHTML = '<p class="empty">No results found.</p>';
        return;
    }
    
    var html = '';
    for (var i = 0; i < results.length; i++) {
        var r = results[i];
        var highlighted = r.context.replace(new RegExp('(' + query + ')', 'gi'), '<mark>$1</mark>');
        html += '<div class="result-item">';
        html += '<div class="page-num">Page ' + r.page + '</div>';
        html += '<div class="context">' + highlighted + '</div>';
        html += '<button onclick="saveSearchResult(' + i + ')">Save as Note</button>';
        html += '</div>';
    }
    
    container.innerHTML = html;
    window.searchResults = results;
}

function saveSearchResult(index) {
    var result = window.searchResults[index];
    document.getElementById('selectedText').textContent = result.context;
    document.getElementById('noteLocation').value = 'Page ' + result.page;
    document.getElementById('noteThoughts').value = '';
    document.getElementById('noteTags').value = '';
    document.getElementById('noteModal').style.display = 'flex';
}


function handlePhotoUpload(e) {
    var file = e.target.files[0];
    if (!file) return;
    
    var reader = new FileReader();
    reader.onload = function(event) {
        pendingPhoto = {
            id: Date.now(),
            bookId: currentBook.id,
            data: event.target.result,
            date: new Date().toLocaleString()
        };
        
        document.getElementById('photoNoteText').value = '';
        document.getElementById('photoNoteModal').style.display = 'flex';
    };
    reader.readAsDataURL(file);
    
    e.target.value = '';
}

function savePhotoNote() {
    var noteText = document.getElementById('photoNoteText').value.trim();
    pendingPhoto.note = noteText;
    photos.push(pendingPhoto);
    saveData();
    pendingPhoto = null;
    document.getElementById('photoNoteModal').style.display = 'none';
    renderNotes();
    alert('Photo saved!');
}

function skipPhotoNote() {
    pendingPhoto.note = '';
    photos.push(pendingPhoto);
    saveData();
    pendingPhoto = null;
    document.getElementById('photoNoteModal').style.display = 'none';
    renderNotes();
    alert('Photo saved!');
}

function deletePhoto(id) {
    if (!confirm('Delete this photo?')) return;
    photos = photos.filter(function(p) { return p.id !== id; });
    saveData();
    renderNotes();
}


function saveNote() {
    var highlight = document.getElementById('selectedText').textContent;
    var location = document.getElementById('noteLocation').value.trim();
    var thoughts = document.getElementById('noteThoughts').value.trim();
    var tagsInput = document.getElementById('noteTags').value.trim();
    var tags = [];
    if (tagsInput) {
        var tagArray = tagsInput.split(',');
        for (var i = 0; i < tagArray.length; i++) {
            var t = tagArray[i].trim();
            if (t) tags.push(t);
        }
    }
    
    notes.push({
        id: Date.now(),
        bookId: currentBook.id,
        highlight: highlight,
        location: location || 'Not specified',
        thoughts: thoughts,
        tags: tags,
        date: new Date().toLocaleString()
    });
    
    saveData();
    closeNoteModal();
    
    document.getElementById('searchResults').innerHTML = '';
    document.getElementById('searchInput').value = '';
    
    renderNotes();
    alert('Note saved!');
}

function closeNoteModal() {
    document.getElementById('noteModal').style.display = 'none';
}

function renderNotes() {
    var container = document.getElementById('noteList');
    var bookNotes = notes.filter(function(n) { return n.bookId === currentBook.id; });
    var bookPhotos = photos.filter(function(p) { return p.bookId === currentBook.id; });
    var bookReflections = reflections.filter(function(r) { return r.bookId === currentBook.id; });
    
    var html = '';
    
    if (bookReflections.length > 0) {
        html += '<h4>Reading Reflections</h4>';
        for (var i = 0; i < bookReflections.length; i++) {
            var r = bookReflections[i];
            html += '<div class="reflection-card">';
            html += '<div class="meta">Read for ' + formatTime(r.duration) + ' on ' + r.date + '</div>';
            html += '<p>' + r.text + '</p>';
            html += '</div>';
        }
    }
    
    if (bookNotes.length > 0) {
        html += '<h4>Highlights & Notes</h4>';
        for (var i = 0; i < bookNotes.length; i++) {
            var n = bookNotes[i];
            html += '<div class="note-card">';
            html += '<div class="highlight">"' + n.highlight + '"</div>';
            html += '<div class="meta">Location: ' + n.location + '</div>';
            if (n.thoughts) html += '<div class="thoughts">' + n.thoughts + '</div>';
            if (n.tags.length > 0) {
                html += '<div class="tags">';
                for (var j = 0; j < n.tags.length; j++) {
                    html += '<span>#' + n.tags[j] + '</span>';
                }
                html += '</div>';
            }
            html += '<div class="date">' + n.date + '</div>';
            html += '</div>';
        }
    }
    
    if (bookPhotos.length > 0) {
        html += '<h4>Photos</h4>';
        for (var i = 0; i < bookPhotos.length; i++) {
            var p = bookPhotos[i];
            html += '<div class="photo-item">';
            html += '<img src="' + p.data + '" alt="Photo">';
            if (p.note) html += '<div class="photo-note">' + p.note + '</div>';
            html += '<div class="meta">' + p.date + '</div>';
            html += '<button onclick="deletePhoto(' + p.id + ')">Delete</button>';
            html += '</div>';
        }
    }
    
    if (!html) {
        html = '<p class="empty">No notes yet. Add a PDF or photo to start.</p>';
    }
    
    container.innerHTML = html;
}


function changeMonth(delta) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + delta);
    renderCalendar();
}

function renderCalendar() {
    var year = currentCalendarDate.getFullYear();
    var month = currentCalendarDate.getMonth();
    
    var monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    
    document.getElementById('calendarMonth').textContent = monthNames[month] + ' ' + year;
    
    var firstDay = new Date(year, month, 1).getDay();
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var today = new Date();
    var todayStr = today.toISOString().split('T')[0];
    
    var html = '';
    
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (var i = 0; i < days.length; i++) {
        html += '<div class="calendar-day-header">' + days[i] + '</div>';
    }
    
    for (var i = 0; i < firstDay; i++) {
        html += '<div class="calendar-day empty"></div>';
    }
    
    for (var day = 1; day <= daysInMonth; day++) {
        var dateStr = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
        var hasReading = stats.daily && stats.daily[dateStr] && stats.daily[dateStr] > 0;
        var isToday = dateStr === todayStr;
        
        var classes = 'calendar-day clickable';
        if (hasReading) classes += ' checked';
        if (isToday) classes += ' today';
        
        html += '<div class="' + classes + '" onclick="showDayDetail(\'' + dateStr + '\')">' + day + '</div>';
    }
    
    document.getElementById('calendarGrid').innerHTML = html;
    
    var monthKey = year + '-' + String(month + 1).padStart(2, '0');
    var monthReadingDays = 0;
    if (stats.daily) {
        for (var key in stats.daily) {
            if (key.indexOf(monthKey) === 0 && stats.daily[key] > 0) {
                monthReadingDays++;
            }
        }
    }
    document.getElementById('monthCheckins').textContent = monthReadingDays;
    document.getElementById('currentStreak').textContent = calculateStreak();
}

function calculateStreak() {
    var streak = 0;
    var date = new Date();
    
    while (true) {
        var dateStr = date.toISOString().split('T')[0];
        if (stats.daily && stats.daily[dateStr] && stats.daily[dateStr] > 0) {
            streak++;
            date.setDate(date.getDate() - 1);
        } else {
            break;
        }
    }
    
    return streak;
}

function showDayDetail(dateStr) {
    var dayTime = (stats.daily && stats.daily[dateStr]) || 0;
    
    var dateParts = dateStr.split('-');
    var displayDate = dateParts[1] + '/' + dateParts[2] + '/' + dateParts[0];
    
    var message = '📅 ' + displayDate + '\n\n';
    message += '⏱️ Reading time: ' + formatTime(dayTime);
    
    alert(message);
}


function updateBookSelect() {
    var select = document.getElementById('timerBookSelect');
    select.innerHTML = '<option value="">-- Select a book --</option>';
    
    for (var i = 0; i < books.length; i++) {
        var opt = document.createElement('option');
        opt.value = books[i].id;
        opt.textContent = books[i].title;
        select.appendChild(opt);
    }
}

function startTimer() {
    var bookId = document.getElementById('timerBookSelect').value;
    if (!bookId) {
        alert('Please select a book');
        return;
    }
    
    document.getElementById('startBtn').style.display = 'none';
    document.getElementById('stopBtn').style.display = 'inline-block';
    document.getElementById('timerBookSelect').disabled = true;
    
    timer = 0;
    timerInterval = setInterval(function() {
        timer++;
        document.getElementById('timerDisplay').textContent = formatTime(timer);
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    
    var bookId = parseInt(document.getElementById('timerBookSelect').value);
    var book = null;
    for (var i = 0; i < books.length; i++) {
        if (books[i].id === bookId) {
            book = books[i];
            break;
        }
    }
    
    if (book) {
        book.readingTime = (book.readingTime || 0) + timer;
    }
    
    addTime(timer);
    
    document.getElementById('reflectionTime').textContent = formatTime(timer);
    document.getElementById('reflectionBook').textContent = book ? book.title : '';
    document.getElementById('reflectionModal').style.display = 'flex';
    document.getElementById('reflectionModal').dataset.bookId = bookId;
    document.getElementById('reflectionModal').dataset.time = timer;
    document.getElementById('reflectionText').value = '';
    
    document.getElementById('startBtn').style.display = 'inline-block';
    document.getElementById('stopBtn').style.display = 'none';
    document.getElementById('timerBookSelect').disabled = false;
    document.getElementById('timerDisplay').textContent = '00:00:00';
    timer = 0;
}


function saveReflection() {
    var text = document.getElementById('reflectionText').value.trim();
    var bookId = parseInt(document.getElementById('reflectionModal').dataset.bookId);
    var time = parseInt(document.getElementById('reflectionModal').dataset.time);
    var book = null;
    for (var i = 0; i < books.length; i++) {
        if (books[i].id === bookId) {
            book = books[i];
            break;
        }
    }
    
    if (text) {
        reflections.push({
            id: Date.now(),
            bookId: bookId,
            bookTitle: book ? book.title : '',
            text: text,
            duration: time,
            date: new Date().toLocaleString()
        });
        saveData();
    }
    
    document.getElementById('reflectionModal').style.display = 'none';
    renderCategories();
}

function skipReflection() {
    saveData();
    document.getElementById('reflectionModal').style.display = 'none';
    renderCategories();
}


function getToday() {
    return new Date().toISOString().split('T')[0];
}

function getMonth() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function getYear() {
    return String(new Date().getFullYear());
}

function addTime(seconds) {
    if (!stats.daily) stats.daily = {};
    if (!stats.monthly) stats.monthly = {};
    if (!stats.yearly) stats.yearly = {};
    
    var today = getToday();
    var month = getMonth();
    var year = getYear();
    
    stats.daily[today] = (stats.daily[today] || 0) + seconds;
    stats.monthly[month] = (stats.monthly[month] || 0) + seconds;
    stats.yearly[year] = (stats.yearly[year] || 0) + seconds;
    
    saveData();
    updateStats();
}

function updateStats() {
    var today = getToday();
    var month = getMonth();
    var year = getYear();
    
    document.getElementById('todayTime').textContent = formatTime((stats.daily && stats.daily[today]) || 0);
    document.getElementById('monthTime').textContent = formatTime((stats.monthly && stats.monthly[month]) || 0);
    document.getElementById('yearTime').textContent = formatTime((stats.yearly && stats.yearly[year]) || 0);
}


function formatTime(sec) {
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}