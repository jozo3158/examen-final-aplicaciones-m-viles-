// Configuracion de la app en desarrollo. Ningun valor de aqui es secreto.
export const environment = {
  production: false,
  // Backend propio (Node.js en la instancia EC2, puerto 3001)
  apiUrl: 'http://jozsef.aplicacionesweb2026.com:3001',
  // Ultimos cuatro digitos del carne, se muestran en la barra superior
  carneUltimos4: '1635',
};
