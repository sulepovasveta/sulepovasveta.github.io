(function () {
    // ---------- КЛЮЧ ХРАНИЛИЩА ----------
    const STORAGE_KEY = "habit_tracker_app_v2";

    // ---------- Вспомогательная: сегодняшняя дата YYYY-MM-DD ----------
    function getTodayStr() {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // ---------- Предыдущая дата ----------
    function getPreviousDateStr(dateStr) {
        const [year, month, day] = dateStr.split('-').map(Number);
        const dateObj = new Date(year, month - 1, day);
        dateObj.setDate(dateObj.getDate() - 1);
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    // вычисление текущей серии (непрерывные дни, включая сегодня)
    function computeStreak(completedDatesSet, todayStr) {
        let streak = 0;
        let currentDay = todayStr;
        while (completedDatesSet.has(currentDay)) {
            streak++;
            currentDay = getPreviousDateStr(currentDay);
        }
        return streak;
    }

    // Получить последние 7 дней (от сегодня-6 до сегодня) с русскими названиями дней
    function getLast7Days() {
        const todayDate = new Date();
        const daysArray = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(todayDate);
            d.setDate(todayDate.getDate() - i);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            const dateStr = `${year}-${month}-${day}`;
            // русские сокращения дней недели
            const weekdays = ['ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'];
            const weekdayName = weekdays[d.getDay()];
            const dayMonth = `${d.getDate()}/${d.getMonth() + 1}`;
            daysArray.push({
                dateStr: dateStr,
                weekday: weekdayName,
                shortDisplay: weekdayName.slice(0, 2),
                dayMonth: dayMonth
            });
        }
        return daysArray;
    }

    // ---------- МОДЕЛЬ ----------
    let habits = [];

    function loadHabits() {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed)) {
                    habits = parsed;
                    return;
                }
            } catch (e) { console.warn(e); }
        }
        // примеры привычек на русском
        habits = [
            {
                id: "seed_1_" + Date.now(),
                name: "💧 Пить 2л воды",
                completedDates: []
            },
            {
                id: "seed_2_" + (Date.now() + 1),
                name: "📖 Читать 15 минут",
                completedDates: []
            }
        ];
        saveHabits();
    }

    function saveHabits() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    }

    function addHabit(name) {
        const trimmed = name.trim();
        if (trimmed === "") return false;
        const newHabit = {
            id: Date.now() + "_" + Math.random().toString(36).substring(2, 6),
            name: trimmed,
            completedDates: []
        };
        habits.push(newHabit);
        saveHabits();
        return true;
    }

    function deleteHabitById(id) {
        habits = habits.filter(h => h.id !== id);
        saveHabits();
    }

    function toggleCompletion(habitId, dateStr) {
        const habit = habits.find(h => h.id === habitId);
        if (!habit) return;
        const index = habit.completedDates.indexOf(dateStr);
        if (index === -1) {
            habit.completedDates.push(dateStr);
        } else {
            habit.completedDates.splice(index, 1);
        }
        habit.completedDates.sort();
        saveHabits();
    }

    // ---------- ОТРИСОВКА UI ----------
    const habitsContainer = document.getElementById("habitsContainer");

    function escapeHtml(str) {
        return str.replace(/[&<>]/g, function (m) {
            if (m === '&') return '&amp;';
            if (m === '<') return '&lt;';
            if (m === '>') return '&gt;';
            return m;
        });
    }

    function render() {
        if (!habitsContainer) return;
        const todayStr = getTodayStr();
        const last7 = getLast7Days();

        if (habits.length === 0) {
            habitsContainer.innerHTML = `<div class="empty-message">🌱 Добавьте первую привычку — начните отслеживать сегодня ✨</div>`;
            return;
        }

        let html = "";
        for (const habit of habits) {
            const completedSet = new Set(habit.completedDates);
            const streakCount = computeStreak(completedSet, todayStr);

            let circlesHtml = "";
            for (const dayInfo of last7) {
                const isCompleted = completedSet.has(dayInfo.dateStr);
                const completedClass = isCompleted ? "completed" : "";
                circlesHtml += `
          <div class="habit-circle ${completedClass}" data-habit-id="${habit.id}" data-date="${dayInfo.dateStr}">
            <span class="circle-day">${dayInfo.weekday}</span>
            <span class="circle-date">${dayInfo.dayMonth}</span>
          </div>
        `;
            }

            // склонение слова "день" для серии
            let streakText = `${streakCount} дн. подряд`;
            if (streakCount % 10 === 1 && streakCount % 100 !== 11) streakText = `${streakCount} день подряд`;
            else if ([2, 3, 4].includes(streakCount % 10) && ![12, 13, 14].includes(streakCount % 100)) streakText = `${streakCount} дня подряд`;

            html += `
        <div class="habit-card" data-habit-card="${habit.id}">
          <div class="habit-header">
            <span class="habit-name">${escapeHtml(habit.name)}</span>
            <div style="display: flex; gap: 8px; align-items: center;">
              <div class="streak-badge">🔥 ${streakText}</div>
              <button class="delete-btn" data-delete-id="${habit.id}" aria-label="удалить привычку">🗑️</button>
            </div>
          </div>
          <div class="week-tracker">
            <div class="week-label">📅 последние 7 дней · нажмите на кружок</div>
            <div class="circles-container">
              ${circlesHtml}
            </div>
          </div>
        </div>
      `;
        }
        habitsContainer.innerHTML = html;
    }

    // ---------- ОБРАБОТКА СОБЫТИЙ ----------
    function handleGlobalClicks(e) {
        const deleteBtn = e.target.closest('[data-delete-id]');
        if (deleteBtn) {
            e.preventDefault();
            const habitId = deleteBtn.getAttribute('data-delete-id');
            if (habitId && confirm("Удалить эту привычку? Весь прогресс по ней будет удалён.")) {
                deleteHabitById(habitId);
                render();
            }
            return;
        }

        const circle = e.target.closest('.habit-circle');
        if (circle) {
            e.preventDefault();
            const habitId = circle.getAttribute('data-habit-id');
            const dateStr = circle.getAttribute('data-date');
            if (habitId && dateStr) {
                toggleCompletion(habitId, dateStr);
                render();
            }
            return;
        }
    }

    function setupAddButton() {
        const addBtn = document.getElementById("addHabitBtn");
        const inputField = document.getElementById("habitNameInput");

        const addHandler = () => {
            const habitName = inputField.value;
            if (habitName.trim() === "") {
                alert("Пожалуйста, введите название привычки 🌟");
                return;
            }
            const success = addHabit(habitName);
            if (success) {
                inputField.value = "";
                render();
            } else {
                alert("Не удалось добавить привычку.");
            }
        };

        addBtn.addEventListener("click", addHandler);
        inputField.addEventListener("keypress", (e) => {
            if (e.key === "Enter") addHandler();
        });
    }

    function setupResetButton() {
        const resetBtn = document.getElementById("resetAllBtn");
        if (resetBtn) {
            resetBtn.addEventListener("click", () => {
                if (confirm("⚠️ Это удалит ВСЕ привычки и всю историю. Вы уверены?")) {
                    habits = [];
                    saveHabits();
                    render();
                }
            });
        }
    }

    // ---------- ИНИЦИАЛИЗАЦИЯ И АВТООБНОВЛЕНИЕ ДАТЫ ----------
    function init() {
        loadHabits();
        render();
        setupAddButton();
        setupResetButton();
        document.body.addEventListener("click", handleGlobalClicks);

        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) {
                render();
            }
        });

        let lastDateCheck = getTodayStr();
        setInterval(() => {
            const nowDate = getTodayStr();
            if (nowDate !== lastDateCheck) {
                lastDateCheck = nowDate;
                render();
            }
        }, 60000);
    }

    init();
})();