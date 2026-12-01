import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, query, where, getDocs, addDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAKBMaChQuNSXr6XYAUj0UTUdI6_lwbnJg",
  authDomain: "afrisom-6cbdf.firebaseapp.com",
  projectId: "afrisom-6cbdf",
  storageBucket: "afrisom-6cbdf.firebasestorage.app",
  messagingSenderId: "1014647032960",
  appId: "1:1014647032960:web:fafe319a4ab8bbfa8b2a65",
  measurementId: "G-FBVPVB12CZ"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const PDF_URL = "./book/E-Book.pdf";
const PREVIEW_MAX_PAGES = 10;

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

let pdfDoc = null,
    pageNum = 1,
    pageRendering = false,
    pageNumPending = null,
    scale = 1.3,
    isPreviewMode = false,
    currentUserKey = '';

const canvas = document.getElementById('pdfCanvas');
const ctx = canvas.getContext('2d');

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('readerLoginForm');
  const loginSection = document.getElementById('loginSection');
  const pdfViewerSection = document.getElementById('pdfViewerSection');
  const errorMsg = document.getElementById('readerError');
  const logoutBtn = document.getElementById('logoutReaderBtn');
  const buyFullBtn = document.getElementById('buyFullBookBtn');

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('preview') === 'true') {
    isPreviewMode = true;
    unlockBook("Extrait Gratuit", true);
    return;
  }

  const activeUser = sessionStorage.getItem('afrisom_reader_user');
  if (activeUser) {
    unlockBook(activeUser, false);
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userVal = document.getElementById('readerUser').value.trim();
    const passVal = document.getElementById('readerPass').value.trim();
    const submitBtn = loginForm.querySelector('button[type="submit"]');

    submitBtn.disabled = true;
    submitBtn.textContent = "Vérification...";

    try {
      const q = query(
        collection(db, "readers"),
        where("login", "==", userVal),
        where("pass", "==", passVal)
      );
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        await addDoc(collection(db, "login_logs"), {
          login: userVal,
          date: new Date().toLocaleString('fr-FR'),
          timestamp: Date.now(),
          device: navigator.platform || "Navigateur Web"
        });

        sessionStorage.setItem('afrisom_reader_user', userVal);
        errorMsg.style.display = 'none';
        unlockBook(userVal, false);
      } else {
        errorMsg.textContent = "Identifiant ou mot de passe incorrect.";
        errorMsg.style.display = 'block';
      }
    } catch (err) {
      console.error(err);
      errorMsg.textContent = "Erreur de connexion au serveur.";
      errorMsg.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Accéder au livre";
    }
  });

  logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem('afrisom_reader_user');
    window.location.href = 'reading.html';
  });

  function unlockBook(label, preview) {
    loginSection.style.display = 'none';
    pdfViewerSection.style.display = 'block';
    currentUserKey = preview ? 'preview' : label;

    const savedPage = parseInt(localStorage.getItem(`afrisom_page_${currentUserKey}`), 10);
    if (savedPage && savedPage > 1) {
      pageNum = preview ? Math.min(savedPage, PREVIEW_MAX_PAGES) : savedPage;
    }

    if (preview) {
      document.getElementById('userBadge').textContent = `Extrait (${PREVIEW_MAX_PAGES} pages)`;
      document.getElementById('watermarkOverlay').textContent = `Afrisom • Extrait Gratuit`;
      logoutBtn.textContent = "Se connecter";
      if (buyFullBtn) buyFullBtn.style.display = 'inline-flex';
    } else {
      document.getElementById('userBadge').textContent = `Lecteur : ${label}`;
      document.getElementById('watermarkOverlay').textContent = `Afrisom • ${label}`;
    }

    initPDF();
  }
});

function initPDF() {
  const loader = document.getElementById('pdfLoader');
  
  pdfjsLib.getDocument(PDF_URL).promise.then((pdfDoc_) => {
    pdfDoc = pdfDoc_;
    const maxPages = isPreviewMode ? Math.min(PREVIEW_MAX_PAGES, pdfDoc.numPages) : pdfDoc.numPages;
    document.getElementById('pageCount').textContent = isPreviewMode ? `${maxPages} (Extrait)` : pdfDoc.numPages;
    loader.style.display = 'none';
    renderPage(pageNum);
  }).catch((err) => {
    loader.textContent = "Erreur : Impossible de charger le document PDF.";
    console.error(err);
  });
}

function renderPage(num) {
  pageRendering = true;
  pdfDoc.getPage(num).then((page) => {
    const viewport = page.getViewport({ scale: scale });
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderTask = page.render({ canvasContext: ctx, viewport: viewport });
    renderTask.promise.then(() => {
      pageRendering = false;
      if (pageNumPending !== null) {
        renderPage(pageNumPending);
        pageNumPending = null;
      }
    });
  });

  if (currentUserKey) {
    localStorage.setItem(`afrisom_page_${currentUserKey}`, num);
  }

  const maxAllowed = isPreviewMode ? Math.min(PREVIEW_MAX_PAGES, pdfDoc.numPages) : pdfDoc.numPages;
  document.getElementById('pageNum').textContent = num;
  document.getElementById('prevPage').disabled = (num <= 1);
  document.getElementById('nextPage').disabled = (num >= maxAllowed);
}

function queueRenderPage(num) {
  if (pageRendering) {
    pageNumPending = num;
  } else {
    renderPage(num);
  }
}

function goPrevPage() {
  if (!pdfDoc || pageNum <= 1) return;
  pageNum--;
  queueRenderPage(pageNum);
}

function goNextPage() {
  if (!pdfDoc) return;
  const maxAllowed = isPreviewMode ? Math.min(PREVIEW_MAX_PAGES, pdfDoc.numPages) : pdfDoc.numPages;
  if (pageNum >= maxAllowed) {
    if (isPreviewMode && confirm("Fin de l'extrait gratuit ! Souhaitez-vous commander le livre complet pour continuer la lecture ?")) {
      window.location.href = "index.html#order";
    }
    return;
  }
  pageNum++;
  queueRenderPage(pageNum);
}

document.getElementById('prevPage').addEventListener('click', goPrevPage);
document.getElementById('nextPage').addEventListener('click', goNextPage);

document.getElementById('zoomIn').addEventListener('click', () => {
  if (scale >= 2.5) return;
  scale += 0.2;
  queueRenderPage(pageNum);
});

document.getElementById('zoomOut').addEventListener('click', () => {
  if (scale <= 0.7) return;
  scale -= 0.2;
  queueRenderPage(pageNum);
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && ['s', 'p', 'u'].includes(e.key.toLowerCase())) {
    e.preventDefault();
  }
  if (document.getElementById('pdfViewerSection').style.display === 'block') {
    if (e.key === 'ArrowLeft') goPrevPage();
    if (e.key === 'ArrowRight') goNextPage();
  }
});

let touchStartX = 0;
let touchEndX = 0;
const canvasWrapper = document.getElementById('canvasContainer');

canvasWrapper.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].screenX;
}, { passive: true });

canvasWrapper.addEventListener('touchend', (e) => {
  touchEndX = e.changedTouches[0].screenX;
  const swipeDistance = touchEndX - touchStartX;
  if (Math.abs(swipeDistance) > 50) {
    if (swipeDistance < 0) goNextPage();
    else goPrevPage();
  }
}, { passive: true });

document.addEventListener('contextmenu', (e) => {
  if (document.getElementById('pdfViewerSection').style.display === 'block') {
    e.preventDefault();
  }
});