// 小说数据结构
const novelsData = {
    novels: [
        {
            id: 'novel1',
            title: '一页史诗：命运更迭者',
            author: '雨0327',
            cover: 'image/novel1_cover.jpg',
            coverType: 'image',  // 'image' 或 'emoji'
            description: '在星海之中，一场关乎生命本质的冒险即将展开...',
            chapterFolder: 'chaptersOfNovel1'
        }
    ]
};

// 快速访问函数
function getNovelById(novelId) {
    return novelsData.novels.find(n => n.id === novelId);
}

// 异步加载章节列表
async function getChaptersList(novelId) {
    const novel = getNovelById(novelId);
    if (!novel || !novel.chapterFolder) {
        return [];
    }

    try {
        const response = await fetch(`${novel.chapterFolder}/chapters.json`);
        if (!response.ok) {
            console.error('Failed to load chapters.json');
            return [];
        }
        return await response.json();
    } catch (error) {
        console.error('Error loading chapters:', error);
        return [];
    }
}

// 异步加载章节内容
async function getChapterContent(novelId, fileName) {
    const novel = getNovelById(novelId);
    if (!novel || !novel.chapterFolder) {
        return null;
    }

    try {
        const response = await fetch(`${novel.chapterFolder}/${fileName}`);
        if (!response.ok) {
            console.error('Failed to load chapter file');
            return null;
        }
        return await response.text();
    } catch (error) {
        console.error('Error loading chapter content:', error);
        return null;
    }
}
