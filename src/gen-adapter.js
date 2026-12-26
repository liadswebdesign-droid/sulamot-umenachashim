// The only door to src/gen/ (another workshop): the generator and the component that draws its figures.
// Missing files are fine: the game then runs on the written riddles alone.
const index = import.meta.glob('./gen/index.js');
const figure = import.meta.glob('./gen/Figure.jsx');
const first = (g) => { const load = Object.values(g)[0]; return load ? load() : Promise.resolve(null); };

export async function loadGenerator() {
  const [g, f] = await Promise.all([first(index), first(figure)]);
  const Figure = f && (f.Figure || f.default);
  if (!g || !Figure) return null;
  return { codes: { shapes: g.SHAPE_CODES, series: g.NUMBER_CODES }, generate: g.generate, Figure };
}
