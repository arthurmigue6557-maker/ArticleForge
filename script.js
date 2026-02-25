// script.js
(function() {
    "use strict";

    // ----- ELEMENTOS DOM -----
    const titleInput = document.getElementById('title');
    const subtitleInput = document.getElementById('subtitle');
    const descriptionInput = document.getElementById('description');
    const richEditor = document.getElementById('richEditor');
    const authorInput = document.getElementById('author');
    const dateInput = document.getElementById('date');
    const tagsInput = document.getElementById('tags');
    const coverInput = document.getElementById('coverImage');

    // preview
    const previewTitle = document.getElementById('previewTitle');
    const previewSubtitle = document.getElementById('previewSubtitle');
    const previewAuthor = document.getElementById('previewAuthor');
    const previewDate = document.getElementById('previewDate');
    const previewTags = document.getElementById('previewTags');
    const previewCover = document.getElementById('previewCover');
    const previewDescription = document.getElementById('previewDescription');
    const previewBody = document.getElementById('previewBody');

    // botoes rich
    const boldBtn = document.getElementById('boldBtn');
    const italicBtn = document.getElementById('italicBtn');
    const underlineBtn = document.getElementById('underlineBtn');

    // botoes acao
    const themeToggle = document.getElementById('themeToggle');
    const saveArticleBtn = document.getElementById('saveArticleBtn');
    const exportPdfBtn = document.getElementById('exportPdfBtn');

    // listas / status
    const savedListDiv = document.getElementById('savedArticlesList');
    const statusMsg = document.getElementById('statusMessage');
    const toast = document.getElementById('toast');

    // ----- ESTADO GLOBAL -----
    let articles = [];                 // array de artigos salvos
    let currentEditId = null;          // se editando artigo existente

    // ----- INICIALIZAÇÃO -----
    function init() {
        // data atual automática
        const today = new Date();
        const formatted = today.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
        dateInput.value = formatted;

        // carregar tema
        applyThemeFromStorage();

        // carregar artigos do localStorage
        loadArticles();

        // preview ao vivo (event listeners)
        attachLivePreview();

        // rich editor commands
        attachRichCommands();

        // eventos botoes principais
        saveArticleBtn.addEventListener('click', handleSaveArticle);
        exportPdfBtn.addEventListener('click', handleExportPdf);
        themeToggle.addEventListener('click', toggleTheme);

        // atualiza preview a cada 100ms (seguro)
        setInterval(updatePreview, 150); // leve e eficaz
        updatePreview(); // primeiro update
    }

    // ----- FUNÇÕES DE TEMA (DARK/LIGHT) -----
    function applyThemeFromStorage() {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
    }

    function toggleTheme() {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        showToast(`Modo ${isDark ? 'escuro' : 'claro'} ativado`);
    }

    // ----- PREVIEW EM TEMPO REAL -----
    function updatePreview() {
        previewTitle.innerText = titleInput.value.trim() || 'Título do artigo';
        previewSubtitle.innerText = subtitleInput.value.trim() || 'Subtítulo';
        previewAuthor.innerText = authorInput.value.trim() || 'Autor';
        previewDate.innerText = dateInput.value || 'Data';
        const tags = tagsInput.value.trim();
        previewTags.innerText = tags ? '🏷️ ' + tags.split(',').map(t => t.trim()).join(' · ') : '';
        if (coverInput.value) {
            previewCover.style.backgroundImage = `url('${coverInput.value}')`;
            previewCover.style.display = 'block';
        } else {
            previewCover.style.backgroundImage = '';
            previewCover.style.display = 'none';
        }
        previewDescription.innerText = descriptionInput.value.trim() || 'Descrição do artigo...';
        previewBody.innerHTML = richEditor.innerHTML || '<p><em>Comece a escrever no editor rico...</em></p>';
    }

    // ----- RICH EDITOR (execCommand suave) -----
    function attachRichCommands() {
        [boldBtn, italicBtn, underlineBtn].forEach(btn => {
            btn.addEventListener('mousedown', (e) => e.preventDefault());
        });
        boldBtn.addEventListener('click', () => {
            document.execCommand('bold', false, null);
            richEditor.focus();
        });
        italicBtn.addEventListener('click', () => {
            document.execCommand('italic', false, null);
            richEditor.focus();
        });
        underlineBtn.addEventListener('click', () => {
            document.execCommand('underline', false, null);
            richEditor.focus();
        });
        // evitar quebra de linha com enter dentro de tags de título
        richEditor.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                document.execCommand('insertLineBreak', false, null);
                e.preventDefault();
            }
        });
    }

    // ----- SALVAR ARTIGO (localStorage) -----
    function handleSaveArticle() {
        const article = {
            id: currentEditId || Date.now().toString() + '-' + Math.random().toString(36).substr(2, 6),
            title: titleInput.value.trim(),
            subtitle: subtitleInput.value.trim(),
            description: descriptionInput.value.trim(),
            content: richEditor.innerHTML,   // formato rico
            author: authorInput.value.trim(),
            date: dateInput.value,
            tags: tagsInput.value.trim(),
            cover: coverInput.value.trim(),
            savedAt: new Date().toISOString()
        };

        if (!article.title) {
            showToast('⚠️ Adicione um título antes de salvar', 2000);
            return;
        }

        // Sanitização simples (remover scripts)
        article.content = article.content.replace(/<script.*?>.*?<\/script>/gi, '');

        // Verifica se atualizando ou criando novo
        const existingIndex = articles.findIndex(a => a.id === article.id);
        if (existingIndex >= 0) {
            articles[existingIndex] = article;
            showToast('✅ Artigo atualizado');
        } else {
            articles.unshift(article);
            showToast('💾 Artigo salvo com sucesso');
        }

        // limpar modo de edição
        currentEditId = null;
        saveArticlesToStorage();
        renderSavedArticles();
        statusMsg.innerText = '✔ Salvo automaticamente';
        setTimeout(() => { statusMsg.innerText = ''; }, 2000);
    }

    // ----- CARREGAR ARTIGOS DO LOCALSTORAGE -----
    function loadArticles() {
        const stored = localStorage.getItem('articles');
        if (stored) {
            try {
                articles = JSON.parse(stored);
            } catch { articles = []; }
        } else {
            articles = [];
        }
        renderSavedArticles();
    }

    function saveArticlesToStorage() {
        localStorage.setItem('articles', JSON.stringify(articles));
    }

    // render lista de salvos + esqueletos
    function renderSavedArticles() {
        if (articles.length === 0) {
            savedListDiv.innerHTML = `<div class="saved-item" style="justify-content:center; color:var(--text-tertiary)">Nenhum artigo salvo ainda.</div>`;
            return;
        }
        savedListDiv.innerHTML = '';
        articles.slice(0, 8).forEach(art => {
            const item = document.createElement('div');
            item.className = 'saved-item';
            item.innerHTML = `
                <div class="saved-info">
                    <h4>${escapeHTML(art.title) || 'Sem título'}</h4>
                    <p>${escapeHTML(art.author || 'Anônimo')} · ${new Date(art.savedAt).toLocaleDateString()}</p>
                </div>
                <div class="saved-actions">
                    <button class="icon-btn edit-btn" data-id="${art.id}" title="Editar">✏️</button>
                    <button class="icon-btn delete-btn" data-id="${art.id}" title="Excluir">🗑️</button>
                </div>
            `;
            savedListDiv.appendChild(item);
        });

        // adiciona eventos aos botoes editar/excluir
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                loadArticleToEdit(id);
            });
        });
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                deleteArticleById(id);
            });
        });
    }

    // carregar artigo no editor (editar)
    function loadArticleToEdit(id) {
        const article = articles.find(a => a.id === id);
        if (!article) return;
        currentEditId = article.id;
        titleInput.value = article.title || '';
        subtitleInput.value = article.subtitle || '';
        descriptionInput.value = article.description || '';
        richEditor.innerHTML = article.content || '';
        authorInput.value = article.author || '';
        dateInput.value = article.date || new Date().toLocaleDateString('pt-BR');
        tagsInput.value = article.tags || '';
        coverInput.value = article.cover || '';
        updatePreview();
        showToast(`📝 Editando: "${article.title}"`);
    }

    function deleteArticleById(id) {
        articles = articles.filter(a => a.id !== id);
        saveArticlesToStorage();
        renderSavedArticles();
        if (currentEditId === id) {
            // limpar campos se estava editando o deletado
            clearEditor();
            currentEditId = null;
        }
        showToast('🗑️ Artigo excluído');
    }

    function clearEditor() {
        titleInput.value = '';
        subtitleInput.value = '';
        descriptionInput.value = '';
        richEditor.innerHTML = '';
        authorInput.value = '';
        tagsInput.value = '';
        coverInput.value = '';
        dateInput.value = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
        updatePreview();
    }

    // ----- EXPORTAR PDF (jsPDF) -----
    function handleExportPdf() {
        const { jsPDF } = window.jspdf;
        if (!jsPDF) {
            showToast('Erro ao carregar biblioteca PDF');
            return;
        }

        const doc = new jsPDF({ unit: 'pt', format: 'a4' });
        const margin = 40;
        let y = margin;
        const pageWidth = doc.internal.pageSize.getWidth();
        const contentWidth = pageWidth - 2 * margin;

        // título
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(24);
        const titleText = titleInput.value.trim() || 'Sem título';
        doc.text(titleText, margin, y);
        y += 30;

        // autor + data
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(12);
        doc.setTextColor(100);
        const author = authorInput.value.trim() || 'Autor desconhecido';
        const dateStr = dateInput.value || new Date().toLocaleDateString('pt-BR');
        doc.text(`${author} · ${dateStr}`, margin, y);
        y += 25;

        // tags
        if (tagsInput.value.trim()) {
            doc.setFontSize(10);
            doc.setTextColor(150);
            doc.text('Tags: ' + tagsInput.value, margin, y);
            y += 20;
        }

        // corpo formatado (extrair texto simples com quebras de linha)
        doc.setFontSize(12);
        doc.setTextColor(20);
        const bodyText = richEditor.innerText || '(conteúdo vazio)';
        const lines = doc.splitTextToSize(bodyText, contentWidth);
        for (let line of lines) {
            if (y + 15 > doc.internal.pageSize.getHeight() - margin) {
                doc.addPage();
                y = margin;
            }
            doc.text(line, margin, y);
            y += 16;
        }

        // rodapé automático
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(9);
            doc.setTextColor(180);
            doc.text(`Gerado por ArtigoStudio · ${new Date().toLocaleString()}`, margin, doc.internal.pageSize.getHeight() - 20);
        }

        doc.save(`artigo_${Date.now()}.pdf`);
        showToast('📄 PDF gerado com sucesso');
    }

    // ----- TOAST -----
    function showToast(message, duration = 2000) {
        toast.innerText = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, duration);
    }

    // ----- SANITIZAÇÃO BASICA -----
    function escapeHTML(str) {
        return String(str).replace(/[&<>"]/g, function(m) {
            if (m === '&') return '&amp;';
            if (m === '<') return '&lt;';
            if (m === '>') return '&gt;';
            if (m === '"') return '&quot;';
            return m;
        });
    }

    // ----- AUTO PREVIEW (conecta inputs) -----
    function attachLivePreview() {
        const inputs = [titleInput, subtitleInput, descriptionInput, authorInput, tagsInput, coverInput];
        inputs.forEach(inp => inp.addEventListener('input', updatePreview));
        // rich editor manual
        richEditor.addEventListener('input', updatePreview);
    }

    // iniciar tudo
    init();
})();