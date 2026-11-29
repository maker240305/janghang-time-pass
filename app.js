import qrcode from './assets/qrcode.mjs';

const stops = {
  rails: {
    name: '장항도시탐험역', stamp: '철길', symbol: '線',
    intro: '장항도시탐험역은 옛 장항역을 활용한 공간이에요. 철길이 남긴 흔적을 떠올려 보세요.',
    photoPrompt: '옛 역의 간판이나 철길을 한 장에 담아보세요.',
  },
  rice: {
    name: '장항미곡창고', stamp: '쌀', symbol: '米',
    intro: '미곡은 쌀을 뜻해요. 옛 미곡창고는 장항이 쌀을 보관하고 운반하던 시절을 보여줍니다.',
    photoPrompt: '창고의 외관이나 오래된 건물의 흔적을 찍어보세요.',
  },
  alley: {
    name: '6080 맛나로', stamp: '골목', symbol: '巷',
    intro: '맛나로 골목을 둘러보고 오래 기억하고 싶은 풍경 하나를 골라보세요.',
    photoPrompt: '눈에 띄는 간판이나 마음에 든 골목 풍경을 찍어보세요.',
  },
  sea: {
    name: '씨큐리움', stamp: '바다', symbol: '海',
    intro: '해양생물 전시에서 가장 기억에 남는 장면을 골라보세요.',
    photoPrompt: '기억에 남는 전시물이나 씨큐리움 외관을 찍어보세요.',
  },
  mosi: {
    name: '한산모시관', stamp: '모시', symbol: '織',
    intro: '한산모시관에서는 모시가 만들어지는 전통 직조 문화를 만날 수 있어요.',
    photoPrompt: '직조 도구나 모시의 무늬를 한 장에 담아보세요.',
  },
  brew: {
    name: '한산소곡주갤러리', stamp: '누룩', symbol: '麴',
    intro: '한산소곡주를 빚는 이야기를 살펴보세요. 누룩은 쌀과 함께 빚을 때 쓰이는 재료예요.',
    photoPrompt: '전시된 술병이나 체험 도구를 한 장에 담아보세요.',
  },
  pines: {
    name: '송림·스카이워크', stamp: '솔숲', symbol: '松',
    intro: '해안 산책길의 솔숲과 바다를 한눈에 떠올려 보세요.',
    photoPrompt: '솔숲이나 전망대에서 본 바다를 찍어보세요.',
  },
  market: {
    name: '서천특화시장', stamp: '시장', symbol: '市',
    intro: '시장을 둘러보고 오늘 처음 알게 된 먹거리를 떠올려 보세요.',
    photoPrompt: '시장 입구나 눈에 띈 지역 먹거리를 찍어보세요.',
  },
  flower: {
    name: '맥문동 꽃 축제', stamp: '꽃', symbol: '✿',
    intro: '장항 맥문동 꽃 축제의 계절 미션입니다. 솔숲의 보랏빛 풍경을 떠올려 보세요.',
    photoPrompt: '보랏빛 꽃길이나 솔숲을 한 장에 담아보세요.',
  },
};

const routes = {
  1: { name: '철길과 골목', symbol: '線', light: '#e7eee3', dark: '#245b4a', stops: ['rails', 'rice', 'alley'] },
  2: { name: '바다와 한산의 전통', symbol: '海', light: '#e1eeee', dark: '#235b69', stops: ['sea', 'mosi', 'brew'] },
  3: { name: '솔숲과 시장', symbol: '松', light: '#f8ead3', dark: '#805424', stops: ['sea', 'pines', 'market'] },
};

const $ = (id) => document.getElementById(id);
const normalKey = 'janghang-pass-v1';
const demoKey = 'janghang-pass-demo-v1';
const params = new URLSearchParams(location.search);
const isDemo = params.get('demo') === 'rice' || params.get('demo') === '1';
const storageKey = isDemo ? demoKey : normalKey;
const storage = isDemo ? 'sessionStorage' : 'localStorage';
const baseUrl = new URL('./', location.href);
let state = { active: null, routes: {} };
let mission = null;
let recentPhoto = null;
let punchAnimation;
let shownRoute = null;

function readSaved() {
  try {
    const saved = JSON.parse(window[storage].getItem(storageKey));
    return saved?.routes && typeof saved.routes === 'object' ? saved : null;
  } catch {
    return null;
  }
}

state = readSaved() ?? state;

function save() {
  try {
    window[storage].setItem(storageKey, JSON.stringify(state));
  } catch {
    // Keep the in-memory pass for this visit.
  }
}

