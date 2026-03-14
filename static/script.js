document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.getElementById('status-text');
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const calendarContainer = document.getElementById('calendar-container');
    const retryBtn = document.getElementById('retry-btn');
    const searchInput = document.getElementById('search-input');
    const monthFiltersContainer = document.getElementById('month-filters');
    const noResults = document.getElementById('no-results');
    const themeToggle = document.getElementById('theme-toggle');

    // State
    let originalData = [];
    let currentTheme = 'dark';
    let activeMonthFilter = 'All';

    // Theme logic
    themeToggle.addEventListener('click', () => {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', currentTheme);
        themeToggle.innerHTML = currentTheme === 'dark' 
            ? '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="moon-icon"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>'
            : '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="sun-icon"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
    });

    // Fetch and Initialize
    async function fetchCalendarData() {
        setLoadingState();
        try {
            const response = await fetch('/api/schedule');
            
            if (!response.ok) throw new Error('Network response was not ok');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            originalData = processDataForRendering(data.schedule);
            
            setSuccessState();
            renderMonthFilters(originalData);
            renderCalendar(originalData);
            
        } catch (error) {
            console.error('Fetching error:', error);
            setErrorState(error.message);
        }
    }

    // Data Processing (Group by Month)
    function processDataForRendering(scheduleItems) {
        // Find all unique months
        const groups = {};
        
        scheduleItems.forEach(item => {
            // Clean month string (remove "년 " if exists for grouping visual, but keeping it simple for now)
            const month = item.month.trim();
            
            if (!groups[month]) {
                groups[month] = [];
            }
            groups[month].push(item);
        });

        // Convert object to array of { monthName, items }
        return Object.keys(groups).map(key => ({
            monthName: key,
            items: groups[key]
        }));
    }

    // UI State Management
    function setLoadingState() {
        loadingState.style.display = 'flex';
        errorState.style.display = 'none';
        calendarContainer.style.display = 'none';
        monthFiltersContainer.style.display = 'none';
        
        statusDot.className = 'status-dot'; // resets to yellow pulsing
        statusText.textContent = 'Fetching Live Data...';
    }

    function setSuccessState() {
        loadingState.style.display = 'none';
        errorState.style.display = 'none';
        calendarContainer.style.display = 'flex';
        monthFiltersContainer.style.display = 'flex';
        
        statusDot.className = 'status-dot success';
        statusText.textContent = 'Synchronized';
    }

    function setErrorState(msg) {
        loadingState.style.display = 'none';
        errorState.style.display = 'block';
        calendarContainer.style.display = 'none';
        monthFiltersContainer.style.display = 'none';
        
        document.getElementById('error-message').textContent = msg || 'Could not connect to Kookmin University servers.';
        statusDot.className = 'status-dot error';
        statusText.textContent = 'Connection Error';
    }

    // Rendering Logic
    function renderMonthFilters(groupedData) {
        monthFiltersContainer.innerHTML = '';
        
        // Add "All" button
        const allBtn = document.createElement('button');
        allBtn.className = 'filter-btn active';
        allBtn.textContent = 'All';
        allBtn.dataset.filter = 'All';
        
        allBtn.addEventListener('click', handleFilterClick);
        monthFiltersContainer.appendChild(allBtn);

        // Add Month buttons
        groupedData.forEach(group => {
            const btn = document.createElement('button');
            btn.className = 'filter-btn';
            
            // Clean title for filter (e.g., "2027년 01월" -> "27' 01월" or just use as is)
            btn.textContent = group.monthName;
            btn.dataset.filter = group.monthName;
            
            btn.addEventListener('click', handleFilterClick);
            monthFiltersContainer.appendChild(btn);
        });
    }

    function renderCalendar(groupedData) {
        calendarContainer.innerHTML = '';
        let hasResults = false;
        
        const searchTerm = searchInput.value.toLowerCase().trim();

        groupedData.forEach((group, groupIndex) => {
            // Check month filter
            if (activeMonthFilter !== 'All' && group.monthName !== activeMonthFilter) {
                return;
            }

            // Filter items in the group by search term
            const filteredItems = group.items.filter(item => {
                return item.event_name.toLowerCase().includes(searchTerm) || 
                       item.date_range.toLowerCase().includes(searchTerm);
            });

            if (filteredItems.length === 0) return;
            
            hasResults = true;

            const groupEl = document.createElement('div');
            groupEl.className = 'month-group';
            groupEl.style.animationDelay = `${groupIndex * 0.1}s`;

            // HTML Structure for month group
            let groupHTML = `
                <div class="month-header">
                    <h2 class="month-title">${group.monthName}</h2>
                    <div class="month-line"></div>
                </div>
            `;

            // HTML Structure for items
            filteredItems.forEach(item => {
                // Highlight search term if present
                let eventName = item.event_name;
                if (searchTerm && eventName.toLowerCase().includes(searchTerm)) {
                    // Simple highlighting (case insensitive match handling)
                    const regex = new RegExp(`(${searchTerm})`, 'gi');
                    eventName = eventName.replace(regex, '<span style="color: var(--accent-primary); background: var(--accent-glow); padding: 0 4px; border-radius: 4px;">$1</span>');
                }

                groupHTML += `
                    <div class="event-card">
                        <div class="event-date-cell">
                            <span class="event-date-range">${item.date_range}</span>
                        </div>
                        <div class="event-name-cell">
                            <h3 class="event-name">${eventName}</h3>
                        </div>
                    </div>
                `;
            });

            groupEl.innerHTML = groupHTML;
            calendarContainer.appendChild(groupEl);
        });

        noResults.style.display = hasResults ? 'none' : 'block';
    }

    // Event Listeners
    function handleFilterClick(e) {
        // Update active class
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        
        activeMonthFilter = e.target.dataset.filter;
        renderCalendar(originalData);
    }

    searchInput.addEventListener('input', () => {
        renderCalendar(originalData);
    });

    retryBtn.addEventListener('click', fetchCalendarData);

    // Start
    fetchCalendarData();
});
