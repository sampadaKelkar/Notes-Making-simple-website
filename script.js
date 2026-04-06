let currentUser = null;
let users = JSON.parse(localStorage.getItem("users")) || {};
let trash = JSON.parse(localStorage.getItem("trash")) || [];
let editingIndex = -1;

function saveUsers() { localStorage.setItem("users", JSON.stringify(users)); }
function saveTrash() { localStorage.setItem("trash", JSON.stringify(trash)); }
function saveTheme() { localStorage.setItem("darkMode", document.body.classList.contains("dark")); }

// Init
document.addEventListener("DOMContentLoaded", () => {
    const isDark = localStorage.getItem("darkMode") === "true";
    if (isDark) {
        document.body.classList.add("dark");
        document.getElementById("darkToggle").textContent = "☀️";
    }
    document.getElementById("energyStars").addEventListener("click", setEnergy);
    document.getElementById("energyStars").addEventListener("mouseover", hoverEnergy);
    document.getElementById("energyStars").addEventListener("mouseout", resetEnergyHover);
});

function showMessage(msg, color = "#28a745") {
    const msgDiv = document.getElementById("message");
    msgDiv.textContent = msg;
    msgDiv.style.color = color;
    msgDiv.style.display = "block";
    setTimeout(() => { msgDiv.style.display = "none"; }, 3000);
}

/* AUTH IMPROVEMENTS */
function signup() {
    const u = document.getElementById("username").value;
    const p = document.getElementById("password").value;
    if (!u || !p || p.length < 4) return showMessage("Username required, password min 4 chars.", "#dc3545");
    if (users[u]) return showMessage("User exists. Login instead.", "#dc3545");
    users[u] = { password: p, notes: [] };
    saveUsers();
    showMessage("Signup success! You can login now.", "#28a745");
    document.getElementById("authForm").reset();
}

function login() {
    const u = document.getElementById("username").value;
    const p = document.getElementById("password").value;
    if (!users[u] || users[u].password !== p) return showMessage("Invalid credentials.", "#dc3545");
    currentUser = u;
    document.getElementById("auth").style.display = "none";
    document.getElementById("notes").style.display = "block";
    loadNotes();
}

/* NOTES DASHBOARD */
function addNote() {
    const text = document.getElementById("noteText").value;
    const mood = document.getElementById("mood").value;
    const energy = parseInt(document.getElementById("energyValue").textContent.match(/(\d+)/)?.[1] || 0);
    const tag = document.getElementById("tag").value;
    if (!text) return alert("Note text required.");
    const note = {
        text, mood, energy, tag,
        starred: false,
        time: new Date().toLocaleString(),
        id: Date.now() // Unique ID for trash tracking
    };
    if (editingIndex >= 0) {
        users[currentUser].notes[editingIndex] = note;
        editingIndex = -1;
    } else {
        users[currentUser].notes.unshift(note); // Add to top
    }
    saveUsers();
    clearForm();
    loadNotes();
}

function clearForm() {
    document.getElementById("noteText").value = "";
    document.getElementById("mood").value = "";
    document.getElementById("energyValue").textContent = "Energy: 0/5";
    document.querySelectorAll(".star").forEach(s => s.classList.remove("filled"));
    document.getElementById("tag").value = "Study";
}

function loadNotes() {
    const q = document.getElementById("search").value.toLowerCase();
    const userNotes = users[currentUser].notes || [];
    const activeContainer = document.getElementById("activeNotes");
    const trashContainer = document.getElementById("trashNotes");
    activeContainer.innerHTML = "";
    trashContainer.innerHTML = "<h3>🗑️ Trash (Undo available)</h3>";

    // Filter active notes
    const activeNotes = userNotes.filter(n => !n.deleted).filter(n => 
        n.text.toLowerCase().includes(q) || n.tag.toLowerCase().includes(q)
    );
    document.getElementById("statsActive").textContent = `Active: ${activeNotes.length}`;

    activeNotes.forEach((n, i) => {
        const actualIndex = userNotes.indexOf(n);
        activeContainer.innerHTML += createNoteHTML(n, actualIndex, false);
    });

    // Trash notes (global, but filtered by user)
    const userTrash = trash.filter(t => t.user === currentUser);
    document.getElementById("statsTrash").textContent = `Trash: ${userTrash.length}`;
    if (userTrash.length > 0) {
        document.getElementById("trashNotes").style.display = "block";
        document.getElementById("emptyTrashBtn").style.display = "inline-block";
        userTrash.forEach(t => {
            trashContainer.innerHTML += createNoteHTML(t.note, -1, true, t.id);
        });
    } else {
        document.getElementById("trashNotes").style.display = "none";
        document.getElementById("emptyTrashBtn").style.display = "none";
    }
}

