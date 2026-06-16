// State variables
let releaseNotes = [];
let activeFilter = 'all';
let searchQuery = '';
let selectedUpdate = null;

// DOM Elements
const themeToggle = document.getElementById('theme-toggle');
const exportCsvBtn = document.getElementById('export-csv-btn');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = refreshBtn.querySelector('.spinner-icon');
const searchInput = document.getElementById('search-input');
const searchClear = document.getElementById('search-clear');
const filterChips = document.querySelectorAll('.chip');
const feedContainer = document.getElementById('feed-container');

// State views
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const retryBtn = document.getElementById('retry-btn');
const emptyState = document.getElementById('empty-state');
const clearFiltersBtn = document.getElementById('clear-filters-btn');

// Share Modal Elements
const shareModal = document.getElementById('share-modal');
const modalClose = document.getElementById('modal-close');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCounter = document.getElementById('char-counter');
const progressCircle = document.getElementById('progress-circle');
const tweetLengthWarning = document.getElementById('tweet-length-warning');
const copyClipboardBtn = document.getElementById('copy-clipboard-btn');
const submitTweetBtn = document.getElementById('submit-tweet-btn');
const tweetPreviewText = document.getElementById('tweet-preview-text');

// Toast Notification Elements
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// Modal Progress Ring Settings
const circleRadius = 14;
const circumference = 2 * Math.PI * circleRadius;
if (progressCircle) {
    progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    progressCircle.style.strokeDashoffset = circumference;
}

// ----------------------------------------------------
// Theme Management
// ----------------------------------------------------
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const icon = themeToggle.querySelector('i');
    if (theme === 'light') {
        icon.className = 'fa-solid fa-sun';
    } else {
        icon.className = 'fa-solid fa-moon';
    }
}

// ----------------------------------------------------
// Toast Notifications
// ----------------------------------------------------
function showToast(message, isSuccess = true) {
    toastMessage.textContent = message;
    const icon = toast.querySelector('.toast-icon');
    if (isSuccess) {
        toast.style.background = '#10b981';
        icon.className = 'fa-solid fa-circle-check toast-icon';
    } else {
        toast.style.background = '#ef4444';
        icon.className = 'fa-solid fa-circle-exclamation toast-icon';
    }
    toast.style.display = 'flex';
    // Force reflow
    toast.offsetHeight;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.style.display = 'none';
        }, 300);
    }, 3000);
}

// ----------------------------------------------------
// API Request & Loading
// ----------------------------------------------------
async function fetchReleaseNotes() {
    // Show loading UI
    loadingState.style.display = 'flex';
    feedContainer.style.display = 'none';
    errorState.style.display = 'none';
    emptyState.style.display = 'none';
    refreshIcon.classList.add('loading');
    refreshBtn.disabled = true;

    try {
        const response = await fetch('/api/release-notes');
        const result = await response.json();
        
        if (result.success) {
            releaseNotes = result.data;
            updateCounts();
            renderFeed();
        } else {
            showError(result.error || 'Failed to fetch release notes.');
        }
    } catch (err) {
        showError(err.message || 'A network error occurred.');
    } finally {
        refreshIcon.classList.remove('loading');
        refreshBtn.disabled = false;
        loadingState.style.display = 'none';
    }
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorState.style.display = 'flex';
    feedContainer.style.display = 'none';
    loadingState.style.display = 'none';
}

// ----------------------------------------------------
// Count Badges
// ----------------------------------------------------
function updateCounts() {
    let total = 0;
    let features = 0;
    let issues = 0;
    let changed = 0;
    let other = 0;

    releaseNotes.forEach(entry => {
        entry.updates.forEach(update => {
            total++;
            const type = update.type.toLowerCase();
            if (type.includes('feature')) features++;
            else if (type.includes('issue') || type.includes('bug')) issues++;
            else if (type.includes('change') || type.includes('deprecated')) changed++;
            else other++;
        });
    });

    document.getElementById('count-all').textContent = total;
    document.getElementById('count-feature').textContent = features;
    document.getElementById('count-issue').textContent = issues;
    document.getElementById('count-changed').textContent = changed;
    document.getElementById('count-other').textContent = other;
}