function ticket(routeId) {
  const route = routes[routeId];
  const existing = state.routes[routeId] ?? {};
  const savedCount = Number.isInteger(existing.count) ? existing.count : 0;
  return state.routes[routeId] = {
    count: Math.max(0, Math.min(savedCount, route.stops.length)),
    festival: routeId === '3' && Boolean(existing.festival),
    flower: routeId === '3' && Boolean(existing.flower),
    lastStop: route.stops.includes(existing.lastStop) || (routeId === '3' && existing.lastStop === 'flower')
      ? existing.lastStop
      : route.stops[Math.min(savedCount, route.stops.length) - 1],
    memory: typeof existing.memory === 'string' ? existing.memory.slice(0, 140) : '',
  };
}

function showNotice(message = '') {
  $('notice').textContent = message;
  $('notice').hidden = !message;
}

function showBoarding() {
  const options = Object.entries(routes).map(([id, route]) => {
    const count = ticket(id).count;
    const names = route.stops.map((stop) => stops[stop].stamp).join(' · ');
    return `<button type="button" class="route-choice" data-route="${id}" style="--route-light:${route.light};--route-dark:${route.dark}">
      <span class="route-icon" aria-hidden="true">${route.symbol}</span>
      <span><span class="route-code">루트 ${id}</span><strong>${route.name}</strong><span class="route-stamps">${names}</span></span>
      <span class="route-resume">${count ? `${count}/3 이어가기` : '선택'}</span>
    </button>`;
  });
  $('route-options').innerHTML = options.join('');
  $('boarding').hidden = false;
  $('journey').hidden = true;
  $('reset-pass').hidden = false;
  state.active = null;
  shownRoute = null;
  showNotice();
  save();
}

function showJourney(routeId, stamped = false) {
  const route = routes[routeId];
  const progress = ticket(routeId);
  const sameRoute = shownRoute === routeId;
  state.active = routeId;
  shownRoute = routeId;
  save();
  $('boarding').hidden = true;
  $('journey').hidden = false;
  $('reset-pass').hidden = true;
  $('route-kicker').textContent = `루트 ${routeId} · 장항 당일 여행`;
  $('route-name').textContent = route.name;
  $('pass-mode').textContent = isDemo ? '발표 시연 승차권' : '디지털 승차권';
  $('ticket-from').textContent = stops[route.stops[0]].name;
  $('ticket-to').textContent = stops[route.stops.at(-1)].name;
  $('stamp-count').textContent = progress.count;
  const punch = $('ticket-punch');
  punch.hidden = !progress.lastStop;
  $('stub-empty').hidden = Boolean(progress.lastStop);
  $('punch-stamp').textContent = progress.lastStop ? stops[progress.lastStop].stamp : '';
  punchAnimation?.cancel();
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (stamped && motion && punch.animate) {
    punchAnimation = punch.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(1.55) rotate(-26deg)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(.94) rotate(-13deg)', offset: .58 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1) rotate(-13deg)' },
    ], { duration: 440, easing: 'cubic-bezier(.2,.7,.25,1)' });
  }
  const axis = $('track-axis');
  axis.classList.toggle('after-punch', stamped);
  axis.style.setProperty('--progress', `${progress.count / route.stops.length * 100}%`);
  const photo = recentPhoto?.routeId === routeId && recentPhoto.stopId === progress.lastStop ? recentPhoto : null;
  $('last-photo').hidden = !photo;
  if (photo) {
    $('last-photo-image').src = photo.preview;
    $('last-photo-caption').textContent = `${stops[photo.stopId].name} · 검표 사진`;
  } else {
    $('last-photo-image').removeAttribute('src');
  }

  const labels = ['출발', ...route.stops.map((stop) => stops[stop].stamp)];
  $('rail-stops').innerHTML = labels.map((label, index) => {
    const done = index <= progress.count ? ' class="done"' : '';
    const current = index === progress.count ? ' aria-current="step"' : '';
    return `<li${done}${current}>${label}</li>`;
  }).join('');

  $('stop-list').innerHTML = route.stops.map((stop, index) => stopRow(stop, progress.count > index,
    progress.count === index, `정류장 ${index + 1}`)).join('');
  const festival = $('festival');
  festival.hidden = routeId !== '3';
  if (routeId === '3') {
    festival.innerHTML = progress.festival
      ? stopRow('flower', progress.flower, !progress.flower, '시즌 보너스')
      : '<p>✿ 맥문동 꽃 도장은 축제 시즌 QR로 열 수 있어요.</p>';
  }

  const arrived = progress.count === route.stops.length;
  $('arrival').hidden = !arrived;
  if (arrived) {
    $('arrival-stamps').innerHTML = [...route.stops, ...(progress.flower ? ['flower'] : [])]
      .map((stop) => `<span>${stops[stop].stamp}</span>`).join('');
    if (!sameRoute || $('memory-text').value === '') $('memory-text').value = progress.memory;
    showMemory(progress.memory);
  }
}

