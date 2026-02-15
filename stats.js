document.addEventListener('DOMContentLoaded', () => {

    // --- Mock Data Generation ---
    const users = ["Alice Smith", "Bob Jones", "Charlie Day", "Diana Prince", "Evan Wright", "Fiona Gallagher"];

    const domains = {
        chest: ["Chest X-Ray Segmentation", "Chest CT Nodule Det", "Pneumonia Classif.", "Thoracic Pathology", "Rib Fracture Ident."],
        spine: ["Vertebrae Labeling", "Scoliosis Measurement", "Disc Herniation Seg", "Spinal Cord Seg", "Lumbar Stenosis Det."],
        knee: ["ACL Tear Detect", "Meniscus Seg", "Knee Osteoarthritis", "Cartilage Volumetry", "Ligament Strain"]
    };

    // Helper to generate random data
    function generateStatsData() {
        let allData = [];

        Object.keys(domains).forEach(domainKey => {
            const domainProjects = domains[domainKey];

            domainProjects.forEach(project => {
                // Randomly select 3-5 users per project
                const projectUsers = users.sort(() => 0.5 - Math.random()).slice(0, Math.floor(Math.random() * 3) + 3);

                projectUsers.forEach(user => {
                    allData.push({
                        id: crypto.randomUUID(),
                        user: user,
                        study: domainKey, // Store the study/domain
                        project: project,
                        annCount: Math.floor(Math.random() * 500) + 50, // 50 - 550
                        valCount: Math.floor(Math.random() * 200) + 10  // 10 - 210
                    });
                });
            });
        });

        return allData;
    }

    const statsData = generateStatsData();

    // --- DOM Elements ---
    const studyFilter = document.getElementById('studyFilter');
    const tableBody = document.querySelector('#statsTable tbody');
    const headerInputs = document.querySelectorAll('#statsTable thead input');

    // --- Rendering Logic ---

    function renderTable() {
        const selectedStudy = studyFilter.value;

        // Collect header filters
        const filters = {};
        headerInputs.forEach(input => {
            filters[input.dataset.col] = input.value.toLowerCase();
        });

        // Apply Filters
        const filteredData = statsData.filter(item => {
            // Study Filter
            const matchStudy = selectedStudy === 'all' || item.study === selectedStudy;

            // Header Column Filters
            const matchUser = item.user.toLowerCase().includes(filters.user || "");
            const matchProject = item.project.toLowerCase().includes(filters.project || "");
            const matchAnn = !filters.annCount || item.annCount >= parseInt(filters.annCount);
            const matchVal = !filters.valCount || item.valCount >= parseInt(filters.valCount);

            return matchStudy && matchUser && matchProject && matchAnn && matchVal;
        });

        // Render DOM
        tableBody.innerHTML = '';
        if (filteredData.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 2rem; color: var(--text-secondary)">No data matches</td></tr>`;
            return;
        }

        filteredData.forEach(item => {
            const row = document.createElement('tr');
            // Get user initials
            const initials = item.user.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

            // Nice badge for study
            const studyBadgeClass = `status-badge ${item.study === 'chest' ? 'in-progress' : item.study === 'spine' ? 'completed' : 'pending'}`;
            const studyLabel = item.study.charAt(0).toUpperCase() + item.study.slice(1);

            row.innerHTML = `
                <td>
                    <div class="user-cell">
                        <div class="user-avatar" style="width: 28px; height: 28px; font-size: 0.75rem;">${initials}</div>
                        <span>${item.user}</span>
                    </div>
                </td>
                <td>
                    <span class="${studyBadgeClass}" style="opacity: 0.9">${studyLabel}</span>
                </td>
                <td style="font-weight: 500;">${item.project}</td>
                <td style="color: var(--secondary-accent); font-weight: 600;">${item.annCount}</td>
                <td style="color: var(--accent); font-weight: 600;">${item.valCount}</td>
            `;
            tableBody.appendChild(row);
        });
    }

    // --- Listeners ---

    // 1. Study Dropdown Change
    studyFilter.addEventListener('change', renderTable);

    // 2. Header Input Changes
    headerInputs.forEach(input => {
        input.addEventListener('input', renderTable);
    });

    // Initial Render
    renderTable();

});
