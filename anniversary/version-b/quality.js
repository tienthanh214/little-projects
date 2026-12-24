const levels = {
  High: { ratio: 2, pixels: 5500000, plants: 1, dust: 1 },
  Balanced: { ratio: 1.45, pixels: 2400000, plants: 0.69, dust: 0.64 },
  Low: { ratio: 1, pixels: 1200000, plants: 0.46, dust: 0.36 },
};

export function quality(renderer, meadow, air, finish, effects) {
  const menu = document.querySelector('#quality');
  const mobile = matchMedia('(pointer:coarse)').matches;
  const limited = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
  const initial = mobile && limited ? 'Low' : mobile || limited ? 'Balanced' : 'High';
  let level = initial,
    elapsed = 0,
    frames = 0,
    slow = 0;

  function resize() {
    const preset = levels[level];
    const cap = Math.sqrt(preset.pixels / (innerWidth * innerHeight));
    renderer.setPixelRatio(Math.min(devicePixelRatio, preset.ratio, cap));
    renderer.setSize(innerWidth, innerHeight, false);
    finish.resize(level);
    meadow.density(preset.plants);
    air.density(preset.dust);
    effects.density(preset.dust);
    menu.parentElement.title = 'Graphics quality · ' + level;
    elapsed = frames = slow = 0;
  }
  menu.onchange = () => {
    level = menu.value === 'Auto' ? initial : menu.value;
    menu.parentElement.querySelector('span').textContent = menu.value;
    resize();
  };
  function sample(dt) {
    if (menu.value !== 'Auto' || level === 'Low' || dt > 0.5 || dt <= 0) return;
    elapsed += dt;
    frames++;
    if (elapsed < 3) return;
    slow = elapsed / frames > 0.029 ? slow + 1 : 0;
    if (slow >= 2) {
      level = level === 'High' ? 'Balanced' : 'Low';
      resize();
    }
    elapsed = frames = 0;
  }
  return { resize, sample };
}
