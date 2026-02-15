document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const tableBody = document.querySelector('#modelTable tbody');
    const filterOwner = document.getElementById('filterOwner');
    const filterPathology = document.getElementById('filterPathology');

    // Modal Elements
    const addModelBtn = document.getElementById('addModelBtn');
    const addModelModal = document.getElementById('addModelModal');
    const closeModelModal = document.getElementById('closeModelModal');
    const addModelForm = document.getElementById('addModelForm');
    const fileInput = document.getElementById('modelFile');
    const fileNameDisplay = document.getElementById('modelFileName');

    // State
    let models = [];

    // --- Data Loading ---
    async function loadModels() {
        console.log("Fetching models from Supabase...");
        const dbModels = await fetchModelsFromSupabase();

        if (dbModels && dbModels.length > 0) {
            console.log("Models loaded:", dbModels.length);
            models = dbModels;
        } else {
            console.log("No models in DB or connection failed.");
            models = [];
        }

        populateFilters();
        renderModels();
    }

    // --- Render Table ---
    function renderModels() {
        const sOwner = filterOwner.value;
        const sPathology = filterPathology.value;

        const filteredModels = models.filter(m => {
            const matchOwner = sOwner === 'all' || m.owner === sOwner;
            const matchPathology = sPathology === 'all' || m.pathology === sPathology;
            return matchOwner && matchPathology;
        });

        tableBody.innerHTML = '';

        if (filteredModels.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No models found.</td></tr>';
            return;
        }

        filteredModels.forEach(model => {
            const acc = model.accuracy !== undefined ? model.accuracy : 0;
            const prec = model.precision !== undefined ? model.precision : 0;
            const rec = model.recall !== undefined ? model.recall : 0;

            const row = document.createElement('tr');

            row.innerHTML = `
                <td><div class="task-name-cell">${model.name}</div></td>
                <td>
                    <div class="user-cell">
                        <div class="user-avatar">${model.owner ? model.owner.split(' ').map(n => n[0]).join('') : '?'}</div>
                        ${model.owner}
                    </div>
                </td>
                <td><span class="status-badge in-progress" style="color:white; border-color: rgba(255,255,255,0.2); background: rgba(255,255,255,0.1);">${model.pathology}</span></td>
                <td>
                    <div class="overview-cell" tabindex="0">
                        <span class="view-metrics-text">View Metrics <i class="fa-solid fa-chart-simple"></i></span>
                        <div class="metrics-tooltip">
                            <div class="metric-item"><span class="metric-label">Accuracy</span><span class="metric-value" style="color: #00b894;">${(acc * 100).toFixed(1)}%</span></div>
                            <div class="metric-item"><span class="metric-label">Precision</span><span class="metric-value" style="color: #0984e3;">${(prec * 100).toFixed(1)}%</span></div>
                            <div class="metric-item"><span class="metric-label">Recall</span><span class="metric-value" style="color: #d63031;">${(rec * 100).toFixed(1)}%</span></div>
                        </div>
                    </div>
                </td>
                <td>
                    ${model.attachment_url ? `
                        <a href="${model.attachment_url}" download="Report_${model.id || 'new'}.pdf" class="btn-attach-view">
                             <i class="fa-solid fa-paperclip"></i> Report
                        </a>
                    ` : `
                         <button class="btn-attach-view" onclick="alert('No attachment.')" style="opacity:0.5; cursor: default;">
                            <i class="fa-solid fa-paperclip"></i> No File
                        </button>
                    `}
                </td>
            `;
            tableBody.appendChild(row);
        });
    }

    // --- Filter Logic ---
    function populateFilters() {
        // Simple distinct logic
        const uniqueOwners = [...new Set(models.map(m => m.owner).filter(Boolean))].sort();
        const currentOwner = filterOwner.value;
        filterOwner.innerHTML = '<option value="all">Owner</option>';
        uniqueOwners.forEach(owner => filterOwner.add(new Option(owner, owner)));
        if (uniqueOwners.includes(currentOwner)) filterOwner.value = currentOwner;

        const uniquePathologies = [...new Set(models.map(m => m.pathology).filter(Boolean))].sort();
        const currentPathology = filterPathology.value;
        filterPathology.innerHTML = '<option value="all">Pathology</option>';
        uniquePathologies.forEach(path => filterPathology.add(new Option(path, path)));
        if (uniquePathologies.includes(currentPathology)) filterPathology.value = currentPathology;
    }

    filterOwner.addEventListener('change', renderModels);
    filterPathology.addEventListener('change', renderModels);
    addModelBtn.addEventListener('click', () => addModelModal.classList.add('active'));
    closeModelModal.addEventListener('click', () => addModelModal.classList.remove('active'));
    window.addEventListener('click', (e) => { if (e.target === addModelModal) addModelModal.classList.remove('active'); });

    // File Helper
    const toBase64 = file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });

    fileInput.addEventListener('change', function () {
        if (this.files && this.files.length > 0) {
            if (this.files[0].size > 4 * 1024 * 1024) {
                alert("File too large! Max 4MB.");
                this.value = "";
                fileNameDisplay.textContent = "No file chosen";
                return;
            }
            fileNameDisplay.textContent = this.files[0].name;
        } else {
            fileNameDisplay.textContent = 'No file chosen';
        }
    });

    // Form Submit
    addModelForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log("Submitting model...");

        const name = document.getElementById('modelNameInput').value;
        const owner = document.getElementById('modelOwnerInput').value;
        const pathology = document.getElementById('modelPathologyInput').value;

        // Metrics
        let acc = parseFloat(document.getElementById('modelAccInput').value);
        let prec = parseFloat(document.getElementById('modelPrecInput').value);
        let recall = parseFloat(document.getElementById('modelRecallInput').value);
        if (acc > 1) acc = acc / 100;
        if (prec > 1) prec = prec / 100;
        if (recall > 1) recall = recall / 100;

        const file = fileInput.files[0];
        let attachmentData = null;
        if (file) {
            try {
                attachmentData = await toBase64(file);
            } catch (err) {
                console.error("File error:", err);
                alert("Error reading file.");
                return;
            }
        }

        const newModelPayload = {
            name: name,
            owner: owner,
            pathology: pathology,
            accuracy: acc,
            precision: prec,
            recall: recall,
            attachment_url: attachmentData
        };

        const optimisticModel = { ...newModelPayload, id: 'temp-' + Date.now() };
        models.unshift(optimisticModel);
        populateFilters();
        renderModels();

        addModelForm.reset();
        fileNameDisplay.textContent = 'No file chosen';
        addModelModal.classList.remove('active');

        console.log("Saving to Supabase...");
        try {
            const savedModel = await addModelToSupabase(newModelPayload);
            if (savedModel) {
                console.log("Model saved:", savedModel);
                const idx = models.findIndex(m => m.id === optimisticModel.id);
                if (idx !== -1) models[idx] = savedModel;
                alert("Model Saved Successfully!");
                renderModels();
            } else {
                alert("Model saved to UI only. DB Insert Failed.");
            }
        } catch (dbErr) {
            console.error("DB Error:", dbErr);
            alert("Database Error: " + dbErr.message);
        }
    });

    loadModels();
});