function stopRow(stopId, collected, ready, label) {
  const stop = stops[stopId];
  const action = ready
    ? `<button class="mission-button" type="button" data-stop="${stopId}">사진 미션</button>`
    : `<span class="stop-status">${collected ? '검표 완료' : '이전 역부터'}</span>`;
  return `<div class="stop-row${collected ? ' collected' : ''}">
    <span class="stop-icon" aria-hidden="true">${collected ? stop.stamp : stop.symbol}</span>
    <span class="stop-name"><strong>${stop.name}</strong><span>${label}</span></span>${action}</div>`;
}

function showMemory(memory) {
  $('memory-saved').hidden = !memory;
  $('memory-saved').textContent = memory ? `승차권에 남긴 기록 · ${memory}` : '';
}

function openMission(stopId) {
  const routeId = state.active;
  if (!routes[routeId] || !Object.hasOwn(stops, stopId)) return;
  const route = routes[routeId];
  const pass = ticket(routeId);
  const index = route.stops.indexOf(stopId);
  if (stopId === 'flower') {
    if (routeId !== '3' || !pass.festival) return;
    if (pass.flower) return showNotice('맥문동 꽃 도장을 이미 받았어요.');
  } else {
    if (index < 0) return showNotice('이 정류장은 선택한 코스에 없어요.');
    if (index < pass.count) return showNotice('이미 찍은 도장이에요.');
    if (index > pass.count) return showNotice(`먼저 ${stops[route.stops[pass.count]].name} 미션을 완료하세요.`);
  }
  releaseCamera();
  const stop = stops[stopId];
  mission = { routeId, stopId, stream: null, busy: false };
  $('mission-title').textContent = stop.name;
  $('mission-kicker').textContent = `${stop.stamp} 도장 · ${stopId === 'flower' ? '시즌 미션' : `정류장 ${index + 1}`}`;
  $('mission-intro').textContent = stop.intro;
  $('photo-prompt').textContent = isDemo && stopId === 'rice'
    ? '시연에서는 책상 위 물건이나 눈앞의 풍경을 한 장 찍어보세요.'
    : stop.photoPrompt;
  $('camera-placeholder').hidden = false;
  $('camera-preview').hidden = true;
  $('start-camera').hidden = !navigator.mediaDevices?.getUserMedia;
  $('start-camera').disabled = false;
  $('start-camera').textContent = '카메라 켜기';
  $('take-photo').hidden = true;
  $('take-photo').disabled = true;
  $('device-camera').disabled = false;
  $('photo-file').value = '';
  cameraMessage();
  showNotice();
  $('mission-dialog').showModal();
}

function cameraMessage(message = '') {
  $('mission-feedback').textContent = message;
  $('mission-feedback').hidden = !message;
}

function releaseCamera() {
  if (!mission) return;
  mission.stream?.getTracks().forEach((track) => track.stop());
  $('camera-preview').srcObject = null;
  mission = null;
}

$('mission-dialog').addEventListener('close', () => {
  if (!$('mission-dialog').open) releaseCamera();
});
window.addEventListener('pagehide', () => {
  releaseCamera();
  if ($('mission-dialog').open) $('mission-dialog').close();
});

$('start-camera').addEventListener('click', async () => {
  const current = mission;
  if (!current || current.busy || current.stream) return;
  const button = $('start-camera');
  const video = $('camera-preview');
  cameraMessage();
  button.disabled = true;
  button.textContent = '카메라 여는 중…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } }, audio: false,
    });
    if (mission !== current || current.busy || !$('mission-dialog').open) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    current.stream = stream;
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    if (mission !== current) return;
    $('camera-placeholder').hidden = true;
    button.hidden = true;
    $('take-photo').hidden = false;
    $('take-photo').disabled = false;
    $('take-photo').focus();
  } catch {
    if (mission !== current) return;
    current.stream?.getTracks().forEach((track) => track.stop());
    current.stream = null;
    video.srcObject = null;
    video.hidden = true;
    cameraMessage('카메라를 열지 못했어요. 기기 카메라로 촬영을 이용해 보세요.');
  } finally {
    if (mission === current) {
      button.disabled = false;
      button.textContent = '카메라 켜기';
    }
  }
});

