document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const addTaskBtn = document.getElementById('addTaskBtn');
    const modal = document.getElementById('taskModal');
    const closeModal = document.querySelector('.close-modal');
    const taskForm = document.getElementById('taskForm');
    const taskTableBody = document.getElementById('taskTableBody');
    const fileInput = document.getElementById('taskAttachment');
    const fileNameDisplay = document.getElementById('fileName');

    // Filters
    const filterStatus = document.getElementById('filterStatus');
    const filterType = document.getElementById('filterType');
    const dateStartInput = document.getElementById('dateStart');
    const dateEndInput = document.getElementById('dateEnd');
    const clearDateBtn = document.getElementById('clearDateBtn');

    // Stats Elements
    const totalTasksEl = document.getElementById('totalTasks');
    const pendingTasksEl = document.getElementById('pendingTasks');
    const completedTasksEl = document.getElementById('completedTasks');

    // State
    let tasks = [];

    // --- Loading Data ---
    async function loadTasks() {
        taskTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Loading tasks...</td></tr>';

        console.log("Fetching tasks from Supabase...");
        const dbTasks = await fetchTasksFromSupabase();

        if (dbTasks && dbTasks.length > 0) {
            console.log("Tasks loaded from DB:", dbTasks.length);
            tasks = dbTasks.map(t => ({
                id: t.id,
                user: t.assignee || "Unknown",
                name: t.title,
                description: t.description,
                type: t.type || "Annotation",
                status: t.status,
                date: t.created_at || t.due_date,
                attachment: t.attachment_url
            }));
        } else {
            console.log("No tasks found in DB or connection failed.");
            tasks = [];
        }
        renderTasks();
    }

    // --- Visualization & Rendering ---
    function renderTasks() {
        taskTableBody.innerHTML = '';
        let filteredTasks = filterTasks(tasks);

        if (filteredTasks.length === 0) {
            taskTableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:3rem;">No tasks found.</td></tr>`;
        }

        filteredTasks.forEach(task => {
            const row = document.createElement('tr');
            const initials = task.user ? task.user.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '??';

            row.innerHTML = `
                <td>
                    <div class="user-cell">
                        <div class="user-avatar">${initials}</div>
                        <span>${task.user}</span>
                    </div>
                </td>
                <td class="task-name-cell">${task.name}</td>
                <td class="desc-cell" title="${task.description}">${task.description}</td>
                <td><span style="opacity:0.9">${formatTaskType(task.type)}</span></td>
                <td class="time-cell">${new Date(task.date).toLocaleDateString()}</td>
                <td>
                    <span class="status-badge ${task.status.toLowerCase().replace(' ', '')}">
                        ${task.status}
                    </span>
                </td>
                <td>
                    ${task.attachment ? `
                        <a href="${task.attachment}" download="task-${task.id}-attachment.file" class="btn-attach-view">
                            <i class="fa-solid fa-paperclip"></i> View
                        </a>
                    ` : '<span class="no-attach">None</span>'}
                </td>
            `;
            taskTableBody.appendChild(row);
        });
        updateStats(filteredTasks);
    }

    function filterTasks(allTasks) {
        const sStatus = filterStatus.value;
        const sType = filterType.value;
        const startDateVal = dateStartInput.value ? new Date(dateStartInput.value) : null;
        const endDateVal = dateEndInput.value ? new Date(dateEndInput.value) : null;
        if (endDateVal) endDateVal.setHours(23, 59, 59, 999);

        return allTasks.filter(task => {
            const matchStatus = sStatus === 'all' || task.status === sStatus;
            const matchType = sType === 'all' || task.type === sType;
            let matchTime = true;
            if (startDateVal || endDateVal) {
                const taskDate = new Date(task.date);
                if (startDateVal && taskDate < startDateVal) matchTime = false;
                if (endDateVal && taskDate > endDateVal) matchTime = false;
            }
            return matchStatus && matchType && matchTime;
        });
    }

    function updateStats(currentTasks) {
        totalTasksEl.innerText = tasks.length;
        pendingTasksEl.innerText = tasks.filter(t => t.status === 'Pending').length;
        completedTasksEl.innerText = tasks.filter(t => t.status === 'Completed').length;
    }

    function formatTaskType(type) {
        return type ? type.charAt(0).toUpperCase() + type.slice(1) : 'Task';
    }

    // --- File Handling ---
    const toBase64 = file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const f = e.target.files[0];
            if (f.size > 4 * 1024 * 1024) { // 4MB Limit
                alert("File is too large! Please select a file under 4MB.");
                fileInput.value = ""; // Clear input
                fileNameDisplay.innerText = "No file chosen";
                return;
            }
            fileNameDisplay.innerText = f.name;
        } else {
            fileNameDisplay.innerText = 'No file chosen';
        }
    });

    // --- Form Handling (Add Task) ---
    taskForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log("Submitting task form...");

        const user = document.getElementById('taskUser').value;
        const name = document.getElementById('taskName').value;
        const description = document.getElementById('taskDesc').value;
        const type = document.getElementById('taskType').value;
        const status = document.getElementById('taskStatus').value;
        const dueDate = document.getElementById('taskDueDate').value;
        const file = fileInput.files[0];

        let attachmentData = null;
        if (file) {
            console.log("Processing file:", file.name, "Size:", file.size);
            try {
                attachmentData = await toBase64(file);
                console.log("File converted to Base64.");
            } catch (err) {
                console.error("File read error:", err);
                alert("Error reading file. Please try another.");
                return; // Stop submission
            }
        }

        const newTaskPayload = {
            title: name,
            assignee: user,
            status: status,
            priority: 'Medium',
            due_date: dueDate,
            description: description,
            type: type,
            attachment_url: attachmentData
        };

        // Optimistic Update
        const optimisticTask = {
            id: 'temp-' + Date.now(),
            user: user,
            name: name,
            description: description,
            type: type,
            status: status,
            date: new Date().toISOString(),
            attachment: attachmentData
        };
        tasks.unshift(optimisticTask);
        renderTasks();

        closeModalFunc();
        taskForm.reset();
        fileNameDisplay.innerText = 'No file chosen';

        console.log("Saving to Supabase...");
        try {
            const savedTask = await addTaskToSupabase(newTaskPayload);
            if (savedTask) {
                console.log("Task saved to DB:", savedTask);
                const idx = tasks.findIndex(t => t.id === optimisticTask.id);
                if (idx !== -1) tasks[idx].id = savedTask.id;
                alert("Task Saved Successfully!");
            } else {
                alert("Task saved to UI only. DB Insert Failed (Check Console).");
            }
        } catch (dbErr) {
            console.error("Critical DB save error:", dbErr);
            alert("Database Error: " + dbErr.message);
        }
    });

    // --- Modal Logic ---
    function openModal() { modal.classList.add('active'); }
    function closeModalFunc() { modal.classList.remove('active'); }

    addTaskBtn.addEventListener('click', openModal);
    closeModal.addEventListener('click', closeModalFunc);
    window.addEventListener('click', (e) => {
        if (e.target === modal) closeModalFunc();
    });

    // --- Filters ---
    [filterStatus, filterType, dateStartInput, dateEndInput].forEach(el => {
        el.addEventListener('change', renderTasks);
    });

    if (clearDateBtn) {
        clearDateBtn.addEventListener('click', () => {
            dateStartInput.value = '';
            dateEndInput.value = '';
            renderTasks();
        });
    }

    loadTasks();
});
