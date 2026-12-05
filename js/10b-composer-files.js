// ============================================================
// 10b. COMPOSER — файлы: загрузка и превью вложений
// ============================================================

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_FILE_CHARS  = 100000;

/* ────────────────────────────────────────────
   ПРЕВЬЮ ВЛОЖЕНИЙ
   ──────────────────────────────────────────── */
function renderAttachPreview(){
  const preview = document.getElementById('attachPreview');
  if(!preview) return;
  preview.innerHTML = '';
  if(!pendingFiles.length){ preview.classList.remove('show'); return; }
  preview.classList.add('show');

  pendingFiles.forEach((f) => {
    const chip = document.createElement('div');
    chip.className = 'attach-chip';

    if(f.dataUrl && f.mime && f.mime.startsWith('image/')){
      const img = document.createElement('img');
      img.src = f.dataUrl;
      img.onclick = () => openPreview(f.name || 'image', `<img src="${f.dataUrl}" style="max-width:100%">`);
      chip.appendChild(img);
    } else {
      const icon = document.createElement('span');
      icon.className = 'attach-chip-icon';
      icon.textContent = '📄';
      chip.appendChild(icon);
    }

    const name = document.createElement('span');
    name.className = 'attach-chip-name';
    name.textContent = f.name || 'файл';
    chip.appendChild(name);

    const rm = document.createElement('button');
    rm.className = 'attach-chip-rm';
    rm.type = 'button';
    rm.textContent = '×';
    rm.onclick = (e) => {
      e.stopPropagation();
      const idx = pendingFiles.indexOf(f);
      if(idx >= 0) pendingFiles.splice(idx, 1);
      renderAttachPreview();
      updateSendBtn();
    };
    chip.appendChild(rm);

    preview.appendChild(chip);
  });
}

/* ────────────────────────────────────────────
   ЗАГРУЗКА ФАЙЛОВ
   ──────────────────────────────────────────── */
function handleFiles(fileList){
  const files = Array.from(fileList || []);
  files.forEach(file => {
    if(pendingFiles.length >= 10) return;

    const isImage = file.type && file.type.startsWith('image/');

    if(isImage){
      if(file.size > MAX_IMAGE_BYTES){
        alert(`Картинка ${file.name} слишком большая (макс. 5 МБ)`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        pendingFiles.push({
          name: file.name,
          mime: file.type,
          size: file.size,
          dataUrl: reader.result,
          text: null
        });
        renderAttachPreview();
        updateSendBtn();
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        let txt = reader.result || '';
        let truncated = false;
        if(txt.length > MAX_FILE_CHARS){
          txt = txt.slice(0, MAX_FILE_CHARS);
          truncated = true;
        }
        pendingFiles.push({
          name: file.name,
          mime: file.type || 'text/plain',
          size: file.size,
          dataUrl: null,
          text: txt,
          truncated
        });
        renderAttachPreview();
        updateSendBtn();
      };
      if(file.size > 1024 * 1024 * 5){
        console.warn(`Файл ${file.name} большой (${(file.size/1024/1024).toFixed(1)} МБ) — читаю первые ${MAX_FILE_CHARS} символов`);
      }
      reader.readAsText(file);
    }
  });
}

console.log('[10b-composer-files] ok');