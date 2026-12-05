export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#304436', paper: '#f6f7f1', ritual: '#a43d32', canada: '#d80621' },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'PingFang SC', 'Microsoft YaHei', 'sans-serif'],
        serif: ['Songti SC', 'STSong', 'serif'],
      },
      keyframes: { equalize: { from: { height: '3px' }, to: { height: '13px' } } },
      animation: { equalize: 'equalize .9s ease-in-out infinite alternate' },
    },
  },
};
