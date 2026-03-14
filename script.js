const video = document.getElementById('webcam');
const canvas = document.getElementById('canvas');
const countElement = document.getElementById('count');
const statusText = document.getElementById('status');
const gaugeFill = document.getElementById('gaugeFill');
const stockBadge = document.getElementById('stockBadge');
const setupOverlay = document.getElementById('setupOverlay');
const controls = document.getElementById('controls');
const ctx = canvas.getContext('2d');

let model;
let peer;

async function startMode(mode) {
    const id = document.getElementById('roomId').value;
    if (!id) return alert("Please enter a Room ID");
    setupOverlay.classList.add('hidden');
    if (mode === 'dashboard') initDashboard(id);
    else initCamera(id);
}

async function initDashboard(roomId) {
    statusText.innerText = "LOADING AI...";
    model = await cocoSsd.load();
    peer = new Peer('tablet-' + roomId);
    statusText.innerText = "WAITING FOR PHONE...";
    controls.style.opacity = "1";
    controls.style.pointerEvents = "all";
    document.getElementById('scanner').classList.remove('hidden');

    peer.on('call', (call) => {
        call.answer();
        call.on('stream', (stream) => {
            video.srcObject = stream;
            statusText.innerText = "CONNECTED";
            detectFrame();
        });
    });
}

async function initCamera(roomId) {
    statusText.innerText = "STARTING CAMERA...";
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    video.srcObject = stream;
    peer = new Peer('camera-' + roomId);
    peer.on('open', () => {
        statusText.innerText = "LINKING...";
        peer.call('tablet-' + roomId, stream);
    });
}

async function detectFrame() {
    if (video.readyState === 4 && model) {
        const predictions = await model.detect(video);
        countElement.innerText = predictions.length;
        updateUI(predictions);
    }
    requestAnimationFrame(detectFrame);
}

function updateUI(predictions) {
    const count = predictions.length;
    const max = parseInt(document.getElementById('maxStock').value);
    const low = parseInt(document.getElementById('lowStock').value);
    const percent = Math.min((count / max) * 100, 100);
    gaugeFill.style.width = `${percent}%`;

    if (count <= low) {
        stockBadge.innerText = "LOW STOCK";
        stockBadge.className = "px-3 py-1 rounded-full text-[10px] font-bold status-critical";
    } else if (count >= max) {
        stockBadge.innerText = "FULL";
        stockBadge.className = "px-3 py-1 rounded-full text-[10px] font-bold status-good";
    } else {
        stockBadge.innerText = "NORMAL";
        stockBadge.className = "px-3 py-1 rounded-full text-[10px] font-bold bg-purple-500";
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    predictions.forEach(p => {
        ctx.strokeStyle = "#a855f7";
        ctx.lineWidth = 4;
        ctx.strokeRect(...p.bbox);
        ctx.fillStyle = "#a855f7";
        ctx.fillText(p.class.toUpperCase(), p.bbox[0], p.bbox[1] - 5);
    });
}