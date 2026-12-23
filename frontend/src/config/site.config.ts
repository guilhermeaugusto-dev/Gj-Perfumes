export const siteConfig = {
  name: 'OUDE PARFUMS',

  description: 'Uma curadoria de fragrâncias.',

  contact: {

  whatsapp: '553185475115',
  instagram: 'parfumsgj',
},

  navigation: [
    {
      label: 'Início',
      path: '/',
    },
    {
      label: 'Catálogo',
      path: '/catalogo',
    },
    {
      label: 'Masculinos',
      path: '/catalogo?categoria=masculino',
    },
    {
      label: 'Femininos',
      path: '/catalogo?categoria=feminino',
    },
  ],
} as const;