
// --- Supabase Configuration ---
// REPLACE THESE WITH YOUR OWN FROM SUPABASE DASHBOARD -> SETTINGS -> API
const SUPABASE_URL = 'https://cnptrxypfuprqefxftky.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNucHRyeHlwZnVwcnFlZnhmdGt5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwODY4NTAsImV4cCI6MjA4NjY2Mjg1MH0.EIhzl3Ee8jcvOZ6EZZ0MmS4EBBk-455lO_zpTe9RxDU';

// Initialize Client (using global variable from CDN)
const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

// --- Helper Functions ---

// Fetch Tasks
async function fetchTasksFromSupabase() {
    if (!supabaseClient) return [];
    try {
        const { data, error } = await supabaseClient
            .from('tasks')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Supabase fetch error:', error);
            return [];
        }
        return data || [];
    } catch (err) {
        console.warn('Supabase not configured or failed.', err);
        return [];
    }
}

// Add Task
async function addTaskToSupabase(task) {
    if (!supabaseClient) return null;
    try {
        const { data, error } = await supabaseClient
            .from('tasks')
            .insert([task])
            .select();

        if (error) throw error;
        return data ? data[0] : null;
    } catch (err) {
        console.error('Supabase insert error:', err);
        return null;
    }
}

// Fetch Models
async function fetchModelsFromSupabase() {
    if (!supabaseClient) return [];
    try {
        const { data, error } = await supabaseClient
            .from('models')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Supabase fetch error:', error);
            return [];
        }
        return data || [];
    } catch (err) {
        console.warn('Supabase not configured.', err);
        return [];
    }
}

// Add Model
async function addModelToSupabase(model) {
    if (!supabaseClient) return null;
    try {
        const { data, error } = await supabaseClient
            .from('models')
            .insert([model])
            .select();

        if (error) throw error;
        return data ? data[0] : null;
    } catch (err) {
        console.error('Supabase insert error:', err);
        return null;
    }
}
