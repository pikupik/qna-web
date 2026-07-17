const STORAGE_KEY = "jakarta-qna-data";

// Placeholder gambar dibuat lewat SVG (data URI) supaya tidak butuh internet.
function makePlaceholder(text, color) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
      <rect width="100%" height="100%" fill="${color}"/>
      <text x="50%" y="50%" fill="#ffffff" font-size="26" font-family="Arial"
            text-anchor="middle" dominant-baseline="middle">${text}</text>
    </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

const DEFAULT_DATA = [
  {
    image: makePlaceholder("Monas", "#c0392b"),
    question: "Apa nama tugu ikonik di pusat Jakarta ini?",
    answer: "Monumen Nasional (Monas)",
    rating: 1,
  },
  {
    image: makePlaceholder("Kota Tua", "#2980b9"),
    question: "Kawasan bersejarah peninggalan Belanda ini bernama apa?",
    answer: "Kota Tua Jakarta",
    rating: 2,
  },
  {
    image: makePlaceholder("Ancol", "#16a085"),
    question: "Taman rekreasi tepi pantai di Jakarta Utara ini namanya?",
    answer: "Taman Impian Jaya Ancol",
    rating: 2,
  },
  {
    image: makePlaceholder("Bundaran HI", "#8e44ad"),
    question: "Bundaran dengan air mancur ikonik di jalan Sudirman-Thamrin?",
    answer: "Bundaran Hotel Indonesia (Bundaran HI)",
    rating: 3,
  },
  {
    image: makePlaceholder("TMII", "#d35400"),
    question: "Taman miniatur budaya Indonesia ini disingkat apa?",
    answer: "Taman Mini Indonesia Indah (TMII)",
    rating: 3,
  },
  {
    image: makePlaceholder("Ragunan", "#27ae60"),
    question: "Kebun binatang terkenal di Jakarta Selatan bernama?",
    answer: "Taman Margasatwa Ragunan",
    rating: 1,
  },
];

let qnaData = loadData();

// ---------- Persistensi ----------
function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return structuredClone(DEFAULT_DATA);
  try {
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(qnaData));
}

// ---------- Elemen DOM ----------
const cardGrid = document.getElementById("cardGrid");
const hamburgerBtn = document.getElementById("hamburgerBtn");
const closePanelBtn = document.getElementById("closePanelBtn");
const sidePanel = document.getElementById("sidePanel");
const overlay = document.getElementById("overlay");

const qnaForm = document.getElementById("qnaForm");
const editIndexInput = document.getElementById("editIndex");
const cardImageInput = document.getElementById("cardImage");
const imagePreview = document.getElementById("imagePreview");
const cardQuestionInput = document.getElementById("cardQuestion");
const cardAnswerInput = document.getElementById("cardAnswer");
const starPicker = document.getElementById("starPicker");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const qnaList = document.getElementById("qnaList");

const questionOverlay = document.getElementById("questionOverlay");
const modalCardNumber = document.getElementById("modalCardNumber");
const modalQuestion = document.getElementById("modalQuestion");
const modalAnswer = document.getElementById("modalAnswer");
const modalStars = document.getElementById("modalStars");
const closeModalBtn = document.getElementById("closeModalBtn");

let pendingImageData = null;

// ---------- Render kartu utama ----------
function renderCards() {
  cardGrid.innerHTML = "";

  qnaData.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "qna-card";
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Kartu pertanyaan ${index + 1}`);

    card.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-front" style="background-image:url('${item.image}')">
          <div class="label">Kartu ${index + 1}</div>
        </div>
      </div>
    `;

    card.addEventListener("click", () => openQuestionModal(card, index));
    card.addEventListener("keypress", (e) => {
      if (e.key === "Enter" || e.key === " ") openQuestionModal(card, index);
    });

    cardGrid.appendChild(card);
  });
}

