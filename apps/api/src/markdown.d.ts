// Markdown imported `with { type: 'text' }` is bundled as a string, so seed content ships inside the code.
declare module '*.md' {
  const text: string;
  export default text;
}
