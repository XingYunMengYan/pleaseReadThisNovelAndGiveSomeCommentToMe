// 应用状态
const appState = {
    currentPage: 'home',
    currentNovel: null,
    currentChapterIndex: null,
    chaptersList: []
};

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    renderHomePage();
});

// ====================
// 首页相关函数
// ====================

function renderHomePage() {
    appState.currentPage = 'home';
    appState.currentNovel = null;
    appState.currentChapterIndex = null;
    appState.chaptersList = [];
    
    const mainContent = document.getElementById('mainContent');
    const breadcrumb = mainContent.querySelector('.breadcrumb');
    if (breadcrumb) breadcrumb.remove();
    
    // 清除之前的内容
    const existingGrid = mainContent.querySelector('.novels-grid');
    if (existingGrid) {
        mainContent.innerHTML = '';
    }
    
    // 创建小说网格
    const grid = document.createElement('div');
    grid.className = 'novels-grid';
    grid.id = 'novelsList';
    
    novelsData.novels.forEach(novel => {
        const card = document.createElement('div');
        card.className = 'novel-card';
        card.onclick = () => renderTableOfContents(novel.id);
        
        // 处理封面：支持图片或emoji
        let coverHtml = '';
        if (novel.coverType === 'image') {
            coverHtml = `<img src="${novel.cover}" alt="${novel.title}" class="novel-cover-img">`;
        } else {
            coverHtml = `<div class="novel-icon">${novel.cover}</div>`;
        }
        
        card.innerHTML = `
            ${coverHtml}
            <h3>${novel.title}</h3>
            <p>${novel.description}</p>
            <div class="chapter-count">📕 加载中...</div>
        `;
        grid.appendChild(card);
        
        // 异步加载章节数
        getChaptersList(novel.id).then(chapters => {
            let totalChapters = 0;
            chapters.forEach(volume => {
                totalChapters += volume.chapters.length;
            });
            const countDiv = card.querySelector('.chapter-count');
            if (countDiv) {
                countDiv.textContent = `📕 ${totalChapters} 章`;
            }
        }).catch(() => {
            const countDiv = card.querySelector('.chapter-count');
            if (countDiv) {
                countDiv.textContent = `📕 ? 章`;
            }
        });
    });
    
    mainContent.appendChild(grid);
}

// ====================
// 目录相关函数
// ====================

// 将分卷结构扁平化为章节列表，保留volume信息
async function getChaptersListFlat(novelId) {
    const chapters = await getChaptersList(novelId);
    const flatList = [];
    chapters.forEach(volume => {
        volume.chapters.forEach(chapter => {
            flatList.push({
                ...chapter,
                volume: volume.volume,
                volumeTitle: volume.volumeTitle,
                volumeDescription: volume.volumeDescription,
                isFirstChapterOfVolume: flatList.filter(c => c.volume === volume.volume).length === 0
            });
        });
    });
    return flatList;
}

async function renderTableOfContents(novelId) {
    const novel = getNovelById(novelId);
    if (!novel) return;
    
    // 加载章节列表
    const volumesData = await getChaptersList(novelId);
    const flatChaptersList = await getChaptersListFlat(novelId);
    appState.chaptersList = flatChaptersList;
    
    appState.currentPage = 'toc';
    appState.currentNovel = novelId;
    appState.currentChapterIndex = null;
    
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = '';
    
    // 添加导航条
    const breadcrumb = document.createElement('div');
    breadcrumb.className = 'breadcrumb';
    breadcrumb.innerHTML = `
        <a onclick="renderHomePage()">首页</a>
        <span>></span>
        <span>${novel.title}</span>
    `;
    mainContent.appendChild(breadcrumb);
    
    // 创建目录容器
    const tocContainer = document.createElement('div');
    tocContainer.className = 'toc-container';
    
    // 左侧：封面和信息
    const leftSection = document.createElement('div');
    leftSection.className = 'toc-left';
    
    // 封面
    const coverDiv = document.createElement('div');
    coverDiv.className = 'toc-cover';
    if (novel.coverType === 'image') {
        const coverImg = document.createElement('img');
        coverImg.src = novel.cover;
        coverImg.alt = novel.title;
        coverDiv.appendChild(coverImg);
    } else {
        coverDiv.innerHTML = `<div class="cover-emoji">${novel.cover}</div>`;
    }
    leftSection.appendChild(coverDiv);
    
    // 右侧：标题和简介
    const rightSection = document.createElement('div');
    rightSection.className = 'toc-right';
    
    const titleDiv = document.createElement('h2');
    titleDiv.className = 'novel-title-toc';
    titleDiv.textContent = novel.title;
    rightSection.appendChild(titleDiv);
    
    const descDiv = document.createElement('p');
    descDiv.className = 'novel-description-toc';
    descDiv.textContent = novel.description;
    rightSection.appendChild(descDiv);
    
    tocContainer.appendChild(leftSection);
    tocContainer.appendChild(rightSection);
    mainContent.appendChild(tocContainer);
    
    // 目录标题
    const chaptersTitle = document.createElement('h3');
    chaptersTitle.className = 'chapters-title';
    chaptersTitle.textContent = '目录';
    mainContent.appendChild(chaptersTitle);
    
    // 分卷和章节列表
    const chaptersListContainer = document.createElement('div');
    chaptersListContainer.className = 'chapters-list-vertical';
    
    volumesData.forEach((volume, volumeIndex) => {
        // 分卷容器
        const volumeDiv = document.createElement('div');
        volumeDiv.className = 'volume-item';
        
        // 分卷标题（可展开/收缩）
        const volumeTitle = document.createElement('div');
        volumeTitle.className = 'volume-title';
        volumeTitle.style.cursor = 'pointer';
        
        const isExpanded = volumeIndex === 0; // 默认第一卷展开
        const toggleId = `volume-${volumeIndex}`;
        
        volumeTitle.innerHTML = `
            <span class="volume-toggle" data-expanded="${isExpanded}">▼</span>
            <span class="volume-name">第${volume.volume}卷：${volume.volumeTitle}</span>
        `;
        
        volumeDiv.appendChild(volumeTitle);
        
        // 章节列表（初始根据isExpanded显示/隐藏）
        const chaptersDiv = document.createElement('div');
        chaptersDiv.className = 'chapters-in-volume';
        chaptersDiv.style.display = isExpanded ? 'block' : 'none';
        
        volume.chapters.forEach((chapter, chapterIndexInVolume) => {
            const chapterItem = document.createElement('div');
            chapterItem.className = 'chapter-item-vertical';
            
            // 计算在整个列表中的索引
            const globalIndex = appState.chaptersList.findIndex(
                c => c.volume === volume.volume && c.id === chapter.id
            );
            
            chapterItem.onclick = () => renderChapter(novelId, globalIndex);
            chapterItem.innerHTML = `<span>${chapter.number}：${chapter.title}</span>`;
            chaptersDiv.appendChild(chapterItem);
        });
        
        // 分卷标题点击事件
        volumeTitle.onclick = function() {
            const toggle = this.querySelector('.volume-toggle');
            const isCurrentlyExpanded = toggle.getAttribute('data-expanded') === 'true';
            toggle.setAttribute('data-expanded', !isCurrentlyExpanded);
            toggle.textContent = isCurrentlyExpanded ? '▶' : '▼';
            chaptersDiv.style.display = isCurrentlyExpanded ? 'none' : 'block';
        };
        
        volumeDiv.appendChild(chaptersDiv);
        chaptersListContainer.appendChild(volumeDiv);
    });
    
    mainContent.appendChild(chaptersListContainer);
}