// ----------------------------------------------------
// Helper: Highlight Text
// ----------------------------------------------------
function highlightSearchTerms(html, query) {
    if (!query) return html;
    
    // Escape special regex chars
    const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    
    // We want to replace text node occurrences of query without altering HTML tags/attrs
    // A simple regex approach that splits by tags:
    const tagRegex = /(<[^>]+>)/g;
    const parts = html.split(tagRegex);
    
    for (let i = 0; i < parts.length; i++) {
        if (!parts[i].startsWith('<')) {
            // It's a text node, highlight query
            const textRegex = new RegExp(`(${escapedQuery})`, 'gi');
            parts[i] = parts[i].replace(textRegex, '<mark class="search-highlight">$1</mark>');
        }
    }
    
    return parts.join('');
}

// ----------------------------------------------------
// Render Notes Feed
// ----------------------------------------------------
function renderFeed() {
    feedContainer.innerHTML = '';
    
    let filteredCount = 0;
    
    releaseNotes.forEach(entry => {
        const dateStr = entry.date;
        const link = entry.link;
        
        // Filter sub-updates
        const matchedUpdates = entry.updates.filter(update => {
            // Type Filter
            let typeMatches = false;
            const type = update.type.toLowerCase();
            
            if (activeFilter === 'all') {
                typeMatches = true;
            } else if (activeFilter === 'feature') {
                typeMatches = type.includes('feature');
            } else if (activeFilter === 'issue') {
                typeMatches = type.includes('issue') || type.includes('bug');
            } else if (activeFilter === 'changed') {
                typeMatches = type.includes('change') || type.includes('deprecated');
            } else if (activeFilter === 'other') {
                typeMatches = !type.includes('feature') && !type.includes('issue') && !type.includes('bug') && !type.includes('change') && !type.includes('deprecated');
            }
            
            // Search Query Filter
            let textMatches = false;
            if (!searchQuery) {
                textMatches = true;
            } else {
                const searchLower = searchQuery.toLowerCase();
                const typeMatchesSearch = type.includes(searchLower);
                const textMatchesSearch = update.raw_text.toLowerCase().includes(searchLower);
                const dateMatchesSearch = dateStr.toLowerCase().includes(searchLower);
                textMatches = typeMatchesSearch || textMatchesSearch || dateMatchesSearch;
            }
            
            return typeMatches && textMatches;
        });

        if (matchedUpdates.length > 0) {
            filteredCount += matchedUpdates.length;
            
            // Create day card
            const dayCard = document.createElement('div');
            dayCard.className = 'day-card';
            
            // Day Header
            const header = document.createElement('header');
            header.className = 'day-header';
            
            const title = document.createElement('h2');
            title.className = 'day-title';
            title.innerHTML = `<i class="fa-solid fa-calendar-day"></i> ${dateStr}`;
            
            const docLink = document.createElement('a');
            docLink.className = 'day-link';
            docLink.href = link;
            docLink.target = '_blank';
            docLink.rel = 'noopener';
            docLink.innerHTML = `<span>Docs</span> <i class="fa-solid fa-arrow-up-right-from-square"></i>`;
            
            header.appendChild(title);
            header.appendChild(docLink);
            dayCard.appendChild(header);
            
            // Sub-updates List
            const updatesContainer = document.createElement('div');
            updatesContainer.className = 'day-updates';
            
            matchedUpdates.forEach(update => {
                const updateItem = document.createElement('div');
                updateItem.className = 'update-item';
                
                const metaRow = document.createElement('div');
                metaRow.className = 'update-meta-row';
                
                // Set Badge styling
                let badgeClass = 'other';
                const type = update.type.toLowerCase();
                if (type.includes('feature')) badgeClass = 'feature';
                else if (type.includes('issue') || type.includes('bug')) badgeClass = 'issue';
                else if (type.includes('change') || type.includes('deprecated')) badgeClass = 'changed';
                
                const badgeIcon = badgeClass === 'feature' ? 'circle-plus' : (badgeClass === 'issue' ? 'circle-exclamation' : (badgeClass === 'changed' ? 'circle-minus' : 'circle-info'));
                
                const badge = document.createElement('div');
                badge.className = `update-badge ${badgeClass}`;
                badge.innerHTML = `<i class="fa-solid fa-${badgeIcon}"></i> ${update.type}`;
                
                const actionsDiv = document.createElement('div');
                actionsDiv.className = 'update-actions-wrapper';
                actionsDiv.style.display = 'flex';
                actionsDiv.style.gap = '0.5rem';

                const copyCardBtn = document.createElement('button');
                copyCardBtn.className = 'share-action-btn';
                copyCardBtn.innerHTML = `<i class="fa-solid fa-copy"></i> <span>Copy</span>`;
                copyCardBtn.addEventListener('click', () => {
                    copyCardText(dateStr, update);
                });

                const shareBtn = document.createElement('button');
                shareBtn.className = 'share-action-btn';
                shareBtn.innerHTML = `<i class="fa-brands fa-x-twitter"></i> <span>Tweet</span>`;
                shareBtn.addEventListener('click', () => {
                    openShareModal(dateStr, link, update);
                });
                
                actionsDiv.appendChild(copyCardBtn);
                actionsDiv.appendChild(shareBtn);
                
                metaRow.appendChild(badge);
                metaRow.appendChild(actionsDiv);
                updateItem.appendChild(metaRow);
                
                // Update HTML body (with search highlights)
                const body = document.createElement('div');
                body.className = 'update-body';
                body.innerHTML = highlightSearchTerms(update.content_html, searchQuery);
                updateItem.appendChild(body);
                
                updatesContainer.appendChild(updateItem);
            });
            
            dayCard.appendChild(updatesContainer);
            feedContainer.appendChild(dayCard);
        }
    });

    if (filteredCount === 0) {
        feedContainer.style.display = 'none';
        emptyState.style.display = 'flex';
    } else {
        emptyState.style.display = 'none';
        feedContainer.style.display = 'flex';
    }
}

