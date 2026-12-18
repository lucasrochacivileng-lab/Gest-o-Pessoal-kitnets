export default {
  // O tema escuro do app segue a classe .dark (que o app não liga hoje), não o tema do sistema.
  // Com 'media', o Windows em modo escuro deixava tabelas com fundo escuro e texto escuro.
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#f6f8fb'
      }
    }
  },
  plugins: []
};
