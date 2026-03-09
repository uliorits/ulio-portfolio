/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#edf3ee',
        ink: '#12221a',
        moss: '#39d37e',
        leaf: '#62e9a2',
        mint: '#dce8df',
        pine: '#496154',
        card: '#fbfdfb',
        line: '#c7d8cd',
        fog: '#f4f8f5'
      },
      boxShadow: {
        panel: '0 18px 45px rgba(23, 45, 33, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.65)',
        glow: '0 0 0 1px rgba(81, 191, 132, 0.2), 0 12px 28px rgba(31, 151, 92, 0.24)'
      }
    }
  },
  plugins: []
};
