document.addEventListener('DOMContentLoaded', () => {
    // --- DOM 元素獲取 ---
    const pages = {
        welcome: document.getElementById('page-welcome'),
        registration: document.getElementById('page-registration'),
        staffOverview: document.getElementById('page-staff-overview'),
    };
    
    // 按鈕
    const startButton = document.getElementById('start-button');
    const captureButton = document.getElementById('capture-button');
    const retakeButton = document.getElementById('retake-button');
    const confirmButton = document.getElementById('confirm-button');
    const finishEarlyButton = document.getElementById('finish-early-button');
    const downloadAllButton = document.getElementById('download-all-button');
    const resetAllButton = document.getElementById('reset-all-button');

    // 登記頁元素
    const playerTitle = document.getElementById('player-title');
    const playerNameInput = document.getElementById('player-name-input');
    const video = document.getElementById('camera-viewfinder');
    const canvas = document.getElementById('photo-preview');
    const context = canvas.getContext('2d');
    
    // 顯示模式切換
    const initialCaptureView = document.getElementById('initial-capture');
    const previewConfirmView = document.getElementById('preview-confirm');

    // 工作人員總覽頁元素
    const playerGrid = document.getElementById('player-grid');

    // --- 狀態變數 ---
    let playersData = [];
    let currentPlayerIndex = 0;
    let stream = null;
    let editingPlayerIndex = -1; // -1 表示新登記，其他數字表示正在編輯

    const MAX_PLAYERS = 8;

    // --- 函數 ---

    // 顯示指定的頁面
    const showPage = (pageName) => {
        Object.values(pages).forEach(page => page.classList.remove('active'));
        pages[pageName].classList.add('active');
    };

    // 啟動相機
    const startCamera = async () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        try {
            stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: 'user' } // 優先使用前置鏡頭
            });
            video.srcObject = stream;
            resetCaptureUI();
        } catch (err) {
            console.error("相機啟動失敗:", err);
            alert("無法啟動相機。請檢查瀏覽器權限。");
        }
    };

    // 重置拍照界面
    const resetCaptureUI = () => {
        video.style.display = 'block';
        canvas.style.display = 'none';
        initialCaptureView.style.display = 'block';
        previewConfirmView.style.display = 'none';
    };

    // 更新玩家標題
    const updatePlayerTitle = () => {
        playerTitle.textContent = `玩家 ${currentPlayerIndex + 1} / ${MAX_PLAYERS}`;
    };

    // 拍照處理
    const handleCapture = () => {
        const videoRect = video.getBoundingClientRect();
        canvas.width = videoRect.width;
        canvas.height = videoRect.height;
        
        // --- UPDATED: 還原鏡像繪製 ---
        context.save();
        context.scale(-1, 1);
        context.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
        context.restore();
        // --- END OF UPDATE ---
        
        video.style.display = 'none';
        canvas.style.display = 'block';
        initialCaptureView.style.display = 'none';
        previewConfirmView.style.display = 'block';
    };

    // 確認並到下一位
    const handleConfirm = () => {
        let playerName = playerNameInput.value.trim();
        if (!playerName) {
            playerName = `玩家_${currentPlayerIndex + 1}`;
        }
        const photoDataUrl = canvas.toDataURL('image/png');
        if (editingPlayerIndex > -1) {
            playersData[editingPlayerIndex] = { name: playerName, photo: photoDataUrl };
            editingPlayerIndex = -1;
            renderStaffPage();
            showPage('staffOverview');
            return;
        }
        playersData.push({ name: playerName, photo: photoDataUrl });
        currentPlayerIndex++;
        if (currentPlayerIndex >= MAX_PLAYERS) {
            renderStaffPage();
            showPage('staffOverview');
        } else {
            playerNameInput.value = '';
            updatePlayerTitle();
            resetCaptureUI();
        }
    };
    
    // 渲染 Staff 總覽頁面
    const renderStaffPage = () => {
        playerGrid.innerHTML = '';
        playersData.forEach((player, index) => {
            const card = document.createElement('div');
            card.className = 'player-card';
            card.innerHTML = `
                <img src="${player.photo}" alt="${player.name}">
                <p>${player.name}</p>
            `;
            card.addEventListener('click', () => handleEditPlayer(index));
            playerGrid.appendChild(card);
        });
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
    };
    
    // 編輯指定玩家
    const handleEditPlayer = (index) => {
        editingPlayerIndex = index;
        const player = playersData[index];
        showPage('registration');
        startCamera();
        playerTitle.textContent = `正在重新登記：${player.name}`;
        playerNameInput.value = player.name;
        resetCaptureUI();
    };

    // 下載所有照片
    const handleDownloadAll = () => {
        if (playersData.length === 0) {
            alert("沒有任何玩家記錄可供下載。");
            return;
        }
        const zip = new JSZip();
        playersData.forEach(player => {
            const imageData = player.photo.split(',')[1];
            zip.file(`${player.name}.png`, imageData, { base64: true });
        });
        zip.generateAsync({ type: 'blob' }).then(content => {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            link.download = '心寒片場_玩家照片.zip';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    };
    
    // 重設所有流程
    const resetAll = () => {
        if (confirm("確定要清除所有玩家記錄並重新開始嗎？")) {
            playersData = [];
            currentPlayerIndex = 0;
            editingPlayerIndex = -1;
            playerNameInput.value = '';
            showPage('welcome');
        }
    };

    // --- 事件監聽器綁定 ---
    startButton.addEventListener('click', () => {
        showPage('registration');
        startCamera();
        updatePlayerTitle();
    });
    captureButton.addEventListener('click', handleCapture);
    retakeButton.addEventListener('click', resetCaptureUI);
    confirmButton.addEventListener('click', handleConfirm);
    finishEarlyButton.addEventListener('click', () => {
        if (playersData.length > 0 || playerNameInput.value) {
           if(confirm("當前玩家的記錄將不會被儲存。確定要結束登記嗎？")) {
                renderStaffPage();
                showPage('staffOverview');
           }
        } else {
            renderStaffPage();
            showPage('staffOverview');
        }
    });
    downloadAllButton.addEventListener('click', handleDownloadAll);
    resetAllButton.addEventListener('click', resetAll);

    // --- 初始啟動 ---
    showPage('welcome');
});