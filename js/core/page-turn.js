// Clip the visible paper at the perpendicular bisector of the dragged corner.
// The reverse is the facing page reflected across that crease.
function clipPolygon(points, normal, offset) {
  const clipped = [];
  points.forEach((point, index) => {
    const previous = points.at(index - 1);
    const distance = normal[0] * point[0] + normal[1] * point[1] - offset;
    const previousDistance = normal[0] * previous[0] + normal[1] * previous[1] - offset;
    if ((distance > 0) !== (previousDistance > 0)) {
      const ratio = previousDistance / (previousDistance - distance);
      clipped.push(previous.map((value, axis) => value + ratio * (point[axis] - value)));
    }
    if (distance <= 0) clipped.push(point);
  });
  return clipped;
}

const rectangle = (left, right, height) => [[left, 0], [right, 0], [right, height], [left, height]];
const polygon = points => points.length >= 3
  ? `polygon(${points.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(',')})`
  : 'polygon(0 0, 0 0, 0 0)';

function layer(className, child) {
  const element = document.createElement('div');
  element.className = className;
  if (child) element.append(child);
  return element;
}

export function createPageTurn(stage) {
  let sheet;
  let frame = 0;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    sheet = null;
    stage.hidden = true;
    stage.replaceChildren();
    stage.parentElement.classList.remove('is-turning');
  }

  function begin({ outgoing, incoming, opening, closing, direction, single, top }) {
    clear();
    const { width, height } = stage.parentElement.getBoundingClientRect();
    const front = layer('turn-front', outgoing);
    const reversePage = single && !opening && !closing ? outgoing : incoming;
    const reverseContent = layer(
      `turn-reverse-content${single && !closing ? ' is-single' : ''}`,
      reversePage.cloneNode(true)
    );
    const reverse = layer('turn-reverse', reverseContent);
    if (closing) reverse.classList.add('has-cover');
    const reverseLight = layer('turn-light');
    const shadowLight = layer('turn-light');
    const shadow = layer('turn-shadow', shadowLight);
    reverse.append(reverseLight);
    const scene = layer('turn-scene');
    const reveal = layer('turn-reveal', incoming);
    scene.append(reveal, shadow, front, reverse);
    stage.append(scene);

    // On desktop, the closed book is centered and the open spine sits at mid-screen.
    const center = cover => single || !cover ? 0 : width * (cover === 'front' ? -.25 : .25);
    if (opening && !single) {
      const exposed = opening === 'front' ? rectangle(width / 2, width, height) : rectangle(0, width / 2, height);
      reveal.style.clipPath = shadow.style.clipPath = polygon(exposed);
    }
    sheet = {
      width, height, scene, front, reverse, reverseContent, reverseLight, shadowLight,
      direction, leafWidth: single ? width : width / 2, top,
      startShift: center(opening), endShift: center(closing)
    };
    draw(.1, height * .58);
    stage.parentElement.classList.add('is-turning');
    stage.hidden = false;
  }

  function draw(distance, lift) {
    if (!sheet) return;
    const { width, height, scene, front, reverse, reverseContent, reverseLight, shadowLight, direction, leafWidth, top, startShift, endShift } = sheet;
    const pull = Math.max(.1, Math.min(2 * leafWidth, distance));
    const progress = pull / (2 * leafWidth);
    scene.style.transform = `translateX(${startShift + (endShift - startShift) * progress}px)`;
    const cornerX = direction > 0 ? width : 0;
    const cornerY = top ? 0 : height;
    const inward = Math.max(0, Math.min(height * .55, pull * 1.15, lift)) * (1 - pull / (2 * leafWidth));
    const vector = [direction * pull, (top ? -1 : 1) * inward];
    const length = Math.hypot(...vector);
    const [nx, ny] = vector.map(value => value / length);
    const creaseX = cornerX - vector[0] / 2;
    const creaseY = cornerY - vector[1] / 2;
    const offset = nx * creaseX + ny * creaseY;
    const book = rectangle(0, width, height);
    const leaf = direction > 0 ? rectangle(width - leafWidth, width, height) : rectangle(0, leafWidth, height);
    const folded = clipPolygon(leaf, [-nx, -ny], -offset);
    front.style.clipPath = polygon(clipPolygon(book, [nx, ny], offset));
    reverse.style.clipPath = polygon(folded.map(([x, y]) => {
      const depth = 2 * (nx * x + ny * y - offset);
      return [x - depth * nx, y - depth * ny];
    }));

    const xx = 1 - 2 * nx * nx;
    const xy = -2 * nx * ny;
    const yy = 1 - 2 * ny * ny;
    reverseContent.style.transform = `matrix(${-xx},${-xy},${xy},${yy},${xx * width + 2 * offset * nx},${xy * width + 2 * offset * ny})`;
    const lighting = `matrix(${nx},${ny},${-ny},${nx},${creaseX},${creaseY})`;
    const intensity = Math.min(1, pull / 30, (2 * leafWidth - pull) / 80);
    for (const light of [reverseLight, shadowLight]) {
      light.style.transform = lighting;
      light.style.opacity = intensity;
    }
    sheet.distance = pull;
    sheet.lift = lift;
  }

  function drag(distance, lift) {
    if (!sheet) return;
    cancelAnimationFrame(frame);
    const screenToPage = 1 - (sheet.endShift - sheet.startShift) * sheet.direction / (2 * sheet.leafWidth);
    frame = requestAnimationFrame(() => draw(distance / screenToPage, lift));
  }

  function finish(advance, { duration, continuous = false, onComplete } = {}) {
    if (!sheet) return;
    cancelAnimationFrame(frame);
    const from = sheet.distance || .1;
    const target = advance ? sheet.leafWidth * 2 : 0;
    const lift = sheet.lift ?? sheet.height * .58;
    const travelTime = duration ?? Math.max(115, 370 * Math.sqrt(Math.abs(target - from) / (sheet.leafWidth * 2)));
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / travelTime);
      const eased = continuous ? progress : 1 - (1 - progress) ** 3;
      draw(from + (target - from) * eased, lift);
      if (progress === 1) {
        clear();
        onComplete?.();
      } else {
        frame = requestAnimationFrame(tick);
      }
    }
    frame = requestAnimationFrame(tick);
  }

  return { begin, drag, finish, clear };
}