function makePreview(source, width, height) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 480 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', .82);
}

function finishPhoto(current, preview) {
  if (mission !== current || !$('mission-dialog').open) return;
  const { routeId, stopId } = current;
  const saved = readSaved();
  if (saved) state.routes = saved.routes;
  const route = routes[routeId];
  const pass = ticket(routeId);
  const bonus = stopId === 'flower';
  const valid = bonus ? pass.festival && !pass.flower : route.stops[pass.count] === stopId;
  $('mission-dialog').close();
  releaseCamera();
  if (!valid) {
    showJourney(routeId);
    showNotice('이 승차권의 최신 검표 기록을 불러왔어요.');
    return;
  }
  if (bonus) {
    pass.flower = true;
  } else {
    pass.count += 1;
  }
  pass.lastStop = stopId;
  recentPhoto = { routeId, stopId, preview };
  showJourney(routeId, true);
  const stamp = stops[stopId].stamp;
  showNotice(!bonus && pass.count === route.stops.length
    ? `${stamp} 도장 검표 완료. 장항에 도착했어요!`
    : `${stamp} 도장이 승차권에 찍혔어요.`);
  if ($('pass').getBoundingClientRect().top < 0) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('pass').scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
  }
  $('choose-route').focus({ preventScroll: true });
}

$('take-photo').addEventListener('click', () => {
  const current = mission;
  const video = $('camera-preview');
  if (!current || current.busy) return;
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) {
    cameraMessage('카메라가 준비되면 사진을 찍어주세요.');
    return;
  }
  try {
    finishPhoto(current, makePreview(video, video.videoWidth, video.videoHeight));
  } catch {
    cameraMessage('사진을 찍지 못했어요. 한 번 더 찍어보세요.');
  }
});

$('device-camera').addEventListener('click', () => $('photo-file').click());
$('photo-file').addEventListener('change', async (event) => {
  const current = mission;
  const input = event.currentTarget;
  const file = input.files[0];
  input.value = '';
  if (!current || current.busy || !file) return;
  if (file.type && !file.type.startsWith('image/')) {
    cameraMessage('사진 파일을 선택해 주세요.');
    return;
  }
  current.busy = true;
  const primary = current.stream ? $('take-photo') : $('start-camera');
  primary.disabled = true;
  $('device-camera').disabled = true;
  cameraMessage('사진을 준비하고 있어요.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    if (mission === current) {
      finishPhoto(current, makePreview(image, image.naturalWidth, image.naturalHeight));
    }
  } catch {
    if (mission === current) cameraMessage('사진을 열 수 없어요. 다시 찍거나 다른 사진을 선택해 주세요.');
  } finally {
    URL.revokeObjectURL(url);
    if (mission === current) {
      current.busy = false;
      primary.disabled = false;
      $('device-camera').disabled = false;
    }
  }
});

$('route-options').addEventListener('click', (event) => {
  const id = event.target.closest('[data-route]')?.dataset.route;
  if (!id) return;
  showNotice();
  showJourney(id);
  window.scrollTo(0, 0);
  $('choose-route').focus({ preventScroll: true });
});
function returnToBoarding() {
  if (isDemo) {
    location.assign(new URL('?show=home', baseUrl));
    return;
  }
  history.replaceState(null, '', baseUrl);
  showBoarding();
  window.scrollTo(0, 0);
  $('route-options').querySelector('button').focus({ preventScroll: true });
}

$('choose-route').addEventListener('click', returnToBoarding);
document.querySelector('.logo').addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  returnToBoarding();
});
$('stop-panel').addEventListener('click', (event) => {
  const stop = event.target.closest('[data-stop]')?.dataset.stop;
  if (stop) openMission(stop);
});
$('memory-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!state.active || ticket(state.active).count !== 3) return;
  ticket(state.active).memory = $('memory-text').value.trim();
  const memory = state.routes[state.active].memory;
  $('memory-text').value = memory;
  save();
  showMemory(memory);
});
$('reset-pass').addEventListener('click', () => $('reset-dialog').showModal());
$('confirm-reset').addEventListener('click', () => {
  for (const [area, key] of [['localStorage', normalKey], ['sessionStorage', demoKey]]) {
    try {
      window[area].removeItem(key);
    } catch {
      // The current in-memory trip can still be reset.
    }
  }
  state = { active: null, routes: {} };
  recentPhoto = null;
  $('last-photo-image').removeAttribute('src');
  $('share-photo').removeAttribute('src');
  $('memory-text').value = '';
  showMemory('');
  $('reset-dialog').close();
  returnToBoarding();
});

