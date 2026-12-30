/** So many pixels of the page are one of the map, as coarse as the letters. */
const PIXEL = 3;
const HEIGHTS = 15;
const INK = { line: [232, 220, 181, 46], thick: [232, 220, 181, 84] } as const;
/** Every so many lines there is a thick one. */
const THICK_EVERY = 5;

/** How high the land is there, from 0 to 1, over a page that is one unit high. */
function heightAt(x: number, y: number): number {
  const [bentX, bentY] = [x + 0.09 * Math.sin(y * 5.3 + 1.7), y + 0.08 * Math.sin(x * 4.1 + 0.4)];
  const hills = [
    Math.sin(bentX * 3.1 + 0.6) * Math.cos(bentY * 2.7 - 0.5),
    0.55 * Math.sin(bentX * 6.3 - bentY * 3.4 + 2.1),
    0.3 * Math.cos(bentX * 4.7 + bentY * 9.1),
    0.12 * Math.sin(bentX * 17.3 + 1.1) * Math.sin(bentY * 15.7),
  ];
  return 0.5 + hills.reduce((sum, hill) => sum + hill, 0) / 3.94;
}

/** Draws the lines of equal height of a land that nobody has ever been to, over the whole page. */
export function drawStaffMap(canvas: HTMLCanvasElement): void {
  const [width, height] = [Math.ceil(innerWidth / PIXEL), Math.ceil(innerHeight / PIXEL)];
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context === null) {
    return;
  }
  const image = context.createImageData(width, height);
  // One more than is drawn in each direction, as a line lies where the next pixel is on another step.
  const across = width + 1;
  const steps = Int16Array.from({ length: across * (height + 1) }, (_, index) => {
    return Math.floor(heightAt((index % across) / height, Math.floor(index / across) / height) * HEIGHTS);
  });
  for (let index = 0; index < width * height; index += 1) {
    const at = index + Math.floor(index / width);
    const [here = 0, right = 0, below = 0] = [steps[at], steps[at + 1], steps[at + across]];
    if (here !== right || here !== below) {
      const isThick = Math.max(here, right, below) % THICK_EVERY === 0;
      image.data.set(isThick ? INK.thick : INK.line, index * 4);
    }
  }
  context.putImageData(image, 0, 0);
}