// ====================
// 章节阅读相关函数
// ====================

async function renderChapter(novelId, chapterIndex) {
    const novel = getNovelById(novelId);
    const chapter = appState.chaptersList[chapterIndex];
    
    if (!novel || !chapter) return;
    
    // 加载章节内容
    const content = await getChapterContent(novelId, chapter.file);
    if (!content) return;
    
    appState.currentPage = 'chapter';
    appState.currentNovel = novelId;
    appState.currentChapterIndex = chapterIndex;
    
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = '';
    
    // 添加导航条
    const breadcrumb = document.createElement('div');
    breadcrumb.className = 'breadcrumb';
    breadcrumb.innerHTML = `
        <a onclick="renderHomePage()">首页</a>
        <span>></span>
        <a onclick="renderTableOfContents('${novelId}')">${novel.title}</a>
        <span>></span>
        <span>${chapter.number} ${chapter.title}</span>
    `;
    mainContent.appendChild(breadcrumb);
    
    // 创建读者容器
    const reader = document.createElement('div');
    reader.className = 'chapter-reader';
    
    // 章节标题
    const title = document.createElement('h2');
    title.className = 'chapter-title';
    title.textContent = `${chapter.number}：${chapter.title}`;
    reader.appendChild(title);
    
    // 上一章/下一章/目录按钮（顶部）
    const navTop = createNavigationButtons(novelId, chapterIndex);
    reader.appendChild(navTop);
    
    // 章节内容
    const contentDiv = document.createElement('div');
    contentDiv.className = 'chapter-content';
    
    // 如果是分卷的第一章，在开头添加分卷简介
    if (chapter.isFirstChapterOfVolume && chapter.volumeDescription) {
        const volumeDesc = document.createElement('div');
        volumeDesc.className = 'volume-description';
        volumeDesc.innerHTML = `<p><strong>【${chapter.volumeTitle}简介】</strong></p><p>${chapter.volumeDescription}</p>`;
        contentDiv.appendChild(volumeDesc);
    }
    
    const paragraphs = content.split('\n').filter(p => p.trim());
    paragraphs.forEach(paragraph => {
        const p = document.createElement('p');
        p.textContent = paragraph.trim();
        contentDiv.appendChild(p);
    });
    reader.appendChild(contentDiv);
    
    // 上一章/下一章/目录按钮（底部）
    const navBottom = createNavigationButtons(novelId, chapterIndex);
    reader.appendChild(navBottom);
    
    mainContent.appendChild(reader);
}

// 创建导航按钮
function createNavigationButtons(novelId, chapterIndex) {
    const nav = document.createElement('div');
    nav.className = 'chapter-nav';
    
    const hasPrev = chapterIndex > 0;
    const hasNext = chapterIndex < appState.chaptersList.length - 1;
    
    // 上一章按钮
    const prevBtn = document.createElement('button');
    prevBtn.className = 'nav-button prev';
    prevBtn.textContent = '⬅️ 上一章';
    if (hasPrev) {
        prevBtn.onclick = () => renderChapter(novelId, chapterIndex - 1);
    } else {
        prevBtn.disabled = true;
    }
    nav.appendChild(prevBtn);
    
    // 目录按钮
    const tocBtn = document.createElement('button');
    tocBtn.className = 'nav-button toc';
    tocBtn.textContent = '📖 目录';
    tocBtn.onclick = () => renderTableOfContents(novelId);
    nav.appendChild(tocBtn);
    
    // 下一章按钮
    const nextBtn = document.createElement('button');
    nextBtn.className = 'nav-button next';
    nextBtn.textContent = '下一章 ➡️';
    if (hasNext) {
        nextBtn.onclick = () => renderChapter(novelId, chapterIndex + 1);
    } else {
        nextBtn.disabled = true;
    }
    nav.appendChild(nextBtn);
    
    return nav;
}

// 返回首页的快捷方法
function goHome() {
    renderHomePage();
}