$('show-share').addEventListener('click', () => {
  const routeId = state.active;
  const route = routes[routeId];
  if (!route) return;
  const pass = ticket(routeId);
  if (pass.count !== route.stops.length) return;

  const photo = recentPhoto?.routeId === routeId ? recentPhoto : null;
  const image = $('share-photo');
  image.src = photo ? photo.preview : './assets/janghang-line-train.webp';
  image.alt = photo ? '이번 여행의 검표 사진' : '장항선 새마을호';
  $('share-photo-label').textContent = photo ? stops[photo.stopId].name + ' 검표 사진' : '예시 사진 · 장항선 새마을호';
  $('share-route').textContent = route.name;
  $('share-stamps').textContent = [...route.stops, ...(pass.flower ? ['flower'] : [])]
    .map((stop) => stops[stop].stamp).join(' · ');
  $('share-feedback').hidden = true;
  $('share-dialog').showModal();
});

$('demo-send').addEventListener('click', () => {
  $('share-feedback').hidden = false;
  $('share-feedback').textContent = '보내기 화면을 시연했어요.';
});

document.querySelectorAll('[data-close]').forEach((button) => {
  button.addEventListener('click', () => $(button.dataset.close).close());
});

function linkFor(target) {
  const url = new URL(baseUrl);
  for (const [name, value] of Object.entries(target.query ?? {})) url.searchParams.set(name, value);
  return url;
}

const qrTargets = [
  { id: 'demo', label: '발표 시연 · 쌀 도장', query: { demo: 'rice' }, description: '철길 도장 1개가 찍힌 패스에서 미곡창고 사진 검표를 시연할 수 있어요.' },
  { id: 'start', label: '여행 시작 · 코스 고르기', description: '휴대폰에서 세 가지 당일 여행 코스 중 하나를 고릅니다.' },
  ...Object.entries(routes).flatMap(([routeId, route]) => route.stops.map((stopId, index) => ({
    id: `${routeId}-${stopId}`,
    label: `루트 ${routeId} · ${stops[stopId].name}`,
    query: { route: routeId, stop: stopId },
    description: `루트 ${routeId}의 ${index + 1}번째 정류장 · ${stops[stopId].stamp} 도장`,
  }))),
  { id: 'festival', label: '시즌 시연 · 맥문동 꽃 도장', query: { route: '3', stop: 'flower' }, description: '루트 3의 시즌 보너스 미션을 엽니다.' },
];

for (const target of qrTargets) {
  $('qr-target').append(new Option(target.label, target.id));
}

function renderQr() {
  const target = qrTargets.find(({ id }) => id === $('qr-target').value);
  const url = linkFor(target);
  const code = qrcode(0, 'M');
  code.addData(url.href);
  code.make();
  const moduleSize = 8;
  const quiet = 4;
  const count = code.getModuleCount();
  const canvas = $('qr-image');
  canvas.width = canvas.height = (count + quiet * 2) * moduleSize;
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#0c2022';
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (code.isDark(row, column)) context.fillRect(
        (column + quiet) * moduleSize, (row + quiet) * moduleSize, moduleSize, moduleSize,
      );
    }
  }
  $('qr-description').textContent = target.description;
  $('qr-open').href = url.href;
  $('qr-download').href = canvas.toDataURL('image/png');
  $('qr-download').download = `janghang-qr-${target.id}.png`;
}

function showQr() {
  renderQr();
  $('qr-dialog').showModal();
}
$('show-qr').addEventListener('click', showQr);
$('qr-target').addEventListener('change', renderQr);

const requestedRoute = params.get('route');
const requestedStop = params.get('stop');
if (params.get('show') === 'home') {
  history.replaceState(null, '', baseUrl);
  showBoarding();
} else if (params.get('demo') === 'rice') {
  state = { active: '1', routes: { 1: { count: 1 } } };
  history.replaceState(null, '', new URL('?demo=1', baseUrl));
  showJourney('1');
  openMission('rice');
} else if (isDemo) {
  showJourney('1');
} else if (Object.hasOwn(routes, requestedRoute)) {
  if (requestedRoute === '3' && requestedStop === 'flower') ticket('3').festival = true;
  showJourney(requestedRoute);
  if (requestedStop) {
    history.replaceState(null, '', new URL(`?route=${requestedRoute}`, baseUrl));
    openMission(requestedStop);
  }
} else if (Object.hasOwn(routes, state.active)) {
  showJourney(state.active);
} else {
  showBoarding();
}
if (params.get('show') === 'qr' && !$('mission-dialog').open) showQr();