// ---------- Modal pertanyaan (muncul di tengah layar) ----------
function openQuestionModal(card, index) {
  const item = qnaData[index];

  // animasi spin singkat pada kartu yang diklik
  card.classList.remove("spinning");
  void card.offsetWidth; // reset animasi biar bisa retrigger tiap klik
  card.classList.add("spinning");

  const filledStars = "★".repeat(item.rating);
  const emptyStars = "★".repeat(5 - item.rating);

  modalCardNumber.textContent = index + 1;
  modalQuestion.textContent = item.question;
  modalStars.innerHTML = `${filledStars}<span class="star-dim">${emptyStars}</span>`;

  questionOverlay.classList.add("active");
}

function closeQuestionModal() {
  questionOverlay.classList.remove("active");
}

closeModalBtn.addEventListener("click", closeQuestionModal);
questionOverlay.addEventListener("click", (e) => {
  if (e.target === questionOverlay) closeQuestionModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeQuestionModal();
});

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Render daftar di panel ----------
function renderPanelList() {
  qnaList.innerHTML = "";

  qnaData.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "qna-list-item";
    li.innerHTML = `
      <img src="${item.image}" alt="thumb">
      <div class="info">
        <div class="q">${escapeHtml(item.question)}</div>
      </div>
      <div class="item-actions">
        <button type="button" data-action="edit" title="Edit">✎</button>
        <button type="button" data-action="delete" title="Hapus">🗑</button>
      </div>
    `;

    li.querySelector('[data-action="edit"]').addEventListener("click", () =>
      startEdit(index),
    );
    li.querySelector('[data-action="delete"]').addEventListener("click", () =>
      deleteItem(index),
    );

    qnaList.appendChild(li);
  });
}

// ---------- Panel hamburger open/close ----------
function openPanel() {
  sidePanel.classList.add("open");
  overlay.classList.add("active");
}

function closePanel() {
  sidePanel.classList.remove("open");
  overlay.classList.remove("active");
  resetForm();
}

hamburgerBtn.addEventListener("click", openPanel);
closePanelBtn.addEventListener("click", closePanel);
overlay.addEventListener("click", closePanel);

// ---------- Star picker ----------
function setRating(value) {
  starPicker.dataset.rating = value;
  [...starPicker.children].forEach((star) => {
    star.classList.toggle("active", Number(star.dataset.value) <= value);
  });
}

starPicker.addEventListener("click", (e) => {
  if (!e.target.classList.contains("star")) return;
  setRating(Number(e.target.dataset.value));
});

// ---------- Preview gambar upload ----------
cardImageInput.addEventListener("change", () => {
  const file = cardImageInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    pendingImageData = e.target.result;
    imagePreview.src = pendingImageData;
    imagePreview.hidden = false;
  };
  reader.readAsDataURL(file);
});

// ---------- Tambah / Edit ----------
function startEdit(index) {
  const item = qnaData[index];
  editIndexInput.value = index;
  cardQuestionInput.value = item.question;
  cardAnswerInput.value = item.answer;
  setRating(item.rating);
  pendingImageData = item.image;
  imagePreview.src = item.image;
  imagePreview.hidden = false;

  submitBtn.textContent = "Simpan Perubahan";
  cancelEditBtn.hidden = false;
  openPanel();
}

function deleteItem(index) {
  if (!confirm("Hapus kartu ini?")) return;
  qnaData.splice(index, 1);
  saveData();
  renderCards();
  renderPanelList();
}

cancelEditBtn.addEventListener("click", resetForm);

function resetForm() {
  qnaForm.reset();
  editIndexInput.value = "";
  pendingImageData = null;
  imagePreview.hidden = true;
  imagePreview.src = "";
  setRating(3);
  submitBtn.textContent = "Tambah Kartu";
  cancelEditBtn.hidden = true;
}

qnaForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const index = editIndexInput.value;
  const rating = Number(starPicker.dataset.rating || 3);

  const newItem = {
    image:
      pendingImageData ||
      (index !== "" ? qnaData[index].image : makePlaceholder("?", "#555")),
    question: cardQuestionInput.value.trim(),
    answer: cardAnswerInput.value.trim(),
    rating,
  };

  if (index !== "") {
    qnaData[index] = newItem;
  } else {
    qnaData.push(newItem);
  }

  saveData();
  renderCards();
  renderPanelList();
  resetForm();
});

// ---------- Init ----------
setRating(3);
renderCards();
renderPanelList();