function createNoteHTML(n, i, isTrash = false, trashId = null) {
    const stars = '⭐'.repeat(n.energy || 0);
    return `
        <div class="note ${n.starred ? 'starred' : ''}" data-id="${n.id}">
            <div class="note-header">
                <div>
                    ${n.mood || ''} ${stars} <strong>${n.text}</strong>
                    <br><small>${n.tag} • ${n.time}</small>
                </div>
            </div>
            <div class="actions">
                ${isTrash ? 
                    `<button class="restore" onclick="restoreFromTrash(${trashId})">Restore</button>` :
                    `<button class="star-btn star" onclick="toggleStar(${i})">${n.starred ? '💫 Unstar' : '⭐ Star'}</button>
                     <button class="edit" onclick="editNote(${i})">✏️ Edit</button>
                     <button class="delete" onclick="deleteNote(${i})">🗑️ Trash</button>`
                }
            </div>
        </div>`;
}

function editNote(i) {
    const notes = users[currentUser].notes;
    const n = notes[i];
    document.getElementById("noteText").value = n.text;
    document.getElementById("mood").value = n.mood || "";
    document.getElementById("energyValue").textContent = `Energy: ${n.energy || 0}/5`;
    setStars(n.energy || 0);
    document.getElementById("tag").value = n.tag;
    editingIndex = i;
    document.getElementById("noteText").focus();
}

function deleteNote(i) {
    const notes = users[currentUser].notes;
    const note = notes[i];
    note.deleted = true;
    trash.unshift({ user: currentUser, id: note.id, note });
    saveTrash();
    notes.splice(i, 1);
    saveUsers();
    loadNotes();
}

function restoreFromTrash(trashId) {
    const t = trash.find(t => t.id === trashId);
    if (t) {
        delete t.note.deleted;
        users[t.user].notes.unshift(t.note);
        trash = trash.filter(item => item.id !== trashId);
        saveUsers();
        saveTrash();
        loadNotes();
    }
}

function emptyTrash() {
    trash = [];
    saveTrash();
    loadNotes();
}

function toggleStar(i) {
    const notes = users[currentUser].notes;
    notes[i].starred = !notes[i].starred;
    saveUsers();
    loadNotes();
}

function logout() {
    currentUser = null;
    document.getElementById("notes").style.display = "none";
    document.getElementById("auth").style.display = "block";
    document.getElementById("search").value = "";
    clearForm();
}

/* UI */
function toggleDark() {
    document.body.classList.toggle("dark");
    const isDark = document.body.classList.contains("dark");
    document.getElementById("darkToggle").textContent = isDark ? "☀️" : "🌙";
    saveTheme();
}

/* Energy Stars [web:17][web:21] */
let currentEnergy = 0;
function setEnergy(e) {
    const rating = parseInt(e.target.dataset.rating);
    currentEnergy = rating;
    document.getElementById("energyValue").textContent = `Energy: ${rating}/5`;
    setStars(rating);
}

function hoverEnergy(e) {
    if (e.target.classList.contains("star")) {
        const rating = parseInt(e.target.dataset.rating);
        setStars(rating);
    }
}

function resetEnergyHover() {
    setStars(currentEnergy);
}

function setStars(rating) {
    document.querySelectorAll(".star").forEach((star, index) => {
        if (index < rating) {
            star.classList.add("filled");
        } else {
            star.classList.remove("filled");
        }
    });
}