// ----------------------------------------------------
// Copy and Export Utilities
// ----------------------------------------------------
function copyCardText(date, update) {
    const textToCopy = `BigQuery [${update.type}] (${date}): ${update.raw_text}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
        showToast('Update copied to clipboard!');
    }).catch(err => {
        showToast('Failed to copy text', false);
    });
}

function exportToCSV() {
    if (releaseNotes.length === 0) {
        showToast('No release notes available to export.', false);
        return;
    }

    const csvRows = [];
    
    // Header
    const headers = ["Date", "Link", "Type", "Content"];
    csvRows.push(headers.map(h => `"${h.replace(/"/g, '""')}"`).join(","));
    
    // Rows
    releaseNotes.forEach(entry => {
        const date = entry.date;
        const link = entry.link;
        entry.updates.forEach(update => {
            const type = update.type;
            const content = update.raw_text.replace(/\s+/g, ' ');
            const row = [date, link, type, content];
            csvRows.push(row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(","));
        });
    });

    const csvString = csvRows.join("\n");
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    
    const link = document.createElement("a");
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        const timestamp = new Date().toISOString().slice(0, 10);
        link.setAttribute("download", `bigquery_release_notes_${timestamp}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Exported release notes to CSV!');
    }
}

// ----------------------------------------------------
// Twitter/X Modal Share Logic
// ----------------------------------------------------
function openShareModal(date, link, update) {
    selectedUpdate = { date, link, update };
    
    // Create draft text
    const cleanText = update.raw_text.replace(/\s+/g, ' ');
    const hashtag = "#BigQuery";
    
    // Prefill format:
    // BigQuery [Feature] (June 15): "Use Gemini Cloud Assist to..." #BigQuery
    let draft = `BigQuery [${update.type}] (${date}): "${cleanText}" ${hashtag}`;
    
    // Standard link is appended separately at the end.
    // If it's too long, we will truncate the body text.
    const urlLength = link.length;
    const reservedChars = 5 + urlLength; // spaces and newline
    
    if (draft.length + reservedChars > 280) {
        const availableTextSpace = 280 - reservedChars - `BigQuery [${update.type}] (${date}): ""  ${hashtag}`.length - 3;
        const truncatedCleanText = cleanText.substring(0, availableTextSpace) + "...";
        draft = `BigQuery [${update.type}] (${date}): "${truncatedCleanText}" ${hashtag}`;
    }
    
    // Set field values
    tweetTextarea.value = draft;
    tweetPreviewText.textContent = cleanText;
    
    // Refresh modal progress states
    updateProgressRing();
    
    // Open modal
    shareModal.style.display = 'flex';
    shareModal.offsetHeight; // Force reflow
    shareModal.classList.add('active');
    tweetTextarea.focus();
}

function closeShareModal() {
    shareModal.classList.remove('active');
    setTimeout(() => {
        if (!shareModal.classList.contains('active')) {
            shareModal.style.display = 'none';
        }
    }, 300);
    selectedUpdate = null;
}

function updateProgressRing() {
    const text = tweetTextarea.value;
    const count = text.length;
    const link = selectedUpdate ? selectedUpdate.link : "";
    const totalChars = count + (link ? link.length + 1 : 0); // Include link length
    const limit = 280;
    
    const remaining = limit - totalChars;
    charCounter.textContent = remaining;
    
    // Circular svg dashoffset
    const percent = Math.min(100, (totalChars / limit) * 100);
    const offset = circumference - (percent / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;
    
    // Progress ring color shifts based on character count limit
    if (remaining < 0) {
        progressCircle.style.stroke = '#ef4444'; // Red
        charCounter.style.color = '#ef4444';
        tweetLengthWarning.style.display = 'inline';
    } else if (remaining <= 20) {
        progressCircle.style.stroke = '#f59e0b'; // Amber
        charCounter.style.color = '#f59e0b';
        tweetLengthWarning.style.display = 'none';
    } else {
        progressCircle.style.stroke = '#1d9bf0'; // X Blue
        charCounter.style.color = 'var(--text-muted)';
        tweetLengthWarning.style.display = 'none';
    }
}

function copyTweetText() {
    const text = tweetTextarea.value;
    const link = selectedUpdate ? selectedUpdate.link : "";
    const fullContent = `${text}\n\n${link}`;
    
    navigator.clipboard.writeText(fullContent).then(() => {
        showToast('Copied tweet details to clipboard!');
    }).catch(err => {
        showToast('Failed to copy to clipboard', false);
    });
}

function submitTweet() {
    const text = tweetTextarea.value;
    const link = selectedUpdate ? selectedUpdate.link : "";
    
    // X Web Intent URL
    const intentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`;
    window.open(intentUrl, '_blank', 'noopener,noreferrer');
    closeShareModal();
}

