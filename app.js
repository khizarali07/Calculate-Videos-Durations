const input = document.querySelector('#folder-input');
const totalTime = document.querySelector('#total-time');
const totalCaption = document.querySelector('#total-caption');
const videoCount = document.querySelector('#video-count');
const scanCount = document.querySelector('#scan-count');
const scanCaption = document.querySelector('#scan-caption');
const folderName = document.querySelector('#folder-name');
const list = document.querySelector('#video-list');
const empty = document.querySelector('#empty-state');
const note = document.querySelector('#unsupported-note');
const clearButton = document.querySelector('#clear-button');
const extensions = new Set(['mp4','mov','m4v','webm','mkv','avi','wmv','flv','3gp','mpeg','mpg','ogv','ts']);
let scanNumber = 0;

const durationText = seconds => {
  if (!Number.isFinite(seconds)) return '—';
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 3600)).padStart(2,'0')}:${String(Math.floor(s % 3600 / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`;
};
const humanSize = bytes => bytes < 1024 ** 3 ? `${(bytes / 1024 ** 2).toFixed(1)} MB` : `${(bytes / 1024 ** 3).toFixed(2)} GB`;
const getVideoDuration = file => new Promise(resolve => {
  const video = document.createElement('video');
  const url = URL.createObjectURL(file);
  const finish = duration => { URL.revokeObjectURL(url); video.removeAttribute('src'); video.load(); resolve(duration); };
  video.preload = 'metadata';
  video.onloadedmetadata = () => finish(video.duration);
  video.onerror = () => finish(null);
  video.src = url;
});
function makeRow(file, relative) {
  const row = document.createElement('article'); row.className = 'video-row';
  const icon = document.createElement('div'); icon.className = 'video-icon'; icon.textContent = '▶';
  const info = document.createElement('div');
  const name = document.createElement('div'); name.className = 'video-name'; name.textContent = file.name;
  const path = document.createElement('div'); path.className = 'video-path'; path.textContent = `${relative} · ${humanSize(file.size)}`;
  const duration = document.createElement('div'); duration.className = 'video-duration'; duration.textContent = 'Reading…';
  info.append(name, path); row.append(icon, info, duration); list.append(row);
  return duration;
}
async function runQueue(files, generation) {
  let next = 0, completed = 0, seconds = 0, unsupported = 0;
  const workers = Array.from({length: Math.min(4, files.length)}, async () => {
    while (next < files.length && generation === scanNumber) {
      const item = files[next++];
      const duration = await getVideoDuration(item.file);
      if (generation !== scanNumber) return;
      completed++;
      if (Number.isFinite(duration)) { seconds += duration; item.result.textContent = durationText(duration); }
      else { unsupported++; item.result.textContent = 'Not readable'; item.result.classList.add('error'); }
      scanCount.textContent = `${completed} / ${files.length}`;
      scanCaption.textContent = completed === files.length ? 'Scan complete' : 'Reading video metadata…';
      totalTime.textContent = durationText(seconds);
      totalCaption.textContent = `${completed - unsupported} durations added`;
    }
  });
  await Promise.all(workers);
  if (generation === scanNumber && unsupported) {
    note.hidden = false;
    note.textContent = `${unsupported} file${unsupported===1?' was':'s were'} unreadable by this browser. Those durations could not be included; try MP4 or WebM files, or open the page in a browser with support for that video codec.`;
  }
}
input.addEventListener('change', async () => {
  const generation = ++scanNumber;
  const chosen = Array.from(input.files || []);
  list.replaceChildren(); note.hidden = true; note.textContent = '';
  const videos = chosen.filter(file => extensions.has(file.name.split('.').pop().toLowerCase()));
  const root = chosen[0]?.webkitRelativePath?.split('/')[0] || 'Selected folder';
  folderName.textContent = chosen.length ? root : 'No folder selected';
  videoCount.textContent = String(videos.length); scanCount.textContent = `0 / ${videos.length}`;
  scanCaption.textContent = videos.length ? 'Scanning all nested folders' : 'No video files found';
  totalTime.textContent = '00:00:00'; totalCaption.textContent = chosen.length ? 'Calculating durations…' : 'Choose a folder to get started';
  clearButton.hidden = chosen.length === 0; empty.hidden = videos.length > 0;
  if (!videos.length) return;
  const items = videos.map(file => ({file, result: makeRow(file, file.webkitRelativePath || file.name)}));
  await runQueue(items, generation);
});
clearButton.addEventListener('click', () => { scanNumber++; input.value = ''; list.replaceChildren(); note.hidden = true; empty.hidden = false; clearButton.hidden = true; folderName.textContent = 'No folder selected'; totalTime.textContent = '00:00:00'; totalCaption.textContent = 'Choose a folder to get started'; videoCount.textContent = '0'; scanCount.textContent = '0 / 0'; scanCaption.textContent = 'Ready when you are'; });
