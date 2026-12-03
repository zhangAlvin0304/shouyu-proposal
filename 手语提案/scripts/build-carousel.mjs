import { build } from 'esbuild';

await build({
  entryPoints: ['src/presentation-effects.jsx'],
  bundle: true,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  outfile: 'assets/presentation-effects.js',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline',
});
console.log('Built the local React Bits presentation components.');
await build({
  entryPoints: ['src/section-transition-entry.js'], bundle: true, minify: true,
  format: 'iife', outfile: 'assets/section-transitions.js',
});
console.log('Built the independent chapter transition controller.');