// ----------------------------------------------------
// Event Listeners Setup
// ----------------------------------------------------
function setupEventListeners() {
    // Theme Switcher
    themeToggle.addEventListener('click', toggleTheme);
    
    // Export & Refresh Click
    exportCsvBtn.addEventListener('click', exportToCSV);
    refreshBtn.addEventListener('click', fetchReleaseNotes);
    retryBtn.addEventListener('click', fetchReleaseNotes);
    
    // Search inputs
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (searchQuery.trim().length > 0) {
            searchClear.style.display = 'flex';
        } else {
            searchClear.style.display = 'none';
        }
        renderFeed();
    });
    
    searchClear.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        searchClear.style.display = 'none';
        renderFeed();
        searchInput.focus();
    });
    
    // Filter Chips
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            activeFilter = chip.dataset.type;
            renderFeed();
        });
    });
    
    // Clear filters empty state helper
    clearFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        searchClear.style.display = 'none';
        filterChips.forEach(c => c.classList.remove('active'));
        document.querySelector('.chip[data-type="all"]').classList.add('active');
        activeFilter = 'all';
        renderFeed();
    });

    // Share Modal
    modalClose.addEventListener('click', closeShareModal);
    shareModal.addEventListener('click', (e) => {
        if (e.target === shareModal) closeShareModal();
    });
    
    tweetTextarea.addEventListener('input', updateProgressRing);
    copyClipboardBtn.addEventListener('click', copyTweetText);
    submitTweetBtn.addEventListener('click', submitTweet);
    
    // ESC key close
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeShareModal();
        }
    });
}

// ----------------------------------------------------
// Initialization
// ----------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupEventListeners();
    fetchReleaseNotes();
});
